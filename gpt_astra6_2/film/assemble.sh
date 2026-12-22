#!/bin/sh
# Run inside gpt_astra6_2. Keep the old AAC track bit-for-bit.
set -eu
dir=${1:-work/print}
audio=${2:-6.2-Astra.mp4}
for act in needle resonance finale; do
  frames=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$dir/$act.mp4" | head -1 | cut -d, -f1)
  test "$frames" = 720 || { echo "Incomplete render: $act" >&2; exit 1; }
done
printf "file '%s.mp4'\n" needle resonance finale > "$dir/reel.txt"
ffmpeg -hide_banner -loglevel error -y -f concat -i "$dir/reel.txt" -i "$audio" \
  -map 0:v:0 -map 1:a:0 -map_metadata -1 -metadata genre="Soul Jazz" -metadata title="GPT-6.2 Astra" -c copy \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  -movflags +faststart "$dir/6.2-Astra.mp4"
ffmpeg -loglevel error -threads 2 -y -ss 1.65 -i "$dir/6.2-Astra.mp4" \
  -frames:v 1 -vf 'scale=1280:720:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601' -q:v 2 "$dir/cover.jpg"
