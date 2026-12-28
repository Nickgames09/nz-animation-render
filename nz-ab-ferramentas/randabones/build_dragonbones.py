# Gera DragonBones 5.5 JSON (_ske/_tex) da mesma cena. Randabones: MIT integral, v0.1.0 imaturo.
import json, subprocess, pathlib
scene=json.load(open("shared/scene.json"))
def bone(name,parent,x,y): return {"name":name,"parent":parent,"transform":{"x":x,"y":y}}
ske={"frameRate":30,"name":"nz-ab","version":"5.5","compatibleVersion":"5.5","armature":[{
 "type":"Armature","frameRate":30,"name":"nick_mira_slime",
 "bone":[bone("root","",0,0),bone("nick_torso","root",590,1080),bone("nick_arm_upper","nick_torso",100,60),
         bone("nick_forearm_hand_sword","nick_arm_upper",130,-40),bone("mira_torso","root",300,1030),
         bone("mira_arm_r","mira_torso",80,40),bone("slime","root",880,1210)],
 "slot":[{"name":"nick","parent":"nick_torso","displayIndex":0},{"name":"mira","parent":"mira_torso","displayIndex":0},
         {"name":"slime","parent":"slime","displayIndex":0}],
 "skin":[{"name":"","slot":[{"name":"nick","display":[{"name":"nick","type":"image"}]},
         {"name":"mira","display":[{"name":"mira","type":"image"}]},{"name":"slime","display":[{"name":"slime","type":"image"}]}]}],
 "animation":[{"name":"ab_10s","duration":300,"playTimes":1,"bone":[
   {"name":"nick_arm_upper","rotateFrame":[{"duration":135,"rotate":0},{"duration":39,"rotate":28},{"duration":42,"rotate":-52},{"duration":84,"rotate":0}]},
   {"name":"mira_arm_r","rotateFrame":[{"duration":60,"rotate":-23},{"duration":60,"rotate":17},{"duration":180,"rotate":0}]},
   {"name":"slime","scaleFrame":[{"duration":75,"x":1,"y":1},{"duration":45,"x":1.1,"y":0.82},{"duration":54,"x":1.25,"y":0.55},{"duration":126,"x":0.01,"y":0.01}]}]}],
 "nz_scene":scene}]}
tex={"name":"nz-ab","imagePath":"atlas.png","width":1080,"height":1920,
 "SubTexture":[{"name":"nick","x":450,"y":555,"width":515,"height":745},{"name":"mira","x":170,"y":540,"width":370,"height":700},
               {"name":"slime","x":770,"y":1120,"width":220,"height":180}]}
pathlib.Path("randabones/nz-ab_ske.json").write_text(json.dumps(ske,ensure_ascii=False,indent=2))
pathlib.Path("randabones/nz-ab_tex.json").write_text(json.dumps(tex,ensure_ascii=False,indent=2))
subprocess.run(["rsvg-convert","-w","1080","-h","1920","shared/assets/parts.svg","-o","randabones/atlas.png"],check=True)
print("dragonbones ok")
