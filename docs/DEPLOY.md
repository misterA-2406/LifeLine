# Deploying Lifeline Hybrid to Cloudflare Workers

Lifeline Hybrid deploys as a **single Cloudflare Worker** that serves the Vite SPA/PWA
from static assets and handles the API routes (`/api/health`, `/api/ai/triage`,
`/api/triage-queue`) from `src/worker.ts`.

Workers is the recommended target because it is the only deployment where the
write-ahead triage queue is durable: the Worker stores it in **Cloudflare KV**
(`TRIAGE_KV`). The Express server in `server.ts` is for local development and falls
back to `/tmp` on Vercel, which is wiped on every cold start.

---

## Prerequisites

- Node.js 20+
- A Cloudflare account
- `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey)
- `npm install` already run

---

## 1. Authenticate Wrangler

```bash
npx wrangler login
```

Verify:

```bash
npx wrangler whoami
```

CI alternative: export `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` instead of
logging in interactively.

---

## 2. Create the KV namespaces

> **This repository is already wired.** `wrangler.toml` contains the production
> namespace id and a preview id. Skip to step 4 unless you are setting up a fresh
> Cloudflare account. After deploying, verify the live queue still has its records:
> `curl https://lifeline.madnan08122.workers.dev/api/triage-queue` — if it returns
> an empty list, the `id` and `preview_id` are swapped in `wrangler.toml`.

For a new account:

```bash
npx wrangler kv namespace create TRIAGE_KV
npx wrangler kv namespace create TRIAGE_KV_preview
```

Each command prints a namespace `id`. You can list them again at any time:

```bash
npx wrangler kv namespace list
```

---

## 3. Wire the IDs into `wrangler.toml`

```toml
kv_namespaces = [
  { binding = "TRIAGE_KV", id = "<production-id>", preview_id = "<preview-id>" }
]
```

The `name` field must stay `lifeline` to keep the existing public URL
`https://lifeline.madnan08122.workers.dev`. Changing it deploys a brand-new Worker
at a new hostname and you must re-add that hostname to the reCAPTCHA key and the
Firebase Auth authorized domains.

---

## 4. Set the server-proxy secret

```bash
npx wrangler secret put GEMINI_API_KEY
```

This key is only used by the `/api/ai/triage` fallback. Firebase AI Logic calls from
the browser use App Check + the public Firebase config instead.

`ENVIRONMENT=production` is already set as a plain var in `wrangler.toml`.

---

## 5. Build and deploy

```bash
npm run build
npx wrangler deploy
```

`npm run build` must run first: `[assets] directory = "./dist"` uploads that folder.

Useful variants:

```bash
npx wrangler deploy --dry-run --outdir .wrangler/dry-run   # bundle only, no upload
npx wrangler versions upload                              # upload without shifting traffic
npx wrangler rollback                                     # revert to the previous version
npx wrangler tail                                         # live logs
```

---

## 6. Verify the deployment

```bash
curl https://lifeline.madnan08122.workers.dev/api/health
# {"status":"ok","geminiConfigured":true,...}
```

Then, in the browser:

1. Load the site and open **Resilience & AI**.
2. Confirm **App Check Status: RECAPTCHA ACTIVE**.
3. Click **Firebase AI Logic Health Check** → expect `PASS` with `IN_CLOUD`.
4. Submit one intake → the badge must read
   `Firebase AI Logic · Cloud (gemini-3.5-flash-lite)`.
5. Toggle **Simulate Blackout**, submit again → badge must read
   `Local deterministic parser`.

If step 2 shows `Pending site key`, the reCAPTCHA site key did not reach the build.
If the health check returns `401 ... App Check token is invalid`, the hostname is not
authorized for the reCAPTCHA key or App Check is enforced before the provider is
registered.

---

## 7. Enforce App Check (only after the above passes)

Order matters — enforcing first will 401 every client running the old bundle:

```
deploy fixed build  →  verify live URL  →  App Check metrics ~100% verified for 24h  →  enforce
```

Firebase Console → **App Check → APIs → Firebase AI Logic → Enforced**.

---

## Optional: custom domain

```bash
npx wrangler domains add lifeline.example.com
```

Then add the new hostname to:

- the reCAPTCHA key's authorized domains
- Firebase Authentication → Settings → Authorized domains
- `src/config/submission.ts` (`LIVE_DEMO_URL`) and `README.md`

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Couldn't find a KV namespace with id REPLACE_...` | Placeholders not replaced | Step 2 + 3 |
| `GET /api/health` → `geminiConfigured: false` | Secret missing | `npx wrangler secret put GEMINI_API_KEY` |
| `401 ... App Check token is invalid` | Hostname not authorized / provider mismatch | Add hostname to reCAPTCHA domains; confirm `recaptchaProvider: "enterprise"` |
| `404 ... model is no longer available to new users` | Deprecated Gemini model | Update `SUPPORTED_GEMINI_MODELS` / `DEFAULT_CLOUD_MODEL` in `src/lib/ai/model-config.ts` |
| Queue writes disappear | KV not bound | Confirm the `TRIAGE_KV` binding and that `/api/triage-queue` returns 200 |
| Stale site after deploy | PWA service worker cache | Hard refresh; the SW updates on next load |

---

## What is NOT deployed

These stay out of the Worker (see `.gitignore`):

- `.aistudio/`, `audio_mix/`, `audio_scenes/`, `raw_recordings/`, `video_build/`,
  `video_overlays/`, `dev-dist/`
- `public/demo/*.mp4` / `*.webm` (the demo modal uses YouTube)
- `app/` (removed duplicate)
- `.agents/` (local agent skills)
