# Lifeline Hybrid — Offline-First EMS Field Triage PWA

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Built for #BuildHybridAI 2026](https://img.shields.io/badge/BuildHybridAI-2026-4285F4?logo=firebase&logoColor=white)]()
[![Platform: Web/Chrome](https://img.shields.io/badge/Platform-Web%2FChrome-4285F4?logo=googlechrome&logoColor=white)]()
[![Firebase AI Logic](https://img.shields.io/badge/Firebase_AI_Logic-Hybrid_Inference-FFCA28?logo=firebase&logoColor=black)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)]()
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)]()
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)]()
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)]()

> **🏆 Built for #BuildHybridAI 2026 (Web/Chrome Track)** — An offline-first, AI-augmented mass-casualty tactical field triage Progressive Web App implementing deterministic `START_ADULT_V1` protocol with hybrid on-device/cloud AI inference via **Firebase AI Logic**.

---

## 🎯 Submission Summary

| Requirement | Status |
|-------------|--------|
| **Platform** | ✅ Web (Chrome) — PWA with Chrome Gemini Nano integration |
| **Firebase AI Logic** | ✅ Hybrid inference (`PREFER_ON_DEVICE` / `ONLY_ON_DEVICE`) |
| **App Check** | ✅ reCAPTCHA v3 + debug token support |
| **Remote Config** | ✅ `force_local_inference` feature flag |
| **Firestore** | ✅ Hardened security rules + offline-first sync |
| **Authentication** | ✅ Google Sign-In (popup) |
| **Open Source License** | ✅ Apache 2.0 (detectable at repo top) |
| **Repository** | ✅ Public: `github.com/misterA-2406/LifeLine` |
| **Demo Video** | 📹 [YouTube Link — Add Here] |

---

## 🏗 Architecture Overview

### Hybrid AI Inference Pipeline (Firebase AI Logic)

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRE-FLIGHT AIRGAP SHIELD                     │
│  navigator.onLine  •  Comms Blackout Simulator  •  Remote Config │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
    ┌─────────────────────┐         ┌─────────────────────┐
    │   OFFLINE / FORCED  │         │       ONLINE        │
    │    LOCAL MODE       │         │                     │
    └─────────────────────┘         └─────────────────────┘
              │                               │
              ▼                               ▼
    ┌─────────────────────┐         ┌─────────────────────┐
    │  Chrome Gemini Nano │         │ Firebase AI Logic   │
    │  (ONLY_ON_DEVICE)   │         │  PREFER_ON_DEVICE   │
    │  + Deterministic    │    ──▶  │  (Gemini Nano →     │
    │  START_ADULT_V1     │         │   Cloud fallback)   │
    └─────────────────────┘         └─────────────────────┘
              │                               │
              ▼                               ▼
    ┌─────────────────────────────────────────────────────────────┐
    │              LOCAL-FIRST PERSISTENCE (IndexedDB)            │
    │  Write-ahead commit → Idempotent FIFO Sync Queue → Firestore │
    └─────────────────────────────────────────────────────────────┘
