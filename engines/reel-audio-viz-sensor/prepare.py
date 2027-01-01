"""Prepare isolated original MIT Audio Viz fixture. No audio/stock spectrum/stock story is loaded."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/ui-type-abstract/audio-viz"
EXPECTED={"LICENSE":"a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79","kit/story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71",PACK+"/SKILL.md":"6663c1cdfaecc9769d3a53018d03fe8ef0a7e2462c7142378986fe2bf04abdde",PACK+"/story.js":"35e2c295ba57233f32f9367015642c9949be574d8ab440d53245c0ccc69a911e","scripts/build-spectrum.mjs":"f606544cc955e328117308fe766b479fc893347a7f4c1424b554f3f85fdf1318","template/index.html":"30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70"}
def require(ok,why):
 if not ok:raise ValueError(why)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(src):
 lines=src.splitlines()
 helpers="\n".join(l for l in lines if l.startswith(("  const hue = ","  const bar = ","  const ring = ","  const disc = ","  const wave = ")))
 require(len(helpers.splitlines())==5 and "const skin" not in helpers,"Native helper boundaries")
 a="=> { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0"
 b="=> { drawn.bars.push({i:drawn.bars.length,a,r0,r1,w,c}); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0"
 require(helpers.count(a)==1,"Native bar helper boundary")
 helpers=helpers.replace(a,b)
 a="au.wave.forEach((v, i) => g.lineTo(60 + (i / 63) * 600, y + s * clamp(v * 3.2, -1, 1) * h * Math.sin((i / 63) * Math.PI)));"
 b="au.wave.forEach((v, i) => { const px=60+(i/63)*600,py=y+s*clamp(v*3.2,-1,1)*h*Math.sin((i/63)*Math.PI); drawn.wave.push({s,i,x:px,y:py}); g.lineTo(px,py); });"
 require(helpers.count(a)==1,"Native wave helper boundary")
 helpers=helpers.replace(a,b)
 before=[l for l in lines if l.startswith("    before: ")]
 require(len(before)==1,"Native before helper boundary")
 before=before[0].replace("au = RS.audio(k.t);","au = RS.audio(k.t); drawn={frame:Math.round(k.t*60),bands:[...au.bands],samples:[...au.wave],bars:[],wave:[]};")
 return helpers,before
kit=Path(sys.argv[1]).resolve();dest=Path(sys.argv[2]).resolve()
require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pinned native kit")
for f,h in EXPECTED.items():require(sha(kit/f)==h,"Source checksum "+f)
require((kit/"LICENSE").read_text().startswith("MIT License"),"MIT license")
require(dest.parent==kit and not dest.exists(),"Isolated kit fixture directory required")
dest.mkdir();shutil.copyfile(kit/"LICENSE",dest/"LICENSE")
story_src=(kit/PACK/"story.js").read_text()
helpers,before=extract(story_src)
body=(HERE/"scene.js").read_text()
require(body.count("// NATIVE_VIZ_HELPERS")==1 and body.count("// NATIVE_VIZ_BEFORE")==1,"Scene helper insertion")
story=body.replace("// NATIVE_VIZ_HELPERS",helpers).replace("// NATIVE_VIZ_BEFORE",before)
require("RS.rocket" not in story and "music:" not in story and "sound:" not in story and "RS.cues=()=>[]" in story,"No stock character/music/sound")
(dest/"story.js").write_text(story)
spec=(kit/"scripts/build-spectrum.mjs").read_text()
power=spec[spec.index("function power(x)"):spec.index("for (const p of loadPacks())")].strip()
require("Hann" in spec and "Math.hypot" in power and "renderCues" not in power,"Native FFT extraction only")
gen=(HERE/"generator.cjs").read_text();require(gen.count("// NATIVE_POWER")==1,"FFT insertion")
(dest/"generate-spectrum.cjs").write_text(gen.replace("// NATIVE_POWER",power))
subprocess.run(["node",str(dest/"generate-spectrum.cjs"),str(dest)],check=True)
analysis=json.loads((dest/"analysis.json").read_text())
require(analysis["data_sha256"]=="ef2becf0e150303b63a7a81f4a19d2c5fb7cbab8ab8c9c5d0c7c584a4170c0f5","Actual fixed synthetic spectrum hash")
plan={"id":"nz-sensor-sweep","title":"Varredura de sensor","size":[720,1280],"duration":6,"fps":60,"beats":[{"id":"signal","seconds":6,"line":"Sinal de teste","words":[]}]}
(dest/"brief.js").write_text("globalThis.STORY="+json.dumps(plan,ensure_ascii=False)+";\n")
template=(kit/"template/index.html").read_text();marker='<script src="../kit/story-kit.js"></script>'
require(template.count(marker)==1,"Native template marker")
(dest/"index.html").write_text(template.replace(marker,'<script src="warmup.js"></script>\n'+marker,1))
shutil.copyfile(HERE/"warmup.js",dest/"warmup.js")
# Keep native renderer, make actual CSS sRGB -> BT.709 transfer/matrix conversion explicit on the disposable checkout.
enc=kit/"scripts/lib/encode.mjs";old=enc.read_text();needle="scale=out_range=tv:out_color_matrix=bt709,format=yuv420p"
require(old.count(needle)==1,"Native encoder color anchor")
vf=needle+",colorspace=ispace=bt709:iprimaries=bt709:itrc=iec61966-2-1:irange=tv:space=bt709:primaries=bt709:trc=bt709:range=tv:format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709"
enc.write_text(old.replace(needle,vf,1))
out={"style":"reel-skills-audio-viz","fixture":"new_equivalent_sensor_sweep_not_historical_exact","pin":PIN,"native_kit_sha256":EXPECTED["kit/story-kit.js"],"native_fft_sha256":EXPECTED["scripts/build-spectrum.mjs"],"native_style_sha256":EXPECTED[PACK+"/story.js"],"native_fft_blob":"a27be1f6b3f11f4fc063e40be6dfba90e5013f7c","native_style_blob":"1e87efa4bf0be2a1db0d09ad47fc58763db52e5e","license":"MIT","source_sha256":{n:sha(dest/n) for n in ["story.js","brief.js","spectrum.js","generate-spectrum.cjs","warmup.js","index.html","analysis.json"]},"analysis_sha256":analysis["data_sha256"],"frames":360,"fps":60,"duration":6,"pcm_saved":False,"soundtrack":False,"private_material":False,"publication":False}
(dest/"prepare.json").write_text(json.dumps(out,indent=2)+"\n")
