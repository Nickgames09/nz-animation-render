#!/usr/bin/env bash
# Runner-only encode from exact JPEGs already captured, no second raster render.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
python3 scripts/nz_geo_unified.py require-render --receipt gateway-out/receipt.json
verify_native_frame_hashes() {
python3 - <<'PY'
import hashlib,json
from pathlib import Path
r=json.loads(Path('gateway-out/receipt.json').read_text())
assert r['motor']=='reel-skills-boil-line' and r['frames']==576
frames=sorted(Path('boil-line-frames').iterdir())
assert [p.name for p in frames]==[f'f{i:04d}.jpg' for i in range(576)] and all(p.is_file() and not p.is_symlink() for p in frames)
hh=[hashlib.sha256(p.read_bytes()).hexdigest() for p in frames]
assert len(set(hh))==576 and hashlib.sha256('\n'.join(hh).encode()).hexdigest()==r['check_nativo_browser']['source_frame_list_sha256']
ctrl=sorted(Path('boil-line-control-frames').iterdir())
assert [p.name for p in ctrl]==[f'f{i:04d}.jpg' for i in range(576)] and all(p.is_file() and not p.is_symlink() for p in ctrl)
cc=[hashlib.sha256(p.read_bytes()).hexdigest() for p in ctrl]
assert len(set(cc))==576 and hashlib.sha256('\n'.join(cc).encode()).hexdigest()==r['check_nativo_browser']['no_boil_frame_list_sha256']

PY
}
verify_native_frame_hashes
VF="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
# Independently gate actual source pixels with decorative boil disabled.
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i boil-line-control-frames/f%04d.jpg -frames:v 576 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pic_th=0.98" -an -f null - 2>gateway-out/boil-line-control-gate.log
if grep -qE 'freeze_start|black_start' gateway-out/boil-line-control-gate.log;then grep -E 'freeze_(start|duration|end):|black_(start|duration|end):' gateway-out/boil-line-control-gate.log;exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i boil-line-control-frames/f%04d.jpg -frames:v 576 -vf "$VF" -an -fps_mode passthrough -f framemd5 gateway-out/boil-line-control-decoded.md5
python3 - <<'PY2'
from pathlib import Path
h=[l.rsplit(',',1)[-1].strip() for l in Path('gateway-out/boil-line-control-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
assert len(h)==len(set(h))==576
PY2
ffmpeg -hide_banner -nostdin -xerror -framerate 60 -i boil-line-frames/f%04d.jpg -frames:v 576 -vf "$VF,scale=180:320,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pic_th=0.98" -an -f null - 2>gateway-out/boil-line-source-gate.log
if grep -qE 'freeze_start|black_start' gateway-out/boil-line-source-gate.log;then exit 1;fi
ffmpeg -v error -nostdin -xerror -framerate 60 -i boil-line-frames/f%04d.jpg -frames:v 576 -vf "$VF" -an -fps_mode passthrough -f framemd5 gateway-out/boil-line-source-decoded.md5
python3 - <<'PY'
from pathlib import Path
h=[l.rsplit(',',1)[-1].strip() for l in Path('gateway-out/boil-line-source-decoded.md5').read_text().splitlines() if l and not l.startswith('#')]
assert len(h)==len(set(h))==576
PY
# Keep original CRF16 first. Only an actually oversized regular file permits
# the bounded CRF retry sequence, from the exact same verified JPEG hashes.
SIZE_LIMIT=5000000
SIZE_LOG=gateway-out/boil-line-encode-size.log
FINAL_CANDIDATE=unified-work/candidate.mp4
encode_candidate() {
 local crf="$1" out="$2"
 ffmpeg -v error -nostdin -xerror -n -framerate 60 -i boil-line-frames/f%04d.jpg -frames:v 576 -vf "$VF" -an -c:v libx264 -crf "$crf" -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr "$out"
}
inspect_candidate() {
 local crf="$1" p="$2" filetype='missing' bytes=0 symlink=false
 if test -L "$p"; then symlink=true; fi
 if test -e "$p" || test -L "$p"; then
  filetype="$(stat -c '%F' -- "$p")" || return 2
  bytes="$(stat -c '%s' -- "$p")" || return 2
 fi
 printf 'crf=%s bytes=%s type=%s symlink=%s\n' "$crf" "$bytes" "$filetype" "$symlink" | tee -a "$SIZE_LOG" || return 2
 test "$symlink" = false && test -f "$p" && test "$bytes" -gt 0 || return 2
 CANDIDATE_BYTES="$bytes"
}
encode_bounded() {
 local crf tmp
 test ! -e "$FINAL_CANDIDATE" && test ! -L "$FINAL_CANDIDATE" || return 2
 test ! -e "$SIZE_LOG" && test ! -L "$SIZE_LOG" || return 2
 : > "$SIZE_LOG" || return 2
 for crf in 16 18 20 22; do
  tmp="unified-work/.boil-line-crf-$crf.mp4"
  test ! -e "$tmp" && test ! -L "$tmp" || return 2
  verify_native_frame_hashes || return 2
  encode_candidate "$crf" "$tmp" || return 2
  inspect_candidate "$crf" "$tmp" || return 2
  if test "$CANDIDATE_BYTES" -le "$SIZE_LIMIT"; then
   verify_native_frame_hashes || return 2
   mv -T -- "$tmp" "$FINAL_CANDIDATE" || return 2
   printf 'selected_crf=%s selected_bytes=%s limit=%s\n' "$crf" "$CANDIDATE_BYTES" "$SIZE_LIMIT" | tee -a "$SIZE_LOG" || return 2
   return 0
  fi
  printf 'oversized_crf=%s bytes=%s limit=%s\n' "$crf" "$CANDIDATE_BYTES" "$SIZE_LIMIT" | tee -a "$SIZE_LOG" || return 2
  rm -- "$tmp" || return 2
 done
 printf 'Boil Line encode blocked: all four bounded CRF attempts exceed %s bytes\n' "$SIZE_LIMIT" | tee -a "$SIZE_LOG" >&2
 return 1
}
encode_bounded
# Validate only selected, size-compliant candidate. Quality failure is terminal:
# no quality-triggered encode retries or further Canvas renders.
test -f "$FINAL_CANDIDATE" && test ! -L "$FINAL_CANDIDATE" && test "$(stat -c %s "$FINAL_CANDIDATE")" -le "$SIZE_LIMIT"


# Keep the original retained Boil Line 0.65 s filter in addition to the office strict 0.5 s gate.
ffmpeg -hide_banner -nostdin -xerror -i unified-work/candidate.mp4 -vf 'scale=180:320,freezedetect=n=-50dB:d=0.65,blackdetect=d=0.15:pic_th=0.98' -an -f null - 2>gateway-out/boil-line-historical-gate.log
if grep -qE 'freeze_start|black_start' gateway-out/boil-line-historical-gate.log; then grep -E 'freeze_(start|duration|end):|black_(start|duration|end):' gateway-out/boil-line-historical-gate.log; exit 1; fi
