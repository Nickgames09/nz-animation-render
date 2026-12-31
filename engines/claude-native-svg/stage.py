#!/usr/bin/env python3
"""Stage exact native SVG skill template, original NZ spec, licensed font and GSAP code.
No setup scripts, no generated media or audio.
"""
import argparse, hashlib, json, pathlib, urllib.request
PIN="e225238a715e5533c0c8f1579eb159a2b849760a"
BASE="https://raw.githubusercontent.com/artemnovitckii/claude-animation-skills/"+PIN+"/"
FILES=json.loads("{\"skills/graph/template.html\":{\"sha\":\"6ddcb3b9e9e353593a7c5b6eda7f9093e0e0218b\",\"size\":6287},\"skills/minimalistic-graphics/template.html\":{\"sha\":\"520e5f30c7ccda8a785d82bb0385cff5be7e6fce\",\"size\":6727},\"LICENSE\":{\"sha\":\"4941cadb8ad2ccccccc6016c7d157a1fb6a2c88c\",\"size\":1072},\"kit/fonts/inter-500-normal.woff2\":{\"sha\":\"03aaea1ce7dcce7ccef4cf7fc116a904d50aa204\",\"size\":24368},\"kit/fonts/inter-tight-latin-700-normal.woff2\":{\"sha\":\"46b043d5fa195faef25a09d707a0891f186b1411\",\"size\":22748},\"kit/fonts/poppins-latin-400-normal.woff2\":{\"sha\":\"b69e0091c26c46151996a7feec95515567f95ac2\",\"size\":7884},\"kit/fonts/OFL-inter.txt\":{\"sha\":\"21f6aff961064c2e429f570995e446bcdd555422\",\"size\":4377},\"kit/fonts/OFL-intertight.txt\":{\"sha\":\"fab2cbf5675ed4159dbd20c1515ce9d3363ad467\",\"size\":4391},\"kit/fonts/OFL-poppins.txt\":{\"sha\":\"1ab8241c5a2c74ffdaef3e8655feb7840cc95c36\",\"size\":4386}}")
GSAP="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"
GSAP_SHA="28033e449a31ebcc396e5be8b13b63152bf03094288fb5867034321927bce087"
SPECS={
 "graph":{"label":"Templates em código","values":[0,13,79,80],"labels":["Início","Animation","Reel","Shorts"],"final":80,"prefix":"","suffix":"","decimals":0,"dark":False},
 "minimalistic-graphics":{"lines":["um passo muda pouco.","mil passos mudam tudo."],"steps":5,"light":False}}
FONTS={
 "graph":["inter-500-normal.woff2","inter-tight-latin-700-normal.woff2","OFL-inter.txt","OFL-intertight.txt"],
 "minimalistic-graphics":["poppins-latin-400-normal.woff2","OFL-poppins.txt"]}
def read(url,limit=2000000):
 with urllib.request.urlopen(url,timeout=30) as r:b=r.read(limit+1)
 if len(b)>limit:raise ValueError("file too large")
 return b
def pinned(path):
 b=read(BASE+path);p=FILES[path]
 assert len(b)==p["size"] and hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()==p["sha"],path
 return b
def main():
 p=argparse.ArgumentParser();p.add_argument("style",choices=tuple(SPECS));p.add_argument("out",type=pathlib.Path);a=p.parse_args();dst=a.out;dst.mkdir(parents=True,exist_ok=True)
 spec=SPECS[a.style]
 if a.style=="graph":
  assert spec["values"]==[0,13,79,80] and spec["final"]==80 # actual counted template inventories, not social metrics
 else:assert 3<=spec["steps"]<=7 and all(len(x)<=30 for x in spec["lines"])
 source= "skills/"+a.style+"/template.html"; b=pinned(source); text=b.decode("utf-8")
 assert text.count("__SPEC__")==1 and text.count("__DURATION__")==2
 # Preserve the scene and its motion exactly; original short duration plus payoff hold.
 text=text.replace("__SPEC__",json.dumps(spec,ensure_ascii=False)).replace("__DURATION__","5.000").replace('data-fps="30"','data-fps="60"')
 if a.style=="graph":
  # Clamp the upstream Catmull-Rom control points to each observed interval.
  # A near-flat [79,80] interval overshot to 84 in v1; data must never exceed its actual bound.
  old="  d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;"
  fix="  const yy=[c1[1],c2[1]].map(y=>Math.max(Math.min(p1[1],p2[1]),Math.min(Math.max(p1[1],p2[1]),y))).sort((a,b)=>p2[1]>=p1[1]?a-b:b-a); c1[1]=yy[0]; c2[1]=yy[1];\n"+old
  assert text.count(old)==1
  text=text.replace(old,fix)
  text=text.replace("Math.max(0, (Y0 - pt.y)", "Math.min(vmax, Math.max(0, (Y0 - pt.y)").replace("/ (Y0 - Y1) * vmax);","/ (Y0 - Y1) * vmax));")
 (dst/"index.html").write_text(text,encoding="utf-8")
 (dst/"fonts").mkdir(exist_ok=True);(dst/"vendor").mkdir(exist_ok=True)
 for f in FONTS[a.style]:(dst/"fonts"/f).write_bytes(pinned("kit/fonts/"+f))
 (dst/"LICENSE-animation-skills").write_bytes(pinned("LICENSE"))
 g=read(GSAP);assert hashlib.sha256(g).hexdigest()==GSAP_SHA
 (dst/"vendor"/"gsap.min.js").write_bytes(g)
 (dst/"provenance.json").write_text(json.dumps({"repo":"artemnovitckii/claude-animation-skills","pin":PIN,"source":source,"git_blob":FILES[source]["sha"],"raw_sha256":hashlib.sha256(b).hexdigest(),"spec":spec,"fps":60,"frames":300,"duracao":5,"publicacao":False,"media":False,"licenca_gsap":"https://gsap.com/standard-license/"},ensure_ascii=False,indent=2))
 print(a.style,"template hash verified; font OFL; GSAP hash verified; source staged, nothing executed")
if __name__=="__main__":main()
