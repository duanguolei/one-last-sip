import test from "node:test";
import assert from "node:assert/strict";
import { MengPoAgent } from "../src/agent.js";
import { twimlFor } from "../src/server.js";
import { FrameParser, encodeFrame, acceptKey } from "../src/ws.js";

function fullCall(agent, choice, soup) {
  agent.handleUtterance("My grandmother, who saved me the last dumpling");
  agent.handleUtterance("Her kitchen in winter, rain on the windows");
  const ask = agent.handleUtterance("I never called her back that last spring");
  assert.equal(ask.action, "ask-choice");
  agent.handleUtterance(choice);
  return agent.handleUtterance(soup);
}

test("full story arc issues a boarding pass with poem and SMS", () => {
  const r = fullCall(new MengPoAgent(), "One, keep the person", "Sweet, with honey");
  assert.equal(r.action, "boarding-pass");
  assert.equal(r.kept, "person");
  assert.equal(r.soup, "sweet");
  assert.match(r.ticketCode, /^NP-\d{4}$/);
  assert.ok(r.poem.includes("grandmother") || r.poem.length > 40);
  assert.ok(r.sms.includes(r.ticketCode));
  assert.ok(r.ingredients.length >= 1);
});

test("DTMF choices work for memory and soup", () => {
  const a = new MengPoAgent();
  a.handleUtterance("My best friend");
  a.handleUtterance("The night train home");
  a.handleUtterance("I quit music too early");
  assert.equal(a.handleDtmf("3").kept, "regret");
  const r = a.handleDtmf("2");
  assert.equal(r.soup, "bitter");
  assert.equal(r.action, "boarding-pass");
});

test("different choices lead to different destinations", () => {
  const r1 = fullCall(new MengPoAgent(), "keep the person", "plain");
  const r2 = fullCall(new MengPoAgent(), "keep the place", "plain");
  assert.notEqual(r1.gate, r2.gate);
});

test("interrupt stays in character and keeps state", () => {
  const a = new MengPoAgent();
  a.handleUtterance("My mother");
  const r = a.handleInterrupt();
  assert.equal(r.action, "interrupt-in-character");
  assert.match(r.reply, /river|soup|bridge/i);
  assert.equal(a.memories.person, "My mother");
  assert.equal(a.stage, "place");
});

test("caller can always exit the dream", () => {
  const a = new MengPoAgent();
  assert.equal(a.handleUtterance("I want to wake up").action, "handoff");
  assert.equal(new MengPoAgent().handleDtmf("9").action, "handoff");
});

test("unclear choice is re-asked, never guessed", () => {
  const a = new MengPoAgent();
  a.handleUtterance("Someone");
  a.handleUtterance("Somewhere");
  a.handleUtterance("Something");
  assert.equal(a.handleUtterance("I don't know").action, "reprompt");
  assert.equal(a.kept, null);
});

test("TwiML connects the call to Conversation Relay over wss", () => {
  const twiml = twimlFor("https://example.com");
  assert.match(twiml, /ConversationRelay url="wss:\/\/example\.com\/relay"/);
  assert.match(twiml, /Meng Po/);
  assert.match(twiml, /interruptible="any"/);
});

test("websocket frame parser handles masked client text frames", () => {
  const payload = Buffer.from("hello relay");
  const mask = Buffer.from([1, 2, 3, 4]);
  const masked = Buffer.from(payload.map((b, i) => b ^ mask[i % 4]));
  const frame = Buffer.concat([Buffer.from([0x81, 0x80 | payload.length]), mask, masked]);
  assert.deepEqual(new FrameParser().push(frame), [{ type: "text", data: "hello relay" }]);
  assert.ok(encodeFrame("x").length > 2);
  assert.equal(typeof acceptKey("dGhlIHNhbXBsZSBub25jZQ=="), "string");
});

test("silence ladder escalates gently and never guesses", () => {
  const a = new MengPoAgent();
  const s1 = a.handleUtterance("");
  const s2 = a.handleUtterance("I don't know");
  const s3 = a.handleUtterance("");
  assert.equal(s1.action, "reprompt");
  assert.notEqual(s1.reply, s2.reply);
  assert.match(s3.reply, /press 9/i);
  assert.equal(a.stage, "person");
  assert.deepEqual(a.memories, {});
});

test("repeat request re-asks the current question", () => {
  const a = new MengPoAgent();
  a.handleUtterance("My mother");
  const r = a.handleUtterance("Sorry, say that again?");
  assert.equal(r.action, "repeat");
  assert.match(r.reply, /place/i);
  assert.equal(a.stage, "place");
});

test("text me after the ending returns the SMS boarding pass", () => {
  const a = new MengPoAgent();
  const end = fullCall(a, "One, keep the person", "Sweet");
  const r = a.handleUtterance("Text me");
  assert.equal(r.action, "send-sms");
  assert.ok(r.sms.includes(end.ticketCode));
  assert.match(r.sms, /孟婆热线/);
  assert.match(r.sms, /Gate/);
});

test("an honest 'none' is accepted as the regret", () => {
  const a = new MengPoAgent();
  a.handleUtterance("My sister");
  a.handleUtterance("The old roof");
  assert.equal(a.handleUtterance("None").action, "ask-choice");
  assert.match(a.memories.regret, /empty pocket/);
});
