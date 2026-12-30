"""Aplica somente ao film.js após o patch NZ do PR 14, no clone temporário."""
import hashlib
import json
import re
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent


def compile_scene(src,plan,cast):
    if hashlib.sha256(src.encode()).hexdigest()!='68e5534662d916dc6f5d1c52883dacbf78fe150642e18a46d2be2522f6dc2452':
        raise ValueError('Revisar as interfaces do film.js antes de adaptar')
    if plan['motor']!='toonshorts-roundfolk' or plan['tipo']!='prova':
        raise ValueError('Exige prova Roundfolk')
    times=[]
    offset=0
    for p in plan['planos']:
        if type(p['frames'])!=int or p['frames']<1:
            raise ValueError('Duração de plano')
        times.append(offset/30)
        offset+=p['frames']
        if not p['atores'] or any(a['id'] not in cast for a in p['atores']):
            raise ValueError('Elenco ausente')
        if p['camera']['plano'] not in ('dupla','solo') or not 0<=p['destaque']<len(p['texto'].split()):
            raise ValueError('Plano ou destaque inválido')
    if not (6<=len(times) and 0<offset<=3600):
        raise ValueError('Revisar duração e planos')
    def section(a,b):
        return src[src.index(a):src.index(b,src.index(a))]
    # Reaproveita a abertura e o pós da peça. O bloco narrativo antigo não é importado.
    code=src[:src.index('window.DUR=')]
    code+=f'window.DUR={offset/30};\nexport const SHOTS={json.dumps(times)};\n'
    code+='const PLAN='+json.dumps(plan,ensure_ascii=False)+';\nconst CAST='+json.dumps(cast)+';\n'
    code+=section('const canvas =','const world =')
    code+=(HERE/'palco.js').read_text()
    code+='\nfunction draw(t){play(t);scene.updateMatrixWorld(true);const k=0;\n'
    code+=section('const c = (window.CAM_OVERRIDE','const k = camShake')
    code+=section('camera.fov =','  // overlay:')
    code+='octx.clearRect(0,0,W,H);caption(t);}\n'
    code+=section('renderer.compile(scene, camera);','window.__state=')
    code+='window.__state={troupe,camera,shotCam};\n'
    return code,offset


if __name__=='__main__':
    target=Path(sys.argv[1])
    source=Path(sys.argv[2])
    made,frames=compile_scene(target.read_text(),json.loads(source.read_text()),
                              json.loads((HERE/'elenco.json').read_text()))
    target.write_text(made)
    print(frames)
