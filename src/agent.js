// One Last Sip — the Meng Po Hotline （孟婆热线）
// Track 2: Voice-First NPC.
//
// A deterministic story engine: Meng Po interviews the caller about a
// person, a place and a regret; the caller may keep exactly one memory;
// she brews a soup from their own words and issues a next-life boarding
// pass. An optional LLM (llm.js) may rephrase lines, but every state
// transition, choice and ending is decided here — the story can never
// break, contradict itself, or wander off-bridge.
//
// Dialogue design notes:
// - Spoken lines stay in English (the TTS voice is en-US); Chinese is
//   sprinkled as pinyin the voice can pronounce ("Naihe Bridge",
//   "Meng Po Tang") and as characters only in the SMS keepsake.
// - Every stage has a silence ladder: gentle re-ask -> concrete example
//   -> DTMF / exit offer, so a quiet caller is never stranded.
// - "Repeat that", "I don't know" and interruptions are answered in
//   character without losing state.

const DESTINATIONS = {
  person: [
    { place: "a small bookstore by the sea, where someone is always waiting with tea", gate: "Gate 3, East Bank" },
    { place: "a mountain village where every door is left unlatched for you", gate: "Gate 1, Mist Landing" },
    { place: "a courtyard with one old tree, and a second chair that is never empty", gate: "Gate 4, Returning Swallows" },
  ],
  place: [
    { place: "the same street, a hundred years later, in spring", gate: "Gate 7, Returning Road" },
    { place: "a night train that stops at every town you ever loved", gate: "Gate 5, Lantern Platform" },
    { place: "the old house again, but this time the lights are warm and nobody is leaving", gate: "Gate 8, Hometown Ferry" },
  ],
  regret: [
    { place: "a second chance, same city, with steadier hands", gate: "Gate 9, Unfinished Business" },
    { place: "a quiet workshop where broken things are mended, including people", gate: "Gate 2, Mending Yard" },
    { place: "an ordinary Tuesday, with time enough to make the call you once missed", gate: "Gate 6, Second Bell" },
  ],
};

const INGREDIENTS = [
  [/rain|river|sea|ocean|lake|water|snow/i, "river mist"],
  [/mother|mom|grandma|grandmother|father|dad|family|sister|brother|grandpa|grandfather/i, "warm ginger"],
  [/school|teacher|book|read|study|library/i, "pressed osmanthus"],
  [/love|heart|kiss|wedding|girl|boy|wife|husband|girlfriend|boyfriend/i, "dried rose petals"],
  [/sorry|regret|never|missed|too late|should have|apolog/i, "bitter herbs, just a pinch"],
  [/home|kitchen|cook|eat|tea|coffee|dumpling|soup|bread/i, "roasted barley"],
  [/music|song|sing|guitar|piano|violin/i, "a spoonful of honey"],
  [/dog|cat|pet/i, "soft rice steam"],
  [/train|road|travel|journey|station|airport/i, "dried tangerine peel"],
  [/summer|sun|beach|warm/i, "sun-dried jujube"],
  [/night|moon|star|dream/i, "midnight plum"],
  [/work|job|office|money|boss/i, "toasted sesame"],
];

const QUESTIONS = {
  person: "Who is the one person you would carry with you, if you could keep only one memory?",
  place: "What place still lives in you? A street, a kitchen, a shore. Name it as you remember it.",
  regret: "What is the regret you keep carrying across my bridge? Be honest — the river has heard worse.",
  choose: "Press or say one, to keep the person. Two, to keep the place. Three, to keep the regret.",
  soup: "How shall I brew your soup? Press or say one for sweet, two for bitter, three for plain and clear.",
};

