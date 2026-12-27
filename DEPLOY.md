# Deploy — One Last Sip （孟婆热线）

Goal: a public **HTTPS + WSS** endpoint Twilio can reach. The server is
zero-dependency Node ≥ 20; it reads `.env` automatically
(`process.loadEnvFile`), or plain environment variables on a host.

> ⚠️ Conversation Relay does **not** work on Twilio trial accounts.
> Register, request the $25 hackathon promo code **before
> 2027-01-22 12:00 PT**, upgrade, then buy a voice-capable number.
> See `RULES_NOTES.md`.

## Option A — Your own cloud server （推荐， already paid for)

Best if you want the number live for judges at any hour, no cold starts.

```bash
# On the server (needs Node >= 20; CentOS 7 default Node is too old —
# use Docker, or nvm install 20):
git clone <your-repo> meng-po-hotline && cd meng-po-hotline
cp .env.example .env        # fill PUBLIC_BASE_URL + Twilio values
docker build -t meng-po .   # or: npm start with Node 20
docker run -d --restart unless-stopped --env-file .env -p 8080:8080 meng-po
```

Then put HTTPS in front (Twilio requires it for the webhook and WSS):

- **Caddy** (simplest, auto-Let's-Encrypt): `your.domain { reverse_proxy localhost:8080 }`
  — WebSocket upgrade passes through automatically.
- **nginx**: proxy `/` to `127.0.0.1:8080` and add for `/relay`:
  `proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";`
  plus a long `proxy_read_timeout` (calls can idle while the caller thinks).

Set `PUBLIC_BASE_URL=https://your.domain` — the TwiML builds
`wss://your.domain/relay` from it. If it is wrong, calls connect and
then go silent; this is the #1 setup bug.

## Option B — Free hosting (fastest to a public URL)

| Host | Free tier reality | Watch out |
|---|---|---|
| **Render** (`render.yaml` included) | Docker web service, HTTPS included | Free instances sleep after ~15 min idle; first call may cold-start ~30–60 s. Wake it with a `/health` ping before recording/judging. |
| **Railway** | Trial credit, then paid | Credit runs out mid-hackathon if left running. |
| **Fly.io** | Small always-on allowance historically; now card-required trials | Check current pricing before relying on it. |
| **ngrok / cloudflared tunnel** | Free, instant, runs on your laptop | Only alive while your machine is on — perfect for recording the video, risky for judges calling later. |

For the hackathon: **record on a tunnel or Render, judge-proof on the
cloud server.** Pricing/tiers change often — verify on the host's site
before committing; the table is a starting point, not a promise.

Tunnel quickstart (recording day):

```bash
npm start                      # terminal 1
ngrok http 8080                # terminal 2 → https://xxxx.ngrok-free.app
# set PUBLIC_BASE_URL to that URL and restart npm start
```

## Configure Twilio (5 minutes, after registering)

1. Console → Phone Numbers → buy a number with **Voice + SMS**.
2. Number → Voice Configuration → "A call comes in":
   **Webhook**, `POST https://your-host/voice`.
3. Fill `.env` (see `.env.example`): `TWILIO_ACCOUNT_SID`,
   `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` (E.164, e.g. `+14155550123`).
   These are only used to send the boarding-pass SMS; the call itself
   works without them, but the SMS ending won't.
4. Restart the server. Check `GET /health` → `{"ok":true,...}` and
   `GET /api/state` → `"twilioConfigured": true`.
5. Call the number. Meng Po should greet you within a second.
   Say the three memories, choose, pick a soup, then say **"text me"** —
   the boarding pass should arrive by SMS from your Twilio number.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Call connects, silence, hangup | `PUBLIC_BASE_URL` wrong or WSS blocked by proxy (missing Upgrade headers) |
| "An application error has occurred" | Webhook URL not `POST /voice`, or server down — check Twilio Console → Monitor → Errors |
| Greeting plays, then nothing after you speak | Relay WebSocket dropped; check server logs for `Conversation Relay error` |
| Everything works, no SMS | `.env` Twilio values missing/wrong, or number lacks SMS; server logs `boarding-pass SMS: not sent (...)` |
| First call very slow (Render) | Free-tier cold start; ping `/health` a minute before |

## Security notes

- Never commit a real `.env`; `.env.example` holds placeholders only.
- The webhook is unauthenticated by design for the hackathon demo;
  before any public launch, validate `X-Twilio-Signature`.
- Caller memories live only in server memory for the call's duration
  (sessions swept after 30 min); nothing is persisted.