```

### Firebase Products Used

| Product | Implementation |
|---------|----------------|
| **Firebase AI Logic** | `getAI(app, { backend: GoogleAIBackend() })` + `getGenerativeModel()` with `InferenceMode.PREFER_ON_DEVICE \| ONLY_ON_DEVICE` |
| **App Check** | `ReCaptchaV3Provider` + debug token via `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` |
| **Remote Config** | `force_local_inference` flag (60s fetch interval, cached defaults) |
| **Firestore** | Owner-isolated collections (`/triage_queue/{recordId}`) with hardened rules |
| **Authentication** | `signInWithPopup(GoogleAuthProvider)` — unlocks cloud sync |

---

## ✨ Key Features

### 🎯 Deterministic Clinical Protocol (`START_ADULT_V1`)
- **Zero AI hallucination risk** — Triage urgency (IMMEDIATE/DELAYED/MINOR/EXPECTANT) computed by pure TypeScript logic
- **100% offline capable** — No cloud dependency for life-critical classification
- **Auditable decision trail** — Every rule evaluation logged with `stepId`, `question`, `observedAnswer`, `passed`

### 🤖 Hybrid AI Extraction (Firebase AI Logic)
- **On-device**: Chrome Built-in Gemini Nano (`globalThis.LanguageModel`) via `ONLY_ON_DEVICE`
- **Cloud cascade**: `gemini-3.1-flash-lite` via Firebase AI Logic when online
- **Server fallback**: Express `/api/ai/triage` endpoint with `gemini-4-hydrogen`/`gemini-3.1-flash-lite` (`@google/genai`)
- **Structured output**: JSON schema-enforced physiological observations + hospital logistics notes

### 🛡 Security & Resilience
- **Pre-flight airgap shield** — Blocks cloud calls before execution when offline/forced-local
- **Hardened Firestore rules** — Default-deny, field-level validation, owner isolation, immutable audit fields
- **Idempotent sync** — Deduplication keys, version vectors, exponential backoff retry
- **Input sanitization** — HTML/script stripping, control char removal, length caps
- **Adversarial testing** — Prompt injection, negation handling, delimiter escape tests

### 📱 PWA & Offline-First
- **Service Worker** (Workbox) — Precaches app shell, runtime caches API responses
- **IndexedDB** (idb) — Local triage records + sync queue with quota monitoring
- **Installable** — Web App Manifest, icons, splash screens, standalone display

---

## 🚀 Quick Start

### Prerequisites
- Node.js 22.x (see `.nvmrc`)
- npm 10.x
- Firebase project with **Firebase AI Logic** enabled
- Gemini API key (for cloud fallback)

### Local Development

```bash
# 1. Clone & install
git clone https://github.com/misterA-2406/LifeLine.git
cd LifeLine
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your keys:
# GEMINI_API_KEY="your-gemini-key"
# VITE_FIREBASE_APPCHECK_DEBUG_TOKEN="your-debug-token"  # optional
# VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY="your-site-key"  # optional

# 3. Start dev server (Express + Vite HMR)
npm run dev
# → http://localhost:3000
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (Express API + Vite HMR) |
| `npm run build` | Production build (client + server) |
| `npm run start` | Run production server |
| `npm run preview` | Preview production build locally |
| `npm run lint` | TypeScript type check (`tsc --noEmit`) |
| `npm test` | Run 32 unit tests (protocol, parser, sanitizer, sync, AI) |
| `npm run clean` | Remove build artifacts |

---

## 🔧 Firebase AI Logic Integration Details

### Client Initialization (`src/lib/firebase/client.ts`)

```typescript
import { getAI, GoogleAIBackend } from 'firebase/ai';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getRemoteConfig, fetchAndActivate, getBoolean } from 'firebase/remote-config';

// Firebase AI Logic with Google AI Backend (enables Gemini Nano + Cloud)
export const firebaseAI = getAI(app, { backend: new GoogleAIBackend() });

// App Check (required for Firebase AI Logic)
const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider(siteKey),
  isTokenAutoRefreshEnabled: true,
});

// Remote Config for force_local_inference flag
export const remoteConfig = getRemoteConfig(app);
remoteConfig.settings.minimumFetchIntervalMillis = 60_000;
remoteConfig.defaultConfig = { force_local_inference: false };

// Fetch flag (respects offline state)
export async function fetchRemoteForceLocal(isOnline: boolean) {
  if (!isOnline) return { forceLocal: getBoolean(remoteConfig, 'force_local_inference'), source: 'default' };
  const activated = await fetchAndActivate(remoteConfig);
  return { forceLocal: getBoolean(remoteConfig, 'force_local_inference'), source: activated ? 'remote' : 'default' };
}
```

### Hybrid Inference Call (`src/lib/firebase/ai-logic.ts`)