// Silence / "I don't know" ladder, per stage. Step 1 re-asks gently,
// step 2 offers a concrete example to lean on, step 3 offers buttons
// or the exit — the caller is never left hanging in dead air.
const SILENCE_LADDER = {
  person: [
    "Take your time, child. The soup simmers, it does not hurry. A name is enough — or a voice, a pair of hands.",
    "Shall I help? Some say: my grandmother. Some say: the friend who knew me before I had words for myself. Who comes to you first?",
    "If words are heavy tonight, press 9 and wake gently. Or simply say a name, and I will carry it from there.",
  ],
  place: [
    "Mm, silence. Places do that to us. Picture one window, one road. Where are you standing?",
    "Others have told me: a kitchen in winter. A bus stop at dusk. The roof where the sky felt close. What is yours?",
    "Press 9 to wake, if you wish. Or give me three words for the place, and the river will do the rest.",
  ],
  regret: [
    "This is the hard one. I know. Breathe. The bridge has held heavier things than your honesty.",
    "It can be small. A call not made. A door closed too quickly. A song left unfinished. What still knocks?",
    "You may also say: none. An empty pocket is a fine thing to carry. Or press 9, and wake.",
  ],
  choose: [
    "One, two, or three, child. Person, place, or regret. There is no wrong answer — only yours.",
    "Listen to your chest, not your head. Which of the three just pulled at you? Say that number.",
    "Press 1, 2 or 3 on your phone, if speaking is hard. Or press 9 to wake with all three still yours.",
  ],
  soup: [
    "Sweet, bitter, or plain? One, two, or three. Even Meng Po Tang deserves a preference.",
    "Sweet is for gentle forgetting. Bitter is for remembering why. Plain is for the brave. Which tonight?",
    "Press 1, 2 or 3 — or press 9 and wake before the first sip.",
  ],
};

const INTERRUPT_LINES = {
  person: [
    "Patience, child. The soup hasn't cooled, and neither has your heart. Who were you about to name?",
    "Ah, you interrupt like family. Go on then — who is it?",
  ],
  place: [
    "Hush. Even the river listens before it flows. Tell me the place.",
    "You cut an old woman off mid-sentence? …The place, child. I am listening now.",
  ],
  regret: [
    "You interrupt an old woman at her own bridge? …Go on, then. Say the hard part out loud.",
    "Yes, yes, out with it. Regrets grow heavier when swallowed.",
  ],
  choose: [
    "Choose slowly. Eternity is long, but this ladle is heavy.",
    "Interrupting won't make the choice smaller, child. One, two, or three?",
  ],
  soup: [
    "Sweet, bitter, or plain — even interrupted, you must choose.",
    "The pot boils over if you keep talking. Sweet, bitter, plain?",
  ],
  done: ["The bridge is behind you now. Walk gently."],
};

function clean(text = "") {
  return String(text).replace(/\s+/g, " ").trim().replace(/[.?!]+$/, "");
}
function shortPhrase(text, max = 7) {
  const words = clean(text).split(" ");
  return words.length <= max ? clean(text) : words.slice(0, max).join(" ").replace(/[,;:]$/, "") + "…";
}
function pick(list, seedText) {
  let h = 0;
  for (const ch of seedText) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return list[h % list.length];
}
function ticketCode(seedText) {
  let h = 0;
  for (const ch of seedText) h = (h * 37 + ch.charCodeAt(0)) % 10000;
  return `NP-${String(h).padStart(4, "0")}`;
}

export class MengPoAgent {
  constructor() { this.reset(); }

  reset() {
    this.stage = "person"; // person -> place -> regret -> choose -> soup -> done
    this.memories = {};
    this.kept = null;
    this.soup = null;
    this.turns = 0;
    this.silences = 0;      // consecutive empty / "don't know" turns
    this.interrupts = 0;
    this.boardingPass = null;
  }

  greeting() {
    return "Ah. Another dreamer at my bridge. I am Meng Po — po-po to those who stay a while — " +
      "and the soup is already simmering. Before you drink and forget, tell me: " +
      "who is the one person you would carry with you, if you could keep only one memory?";
  }

  // Silence, an empty transcript, or "I don't know": climb the ladder.
  handleSilence() {
    const ladder = SILENCE_LADDER[this.stage] ?? SILENCE_LADDER.person;
    const line = ladder[Math.min(this.silences, ladder.length - 1)];
    this.silences += 1;
    return { reply: line, action: "reprompt", silenceStep: this.silences };
  }

