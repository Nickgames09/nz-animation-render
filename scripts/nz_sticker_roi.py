"""Sticker prop ROI decoded movement gate, to call after common native and cadence gate."""
def sticker_roi(raw,frames):
 if type(raw)is not bytes or type(frames)is not int or frames!=576 or len(raw)!=576*180*320:raise ValueError('Sticker decoded input mismatch')
 n=180*320
 ids=[y*180+x for y in range(94,264) for x in range(20,170)]
 changed=sum(any(raw[(i-1)*n+j]!=raw[i*n+j] for j in ids) for i in range(1,frames))
 if changed<300:raise ValueError('Sticker prop ROI motion insufficient')
 return {'roi180':[20,94,170,264],'moving_pairs':changed,'pairs':575}
