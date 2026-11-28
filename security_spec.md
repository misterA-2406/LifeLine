# Security Specification — Lifeline Hybrid Firestore Rules (Phase 0)

## 1. Data Invariants
1. **Owner-Isolated Triage Records (`/triage_queue/{recordId}`):** A synced triage record cannot exist without an authenticated, email-verified responder (`createdByUid == request.auth.uid`), valid path ID (`^[a-zA-Z0-9_\-]+$`, max 128 chars), and `isSyntheticDemo == true`.
2. **Owner-Isolated Incidents (`/incidents/{incidentId}`):** Custom incident sessions are scoped to `createdByUid == request.auth.uid` and require email verification.
3. **Immutable Provenance & Timestamps:** `createdByUid`, `id`, `incidentId`, `createdAtMs`, and `firestoreCreatedAt` are immutable once created. `firestoreCreatedAt` (on create) and `firestoreUpdatedAt` (on create and update) MUST equal `request.time`.
4. **Strict Key & Size Bounds:** No ghost/shadow keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update). Every string and array is strictly bounded to prevent Denial-of-Wallet resource poisoning.
5. **Query Isolation:** `allow list` strictly evaluates `resource.data.createdByUid == request.auth.uid` with zero client-delegated trust and zero `get()`/`exists()` inside `allow list`.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Read/List:** `get/list /triage_queue` with `request.auth == null`.
2. **Unverified Email Write:** `create /triage_queue/{id}` with `request.auth.token.email_verified == false`.
3. **Identity Spoofing on Create:** `create /triage_queue/{id}` where `createdByUid != request.auth.uid`.
4. **Cross-Owner Read / List / Update / Delete:** User B attempts `get`, `list`, `update`, or `delete` on a record with `createdByUid == User A`.
5. **Shadow / Ghost Field Injection:** `create` or `update` includes undocumented key `isAdmin: true` or `priorityOverride: 99`.
6. **Path ID Poisoning:** `create` at `/triage_queue/` + 500-char junk ID or mismatched `request.resource.data.id != recordId`.
7. **Timestamp Spoofing:** `create` with backdated `firestoreCreatedAt` (`!= request.time`) or `update` omitting `firestoreUpdatedAt == request.time`.
8. **Immutable Provenance Mutation:** `update` attempting to change `createdByUid`, `incidentId`, or `firestoreCreatedAt`.
9. **Protocol Tampering:** `create` with `protocolVersion: "BYPASS"` or `urgency: "CRITICAL_HACK"` outside START enum.
10. **Array Bombing (DoW):** `create` with `reportedSymptoms` array of 25 strings (exceeds `size() <= 20`) or non-string element `[123]`.
11. **Oversized String Poisoning:** `create` with 10KB `intakeText` (exceeds `maxLength: 4000`) or 2KB `patientLabel`.
12. **Version Rollback:** `update` attempting to decrement `version` below `resource.data.version`.
