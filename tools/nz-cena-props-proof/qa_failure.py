"""Report the original gate without changing it."""
import re,math
FIELDS=('freeze_start','freeze_duration','freeze_end','black_start','black_end','black_duration')
def events(log):
 result={k:[] for k in FIELDS};lines=[]
 for line in log.splitlines():
  if not any(k+':' in line for k in FIELDS):continue
  lines.append(line[:1000])
  for key in FIELDS:
   for m in re.finditer(re.escape(key)+r':\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?)',line):
    x=float(m.group(1))
    if math.isfinite(x):result[key].append(x)
 # EXACT original gate; even unparsable start markers block.
 result.update(blocked='freeze_start:' in log or 'black_start:' in log,lines=lines,publicacao=False,arte='PENDENTE')
 return result
