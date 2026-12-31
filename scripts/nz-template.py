#!/usr/bin/env python3
"""Resolve existing native NZ template sources; verify pinned code when explicitly staged.
Never executes, installs, downloads media or renders. Edited stories must be NZ-original.
"""
import argparse, csv, hashlib, json, re
from collections import Counter
from pathlib import Path, PurePosixPath
from urllib.parse import quote
from urllib.request import urlopen
ROOT=Path(__file__).resolve().parent.parent
ALLOWED={
 'artemnovitckii/claude-animation-skills':'e225238a715e5533c0c8f1579eb159a2b849760a',
 'satyaxbt/reel-skills':'abb8f8b0849714fe220bf7a8c49b4e00b6e96079',
 'mromidev/claude-animated-shorts':'e3b817b6afc6cd413466d43f11ba31209e034bbf'}
CODE={'.md','.js','.ts','.tsx','.py','.html','.json'}
def blob(b):
    return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\x00'+b).hexdigest()
def check_file(f):
    p=PurePosixPath(f['path'])
    if p.is_absolute() or '..' in p.parts or not (p.suffix in CODE or p.name=='LICENSE'):
        raise ValueError('not a pinned code/document path: '+f['path'])
    if not re.fullmatch(r'[0-9a-f]{40}',f['git_blob']): raise ValueError('invalid git hash')
    if f['bytes'] is not None and not 0 <= f['bytes'] <= 2*1024*1024:raise ValueError('file too large')
    return p
def registry():
    d=json.loads((ROOT/'docs/NZ-STYLE-TEMPLATES.json').read_text());rows=d['estilos']
    with (ROOT/"docs/NZ-STYLE-VALIDACAO.tsv").open(encoding="utf-8",newline="") as f: expected={x["id"] for x in csv.DictReader(f,delimiter="\t")}
    if len(rows)!=83 or len({x["id"] for x in rows})!=83 or {x["id"] for x in rows}!=expected:raise ValueError("registry must map exact 83 ledger IDs")
    for r in rows:
        if ALLOWED.get(r['repo'])!=r['commit'] or r['executar_auto'] or r['publicacao']:raise ValueError('unapproved source/auto action')
        for f in r['arquivos']+r['runtime_referencia']:check_file(f)
        if not any(f['path']=='LICENSE' for f in r['arquivos']):raise ValueError('missing source license')
    return rows
def stage(r,dest,include_runtime=False):
    files=r['arquivos']+(r['runtime_referencia'] if include_runtime else [])
    total=0
    dest=dest.resolve();dest.mkdir(parents=True,exist_ok=True)
    for f in files:
        p=check_file(f);target=(dest/str(p)).resolve()
        if not target.is_relative_to(dest):raise ValueError('unsafe target')
        if target.exists():
            old=target.read_bytes()
            if blob(old)!=f['git_blob']:raise FileExistsError(str(target))
            total+=len(old);continue
        url='https://raw.githubusercontent.com/'+r['repo']+'/'+r['commit']+'/'+quote(str(p),safe='/')
        with urlopen(url,timeout=25) as h:b=h.read(2*1024*1024+1)
        if len(b)>2*1024*1024 or blob(b)!=f['git_blob'] or (f['bytes'] is not None and len(b)!=f['bytes']):raise ValueError('source mismatch '+str(p))
        total+=len(b)
        if total>5*1024*1024:raise ValueError('code staging exceeded budget')
        target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b)
    print(f'{len(files)} pinned files verified, {total} bytes; nothing executed')
def main():
    p=argparse.ArgumentParser();p.add_argument('--id');p.add_argument('--stage',type=Path);p.add_argument('--runtime',action='store_true');a=p.parse_args();rows=registry()
    if not a.id:
        if a.stage or a.runtime:p.error('select --id for staging')
        print(dict(Counter(r['tipo'] for r in rows)));return
    r=next((x for x in rows if x['id']==a.id),None)
    if r is None:p.error('unknown style')
    if a.stage:stage(r,a.stage,a.runtime)
    else:print(json.dumps(r,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
