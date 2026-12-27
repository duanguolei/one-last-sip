# Demo video script (< 3 minutes, public YouTube)

Rule from the hackathon page: show a live call working in the first
10–15 seconds; cut setup and dead air.

| Time | On screen | Audio |
|---|---|---|
| 0:00–0:12 | Phone dials the Twilio number; call connects. Caption: "One Last Sip — the Meng Po Hotline" | Meng Po: "Ah. Another dreamer at my bridge. I am Meng Po, and the soup is already simmering…" |
| 0:12–0:35 | Caller (voice-over) answers; simple captions of the three questions | Person: "My grandmother, who always saved me the last dumpling." Place: "Her kitchen in winter, rain on the windows." |
| 0:35–0:55 | Caller interrupts mid-line; Meng Po reacts in character (barge-in proof) | "Hush. Even the river listens before it flows." → regret: "I never called her back that last spring." |
| 0:55–1:25 | The choice. On-screen: 1 person · 2 place · 3 regret. Caller presses 1 (DTMF tone audible) | "The person. Of course. Love is the heaviest luggage, and still you lift it." |
| 1:25–1:50 | Soup choice; caller says "Sweet, with honey" | Brewing line with ingredients from the caller's own words |
| 1:50–2:25 | Poem + boarding pass; SMS arrives on the phone on screen | Poem, then "Gate 3, East Bank… boarding pass N P 5 1 1 6. Safe crossing." |
| 2:25–2:50 | Architecture diagram (phone → Twilio Conversation Relay → story engine + optional LLM) | VO: how Twilio powers STT/TTS/turn-taking; deterministic story engine; interrupt + DTMF handling |
| 2:50–3:00 | End card: number to call, repo URL | "Call her. Bring one memory." |

Recording notes:
- Record the real call audio; keep captions burned in (judges may watch muted).
- No copyrighted music. A single soft guqin/plucked-string loop you own
  the rights to, or silence — silence is safer and fits the bridge.
- Show the SMS boarding pass arriving; it proves the workflow completes.

## Recording checklist (do these in order)

**Before recording**
- [ ] Server deployed and warm: `GET /health` OK, one full test call
      completed end-to-end **including the SMS arriving** (see DEPLOY.md).
- [ ] If on Render free tier: ping `/health` 1 minute before recording
      to avoid a cold start on camera.
- [ ] Phone: Do Not Disturb on, screen recording + call audio tested,
      battery > 50%, notifications hidden (boarding-pass SMS must be
      the only pop-up).
- [ ] Rehearse the caller lines once. The grandmother / kitchen /
      missed-call arc is the emotional spine — do not improvise new
      memories on the take; the poem and ingredients depend on them.
- [ ] Quiet room. The regret line should land in near-silence; that
      pause is the moment judges remember. Do not fill it with music.

**During the take (target 2:40–2:55, hard limit 3:00)**
- [ ] 0:00–0:15 hook: real dial tone → Meng Po's greeting. No logo
      intro, no "hi guys". The bridge IS the hook.
- [ ] Show the interruption barge-in (0:35) — it proves Conversation
      Relay turn-taking better than any diagram.
- [ ] Press **1** on the keypad for the choice (audible DTMF tone),
      then speak "sweet, with honey" for the soup — one of each input
      mode, both proven in 20 seconds.
- [ ] Say **"text me"** and hold the phone still while the SMS lands;
      zoom/cut to the boarding pass （孟婆热线登机牌） for 3 full seconds.
- [ ] Architecture segment ≤ 25 s: phone → Twilio Conversation Relay
      (STT/TTS/turn-taking) → deterministic story engine → optional LLM
      rephrase with fallback. One diagram, no code scrolling.
- [ ] End card: phone number + repo URL + "Call her. Bring one memory."

**Subtitles & audio**
- [ ] Burned-in English captions for every spoken line (judges watch
      muted); caption Meng Po's lines in a serif/italic style to set
      her apart from the caller.
- [ ] Keep the call audio raw and intimate; duck any music −18 dB
      under voices or skip music entirely (silence fits the bridge).
- [ ] No copyrighted music. If used: a guqin/plucked-string loop you
      own or that is explicitly royalty-free, credited in description.

**After recording**
- [ ] Upload **public** to YouTube (unlisted/private fails the rules),
      title: "One Last Sip — the Meng Po Hotline | Twilio Voice AI Hackathon".
- [ ] Description: one-line concept, repo link, phone number, AI-assistance
      disclosure (matches DEVPOST_SUBMISSION.md).
- [ ] Watch the uploaded video once, muted, start to finish — if the
      story reads without sound, the captions are right.
- [ ] Paste the YouTube link into the Devpost submission and re-check
      every required field against RULES_NOTES.md before submitting.
