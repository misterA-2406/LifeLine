# Lifeline Hybrid — Offline-First Disaster Triage PWA

## Problem
In mass-casualty disasters—earthquakes, wildfires, or structural collapses—cellular and electrical grids fail immediately. First responders cannot wait on cloud APIs while sorting patients during the critical "golden hour." Yet frontline medics need fast observation capture, structured vital extraction, and rapid hospital staging handoffs without cognitive overload.

## Solution
**Lifeline Hybrid** is an offline-first Emergency Medical Services (EMS) field triage Progressive Web App built for **#BuildHybridAI 2026 (Web / Chrome Track)**.

It pairs **Firebase AI Logic** hybrid inference (on-device Gemini Nano and cloud Gemini) with a **100% deterministic `START_ADULT_V1` clinical engine**. Crucially, **AI never determines triage urgency or START color tags**. AI only assists with noisy narrative extraction and hospital handoff checklists; deterministic mathematical rules determine patient priority.

## How We Used Firebase AI Logic
Lifeline uses the `@firebase/ai` SDK (`GoogleAIBackend`) with dynamic inference policies:
- **Online Hybrid (`PREFER_ON_DEVICE`)**: Requests on-device Gemini Nano via Chrome Prompt API (`window.LanguageModel`), gracefully falling back to Cloud Gemini (`gemini-3.5-flash-lite`).
- **Airgap / Blackout (`ONLY_ON_DEVICE`)**: Strictly enforces local-only inference with zero network egress.
- **Truthful Provenance**: Telemetry badges truthfully show whether inference ran on-device via Firebase AI Logic, in the cloud, through a server proxy, or via deterministic regex parsing. It never falsely claims AI success when fallbacks execute.
- **App Check Protection**: Enforced on Firebase project `fir-5013d` with reCAPTCHA Enterprise (`ReCaptchaEnterpriseProvider`) and debug token support to protect Firebase AI Logic and Cloud Firestore endpoints.

## Features
- **Deterministic START Decision Tree**: Step-by-step mathematical evaluation (Ambulatory → Respiratory Rate → Radial Pulse → Mental Status) with an immutable audit log and mandatory supervisor override justification.
- **Local-First Write-Ahead Commit**: Records save to browser IndexedDB before any network egress, with automatic idempotent synchronization to Cloudflare KV and Cloud Firestore upon reconnection.
- **Voice & Scenario Presets**: Instant clinical presets and Web Speech voice intake designed for gloved tactical responders.
- **On-Demand Health Check**: Minimal diagnostic probe verifying Firebase AI Logic latency, App Check status, and real runtime source.

## Impact
Lifeline Hybrid guarantees that field triage continues seamlessly during total communications blackout. By eliminating AI hallucination from clinical urgency tagging and ensuring truthful runtime telemetry, responders and receiving hospitals maintain unbroken situational awareness.

## What's Next
- Multi-responder peer-to-peer sync over local Wi-Fi / Bluetooth WebRTC mesh.
- JumpSTART pediatric protocol integration.
- Hardware barcode and NFC wristband scanning.

## Built With
- **Firebase**: Firebase AI Logic (`firebase/ai`), Cloud Firestore, Firebase App Check (reCAPTCHA Enterprise), Remote Config, Firebase Authentication (`fir-5013d`)
- **Chrome Built-in AI**: Gemini Nano via Chrome Prompt API (`window.LanguageModel`)
- **Cloud Gemini**: Gemini 3.5 Flash Lite (`gemini-3.5-flash-lite` via Firebase AI Logic & `@google/genai` fallback)
- **Web Platform**: TypeScript, React 19, Tailwind CSS v4, Vite PWA, IndexedDB (`idb`), Cloudflare Workers (`https://lifeline.madnan08122.workers.dev`)

*Disclaimer: Lifeline Hybrid is a synthetic emergency triage simulation prototype for research and hackathon evaluation. It is not a certified medical device and is not intended for real-world clinical care.*
