# Demo Video Generation Toolchain

This directory contains standalone automation scripts used to produce the cinematic 1080p demo video for Lifeline Hybrid (#BuildHybridAI 2026).

---

## Tool Overview

| Script | Runtime | Purpose |
|---|---|---|
| `generate_narration.js` | Node.js (`@google/genai`) | Synthesizes 8 audio scenes using Gemini multimodal TTS API from the demo script. |
| `finish_scenes.js` | Node.js | Adjusts audio scene pacing and durations for seamless voiceover transitions. |
| `build_audio_track.js` | Node.js / SoX | Mixes voiceover narration with ambient background music and SFX (ducking audio). |
| `record_cinematic_session.js` | Node.js (Playwright) | Automates end-to-end browser walkthrough in high-res viewport (1920x1080). |
| `record_browser_session.sh` | Bash / Playwright CLI | Alternative headless CLI browser recording harness. |
| `render_overlay_cards.js` | Node.js (Playwright) | Generates crisp SVG/PNG title cards and status overlays for video scenes. |
| `assemble_master_video.py` | Python 3 / FFmpeg | Concatenates footage, overlays, audio track, intro, and outro into final MP4/WebM. |

---

## Prerequisites

1. **FFmpeg**: Installed and available in system `PATH`.
2. **Node.js**: v18+ with `playwright` and `@google/genai`.
3. **Python 3**: With `subprocess` and standard libraries.
4. **Gemini API Key**: Set in `GEMINI_API_KEY` for narration synthesis.

---

## Typical Pipeline Execution

```bash
# 1. Generate audio voiceover scenes
node tools/demo-video/generate_narration.js

# 2. Build mixed audio track (voice + ambient + SFX)
node tools/demo-video/build_audio_track.js

# 3. Render telemetry overlay badges
node tools/demo-video/render_overlay_cards.js

# 4. Record automated browser session
node tools/demo-video/record_cinematic_session.js

# 5. Assemble master video with FFmpeg
python tools/demo-video/assemble_master_video.py
```
