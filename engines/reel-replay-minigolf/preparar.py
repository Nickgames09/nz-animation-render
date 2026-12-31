"""Use the audited MIT native Event Replay style, excluding stock scenes/assets."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/3d-and-cinematic/landing-replay"
MANIFEST="eaa17f703ec9111a2f437f0fc0db02f5a19d67a55f13ee372922f500fb82e6ce"
BLOB="c336ca2545bbee222bea334728ae58cf8fa74343"
def require(ok,msg):
 if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(native):
 kept=[]
 for prefix in ("  const wire = ",):
  lines=[line for line in native.splitlines() if line.startswith(prefix)]
  require(len(lines)==1 and lines[0].endswith(";"),"Pack helpers changed")
  kept+=lines
 require(not any("R3.make(" in l for l in kept),"Stock scene forbidden")
 return "\n".join(kept)
def build(kit,dest):
 require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pin mismatch")
 pack=kit/PACK;require(sha(pack/"SKILL.md")==MANIFEST,"Manifest mismatch")
 require(subprocess.check_output(["git","hash-object",str(pack/"story.js")],text=True).strip()==BLOB,"Example blob mismatch")
 require((kit/"LICENSE").read_text().startswith("MIT License"),"License mismatch")
 native=extract((pack/"story.js").read_text())
 tl=(HERE/"timeline.cjs").read_text();require(tl.count("module.exports={state,R,H,CUP};")==1,"Timeline export mismatch")
 tl=tl.replace("module.exports={state,R,H,CUP};","return {state,R,H,CUP};",1)
 body=(HERE/"scene.js").read_text();require(body.count("// NATIVE_REPLAY_HELPERS")==1,"Source insertion mismatch")
 story="RS.cues=()=>[];\nconst NZReplay=(()=>{\n"+tl+"\n})();\n(()=>{\n"+body.replace("// NATIVE_REPLAY_HELPERS",native,1)+"\n})();\n"
 # The native template/R3 helpers are retained, but no original exhibit comes in.
 require(story.count("RS.define(")==1 and "R3.make(" not in story and "rocket" not in story.lower(),"Stock scene leaked")
 b={"id":"nz-replay-minigolf","title":"Replay ilustrativo de mini-golfe","size":[720,1280],"duration":9,"fps":60,"beats":[]}
 offset=0
 for id,frames,words,key in [("rolando",126,["A","BOLA","ROLA"],1),("trilha",286,["VEJA","O","CAMINHO"],2),("copo",128,["CAIU","NO","COPO"],0)]:
  d=frames/60;line=" ".join(words);marks=[{"word":w,"key":j==key,"start":offset+.42*d*j/len(words),"end":offset+.42*d*(j+1)/len(words)} for j,w in enumerate(words)]
  b["beats"].append({"id":id,"line":line,"seconds":d,"words":marks});offset=round(offset*b["fps"]+frames)/b["fps"]
 # Keep the beat cut between samples. 2.1 + 286/60 exceeds 412/60 by one ULP.
 # The word onset remains exactly 412/60. Total duration is unchanged.
 b["beats"][1]["seconds"]-=.0001
 b["beats"][2]["seconds"]+=.0001
 cut=sum(t["seconds"] for t in b["beats"][:2])
 require(411/60 < cut < 412/60 and abs(sum(t["seconds"] for t in b["beats"])-9)<1e-9,"Beat boundary")
 require(b["beats"][-1]["words"][0]["start"]==412/b["fps"],"Cup caption out of sync")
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
 return {"style":"reel-skills-landing-replay","pin":PIN,"manifest_sha256":MANIFEST,"example_git_blob":BLOB,"license":"MIT","story_sha256":sha(dest/"story.js"),"timeline_sha256":sha(HERE/"timeline.cjs"),"warmup_sha256":sha(HERE/"warmup.js"),"warmup_source_seeks":16,"frames":frame_count,"fps":b["fps"],"duration":frame_count/b["fps"],"audio":False,"qa_artistico":"PENDENTE","publicacao":False}
if __name__=="__main__":print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
