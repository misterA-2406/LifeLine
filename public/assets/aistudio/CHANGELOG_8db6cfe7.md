# Changelog

All notable changes to the Lifeline Hybrid project will be documented in this file.

## [Milestone M8] - 2026-11-27
### Added
- **Production Documentation:**
  - `README.md`: Comprehensive project overview, technical architecture, setup guide, testing instructions, PWA configuration, and Chrome Built-in AI flags.
  - `LICENSE`: Full Apache License 2.0.
  - `docs/ARCHITECTURE.md`: Complete architectural specification, sequence diagrams, START protocol state machine, and threat model.
  - `docs/DEMO.md`: Step-by-step hackathon demo script for evaluators and judges covering Dashboard, Intake, Queue, Offline Airgap, and Reconnection Sync.
  - `DEVPOST.md`: Devpost submission copy with zero ungrounded claims, inspiration, impact, and verified test evidence.

---

## [Milestone M7] - 2026-11-27
### Added
- **Interactive UI Integration:**
  - `src/app/DashboardClient.tsx`: Live priority counters, incident metadata, and preset scenario launchers.
  - `src/app/intake/IntakeClient.tsx`: Natural language voice/text intake terminal, hybrid AI extraction, deterministic START protocol calculation, tactical triage card, and supervisor confirmation.
  - `src/app/queue/QueueClient.tsx`: Tactical triage queue with urgency filtering, search, and full clinical audit detail dialog.
  - `src/app/offline/OfflineClient.tsx`: Offline operations center with Chrome Built-in AI readiness diagnostics, live `LanguageModel` prober, and local IndexedDB cache inspector.
- **End-to-End Test Suite (`tests/e2e/triage-flow.spec.ts`):**
  - 5 comprehensive Playwright browser E2E tests validating Dashboard presets, Intake triage assessment, Tactical Queue detail inspection, Offline Center language model probing, and responsive mobile viewport adaptation.

### Verified
- `npm run typecheck` passes with zero errors (`tsc --noEmit`).
- `npx vitest run` passes 36/36 unit tests.
- `npx playwright test` passes 5/5 browser E2E tests in 12.4s.
- `npm run build` succeeds with zero errors, prerendering all 7 static pages and manifests.

---

## [Milestone M6] - 2026-11-27
### Added
- **Firebase Initialization (`src/lib/firebase/init.ts`):** Safe initialization module supporting live web config, Firebase Local Emulator Suite (Auth:9099, Firestore:8080), and safe mock fallback.
- **Firebase Anonymous Auth (`src/lib/firebase/auth.ts`):** Full implementation of `IAuthService` with session persistence.
- **Firestore Synchronization (`src/lib/firebase/firestore.ts`):** Idempotent `/triage_queue/{record.id}` upsert with version tracking and server timestamps.
- **Firebase Remote Config (`src/lib/firebase/remote-config.ts`):** Offline-resilient `force_local_inference` configuration with immediate non-blocking defaults.
- **Firestore Security Rules (`firestore.rules`):** Production-grade rules scoped to `match /triage_queue/{docId}` requiring `request.auth != null`, rejecting all unauthorized collections.
- **Firebase Emulator Configuration (`firebase.json`):** Emulator configuration for Auth, Firestore, and Emulator UI.
- **Unit Test Suite (`tests/unit/firebase/firebase-services.test.ts`):** 5 unit tests verifying safe initialization, anonymous auth, remote config defaults, firestore upserts, and rules.

### Verified
- `npm run typecheck` passes with zero errors.
- `npx vitest run` passes 36/36 unit tests across all test suites.

---

## [Milestone M5] - 2026-11-27
### Added
- **IndexedDB Local Store (`src/lib/storage/idb-store.ts`):**
  - Full implementation of `ILocalStore` using `idb@8.0.4`.
  - Object stores for `triage_records`, `incidents`, `offline_queue`, and `inference_audits` with indexes.
  - Safe in-memory fallback store for Node.js / SSR execution environments.
- **Idempotent Synchronization Engine (`src/lib/storage/sync-engine.ts`):**
  - Full implementation of `ISyncEngine`.
  - Strict local write-ahead semantics: local IndexedDB write precedes cloud sync; offline records survive reloads.
  - Idempotent queue keys (`${record.id}_v${record.version}`) preventing duplicate Firestore writes across retries and reconnections.
  - Automated network reconnection listener (`window.addEventListener('online')`) triggering background queue flush.
  - Sync state transitions (`local_only` → `pending_sync` → `syncing` → `synced` / `sync_error`).
- **Unit Test Suite (`tests/unit/storage/storage-and-sync.test.ts`):**
  - 7 unit tests covering local write-ahead, offline protection, online queue flushing, and duplicate prevention.

