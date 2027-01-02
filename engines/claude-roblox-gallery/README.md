# NZ Roblox native Gallery V2 — candidate private, not rendered
Preserves V1 rejected and its artifact. Same original generic story, same native Animation Skills /roblox STYLE KIT, exact upstream pin `e225238a715e5533c0c8f1579eb159a2b849760a`, template Git blob `b2cc58b0ddff32bf39087e473e6dd9e41be960e4` MIT. No external game assets, private Geo scripts, HUD, audio, new dependencies, main or publication. 15 seconds / 60 native fps / 900 independently evaluated f/60 states. Camera remains fixed from start to end; no effects/camera motion masking freeze.
## V1 concrete rejection
Branch test/dot-native-roblox-gallery-60fps-20261231 commit 75c5e148cc1dee5afd60ea799833a2a531656157, run 53051589585, artifact 18366666100. ZIP SHA256 26e16f2e83605c6de54e0255ef0a1bf8c5eb91a504badd1a94f01cc7baf824f0; MP4 SHA256 1e65a4149a7ee20144da81271692e99f43cb7d89c3ffd971a98d214d05437877. Actual 900/900 distinct source AND decoded frames, 60 CFR, 15s, BT709, silent, PTS error ~3.33e-7, 11/11 seek determinism. Actual support y and XZ anchors near numerical epsilon; grip 0.0054. Yet render had empty sky at top/bottom, distant characters, artificial crouched resting knee (~103.96 degrees analytically), and six strict freezes (0–.65, 7.7–8.333, 10.283–10.867, 10.867–11.433, 12.667–13.283, 13.283–13.817). CI failure syntactic detector d=.15; independent equivalent d=0.15 etc strict thresholds confirmed real freezes. No black. Rejection stands.
## V2 concrete direction
- Existing native knee bones/meshes and lengths are unchanged. Counter-rotate the two original shoe/sole meshes around the original sole center, maintaining shoe/sole geometry and ankle contact; no additional bone and no new rig. Flat sole permits normal resting extension and modest support knees instead of crouching. Analytic 900 states: knee 0° rest, 22.996° max support, 45.956° max swing, FK error 7.22e-16; six stance anchors; max pelvis per-frame step .01551 and hip jump .004985. Actual WebGL gates include knee angles, full geometry boxes, sole height, XZ, grip and actual pivot only while held.
- Shorter, diagonally forward six-step approach; wall/room and floor extend beyond visible frame, gallery decor remains background. Fixed close observation z16.9 vs V1 z22.5→18.9; conservative AABB |NDC x| .9170, |y| .40275 inside unchanged actual .92/.90 gate. No camera movement to satisfy freeze.
- Real gestures: early head turn and progression, reach starts 6.85s and full grip before rotation begins7.68s, torso/head/free hand changes during rotation, release and recovery through11.16s, alternate nods/arms through14.95s. 
- Approximate kinematic landmark projection (not rendered pixels) in the six V1 freeze windows: max displacement 23.04,40.65,51.14,49.74,36.72,32.93px; summed displacements 84.81,123.77,221.43,193.86,160.18,125.04px. V1 max proxy 2.49,46.32,74.23,3.03,1.55,1.63. V1 hand-only movements in windows 2/3 showed actual freeze despite projection, hence V2 moves multiple limbs and body and makes characters larger; this is NOT assurance of actual freeze pass. Full timeline additional sampled half-second windows show worst max 8.03px with sum32.42px, walking motion; visual review still required.
## Preflight actually completed
Node 900-state tests and projected landmark proxy; JS assembled with exact native template syntax, render script syntax, Python QA syntax passed locally. Gate detector explicit syntax equivalent `blackdetect=d=0.15:pix_th=0.10,freezedetect=n=-50dB:d=0.5`; no weakening. No actual V2 WebGL render, no Git push, no new installation. Candidate private only. 
## Authorized route, after explicit root review
Reuse the same audited workflow/package-lock from Gallery V1/café; no new packages or setup.sh. FFmpeg conditional only in free runner if explicitly authorized. 
```sh
node timeline.test.mjs
node motion-proxy.test.mjs
node --check scene.mjs
node --check render.mjs
node prepare.mjs
CHROME=/existing/chrome node render.mjs out
ffmpeg -framerate 60 -i out/frames/f%04d.jpg -vf 'scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p' -an -c:v libx264 -crf 22 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart out/galeria.mp4
python3 qa.py out/galeria.mp4
```
Require actual 900 distinct source and decoded frames, CFR/PTS/BT709/silent, strict freeze/black, full body/feet/contact/pivot/knee gate and visual review. Any failure remains blocked; no third run or gate relaxation.
