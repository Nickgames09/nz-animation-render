# Generic native Roblox panel-contact physics
Source-level QA helper and neutral single-touch fixture. No renderer, production scene, audio, media, workflow or project data. Works with the existing native Three.js blocky rig geometry, not a replacement engine.
 
Upstream MIT shape code: `artemnovitckii/claude-animation-skills@e225238a715e5533c0c8f1579eb159a2b849760a`, `skills/roblox/template.html`, blob `b2cc58b0ddff32bf39087e473e6dd9e41be960e4`, SHA256 `fdc0b7f67cb0574a72710a989185dd88bc733fa84b845128fdf86d35ccf6604e`. Extracted exact rounded-block helper and configured generic sleeve/hand dimensions. MIT license included. Three.js r160 already-audited vendor pin SHA256 `170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa` supplied by caller, **not bundled**. No network fallback, no installation.
 
## Scope and gate
- Panel-local transformed AABBs for every sleeve/hand/index mesh. The example housing spans x ±.36, y 2.65..5.45, z ±.12; if all axes overlap, z penetration over **.015** fails. This is an existing conservative proxy, not whole mesh/swept physics. Contact point gates .065, active contact .025; these thresholds are unchanged. 
- Old fixed pole can hit target yet collide with housing. Rotate pole about shoulder→tip direction instead of moving target or rescaling links. Search a **single constant swivel** across full interval, require every state and joint continuity. Synthetic example selects -20°; never assume universal angle. Impossible case throws/blocks.
- Test results on independent neutral 150-state 30Hz fixture: fixed pole 60/150 violations, depth .0900617, valid contact; selected swivel 0/150, zero depth, tip/active contact ≲1.2e-15, bone residual <1e-15, elbow max .0212 units/frame. 
- Independent rest→active→rest fixture: 150 states, 33 rest, 27 contact; zero depth, elbow max .02132 units/frame, angular max .03310 rad; deliberately opposite swivel rejected. Five tests, including impossible target and missing-state negatives. Geometry only, not visual or production approval.
 
## Use in existing native engine
The Node helper is a technical reference and source-state test harness, not a drop-in browser module. Port only the generic IK/geometry functions into the existing native runtime (using its existing THREE object). Do not replace scene, story, rig or camera. Existing own local plan supplies consecutive frame index `f`, boolean `contact`, time, reach, intended world target, actor reset and arm/elbow/panel objects through `makePlanAdapter`. Reset native pose independently per state and candidate. At reach=0 measure actual rest, do not IK-solve. Active target is native free→desired interpolation. Use `select(states,apply,expectedFrameCount)` once before any frame capture, apply chosen constant theta in whole interval, then run exact original geometry/pixel/visibility/foot/head/door/contact gates. Failed candidate, missing geometry, discontinuous rest seam or impossible target blocks output: no threshold relaxation, no automatic angle hardcode, no production approval. For a different housing profile use its actual conservative bounds and preserve its original thresholds; fixture's dimensions specifically represent this unit test. 
   
## Local test
Run only with already audited local Three.js bytes of the pinned SHA (CJS/UMD file); do not install or fetch.
```sh
NZ_THREE_SOURCE=/path/to/pinned/three.cjs node --test pipeline/physics/roblox-panel-ik/panel-ik.test.cjs
```
This produces console-only synthetic QA observations, no video, project write or external upload.
