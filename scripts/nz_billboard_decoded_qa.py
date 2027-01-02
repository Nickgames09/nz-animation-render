"""Independent decoded color-class gate for native layered aperture/occlusion probes."""
PALETTE=((242,104,74),(31,138,134),(247,183,51),(122,92,255))
def require(ok):
 if not ok:raise ValueError('Decoded Billboard probe rejected')
def verify_decoded_probes(raw,evidence,frames=540):
 require(type(raw) is bytes and type(evidence) is list and type(frames) is int and frames>0 and len(evidence)==frames and len(raw)==frames*180*320*3)
 errors=[];apertures=occlusions=0
 for i,row in enumerate(evidence):
  require(type(row) is dict and type(row.get('i')) is int and row['i']==i and type(row.get('colors')) is list and len(row['colors'])==6)
  samples=row['colors'];require([p['kind'] for p in samples].count('layer')==4 and {p['front'] for p in samples if p['kind']=='layer'}==set(range(4)))
  require([p['kind'] for p in samples].count('occlusion')==1 and [p['kind'] for p in samples].count('aperture')==1)
  for p in samples:
   x,y,l=p['px'],p['py'],p['front'];require(type(x) is int and type(y) is int and type(l) is int and 0<=x<720 and 0<=y<1280 and 0<=l<4)
   expected=PALETTE[l];require(p['expected']==list(expected) and type(p['rgba']) is list and len(p['rgba'])==4 and p['rgba'][3]==255 and all(type(a) is int and 0<=a<=255 for a in p['rgba']))
   e0=max(abs(a-b) for a,b in zip(expected,p['rgba'][:3]));require(type(p['error']) is int and p['error']==e0 and e0<=6)
   if p['kind']=='occlusion':
    require(type(p['hits']) is list and len(p['hits'])>1 and p['hits'][0]==l and all(type(q) is int and l<q<4 for q in p['hits'][1:]));occlusions+=1
   if p['kind']=='aperture':
    require(type(p['holes']) is list and p['holes'] and all(type(q) is int and 0<=q<l for q in p['holes']));apertures+=1
   at=((i*320+y//4)*180+x//4)*3;rgb=raw[at:at+3]
   distances=[sum((a-b)**2 for a,b in zip(rgb,c)) for c in PALETTE]
   error=max(abs(a-b) for a,b in zip(expected,rgb));require(error<=50 and all(distances[l]<d for j,d in enumerate(distances) if j!=l));errors.append(error)
 require(len(errors)==6*frames and apertures==occlusions==frames)
 return {'decoded_color_checks':len(errors),'decoded_aperture_checks':apertures,'decoded_occlusion_checks':occlusions,'max_rgb_error':max(errors)}
