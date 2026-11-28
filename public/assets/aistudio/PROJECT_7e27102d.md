# Project: Lifeline Hybrid (Architecture, Feature Inventory & Execution Plan)

> **Status:** Materialized from Phase 0 `PROJECT_PLAN.md` and reconciled with Phase 1 Explorers 1–3.

## 1. Architecture & Critical Verified Corrections

Lifeline Hybrid is a **Next.js 16 App Router PWA** capability showcase demonstrating **Firebase AI Logic (`firebase/ai`) hybrid inference**, **Chrome Built-in AI (Gemini Nano via `globalThis.LanguageModel`)**, **deterministic START triage**, **IndexedDB local-first persistence (`idb`)**, and **idempotent Cloud Firestore synchronization (`triage_queue/{docId}`)**.

### Verified Corrections to `firebase_buildhybridai_master_plan.md`
1. **SDK Import Path:** Use `firebase/ai` (`firebase@13.4.0` / `@firebase/ai@3.1.0`), NOT `firebase/ai-logic`.
2. **Gemini Models:** `gemini-2.5-flash` / `gemini-2.5-pro` are deprecated (shutdown Dec 1, 2026). Use **`gemini-3.5-flash-lite`** for hybrid/in-cloud structured observation extraction and **`gemini-3.8-flash`** for online cloud handoff summary escalation. Omit deprecated `temperature` in `gemini-3.x` `generationConfig`.
3. **`@firebase/ai@3.1.0` Hybrid Safeguards:**
   - Top-level `model`/`generationConfig` are ignored when `mode` is set — put cloud config inside `inCloudParams` and local config inside `onDeviceParams`.
   - `onDeviceParams.createOptions` MUST specify `expectedInputs: [{ type: 'text', languages: ['en'] }]` and `expectedOutputs: [{ type: 'text', languages: ['en'] }]` so text-only Nano devices are not marked unavailable.
   - `callCloudOrDevice` in `@firebase/ai@3.1.0` silently falls back to `inCloudCall()` even under `ONLY_ON_DEVICE` if `globalThis.LanguageModel` is undefined! Our `HybridInferenceService` MUST run pre-flight `'LanguageModel' in globalThis` and `LanguageModel.availability()` checks and strictly block cloud calls when offline or `force_local_inference` is true.
   - `initializeDeviceModel(onProgress)` requires a direct user gesture (`click`) when `availability === 'downloadable'`.
   - Standardize `LocalAvailabilityStatus` on `'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported'` (legacy Chrome `'readily'` maps to `'available'`).
4. **Scope & Clinical Safety Guardrails (R5):**
   - Web PWA only (per R2; no native Android Kotlin app).
   - **Strict AI vs. Protocol Separation:** AI ONLY extracts `StructuredObservations` and (when online & unforced) non-diagnostic `CloudSummaryAnnotation`. Deterministic TypeScript START engine (`START_ADULT_V1`) computes `TriageUrgency` (`IMMEDIATE` / `DELAYED` / `MINOR` / `EXPECTANT` mapped to `RED` / `YELLOW` / `GREEN` / `BLACK`).
   - No AI-generated treatment/tourniquet/surgical/drug warnings or differential diagnoses; replace with static, bounded synthetic-demo protocol notices and administrative/dispatcher handoff readiness checklists (`hospitalReadinessChecklist`, `secondaryRiskFlagsToVerify`) + persistent synthetic-showcase disclaimer + human confirmation/override (`HumanReviewState`).
   - Voice intake is progressive-enhancement speech-to-text ONLY (`SpeechRecognition` / `webkitSpeechRecognition`) where supported (never acoustic vital signs).
5. **Mode Separation & Honesty (R3):**
   - Explicit `ExecutionEnvironmentMode`: `'mock' | 'emulator' | 'firebase_live' | 'on_device_live'`. Never silently switch to mock, never hardcode latency (always `performance.now()` delta), never claim offline AI is ready unless `LanguageModel.availability() === 'available'`.
   - Record `modelOrCapability: 'mock-ai'` whenever `executionEnv === 'mock'` (never `'mock-adapter'` or real Gemini model IDs).
