#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${RUNNER_OS:-}" = Linux
test "${GITHUB_REPOSITORY:-}" = Nickgames09/nz-animation-render
test "${GITHUB_REF:-}" = refs/heads/test/dot-claude-zach-office-proof-v2-20270102
cd "$(dirname "$0")"
test "$(find out/frames -maxdepth 1 -name 'f*.png' | wc -l)" = 540
python3 evidence-neutral.py out pre > out/native-bound.json
# Both native full-scale and reduced-scale perceptual gates. No freeze or black allowed.
for vf in "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" "scale=180:320:flags=area,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10"; do
 tag=$(printf '%s' "$vf"|sha256sum|cut -c1-8)
 ffmpeg -hide_banner -framerate 60 -i out/frames/f%04d.png -vf "$vf" -an -f null - 2>"out/source-${tag}.log"
 if grep -qE 'freeze_start|black_start' "out/source-${tag}.log"; then exit 1; fi
done
VF="scale=720:1280:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709"
# Gate actual converted input exactly as encoded, independently of the original PNG gate.
ffmpeg -v error -y -framerate 60 -i out/frames/f%04d.png -frames:v 540 -an -vf "$VF" -f framemd5 out/converted.md5
for post in "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" "scale=180:320:flags=area,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10"; do
 tag=$(printf '%s' "$post"|sha256sum|cut -c1-8)
 ffmpeg -hide_banner -framerate 60 -i out/frames/f%04d.png -frames:v 540 -vf "$VF,$post" -an -f null - 2>"out/converted-${tag}.log"
 if grep -qE 'freeze_start|black_start' "out/converted-${tag}.log"; then exit 1; fi
done
python3 -c "import importlib.util,pathlib;spec=importlib.util.spec_from_file_location('ev','evidence-neutral.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);print(m.unique_md5(pathlib.Path('out/converted.md5')))"
ffmpeg -v error -y -framerate 60 -i out/frames/f%04d.png -frames:v 540 -an -vf "$VF" -c:v libx264 -preset fast -crf 19 -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart out/master.mp4
ffmpeg -v error -y -i out/master.mp4 -an -c:v libx264 -preset fast -crf 23 -maxrate 2700k -bufsize 2700k -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart out/review.mp4
test "$(stat -c %s out/review.mp4)" -le 4718592
for f in master review; do
 ffprobe -v error -show_streams -show_format -of json "out/$f.mp4" > "out/$f-probe.json"
 ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=best_effort_timestamp_time -of json "out/$f.mp4" > "out/$f-pts.json"
 ffmpeg -v error -i "out/$f.mp4" -map 0:v -an -f framemd5 "out/$f-decoded.md5"
 ffmpeg -v error -y -i "out/$f.mp4" -map 0:v -an -vf "scale=360:640:flags=area,format=rgb24" -pix_fmt rgb24 -f rawvideo "out/$f-rgb.raw"
 for vf in "freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10" "scale=180:320:flags=area,freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10"; do
  tag=$(printf '%s' "$vf"|sha256sum|cut -c1-8)
  ffmpeg -hide_banner -i "out/$f.mp4" -vf "$vf" -an -f null - 2>"out/$f-${tag}.log"
  if grep -qE 'freeze_start|black_start' "out/$f-${tag}.log"; then exit 1; fi
 done
 ffmpeg -hide_banner -i "out/$f.mp4" -vf "freezedetect=n=-50dB:d=0.8,blackdetect=d=0.25:pix_th=0.10" -an -f null - 2>"out/$f-historical-quality.log"
 if grep -qE 'freeze_start|black_start' "out/$f-historical-quality.log"; then exit 1; fi
done
python3 evidence-neutral.py out final > out/evidence-final.json
ffmpeg -v error -y -i out/review.mp4 -vf "fps=1,scale=192:341,tile=3x3" -frames:v 1 out/sheet.jpg
python3 - <<'PY'
import json,hashlib,os,pathlib
p=pathlib.Path('out');load=lambda f:json.loads((p/f).read_text())
r=load('receipt.json');n=load('native.json');assert n['receipt']==r and n['unique']==n['physical_samples']==540 and n['seeks']==9
assert len(n['hashes'])==len(set(n['hashes']))==540 and r['git_commit']==os.environ['GITHUB_SHA']
for name in ['master','review']:
 d=load(name+'-probe.json');v=d['streams'][0];assert len(d['streams'])==1 and v['codec_type']=='video'
 assert (v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==(720,1280,'60/1','60/1',540)
 assert abs(float(d['format']['duration'])-9)<.002 and v['color_space']==v['color_transfer']==v['color_primaries']=='bt709' and v['color_range']=='tv'
 pts=[float(f['best_effort_timestamp_time']) for f in load(name+'-pts.json')['frames']];assert len(pts)==540 and all(abs(x-i/60)<.000002 for i,x in enumerate(pts))
 hashes=[l.split(',')[-1].strip() for l in (p/(name+'-decoded.md5')).read_text().splitlines() if not l.startswith('#')];assert len(hashes)==len(set(hashes))==540
 r[name+'_sha256']=hashlib.sha256((p/(name+'.mp4')).read_bytes()).hexdigest()
assert r['proof_only'] and not r['gateway_ready'] and not r['publicacao'] and r['qa_artistico']=='PENDENTE'
e=load('evidence-final.json');assert e['native_frame_list_sha256']==n['frame_list_sha256'] and e['projected_sha256']==n['projected_sha256'] and e['raw_frame_list_sha256']==n['raw_list_sha256'];assert e['pre_effects_rgb_roi']['moving_pairs_30f']==510 and all(q['physical_roi']['moving_pairs_30f']==510 for q in e['decoded'].values())
m=load('turnaround-motion.json');assert n['turnaround_motion']==m and m['windows']==510 and m['minAggregateTravel30']>=.70 and m['minQuarterProjectedRange30']>=12
r['turnaround_motion_sha256']=hashlib.sha256((p/'turnaround-motion.json').read_bytes()).hexdigest()
r.update(qa_tecnico='PASS',render_executado=True,evidence_sha256=hashlib.sha256((p/'evidence-final.json').read_bytes()).hexdigest(),sheet_sha256=hashlib.sha256((p/'sheet.jpg').read_bytes()).hexdigest());(p/'receipt-final.json').write_text(json.dumps(r,indent=2))
PY
