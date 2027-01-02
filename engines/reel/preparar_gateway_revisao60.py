"""Review only: transform the exact prepared P1 visual into native half-frame samples.
The source episode grid, interval receipt and original adapter stay unchanged.
"""
import hashlib,json,sys
from pathlib import Path
from preparar_geo_ep import canonical, SOURCE_SHA, PIECE_SHA
def require(ok,why):
 if not ok:raise ValueError(why)
def replace_once(s,a,b):
 require(s.count(a)==1,"Reviewed adapter signature diverged")
 return s.replace(a,b,1)
def transform_scene(s):
 changes=[
 ("RS.define({step:30,scenes:RS.story.beats.map","RS.define({step:60,scenes:RS.story.beats.map"),
 ("b.global_frame_start+b.frames-1,b.global_frame_start+Math.round(u*30)","b.global_frame_start+b.frames-.5,b.global_frame_start+Math.round(u*60)/2"),
 ("if(!Number.isInteger(f)||f<0||f>=2162)","if(!Number.isInteger(f*2)||f<0||f>=194)"),
 ("(LIM[plan]-LIM[plan-1]-1)","(LIM[plan]-LIM[plan-1]-.5)"),
 ("cam=mixEP(1,1.07,ease(p));lean=.12*pulseEP(p,.45,.42);","cam=mixEP(1,1.16,.32*p+.68*ease(p));lean=.28*pulseEP(p,.27,.56);"),
 ("12*sin(f*.008+i)","15*sin(f*.016+i)"),
 ("sin(f*.035+i)*.7","sin(f*.048+i)*1.1"),
 ("const x=500+pan,y=721","const x=435+pan,y=721"),
 ("childEP(g,98,145,.69,","childEP(g,98,145,.83,"),
 ("skyEP(g,f,h.cam,s.plan===11,0);","skyEP(g,f,h.cam,s.plan===11,-12*ease(s.p));"),
 ("terrainEP(g,f,0,s.plan===11);","terrainEP(g,f,-18*ease(s.p),s.plan===11);"),
 ("h.moon.y+h.moon.r+31,21,","h.moon.y+h.moon.r+31,24,"),
 ]
 for a,b in changes:s=replace_once(s,a,b)
 return s
def transform_brief(s):
 prefix="globalThis.STORY = "
 require(s.startswith(prefix) and s.endswith(";\n"),"Brief original desconhecido")
 b=json.loads(s[len(prefix):-2]);require(b["fps"]==30 and b["duration"]==194/30 and len(b["beats"])==1 and b["beats"][0]["id"]==1 and b["beats"][0]["global_frame_start"]==0 and b["beats"][0]["frames"]==194,"Brief tem de ser P01 integral")
 b["fps"]=60
 return prefix+json.dumps(b,ensure_ascii=False)+";\n"
def prepare_revision(folder):
 p=folder/"interval-receipt.json";raw=p.read_bytes();r=json.loads(raw)
 require(r["origem_sha256_declarado"]==SOURCE_SHA and r["sha256_peca_canonica"]==PIECE_SHA and r["render_interval"]=={"start_frame":0,"frames":194,"shot_id":1} and r["fps"]==30,"Só P01 original validado")
 scene=folder/"story.js";brief=folder/"brief.js";orig_scene=scene.read_bytes();orig_brief=brief.read_bytes()
 made_scene=transform_scene(orig_scene.decode()).encode();made_brief=transform_brief(orig_brief.decode()).encode()
 scene.write_bytes(made_scene);brief.write_bytes(made_brief)
 sha=lambda v:hashlib.sha256(v).hexdigest()
 receipt={"estado":"revision_prepared_not_rendered","source_interval_receipt_sha256":sha(raw),"origem_sha256_declarado":SOURCE_SHA,"sha256_peca_canonica":PIECE_SHA,"sha256_intervalo_canonico":r["sha256_intervalo_canonico"],"source_fps":30,"source_frames":194,"output_fps":60,"output_frames":388,"duration":194/30,"story_before_sha256":sha(orig_scene),"story_after_sha256":sha(made_scene),"brief_before_sha256":sha(orig_brief),"brief_after_sha256":sha(made_brief),"audio":False,"publicacao":False,"qa_artistico":"PENDENTE"}
 (folder/"revision-receipt.json").write_bytes(canonical(receipt))
 return receipt
if __name__=="__main__":print(canonical(prepare_revision(Path(sys.argv[1]))).decode(),end="")