6. **PWA, Env & Host Environment:**
   - Use `src/app/manifest.ts` + deterministic custom `public/sw.js` (compatible with Next.js 16 Turbopack; bypasses Firebase/Google APIs, emulator ports, and RSC flight requests).
   - `src/lib/env/config.ts` uses static `process.env.NEXT_PUBLIC_*` reads (no bracket indexing or `typeof process` guards), Zod v3/v4 safe subset (`.issues`, explicit boolean enum, `new URL` refine), and defaults `appUrl` to `'http://127.0.0.1:3000'`.
   - `vitest.config.ts` omits `setupFiles` in M1 until M2+ creates `tests/setup.ts`.
   - `components.json` maps `"utils": "@/components/ui/utils"` (`src/components/ui/utils.ts`) and UI primitives use pure React 19 + Tailwind v4 + CVA (zero `radix-ui` dependencies).
   - Host lacks `java` (JDK) and global `firebase` CLI: include `firebase-tools` devDependency, `firebase.json` (Auth `:9099`, Firestore `:8080`, UI `:4000`), and `firestore.rules` (`match /triage_queue/{docId}` requiring `request.auth != null` and validating reconciled `TriageRecord` keys `['id', 'incidentId', 'isSyntheticDemo', 'deterministicTriage', 'syncState', 'version', 'createdAt', 'updatedAt']`), while ensuring automated unit/integration/E2E suites run cleanly without Java via explicit `mock` / adapter modes.

---

## 2. Feature Inventory & Milestone Assignment

| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| F1 | Next.js 16 + Tailwind + Shadcn + PWA | App Router, TS, Lucide, `src/app/manifest.ts`, `public/sw.js`, `/offline` fallback, icons | M1, M6 | R2, Survey |
| F2 | Env Validation & Missing Config Handling | `.env.example`, Zod env validator, safe degraded startup when Firebase keys missing | M1, M5 | R4, Survey |
| F3 | Shared TypeScript Contracts | `TriageRecord`, `TriageUrgency`, `StructuredObservations`, `DeterministicTriageResult`, `InferenceAuditEntry`, `OfflineQueueItem`, `SyncState`, service interfaces | M1 | R1, Survey 3 |
| F4 | Deterministic START Protocol Engine | Pure TS `START_ADULT_V1`, missing/ambiguous conservative escalation, static safety notices | M2 | R5, Survey 3 |
| F5 | Input Sanitization & Fallback Parser | Length/control-char/HTML sanitization + regex/keyword deterministic parser when AI unavailable | M2 | R5, Survey 3 |
| F6 | 3 Preset Demo Incidents | *Mass Casualty Burn*, *Cardiac Shock*, *Hypothermia* + realistic synthetic data | M2, M6 | R2, Master |
| F7 | Hybrid AI Router & Audit Engine | Policy routing (`offline`, `force_local_inference`, online cloud), `firebase/ai` adapter, `LanguageModel` adapter, gesture model download, `InferenceAuditEntry` | M3 | R3, Survey 2 |
| F8 | Connectivity & Capability Monitor | `navigator.onLine`, in-app offline shield toggle, reachability probe, `LocalCapabilityState` | M3 | R3, Survey 2/3 |
| F9 | IndexedDB Local-First Store & Sync Queue | `idb` (`triage_records`, `triage_queue`, `inference_audits`, `incidents`), write-before-cloud, reload persistence, retry backoff, dedupe, conflict handling | M4 | R4, Survey 2/3 |
| F10 | Firebase Auth, App Check, Remote Config, Firestore | Anonymous Auth (non-blocking), dev-gated App Check, offline-resilient Remote Config (`force_local_inference`), idempotent `setDoc` `/triage_queue/{docId}`, `firestore.rules`, `firebase.json` | M5 | R4, Survey 2 |
| F11 | 5 Functional UI States & Field Ops UX | (1) Empty + 3 Presets, (2) Loading stepper, (3) Tactical Triage Cards w/ truthful mode & latency, (4) Permanent pulsing Online/Offline + Env badge, (5) Error/Unsupported/Download/Recovery banners | M6 | R2, Master |
| F12 | Patient Intake, Voice (Progressive), Queue & Human Review | Text intake, optional Web Speech API transcription, priority queue, patient detail view, human confirm/override, Offline Ops Center, Inference Audit Log | M6 | R2, R5 |
| F13 | Automated Unit, Integration & E2E Tests | Vitest unit/integration suites + Playwright E2E Tiers 1–4 + Tier 5 Adversarial Coverage Hardening | M2–M6, E2E Track, M7 | R1–R6 |
| F14 | Submission Docs & License | Apache 2.0 `LICENSE`, verified `README.md`, `ARCHITECTURE.md`, `DEMO_AND_TROUBLESHOOTING.md`, `DEVPOST_SUBMISSION.md` | M1 (`LICENSE`), M8 | R6 |

---

## 3. Milestones & Execution Graph