  handleInterrupt() {
    const lines = INTERRUPT_LINES[this.stage] ?? INTERRUPT_LINES.person;
    const line = lines[Math.min(this.interrupts, lines.length - 1)];
    this.interrupts += 1;
    return { reply: line, action: "interrupt-in-character" };
  }

  handleDtmf(digit) {
    this.silences = 0;
    if (this.stage === "choose" && ["1", "2", "3"].includes(digit)) {
      return this.choose(["person", "place", "regret"][Number(digit) - 1]);
    }
    if (this.stage === "soup" && ["1", "2", "3"].includes(digit)) {
      return this.brew(["sweet", "bitter", "plain"][Number(digit) - 1]);
    }
    if (digit === "9") return { reply: "Very well. Even dreams have an exit. Waking you now — gently.", action: "handoff" };
    if (digit === "0") { this.reset(); return { reply: this.greeting(), action: "reset" }; }
    return { reply: "The bridge does not speak in buttons, child — except one, two, three, and nine to wake. Use your voice.", action: "dtmf-unknown" };
  }

  handleUtterance(text) {
    this.turns += 1;
    const raw = clean(text);
    if (!raw) return this.handleSilence();
    const t = raw.toLowerCase();

    // Safety: this is a story game, never a counsellor. If a caller
    // sounds in real distress, step out of the fiction kindly.
    if (/\b(kill myself|end my life|suicide|self[- ]harm|want to die)\b/.test(t)) {
      return {
        reply: "Child, put the dream down for a moment. I am only a story, but you are real. " +
          "Please hang up and call someone you trust, or your local emergency number, right now. The bridge can wait. You matter more than my soup.",
        action: "handoff",
      };
    }
    if (/\b(wake up|hang up|stop|exit|human|operator)\b/.test(t)) {
      return { reply: "As you wish. The soup will keep. Wake gently, and remember what you chose to carry.", action: "handoff" };
    }
    if (/\b(repeat|say (that|it) again|what did you say|come again|pardon)\b/.test(t)) {
      const q = QUESTIONS[this.stage];
      return {
        reply: q ? `Of course. Slowly, then. ${q}` : "The poem is already yours, child. Say 'text me' and I will send the boarding pass.",
        action: "repeat",
      };
    }
    // After the ending: SMS keepsake request.
    if (this.stage === "done" && /\b(text|sms|message|send)\b/.test(t) && this.boardingPass) {
      return {
        reply: "Done. Your boarding pass is on its way by text — keep it somewhere the river can't reach. Yi lu ping an, child. Safe crossing.",
        action: "send-sms",
        sms: this.boardingPass.sms,
        ticketCode: this.boardingPass.ticketCode,
        gate: this.boardingPass.gate,
      };
    }
    // "I don't know" / "nothing" — in memory stages, treat a clear
    // "none" as an honest answer; otherwise climb the silence ladder.
    if (/^(i )?(don'?t know|dunno|not sure|no idea|um+|uh+|hmm+)$/.test(t)) {
      return this.handleSilence();
    }

    switch (this.stage) {
      case "person": {
        this.silences = 0;
        this.memories.person = raw;
        this.stage = "place";
        return { reply: `“${shortPhrase(raw)}.” I will stir that in gently, so it does not bruise. Now — ${QUESTIONS.place}`, action: "ask-place" };
      }
      case "place": {
        this.silences = 0;
        this.memories.place = raw;
        this.stage = "regret";
        return { reply: `Mm. I can smell it from here, even across the water. Last one — ${QUESTIONS.regret}`, action: "ask-regret" };
      }
      case "regret": {
        this.silences = 0;
        this.memories.regret = /^(none|nothing|no regret|no regrets)$/.test(t)
          ? "an empty pocket, and a light step" : raw;
        this.stage = "choose";
        return {
          reply: "Three memories, laid out like bowls on my stall. But the bridge allows only one piece of carry-on luggage. " +
            QUESTIONS.choose + " Some people keep the regret, you know. Choose.",
          action: "ask-choice",
        };
      }
      case "choose": {
        const kept = /\b(1|one|first|person|him|her|them)\b/.test(t) ? "person"
          : /\b(2|two|second|place|there|home)\b/.test(t) ? "place"
          : /\b(3|three|third|regret|sorry|mistake)\b/.test(t) ? "regret" : null;
        if (!kept) return this.handleSilence();
        this.silences = 0;
        return this.choose(kept);
      }
      case "soup": {
        const soup = /\b(1|one|sweet|honey|sugar)\b/.test(t) ? "sweet"
          : /\b(2|two|bitter|strong|herb|herbs)\b/.test(t) ? "bitter"
          : /\b(3|three|plain|clear|water|nothing)\b/.test(t) ? "plain" : null;
        if (!soup) return this.handleSilence();
        this.silences = 0;
        return this.brew(soup);
      }
      default:
        return { reply: "Walk on, dreamer. Say 'text me' for your boarding pass — and if you call my bridge again, bring a different memory.", action: "done" };
    }
  }

  choose(kept) {
    this.kept = kept;
    this.stage = "soup";
    const reactions = {
      person: "The person. Of course. Love is the heaviest luggage, and still you lift it with both hands.",
      place: "The place. Places remember us longer than people do. A wise, lonely choice.",
      regret: "The regret. Brave. Most beg me to take it away — you would carry it home and mend it.",
    };
    return {
      reply: `${reactions[kept]} The other two, I will keep in the river for you; the water is a patient archive. Now — ${QUESTIONS.soup}`,
      action: "ask-soup",
      kept,
    };
  }

  brew(soup) {
    this.soup = soup;
    this.stage = "done";
    const all = Object.values(this.memories).join(" ");
    const ingredients = [...new Set(INGREDIENTS.filter(([re]) => re.test(all)).map(([, name]) => name))].slice(0, 3);
    if (!ingredients.length) ingredients.push("river mist", "warm ginger");
    const dest = pick(DESTINATIONS[this.kept], all + soup);
    const code = ticketCode(all + this.kept + soup);
    const keptText = shortPhrase(this.memories[this.kept], 6);
    const soupLine = {
      sweet: "sweet, so the forgetting goes down like honey",
      bitter: "bitter, so you remember exactly why you chose",
      plain: "plain and clear, like water that hides nothing",
    }[soup];
    const poem = [
      `You came with three, and leave with one —`,
      `“${keptText}” travels on.`,
      `The ${soup} soup settles, the river runs clear;`,
      `what you released, the water keeps here.`,
    ].join(" ");
    // SMS keepsake: boarding-pass layout, Chinese accents live here
    // where they render beautifully instead of tripping the TTS voice.
    const sms = [
      `🍵 孟婆热线 · One Last Sip`,
      `登机牌 Boarding Pass ${code}`,
      `登机口 Gate: ${dest.gate}`,
      `目的地 Next life: ${dest.place}`,
      `随身行李 You kept: ${keptText}`,
      `孟婆汤 Soup: ${soup} (${ingredients.join(", ")})`,
      `“${poem}”`,
      `一路平安 — safe crossing. Call again, bring a different memory.`,
    ].join("\n");
    this.boardingPass = { ticketCode: code, gate: dest.gate, destination: dest.place, sms };
    return {
      reply: `Then drink, dreamer. Your Meng Po Tang is ${soupLine}, brewed with ${ingredients.join(", ")}. ${poem} ` +
        `Your next life departs from ${dest.gate}: ${dest.place}. Your boarding pass is ${code.split("").join(" ")}. ` +
        "Say 'text me', and I will send it to your phone. Safe crossing.",
      action: "boarding-pass",
      kept: this.kept,
      soup,
      ingredients,
      destination: dest.place,
      gate: dest.gate,
      ticketCode: code,
      poem,
      sms,
    };
  }
}