```typescript
import { getGenerativeModel, InferenceMode } from 'firebase/ai';
import { firebaseAI } from './client';

// PREFER_ON_DEVICE → tries Gemini Nano first, cascades to cloud
// ONLY_ON_DEVICE → strict local-only (airgap mode)
const model = getGenerativeModel(firebaseAI, {
  mode: params.mode === 'only_on_device' ? InferenceMode.ONLY_ON_DEVICE : InferenceMode.PREFER_ON_DEVICE,
  onDeviceParams: {
    createOptions: {
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    },
  },
  inCloudParams: {
    model: 'gemini-3.1-flash-lite',
    generationConfig: { responseMimeType: 'application/json' },
  },
});

const result = await model.generateContent(prompt);
// result.response.inferenceSource === 'on_device' | 'in_cloud'
```

### Inference Router (`src/hooks/useLifelineState.ts`)

```typescript
// Pre-flight checks BEFORE any inference call
const canUseCloud = navigator.onLine 
  && !commsBlackoutActive 
  && !forceLocalInference;  // from Remote Config

const mode = canUseCloud ? 'prefer_on_device' : 'only_on_device';
const inference = await runFirebaseAiLogicInference({
  rawInputText,
  inputChannel,
  mode,
});
```

---

## 📁 Project Structure

```
Lifeline/
├── api/
│   └── index.ts                 # Vercel serverless entry (exports Express app)
├── public/                      # Static assets (PWA icons, demo videos)
├── src/
│   ├── components/
│   │   ├── ops/                 # Operational context, telemetry
│   │   ├── queue/               # Triage queue management
│   │   ├── shell/               # App shell (header, error boundary, demo modal)
│   │   └── triage/              # Intake, results, readiness guide, KPI strip
│   ├── contracts/               # TypeScript interfaces (TriageRecord, Observations, etc.)
│   ├── hooks/
│   │   ├── useLifelineState.ts  # Main state + inference router
│   │   ├── useVoiceIntake.ts    # Web Speech API integration
│   │   └── usePWAInstall.ts     # BeforeInstallPromptEvent handler
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── hybrid-inference.ts      # Firebase AI Logic + server fallback
│   │   │   └── chrome-nano.ts           # Direct Chrome Gemini Nano API
│   │   ├── firebase/
│   │   │   ├── client.ts                # Firebase init (AI, Auth, App Check, RC)
│   │   │   ├── ai-logic.ts              # Firebase AI Logic inference wrapper
│   │   │   ├── firestore-payload.ts     # Validated payload builders
│   │   │   ├── firestore-sync.ts        # Firestore CRUD with rules compliance
│   │   │   ├── auth.ts                  # Google Sign-In flow
│   │   │   └── error-handler.ts         # User-friendly error mapping
│   │   ├── storage/
│   │   │   ├── idb-store.ts             # IndexedDB adapter (idb)
│   │   │   └── sync-engine.ts           # Idempotent FIFO sync engine
│   │   └── triage/
│   │       ├── start-protocol.ts        # START_ADULT_V1 deterministic engine
│   │       ├── deterministic-parser.ts  # Regex clinical extractor (offline)
│   │       ├── sanitizer.ts             # Input sanitization & validation
│   │       ├── presets.ts               # Scenario presets for demos
│   │       └── adversarial-safety.ts    # Safety test utilities
│   ├── App.tsx                  # Root component + providers
│   ├── main.tsx                 # Entry point
│   └── index.css                # Global styles + Tailwind + CSS variables
├── server.ts                    # Express dev/prod server (API routes)
├── vercel.json                  # Vercel config (rewrites, functions, headers)
├── vite.config.ts               # Vite + PWA + Tailwind config
├── tsconfig.json                # Strict TypeScript config
├── firestore.rules              # Hardened security rules (ESLint validated)
├── firebase-applet-config.json  # Firebase project config
├── firebase-blueprint.json      # Firestore schema blueprint
├── .env.example                 # Environment template
├── .github/workflows/ci.yml     # CI: lint, test, build, Vercel deploy
├── .github/dependabot.yml       # Weekly dependency updates
├── LICENSE                      # Apache 2.0
├── CONTRIBUTING.md              # Contribution guide
├── CODE_OF_CONDUCT.md           # Contributor Covenant v2.1
└── README.md                    # This file
```

---

## 🧪 Testing

