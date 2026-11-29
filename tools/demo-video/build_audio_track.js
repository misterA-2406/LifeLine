import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const audioDir = path.join(__dirname, 'audio_scenes');
const mixDir = path.join(__dirname, 'audio_mix');
const timelinePath = path.join(audioDir, 'timeline.json');

if (!fs.existsSync(timelinePath)) {
  console.error(
    `Missing ${timelinePath}. Run "node tools/demo-video/generate_narration.js" first.`
  );
  process.exit(1);
}

const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
const totalSec = Math.max(10, Math.ceil(timeline.totalDurationSec));
const scenes = timeline.scenes;

fs.mkdirSync(mixDir, { recursive: true });

console.log('1. Synthesizing tactical UI & sync SFX...');
execSync(
  `ffmpeg -f lavfi -i "sine=frequency=700:duration=0.08,afade=t=out:st=0.02:d=0.06,volume=0.3" "${path.join(mixDir, 'sfx_click.wav')}" -y`
);
execSync(
  `ffmpeg -f lavfi -i "sine=frequency=880:duration=1.2,afade=t=out:st=0.1:d=1.1,volume=0.35" -f lavfi -i "sine=frequency=1320:duration=1.0,afade=t=out:st=0.05:d=0.95,volume=0.25" -filter_complex "[0:a][1:a]amix=inputs=2,aecho=0.8:0.88:40:0.3" "${path.join(mixDir, 'sfx_triage_confirm.wav')}" -y`
);
execSync(
  `ffmpeg -f lavfi -i "sine=frequency=95:duration=0.6,afade=t=in:st=0:d=0.05,afade=t=out:st=0.3:d=0.3,volume=0.4" "${path.join(mixDir, 'sfx_blackout.wav')}" -y`
);
execSync(
  `ffmpeg -f lavfi -i "sine=frequency=523.25:duration=1.8,afade=t=out:st=0.2:d=1.6,volume=0.25" -f lavfi -i "sine=frequency=783.99:duration=1.6,afade=t=out:st=0.2:d=1.4,volume=0.2" -f lavfi -i "sine=frequency=1046.50:duration=1.4,afade=t=out:st=0.1:d=1.3,volume=0.15" -filter_complex "[0:a][1:a][2:a]amix=inputs=3,aecho=0.8:0.8:50:0.35" "${path.join(mixDir, 'sfx_sync.wav')}" -y`
);

console.log(`2. Synthesizing ${totalSec}s ambient background score...`);
const fadeOutStart = Math.max(1, totalSec - 2);
const ambientPath = path.join(mixDir, 'ambient_track.wav');
const synthCmd = `ffmpeg -f lavfi -i "sine=frequency=55:duration=${totalSec},volume=0.18" \
-f lavfi -i "sine=frequency=110:duration=${totalSec},volume=0.14" \
-f lavfi -i "sine=frequency=164.81:duration=${totalSec},volume=0.10" \
-f lavfi -i "sine=frequency=220:duration=${totalSec},volume=0.06" \
-f lavfi -i "sine=frequency=48:duration=0.15,afade=t=in:st=0:d=0.02,afade=t=out:st=0.05:d=0.10,volume=0.55" \
-filter_complex "\
[0:a][1:a][2:a][3:a]amix=inputs=4[drone_raw]; \
[drone_raw]lowpass=f=600,flanger=delay=5:depth=2:regen=20:width=80:speed=0.2,afade=t=in:st=0:d=2.0,afade=t=out:st=${fadeOutStart}:d=2.0[drone]; \
[4:a]adelay=1000|1000[hb1]; \
[4:a]adelay=1220|1220,volume=0.7[hb1b]; \
[4:a]adelay=2500|2500[hb2]; \
[4:a]adelay=2720|2720,volume=0.7[hb2b]; \
[4:a]adelay=4000|4000[hb3]; \
[4:a]adelay=4220|4220,volume=0.7[hb3b]; \
[4:a]adelay=5500|5500[hb4]; \
[4:a]adelay=5720|5720,volume=0.7[hb4b]; \
[4:a]adelay=7000|7000[hb5]; \
[4:a]adelay=7220|7220,volume=0.7[hb5b]; \
[drone][hb1][hb1b][hb2][hb2b][hb3][hb3b][hb4][hb4b][hb5][hb5b]amix=inputs=11:normalize=0[ambient_score]" \
-map "[ambient_score]" "${ambientPath}" -y`;

