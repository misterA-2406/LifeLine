import fs from 'node:fs';
import { execSync } from 'node:child_process';

fs.mkdirSync('./audio_mix', { recursive: true });

console.log('1. Synthesizing SFX...');
execSync(`ffmpeg -f lavfi -i "sine=frequency=700:duration=0.08,afade=t=out:st=0.02:d=0.06,volume=0.3" ./audio_mix/sfx_click.wav -y`);
execSync(`ffmpeg -f lavfi -i "sine=frequency=880:duration=1.2,afade=t=out:st=0.1:d=1.1,volume=0.35" -f lavfi -i "sine=frequency=1320:duration=1.0,afade=t=out:st=0.05:d=0.95,volume=0.25" -filter_complex "[0:a][1:a]amix=inputs=2,aecho=0.8:0.88:40:0.3" ./audio_mix/sfx_triage_confirm.wav -y`);
execSync(`ffmpeg -f lavfi -i "sine=frequency=95:duration=0.6,afade=t=in:st=0:d=0.05,afade=t=out:st=0.3:d=0.3,volume=0.4" ./audio_mix/sfx_blackout.wav -y`);
execSync(`ffmpeg -f lavfi -i "sine=frequency=523.25:duration=1.8,afade=t=out:st=0.2:d=1.6,volume=0.25" -f lavfi -i "sine=frequency=783.99:duration=1.6,afade=t=out:st=0.2:d=1.4,volume=0.2" -f lavfi -i "sine=frequency=1046.50:duration=1.4,afade=t=out:st=0.1:d=1.3,volume=0.15" -filter_complex "[0:a][1:a][2:a]amix=inputs=3,aecho=0.8:0.8:50:0.35" ./audio_mix/sfx_sync.wav -y`);

console.log('2. Synthesizing 81s ambient background score...');
const synthCmd = `ffmpeg -f lavfi -i "sine=frequency=55:duration=81,volume=0.18" \
-f lavfi -i "sine=frequency=110:duration=81,volume=0.14" \
-f lavfi -i "sine=frequency=164.81:duration=81,volume=0.10" \
-f lavfi -i "sine=frequency=220:duration=81,volume=0.06" \
-f lavfi -i "sine=frequency=48:duration=0.15,afade=t=in:st=0:d=0.02,afade=t=out:st=0.05:d=0.10,volume=0.6" \
-filter_complex "\
[0:a][1:a][2:a][3:a]amix=inputs=4[drone_raw]; \
[drone_raw]lowpass=f=600,flanger=delay=5:depth=2:regen=20:width=80:speed=0.2,afade=t=in:st=0:d=2.0,afade=t=out:st=79:d=2.0[drone]; \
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
-map "[ambient_score]" ./audio_mix/ambient_track.wav -y`;

execSync(synthCmd);

console.log('3. Ducking ambient music and mixing with narration + SFX...');
// Automated volume ducking under speech:
// During voiceover windows, volume drops to 0.08 (~ -22dB); during scene breaks, returns to 0.22 (-13dB).
const duckFilter = `volume='if(between(t,0.5,8.8)+between(t,9.3,17.0)+between(t,17.6,27.4)+between(t,28.0,39.8)+between(t,40.5,51.8)+between(t,52.5,62.9)+between(t,63.6,72.8)+between(t,73.5,79.5), 0.07, 0.20)':eval=frame,aformat=channel_layouts=stereo:sample_rates=48000`;

const masterMixCmd = `ffmpeg \
-i ./audio_mix/ambient_track.wav \
-i ./audio_scenes/scene_1.wav \
-i ./audio_scenes/scene_2.wav \
-i ./audio_scenes/scene_3.wav \
-i ./audio_scenes/scene_4.wav \
-i ./audio_scenes/scene_5.wav \
-i ./audio_scenes/scene_6.wav \
-i ./audio_scenes/scene_7.wav \
-i ./audio_scenes/scene_8.wav \
-i ./audio_mix/sfx_click.wav \
-i ./audio_mix/sfx_triage_confirm.wav \
-i ./audio_mix/sfx_blackout.wav \
-i ./audio_mix/sfx_sync.wav \
-filter_complex "\
[0:a]${duckFilter}[ducked_music]; \
[1:a]adelay=500|500,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v1]; \
[2:a]adelay=9300|9300,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v2]; \
[3:a]adelay=17600|17600,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v3]; \
[4:a]adelay=28000|28000,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v4]; \
[5:a]adelay=40500|40500,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v5]; \
[6:a]adelay=52500|52500,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v6]; \
[7:a]adelay=63600|63600,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v7]; \
[8:a]adelay=73500|73500,volume=1.0,aformat=channel_layouts=stereo:sample_rates=48000[v8]; \
[9:a]adelay=18200|18200,volume=0.5,aformat=channel_layouts=stereo:sample_rates=48000[fx_click]; \
[10:a]adelay=30500|30500,volume=0.6,aformat=channel_layouts=stereo:sample_rates=48000[fx_triage]; \
[11:a]adelay=42000|42000,volume=0.5,aformat=channel_layouts=stereo:sample_rates=48000[fx_blackout]; \
[12:a]adelay=48000|48000,volume=0.6,aformat=channel_layouts=stereo:sample_rates=48000[fx_sync]; \
[ducked_music][v1][v2][v3][v4][v5][v6][v7][v8][fx_click][fx_triage][fx_blackout][fx_sync]amix=inputs=13:normalize=0,alimiter=limit=0.95[final_master]" \
-map "[final_master]" -ac 2 -ar 48000 ./audio_mix/master_audio_track.wav -y`;

execSync(masterMixCmd);

const dur = execSync(`ffprobe -i ./audio_mix/master_audio_track.wav -show_entries format=duration -v quiet -of csv="p=0"`).toString().trim();
console.log(`Master soundtrack produced! Duration: ${dur}s -> ./audio_mix/master_audio_track.wav`);
