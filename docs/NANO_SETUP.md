# Chrome Gemini Nano Setup & Verification Guide

This guide documents the exact configuration required to enable, verify, and run on-device Gemini Nano via the Chrome Prompt API (`window.LanguageModel`) in Lifeline Hybrid.

---

## 1. Supported Environments & Hardware Requirements

| Requirement | Minimum Specification | Recommended |
|---|---|---|
| **Browser** | Google Chrome (version 128+ for Early Preview, 131+ Dev/Canary, 133+ stable with Prompt API) | Chrome 132+ Canary / Dev or current Stable with AI flags |
| **Operating System** | Windows 10/11, macOS 13+ (Ventura or later), Linux, ChromeOS (Platform 16000+) | Windows 11 64-bit or macOS Sonoma (Apple Silicon) |
| **Available Storage** | At least 22 GB free disk space on root volume (enforced by Chrome optimization guide) | 30+ GB free SSD space |
| **GPU / VRAM** | Integrated or discrete GPU with ≥ 4 GB VRAM | Discrete GPU (NVIDIA RTX / AMD Radeon) or Apple Silicon M-series |
| **Network** | Unmetered connection (for initial ~1.5 GB model download) | Broadband Wi-Fi |

> [!IMPORTANT]
> Gemini Nano will **not** download on metered connections or volumes with less than 22 GB available disk space.

---

## 2. Chrome Flags Configuration

Navigate to `chrome://flags` in Google Chrome and configure the following flags:

1. **Enables optimization guide on device**:
   - URL: `chrome://flags/#optimization-guide-on-device-model`
   - Set to: **Enabled BypassPerfRequirement** (or *Enabled*)

2. **Prompt API for Gemini Nano**:
   - URL: `chrome://flags/#prompt-api-for-gemini-nano`
   - Set to: **Enabled**

3. Relaunch Google Chrome completely.

---

## 3. Trigger Model Download & Verify Component Status

1. Open a new Chrome tab and navigate to:
   ```
   chrome://components
   ```
2. Locate the component:
   **Optimization Guide On Device Model**
3. Check status:
   - If version is `0.0.0.0`, click **Check for update**.
   - Chrome will begin downloading the model weights (~1.5 GB).
   - Once complete, the version will update (e.g., `2024.11.x.x` or later) and status will read **Up-to-date**.

---

## 4. Verify in DevTools Console

Open Chrome DevTools (`F12` or `Ctrl+Shift+I` / `Cmd+Option+I`) on any webpage or `localhost:3000`, open the **Console**, and run:

```javascript
// Step 1: Check if LanguageModel global exists
console.log("LanguageModel available:", typeof window.LanguageModel !== "undefined");

// Step 2: Query availability
const availability = await window.LanguageModel.availability();
console.log("Nano availability:", availability);
// Expected: "available" (or "readily")
```

If `availability` returns `"downloadable"` or `"after-download"`, trigger the download directly from the browser:

```javascript
const session = await window.LanguageModel.create({
  monitor(m) {
    m.addEventListener("downloadprogress", (e) => {
      console.log(`Downloaded ${Math.round((e.loaded / e.total) * 100)}%`);
    });
  }
});
console.log("Model downloaded and session initialized!");
session.destroy();
```

---

## 5. Lifeline Hybrid Runtime Behavior

When Gemini Nano is loaded:
1. **Online Hybrid Mode**: The app executes Firebase AI Logic (`InferenceMode.PREFER_ON_DEVICE`). If Nano runs, it displays:
   `Firebase AI Logic · On-device Gemini Nano`
2. **Airgap / Blackout Mode**: Pre-flight guards strictly block all network traffic. Nano executes locally with zero cloud egress.
3. **Fallback Guard**: If Gemini Nano is not loaded (`unavailable`, `unsupported`, or `downloadable`), Lifeline instantly cascades to the deterministic clinical regex parser. AI **never** overrides the clinical START protocol.

---

## 6. Troubleshooting Common Issues

| Issue | Probable Cause | Remedy |
|---|---|---|
| `LanguageModel` is `undefined` | Chrome flags not enabled or Chrome version too low | Verify flags in `chrome://flags` and ensure Chrome version is 128+. Restart Chrome. |
| Component version stays `0.0.0.0` | Disk space < 22 GB or metered connection | Free root drive space; disable metered connection setting in OS. |
| `availability()` returns `"unavailable"` | Incompatible GPU / insufficient VRAM | Set flag `#optimization-guide-on-device-model` to `Enabled BypassPerfRequirement`. |
| Download stalls at 0% | Enterprise proxy or firewall blocking Google CDN | Allow `*.gvt1.com` and `*.google.com` through firewall. |
