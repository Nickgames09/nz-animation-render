#!/usr/bin/env python3
"""Allowlisted code-only staging. No upstream installer, project, audio, font, image or video."""
import hashlib,json,pathlib,urllib.request,sys
dst=pathlib.Path(sys.argv[1]);dst.mkdir(parents=True,exist_ok=True)
CLARA="https://raw.githubusercontent.com/Clara-Vale-Studio/roblox-animation/da9649512955c8f2312ba179a15d87d325fab142/"
NZ_RUNTIME="https://raw.githubusercontent.com/sannatkrdev-art/toonshorts-skill/7d6d0cf9154a4eb5a5037a30d80e40e0e0557886/"
CODE=json.loads("{\"template/src/engine/avatar/build.ts\":\"ee74b8999cb0c7b99ddd366e95c31f21613455bc\",\"template/src/engine/avatar/faces.ts\":\"e4ac473ac99f90aa63e7da4e3fff753cf022d162\",\"template/src/engine/avatar/hair.ts\":\"9ab1c6c660ab0911d627779df9af512d33a220c0\",\"template/src/engine/avatar/outfits.ts\":\"bf222b3d0d1963dc8fcd5a1da902826d21a44b64\",\"template/src/engine/anim/clips.ts\":\"484b92e8f92597e45fd5eb6956a1f4f11acb173a\",\"template/src/engine/core/ease.ts\":\"debd99613f4f68184693cfb6063e62935869f0ef\",\"template/src/engine/core/registry.ts\":\"573b6d855d0d8a7ecca2e84d522dd37d4e004712\",\"template/src/engine/core/rng.ts\":\"72003a7c11c6536be0bd8f3791b9b5e41be9828b\",\"template/src/engine/camera/eval.ts\":\"9b0ca9f9ec554b0bb6020714e571e020b4d3332f\",\"template/src/engine/looks/index.ts\":\"4bfbf1675d5b68209013aa35db26546b94748fa8\",\"template/src/engine/looks/sky.ts\":\"fecbc3a3c871f7c517feda32eecbb68a4413be95\",\"template/src/engine/sets/townStreet.ts\":\"059cd01e6c0d8e38c56c149abe3cd8b6bfa8e638\",\"template/src/engine/tex/relief.ts\":\"8a01013673145854e4d0e182e22a88d329d18d4a\",\"template/src/engine/tex/textures.ts\":\"ca8d55d57c22789492a612c1fbd9b66650ea508e\",\"template/src/engine/tex/pocRng.ts\":\"31a09c509a59578756e95c3dcaadde1e34d341b0\",\"LICENSE\":\"261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64\"}")
RUNTIME=json.loads("{\"kits/base/package.json\":\"a467b11b1e180afc8c9098f0d7962eaba5eb1ba3\",\"kits/base/package-lock.json\":\"a1ea41713e5c4be6c01c88341c82ec954e874f2a\"}")
def verified(base,p,h):
 with urllib.request.urlopen(base+p,timeout=30) as r:b=r.read(1000001)
 assert len(b)<=1000000
 assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()==h,p
 return b
for p,h in CODE.items():
 data=verified(CLARA,p,h)
 target=dst/"LICENSE-clara.txt" if p=="LICENSE" else dst/"source"/p.removeprefix("template/src/engine/")
 target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
for p,h in RUNTIME.items():(dst/p.split("/")[-1]).write_bytes(verified(NZ_RUNTIME,p,h))
assert json.loads((dst/"package.json").read_text())["dependencies"]=={"three":"0.187.0","puppeteer-core":"25.19.0"}
(dst/"provenance.json").write_text(json.dumps({"clara_pin":"da9649512955c8f2312ba179a15d87d325fab142","license":"Apache-2.0","files":CODE,"runtime_pin":"7d6d0cf9154a4eb5a5037a30d80e40e0e0557886","runtime_files":RUNTIME,"original_NZ_story":True,"source_media":False,"publication":False},indent=2))
