# Lifeline Hybrid — Hackathon Submission Answers
**Hackathon:** #BuildHybridAI 2026 (Web / Chrome Track)  
**Project Name:** Lifeline Hybrid  
**License:** Apache 2.0  

---

## 1. General Info

* **Project Name:**  
  `Lifeline Hybrid`

* **Elevator Pitch (Tagline):**  
  `When communications fail, care doesn't stop. Lifeline Hybrid is an offline-first emergency field triage and hybrid AI resilience system built for disaster response where internet connectivity is unreliable or unavailable.`

---

## 2. Project Story (About the Project)

### Inspiration
During major disasters, severe weather events, or infrastructure blackouts, cellular and cloud communications fail precisely when emergency medical services (EMS) need them most. First responders in the field are left stranded without connectivity, while traditional software tools crash or freeze when offline. We were inspired to build a system that guarantees zero data loss and continuous operational capability during total communications blackout while leveraging state-of-the-art hybrid AI when online.

### What We Learned
We learned the architectural nuances of building truly resilient local-first applications. Relying solely on cloud connectivity in emergency triage is a single point of failure. By combining IndexedDB write-ahead persistence with a deterministic START protocol engine, we discovered how on-device AI (Chrome Gemini Nano) and Firebase Cloud AI can coexist seamlessly with local fallback parsers to ensure absolute clinical consistency and auditability.

### How We Built It
Lifeline Hybrid is built as a progressive full-stack application using **React 19, Vite, TypeScript, Tailwind CSS, and an Express backend** with **Firebase (Firestore and Auth)** and **IndexedDB**. 
- **Deterministic Triage Engine:** Implements the audited `START_ADULT_V1` (Simple Triage and Rapid Treatment) protocol in pure TypeScript. Triage priority (Immediate P1, Delayed P2, Minor P3, Expectant P4) is computed entirely by deterministic rules—ensuring AI assists with observation extraction but never assigns medical triage tags.
- **Hybrid AI Pre-Flight Guard:** A sophisticated routing layer (`runHybridInference`) checks network status, blackout simulation flags, and API availability before routing observations to Firebase AI (Cloud Gemini), Chrome Gemini Nano, or the local deterministic parser.
- **Local-First Sync Engine:** Write-ahead commits store patient records instantly in IndexedDB and queue them in an idempotent FIFO sync buffer that automatically flushes to Firestore upon network restoration.

### Challenges We Faced
1. **Airgap Reliability:** Ensuring 100% of triage workflows remain functional under simulated complete network blackout without throwing unhandled exceptions. We solved this with pre-flight network interceptors and graceful local fallbacks.
2. **Clinical Safety & Guardrails:** Preventing prompt injection or ambiguous LLM outputs from corrupting life-critical triage priority tags. We resolved this by isolating AI strictly as an *observation extractor*, enforcing hard programmatic triage gating via the START protocol.

---

## 3. Built With (Tags)
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Firebase (Firestore & Auth)
- IndexedDB (`idb`)
- Google GenAI SDK (`@google/genai`)
- Express
- PWA (Progressive Web App)
- Node.js

---

## 4. "Try It Out" Links
- **Live Application Demo:** `https://ais-dev-gytpsdzucshph34wjmahxr-126716732719.europe-west2.run.app`
- **Shared App URL:** `https://ais-pre-gytpsdzucshph34wjmahxr-126716732719.europe-west2.run.app`
- **Cinematic Demo Video (81s):** Available in application header ("Watch Demo") and app artifacts (`/.aistudio/artifacts/computer_use/lifeline_hybrid_cinematic_demo.mp4`)
- **GitHub Repository:** Public repository with Apache 2.0 License

---

## 5. Project Media
- **Image Gallery:** Includes high-fidelity screenshots of the Field Stage (`lifeline_desktop_field_stage.png`), Patient Intake & Scenarios (`lifeline_desktop_assessed.png`), and Hybrid Resilience Telemetry (`lifeline_desktop_resilience.png`).
- **Cinematic Product Video:** 1080p 30FPS master video with human voiceover narration, ducked ambient soundtrack, and SFX.

---

## 6. Additional Info (For Judges & Organizers)

* **Submitter Type:** Individual / Team
* **Country of Residence:** [Select your country of residence]
* **Organization Name (if applicable):** Independent / Academic / Hackathon Team
* **Project Start Date:** 11-11-2026 (or start of hackathon period)
* **Is your project new, or did it exist before Nov 11, 2026?**  
  `New project built from scratch specifically for #BuildHybridAI 2026.`
* **Which Platform(s) did you use to build your project?**  
  [x] Web (Chrome)
* **Explain how your project meets the main technology requirement:**  
  Lifeline Hybrid directly fulfills the #BuildHybridAI challenge by demonstrating a true hybrid edge-to-cloud AI architecture. It integrates Firebase AI Logic and Cloud Gemini for enriched clinical intake and hospital handover when online, while seamlessly falling back to on-device Chrome Gemini Nano and local deterministic START protocol algorithms during simulated or actual network blackouts, persisting all state locally via IndexedDB with automatic cloud synchronization upon reconnection.
* **Working Demo URL:**  
  `https://ais-dev-gytpsdzucshph34wjmahxr-126716732719.europe-west2.run.app`
* **Testing Instructions & Credentials:**  
  1. Open the live demo URL in Chrome.
  2. **Test Scenario Presets:** Click any instant mass-casualty scenario (e.g., *Industrial Fire / Burn* or *Subway Crush*) on the Patient Intake panel and click **Process Instant Triage** to observe deterministic START protocol assignment.
  3. **Test Offline Blackout Resilience:** Click the **Simulate Blackout** button in the top header. Notice the Airgap Shield activate. Add a patient observation or click **Seed 4-Casualty Drill**. Records save instantly to IndexedDB without cloud connectivity.
  4. **Test Reconnection Sync:** Click **Restore Comms**. The idempotent sync queue automatically flushes records to Firestore in real-time.
  5. **Review AI & Sync Telemetry:** Scroll down to the *Runtime Telemetry & Resilience* panel to inspect inference latencies, sync status, and storage quotas.
* **Open-Source License URL:**  
  `https://github.com/aistudio-applets/lifeline-hybrid/blob/main/LICENSE` (Apache 2.0)
* **Eligibility Confirmations:**  
  [x] I, and, if applicable, all of my teammates, are at least the age of majority where I reside.  
  [x] I, and, if applicable, all of my teammates, are from an eligible jurisdiction to compete.  
  [x] I, and, if applicable, all of my teammates, are not employees, representatives nor agents of the Promotion Entities of this hackathon.
