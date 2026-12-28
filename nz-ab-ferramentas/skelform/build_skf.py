# Gera armature.json + atlas a partir da cena compartilhada; .skf = zip(armature.json, atlas0.png, readme.md).
# Formato documentado em skelform.org/dev-docs (bones/animations/atlases/visuals). Editor GPL-3.0; runtimes MIT.
import json, zipfile, subprocess, pathlib
scene=json.load(open("shared/scene.json"))
bones=[{"id":0,"name":"root","pos":{"x":0,"y":0},"rot":0,"scale":{"x":1,"y":1},"parent_id":-1,"zindex":0},
{"id":1,"name":"nick_torso","pos":{"x":590,"y":-1080},"rot":0,"scale":{"x":1,"y":1},"parent_id":0,"zindex":3},
{"id":2,"name":"nick_arm_upper","pos":{"x":100,"y":60},"rot":0,"scale":{"x":1,"y":1},"parent_id":1,"zindex":4},
{"id":3,"name":"nick_forearm_hand_sword","pos":{"x":130,"y":-40},"rot":0,"scale":{"x":1,"y":1},"parent_id":2,"zindex":5},
{"id":4,"name":"mira_torso","pos":{"x":300,"y":-1030},"rot":0,"scale":{"x":1,"y":1},"parent_id":0,"zindex":2},
{"id":5,"name":"mira_arm_r","pos":{"x":80,"y":40},"rot":0,"scale":{"x":1,"y":1},"parent_id":4,"zindex":3},
{"id":6,"name":"slime","pos":{"x":880,"y":-1210},"rot":0,"scale":{"x":1,"y":1},"parent_id":0,"zindex":2}]
def kf(frame,value): return {"frame":frame,"value":value,"start_handle":0.333,"end_handle":0.666}
anim={"name":"ab_10s","fps":30,"keyframes":[
 {"bone_id":2,"element":"Rotation","keyframes":[kf(0,0),kf(135,0.5),kf(174,-0.9),kf(216,0.2),kf(300,0)]},
 {"bone_id":3,"element":"Rotation","keyframes":[kf(0,0),kf(135,0.7),kf(174,-0.6),kf(300,0)]},
 {"bone_id":5,"element":"Rotation","keyframes":[kf(0,-0.4),kf(60,0.3),kf(120,-0.3),kf(300,0)]},
 {"bone_id":6,"element":"ScaleY","keyframes":[kf(0,1),kf(75,0.82),kf(120,1.08),kf(174,0.55),kf(216,0.01),kf(300,0.01)]}]}
arm={"version":"nz-ab-1","baked_ik":False,"bones":bones,"animations":[anim],
 "atlases":[{"filename":"atlas0.png"}],"styles":[],"inverse_kinematics":[],"visuals":[],"physics":[],
 "nz_scene":scene}
pathlib.Path("skelform/armature.json").write_text(json.dumps(arm,ensure_ascii=False,indent=2))
subprocess.run(["rsvg-convert","-w","1080","-h","1920","shared/assets/parts.svg","-o","skelform/atlas0.png"],check=True)
with zipfile.ZipFile("skelform/nick-mira-slime.skf","w",zipfile.ZIP_DEFLATED) as z:
    z.write("skelform/armature.json","armature.json"); z.write("skelform/atlas0.png","atlas0.png")
    z.writestr("readme.md","NZ A/B 10s. Mesma cena/assets. QA obrigatorio.")
print("skf ok")
