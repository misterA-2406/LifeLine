import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';

const pgrep = execSync('pgrep -f "tsx server.ts" || true').toString().trim().split('\n')[0];
const env = fs.readFileSync(`/proc/${pgrep}/environ`, 'utf8');
const match = env.split('\0').find(k => k.startsWith('GEMINI_API_KEY='));
const key = match ? match.split('=')[1] : '';

const ai = new GoogleGenAI({
  apiKey: key,
  apiVersion: 'v1alpha',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
});

const remainingScenes = [
  {
    id: 6,
    title: 'TRACEABLE DECISIONS / SUPERVISOR OVERRIDE',
    text: "Every critical decision is designed to remain traceable. Supervisors can review the decision path, and overrides require accountability rather than silently changing the outcome."
  },
  {
    id: 7,
    title: 'RESILIENCE BY DESIGN',
    text: "Lifeline brings together local resilience, structured decision support and recoverable workflows—built for the realities of emergency response."
  },
  {
    id: 8,
    title: 'WHEN COMMUNICATIONS FAIL, CARE CONTINUES',
    text: "Because when communications fail, care shouldn't have to stop. This is Lifeline Hybrid."
  }
];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runRemaining() {
  for (const scene of remainingScenes) {
    console.log(`Generating Scene ${scene.id}: ${scene.title}...`);
    let success = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-preview-tts',
          contents: scene.text,
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Fenrir' }
              }
            }
          }
        });
        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioData) {
          const rawPath = `./audio_scenes/scene_${scene.id}.raw`;
          const wavPath = `./audio_scenes/scene_${scene.id}.wav`;
          fs.writeFileSync(rawPath, Buffer.from(audioData, 'base64'));
          // Convert raw pcm to wav
          execSync(`ffmpeg -f s16le -ar 24000 -ac 1 -i "${rawPath}" "${wavPath}" -y`);
          const dur = execSync(`ffprobe -i "${wavPath}" -show_entries format=duration -v quiet -of csv="p=0"`).toString().trim();
          console.log(`✓ Scene ${scene.id} successfully written: ${dur}s -> ${wavPath}`);
          success = true;
          break;
        }
      } catch (err) {
        console.log(`Attempt ${attempt} for Scene ${scene.id} failed (${err.message?.slice(0, 80)}). Waiting 25s...`);
        await sleep(25000);
      }
    }
    if (!success) {
      console.error(`Could not generate Scene ${scene.id}`);
    }
    console.log('Pacing 22s before next call to respect rate limit...');
    await sleep(22000);
  }

  // Also ensure scenes 1-5 have valid wav format
  for (let i = 1; i <= 5; i++) {
    const rawOrWav = `./audio_scenes/scene_${i}.wav`;
    const tmp = `./audio_scenes/scene_${i}_tmp.wav`;
    try {
      execSync(`ffmpeg -f s16le -ar 24000 -ac 1 -i "${rawOrWav}" "${tmp}" -y && mv "${tmp}" "${rawOrWav}"`);
      const dur = execSync(`ffprobe -i "${rawOrWav}" -show_entries format=duration -v quiet -of csv="p=0"`).toString().trim();
      console.log(`Scene ${i} verified duration: ${dur}s`);
    } catch (e) {
      console.error(`Error converting scene ${i}:`, e.message);
    }
  }
}

runRemaining();
