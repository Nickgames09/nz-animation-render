"""New strict decoded detector/rolling region; native pixel gate required first."""
def collage_roi(raw,frames):
 if type(frames)is not int or frames!=576 or len(raw)!=576*180*320:raise ValueError('invalid decoded cadence')
 n=180*320;roi=[b''.join(raw[i*n+y*180+8:i*n+y*180+172] for y in range(58,240)) for i in range(frames)]
 changed=sum(a!=b for a,b in zip(roi,roi[1:]))
 lag=[sum(abs(a-b) for a,b in zip(x,y))/len(x) for x,y in zip(roi,roi[30:])]
 if changed<550 or len(lag)!=546 or min(lag)<=.05:raise ValueError('decoded detector motion insufficient')
 return {'moving_pairs':changed,'pairs':575,'lag_samples':546,'lag_min':min(lag)}
