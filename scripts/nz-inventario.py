"""Cruza o seletor local com os IDs do README de satyaxbt/reel-skills. Nunca importa skills."""
import argparse,csv,runpy,sys
from pathlib import Path
base=Path(__file__).resolve().parent
cfg=runpy.run_path(str(base/'nz-skills.py'))
def itens():
    for grupo,nomes in cfg['GROUPS'].items():
        for nome in nomes:
            yield nome,grupo,('estilo' if grupo in ('animation-skills','animated-shorts') else 'apoio'),('3d' if nome=='cartoon-3d-short' else 'geral')
    for nome in (*cfg['REEL_REQUIRED'],'reel-skills-failure-log','reel-skills-host-corner'):
        yield nome,'reel-core','apoio',''
    for linha in (base/'nz-reel.tsv').read_text().splitlines():
        familia,nome=linha.split('\t')
        perfil={'paper-and-print':'papel','data-and-charts':'dados','3d-and-cinematic':'3d','pixel-dot-ascii':'pixel'}.get(familia,'geral')
        if nome in ('pixel-16bit','pixel-diorama'): perfil='pixel'
        if nome=='claymation': perfil='massinha'
        yield 'reel-skills-'+nome,familia,'estilo',perfil
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--raiz',type=Path)
    args=p.parse_args()
    rows=list(itens())
    if len(rows)!=115 or len(set(x[0] for x in rows))!=115: sys.exit('Revisar IDs duplicados ou faltantes')
    writer=csv.writer(sys.stdout,delimiter='\t')
    writer.writerow(['id','grupo','tipo','perfil_sugerido','SKILL.md','prova','arte'])
    for nome,grupo,tipo,perfil in rows:
        instalado='não verificado' if not args.raiz else ('presente' if cfg['exists'](args.raiz,nome) else 'ausente')
        prova='pendente' if tipo=='estilo' else 'não se aplica'
        if nome=='cartoon-3d-short': prova='histórica bloqueada por silêncio'
        writer.writerow([nome,grupo,tipo,perfil,instalado,prova,'pendente' if tipo=='estilo' else 'não se aplica'])
