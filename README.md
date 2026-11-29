# Lifeline Hybrid — Offline-First Emergency Field Triage PWA

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Built for #BuildHybridAI 2026](https://img.shields.io/badge/BuildHybridAI-2026-4285F4?logo=firebase&logoColor=white)]()
[![Platform: Web/Chrome](https://img.shields.io/badge/Platform-Web%2FChrome-4285F4?logo=googlechrome&logoColor=white)]()
[![Firebase AI Logic](https://img.shields.io/badge/Firebase_AI_Logic-Hybrid_Inference-FFCA28?logo=firebase&logoColor=black)]()
[![Deployment: Cloudflare Workers](https://img.shields.io/badge/Deployment-Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-ES2022-3178C6?logo=typescript&logoColor=white)]()

---

## 🎯 Submission Links

| Resource | URL |
|---|---|
| **Live application** | `(https://lifeline.madnan08122.workers.dev)` |
| **YouTube demo** |  (https://youtu.be/OUNZx2cS4oM)* |
| **Devpost submission** | (https://devpost.com/software/lifeline-hybrid-offline-first-emergency-triage) |
| **GitHub repository** | `(https://github.com/misterA-2406/LifeLine)` |

---

## 📋 Executive Summary

**Lifeline Hybrid** is an offline-first, tactical mass-casualty Emergency Medical Services (EMS) field triage Progressive Web App built for the **#BuildHybridAI 2026 Hackathon (Web / Chrome Track)**.

In disaster and triage scenarios—such as earthquakes, industrial fires, hurricane landfalls, or infrastructure collapses—cellular networks fail instantly. First responders cannot depend on centralized cloud APIs for life-or-death decision making.

Lifeline Hybrid demonstrates a resilient, truthful hybrid architecture:
1. **Clinical Ground Truth**: Pure deterministic `START_ADULT_V1` algorithmic classification. **AI NEVER assigns, overrides, or alters patient triage priority.**
2. **Hybrid AI Assistance**: On-device Gemini Nano via Firebase AI Logic where supported; Cloud Gemini when online; truthful server-side proxy fallback when Firebase AI Logic is unconfigured or blocked; and instant regex extraction when airgapped.
3. **Local-First Resilience**: Write-ahead commit to IndexedDB before any network egress, with automatic idempotent synchronization to Cloudflare KV and Cloud Firestore upon reconnection.
4. **Honest Provenance & Telemetry**: Every observation displays its verified execution source (`Firebase AI Logic · On-device Gemini Nano`, `Firebase AI Logic · Cloud`, `Server fallback · Not Firebase AI Logic`, `Chrome Prompt API · Direct`, or `Local deterministic parser`).

---

## 🏗 Architecture & Fallback Chain

```
                     ┌──────────────────────────────────────────────┐
                     │           FIELD TRIAGE INTAKE                │
                     │  Voice Dictation • Scenario Presets • Text   │
                     └──────────────────────┬───────────────────────┘
                                            │
                                            ▼
                     ┌──────────────────────────────────────────────┐
                     │          PRE-FLIGHT AIRGAP GUARD             │
                     │  navigator.onLine • Comms Blackout Simulator │
                     └──────┬────────────────────────────────┬──────┘
                            │                                │
            [AIRGAPPED / OFFLINE / FORCED LOCAL]         [ONLINE]
                            │                                │
                            ▼                                ▼
              ┌───────────────────────────┐    ┌───────────────────────────┐
              │ Chrome Gemini Nano        │    │ Firebase AI Logic SDK     │
              │ (ONLY_ON_DEVICE / Direct) │    │ (PREFER_ON_DEVICE)        │
              └─────────────┬─────────────┘    └─────────────┬─────────────┘
                            │                                │
                 [Nano Unavailable]            [Execution Error / 403 / Egress]
                            │                                │
                            │                                ▼
                            │                  ┌───────────────────────────┐
                            │                  │ Server Proxy Fallback     │
                            │                  │ (/api/ai/triage @genai)   │
                            │                  └─────────────┬─────────────┘
                            │                                │
                            │                     [Server Unreachable]
                            │                                │
                            ▼                                ▼
              ┌────────────────────────────────────────────────────────────┐
              │          DETERMINISTIC CLINICAL REGEX PARSER               │
              │     Extracts vital signs with zero network egress          │
              └─────────────────────────────┬──────────────────────────────┘
                                            │
                                            ▼
              ┌────────────────────────────────────────────────────────────┐
              │       DETERMINISTIC START_ADULT_V1 CLINICAL ENGINE         │
              │  Strict decision tree: Ambulatory → Resp Rate → Perfusion  │
              │  → Mental Status → IMMEDIATE / DELAYED / MINOR / EXPECTANT │
              │            (AI IS STRICTLY FORBIDDEN TO TAG)               │
              └─────────────────────────────┬──────────────────────────────┘
                                            │
                                            ▼
              ┌────────────────────────────────────────────────────────────┐
              │           WRITE-AHEAD COMMIT (IndexedDB)                   │
              │  Local persistent record → Idempotent FIFO Queue Buffer    │
              └─────────────────────────────┬──────────────────────────────┘
                                            │
                                            ▼ [When Connected]
              ┌────────────────────────────────────────────────────────────┐
              │       IDEMPOTENT MULTI-TARGET SERVER SYNC                  │
              │   Cloudflare KV (/api/triage-queue) & Cloud Firestore      │
              └────────────────────────────────────────────────────────────┘
```

---

## 🧠 How We Use Firebase AI Logic

Lifeline Hybrid implements Firebase AI Logic (`@firebase/ai`) with Google AI Backend:

### 1. Hybrid Mode Selection
```typescript
import { getAI, GoogleAIBackend, getGenerativeModel, InferenceMode } from 'firebase/ai';

export const firebaseAI = getAI(app, { backend: new GoogleAIBackend() });

// In online mode: requests on-device Gemini Nano first, cascading to cloud if unsupported
const model = getGenerativeModel(firebaseAI, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  onDeviceParams: {
    createOptions: {
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    },
  },
  inCloudParams: {
    model: 'gemini-3.5-flash-lite',
    generationConfig: { responseMimeType: 'application/json' },
  },
});
```

### 2. Truthful Provenance & Badge Verification
The application inspects `result.response.inferenceSource` directly from the runtime response:
- `Firebase AI Logic · On-device Gemini Nano`: Rendered **only** when `inferenceSource === 'on_device'`.
- `Firebase AI Logic · Cloud (model)`: Rendered when `inferenceSource === 'in_cloud'`.
- `Server fallback · Not Firebase AI Logic`: Rendered when Firebase AI Logic encounters an error (such as HTTP 403 or missing API permissions) and falls back to the server proxy (`/api/ai/triage`).
- `Chrome Prompt API · Direct`: Rendered when directly executing browser `window.LanguageModel`.
- `Local deterministic parser`: Rendered when executing offline regex vitals extraction.

### 3. Dedicated Firebase AI Logic Health Check
Available in the Telemetry Panel, the **Firebase AI Logic Health Check** fires a minimal non-clinical test prompt (`"Diagnostic ping: return JSON {"status": "ok", "ping": "pong"}"`) to verify real runtime connectivity, measure latency, report App Check status, and confirm whether inference executes `ON_DEVICE` or `IN_CLOUD` without touching patient records.

---

## 🏆 Judging Criteria Mapping

### 1. Technological Implementation
- **True Hybrid AI with Zero Egress Verification**: Pre-flight guards inspect browser connectivity and enforce `InferenceMode.ONLY_ON_DEVICE` when offline or in simulated blackout, preventing all cloud network egress.
- **START_ADULT_V1 Protocol Enforcement**: The clinical triage algorithm in `src/lib/triage/start-protocol.ts` is deterministic, mathematically audited, and protected by unit tests against prompt injection and LLM hallucination.
- **Write-Ahead Offline-First Queue**: Records commit to IndexedDB before any network request; an idempotent FIFO queue synchronizes to Cloudflare KV and Cloud Firestore with deduplication keys upon reconnection.

### 2. Design
- **High-Contrast Tactical EMS Visual Identity**: Clean typography, WCAG AAA accessibility, color-coded START urgency badges (P1 RED Immediate, P2 YELLOW Delayed, P3 GREEN Minor, P4 BLACK Expectant).
- **Comprehensive Real-Time Telemetry**: Real-time provenance badges, latency distributions (Cloud vs Nano vs Fallback), storage quota gauges, and live cascade audit bars.
- **Responsive Field Ergonomics**: Large tap targets (min 44px), quick preset scenario injection, and voice-assisted clinical intake for gloved responders.

### 3. Potential Impact
- **Disaster Preparedness Under Complete Infrastructure Loss**: Enables continuous mass-casualty sorting during comms collapse, hurricanes, remote search & rescue, or hospital blackout.
- **Clinical Safety by Design**: Eliminates the danger of LLM hallucination in triage decisions by delegating only observation parsing to AI while keeping clinical priority deterministic.
- **Hospital Staging Handoff Readiness**: Synthesizes non-diagnostic logistics readiness checklists (e.g., burn unit staging, airway kits) to accelerate emergency department prep.

### 4. Quality of the Idea
- **Pioneering Chrome On-Device Built-In AI**: One of the earliest real-world production deployments demonstrating Chrome Prompt API (`window.LanguageModel`) and Firebase AI Logic hybrid orchestration.
- **Truthful Telemetry Standard**: Explicitly avoids deceptive "AI" labels—when a fallback executes or Firebase AI Logic fails, the user interface transparently reveals the exact provider, engine, and failure reason.

---

## 🚀 Getting Started & Local Development

### Prerequisites
- Node.js 22.x or later (see `.nvmrc`)
- Google Chrome 128+ (Chrome Dev or Canary recommended for Prompt API / Gemini Nano)
- Cloudflare Wrangler CLI (for worker deployment)

### Installation
```bash
# Clone the repository
git clone https://github.com/misterA-2406/LifeLine.git
cd Lifeline

# Install dependencies
npm ci

# Configure environment template
cp .env.example .env
```

### Local Development Server
```bash
# Starts Express backend proxy + Vite HMR on http://localhost:3000
npm run dev
```

### Running Test Suite
```bash
# Runs complete 50-test suite across triage protocol, sanitizers, provenance, and sync engine
npm test

# Run TypeScript typecheck
npm run lint
```

---

## ☁️ Cloudflare Workers Primary Deployment

Cloudflare Workers is the primary production hosting target for Lifeline Hybrid.

> Full runbook with verification steps and troubleshooting: **[docs/DEPLOY.md](docs/DEPLOY.md)**

### 1. Create Cloudflare KV Namespace
In the Cloudflare Dashboard (`Workers & Pages` → `KV` → `Create namespace`) or via Wrangler:
```bash
npx wrangler kv namespace create "TRIAGE_KV"
npx wrangler kv namespace create "TRIAGE_KV_preview"
```
Update the IDs in `wrangler.toml`:
```toml
kv_namespaces = [
  { binding = "TRIAGE_KV", id = "<YOUR_PRODUCTION_KV_ID>", preview_id = "<YOUR_PREVIEW_KV_ID>" }
]
```

### 2. Configure Cloudflare Secrets
Store the Gemini API key securely in Cloudflare (never commit keys or put them in `wrangler.toml`):
```bash
wrangler secret put GEMINI_API_KEY
```

### 3. Build & Deploy
```bash
# Build Vite client to ./dist
npm run build

# Deploy to Cloudflare Workers (name = "lifeline" in wrangler.toml)
npx wrangler deploy
```
Live canonical endpoint: `https://lifeline.madnan08122.workers.dev`

> `wrangler.toml` must contain real KV namespace IDs — deploy fails on the
> `REPLACE_WITH_*` placeholders by design. See [docs/DEPLOY.md](docs/DEPLOY.md).

---

## 🛡️ Firebase App Check Setup

Firebase App Check protects Firebase AI Logic and Firestore from abuse.

### Setup Instructions
1. Open the **Firebase Console** → Select project `fir-5013d`.
2. Navigate to **App Check** in the left navigation.
3. Select your Web App and click **Register**.
4. Choose **reCAPTCHA Enterprise** (score-based). Classic `reCAPTCHA v3` keys also work — set
   `"recaptchaProvider": "v3"` in `firebase-applet-config.json` for those.
5. In the Google Cloud / reCAPTCHA Console, create a reCAPTCHA Enterprise key:
   - Add authorized domains: `localhost`, `127.0.0.1`, `lifeline.madnan08122.workers.dev`.
6. Set the site key in `firebase-applet-config.json` (`recaptchaSiteKey`) or as a build-time env var:
   ```bash
   VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY="<your-recaptcha-enterprise-site-key>"
   ```
7. For local development or automated testing, configure a debug token:
   - In browser console, inspect the debug token logged by Firebase.
   - Register that debug token under **App Check → Manage debug tokens** in Firebase Console.
   - Set in your local `.env`:
     ```bash
     VITE_FIREBASE_APPCHECK_DEBUG_TOKEN="<registered-debug-token>"
     ```
8. In Lifeline Hybrid, verify the App Check status badge in the **Telemetry Panel**:
   - `reCAPTCHA active`: App Check protection initialized with reCAPTCHA provider.
   - `Debug token active`: Development debug token active.
   - `Pending site key`: Running in unprotected mode awaiting site key configuration.

---

## 🧑‍⚖️ Firebase Console Setup for Judges

Hackathon judges can test Lifeline Hybrid immediately without creating accounts:

1. **What Judges Can Test Without Credentials**:
   - **Full Tactical Triage Workflow**: Select any of the 4 disaster scenario presets or enter field observations.
   - **Deterministic START_ADULT_V1 Evaluation**: Observe the audited decision tree (Ambulatory → Resp Rate → Perfusion → Mental Status).
   - **Simulate Comms Blackout**: Toggle the blackout simulator in the header to observe instant pre-flight offline guard enforcement.
   - **IndexedDB Write-Ahead Persistence**: Inspect records saved locally in browser IndexedDB with zero cloud dependency.
   - **Truthful Provenance Badges**: Observe how badges accurately reflect the execution source.
   - **Firebase AI Logic Health Check**: Run the on-demand diagnostic probe.
2. **Authorized Domains in Firebase**:
   - Authorized in Firebase Authentication: `lifeline.madnan08122.workers.dev`, `localhost`.
3. **Required Firebase Services**:
   - Firebase Authentication (Google provider enabled for optional cloud sync).
   - Cloud Firestore (rules enforced with owner isolation).
   - Firebase AI Logic (`GoogleAIBackend`).
   - Firebase Remote Config (`force_local_inference` boolean flag).

---

## 📖 Chrome Gemini Nano Setup

For step-by-step instructions on enabling Google Chrome flags, downloading model weights (~1.5 GB), and verifying `window.LanguageModel` in DevTools, please see:
👉 [docs/NANO_SETUP.md](docs/NANO_SETUP.md)

---

## ⚠️ Clinical Simulation Disclaimer

> **Lifeline Hybrid is a synthetic emergency medical triage simulation and decision-support prototype implementing deterministic `START_ADULT_V1` protocol logic. AI models NEVER assign triage urgency categories, priority tags, or medical diagnoses. Human responder clinical judgment strictly supersedes all automated outputs.**
>
> This software is created exclusively for the **#BuildHybridAI 2026** hackathon. It is **not a certified medical device** and must not be used for real patient care.

---

## 📄 License

Licensed under the **Apache License, Version 2.0**. See [LICENSE](LICENSE) for full details.
