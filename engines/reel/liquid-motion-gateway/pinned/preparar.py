"""Use the audited MIT native Liquid Motion style, excluding stock scenes/assets."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/ui-type-abstract/liquid-motion"
MANIFEST="dff21d7f395f2809240e4c499e5e655621f3bdb5a7ad03cd32039dfe0f9f9553"
BLOB="1181013018db43fc36e40087456ef309b7535282"
def require(ok,msg):
 if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(native):
 a="  float smin(";b="  mat2 rot(";c="  vec3 env(";end="  const X = "
 require(all(native.count(v)==1 for v in (a,b,c,end)),"Native generic shader boundaries")
 smin=native[native.index(a):native.index(b)]
 shade=native[native.index(c):native.index(end)].rstrip()
 require(shade.endswith("`;" ) and "vec3 env(" in shade and "gl_FragColor" in shade,"Shader finish")
 shell="const FRAG = `precision highp float; varying vec2 vUv; uniform float T,K; uniform vec4 B[${NB}]; uniform vec3 tint;\n"
 field="  float map(vec3 p){ float d=1e5; for(int i=0;i<${NB};i++) d=smin(d,length(p-B[i].xyz)-B[i].w,K);return d;}\n"
 result=shell+smin+field+shade
 require("rocket" not in result.lower() and "float upper(" not in result and "float lower(" not in result and "float cone(" not in result and "R3.make(" not in result,"Native generic field only")
 return result
def build(kit,dest):
 require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pin mismatch")
 pack=kit/PACK;require(sha(pack/"SKILL.md")==MANIFEST,"Manifest mismatch")
 require(subprocess.check_output(["git","hash-object",str(pack/"story.js")],text=True).strip()==BLOB,"Example blob mismatch")
 require((kit/"LICENSE").read_text().startswith("MIT License"),"License mismatch")
 native=extract((pack/"story.js").read_text())
 tl=(HERE/"timeline.cjs").read_text();require(tl.count("module.exports={state,BASE_VOL,K};")==1,"Timeline export mismatch")
 tl=tl.replace("module.exports={state,BASE_VOL,K};","return {state,BASE_VOL,K};",1)
 body=(HERE/"scene.js").read_text();require(body.count("// NATIVE_LIQUID_SHADER")==1,"Source insertion mismatch")
 story="RS.cues=()=>[];\nconst NZLiquid=(()=>{\n"+tl+"\n})();\n(()=>{\n"+body.replace("// NATIVE_LIQUID_SHADER",native,1)+"\n})();\n"
 # The native template/R3 helpers are retained, but no original exhibit comes in.
 require(story.count("RS.define(")==1 and "R3.make(" not in story and "rocket" not in story.lower(),"Stock scene leaked")
 b={"id":"nz-liquid-motion-fita","title":"Gotas em transformação","size":[720,1280],"duration":9,"fps":60,"beats":[]}
 offset=0
 for id,frames,words,key in [("aproxima",180,["GOTAS","SE","APROXIMAM"],0),("forma",159,["UMA","FITA","ORGÂNICA"],1),("separa",201,["VOLTAM","A","SEPARAR"],2)]:
  d=frames/60;line=" ".join(words);marks=[{"word":w,"key":j==key,"start":offset+.42*d*j/len(words),"end":offset+.42*d*(j+1)/len(words)} for j,w in enumerate(words)]
  b["beats"].append({"id":id,"line":line,"seconds":d,"words":marks});offset+=d
 require(abs(offset-9)<1e-9,"Timeline duration")
 require(dest.resolve().parent==kit.resolve(),"Destination outside kit")
 dest.mkdir(exist_ok=False);shutil.copyfile(kit/"LICENSE",dest/"LICENSE")
 template=(kit/"template/index.html").read_text(); marker='<script src="../kit/story-kit.js"></script>'
 require(template.count(marker)==1,"Readiness insertion contract")
 (dest/"index.html").write_text(template.replace(marker,'<script src="warmup.js"></script>\n'+marker,1))
 shutil.copyfile(HERE/"warmup.js",dest/"warmup.js")
 (dest/"brief.js").write_text("globalThis.STORY="+json.dumps(b,ensure_ascii=False)+";\n")
 (dest/"story.js").write_text(story)
 frame_count=sum(round(beat["seconds"]*b["fps"]) for beat in b["beats"])
 require(frame_count==540 and abs(offset-frame_count/b["fps"])<1e-9,"Frame duration")
 return {"style":"reel-skills-liquid-motion","pin":PIN,"manifest_sha256":MANIFEST,"example_git_blob":BLOB,"license":"MIT","story_sha256":sha(dest/"story.js"),"timeline_sha256":sha(HERE/"timeline.cjs"),"warmup_sha256":sha(HERE/"warmup.js"),"warmup_source_seeks":16,"frames":frame_count,"fps":b["fps"],"duration":frame_count/b["fps"],"audio":False,"qa_artistico":"PENDENTE","publicacao":False}
if __name__=="__main__":print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
