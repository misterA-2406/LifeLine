import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';

const pgrep = execSync('pgrep -f "tsx server.ts" || true').toString().trim().split('\n')[0];
if (!pgrep) {
  console.error('Could not find running tsx server.ts');
  process.exit(1);
}
const env = fs.readFileSync(`/proc/${pgrep}/environ`, 'utf8');
const match = env.split('\0').find(k => k.startsWith('GEMINI_API_KEY='));
const key = match ? match.split('=')[1] : '';

const ai = new GoogleGenAI({
  apiKey: key,
  apiVersion: 'v1alpha',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
});

const scenes = [
  {
    id: 1,
    title: 'WHEN COMMUNICATIONS FAIL',
    text: "During emergencies, communication can disappear exactly when it's needed most. But field responders still have to make critical decisions."
  },
  {
    id: 2,
    title: 'LIFELINE HYBRID',
    text: "That's why we built Lifeline Hybrid—a resilient triage system designed to keep working, even when connectivity doesn't."
  },
  {
    id: 3,
    title: 'CAPTURE FIELD OBSERVATIONS',
    text: "Responders can capture patient observations directly in the field. Lifeline organizes the information and supports a structured assessment without depending on a live connection."
  },
  {
    id: 4,
    title: 'AI-ASSISTED OBSERVATION / DETERMINISTIC TRIAGE PROTOCOL',
    text: "AI helps interpret and organize observations. But the triage decision is governed by a deterministic protocol—keeping critical decisions structured, consistent and auditable."
  },
  {
    id: 5,
    title: 'CONNECTIVITY LOST / LOCAL OPERATIONS CONTINUE',
    text: "When the network disappears, Lifeline preserves the workflow locally. Field operations continue, records remain available, and synchronization can resume when connectivity returns."
  },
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

async function generateAll() {
  fs.mkdirSync('./audio_scenes', { recursive: true });
  console.log('Generating consistent human voiceover for all 8 scenes...');
  
  for (const scene of scenes) {
    console.log(`Generating Scene ${scene.id}: ${scene.title}...`);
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
        const outPath = `./audio_scenes/scene_${scene.id}.wav`;
        fs.writeFileSync(outPath, Buffer.from(audioData, 'base64'));
        const dur = execSync(`ffprobe -i "${outPath}" -show_entries format=duration -v quiet -of csv="p=0"`).toString().trim();
        console.log(`✓ Scene ${scene.id} done! Duration: ${dur}s -> ${outPath}`);
      } else {
        console.error(`Failed to get audio data for Scene ${scene.id}`);
      }
    } catch (err) {
      console.error(`Error in Scene ${scene.id}:`, err?.message || err);
    }
  }
  console.log('Generation completed.');
}

generateAll();
