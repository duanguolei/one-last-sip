# 🍵 One Last Sip — the Meng Po Hotline

**Track 2: The Voice-First NPC** · Twilio Voice AI Hackathon (Devpost)

> You wake in a dream at Naihe Bridge. Meng Po is already simmering her
> soup of forgetting — but she allows you **one piece of carry-on luggage**:
> a single memory. She interviews you about a person, a place and a regret,
> makes you choose, brews a soup from your own words, reads you a farewell
> poem, and issues your next-life boarding pass.

Not a support bot. Not a booking line. A three-minute voice story game
rooted in Chinese folklore, designed for the one medium where it truly
works: a hushed, one-to-one phone call.

## Why voice-only

- **Confession needs a voice.** Typing "the regret I carry" into a form is
  paperwork; saying it to an old woman at a bridge at night is a moment.
- **Barge-in is diegetic.** Interrupt Meng Po and she teases you in
  character ("Patience, child — the soup hasn't cooled") without losing state.
- **DTMF is a ritual choice.** Press 1/2/3 to keep the person, the place,
  or the regret; press again for sweet, bitter, or plain soup.
- **The ending is shareable.** A boarding pass (gate + destination + code)
  and a poem built from the caller's own words — people call back to try
  the other life.

## How it works

```
Caller ──phone──▶ Twilio number ──Voice webhook POST /voice──▶ TwiML
                                                              │
                                          <Connect><ConversationRelay>
                                                              │ wss
                                          ┌───────────────────▼──────────────────┐
                                          │  src/server.js  (zero-dependency)     │
                                          │  setup / prompt / interrupt / dtmf    │
                                          │        │                              │
                                          │  src/agent.js  MengPoAgent            │
                                          │  deterministic story engine:          │
                                          │  person → place → regret → choose     │
                                          │  → soup → poem → boarding pass        │
                                          │        │                              │
                                          │  src/llm.js  optional LLM rephrasing  │
                                          └───────────────────────────────────────┘
Twilio handles STT, TTS and turn-taking; replies stream back as
sentence-sized `text` tokens with `last:true` ending each turn.
```

The story engine is authoritative: choices, endings, poems and ticket
codes are decided deterministically, so the NPC can never break character,
contradict itself, or hallucinate. If `LLM_API_KEY` is set, an
OpenAI-compatible model may only rephrase lines more naturally, with a
4-second timeout and silent fallback — latency can never break a live call.

## Run it locally (no Twilio account needed)

```bash
npm test        # 12 tests: story arc, DTMF, interrupt, silence ladder, repeat, SMS, exit, TwiML, WS frames
npm run demo    # two scripted demo calls in the terminal
npm start       # http://localhost:8080 — browser call simulator
```

## Connect a real Twilio number

Full guide with hosting comparison and troubleshooting: [DEPLOY.md](DEPLOY.md).

1. Deploy this server somewhere with a public HTTPS/WSS endpoint
   (or tunnel it, e.g. `ngrok http 8080`).
2. Set `PUBLIC_BASE_URL=https://your-host` (see `.env.example`).
3. In the Twilio Console, point your number's **Voice webhook** to
   `POST https://your-host/voice`.
4. Call the number. Meng Po answers.

> Note: Conversation Relay is not available on Twilio trial accounts.
> Hackathon entrants can request a $25 promo code (by 2027-01-22 12:00 PT)
> and apply it when upgrading — see `RULES_NOTES.md`.

## Project layout

| Path | What |
|---|---|
| `src/agent.js` | MengPoAgent story engine (choices, soup, poem, boarding pass) |
| `src/server.js` | HTTP + Conversation Relay WebSocket server, TwiML, demo API |
| `src/ws.js` | Minimal RFC 6455 WebSocket implementation (zero dependencies) |
| `src/llm.js` | Optional LLM rephrasing with safe fallback |
| `public/index.html` | Browser call simulator |
| `scripts/demo-call.js` | Two scripted demo calls |
| `test/agent.test.js` | Node test suite |
| `BRAINSTORM.md` | Why this concept, and what we rejected |
| `DEVPOST_SUBMISSION.md` | English submission draft |
| `VIDEO_SCRIPT.md` | <3-minute demo video script |
| `RULES_NOTES.md` | Verified hackathon rules with sources |

## Safety framing

Explicitly a dream / story game. No therapy or bereavement-counselling
claims. The caller can exit at any time ("wake up", or press 9).
