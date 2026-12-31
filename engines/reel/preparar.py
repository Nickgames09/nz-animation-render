"""Prepara a peça sobre o kit Reel fixado. Nenhuma cena do demo entra na peça."""
import csv
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]


def brief(plan):
    fps=plan.get('fps',30)
    if fps!=30 and not (fps==60 and (plan.get('estilo'),plan.get('direcao')) in (('reel-skills-probability-physics','quedas'),('reel-skills-city-night-glow','bondinho'),('reel-skills-shape-morph','metamorfose'),('reel-skills-cartoon-explainer','jardineiro'),('reel-skills-single-line-art','umtraco'),('reel-skills-chalkboard','plantinha'),('reel-skills-blueprint','bicicleta'),('reel-skills-paper-relief-map','rio'),('reel-skills-math-manim','areafigura'),('reel-skills-flat-vector','peixevoador'),('reel-skills-sticker-explainer','mochilapasseio'),('reel-skills-boil-line','bolaquica'),('reel-skills-ink-zine','cartaztintas'),('reel-skills-collage-annotated','rampacarrinho'),('reel-skills-bauhaus-beat','ponteformas'))):
        raise ValueError('FPS de fonte não autorizado')
    ratio=.53 if plan.get('estilo')=='reel-skills-single-line-art' else .5 if plan.get('estilo')=='reel-skills-cartoon-explainer' else .48
    t=0
    beats=[]
    for p in plan['planos']:
        seconds=p['frames']/fps
        words=p['texto'].split()
        if (not 2<=len(words)<=5 or not 0<=p['destaque']<len(words)
                or type(p['frames']) is not int or seconds<=0):
            raise ValueError('Timing ou legenda inválida')
        marks=[dict(word=w,key=i==p['destaque'],start=t+ratio*seconds*i/len(words),
                    end=t+ratio*seconds*(i+1)/len(words)) for i,w in enumerate(words)]
        if plan.get('estilo')=='reel-skills-single-line-art' and p['id']=='inicio':
            marks=[dict(word=w,key=i==p['destaque'],start=0,end=.85) for i,w in enumerate(words)]
        beats.append(dict(id=p['id'],line=p['texto'],words=marks,seconds=seconds,fundo=p['fundo']))
        t+=seconds
    if len(beats)<6 or len({b['id'] for b in beats})!=len(beats) or t>120:
        raise ValueError('Revisar duração ou IDs dos planos')
    return dict(id='nz',title=plan['titulo'],size=[720,1280],fps=fps,beats=beats)


