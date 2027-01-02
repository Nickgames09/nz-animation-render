"""Strict native JPEG source evidence; no FFmpeg."""
import hashlib,json,struct,sys
from pathlib import Path
ICC='12afb4d9953adee0607d347daee5b78b18d6b3cab2d572b88970703f5edb37bc'
def sha(b):return hashlib.sha256(b).hexdigest()
def check_jpeg(b,icc=ICC):
 if b[:2]!=b'\xff\xd8' or b[-2:]!=b'\xff\xd9':raise ValueError('not complete JPEG')
 i=2;parts={};total=None;dims=None;scan=False
 while i<len(b):
  if b[i]!=255:raise ValueError('bad JPEG marker')
  while i<len(b) and b[i]==255:i+=1
  if i>=len(b):raise ValueError('truncated JPEG')
  tag=b[i];i+=1
  if tag==0xda:scan=True;break
  if tag in (0xd9,0xd8) or i+2>len(b):raise ValueError('invalid JPEG before scan')
  n=int.from_bytes(b[i:i+2],'big')
  if n<2 or i+n>len(b):raise ValueError('invalid segment length')
  p=b[i+2:i+n];i+=n
  if tag==0xe2 and p.startswith(b'ICC_PROFILE\0'):
   if len(p)<14:raise ValueError('invalid ICC segment')
   seq,count=p[12],p[13]
   if not 1<=seq<=count or seq in parts or total not in (None,count):raise ValueError('invalid ICC order')
   total=count;parts[seq]=p[14:]
  if tag in (0xc0,0xc1,0xc2):
   if len(p)<6 or dims is not None:raise ValueError('invalid SOF')
   dims=(int.from_bytes(p[3:5],'big'),int.from_bytes(p[1:3],'big'))
 if not scan or dims!=(720,1280) or not total or sorted(parts)!=list(range(1,total+1)):raise ValueError('source dimension/scan/ICC incomplete')
 if sha(b''.join(parts[k] for k in sorted(parts)))!=icc:raise ValueError('source ICC differs from pin')
def run(folder):
 folder=Path(folder);manifest=json.loads((folder/'source-frames.json').read_text())
 if manifest.get('frames')!=240 or manifest.get('fps')!=60 or manifest.get('unique')!=240 or manifest.get('three_revision')!='169' or manifest.get('publication') is not False:raise ValueError('source manifest invalid')
 frames=sorted((folder/'frames').glob('*.jpg'));expected=[f'f{i:04d}.jpg' for i in range(240)]
 if [x.name for x in frames]!=expected:raise ValueError('missing/extra source JPEG')
 hashes=[]
 for f in frames:
  b=f.read_bytes();check_jpeg(b);hashes.append(sha(b))
 if len(set(hashes))!=240 or hashes!=manifest.get('frame_sha256'):raise ValueError('native JPEG duplicate/hash changed')
 proof={'source_frames':240,'source_unique':240,'fps':60,'resolution':[720,1280],'icc_sha256':ICC,'frame_hashes_sha256':sha(('\n'.join(hashes)+'\n').encode()),'publication':False}
 (folder/'source-qa.json').write_text(json.dumps(proof,indent=2)+'\n')
if __name__=='__main__':run(sys.argv[1])
