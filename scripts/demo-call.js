// Scripted local demo call — no Twilio account needed.
// Run: npm run demo
import { MengPoAgent } from "../src/agent.js";

function play(script, label) {
  console.log(`\n=== ${label} ===`);
  const agent = new MengPoAgent();
  console.log(`🍵 Meng Po: ${agent.greeting()}`);
  for (const line of script) {
    if (line === "[interrupt]") {
      console.log("🧑 Caller interrupts mid-sentence…");
      console.log(`🍵 Meng Po: ${agent.handleInterrupt().reply}`);
      continue;
    }
    if (line.startsWith("[dtmf:")) {
      const digit = line.slice(6, -1);
      console.log(`🧑 Caller presses ${digit}`);
      const r = agent.handleDtmf(digit);
      console.log(`🍵 Meng Po: ${r.reply}`);
      if (r.ticketCode) console.log(`   [boarding pass ${r.ticketCode} · ${r.gate}]`);
      continue;
    }
    console.log(`🧑 Caller:  ${line}`);
    const r = agent.handleUtterance(line);
    console.log(`🍵 Meng Po: ${r.reply}`);
    if (r.ticketCode) console.log(`   [boarding pass ${r.ticketCode} · ${r.gate}]`);
  }
}

play([
  "My grandmother, who always saved me the last dumpling.",
  "[interrupt]",
  "Her kitchen in winter, steam on the windows, rain outside.",
  "I never called her back that last spring. I should have.",
  "[dtmf:1]",
  "Sweet, please. With honey.",
  "Text me.",
], "Demo call 1 — keep the person, sweet soup");

play([
  "",
  "My best friend from school.",
  "The night train home, every summer.",
  "I quit music too early.",
  "Three. I keep the regret.",
  "[dtmf:2]",
], "Demo call 2 — keep the regret, bitter soup");
