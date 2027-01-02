"""Verifica geometria no código fixado, sem baixar outra edição do motor."""
import re,runpy,sys
from pathlib import Path
from subprocess import check_output
here=Path(__file__).resolve().parent
src=check_output(['git','-C',sys.argv[1],'show','HEAD:engine/kit/char.js'],text=True)
patched=runpy.run_path(str(here/'figurino.py'))['vestir'](src)
a,b=(float(re.search(fr'{part}: ([\d.]+) \* hs',patched)[1]) for part in ('ua','fa'))
assert 35<=a+b<=42, f'braços fora da proporção chibi: {a+b}'
assert 1.05<=a/b<=1.25, 'segmentos incompatíveis'
assert 'const { E, W } = ik(S0, T, a, b, s,' in patched, 'preservar IK e ancoragem'
print('proporções e IK: OK')
