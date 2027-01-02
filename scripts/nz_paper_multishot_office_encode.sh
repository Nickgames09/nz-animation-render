#!/usr/bin/env bash
set -euo pipefail
python3 scripts/nz_paper_multishot_media_qa.py preflight
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
 sudo apt-get -o Acquire::Retries=1 -o Acquire::http::Timeout=15 update -qq
 sudo apt-get -o Acquire::Retries=1 -o Acquire::http::Timeout=15 install -y -qq --no-install-recommends ffmpeg
fi
command -v ffmpeg
command -v ffprobe
mkdir paper-work
VF='scale=720:1280:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE'
GATE='freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98'
for mode in full scaled; do
 filter="$VF,$GATE"; if [[ "$mode" == scaled ]]; then filter="$VF,scale=180:320,$GATE"; fi
 ffmpeg -hide_banner -nostdin -xerror -framerate 30 -i paper-frames/f%04d.png -frames:v 1800 -vf "$filter" -an -f null - 2>"gateway-out/paper-source-$mode.log"
 if grep -Eq 'freeze_start|black_start' "gateway-out/paper-source-$mode.log";then exit 1;fi
done
for lane in a b; do
 width=70; [[ "$lane" == a ]] || width=65
 # Actual isolated NATIVE actor ROI on neutral grey, no sky/caption masking.
 ffmpeg -hide_banner -nostdin -xerror -f rawvideo -pixel_format gray -video_size "${width}x203" -framerate 30 -i "paper-roi-$lane.gray" -frames:v 1800 -vf 'freezedetect=n=-50dB:d=0.5' -an -f null - 2>"gateway-out/paper-source-isolated-$lane.log"
 if grep -Eq 'freeze_start|black_start' "gateway-out/paper-source-isolated-$lane.log";then exit 1;fi
done
ffmpeg -v error -nostdin -xerror -framerate 30 -i paper-frames/f%04d.png -frames:v 1800 -vf "$VF" -an -c:v libx264 -crf 16 -preset veryfast -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr paper-work/master.mp4
ffmpeg -v error -nostdin -xerror -i paper-work/master.mp4 -frames:v 1800 -an -c:v libx264 -crf 21 -maxrate 580k -bufsize 1160k -preset veryfast -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr paper-work/review-candidate.mp4
python3 scripts/nz_paper_multishot_media_qa.py finish
