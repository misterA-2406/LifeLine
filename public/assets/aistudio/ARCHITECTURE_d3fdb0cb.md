# Lifeline Hybrid — Technical Architecture Specification

**Project:** Lifeline Hybrid — EMS Tactical Field Triage Application  
**Platform:** Next.js 16 (App Router) + Firebase AI Logic + Chrome Built-in AI + Cloud Firestore  
**Specification Version:** 1.0.0 (Production / Hackathon Submission)  

---

## 1. Architectural Philosophy

Lifeline Hybrid is engineered under the doctrine of **Local Supremacy with Cloud Escalation**:
1. **Zero Assumption of Network Availability:** The software must execute all core mission capabilities (intake, classification, audit, persistence, local queue browsing) without an active internet connection.
2. **Clinical Decision Determinism:** Artificial intelligence is used strictly for perceptual observation extraction (natural language processing); clinical decision-making is 100% deterministic code governed by published triage protocols (START Adult Protocol).
3. **Write-Ahead Local Persistence:** Data is committed to durable on-device storage (IndexedDB) before any remote communication is attempted.
4. **Idempotent Cloud Synchronization:** Network transmissions are designed to be retried safely without generating duplicate patient entries or corrupting state.
5. **Truthful Telemetry:** Latency and inference modalities are measured directly at runtime and reported transparently to users and auditors.

---

## 2. Layered Architecture Overview

```mermaid
graph TB
    subgraph PRESENTATION_LAYER ["1. Presentation Layer (Next.js 16 App Router)"]
        UI_DASH["Operations Dashboard (/)"]
        UI_INTAKE["Patient Intake Terminal (/intake)"]
        UI_QUEUE["Tactical Triage Queue (/queue)"]
        UI_OFFLINE["Offline Operations Center (/offline)"]
        UI_COMPONENTS["Accessible UI Primitives (Radix / Tailwind / Lucide)"]
    end

    subgraph PROTOCOL_LAYER ["2. Clinical Protocol Layer (Deterministic)"]
        START_ENGINE["START Adult Protocol State Machine (START_ADULT_V1)"]
        CLINICAL_VALIDATOR["Vitals & Observations Validator"]
        AUDIT_LOGGER["Step-by-Step Reason Traversal Logger"]
    end

    subgraph AI_LAYER ["3. Hybrid AI Inference Layer (Firebase AI Logic)"]
        HYBRID_ROUTER["HybridInferenceService Router"]
        PREFLIGHT["Offline Pre-Flight & LanguageModel Probe"]
        DEVICE_AI["On-Device Chrome Gemini Nano (globalThis.LanguageModel)"]
        CLOUD_AI["Cloud Gemini 3.5 Flash (@firebase/ai)"]
        FALLBACK_AI["Clinical Regex Fallback Parser"]
    end

    subgraph STORAGE_LAYER ["4. Persistence & Sync Layer (Local-First)"]
        IDB_STORE["IndexedDB Store (idb@8.0.4)"]
        SYNC_ENGINE["Idempotent Sync Engine (FIFO Queue)"]
        RECONNECT["Online/Offline Reconnection Listener"]
    end

    subgraph FIREBASE_LAYER ["5. Firebase Cloud Backend"]
        FB_AUTH["Firebase Anonymous Authentication"]
        FB_APPCHECK["Firebase App Check Protection"]
        FB_STORE["Cloud Firestore (/triage_queue/{docId})"]
        FB_CONFIG["Firebase Remote Config (Dynamic Flags)"]
    end

    UI_INTAKE --> HYBRID_ROUTER
    HYBRID_ROUTER --> PREFLIGHT
    PREFLIGHT -->|Offline / Force Local| DEVICE_AI
    PREFLIGHT -->|Online & Available| CLOUD_AI
    DEVICE_AI -->|Unavailable| FALLBACK_AI
    CLOUD_AI -->|Failure / Timeout| DEVICE_AI

    DEVICE_AI --> CLINICAL_VALIDATOR
    CLOUD_AI --> CLINICAL_VALIDATOR
    FALLBACK_AI --> CLINICAL_VALIDATOR

    CLINICAL_VALIDATOR --> START_ENGINE
    START_ENGINE --> AUDIT_LOGGER
    AUDIT_LOGGER --> IDB_STORE

    IDB_STORE --> SYNC_ENGINE
    SYNC_ENGINE --> RECONNECT
    RECONNECT --> FB_STORE
    FB_AUTH --> FB_STORE
    FB_APPCHECK --> FB_STORE
    FB_CONFIG -.-> HYBRID_ROUTER
```

---

## 3. Hybrid AI Inference & Routing Sequence

The hybrid inference router follows a strict hierarchical decision tree designed to prevent accidental cloud leakage in disconnected field scenarios:

```mermaid
sequenceDiagram
    autonumber
    actor User as First Responder
    participant UI as Intake Interface
    participant Router as HybridInferenceService
    participant Probe as Pre-Flight Guard
    participant Nano as Gemini Nano (Local)
    participant Cloud as Cloud Gemini 3.5 (Firebase)
    participant Fallback as Regex Fallback Parser
    participant Protocol as START_ADULT_V1

    User->>UI: Enters tactical patient narrative
    UI->>Router: extractObservations(narrative, incidentId)
    Router->>Probe: Check navigator.onLine & forceLocal
    
    alt Offline OR forceLocal === true
        Probe-->>Router: Route to Local
        Router->>Nano: Prompt on-device LanguageModel
        alt Nano succeeds
            Nano-->>Router: Structured Observations
        else Nano not available / unsupported
            Router->>Fallback: Execute Deterministic Regex Parser
            Fallback-->>Router: Structured Observations
        end
    else Online AND Cloud Allowed
        Probe-->>Router: Route to Cloud
        Router->>Cloud: Call Firebase AI Logic
        alt Cloud succeeds
            Cloud-->>Router: Structured Observations + Cloud Summary
        else Cloud timeout / failure
            Router->>Nano: Fallback to on-device LanguageModel
            Nano-->>Router: Structured Observations
        end
    end

    Router->>Protocol: evaluateStartAdult(observations)
    Protocol-->>UI: Complete TriageRecord + InferenceAuditEntry
    UI-->>User: Display Immediate / Delayed / Minor / Expectant Badge
```