| # | Name | Scope & Deliverables | Dependencies | Status |
|---|------|----------------------|--------------|--------|
| **M1** | **Phase 1: Foundation, Contracts & PWA Base** | `package.json` (`next@16.4.6`, `react@19.3.1`, `typescript@^5.9.3`, `firebase@13.4.0`, `tailwindcss@4.3.5`, `lucide-react`, `idb@8.0.4`, `zod`, `vitest`, `vite`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `jsdom@^29.1.1`, `fake-indexeddb`, `@playwright/test`, `firebase-tools`), `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `components.json`, `.env.example`, `.gitignore`, `LICENSE` (Apache 2.0), `PROJECT.md`, `public/sw.js`, `public/icons/*`, `src/app/manifest.ts`, `src/app/globals.css`, minimal M1 `src/app/layout.tsx` & `src/app/page.tsx`, `src/components/ui/*` (pure React 19 + Tailwind v4 + CVA primitives + `utils.ts`), `src/contracts/*`, `src/lib/env/config.ts`. Verify `tsc --noEmit` and `next build`. | none | DONE (`sub_orch_m1_gen2`) |
| **M2** | **Phase 2: Deterministic START Protocol & Presets** | `src/lib/protocol/startEngine.ts`, `src/lib/protocol/sanitizer.ts`, `src/lib/protocol/deterministicParser.ts`, `src/lib/presets/scenarios.ts`, `tests/setup.ts`, `tests/unit/protocol.test.ts`, `tests/unit/sanitizer.test.ts`. | M1 | IN_PROGRESS (`sub_orch_m2_v2`: `690c6fd7-ebf6-41f0-b0c5-4fc9c772d80a`) |
| **M3** | **Phase 3: Hybrid AI Router, Adapters & Connectivity** | `src/lib/connectivity/connectivityMonitor.ts`, `src/lib/ai/promptSchemas.ts`, `src/lib/ai/router.ts`, `src/lib/ai/chromeNanoAdapter.ts`, `src/lib/ai/firebaseAiService.ts`, `src/lib/ai/mockAiService.ts`, `src/lib/ai/hybridInferenceService.ts`, `tests/unit/aiRouter.test.ts`, `tests/unit/aiAudit.test.ts`. | M1 | IN_PROGRESS (`sub_orch_m3_v2`: `f42aa130-5562-4383-8e04-ebf6f0dc3557`) |
| **M4** | **Phase 4: Offline-First IndexedDB Storage & Sync Engine** | `src/lib/storage/indexedDbStore.ts`, `src/lib/storage/memoryStore.ts`, `src/lib/sync/syncEngine.ts`, `tests/unit/syncEngine.test.ts`, `tests/integration/localPersistence.test.ts`. | M1 | IN_PROGRESS (`sub_orch_m4_v2`: `7563eb4a-6121-40dd-9b86-06850a62bcc0`) |
| **M5** | **Phase 5: Firebase Backend, Security Rules & App Container** | `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `src/lib/firebase/client.ts`, `src/lib/firebase/authService.ts`, `src/lib/firebase/remoteConfig.ts`, `src/lib/firebase/firestoreQueueRepo.ts`, `src/lib/firebase/mockFirebaseServices.ts`, `src/lib/runtime/appContainer.ts`, `tests/unit/envConfig.test.ts`, `tests/integration/firebaseRules.test.ts`. | M1 | IN_PROGRESS (`sub_orch_m5_v2`: `6c2e595c-a94e-4ccf-b8bd-732a82bddd46`) |
| **E2E** | **E2E Testing Track (Parallel)** | Independently design opaque-box Playwright E2E suite (Tiers 1–4) in `tests/e2e/`, `TEST_INFRA.md`, and `TEST_READY.md` using `ORIGINAL_REQUEST.md`, `PROJECT.md` Feature Inventory & `data-testid` interface contract. | M1 | IN_PROGRESS (`sub_orch_e2e_v2`: `00ac536a-74ac-471e-a224-36f72525f9dd`) |
| **M6** | **Phase 6: Emergency Operations UI & Full Integration** | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/offline/page.tsx`, `src/components/pwa/ServiceWorkerRegister.tsx`, `src/components/shell/*`, `src/components/triage/*`, `src/components/ops/*`, `src/lib/voice/speechIntake.ts`, `tests/unit/uiComponents.test.tsx`. Wire all 5 UI states, intake, presets, human review, offline ops center, audit log, and verify `tsc`, `vitest`, `next build`. | M2, M3, M4, M5 | PLANNED |
| **M7** | **Final Milestone: E2E Pass (Tiers 1–4) + Tier 5 Hardening** | Phase 1: Run Playwright Tiers 1 → 2 → 3 → 4 sequentially and fix any app/integration bugs until 100% pass. Phase 2: Tier 5 white-box adversarial coverage hardening (`test-coverage-audit`). | M6, E2E (`TEST_READY.md`) | PLANNED |
| **M8** | **Phase 7: Documentation & Submission Package** | Verified `README.md`, `ARCHITECTURE.md`, `DEMO_AND_TROUBLESHOOTING.md`, `DEVPOST_SUBMISSION.md`, plus final full verification run (`tsc`, `vitest`, `next build`, `playwright`) with zero unimplemented claims. | M7 | PLANNED |

> **E2E & M7 Playwright Readiness Note:** `playwright.config.ts` defaults to `npm run start` (`NODE_ENV=production`), which disables `enableTestHooks` in `src/lib/env/config.ts` and ignores runtime `webServer.env` `NEXT_PUBLIC_*` client inlining. Run with `PW_USE_DEV=1` (`next dev`) if E2E tests rely on `enableTestHooks=true` (`window.__LIFELINE_TEST_API__`) or dynamic `webServer.env` `NEXT_PUBLIC_*` overrides, and run `npx playwright install chromium` (for `chromium-1255`) before executing E2E suites.

---

## 4. Code Layout & Exclusive File Ownership

```text
c:\Users\Alence\Downloads\Hackathons\FIREBASE HYBRID\
├── .env.example                             # M1
├── .gitignore                               # M1
├── LICENSE                                  # M1 (Apache 2.0)
├── PROJECT.md                               # M1 (materialized from PROJECT_PLAN.md)
├── TEST_INFRA.md / TEST_READY.md            # E2E Track
├── README.md / ARCHITECTURE.md              # M8
├── DEMO_AND_TROUBLESHOOTING.md              # M8
├── DEVPOST_SUBMISSION.md                    # M8
├── package.json / tsconfig.json             # M1
├── next.config.ts / postcss.config.mjs      # M1
├── vitest.config.ts / playwright.config.ts  # M1
├── components.json                          # M1
├── firebase.json / firestore.rules          # M5
├── firestore.indexes.json                   # M5
├── public/                                  # M1 (sw.js, icons/*)
├── src/
│   ├── app/
│   │   ├── manifest.ts                      # M1
│   │   ├── globals.css                      # M1
│   │   ├── layout.tsx                       # M1 shell -> M6 full layout
│   │   ├── page.tsx                         # M1 shell -> M6 full dashboard
│   │   └── offline/page.tsx                 # M6
│   ├── contracts/                           # M1 (LOCKED after M1; strictly acyclic DAG)
│   │   ├── index.ts
│   │   ├── triage.ts
│   │   ├── inference.ts
│   │   ├── sync.ts
│   │   ├── errors.ts
│   │   └── services.ts
│   ├── components/
│   │   ├── ui/                              # M1 (pure React 19 + Tailwind v4 + CVA + utils.ts)
│   │   ├── pwa/                             # M6
│   │   ├── shell/                           # M6
│   │   ├── triage/                          # M6
│   │   └── ops/                             # M6
│   └── lib/
│       ├── env/                             # M1
│       ├── protocol/                        # M2
│       ├── presets/                         # M2
│       ├── ai/                              # M3
│       ├── connectivity/                    # M3
│       ├── storage/                         # M4
│       ├── sync/                            # M4
│       ├── firebase/                        # M5
│       ├── runtime/                         # M5
│       └── voice/                           # M6
└── tests/
    ├── setup.ts                             # M2+ (vitest.config.ts updated when added)
    ├── unit/                                # Owned per milestone (no overlapping filenames)
    ├── integration/                         # M4 (localPersistence.test.ts), M5 (firebaseRules.test.ts)
    └── e2e/                                 # E2E Track & M7
```

---

## 5. Interface Contracts (Locked in M1 `src/contracts/*`)

### 5.1 Core Types Summary (see `src/contracts/*`)
- **Strict Acyclic Dependency DAG:** `errors.ts` → `sync.ts` & `inference.ts` → `triage.ts` → `services.ts` → `index.ts` (zero circular imports, zero runtime framework imports).
- `TriageUrgency = 'IMMEDIATE' | 'DELAYED' | 'MINOR' | 'EXPECTANT'` + `TriageColorTag = 'RED' | 'YELLOW' | 'GREEN' | 'BLACK'` + `TRIAGE_URGENCY_META`
- `StructuredObservations`: `schemaVersion: '1.0'`, `rawInputText`, `inputChannel`, `patientProfile`, `ObservationField<T>` for `ambulatory`, `breathing`, `breathingAfterAirwayReposition`, `respiratoryRatePerMin`, `radialPulsePresent`, `capillaryRefillSec`, `followsSimpleCommands`, `majorBleedingSuspected`, plus `reportedSymptoms`, `mechanismOfInjury`, `extractionWarnings`, `extractedByMode`, `extractedAt`.
- `DeterministicTriageResult`: `protocolVersion: 'START_ADULT_V1'`, `urgency`, `colorTag`, `triggeredRulePath`, `rationaleCode`, `rationaleSummary`, `missingObservations`, `ambiguousObservations`, `requiresHumanReview`, `safetyNotices`, `computedAt`.
- `CloudSummaryAnnotation`: `isSynthesizedSummaryOnly: true`, `structuredSymptomSummary`, `missingStartFieldsChecklist`, `dispatcherHandoffNotes`, `hospitalReadinessChecklist` (administrative/logistics prep prompts only), `secondaryRiskFlagsToVerify` (unverified clinician-verification flags only), `disclaimer`, `generatedAt`, `inferenceAuditId`.
- `HumanReviewState`: `status: 'unreviewed' | 'confirmed' | 'overridden'`, `effectiveUrgency`, `overriddenUrgency`, `overrideReason`, `reviewerLabel`, `reviewedAt`.
- `TriageRecord`: `id` (UUIDv4), `incidentId`, `isSyntheticDemo: true`, `presetScenarioId`, `patientLabel`, `intakeText`, `intakeChannel`, `observations`, `deterministicTriage`, `cloudSummary`, `humanReview`, `inferenceAuditId`, `inferenceAudit`, `syncState`, `version`, `createdAt`, `updatedAt`, `serverSyncedAt`, `createdByUid`, `lastSyncError`.
- `InferenceMode = 'cloud' | 'on_device' | 'unavailable'`
- `ExecutionEnvironmentMode = 'mock' | 'emulator' | 'firebase_live' | 'on_device_live'`
- `LocalAvailabilityStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported'`
- `InferenceModelId = 'gemini-3.5-flash-lite' | 'gemini-3.8-flash' | 'gemini-nano' | 'mock-ai' | 'none'`
- `InferenceAuditEntry`: `requestId`, `recordId`, `requestKind`, `executionEnv`, `requestedPolicy`, `actualMode`, `routingReason`, `modelOrCapability`, `startedAt`, `completedAt`, `latencyMs` (measured `performance.now()`), `success`, `fallbackReason`, `errorCode`, `errorMessage`.
- `SyncState = 'local_only' | 'pending_sync' | 'syncing' | 'synced' | 'sync_error' | 'conflict'`
- `OfflineQueueItem`: `queueId`, `recordId`, `incidentId`, `idempotencyKey`, `operation`, `payloadVersion`, `status`, `attemptCount`, `maxAttempts`, `nextRetryAt`, `lastAttemptAt`, `lastError`, `createdAt`, `updatedAt`.
- Service Interfaces: `IConnectivityMonitor`, `IAuthService`, `IRemoteConfigService`, `IFirebaseServices`, `IAIInferenceService`, `ITriageProtocolEngine`, `ILocalStore` (includes `saveIncident` & `listIncidents`), `ISyncEngine`.

### 5.2 UI `data-testid` Contract (Locked for M6 & Parallel E2E Track)
- **State 1 (Empty + Presets):** `empty-state-panel`, `preset-btn-mass_casualty_burn`, `preset-btn-cardiac_shock`, `preset-btn-hypothermia`, `intake-textarea`, `intake-submit-btn`, `voice-intake-btn`, `incident-selector`, `new-incident-btn`
- **State 2 (Loading Stepper):** `inference-loading-stepper`, `loading-step-capability`, `loading-step-inference`, `loading-step-protocol`
- **State 3 (Tactical Triage Cards):** `triage-card-${id}`, `triage-urgency-badge`, `triage-inference-mode-badge`, `triage-latency-value`, `triage-sync-badge`, `review-confirm-btn`, `review-override-btn`, `review-override-select`, `review-override-reason`, `review-override-submit`, `patient-detail-panel`
- **State 4 (Permanent Pulsing Status Indicator):** `connectivity-status-badge`, `connectivity-pulse-dot`, `execution-env-badge`, `simulate-offline-toggle`, `force-local-toggle`, `pending-sync-count`
- **State 5 (Error / Unsupported / Recovery & Ops):** `system-state-banner`, `local-model-download-btn`, `retry-sync-btn`, `conflict-keep-local-btn`, `conflict-accept-remote-btn`, `offline-ops-center`, `inference-audit-log`, `clinical-disclaimer-banner`
