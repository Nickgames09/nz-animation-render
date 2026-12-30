"""Compara roteiro, ações e bloqueio de cena sem executar o motor ou usar serviços."""
import argparse
from difflib import SequenceMatcher
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2]


def chave(txt):
    if not isinstance(txt,str) or not txt.strip():
        raise ValueError('Texto/ação ausente')
    txt = unicodedata.normalize('NFKD',txt.casefold()).encode('ascii','ignore').decode()
    value = ' '.join(re.findall('[a-z0-9]+',txt))
    if not value:
        raise ValueError('Chave vazia')
    return value


def atuacao(ator):
    # Ignorar elenco, escala, figurino, direção do olhar, espelhamento, cor e objeto.
    seq = [chave(ator['pose'])]
    for event in ator.get('atuacao',[]):
        _,kind,val,*_ = event
        if kind in ('pose','postura'):
            seq.append(chave(val))
        elif kind in ('andar','correr'):
            seq.append('passo')
        elif kind=='virar':
            seq.append('virada')
    if 'reduzir' in ator:
        seq.append('escala')
    return '/'.join(seq)


def assinatura(plano):
    shots=plano['planos']
    if not isinstance(shots,list) or not 1 <= len(shots) <= 360:
        raise ValueError('Lista de planos vazia ou longa demais')
    poses=[]
    for p in shots:
        elenco=sorted(atuacao(a) for a in p.get('atores',[]))
        if elenco:
            poses.append('+'.join(elenco))
    return dict(tema=chave(plano['tema']),acoes=[chave(p['acao']) for p in shots],
                texto=' '.join(chave(p['texto']) for p in shots),poses=poses,
                cortes=[(p['camera']['plano'],p['camera']['move']) for p in shots])


def sequencia(nova, base):
    # LCS: inserir um corte, renomear planos ou mudar sua duração não reinicia a medição.
    if not nova or not base:
        return 0.0
    row=[0]*(len(base)+1)
    for a in nova:
        prev=row
        row=[0]
        for j,b in enumerate(base):
            row.append(1+prev[j] if a==b else max(prev[j+1],row[-1]))
    return row[-1]/min(len(nova),len(base))


def comparar(plano,referencias):
    cur=assinatura(plano)
    alerts=[]
    if not referencias:
        raise ValueError('Sem referências para comparação')
    for old in referencias:
        ref=assinatura(old) if 'planos' in old else dict(
            tema=chave(old['tema']),acoes=[chave(a) for a in old['acoes']],
            texto='',poses=[],cortes=[])
        if not ref['acoes']:
            raise ValueError('Referência sem acontecimentos')
        events=sequencia(cur['acoes'],ref['acoes'])
        poses=sequencia(cur['poses'],ref['poses'])
        cuts=sequencia(cur['cortes'],ref['cortes'])
        wording=SequenceMatcher(None,cur['texto'].split(),ref['texto'].split(),autojunk=False).ratio()
        reasons=[]
        if cur['tema']==ref['tema']:
            reasons.append('tema')
        if events>=.72:
            reasons.append('ordem dos acontecimentos')
        if wording>=.76:
            reasons.append('falas ou legendas')
        if min(len(cur['poses']),len(ref['poses']))>=3 and poses>=.8:
            reasons.append('coreografia')
        if cuts>=.85 and poses>=.6:
            reasons.append('cortes com atuação semelhante')
        if reasons:
            alerts.append(dict(base=old['tema'],motivos=reasons,acoes=round(events,2),
                               gestos=round(poses,2),cortes=round(cuts,2),falas=round(wording,2)))
    return dict(estado='REVISAR' if alerts else 'SEM_COINCIDENCIA_DETECTADA',
                comparados=len(referencias),alertas=alerts,publicar=False,
                limite='Não detecta toda paráfrase, plágio visual ou equivalência de enredo. Revisão humana obrigatória.')


def ler(path):
    return json.loads(Path(path).read_text(encoding='utf8'))


def bases():
    return ler(ROOT/'docs/NZ-REFERENCIAS.json')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plano',type=Path)
    parser.add_argument('anteriores',type=Path,nargs='*')
    args=parser.parse_args()
    result=comparar(ler(args.plano),bases()+[ler(p) for p in args.anteriores])
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return int(bool(result['alertas']))*2


if __name__=='__main__':
    raise SystemExit(main())
