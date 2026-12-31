"""Use the audited MIT native Tool Reel Host style, excluding stock scenes/assets."""
import hashlib,json,subprocess,sys,shutil
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN="abb8f8b0849714fe220bf7a8c49b4e00b6e96079"
PACK="styles/flat-and-sticker/tool-reel-host"
MANIFEST="36d443ad36a3fa5704a5fd9458ac990f7e30f2c97f0a6bebce34bbebdfb7f933"
BLOB="dba1b22d1a352417761a949d8a389c2157d408b3"
def require(ok,msg):
 if not ok:raise ValueError(msg)
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def extract(native):
 kept=[]
 for p in ("  const ink = ","  const chip = "):
  lines=[l for l in native.splitlines() if l.startswith(p)]
  require(len(lines)==1 and lines[0].endswith(";"),"Native helper boundary")
  kept+=lines
 for a,b in (("  const bg = ","  // the persistent layer:"),("  const arm = ","  const host = ")):
  require(native.count(a)==1 and native.count(b)==1,"Native card/arm boundary")
  kept.append(native[native.index(a):native.index(b)])
 bar=[l for l in native.splitlines() if l.startswith("  const bar = ")]
 require(len(bar)==1 and bar[0].endswith(";"),"Native bar boundary")
 kept+= [bar[0].replace("'TOOL '","'ITEM '").replace(" + ' / 6'"," + ' / '+TOOL.length").replace("i < 6","i < TOOL.length").replace("i * 60","i * 117").replace("54, 18","106, 18").replace("54 * f","106 * f")]
 kept="\n".join(kept)
 require("const scene = " in kept and "const arm = " in kept and "rocket" not in kept.lower() and "R3.make(" not in kept,"No stock scenes")
 return kept
def build(kit,dest):
 require(subprocess.check_output(["git","-C",str(kit),"rev-parse","HEAD"],text=True).strip()==PIN,"Pin mismatch")
 pack=kit/PACK;require(sha(pack/"SKILL.md")==MANIFEST,"Manifest mismatch")
 require(subprocess.check_output(["git","hash-object",str(pack/"story.js")],text=True).strip()==BLOB,"Example blob mismatch")
 require((kit/"LICENSE").read_text().startswith("MIT License"),"License mismatch")
 native=extract((pack/"story.js").read_text())
 tl=(HERE/"timeline.cjs").read_text();require(tl.count("module.exports={state,SCALE,FLOOR};")==1,"Timeline export mismatch")
 tl=tl.replace("module.exports={state,SCALE,FLOOR};","return {state,SCALE,FLOOR};",1)
 body=(HERE/"scene.js").read_text();require(body.count("// NATIVE_TOOL_HELPERS")==1,"Source insertion mismatch")
 story="RS.cues=()=>[];\nconst NZTool=(()=>{\n"+tl+"\n})();\n(()=>{\n"+body.replace("// NATIVE_TOOL_HELPERS",native,1)+"\n})();\n"
 # The native template/R3 helpers are retained, but no original exhibit comes in.
 require(story.count("RS.define(")==1 and "R3.make(" not in story and "rocket" not in story.lower(),"Stock scene leaked")
 b={"id":"nz-tool-host-mesa","title":"Três itens de mesa","size":[720,1280],"duration":9,"fps":60,"beats":[]}
 offset=0
 for id,frames,words,key in [("regua",180,["UM","TRAÇO","RETO"],2),("marcador",180,["MARQUE","O","SINAL"],0),("borracha",180,["APAGUE","O","GRAFITE"],2)]:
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
 return {"style":"reel-skills-tool-reel-host","pin":PIN,"manifest_sha256":MANIFEST,"example_git_blob":BLOB,"license":"MIT","story_sha256":sha(dest/"story.js"),"timeline_sha256":sha(HERE/"timeline.cjs"),"warmup_sha256":sha(HERE/"warmup.js"),"warmup_source_seeks":16,"frames":frame_count,"fps":b["fps"],"duration":frame_count/b["fps"],"audio":False,"qa_artistico":"PENDENTE","publicacao":False}
if __name__=="__main__":print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False,indent=2))