### Verified
- `npm run typecheck` passes with zero errors.
- `npx vitest run` passes 31/31 unit tests across all test suites.

---

## [Milestone M4] - 2026-11-27
### Added
- **Hybrid AI Inference Service (`src/lib/ai/hybrid-inference.ts`):**
  - Full implementation of `IAIInferenceService` interface.
  - Strict pre-flight offline capability detection for Chrome Built-in AI (`globalThis.LanguageModel`).
  - Automatic hybrid routing engine: routes to on-device Gemini Nano when offline or forced local; routes to Cloud Gemini 3.5 Flash when online; falls back gracefully if cloud is unavailable or rate-limited.
  - High-precision clinical regex fallback parser extracting respiratory rate, pulse, refill, commands, and injury symptoms when LLMs are unavailable.
  - Truthful `InferenceAuditEntry` generation with measured latency and exact routing reasons.
  - Non-diagnostic cloud logistics preparation summary generator (`generateCloudSummary`).
- **Hybrid Routing Unit Tests (`tests/unit/ai/hybrid-routing.test.ts`):**
  - 10 unit tests verifying all routing policies, offline guards, fallback cascades, clinical regex extractions, and non-diagnostic summaries.
- Configured `vitest.config.mjs` for ESM compliance.

### Verified
- `npm run typecheck` passes with zero errors.
- `npx vitest run` passes 24/24 unit tests across START triage and Hybrid routing.

---

## [Milestone M3] - 2026-11-27
### Added
- **START Adult Protocol Engine (`src/lib/triage/start-protocol.ts`):**
  - Full implementation of `ITriageProtocolEngine` interface.
  - Pure deterministic 5-step START evaluation tree (`START_1_AMBULATORY`, `START_2_BREATHING_CHECK`, `START_2B_AIRWAY_REPOSITION`, `START_3_RESPIRATORY_RATE`, `START_4_PERFUSION`, `START_5_MENTAL_STATUS`, and `START_INCOMPLETE_CONSERVATIVE`).
  - Conservative handling of missing and ambiguous vitals with automatic `requiresHumanReview: true`.
  - Human review state evaluation supporting confirmation and clinical supervisor overrides (`evaluateHumanReview`).
  - Helper `createEmptyObservations` for baseline structured observation schema.
- **Unit Test Suite (`tests/unit/triage/start-protocol.test.ts`):**
  - 14 comprehensive unit tests verifying all classification pathways, boundary conditions, edge cases, and deterministic reproducibility.

### Verified
- `npm run typecheck` passes with zero errors.
- `npm test` passes 14/14 tests in Vitest.

---

## [Milestone M2] - 2026-11-27
### Added
- **Tactical Emergency Field UI Design System:** Established dark ops theme tokens (`globals.css`) with high-contrast tactical styling and pulsing indicators.
- **Application Shell Components:**
  - `src/components/shell/AppHeader.tsx`: Permanent pulsing online/offline badge, execution environment badge, active incident label, pending sync counter.
  - `src/components/shell/AppNav.tsx`: Responsive navigation between Dashboard, Intake, Queue, and Offline Center.
  - `src/components/shell/OperationalBanner.tsx`: Top synthetic demo disclaimer and automated offline alert strip.
  - `src/components/pwa/ServiceWorkerRegister.tsx`: Safe PWA client register for `public/sw.js`.
- **Reusable UI Primitives:** Added `dialog.tsx`, `tabs.tsx`, and `skeleton.tsx` to `src/components/ui/`.
- **Primary Routes:**
  - `src/app/page.tsx`: Incident Operations Dashboard with priority distribution HUD, 3 preset scenario cards, and system status footer.
  - `src/app/intake/page.tsx`: Patient Intake Terminal with voice/text entry fields.
  - `src/app/queue/page.tsx`: Tactical Triage Queue with filter bar and empty state.
  - `src/app/offline/page.tsx`: Offline Operations Center with Chrome Built-in AI readiness and IndexedDB queue inspector.
- **Project Checkpoint Documentation:** Created `PROJECT_STATUS.md`, `IMPLEMENTATION_PLAN.md`, `DECISIONS.md`, `TEST_REPORT.md`, `CHANGELOG.md`.

### Verified
- `npm run typecheck` passes with zero errors.
- `npm run build` succeeds with zero errors, prerendering all 7 static pages and manifests.

---

## [Milestone M1] - 2026-11-26
### Added
- Phase 0 Research and architecture synthesis in `PROJECT.md`.
- Shared TypeScript contracts in `src/contracts/` (`triage.ts`, `inference.ts`, `sync.ts`, `services.ts`, `errors.ts`, `index.ts`).
- Environment variable configuration and validation in `src/lib/env/config.ts`.
- Next.js base scaffolding with Tailwind v4, PWA manifest, and Apache 2.0 LICENSE.
