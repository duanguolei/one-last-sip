import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { MengPoAgent } from "./agent.js";
import { llmRephrase, llmConfigured } from "./llm.js";
import { upgradeToWebSocket } from "./ws.js";

// Load .env if present (Node >=20.12 built-in; no dotenv dependency).
try { process.loadEnvFile?.(); } catch { /* no .env — demo mode */ }

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8080);
const sessions = new Map(); // callSid -> { agent, from, to, startedAt }

export function twimlFor(baseUrl) {
  const wsUrl = baseUrl.replace(/^http/, "ws") + "/relay";
  // Twilio Conversation Relay: Twilio handles STT/TTS/turn-taking,
  // we exchange JSON text messages over this WebSocket.
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="${wsUrl}" language="en-US" interruptible="any" dtmfDetection="true"
      welcomeGreeting="${new MengPoAgent().greeting().replace(/"/g, "&quot;")}" />
  </Connect>
</Response>`;
}

function streamReply(send, text) {
  // Stream sentence-sized tokens so TTS starts fast; last:true ends the turn.
  const parts = text.match(/[^.!?]+[.!?]+["']?\s*|[^.!?]+$/g) ?? [text];
  parts.forEach((part, i) => {
    send({ type: "text", token: part, last: i === parts.length - 1, interruptible: true });
  });
}

// Send the boarding-pass SMS via Twilio REST when configured.
// Fire-and-forget with logging: an SMS failure must never break the call.
export async function sendBoardingPassSms(to, body, env = process.env, fetchFn = fetch) {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_PHONE_NUMBER: from } = env;
  if (!sid || !token || !from || !to) return { sent: false, reason: "twilio-not-configured" };
  try {
    const res = await fetchFn(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ From: from, To: to, Body: body }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { sent: false, reason: `twilio-${res.status}` };
    const data = await res.json().catch(() => ({}));
    return { sent: true, sid: data.sid };
  } catch (err) {
    return { sent: false, reason: String(err?.name ?? err) };
  }
}

async function handleRelayMessage(raw, send) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return; }
  const session = sessions.get(msg.callSid) ?? [...sessions.values()].at(-1);

  if (msg.type === "setup") {
    const agent = new MengPoAgent();
    sessions.set(msg.callSid, { agent, from: msg.from, to: msg.to, startedAt: Date.now() });
    return; // welcomeGreeting is spoken by Twilio from the TwiML
  }
  if (!session) return;
  const { agent } = session;

  if (msg.type === "prompt" && msg.voicePrompt) {
    if (msg.last === false) return; // wait for the final transcript
    const result = agent.handleUtterance(msg.voicePrompt);
    const spoken = await llmRephrase(result.reply);
    streamReply(send, spoken);
    if (result.action === "send-sms") {
      sendBoardingPassSms(session.from, result.sms).then((r) =>
        console.log("boarding-pass SMS:", r.sent ? `sent ${r.sid}` : `not sent (${r.reason})`));
    }
    if (result.action === "handoff") send({ type: "end", handoffData: JSON.stringify({ reason: "human-requested" }) });
  } else if (msg.type === "interrupt") {
    const result = agent.handleInterrupt(msg.utteranceUntilInterrupt ?? "");
    streamReply(send, result.reply);
  } else if (msg.type === "dtmf") {
    const result = agent.handleDtmf(msg.digit);
    streamReply(send, result.reply);
    if (result.action === "handoff") send({ type: "end", handoffData: JSON.stringify({ reason: "dtmf-9" }) });
  } else if (msg.type === "error") {
    console.error("Conversation Relay error:", msg.description ?? msg);
    if (msg.callSid) sessions.delete(msg.callSid);
  }
}

export function createAppServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const base = process.env.PUBLIC_BASE_URL ?? `https://${req.headers.host ?? `localhost:${PORT}`}`;

    if (req.method === "POST" && url.pathname === "/voice") {
      // Point the Twilio number's Voice webhook here.
      res.writeHead(200, { "content-type": "text/xml" });
      return res.end(twimlFor(base));
    }
    if (req.method === "POST" && url.pathname === "/api/simulate") {
      // Local demo: same dialogue manager, no Twilio account needed.
      let body = "";
      for await (const chunk of req) body += chunk;
      const { sessionId = "demo", text = "", action } = JSON.parse(body || "{}");
      if (!sessions.has(sessionId)) sessions.set(sessionId, { agent: new MengPoAgent() });
      const { agent } = sessions.get(sessionId);
      const result = action === "interrupt" ? agent.handleInterrupt(text)
        : action === "dtmf" ? agent.handleDtmf(text)
        : action === "reset" ? (agent.reset(), { reply: agent.greeting(), action: "reset" })
        : agent.handleUtterance(text);
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ...result, memories: agent.memories, kept: agent.kept, stage: agent.stage }));
    }
    if (url.pathname === "/api/state") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({
        concept: "One Last Sip — the Meng Po Hotline (Track 2: Voice-First NPC)",
        llmConfigured: llmConfigured(),
        twilioConfigured: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_PHONE_NUMBER),
      }));
    }
    if (url.pathname === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ok: true, service: "meng-po-hotline" }));
    }
    // Static demo page
    try {
      const html = await readFile(join(here, "..", "public", "index.html"), "utf8");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
    } catch {
      res.writeHead(404); res.end("not found");
    }
  });

  server.on("upgrade", (req, socket) => {
    if (new URL(req.url, "http://localhost").pathname === "/relay") {
      upgradeToWebSocket(req, socket, handleRelayMessage);
    } else socket.destroy();
  });
  return server;
}

// Sweep abandoned sessions (caller hung up without an error frame).
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [id, s] of sessions) if ((s.startedAt ?? 0) < cutoff) sessions.delete(id);
}, 5 * 60 * 1000).unref?.();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createAppServer().listen(PORT, () => {
    console.log(`Meng Po Hotline listening on http://localhost:${PORT}`);
    console.log(`Twilio Voice webhook: POST /voice   Conversation Relay WS: /relay`);
    console.log(`LLM rephrase: ${llmConfigured() ? "on" : "off (deterministic demo mode)"}`);
  });
}
