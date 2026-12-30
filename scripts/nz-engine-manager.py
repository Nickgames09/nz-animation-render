"""Consulta catálogo NZ e evidências. Não instala ou executa motores."""
import argparse
import csv
import json
import re
import runpy
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
def inventory():
    return list(runpy.run_path(str(ROOT/'scripts/nz-inventario.py'))['itens']())

def registry():
    data=json.loads((ROOT/'docs/NZ-MOTORES.json').read_text(encoding='utf8'))
    rows=data['motores']
    if len(rows)!=len({row['id'] for row in rows}):
        raise ValueError('Motor duplicado')
    known={r[0] for r in inventory() if r[2]=='estilo'}
    for r in rows:
        if r['skill'] is not None and r['skill'] not in known:
            raise ValueError('Skill desconhecida: '+r['skill'])
        if (r['skill'] or '').startswith('reel-skills-'):
            declared=source_catalog().get(r['skill'])
            proof=origem(r['skill'])
            if (not declared or not proof or proof['fonte']!='reel'
                    or declared['path']!=proof['manifesto'] or r['repo']!=declared['repo']
                    or r['commit']!=proof['commit'] or not r['amostra'].get('runs')
                    or not re.fullmatch(r'[0-9a-f]{64}',r['amostra'].get('artefato_sha256',''))):
                raise ValueError('Vínculo Reel sem origem ou evidência de render consistente')
    return {r['id']:r for r in rows}

def source_catalog():
    """Referências declaradas no upstream; não equivalem a homologação."""
    data=json.loads((ROOT/'docs/NZ-MOTORES.json').read_text(encoding='utf8'))
    results={}
    for id,group,kind,_ in inventory():
        if kind!='estilo':
            continue
        source=data['fontes_catalogo'].get('reel' if id.startswith('reel-skills-') else group)
        if not source:
            continue
        slug=id.removeprefix(source['prefixo'])
        slug=source.get('aliases',{}).get(slug,slug)
        results[id]=dict(repo=source['repo'],commit=source['commit'],
                         path=source['template'].format(grupo=group,slug=slug),
                         licenca_codigo=source['licenca_codigo'],
                         estado='REFERENCIA_DOCUMENTAL',evidencia=source['evidencia'])
    return results

def origem(style):
    with (ROOT/'docs/NZ-ORIGENS.tsv').open(encoding='utf8') as stream:
        row=next((r for r in csv.DictReader(stream,delimiter='\t') if r['id']==style),None)
    if not row:
        return None
    group=row['fonte']
    data=json.loads((ROOT/'docs/NZ-MOTORES.json').read_text(encoding='utf8'))
    sources=json.loads((ROOT/'docs/NZ-APOIOS.json').read_text(encoding='utf8'))
    sources.update(data['fontes_catalogo'])
    sources['animated-shorts']=next(m for m in data['motores'] if m['id']=='cartoon-3d-short')
    src=sources[group]
    if row['commit']!=src['commit']:
        raise ValueError('Refazer auditoria da origem após mudar pin')
    route='https://github.com/{}/blob/{}/{}'.format(src['repo'],src['commit'],row['manifesto'])
    return dict(row,url=route,uso_comercial='BLOQUEADO' if style=='effects' else 'REVISAR')


def coverage():
    catalog=inventory()
    motors=registry()
    mapped={x['skill'] for x in motors.values() if x['skill'] is not None}
    with (ROOT/'docs/NZ-ORIGENS.tsv').open(encoding='utf8') as stream:
        entries=list(csv.DictReader(stream,delimiter='\t'))
    if len(entries)!=len(catalog) or {x['id'] for x in entries}!={x[0] for x in catalog}:
        raise ValueError('Origem ausente ou duplicada')
    return dict(ids_com_manifesto=len(entries),manifestos_distintos=len({(r['fonte'],r['manifesto']) for r in entries}),
                ids=len(catalog),estilos=sum(r[2]=='estilo' for r in catalog),
                apoios=sum(r[2]=='apoio' for r in catalog),ids_com_motor_explicito=len(mapped),
                ids_com_fonte_documental=len(set(source_catalog())|mapped),
                motores_historicos=len(motors),pins_e_licenca_codigo=sum(pinned(r) for r in motors.values()),
                candidatos_para_revisao=sum(pinned(r) and not r["pendencias_execucao"] for r in motors.values()),
                aprovacoes_artisticas_registradas=sum(r["arte_aprovada"] is True for r in motors.values()))

def pinned(row):
    return bool(re.fullmatch(r'[0-9a-f]{40}',row.get('commit') or '') and row.get('licenca_codigo')=='MIT')

def select(motor=None,style=None,formato='vertical',fps=None,mode='revisao'):
    motors=registry()
    errors=[]
    if (motor is None)==(style is None):
        raise ValueError('Informe um motor ou um estilo, apenas um')
    if style is not None:
        found=[r for r in inventory() if r[0]==style]
        if not found:
            errors.append('ID de estilo desconhecido')
        elif found[0][2]!='estilo':
            errors.append('ID é ferramenta de apoio')
        else:
            matches=[r for r in motors.values() if r['skill']==style]
            if len(matches)!=1:
                errors.append('Sem associação de motor comprovada para este estilo')
            else:
                motor=matches[0]['id']
    row=motors.get(motor)
    if not row:
        if not errors: errors.append('Motor desconhecido')
    else:
        if not pinned(row):errors.append('Falta commit completo ou licença de código conferida')
        errors.extend(row['pendencias_execucao'])
        if formato!=row['amostra']['formato']:errors.append('Formato ainda não ensaiado')
        if fps is not None and fps!=row['amostra']['fps_nativo']:errors.append('Cadência nativa ainda não ensaiada')
    if mode=='producao':
        errors.append('Exigir tema inédito, direitos, preflight editorial, QA técnico, artístico e aprovação do modelo')
    return dict(estado='BLOQUEADO' if errors else 'CANDIDATO_REVISAO',falhas=errors,registro=row,
                fonte_documental=source_catalog().get(style),manifesto=origem(style) if style else None,
                executar=False,publicacao=False,
                requisitos=['Conferir direitos de assets e dependências','Confirmar custo zero e capacidade do Actions',
                           'Executar apenas motor original no Actions','Registrar artifact e QA técnico/artístico'])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='cmd',required=True)
    sub.add_parser('status')
    one=sub.add_parser('selecionar')
    g=one.add_mutually_exclusive_group(required=True)
    g.add_argument('--motor')
    g.add_argument('--estilo')
    one.add_argument('--formato',choices=['vertical','horizontal'],default='vertical')
    one.add_argument('--fps',type=int,choices=[24,30,60])
    one.add_argument('--modo',choices=['revisao','producao'],default='revisao')
    a=p.parse_args()
    r=coverage() if a.cmd=='status' else select(a.motor,a.estilo,a.formato,a.fps,a.modo)
    print(json.dumps(r,ensure_ascii=False,indent=2))
    return int(r.get('estado')=='BLOQUEADO')*2
if __name__=='__main__':
    raise SystemExit(main())