def adapt(src, style, direcao=None):
    if style=='reel-skills-cut-paper':
        keys=['sheet','cut','hill','cloud']
        if direcao not in (None, 'papel'):
            raise ValueError('Direção incompatível com papel')
        entry='papel.js'
        prefix=''
    elif style=='reel-skills-lego-brick':
        # Só os quatro construtores do pack pinado; o exemplo completo não entra.
        keys=['pl','stud','brick','add']
        entries={'farol':'farol.js','estacao':'estacao.js'}
        if (direcao or 'farol') not in entries:
            raise ValueError('Direção de blocos não autorizada')
        entry=entries[direcao or 'farol']
        prefix='let T, env; const M={}, G={};\n'
    elif style=='reel-skills-pixel-16bit':
        if direcao!='lanterna':
            raise ValueError('Direção pixel não autorizada')
        # Paleta, grade e quatro rotinas genéricas do story.js pinado.
        keys=['{ seg, lerp, clamp, hash, fbm }','px','ball','hills']
        entry='lanterna.js'
        prefix=''
    elif style=='reel-skills-vox-editorial':
        if direcao!='gelo':
            raise ValueError('Direção editorial não autorizada')
        keys=['{ seg, lerp, clamp, hash, rng, text, E, disc }','COL','art','strip','IN','burst']
        entry='gelo.js'
        prefix=''
    elif style=='reel-skills-probability-physics':
        if direcao!='quedas':
            raise ValueError('Direção de física não autorizada')
        keys=['label']
        entry='quedas.js'
        prefix=''
    elif style=='reel-skills-city-night-glow':
        if direcao!='bondinho':
            raise ValueError('Direção urbana não autorizada')
        keys=['{ lerp, clamp, seg, hash, rng, noise, TAU, E }','add','sky','row']
        entry='bondinho.js'
        prefix=''
    elif style=='reel-skills-shape-morph':
        if direcao!='metamorfose':
            raise ValueError('Direção morph não autorizada')
        keys=['res','mixS','path','at','draw']
        entry='metamorfose.js'
        prefix=''
    elif style=='reel-skills-cartoon-explainer':
        if direcao!='jardineiro':
            raise ValueError('Direção de cartoon não autorizada')
        keys=['{ seg, lerp, clamp, hash, E, disc, text }','o','sky','bubble','cloud','land']
        entry='jardineiro.js'
        prefix=''
    elif style=='reel-skills-single-line-art':
        if direcao!='umtraco':
            raise ValueError('Direção de traço não autorizada')
        keys=['{ seg, lerp, clamp, text, E, disc }','pen']
        entry='umtraco.js'
        prefix=''
    elif style=='reel-skills-chalkboard':
        if direcao!='plantinha':
            raise ValueError('Direção de giz não autorizada')
        keys=[]
        entry='plantinha.js'
        prefix="const {seg,lerp,clamp,hash,text,E,rng}=RS,F='Georgia, Times New Roman, serif',C={w:'#f1f3ea',y:'#f6dd7a',r:'#f39a86',b:'#9fd2ee'},GREEN='#b0daa1';let L;\n"
    elif style=='reel-skills-blueprint':
        if direcao!='bicicleta':
            raise ValueError('Direção blueprint não autorizada')
        keys=['{ seg, lerp, text, line }','grid','T','dim','note','axis']
        entry='bicicleta.js'
        prefix=''
    elif style=='reel-skills-paper-relief-map':
        if direcao!='rio':
            raise ValueError('Direção de relevo não autorizada')
        keys=['{ seg, lerp, clamp, text, E, fbm, disc }','drop','sea','land','pin']
        entry='rio.js'
        prefix=''
    elif style=='reel-skills-math-manim':
        if direcao!='areafigura':
            raise ValueError('Direção matemática não autorizada')
        keys=['eq']
        entry='areafigura.js'
        prefix='  const { seg, lerp, clamp, text, line, disc, E } = RS;\n'
    elif style=='reel-skills-flat-vector':
        if direcao!='peixevoador':
            raise ValueError('Direção flat vector não autorizada')
        keys=['{ seg, lerp, clamp, E, disc, text, rr }','pill','tri']
        entry='peixevoador.js'
        prefix=''
    elif style=='reel-skills-sticker-explainer':
        if direcao!='mochilapasseio':
            raise ValueError('Direção sticker não autorizada')
        keys=['{ seg, lerp, clamp, hash, E, disc, rr, text }','make','stick','note','bend']
        entry='mochilapasseio.js'
        prefix=''
    elif style=='reel-skills-boil-line':
        if direcao!='bolaquica':
            raise ValueError('Direção boil-line não autorizada')
        keys=['{ seg, lerp, clamp, hash, text, E }','ink','fill','shape','ground']
        entry='bolaquica.js'
        prefix=''
    elif style=='reel-skills-ink-zine':
        if direcao!='cartaztintas':
            raise ValueError('Direção ink zine não autorizada')
        keys=['{ seg, lerp, clamp, hash, text, E }','screen','pr','circ','word']
        entry='cartaztintas.js'
        prefix=''
    elif style=='reel-skills-collage-annotated':
        if direcao!='rampacarrinho':
            raise ValueError('Direção collage annotated não autorizada')
        keys=['{ seg, lerp, hash, rng, text, disc, line }','engrave','box']
        entry='rampacarrinho.js'
        prefix=''
    elif style=='reel-skills-bauhaus-beat':
        if direcao!='ponteformas':
            raise ValueError('Direção Bauhaus não autorizada')
        keys=['{ disc, text }','sq','on','num']
        entry='ponteformas.js'
        prefix=''
    else:
        raise ValueError('Ainda sem direção de cena própria para este pack')
    keep=[]
    for key in keys:
        matched=[line for line in src.splitlines() if line.startswith('  const '+key+' = ')]
        if len(matched)!=1:
            raise ValueError('Conferir API de '+key)
        line=matched[0]
        if style=='reel-skills-lego-brick' and key=='stud':
            line=line.split('//',1)[0].rstrip()
        if style=='reel-skills-cartoon-explainer' and key.startswith('{ seg,'):
            line=line.replace('\"Comic Sans MS\", \"Segoe Print\", cursive','\"Noto Sans\", Arial, sans-serif')
        if style=='reel-skills-single-line-art' and key.startswith('{ seg,'):
            line=line.replace('\"Segoe UI Light\", \"Segoe UI\", sans-serif','\"Noto Sans\", Arial, sans-serif')
        if not line.endswith(';'):
            raise ValueError('Conferir API de '+key)
        keep.append(line)
    if style=='reel-skills-vox-editorial':
        # Extrair apenas a função de montagem e seus keyframes; o corpo do demo
        # não é importado. Evitar NaN no shake quando o roteiro não tem telemetria.
        start='  const board = '
        end='  const burst = '
        if src.count(start)!=1 or src.count(end)!=1 or src.index(start)>=src.index(end):
            raise ValueError('Conferir API de board editorial')
        board=src[src.index(start):src.index(end)].rstrip()
        original='let sh = k.shakeAmt * 0.7;'
        if not board.endswith('}; };') or board.count(original)!=1:
            raise ValueError('Conferir montagem editorial')
        keep.append(board.replace(original,'let sh = (Number.isFinite(k.shakeAmt) ? k.shakeAmt : 0) * 0.7;'))
    if style=='reel-skills-chalkboard':
        # Only generic chalk and cached board texture; example scenes never enter.
        for start,end in [('  const len = ','  const hero = '),('  const draw = ','  const eraser = ')]:
            if src.count(start)!=1 or src.count(end)!=1 or src.index(start)>=src.index(end):
                raise ValueError('Conferir API do giz')
            generic=src[src.index(start):src.index(end)].rstrip()
            if not generic.endswith(';'):
                raise ValueError('API do giz divergente')
            keep.append(generic)
    if style=='reel-skills-paper-relief-map':
        start='  const build = '
        end='  const drop = '
        if src.count(start)!=1 or src.count(end)!=1 or src.index(start)>=src.index(end):
            raise ValueError('Conferir construtor de relevo')
        generic=src[src.index(start):src.index(end)].rstrip()
        if not generic.endswith(';'):
            raise ValueError('API relevo divergente')
        keep.append(generic)
    if style=='reel-skills-collage-annotated':
        start='  const chart = '
        end='  /** detector box:'
        if src.count(start)!=1 or src.count(end)!=1 or src.index(start)>=src.index(end):
            raise ValueError('Revisar construtor de carta anotada')
        generic=src[src.index(start):src.index(end)].rstrip()
        if not generic.endswith('});'):
            raise ValueError('Carta divergente')
        keep.append(generic)
    code='(() => {\n'+prefix+'\n'.join(keep)+'\n'+(HERE/entry).read_text()+'\n})();\n'
    if 'rocket' in code.lower() or 'telemetry' in code or code.count('RS.define(')!=1:
        raise ValueError('Verificar isolamento do exemplo')
    return code

