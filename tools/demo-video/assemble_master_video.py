import glob
import json
import os
import shutil
import subprocess

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
AUDIO_SCENES_DIR = os.path.join(SCRIPT_DIR, "audio_scenes")
AUDIO_MIX_DIR = os.path.join(SCRIPT_DIR, "audio_mix")
OVERLAYS_DIR = os.path.join(SCRIPT_DIR, "video_overlays")
RAW_DIR = os.path.join(SCRIPT_DIR, "raw_recordings")
BUILD_DIR = os.path.join(SCRIPT_DIR, "video_build")
OUTPUT_DIR = os.path.join(SCRIPT_DIR, "output")

print("=== STARTING CINEMATIC VIDEO MASTERING ===")

os.makedirs(BUILD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

timeline_path = os.path.join(AUDIO_SCENES_DIR, "timeline.json")
if not os.path.exists(timeline_path):
    raise RuntimeError(
        f"Missing {timeline_path}. Run generate_narration.js and build_audio_track.js first."
    )

with open(timeline_path, "r", encoding="utf-8") as f:
    timeline = json.load(f)

scenes = timeline["scenes"]
intro_scene = next(s for s in scenes if s["kind"] == "intro")
ui_scenes = [s for s in scenes if s["kind"] == "ui"]
outro_scene = next(s for s in scenes if s["kind"] == "outro")

intro_dur = float(intro_scene["slotDurationSec"])
outro_dur = float(outro_scene["slotDurationSec"])
ui_dur = round(sum(float(s["slotDurationSec"]) for s in ui_scenes), 3)

raw_webm_files = sorted(glob.glob(os.path.join(RAW_DIR, "*.webm")))
if not raw_webm_files:
    raise RuntimeError(f"No raw .webm recording found in {RAW_DIR}")
raw_webm = raw_webm_files[0]

trim_start_sec = 0.0
meta_path = os.path.join(RAW_DIR, "recording_meta.json")
if os.path.exists(meta_path):
    with open(meta_path, "r", encoding="utf-8") as f:
        meta = json.load(f)
        trim_start_sec = max(0.0, float(meta.get("trimStartSec", 0.0)))

print(f"Using live recording: {raw_webm} (trim_start={trim_start_sec:.3f}s)")
print(f"Timeline: intro={intro_dur:.2f}s, ui={ui_dur:.2f}s, outro={outro_dur:.2f}s, total={intro_dur + ui_dur + outro_dur:.2f}s")

# 1. Render Part 1: Intro
part1_path = os.path.join(BUILD_DIR, "part1_intro.mp4")
print(f"1. Rendering Part 1: Intro Title Card ({intro_dur:.2f}s)...")
intro_fade_out = max(0.5, intro_dur - 0.7)
subprocess.run(
    [
        "ffmpeg", "-y",
        "-loop", "1", "-i", os.path.join(OVERLAYS_DIR, "title_scene_1.png"),
        "-t", f"{intro_dur:.3f}",
        "-vf", f"fade=t=in:st=0:d=0.7,fade=t=out:st={intro_fade_out:.3f}:d=0.7,format=yuv420p",
        "-r", "30",
        "-c:v", "libx264", "-preset", "fast", "-crf", "18",
        part1_path,
    ],
    check=True,
)

# 2. Render Part 3: Outro
part3_path = os.path.join(BUILD_DIR, "part3_outro.mp4")
print(f"2. Rendering Part 3: Outro Resolution Card ({outro_dur:.2f}s)...")
outro_fade_out = max(0.5, outro_dur - 0.9)
subprocess.run(
    [
        "ffmpeg", "-y",
        "-loop", "1", "-i", os.path.join(OVERLAYS_DIR, "title_scene_8.png"),
        "-t", f"{outro_dur:.3f}",
        "-vf", f"fade=t=in:st=0:d=0.7,fade=t=out:st={outro_fade_out:.3f}:d=0.9,format=yuv420p",
        "-r", "30",
        "-c:v", "libx264", "-preset", "fast", "-crf", "18",
        part3_path,
    ],
    check=True,
)

# 3. Process Part 2: Product UI Footage with Animated Lower-Third Badges
print(f"3. Processing Part 2: 1080p UI recording with {len(ui_scenes)} lower-third badges ({ui_dur:.2f}s)...")

badge_inputs = []
badge_filters = []
overlay_chain = []
ui_offset = 0.0
prev_label = "base"

for idx, scene in enumerate(ui_scenes):
    input_idx = idx + 1
    dur = float(scene["slotDurationSec"])
    b_start = ui_offset + 0.45
    b_end = ui_offset + dur - 0.45
    fade_out_st = max(b_start + 0.1, b_end - 0.4)
    badge_path = os.path.join(OVERLAYS_DIR, f"badge_scene_{scene['id']}.png")
    badge_inputs.extend(["-loop", "1", "-t", f"{ui_dur:.3f}", "-i", badge_path])

    b_label = f"b{scene['id']}"
    badge_filters.append(
        f"[{input_idx}:v]fade=t=in:st={b_start:.3f}:d=0.4:alpha=1,fade=t=out:st={fade_out_st:.3f}:d=0.4:alpha=1[{b_label}];"
    )
    is_last = idx == len(ui_scenes) - 1
    out_label = "v_mid_ov" if is_last else f"ov{scene['id']}"
    overlay_chain.append(
        f"[{prev_label}][{b_label}]overlay=0:0:enable='between(t,{b_start:.3f},{b_end:.3f})'[{out_label}];"
    )
    prev_label = out_label
    ui_offset += dur

ui_fade_out = max(0.5, ui_dur - 0.7)
filter_complex = (
    f"[0:v]fps=30,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,"
    f"tpad=stop_mode=clone:stop_duration=10,trim=duration={ui_dur:.3f},setpts=PTS-STARTPTS[base];"
    + "".join(badge_filters)
    + "".join(overlay_chain)
    + f"[v_mid_ov]fade=t=in:st=0:d=0.6,fade=t=out:st={ui_fade_out:.3f}:d=0.7,format=yuv420p[v_mid]"
)

part2_path = os.path.join(BUILD_DIR, "part2_ui.mp4")
cmd_ui = [
    "ffmpeg", "-y",
    "-ss", f"{trim_start_sec:.3f}",
    "-i", raw_webm,
    *badge_inputs,
    "-filter_complex", filter_complex,
    "-map", "[v_mid]",
    "-r", "30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    part2_path,
]
subprocess.run(cmd_ui, check=True)

# 4. Concatenate Parts 1 + 2 + 3
print("4. Concatenating Intro + UI + Outro into seamless master visual track...")
concat_list_file = os.path.join(BUILD_DIR, "concat_list.txt")
with open(concat_list_file, "w", encoding="utf-8") as f:
    f.write("file 'part1_intro.mp4'\n")
    f.write("file 'part2_ui.mp4'\n")
    f.write("file 'part3_outro.mp4'\n")

master_visuals = os.path.join(BUILD_DIR, "master_visuals.mp4")
subprocess.run(
    [
        "ffmpeg", "-y",
        "-f", "concat", "-safe", "0", "-i", concat_list_file,
        "-c:v", "copy",
        master_visuals,
    ],
    check=True,
)

# 5. Mux with Master Audio Track
print("5. Muxing 1080p visuals with master voiceover + ducked ambient score...")
master_audio = os.path.join(AUDIO_MIX_DIR, "master_audio_track.wav")
final_mp4 = os.path.join(OUTPUT_DIR, "lifeline_hybrid_cinematic_demo.mp4")
final_webm = os.path.join(OUTPUT_DIR, "lifeline_hybrid_cinematic_demo.webm")

subprocess.run(
    [
        "ffmpeg", "-y",
        "-i", master_visuals,
        "-i", master_audio,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18",
        "-c:a", "aac", "-b:a", "256k",
        "-shortest",
        "-movflags", "+faststart",
        final_mp4,
    ],
    check=True,
)
print(f"✓ Created master MP4: {final_mp4}")

print("6. Rendering WebM deliverable...")
subprocess.run(
    [
        "ffmpeg", "-y",
        "-i", final_mp4,
        "-c:v", "libvpx-vp9", "-crf", "28", "-b:v", "0",
        "-c:a", "libopus", "-b:a", "160k",
        final_webm,
    ],
    check=True,
)
print(f"✓ Created master WebM: {final_webm}")

# Optional copy if DEMO_OUTPUT_DIR is explicitly configured
extra_output_dir = os.environ.get("DEMO_OUTPUT_DIR", "").strip()
if extra_output_dir:
    os.makedirs(extra_output_dir, exist_ok=True)
    shutil.copy2(final_mp4, os.path.join(extra_output_dir, os.path.basename(final_mp4)))
    shutil.copy2(final_webm, os.path.join(extra_output_dir, os.path.basename(final_webm)))


def get_info(filepath):
    res = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries",
            "format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate",
            "-of", "default=noprint_wrappers=1", filepath,
        ],
        capture_output=True,
        text=True,
    )
    return res.stdout.strip()


print("\n=== FINAL DELIVERABLES VERIFIED ===")
print(f"File: {final_mp4}")
print(get_info(final_mp4))
print(f"\nFile: {final_webm}")
print(get_info(final_webm))
