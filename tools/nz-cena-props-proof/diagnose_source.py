"""On already-blocked proof only: compare converted source JPEG sequence with encoded QA.
No new media generated, no changes to thresholds or final status.
"""
import subprocess,sys,json
from pathlib import Path
from qa_failure import events
out=Path(sys.argv[1]);s=out/'failure.json'
if not s.is_file() or not json.loads(s.read_text()).get('blocked'):raise ValueError('not a failed timing proof')
# Exact pre-encode conversion and exact original freeze/black thresholds.
convert="scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE"
filters=convert+",blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5"
res=subprocess.run(['ffmpeg','-hide_banner','-nostats','-framerate','60','-i',str(out/'frames/f%04d.jpg'),'-vf',filters,'-an','-f','null','-'],capture_output=True,text=True,check=True,timeout=120)
(out/'source-quality.log').write_text(res.stderr)
d=events(res.stderr);d['status']='DIAGNOSTIC_SOURCE_ONLY';d['original_encoded_gate_remains_blocked']=True
(out/'source-failure.json').write_text(json.dumps(d,indent=2,allow_nan=False)+'\n')
print('SOURCE-DIAGNOSTIC '+json.dumps(d,ensure_ascii=False,allow_nan=False))