def prepare(kit,plan):
    with (ROOT/'docs/NZ-ORIGENS.tsv').open() as f:
        row=next(r for r in csv.DictReader(f,delimiter='\t') if r['id']==plan['estilo'])
    pin=subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()
    if row['fonte']!='reel' or pin!=row['commit'] or plan['motor']!='reel-skills' or plan['tipo']!='prova':
        raise ValueError('Origem ou perfil de prova divergente')
    path=kit/row['manifesto']
    if hashlib.sha256(path.read_bytes()).hexdigest()!=row['sha256']:
        raise ValueError('Arquivo original alterado')
    src=path.with_name('story.js')
    oid=subprocess.check_output(['git','hash-object',str(src)],text=True).strip()
    if oid!=row['exemplo_git']:
        raise ValueError('Exemplo divergente')
    if row['id'] in ('reel-skills-pixel-16bit','reel-skills-vox-editorial','reel-skills-probability-physics','reel-skills-city-night-glow','reel-skills-shape-morph','reel-skills-cartoon-explainer','reel-skills-single-line-art','reel-skills-chalkboard','reel-skills-blueprint','reel-skills-paper-relief-map','reel-skills-math-manim','reel-skills-flat-vector','reel-skills-sticker-explainer','reel-skills-boil-line','reel-skills-ink-zine','reel-skills-collage-annotated','reel-skills-bauhaus-beat'):
        # Mapa de templates aprovado: confirmar licença e runtime usados.
        allowed={
            'LICENSE':'bb58862b3ee49d80d51ec8b054cbd23a9f619087',
            'kit/story-kit.js':'46bb1c28b030a2e64519baba570974a88b7042e7',
            'kit/word-captions.js':'5c3a550040fcf463583774d96a9f27a95486ede6',
            'kit/pixel-font.js':'10558fdeb0cfb47fcc0f10c37a98a02c169dea6a',
        }
        for rel,expected in allowed.items():
            real=subprocess.check_output(['git','hash-object',str(kit/rel)],text=True).strip()
            if real!=expected:
                raise ValueError('Runtime/licença do template divergente: '+rel)
    package=brief(plan)
    adapter=adapt(src.read_text(),row['id'],plan.get('direcao'))
    dest=kit/'nz'
    dest.mkdir()
    shutil.copyfile(kit/'template/index.html',dest/'index.html')
    shutil.copyfile(kit/'LICENSE',dest/'LICENSE')
    (dest/'brief.js').write_text('globalThis.STORY = '+json.dumps(package,ensure_ascii=False)+';\n')
    # Desliga inclusive a lista de eventos sonoros de demonstração.
    (dest/'story.js').write_text("RS.cues = () => [];\n"+adapter)


if __name__=='__main__':
    prepare(Path(sys.argv[1]),json.loads(Path(sys.argv[2]).read_text(encoding='utf8')))
