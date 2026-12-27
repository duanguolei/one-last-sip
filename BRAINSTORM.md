# Creative brainstorm — not another support bot

Constraint from the user: no generic customer-service / booking / hotline
agent. Judges will see hundreds of those. We need a concept a judge
remembers at dinner, that only works **by voice**, and that we can ship
end-to-end before 2027-01-25.

## Candidates

| # | Concept | Hook | Voice-only? | Build risk | Memorability |
|---|---------|------|-------------|------------|--------------|
| 1 | **One Last Sip — the Meng Po Hotline** （孟婆热线） | You wake in a dream at Naihe Bridge. Meng Po offers her soup of forgetting — but you may keep **one** memory as carry-on luggage. She interviews you about a person, a place and a regret, makes you choose, brews a soup from your answers, and issues a next-life boarding pass. | Yes — intimate, confessional, turn-based choices | Low: state machine + templated poetry | ★★★★★ |
| 2 | Reincarnation Bureau （投胎办事处） | Deadpan celestial clerk, karma points, queue number, assigned next life (bookstore cat, lighthouse keeper…). | Yes | Low | ★★★★☆ (funny, but joke wears thin in 3 min) |
| 3 | Dream Customs （梦境海关） | Declare your dreams at the border; officer stamps, taxes or confiscates them. | Yes | Low | ★★★★ |
| 4 | Matchmaker Repair Line （月老红线维修） | Old Yue Lao untangles your red thread; knot-by-knot relationship game. | Yes | Medium (advice risk) | ★★★★ |
| 5 | Call Your Future Self | Outbound call from "you in 10 years", branching life choices. | Yes | Medium (needs outbound + personalisation) | ★★★★ |
| 6 | Grandma's Kitchen Hotline | A grandmother NPC who only gives recipes if you describe your day; dialect warmth. | Yes | Low | ★★★☆ |
| 7 | Lost & Found hotline (previous prototype) | Useful, completable — but it is still a service hotline. | Partly | Low | ★★☆ — rejected per user feedback |

## Winner: #1 One Last Sip — the Meng Po Hotline (Track 2: Voice-First NPC)

Why it wins with these judges (Tech / Design / Impact / Innovation / Presentation):

- **Innovation**: Chinese folklore as an interactive voice game. Nobody else
  in the pool will have Meng Po, Naihe Bridge and a memory-luggage allowance.
- **Design**: a phone call is the perfect medium — a hushed, one-to-one
  confession at a bridge at night. Barge-in, pauses and DTMF choices
  ("press 1 to keep the person") are diegetic, not UI chrome.
- **Impact**: everyone has a memory they would fight to keep. The demo makes
  judges feel something in 60 seconds, and the "boarding pass" ending is
  screenshot-able / shareable — people will call back with different answers.
- **Tech**: deterministic story engine (choices, soup brewing, poem, ticket)
  + optional LLM rephrasing. No hallucinated facts, works offline, testable.
  Conversation Relay handles STT/TTS/turn-taking; we handle interrupt + DTMF.
- **Safety framing**: explicitly a dream / story game ("you are dreaming"),
  no therapy claims, no real bereavement counselling. Gentle tone, opt-out
  to a human / hang up at any time.

## The game loop (3-minute demo)

1. Meng Po greets you at the bridge; the soup is already simmering.
2. Three questions: a **person**, a **place**, a **regret** you carry.
3. The rule: only one memory fits in your carry-on. Choose — by voice or
   DTMF 1/2/3. She reacts differently to each choice.
4. Choose your soup: sweet, bitter, or plain (DTMF or voice).
5. She brews it from ingredients drawn from your own words, reads a short
   four-line farewell poem built from your answers, and issues your
   next-life boarding pass (destination + gate + code) by voice and SMS.
6. Interrupt her at any point and she teases you in character
   ("Patience, child — the soup hasn't cooled") without losing state.
