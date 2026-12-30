"""Cruza IDs NZ com manifests Git fixados sem importar ou executar código externo."""
import argparse
import collections
import hashlib
import json
from pathlib import Path
import re
import runpy
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
manager = runpy.run_path(str(ROOT/'scripts/nz-engine-manager.py'))


def fontes():
    data = json.loads((ROOT/'docs/NZ-MOTORES.json').read_text())
    groups = json.loads((ROOT/'docs/NZ-APOIOS.json').read_text())
    groups.update(data['fontes_catalogo'])
    groups['animated-shorts'] = manager['registry']()['cartoon-3d-short']
    return groups


def git(folder, *args):
    return subprocess.run(['git','-C',str(folder),*args], check=True,
                          capture_output=True,timeout=120).stdout.decode('utf8')


def snapshot(repo, sha, folder):
    if not re.fullmatch(r'[\w.-]+/[\w.-]+',repo) or not re.fullmatch('[a-f0-9]{40}',sha):
        raise ValueError('Origem inválida')
    git(folder, 'init','-q')
    git(folder,'remote','add','origin','https://github.com/'+repo+'.git')
    git(folder,'config','remote.origin.promisor','true')
    git(folder,'config','remote.origin.partialclonefilter','blob:none')
    git(folder,'fetch','--depth=1','--filter=blob:none','--no-tags','origin',sha)
    if git(folder,'rev-parse','FETCH_HEAD').strip()!=sha:
        raise ValueError('Commit divergente')
    # Índice sem checkout, sem symlinks. Lê só manifests e metadados do pack.
    entries={}
    for row in git(folder,'ls-tree','-rz',sha).split('\0'):
        if not row:
            continue
        meta,path=row.split('\t',1)
        mode,kind,blob=meta.split()
        if mode in ('100644','100755') and kind=='blob' and re.fullmatch(r'[a-zA-Z0-9._/-]+',path):
            entries[path]=blob
    wanted=[p for p in entries if Path(p).name=='SKILL.md' or
            (p.startswith('styles/') and p.endswith('/pack.json'))]
    if wanted:
        git(folder,'checkout',sha,'--',*wanted)
    return entries


def select_path(name,group,files,folder,refs):
    if name in refs:
        p=refs[name]['path']
        if p in files:
            return p
    matches=[]
    for p in files:
        if Path(p).name!='SKILL.md':
            continue
        doc=(folder/p).read_text(encoding='utf8',errors='replace')[:4096]
        hit=re.search(r'(?m)^name:\s*["\x27]?([a-z0-9_-]+)',doc)
        if hit and hit[1]==name:
            matches.append(p)
    if len(matches)==1:
        return matches[0]
    candidates={name}
    if group=='reel-core':
        candidates.add(name.removeprefix('reel-skills-'))
    by_dir=[p for p in files if Path(p).name=='SKILL.md' and Path(p).parent.name in candidates]
    return by_dir[0] if len(by_dir)==1 else None


def inspect_row(row, folder, files, refs):
    name,group,kind,profile=row
    path=select_path(name,group,files,folder,refs)
    result=dict(id=name,tipo=kind,grupo=group,perfil=profile,manifesto=path,
                evidencia='PENDENTE',arte='PENDENTE' if kind=='estilo' else None,
                execucao=False,publicar=False)
    if name=='effects':
        result['restricao']='PolyForm Noncommercial 1.0.0'
    if not path:
        return result
    raw=(folder/path).read_bytes()
    if not raw.strip():
        return result
    result.update(evidencia='MANIFESTO',sha256=hashlib.sha256(raw).hexdigest())
    if name.startswith('reel-skills-') and kind=='estilo':
        base=path.rsplit('/',1)[0]
        pack=base+'/pack.json'
        if pack not in files or base+'/story.js' not in files:
            raise ValueError('Pack sem metadados ou exemplo')
        data=json.loads((folder/pack).read_text(encoding='utf8'))
        if (data['family'],data['id'])!=(group,name.removeprefix('reel-skills-')):
            raise ValueError('ID/família divergentes')
        result.update(evidencia='PACK',exemplo_blob=files[base+'/story.js'],
                      recurso=data.get('motion'),evitar=data.get('avoid'))
    return result


def index(report):
    if report.get('schema')!=1 or report.get('publicar') is not False:
        raise ValueError('Relatório incompatível')
    rows=report['itens']
    ids=[r['id'] for r in rows]
    expected={r[0] for r in manager['inventory']()}
    if len(ids)!=len(expected) or set(ids)!=expected:
        raise ValueError('ID omitido ou repetido')
    lines=['id\tfonte\tcommit\tmanifesto\tsha256\texemplo_git']
    sources=fontes()
    for row in sorted(rows,key=lambda item:item['id']):
        group=row['fonte']
        base=sources[group]
        if any(report['fontes'][group][k]!=base[k] for k in ('repo','commit')):
            raise ValueError('Commit diferente do registro')
        path=row['manifesto']
        if not path or '..' in path or not re.fullmatch(r'[a-zA-Z0-9._/-]*SKILL[.]md',path):
            raise ValueError('Manifesto ausente ou inválido')
        if not re.fullmatch('[a-f0-9]{64}',row['sha256']):
            raise ValueError('Hash inválido')
        example=row.get('exemplo_blob','')
        if group=='reel' and row['tipo']=='estilo' and not re.fullmatch('[a-f0-9]{40}',example):
            raise ValueError('Exemplo sem referência')
        lines.append('\t'.join([row['id'],group,base['commit'],path,row['sha256'],example or '-']))
    return '\n'.join(lines)+'\n'


def main(dest):
    groups=fontes()
    rows=manager['inventory']()
    refs=manager['source_catalog']()
    by_group=collections.defaultdict(list)
    for row in rows:
        by_group['reel' if row[0].startswith('reel-skills-') else row[1]].append(row)
    if len(rows)!=115 or len(set(r[0] for r in rows))!=115:
        raise ValueError('Inventário divergente')
    report={'schema':1,'fontes':{},'itens':[],'publicar':False}
    for key,batch in sorted(by_group.items()):
        source=groups[key]
        report['fontes'][key]={k:source[k] for k in ('repo','commit')}
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            try:
                files=snapshot(source['repo'],source['commit'],folder)
            except (ValueError,subprocess.SubprocessError,OSError) as err:
                print(key,'falha de leitura',type(err).__name__)
                files={}
            for row in batch:
                try:
                    record=inspect_row(row,folder,files,refs)
                except (KeyError,ValueError,OSError) as err:
                    print(row[0],str(err)[:90])
                    record=inspect_row(row,folder,{},refs)
                record['fonte']=key
                report['itens'].append(record)
    counts=collections.Counter(r['evidencia'] for r in report['itens'])
    report['contagem']=dict(counts)
    print(dict(counts))
    dest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    return int(counts['PENDENTE']>0)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('saida',type=Path)
    parser.add_argument('--indexar',type=Path,help='Gera índice local a partir de um relatório do Actions')
    args=parser.parse_args()
    if args.indexar:
        txt=index(json.loads(args.indexar.read_text(encoding='utf8')))
        args.saida.write_text(txt,encoding='utf8')
    else:
        raise SystemExit(main(args.saida))
