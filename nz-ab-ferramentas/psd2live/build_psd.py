# Gera PSD em camadas nomeadas a partir de parts.svg (rsvg-convert por grupo via --export-id).
# Roda SO no GitHub Actions (codigo de terceiros nao executa local). Licenca: editor GPL-3.0, runtime MIT.
import subprocess, pathlib
from psd_tools import PSDImage
from psd_tools.api.layers import PixelLayer
from PIL import Image
groups=["background","extras_desaturated","mira","nick","slime","hud"]
psd=PSDImage.new("RGBA",(1080,1920))
for g in groups:
    png=f"psd2live/{g}.png"
    subprocess.run(["rsvg-convert","-w","1080","-h","1920","--export-id",g,"shared/assets/parts.svg","-o",png],check=True)
    layer=PixelLayer.frompil(Image.open(png).convert("RGBA"),psd,layer_name=g)
    psd.append(layer)
psd.save("psd2live/nick-mira-slime.psd")
print("PSD ok", groups)
