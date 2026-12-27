// Optional LLM layer ("bring your own LLM").
//
// The dialogue manager in agent.js is authoritative: it owns slots,
// matching, verification and claim codes. If an LLM key is configured,
// the model may only (a) extract slots from messy speech and
// (b) rephrase the agent's reply more naturally. If anything fails or
// no key is set, the deterministic path is used unchanged — the demo
// and the tests run fully offline.
//
// Supported: any OpenAI-compatible chat endpoint via
//   LLM_API_KEY, LLM_BASE_URL (default https://api.openai.com/v1), LLM_MODEL
export function llmConfigured(env = process.env) {
  return Boolean(env.LLM_API_KEY);
}

export async function llmRephrase(reply, env = process.env, fetchFn = fetch) {
  if (!llmConfigured(env)) return reply;
  try {
    const res = await fetchFn(`${env.LLM_BASE_URL ?? "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.LLM_API_KEY}` },
      body: JSON.stringify({
        model: env.LLM_MODEL ?? "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 120,
        messages: [
          { role: "system", content: "Rephrase this phone-agent line naturally in one or two short spoken sentences. Keep every fact, code, place and question exactly. Never add information." },
          { role: "user", content: reply },
        ],
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return reply;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text || reply;
  } catch {
    return reply; // latency/availability must never break a live call
  }
}
