# Lifeline Hybrid — Architecture Decisions Record (ADR)

## ADR-001: Sequential Single-Agent Execution
- **Decision:** Shift from multi-agent swarm/Teamwork to a single primary agent executing strictly sequentially: Inspect → Implement → Test → Review → Checkpoint → Continue.
- **Rationale:** Parallel agent swarms exhaust subscription quota rapidly and create race conditions. Sequential execution maintains high engineering precision and guarantees all milestones are fully implemented and verified.

## ADR-002: Deterministic START Protocol Separation
- **Decision:** Generative AI is strictly restricted to extracting raw clinical observations (`StructuredObservations`) and non-diagnostic logistics summaries (`CloudSummaryAnnotation`). START triage categorization (`IMMEDIATE`, `DELAYED`, `MINOR`, `EXPECTANT`) is computed exclusively by a deterministic, testable TypeScript engine (`START_ADULT_V1`).
- **Rationale:** Emergency triage requires 100% deterministic, auditable, and reproducible classification. Generative AI hallucinations cannot be tolerated in triage decisions.

## ADR-003: On-Device Gemini Nano Pre-flight Guard
- **Decision:** `HybridInferenceService` must explicitly verify `'LanguageModel' in globalThis` and `LanguageModel.availability()` before attempting on-device calls.
- **Rationale:** `@firebase/ai@3.1.0` silently falls back to cloud calls even when `mode === 'ONLY_ON_DEVICE'` if `globalThis.LanguageModel` is undefined. The pre-flight check guarantees zero unintended cloud leaks when offline.

## ADR-004: Tactical Dark Theme by Default
- **Decision:** Design the UI shell with an emergency operations dark palette (`#080c14` background, `#0f172a` cards, `#334155` borders) and luminous urgency badges (Red/Yellow/Green/Black).
- **Rationale:** Real field triage tools operate under harsh night lighting and direct glare, requiring high contrast and quick visual hierarchy over generic AI chat styling.

## ADR-005: Client-Side UUID Record Durability
- **Decision:** All triage records receive client-generated UUIDv4 keys at intake creation.
- **Rationale:** Ensures records created offline survive page reloads in IndexedDB and sync to Firestore with exact document ID idempotency, preventing duplicates.
