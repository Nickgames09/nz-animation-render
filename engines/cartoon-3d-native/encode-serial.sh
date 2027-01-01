#!/usr/bin/env bash
set -euo pipefail
test "${NZ_ACCEPT_SINGLE_CONTEXT:-0}" = 1
OUT="${1:?output directory}"
command -v ffmpeg >/dev/null
command -v ffprobe >/dev/null
python - "$OUT" <<'PY'
import json,sys,pathlib
o=pathlib.Path(sys.argv[1]);s=json.loads((o/'serial-seek.json').read_text())
assert s['contract']=='single_persistent_context_only' and s['historical_cross_context_exact'] is False
assert s['all_same_context_exact'] and s['ctx_count']==1 and s['native_trace_count']==594 and s['captures']==594 and s['source_rgba_unique']==540 and s['source_png_unique']==540
assert len(s['checks'])==40 and all(c['exact'] for c in s['checks'])
assert sorted(p.name for p in (o/'frames').glob('*.png'))==[f'frame-{i:04d}.png' for i in range(540)]
PY
ffmpeg -v error -framerate 60 -i "$OUT/frames/frame-%04d.png" -vf 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709' -an -c:v libx264 -preset veryfast -crf 20 -x264-params 'colorprim=bt709:transfer=bt709:colormatrix=bt709:fullrange=off' -fps_mode passthrough -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart+write_colr "$OUT/nz-cartoon-native.mp4"
python qa-serial.py "$OUT"
