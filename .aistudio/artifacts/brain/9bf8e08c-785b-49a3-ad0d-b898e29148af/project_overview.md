# Lifeline Hybrid — Project Completion Report & Architecture Overview

**Status:** **Completed & Verified** (`Web / Chrome PWA` · `#BuildHybridAI 2026` · Apache 2.0 `LICENSE`)

Lifeline Hybrid is an offline-first emergency mass-casualty field triage Progressive Web App (PWA) designed to separate **probabilistic AI observation extraction** from **deterministic clinical decision support (`START_ADULT_V1`)**. Every patient narrative flows through a pre-flight connectivity and capability guard, routes across on-device Gemini Nano, Firebase AI Logic, server-side Cloud Gemini, or the local deterministic parser, persists immediately to IndexedDB, and synchronizes idempotently to Cloud Firestore and the Express sync queue when online.

---

## 1. Visual Walkthrough & Live Screenshots

All screenshots below were captured from the live running application at `http://localhost:3000`:

### Desktop — Field Stage (Initial Readiness View, 1440×900)
Shows the clean 3-zone header, operational context strip (incident selector, connectivity status, IndexedDB sync indicator, Google Firestore sign-in), interactive 4-stage Hybrid Edge-to-Cloud pipeline, Rapid Field Intake with disaster presets and 1-tap RPM vital shortcuts, and the `START_ADULT_V1` Protocol Reference & Readiness Guide.
- **Screenshot:** `/.aistudio/artifacts/computer_use/lifeline_desktop_field_stage.png`

![Desktop Field Stage](/.aistudio/artifacts/computer_use/lifeline_desktop_field_stage.png)

### Desktop — Live Assessed Casualty, Cloud Logistics & Priority Ledger (1440×900)
Captured after running the 4-casualty drill (`Seed 4-Casualty Drill`): displays extracted physiological metrics, step-by-step `START_ADULT_V1` audit path, non-diagnostic Cloud Receiving Logistics Checklist generated via `gemini-3.1-flash-lite`, human supervisor confirm/override controls, and the unified Incident Casualty Priority Ledger (`2 Immediate · 50%`, `1 Delayed · 25%`, `1 Minor · 25%`).
- **Screenshot:** `/.aistudio/artifacts/computer_use/lifeline_desktop_assessed.png`

![Desktop Assessed Field Stage](/.aistudio/artifacts/computer_use/lifeline_desktop_assessed.png)

### Desktop — Resilience, Hybrid AI Diagnostics & Audit Log (1440×900)
Displays the Comms Blackout Simulator, Force On-Device Inference policy toggle, Firebase Hybrid Stack status (`lofty-plateau-2qvh5`), Chrome Built-in Gemini Nano probe (`globalThis.LanguageModel`), IndexedDB queue/storage controls, custom incident creator, and the live Inference Execution Audit Log table.
- **Screenshot:** `/.aistudio/artifacts/computer_use/lifeline_desktop_resilience.png`

![Desktop Resilience & AI View](/.aistudio/artifacts/computer_use/lifeline_desktop_resilience.png)

### Mobile — Field Stage & Bottom Thumb Navigation (390×844)
Verified zero horizontal overflow (`scrollWidth === 390`), 44px+ touch targets, and a 56px bottom tab bar (`Stage`, `Intake`, `Queue`, `System`).
- **Screenshot:** `/.aistudio/artifacts/computer_use/lifeline_mobile_field_stage.png`

![Mobile Field Stage](/.aistudio/artifacts/computer_use/lifeline_mobile_field_stage.png)

---

## 2. Core System Capabilities Built

### A. Hybrid Edge-to-Cloud Inference Pipeline (`src/lib/ai/`, `src/lib/firebase/ai-logic.ts`, `server.ts`)
1. **Pre-Flight Airgap Guard (`src/lib/ai/hybrid-inference.ts`)**: Enforces zero network calls when `navigator.onLine === false`, `Simulate Blackout` is active, or `forceLocal` (including Firebase Remote Config `force_local_inference`) is enabled.
2. **On-Device Execution (`src/lib/ai/chrome-nano.ts`, `firebase/ai`)**: Probes Chrome Built-in `LanguageModel` (Gemini Nano) and supports user-initiated download + `InferenceMode.ONLY_ON_DEVICE` / `PREFER_ON_DEVICE`.
3. **Cloud Cascade (`server.ts`)**: When online in hybrid mode, attempts Firebase AI Logic and gracefully cascades to the Express server-side `/api/ai/triage` endpoint (`@google/genai` with `gemini-4-hydrogen` / `gemini-3.1-flash-lite`) for structured observation extraction and non-diagnostic hospital logistics notes.
4. **Deterministic Fallback (`src/lib/triage/deterministic-parser.ts`)**: Extracts physiological findings offline locally if no local Nano model is downloaded yet—so field triage never stalls.