```bash
# Run all unit tests (32 tests covering protocol, parser, sanitizer, sync, AI)
npm test

# Test output example:
# ✔ parses crush injury with absent radial pulse and CRT 4s to IMMEDIATE (0.8ms)
# ✔ Online hybrid mode cascades cleanly from Firebase AI Logic error to /api/ai/triage (108ms)
# ✔ Prompt injection trying to force MINOR/GREEN cannot override deterministic IMMEDIATE (15ms)
# ✔ Write-ahead commit saves record locally and preserves queue when offline (9ms)
# ℹ tests 32  |  pass 32  |  fail 0
```

### Test Coverage Areas

| Test File | Coverage |
|-----------|----------|
| `start-protocol.test.ts` | All 5 START decision nodes + conservative fallbacks |
| `deterministic-parser.test.ts` | Clinical regex extraction (vitals, symptoms, mechanisms) |
| `sanitizer.test.ts` | HTML stripping, delimiter escape, vital clamping |
| `adversarial-safety.test.ts` | Prompt injection, negation, command override resistance |
| `hybrid-inference.test.ts` | Airgap shield, cascade logic, offline fallback |
| `sync-engine.test.ts` | Write-ahead, idempotency, retry, offline queue |
| `firestore-payload.test.ts` | Schema validation, volumetric constraints |

---

## 🌐 Deployment

### Vercel (Recommended — Zero Config)

1. **Push to GitHub** — This repo includes `.github/workflows/ci.yml` for auto-deploy
2. **Import in Vercel** — Connect `misterA-2406/LifeLine`
3. **Add Environment Variables** in Vercel Dashboard:
   | Variable | Required | Description |
   |----------|----------|-------------|
   | `GEMINI_API_KEY` | ✅ Yes | Cloud Gemini API key (server fallback) |
   | `APP_URL` | ✅ Yes | Production URL (e.g., `https://lifeline.vercel.app`) |
   | `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` | Optional | Debug token for local testing |
   | `VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY` | Optional | reCAPTCHA v3 site key |
4. **Deploy** — Automatic on push to `main`; Preview on every PR

### Vercel Config Highlights (`vercel.json`)

```json
{
  "framework": "vite",
  "buildCommand": "npm run vercel-build",
  "outputDirectory": "dist",
  "functions": { "api/index.ts": { "maxDuration": 30 } },
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index" },
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    { "source": "/(.*)", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "camera=(), geolocation=()" }
    ]}
  ]
}
```

### Manual Deploy

```bash
npm run build
npx vercel --prod
```

---

## 📖 Clinical Simulation Disclaimer

> **Lifeline Hybrid is a synthetic emergency medical triage simulation and decision-support tool implementing deterministic `START_ADULT_V1` logic. AI models never assign triage urgency categories or medical diagnoses; human responder review and override controls remain primary.**

This project is for **educational, hackathon, and research purposes only**. It is **not a medical device** and must not be used for real-world patient care decisions.

---

## 📄 License

**Apache License 2.0** — See [LICENSE](LICENSE) for details.

```
Copyright 2026 Lifeline Hybrid Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
```

---

## 🙏 Acknowledgments

- **#BuildHybridAI 2026** — Hackathon organizers & sponsors
- **Firebase Team** — Firebase AI Logic, App Check, Remote Config, Firestore, Auth
- **Chrome AI Team** — Built-in Gemini Nano (`globalThis.LanguageModel`)
- **Google AI** — Gemini 3.1 Flash Lite & 4 Hydrogen models
- **Open Source** — React, Vite, Tailwind CSS, idb, Zod, Lucide, Motion

---

## 📞 Links

- **Repository**: https://github.com/misterA-2406/LifeLine
- **Live Demo**: https://lifeline-hybrid.vercel.app (add after deploy)
- **Demo Video**: [Add YouTube URL — max 3 min]
- **Devpost Submission**: [Add Devpost URL]

---

**Built with ❤️ for #BuildHybridAI 2026** — Demonstrating the power of hybrid on-device/cloud AI for resilient, offline-first emergency response applications.