execSync(synthCmd);

console.log('3. Ducking ambient music and mixing with narration + SFX...');
const speechWindows = scenes.map((s) => {
  const start = Math.max(0, s.startSec + s.leadInSec - 0.15).toFixed(2);
  const end = (s.startSec + s.leadInSec + s.audioDurationSec + 0.15).toFixed(2);
  return `between(t,${start},${end})`;
});

const duckExpr = speechWindows.join('+');
const duckFilter = `volume='if(${duckExpr}, 0.07, 0.19)':eval=frame,aformat=channel_layouts=stereo:sample_rates=48000`;

const sceneById = (id) => scenes.find((s) => s.id === id) || scenes[0];
const s3 = sceneById(3);
const s4 = sceneById(4);
const s5 = sceneById(5);

const fxClickMs = Math.round((s3.startSec + 1.0) * 1000);
const fxTriageMs = Math.round((s4.startSec + 0.8) * 1000);
const fxBlackoutMs = Math.round((s5.startSec + 1.2) * 1000);
const fxSyncMs = Math.round((s5.startSec + Math.max(12.0, s5.slotDurationSec * 0.62)) * 1000);

const inputArgs = [
  `-i "${ambientPath}"`,
  ...scenes.map((s) => `-i "${path.join(audioDir, s.audioFile)}"`),
  `-i "${path.join(mixDir, 'sfx_click.wav')}"`,
  `-i "${path.join(mixDir, 'sfx_triage_confirm.wav')}"`,
  `-i "${path.join(mixDir, 'sfx_blackout.wav')}"`,
  `-i "${path.join(mixDir, 'sfx_sync.wav')}"`,
].join(' ');

const voiceFilters = scenes.map((s, idx) => {
  const inputIdx = idx + 1;
  const delayMs = Math.round((s.startSec + s.leadInSec) * 1000);
  return `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v${s.id}];`;
});

const sfxStartIdx = scenes.length + 1;
const totalInputs = scenes.length + 5;
const mixLabels = [
  '[ducked_music]',
  ...scenes.map((s) => `[v${s.id}]`),
  '[fx_click]',
  '[fx_triage]',
  '[fx_blackout]',
  '[fx_sync]',
].join('');

const masterMixPath = path.join(mixDir, 'master_audio_track.wav');
const masterMixCmd = `ffmpeg ${inputArgs} -filter_complex "\
[0:a]${duckFilter}[ducked_music]; \
${voiceFilters.join(' ')} \
[${sfxStartIdx}:a]adelay=${fxClickMs}|${fxClickMs},volume=0.45,aformat=channel_layouts=stereo:sample_rates=48000[fx_click]; \
[${sfxStartIdx + 1}:a]adelay=${fxTriageMs}|${fxTriageMs},volume=0.55,aformat=channel_layouts=stereo:sample_rates=48000[fx_triage]; \
[${sfxStartIdx + 2}:a]adelay=${fxBlackoutMs}|${fxBlackoutMs},volume=0.45,aformat=channel_layouts=stereo:sample_rates=48000[fx_blackout]; \
[${sfxStartIdx + 3}:a]adelay=${fxSyncMs}|${fxSyncMs},volume=0.55,aformat=channel_layouts=stereo:sample_rates=48000[fx_sync]; \
${mixLabels}amix=inputs=${totalInputs}:normalize=0,alimiter=limit=0.95[final_master]" \
-map "[final_master]" -ac 2 -ar 48000 "${masterMixPath}" -y`;

execSync(masterMixCmd);

const dur = execSync(
  `ffprobe -i "${masterMixPath}" -show_entries format=duration -v quiet -of csv="p=0"`
)
  .toString()
  .trim();
console.log(`Master soundtrack produced! Duration: ${dur}s -> ${masterMixPath}`);
