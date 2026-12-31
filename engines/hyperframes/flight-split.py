#!/usr/bin/env python3
"""Split the three NZ source clips to local 3s roots for independent HyperFrames seeks."""
import re,sys
from pathlib import Path
src=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
style=re.search(r'<style>(.*?)</style>',src,re.S).group(1)
defs=re.search(r'<svg width="0".*?</svg>',src,re.S).group(0)
style=style.replace('"DM Sans",system-ui,sans-serif','system-ui,sans-serif')
style += '\n.scene.s3.a1,.scene.s3.a2,.scene.s3.a3{--start:0s;opacity:1;animation:none}\n'
for i in range(1,4):
    shot=re.search(r'<section id="flight-'+str(i)+r'"[^>]*>.*?</section>',src,re.S).group(0)
    shot=re.sub(r'data-start="[0-9]+"','data-start="0"',shot,count=1)
    # No absolute-cut CSS: the renderer starts each clip at its own local time.
    doc=f'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>{style}</style></head><body>{defs}<div id="stage" data-composition-id="nz-flight-{i}" data-start="0" data-width="1080" data-height="1920" data-duration="3" data-no-timeline>{shot}</div></body></html>'
    folder=out/str(i);folder.mkdir(exist_ok=True);(folder/'index.html').write_text(doc)
