# Lifeline Hybrid — Implementation Plan

## Architectural Principles
1. **Deterministic Protocol Separation:** Generative AI NEVER computes START triage priority or gives prescriptive medical instructions. The deterministic `START_ADULT_V1` engine evaluates respiration rate, perfusion, and motor command response.
2. **Hybrid Truthfulness:** Inference mode (On-device vs. Cloud vs. Mock/Fallback) and latency are measured and recorded in an `InferenceAuditEntry`. Never hardcode badges.
3. **Local-First Durability:** Offline writes directly to IndexedDB. A successful local save never depends on cloud success. Synchronization flushes idempotently on reconnect.
4. **Scoped Security:** Firestore security rules require `request.auth != null` on `/triage_queue/{docId}`.

---

## Detailed Milestone Plan

### Milestone M3 — Core Product & Deterministic Triage
- [ ] Implement `src/lib/triage/start-protocol.ts` adhering to `ITriageProtocolEngine` interface.
- [ ] Step 1: Check `ambulatory` (if true → `MINOR / Green`).
- [ ] Step 2: Check `breathing` (if false → reposition airway. If still false → `EXPECTANT / Black`; if breathing resumes → `IMMEDIATE / Red`).
- [ ] Step 3: Check `respiratoryRatePerMin` (if < 10 or > 30 → `IMMEDIATE / Red`).
- [ ] Step 4: Check `radialPulsePresent` or `capillaryRefillSec` (if absent or > 2s → `IMMEDIATE / Red`).
- [ ] Step 5: Check `followsSimpleCommands` (if cannot follow commands → `IMMEDIATE / Red`; if can follow commands → `DELAYED / Yellow`).
- [ ] Handle missing/ambiguous observations conservatively (`requiresHumanReview: true`).
- [ ] Create Vitest test suite (`tests/unit/triage/start-protocol.test.ts`) covering all 5 START steps, boundary edge cases, and missing observation handling.

### Milestone M4 — Hybrid AI Engine
- [ ] Implement `src/lib/ai/hybrid-inference.ts` with `globalThis.LanguageModel` capability detection.
- [ ] Pre-flight guard: strictly prevent cloud calls when offline or `force_local_inference` is active.
- [ ] Observation extraction prompt generating structured JSON matching `StructuredObservations`.
- [ ] Cloud escalation generating non-diagnostic `CloudSummaryAnnotation` (readiness checklists, missing vital flags).
- [ ] Truthful `InferenceAuditEntry` recording measured duration, mode, model name, and routing reason.
- [ ] Unit tests covering all routing decisions (`tests/unit/ai/hybrid-routing.test.ts`).

### Milestone M5 — Offline-First Persistence & Sync Queue
- [ ] Implement `src/lib/storage/idb-store.ts` using `idb` v8.
- [ ] Implement `src/lib/storage/sync-queue.ts` for offline queue management and retry logic.
- [ ] Duplicate prevention using stable client-generated UUIDs (`TriageRecord.id`).
- [ ] Reconnection listener and automatic queue flushing.
- [ ] Unit tests for IndexedDB persistence and sync state transitions.

### Milestone M6 — Firebase Backend Integration
- [ ] Implement `src/lib/firebase/init.ts` supporting live Firebase, emulator, and safe missing-config fallback.
- [ ] Implement Firebase Anonymous Auth in `src/lib/firebase/auth.ts`.
- [ ] Implement Firestore synchronization in `src/lib/firebase/firestore.ts`.
- [ ] Write `firestore.rules` scoped to `match /triage_queue/{docId}` requiring `request.auth != null`.
- [ ] Implement Remote Config `force_local_inference` default handler.

### Milestone M7 — Integration, QA & E2E Testing
- [ ] Wire UI in `/intake` and `/queue` to the hybrid AI service and local IndexedDB store.
- [ ] Implement Playwright E2E tests:
  - Empty state with presets
  - Online intake submission & classification
  - Disconnect simulation & offline local persistence
  - Offline reload persistence
  - Reconnect & sync queue flush with zero duplicates.

### Milestone M8 — Deployment & Submission Deliverables
- [ ] Update `README.md` with complete setup, emulator, and testing instructions.
- [ ] Verify `LICENSE` (Apache 2.0).
- [ ] Generate submission-ready `DEVPOST.md`.
- [ ] Deliver evidence-based final report.
