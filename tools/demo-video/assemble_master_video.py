import os
import glob
import subprocess

print("=== STARTING CINEMATIC VIDEO MASTERING ===")

# Create build dir
os.makedirs("./video_build", exist_ok=True)
output_dir = "/app/applet/.aistudio/artifacts/computer_use"
os.makedirs(output_dir, exist_ok=True)

raw_webm_files = glob.glob("./raw_recordings/*.webm")
if not raw_webm_files:
    raise RuntimeError("No raw webm recording found in ./raw_recordings/")
raw_webm = raw_webm_files[0]
print(f"Using live recording: {raw_webm}")

# 1. Render Part 1: Intro (8.5s)
print("1. Rendering Part 1: Cinematic Intro Title Card (8.5s)...")
cmd_intro = [
    "ffmpeg", "-y",
    "-loop", "1", "-i", "./video_overlays/title_scene_1.png",
    "-t", "8.5",
    "-vf", "fade=t=in:st=0:d=0.8,fade=t=out:st=7.8:d=0.7,format=yuv420p",
    "-r", "30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "./video_build/part1_intro.mp4"
]
subprocess.run(cmd_intro, check=True)

# 2. Render Part 3: Outro (7.5s)
print("2. Rendering Part 3: Cinematic Outro Resolution Card (7.5s)...")
cmd_outro = [
    "ffmpeg", "-y",
    "-loop", "1", "-i", "./video_overlays/title_scene_8.png",
    "-t", "7.5",
    "-vf", "fade=t=in:st=0:d=0.8,fade=t=out:st=6.5:d=1.0,format=yuv420p",
    "-r", "30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "./video_build/part3_outro.mp4"
]
subprocess.run(cmd_outro, check=True)

# 3. Process Part 2: Product UI Footage (65.0s) with 6 Animated Lower-Third Badges
print("3. Processing Part 2: 1080p UI recording with animated badges (65.0s)...")
# Filtergraph overlays each badge with smooth fade in and fade out
# Badge 2: 0.5s - 8.0s
# Badge 3: 9.0s - 18.5s
# Badge 4: 19.5s - 31.0s
# Badge 5: 32.0s - 43.0s
# Badge 6: 44.0s - 54.0s
# Badge 7: 55.0s - 64.5s
filter_complex = """
[0:v]trim=duration=65.0,setpts=PTS-STARTPTS,fps=30,scale=1920:1080[base];
[1:v]fade=t=in:st=0.5:d=0.4:alpha=1,fade=t=out:st=7.6:d=0.4:alpha=1[b2];
[2:v]fade=t=in:st=9.0:d=0.4:alpha=1,fade=t=out:st=18.1:d=0.4:alpha=1[b3];
[3:v]fade=t=in:st=19.5:d=0.4:alpha=1,fade=t=out:st=30.6:d=0.4:alpha=1[b4];
[4:v]fade=t=in:st=32.0:d=0.4:alpha=1,fade=t=out:st=42.6:d=0.4:alpha=1[b5];
[5:v]fade=t=in:st=44.0:d=0.4:alpha=1,fade=t=out:st=53.6:d=0.4:alpha=1[b6];
[6:v]fade=t=in:st=55.0:d=0.4:alpha=1,fade=t=out:st=64.1:d=0.4:alpha=1[b7];
[base][b2]overlay=0:0:enable='between(t,0.5,8.0)'[ov2];
[ov2][b3]overlay=0:0:enable='between(t,9.0,18.5)'[ov3];
[ov3][b4]overlay=0:0:enable='between(t,19.5,31.0)'[ov4];
[ov4][b5]overlay=0:0:enable='between(t,32.0,43.0)'[ov5];
[ov5][b6]overlay=0:0:enable='between(t,44.0,54.0)'[ov6];
[ov6][b7]overlay=0:0:enable='between(t,55.0,64.5)',fade=t=in:st=0:d=0.6,fade=t=out:st=64.2:d=0.8,format=yuv420p[v_mid]
"""

cmd_ui = [
    "ffmpeg", "-y",
    "-i", raw_webm,
    "-loop", "1", "-t", "65.0", "-i", "./video_overlays/badge_scene_2.png",
    "-loop", "1", "-t", "65.0", "-i", "./video_overlays/badge_scene_3.png",
    "-loop", "1", "-t", "65.0", "-i", "./video_overlays/badge_scene_4.png",
    "-loop", "1", "-t", "65.0", "-i", "./video_overlays/badge_scene_5.png",
    "-loop", "1", "-t", "65.0", "-i", "./video_overlays/badge_scene_6.png",
    "-loop", "1", "-t", "65.0", "-i", "./video_overlays/badge_scene_7.png",
    "-filter_complex", filter_complex.strip(),
    "-map", "[v_mid]",
    "-r", "30",
    "-c:v", "libx264", "-preset", "fast", "-crf", "18",
    "./video_build/part2_ui.mp4"
]
subprocess.run(cmd_ui, check=True)

# 4. Concatenate Parts 1 + 2 + 3 (Total = 8.5 + 65.0 + 7.5 = 81.0s)
print("4. Concatenating 3 parts into seamless 81.0s visual track...")
concat_list_file = "./video_build/concat_list.txt"
with open(concat_list_file, "w") as f:
    f.write("file 'part1_intro.mp4'\n")
    f.write("file 'part2_ui.mp4'\n")
    f.write("file 'part3_outro.mp4'\n")

cmd_concat = [
    "ffmpeg", "-y",
    "-f", "concat", "-safe", "0", "-i", concat_list_file,
    "-c:v", "copy",
    "./video_build/master_visuals.mp4"
]
subprocess.run(cmd_concat, check=True)

# 5. Mux with Master Audio Track
print("5. Muxing 1080p visuals with master human voiceover + ducked ambient score...")
final_mp4 = os.path.join(output_dir, "lifeline_hybrid_cinematic_demo.mp4")
final_webm = os.path.join(output_dir, "lifeline_hybrid_cinematic_demo.webm")

cmd_mux_mp4 = [
    "ffmpeg", "-y",
    "-i", "./video_build/master_visuals.mp4",
    "-i", "./audio_mix/master_audio_track.wav",
    "-map", "0:v:0",
    "-map", "1:a:0",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18",
    "-c:a", "aac", "-b:a", "256k",
    "-shortest",
    "-movflags", "+faststart",
    final_mp4
]
subprocess.run(cmd_mux_mp4, check=True)
print(f"✓ Created master MP4: {final_mp4}")

# Also render WebM version for browser embedding
print("6. Rendering WebM deliverable...")
cmd_mux_webm = [
    "ffmpeg", "-y",
    "-i", final_mp4,
    "-c:v", "libvpx-vp9", "-crf", "28", "-b:v", "0",
    "-c:a", "libopus", "-b:a", "160k",
    final_webm
]
subprocess.run(cmd_mux_webm, check=True)
print(f"✓ Created master WebM: {final_webm}")

# 7. Verification inspection
def get_info(filepath):
    res = subprocess.run([
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate",
        "-of", "default=noprint_wrappers=1", filepath
    ], capture_output=True, text=True)
    return res.stdout.strip()

print("\n=== FINAL DELIVERABLES VERIFIED ===")
print(f"File: {final_mp4}")
print(get_info(final_mp4))
print(f"\nFile: {final_webm}")
print(get_info(final_webm))