---

## 4. Deterministic START Clinical Protocol State Machine

The **Simple Triage and Rapid Treatment (START)** adult protocol evaluates patients along a strictly ordered decision tree:

```mermaid
stateDiagram-v2
    [*] --> CheckAmbulatory: Patient Encountered
    
    CheckAmbulatory --> MINOR: Yes (Ambulatory / Walking Wounded)
    CheckAmbulatory --> CheckBreathing: No (Non-Ambulatory)
    
    CheckBreathing --> CheckAirwayManeuver: Apneic (No spontaneous breathing)
    CheckBreathing --> CheckRespiratoryRate: Spontaneous Breathing Present
    
    CheckAirwayManeuver --> EXPECTANT: Still Apneic Post-Maneuver
    CheckAirwayManeuver --> IMMEDIATE: Breathing Resumes Post-Maneuver
    CheckAirwayManeuver --> IMMEDIATE: Maneuver Pending / Conservative
    
    CheckRespiratoryRate --> IMMEDIATE: RR > 30 bpm (Tachypnea)
    CheckRespiratoryRate --> IMMEDIATE: RR < 10 bpm (Severe Bradypnea)
    CheckRespiratoryRate --> CheckPerfusion: Normal Rate (10 - 30 bpm)
    
    CheckPerfusion --> IMMEDIATE: Radial Pulse Absent
    CheckPerfusion --> IMMEDIATE: Capillary Refill > 2 seconds
    CheckPerfusion --> CheckMentalStatus: Radial Pulse Present & Refill <= 2s
    
    CheckMentalStatus --> IMMEDIATE: Cannot Follow Simple Commands / Altered
    CheckMentalStatus --> DELAYED: Follows Commands & Stable Vitals
    
    MINOR --> [*]
    DELAYED --> [*]
    IMMEDIATE --> [*]
    EXPECTANT --> [*]
```

### Protocol Safety Guarantees:
- **No Hallucinations:** Priority is computed by pure TypeScript code, never by LLM tokens.
- **Fail-Safe Conservative Escalation:** Missing critical vital parameters automatically escalate the record and set `requiresHumanReview: true`.
- **Human Authority:** Field supervisors can override or confirm triage decisions at any time (`status: 'confirmed' | 'overridden'`).

---

## 5. Offline Storage & Synchronization Lifecycle

Lifeline Hybrid treats local storage as the primary source of truth, synchronizing upstream when network connectivity allows:

```mermaid
stateDiagram-v2
    [*] --> Ingested: Field Observation Recorded
    
    Ingested --> StoredLocally: Commit to IndexedDB (triage_records)
    StoredLocally --> Enqueued: Insert into offline_queue (status: pending)
    
    state ConnectivityCheck <<choice>>
    Enqueued --> ConnectivityCheck: Evaluate Network State
    
    ConnectivityCheck --> IdleInQueue: navigator.onLine === false
    ConnectivityCheck --> InFlight: navigator.onLine === true
    
    IdleInQueue --> InFlight: Window 'online' Event Triggered
    
    InFlight --> RemoteSuccess: Firestore Upsert (idempotencyKey)
    InFlight --> RetryBackoff: Firestore Error (Network / Quota)
    
    RetryBackoff --> InFlight: Exponential Retry (Attempt < 5)
    RetryBackoff --> PoisonQueue: Max Retries Exceeded (status: failed)
    
    RemoteSuccess --> Synced: Update triage_record syncState='synced'
    Synced --> Dequeued: Remove item from offline_queue
    Dequeued --> [*]
```

### Idempotency Guarantee:
Every queue entry is assigned an `idempotencyKey` constructed from `triage-{patientId}-{createdAt}`. Reconnect flushes send this key as part of the document payload. Subsequent sync attempts cannot generate duplicate records in Firestore.

---

## 6. Security Architecture & Threat Model

### Threat Vectors & Mitigations
| Threat Vector | Risk Level | Architectural Mitigation |
|---|:---:|---|
| **Unauthorized Remote Data Injection** | High | Scoped Firestore security rules (`firestore.rules`) enforce `request.auth != null` on `/triage_queue/{docId}`. Unauthenticated remote writes are rejected at the database boundary. |
| **Silent Cloud Egress in Tactical Zones** | Critical | Strict pre-flight check on `navigator.onLine` and `forceLocal` flag prevents browser from making HTTP/REST requests when radio silence is mandated. |
| **Data Loss via Tab/Browser Termination** | High | Write-ahead IndexedDB persistence executes asynchronously before UI state resolves. Unflushed queue items persist across browser crashes or device restarts. |
| **LLM Output Hallucination / Drift** | Critical | Strict Zod validation on AI output schema (`StructuredObservationsSchema`). START protocol engine runs purely in deterministic code. |
| **Replay Attacks & Queue Duplication** | Medium | Deduplication layer in `SyncEngine` checks `inFlightKeys` set and filters by `idempotencyKey` on both client and Firestore layers. |
