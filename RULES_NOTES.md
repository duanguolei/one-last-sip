# Twilio Voice AI Hackathon — verified rules (2026-12-27)

Sources: official hackathon page https://twilio.devpost.com/ and
official rules https://twilio.devpost.com/rules (both read 2026-12-27).

## Basics
- Period: **2026-12-01 09:00 PT → 2027-01-25 17:00 PT** (submission deadline).
- Judging: 2027-02-04 → 2027-02-16 PT. Winners announced 2027-02-19 14:00 PT
  by Devpost email; claim within 10 business days.
- Fully online / remote. Open to individuals of majority age where they
  reside, teams, and organisations. Excluded: Brazil, Quebec, Russia,
  Crimea, Cuba, Iran, North Korea and comprehensively sanctioned
  territories; sponsor/administrator staff and families; judges.
  **China is not on the exclusion list.**
- Prizes ($30,000 cash, 10 winners): Track 1 1st $7,500 / 2nd $3,000;
  Track 2 1st $7,500 / 2nd $3,000; 6 × Honorable Mention $1,500.
  One prize per project. Prize delivery within 60 days of completed forms;
  non-US winners may need Form W-8BEN; taxes/fees are the winner's.

## What to build
- A real-time, interactive voice AI agent using **Twilio Conversation Relay
  or Agent Connect (recommended), or Media Streams or Elastic SIP Trunking**.
- Track 1: Voice AI Agent (does real work). **Track 2: Voice-First NPC**
  (a persona/character that reacts to the caller) ← we enter Track 2.
- Must provide a dialable phone number OR an outbound-call trigger for judges.
- Project must be new, or significantly modified after 2026-12-01.

## What to submit
1. Working voice agent (above).
2. Text description (what it does, who for, how it uses Twilio).
3. Public repo (GitHub/GitLab/Bitbucket) with open-source license visible
   at the top of the repo page.
4. Public YouTube demo video **under 3 minutes** showing a live call
   (first 10–15 seconds should show it working).
5. Phone number for judges to dial (or outbound trigger + any login).
6. Optional architecture write-up.
- All materials in English (or with English translation).

## Twilio account & promo code
- Must create a Twilio account; free trial needs no credit card, lasts
  30 days, includes 75 voice minutes — **but Conversation Relay is not
  available on trial accounts**.
- Registered eligible entrants may request **one $25 promo code** via the
  credit request form by **2027-01-22 12:00 PT**, first-come first-served,
  applied when upgrading the trial account. Fulfilment paused Dec 23–Jan 4.
  Code expires 2027-01-25 17:00 PT, hackathon use only, no cash value.

## Judging criteria (equal weight, after pass/fail viability)
1. Technological Implementation — Twilio stack use, real-time speech,
   interruptions, latency, non-trivial working code, AI model integration.
2. Design — natural call feel, turn-taking, fitting voice, graceful errors.
3. Potential Impact — real problem for a specific audience, or a memorable
   experience people want to call back.
4. Innovation/Idea — beyond a standard support bot / chatbot on a phone line.
5. Presentation — live call end-to-end in the video, clear explanation.

## AI assistance
- The product itself must integrate an AI model to power voice interaction
  (bring your own LLM; Twilio provides STT/TTS/turn-taking).
- The official rules contain **no prohibition on AI-assisted coding**;
  submission must be the entrant's original work, solely owned, and
  third-party technical assistance is contemplated provided the result is
  the entrant's work product and rights are owned. We will disclose AI
  assistance honestly in the submission (see DEVPOST_SUBMISSION.md) and
  the entrant must be able to explain the technical choices.
