"""Closed decoded probability board ROI gate; receives existing runner's decoded grey bytes."""
def board_roi(raw,frames=570):
 if type(frames)is not int or frames!=570 or len(raw)!=570*180*320:raise ValueError('Invalid native grid')
 n=180*320
 # Exclude caption, count ribbon and stationery border.
 cropped=[b''.join(raw[i*n+y*180+18:i*n+y*180+162] for y in range(44,229)) for i in range(frames)]
 changed=0;streak=0;maximum=0
 for a,b in zip(cropped,cropped[1:]):
  if a!=b:changed+=1;streak=0
  else:streak+=1;maximum=max(maximum,streak)
 ratios=[]
 for i in range(0,frames-39,24):
  a,b=cropped[i],cropped[i+39];ratios.append(sum(abs(x-y)>12 for x,y in zip(a,b))/len(a))
 if changed<500 or maximum>=39 or min(ratios)<=.002:raise ValueError('Physical board ROI cadence blocked')
 return {'roi':[18,44,144,185],'pairs':569,'moving_pairs':changed,'max_static_frames':maximum,'lag_39_min_ratio':min(ratios),'lag_windows':len(ratios)}
