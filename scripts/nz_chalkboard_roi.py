"""New additional decoded ink ROI gate: not part of historical Chalkboard."""
def chalkboard_roi(raw,frames):
 if type(frames)is not int or frames!=540 or len(raw)!=540*180*320:raise ValueError('invalid decoded cadence')
 n=180*320;roi=[b''.join(raw[i*n+y*180+15:i*n+y*180+165] for y in range(49,286)) for i in range(frames)]
 changed=sum(a!=b for a,b in zip(roi,roi[1:]))
 lag=[sum(abs(a-b) for a,b in zip(x,y))/len(x) for x,y in zip(roi,roi[30:])]
 if changed<450 or len(lag)!=510 or min(lag)<=.05:raise ValueError('decoded ink motion insufficient')
 return {'moving_pairs':changed,'pairs':539,'lag_samples':510,'lag_min':min(lag)}

