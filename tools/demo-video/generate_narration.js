import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const audioDir = path.join(__dirname, 'audio_scenes');

function loadEnvKey(varName) {
  if (process.env[varName]?.trim()) {
    return process.env[varName].trim();
  }
  for (const envFile of ['.env.local', '.env']) {
    const p = path.join(repoRoot, envFile);
    if (fs.existsSync(p)) {
      const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx === -1) continue;
        const k = trimmed.slice(0, eqIdx).trim();
        if (k === varName) {
          return trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
        }
      }
    }
  }
  try {
    const pgrep = execSync('pgrep -f "tsx server.ts" || true').toString().trim().split('\n')[0];
    if (pgrep && fs.existsSync(`/proc/${pgrep}/environ`)) {
      const env = fs.readFileSync(`/proc/${pgrep}/environ`, 'utf8');
      const match = env.split('\0').find((k) => k.startsWith(`${varName}=`));
      if (match) return match.slice(varName.length + 1);
    }
  } catch {
    // Ignore on non-Linux or when server isn't running
  }
  return '';
}

function wrapPcmAsWav(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  if (pcmBuffer.length >= 4 && pcmBuffer.subarray(0, 4).toString('ascii') === 'RIFF') {
    return pcmBuffer;
  }
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

export const DEMO_SCENES = [
  {
    id: 1,
    kind: 'intro',
    step: 'INTRO · #BUILDHYBRIDAI 2026',
    title: 'WHEN COMMUNICATIONS FAIL',
    sub: 'Offline-First Emergency Field Triage · Web / Chrome Track',
    minDurationSec: 10.0,
    padAfterSec: 1.4,
    text: 'When disasters strike, cellular networks collapse in seconds—leaving paramedics to sort mass casualties blind. This is Lifeline Hybrid: offline-first field triage engineered for Chrome and Firebase.',
  },
  {
    id: 2,
    kind: 'ui',
    step: '01 · AUTHENTICATED HYBRID STATE',
    title: 'ONLINE · HYBRID AI ACTIVE',
    sub: 'Authenticated responder • Online · Hybrid AI Active • IndexedDB synchronized',
    minDurationSec: 15.0,
    padAfterSec: 2.2,
    text: 'We open on our live Cloudflare Workers deployment on Firebase project f-i-r-5013d. The operational bar confirms Hybrid AI is active, IndexedDB is synchronized, and our responder is signed in via Firebase Auth to Cloud Firestore.',
  },
  {
    id: 3,
    kind: 'ui',
    step: '02 · HYBRID EDGE-TO-CLOUD AI',
    title: 'FIREBASE AI LOGIC · NANO + CLOUD',
    sub: 'InferenceMode.PREFER_ON_DEVICE (gemini-nano) • Cloud Gemini 3.5 Flash Lite handoff',
    minDurationSec: 26.0,
    padAfterSec: 3.5,
    text: 'Let us triage an industrial burn casualty. Using Firebase AI Logic with prefer on device, Lifeline invokes on-device Gemini Nano—verified as gemini-nano, source on device—while Cloud Gemini 3.5 Flash Lite synthesizes receiving-hospital logistics.',
  },
  {
    id: 4,
    kind: 'ui',
    step: '03 · DETERMINISTIC CLINICAL SAFETY',
    title: 'START_ADULT_V1 & HUMAN OVERRIDE',
    sub: 'AI extracts vitals only • Deterministic P1 RED Tag • Mandatory override audit',
    minDurationSec: 24.0,
    padAfterSec: 3.0,
    text: 'AI extracts physiological observations only—it never assigns triage tags. The audited START Adult V1 tree deterministically assigns P1 Red Tag Immediate, and supervisor confirmations or overrides require documented clinical justification.',
  },
  {
    id: 5,
    kind: 'ui',
    step: '04 · COMMS BLACKOUT & WRITE-AHEAD SYNC',
    title: 'ZERO-EGRESS INDEXEDDB → FIRESTORE',
    sub: 'Airgap Shield blocks cloud egress • IndexedDB write-ahead • Auto Cloud Firestore sync',
    minDurationSec: 26.0,
    padAfterSec: 3.2,
    text: 'Now we simulate a total communications blackout. The Airgap Shield halts all cloud egress as we triage a subway crush casualty directly into browser IndexedDB. When comms return, Lifeline automatically flushes the record to Cloud Firestore.',
  },
  {
    id: 6,
    kind: 'ui',
    step: '05 · RUNTIME TELEMETRY & APP CHECK',
    title: 'VERIFIED PROVENANCE & RECAPTCHA',
    sub: 'Chrome Gemini Nano: available • Provider: firebase_ai_logic • App Check: reCAPTCHA active',
    minDurationSec: 23.0,
    padAfterSec: 3.0,
    text: 'In Runtime Telemetry and Resilience, we inspect live runtime proof: Chrome Gemini Nano is available, actual provider is firebase ai logic, App Check is reCAPTCHA active on fir-5013d, and zero records remain pending in Firestore.',
  },
  {
    id: 7,
    kind: 'ui',
    step: '06 · PRIORITY QUEUE & AUDIT TRAIL',
    title: 'TACTICAL TRIAGE QUEUE',
    sub: 'Priority-sorted casualties • Synced to Cloud Firestore • Immutable rule trace',
    minDurationSec: 13.0,
    padAfterSec: 2.0,
    text: 'Finally, the Tactical Triage Queue displays every casualty sorted by clinical urgency, synchronized to Cloud Firestore, and backed by an immutable decision audit trail.',
  },
  {
    id: 8,
    kind: 'outro',
    step: 'OUTRO · #BUILDHYBRIDAI 2026',
    title: 'LIFELINE HYBRID',
    sub: 'When communications fail, care continues.',
    minDurationSec: 9.5,
    padAfterSec: 1.5,
    text: 'Lifeline Hybrid: true edge-to-cloud AI, deterministic START clinical safety, and zero-loss offline resilience. Built for BuildHybridAI 2026.',
  },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getWavDurationSec(wavPath) {
  const out = execSync(
    `ffprobe -i "${wavPath}" -show_entries format=duration -v quiet -of csv="p=0"`
  )
    .toString()
    .trim();
  const parsed = Number.parseFloat(out);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function generateAll() {
  const skipExisting = process.argv.includes('--skip-existing') || process.env.SKIP_EXISTING === '1';
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlyIds = onlyArg
    ? new Set(
        onlyArg
          .slice('--only='.length)
          .split(',')
          .map((x) => Number.parseInt(x.trim(), 10))
          .filter(Number.isFinite)
      )
    : null;

  const key = loadEnvKey('GEMINI_API_KEY');
  if (!key && !skipExisting) {
    console.error(
      'GEMINI_API_KEY is required for narration synthesis. Set GEMINI_API_KEY in your shell or .env.'
    );
    process.exit(1);
  }

  const ai = key
    ? new GoogleGenAI({
        apiKey: key,
        apiVersion: 'v1alpha',
      })
    : null;

  fs.mkdirSync(audioDir, { recursive: true });
  console.log('Generating/validating narration scenes for Lifeline Hybrid (#BuildHybridAI 2026)...');

  const timelineScenes = [];

  for (const scene of DEMO_SCENES) {
    const outPath = path.join(audioDir, `scene_${scene.id}.wav`);
    const shouldGenerate =
      (!onlyIds || onlyIds.has(scene.id)) && (!skipExisting || !fs.existsSync(outPath));

    if (shouldGenerate) {
      if (!ai) {
        console.error(`Missing GEMINI_API_KEY while trying to generate Scene ${scene.id}.`);
        process.exit(1);
      }
      console.log(`Generating Scene ${scene.id}: ${scene.title}...`);
      let written = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-tts',
            contents: scene.text,
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Fenrir' },
                },
              },
            },
          });

          const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!audioData) {
            throw new Error('Empty audio inlineData returned from Gemini TTS');
          }
          const wavBuffer = wrapPcmAsWav(Buffer.from(audioData, 'base64'), 24000, 1, 16);
          fs.writeFileSync(outPath, wavBuffer);
          written = true;
          break;
        } catch (err) {
          console.warn(
            `Attempt ${attempt}/3 failed for Scene ${scene.id}: ${err?.message || err}`
          );
          if (attempt < 3) {
            await sleep(attempt * 12000);
          }
        }
      }
      if (!written) {
        console.error(`Failed to synthesize Scene ${scene.id} after 3 attempts.`);
        process.exit(1);
      }
      // Gentle pacing between TTS requests to avoid burst rate limits
      await sleep(3000);
    }

    const audioDurationSec = fs.existsSync(outPath) ? getWavDurationSec(outPath) : scene.minDurationSec - scene.padAfterSec;
    const slotDurationSec = Number(
      Math.max(scene.minDurationSec, Math.ceil((audioDurationSec + scene.padAfterSec) * 10) / 10).toFixed(2)
    );

    console.log(
      `✓ Scene ${scene.id} (${scene.kind}): audio=${audioDurationSec.toFixed(2)}s, slot=${slotDurationSec.toFixed(2)}s`
    );

    timelineScenes.push({
      id: scene.id,
      kind: scene.kind,
      step: scene.step,
      title: scene.title,
      sub: scene.sub,
      audioFile: `scene_${scene.id}.wav`,
      audioDurationSec: Number(audioDurationSec.toFixed(3)),
      slotDurationSec,
      leadInSec: scene.kind === 'intro' ? 0.6 : 0.7,
    });
  }

  let cursorSec = 0;
  for (const s of timelineScenes) {
    s.startSec = Number(cursorSec.toFixed(3));
    s.endSec = Number((cursorSec + s.slotDurationSec).toFixed(3));
    cursorSec = s.endSec;
  }

  const totalDurationSec = Number(cursorSec.toFixed(2));
  const timeline = {
    generatedAt: new Date().toISOString(),
    totalDurationSec,
    scenes: timelineScenes,
  };

  const timelinePath = path.join(audioDir, 'timeline.json');
  fs.writeFileSync(timelinePath, JSON.stringify(timeline, null, 2));
  console.log(`\n✓ Wrote timeline manifest (${totalDurationSec}s total) -> ${timelinePath}`);
  if (totalDurationSec > 175) {
    console.warn(`Warning: Total duration (${totalDurationSec}s) is close to 180s ceiling!`);
  }
}

if (path.resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  generateAll().catch((err) => {
    console.error('Fatal narration generation error:', err);
    process.exit(1);
  });
}