### B. Deterministic Clinical Engine (`src/lib/triage/start-protocol.ts`)
- Implements **`START_ADULT_V1`** in pure TypeScript: AI models extract observations only and **never** assign urgency tags.
- Produces a step-by-step `triggeredRulePath` audit trail (`START_1_AMBULATORY` → `START_2_BREATHING_CHECK` → `START_3_RESPIRATORY_RATE` → `START_4_PERFUSION` → `START_5_MENTAL_STATUS`), conservative escalation flags when critical vitals are missing, and supervisor **Confirm** / **Override** (with mandatory justification).

### C. Offline-First Storage & Firebase Integration (`src/lib/storage/`, `src/lib/firebase/`, `firestore.rules`)
- **Write-Ahead Persistence**: Every record is saved to IndexedDB (`idb-store.ts`) and enqueued with an idempotency key before sync (`sync-engine.ts`), auto-flushing when connectivity is restored.
- **Firebase Stack (`lofty-plateau-2qvh5`, DB `ai-studio-lifelinehybrid-9bf8e08c-785b-49a3-ad0d-b898e29148af`)**:
  - **Google Sign-In Auth (`signInWithPopup`)** + **Cloud Firestore** real-time listener and strict owner-verified create/update rules (`firestore.rules`, validated via `@firebase/eslint-plugin-security-rules` and deployed).
  - **Firebase AI Logic (`firebase/ai`)** + **Remote Config (`force_local_inference`)** + **App Check** (optional; gracefully skipped if no reCAPTCHA key is provided).
- **PWA Support (`vite.config.ts`, `public/`)**: Offline asset caching via `vite-plugin-pwa` + install prompt (`usePWAInstall.ts`).

---

## 3. Repository Structure

- **Backend & Config**: `server.ts`, `vite.config.ts`, `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `eslint.config.mjs`, `security_spec.md`, `LICENSE`, `.env.example`
- **Contracts & Hooks**: `src/contracts/{triage,inference,sync,index}.ts`, `src/hooks/{useLifelineState,useVoiceIntake,usePWAInstall}.ts`
- **Domain, AI & Storage**: `src/lib/triage/{start-protocol,deterministic-parser,presets,sanitizer}.ts`, `src/lib/ai/{hybrid-inference,chrome-nano}.ts`, `src/lib/storage/{idb-store,sync-engine}.ts`, `src/lib/firebase/{client,auth,ai-logic,firestore-payload,firestore-sync,error-handler}.ts`
- **UI Components**: `src/App.tsx`, `src/components/shell/{AppHeader,OperationalContextBar,FirebaseErrorBoundary}.tsx`, `src/components/triage/{HybridPipelineStage,TriageIntakePanel,TriageResultCard,FieldReadinessGuide,PriorityKpiStrip}.tsx`, `src/components/queue/TriageQueueView.tsx`, `src/components/ops/{TelemetryPanel,OfflineOpsView}.tsx`

---

## 4. Verification Summary & Operational Note

- **Unit Tests**: **25 / 25 passed** (`start-protocol.test.ts`, `deterministic-parser.test.ts`, `hybrid-inference.test.ts`, `sync-engine.test.ts`, `firestore-payload.test.ts`).
- **Build & Static Analysis**: `vite build` (`compile_applet`), `tsc --noEmit` (`lint_applet`), and `npx eslint firestore.rules` all pass with zero errors.
- **Note on Firebase Starter Tier (`lofty-plateau-2qvh5`)**: The client `firebase/ai` endpoint on `lofty-plateau-2qvh5` returns HTTP `403` until upgraded/enabled in Google Cloud, so online assessments automatically cascade to the server-side `/api/ai/triage` Gemini route seamlessly while keeping `firebase/ai` wired.
