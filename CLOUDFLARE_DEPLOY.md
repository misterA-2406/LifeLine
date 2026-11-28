# Cloudflare Pages + Workers Deployment Guide

## Prerequisites
- Cloudflare account (free)
- GitHub repo connected: `https://github.com/misterA-2406/LifeLine`
- Wrangler CLI installed (`npm install -g wrangler` or use `npx wrangler`)

---

## Step 1: Create KV Namespace for Triage Queue

```bash
# Create production KV namespace
npx wrangler kv namespace create "TRIAGE_KV"

# Create preview KV namespace (for preview deployments)
npx wrangler kv namespace create "TRIAGE_KV" --preview
```

**Copy the output IDs** and update `wrangler.toml`:

```toml
kv_namespaces = [
  { binding = "TRIAGE_KV", id = "your-production-kv-id", preview_id = "your-preview-kv-id" }
]
```

---

## Step 2: Set Secrets (GEMINI_API_KEY)

```bash
# Set production secret
npx wrangler secret put GEMINI_API_KEY
# Enter your Gemini API key when prompted

# Set preview secret (optional, for preview deployments)
npx wrangler secret put GEMINI_API_KEY --env preview
```

---

## Step 3: Deploy Worker (API)

```bash
# Deploy to production
npx wrangler deploy

# Deploy to preview (creates a *.workers.dev subdomain)
npx wrangler deploy --env preview
```

Your API will be available at:
- Production: `https://lifeline-hybrid.<your-subdomain>.workers.dev`
- Preview: `https://lifeline-hybrid-preview.<your-subdomain>.workers.dev`

---

## Step 4: Connect to Cloudflare Pages

### Option A: Via Dashboard (Recommended)
1. Go to **Cloudflare Dashboard → Pages → Create a project**
2. Connect GitHub → Select `misterA-2406/LifeLine`
3. Build settings:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Root directory**: `/` (leave empty)
4. **Environment variables** (add in Pages settings):
   - `GEMINI_API_KEY` = your key
5. **Deploy!**

### Option B: Via Wrangler (Direct Upload)
```bash
# Build first
npm run build

# Deploy dist/ to Pages
npx wrangler pages deploy dist --project-name=lifeline-hybrid
```

---

## Step 5: Configure Custom Domain (Optional)

In **Pages → Custom domains**, add your domain (e.g., `lifeline.yourdomain.com`). Cloudflare handles SSL automatically.

---

## Key Differences from Vercel

| Feature | Vercel | Cloudflare Pages + Workers |
|---------|--------|---------------------------|
| Static hosting | ✅ | ✅ (Pages) |
| Serverless functions | ✅ (Node.js) | ✅ (Workers, V8 isolates) |
| Edge runtime | ✅ | ✅ (native, faster cold starts) |
| KV storage | ❌ (use external) | ✅ Built-in (TRIAGE_KV) |
| Free bandwidth | 100 GB | **Unlimited** |
| Free builds | 300 min | **Unlimited** |
| Free requests | 1M | **500K/day Workers** |
| PWA / Service Worker | ✅ | ✅ |

---

## Local Development

```bash
# Run Vite dev server + Worker locally
npx wrangler dev --local --persist-to=./.wrangler/state

# In another terminal:
npm run dev
```

The worker will be at `http://localhost:8787` and Vite at `http://localhost:3000` (or 5173).

---

## Important Notes

1. **No Node.js `fs` in Workers** — The triage queue now uses **Cloudflare KV** (`TRIAGE_KV` binding) instead of file system. The worker code handles this automatically.

2. **Rate limiting** — Uses in-memory Maps (per-isolate). For production scale, consider **Durable Objects** or **KV-backed** rate limiting.

3. **Service Worker** — The PWA `sw.js` is served from `dist/` by Pages. The `_headers` file configures caching.

4. **Environment variables** — Set via `wrangler secret put` (not `.env`). Never commit secrets.

5. **Worker size limit** — Free tier: 1 MB compressed. Your worker + deps ~200 KB, well under limit.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `KV namespace not found` | Run `wrangler kv namespace create` and update `wrangler.toml` |
| `GEMINI_API_KEY not set` | Run `wrangler secret put GEMINI_API_KEY` |
| `Assets not found` | Ensure `npm run build` ran, `dist/` exists, and `wrangler.toml` has `[assets]` config |
| `CORS errors` | Worker includes `cors()` middleware with `origin: '*'` |
| `404 on /api/*` | Check worker routes in `wrangler.toml` — all `/api/*` handled by Hono |

---

## Useful Commands

```bash
# View logs
npx wrangler tail

# View KV data
npx wrangler kv key get --binding=TRIAGE_KV "triage-queue"

# Delete KV data (reset queue)
npx wrangler kv key delete --binding=TRIAGE_KV "triage-queue"

# List deployments
npx wrangler deployments list

# Rollback
npx wrangler rollback <deployment-id>
```