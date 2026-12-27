# Devpost submission draft (English) — Track 2: The Voice-First NPC

## Project name
One Last Sip — the Meng Po Hotline

## Tagline
Call Meng Po at Naihe Bridge. Her soup makes you forget everything —
except the one memory you choose to carry into your next life.

## Inspiration
In Chinese folklore, every soul crossing Naihe Bridge drinks Meng Po's
soup and forgets their past life. We asked: what if she let you keep
**one** memory — and made you choose, out loud, on a phone call?
Everyone has a person, a place, or a regret they would fight to carry.
That choice only hurts — and only heals — when you have to say it to
someone. So we built her a hotline.

## What it does
You wake in a dream at the bridge. Meng Po interviews you about three
memories: a **person**, a **place**, and a **regret**. Then the rule:
only one piece of carry-on luggage. Choose by voice or DTMF (1/2/3).
Choose your soup — sweet, bitter, or plain. She brews it from ingredients
drawn from your own words (river mist, warm ginger, bitter herbs…),
reads a four-line farewell poem built from your answers, and issues your
**next-life boarding pass**: gate, destination, and ticket code, spoken
aloud and available by SMS. Interrupt her and she teases you in character
without losing the thread. Say "wake up" (or press 9) and the dream ends
gently, any time.

Different answers, different lives: keep the person and you may wake in
a seaside bookstore where someone is always waiting with tea; keep the
regret and you depart from Gate 9, Unfinished Business, toward a second
chance with steadier hands. People call back to try the other life —
that is the point.

## How we built it
- **Twilio Conversation Relay** carries the live call: Twilio handles
  speech recognition, text-to-speech and turn-taking; our server exchanges
  JSON messages (`setup` / `prompt` / `interrupt` / `dtmf` in, streamed
  `text` tokens out) over a WebSocket. Barge-in and DTMF choices are
  first-class, diegetic parts of the story.
- A **deterministic story engine** (Node.js, zero dependencies) owns every
  state transition, choice, poem and boarding pass, so the NPC can never
  break character or contradict herself.
- An **optional LLM layer** (any OpenAI-compatible endpoint) may rephrase
  her lines more naturally, with a hard timeout and silent fallback —
  latency can never break a live call, and the demo runs fully offline.
- A browser call simulator and scripted demo calls exercise the exact
  same engine judges hear on the phone.

## Challenges we ran into
Making an NPC feel alive without letting a model improvise the plot.
Our answer: the model may polish sentences, but the story — choices,
consequences, endings — is authored and testable. We also wrote a
minimal RFC 6455 WebSocket server so the whole project runs with
`npm start` and no installs.

## Accomplishments that we're proud of
A three-minute phone call that makes people go quiet. The moment of
choosing — person, place, or regret — works every time, and the
boarding-pass ending turns a folklore motif into something shareable.

## What we learned
Voice is not a worse screen. For confession, ritual and farewell, it is
the only screen that works. Constraints (one memory, three questions,
one ladle of soup) create more emotion than open-ended chat.

## What's next for One Last Sip
Bilingual calls (Mandarin/English code-switching with Meng Po), seasonal
bridges (Qingming, Ghost Festival), a "leave a memory for a stranger"
mode where released memories wash up in other callers' soups, and a
museum / theatre installation version with a physical rotary phone.

## Built with
Twilio Conversation Relay, Node.js, WebSockets, optional OpenAI-compatible LLM

## Try it
- Phone number for judges: **[fill after Twilio number is live]**
- Demo video (YouTube, <3 min): **[fill]**
- Public repo: **[fill GitHub URL — MIT license]**
- Local demo: `npm start`, then open http://localhost:8080

## AI assistance disclosure
This project was built with AI coding assistance. The concept, story
design and technical choices are the entrant's, who can explain and
defend every part of the implementation.
