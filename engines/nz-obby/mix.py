import numpy as np, wave
def wav(k):
 with wave.open(k+'.wav','rb') as w:
  assert w.getframerate()==48000 and w.getnchannels()==2 and w.getsampwidth()==2
  return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768.
hz=48000
bed=wav('bed')
fx=wav('cues')
effects=np.zeros_like(bed)
duck=np.ones(len(bed))
def hit(at,begin,end,db,rate=1,pan=0,pump=0,fade=.012):
 a=fx[round(hz*begin):round(hz*end)]
 q=np.arange(0,len(a),rate)
 clip=np.array([np.interp(q,np.arange(len(a)),z) for z in a.T]).T
 tt=np.arange(len(clip))/hz
 env=np.clip(np.minimum(tt/.003,(tt[-1]-tt)/fade),0,1)
 clip*=10**(db/20)*env[:,None]*np.array([1-min(1,max(0,pan)),1-min(1,max(0,-pan))])
 start=round(hz*at)
 effects[start:start+len(clip)]+=clip
 if pump:
  v=1-pump*np.minimum(np.clip((tt+.008)/.027,0,1),np.clip((tt[-1]-tt)/.19,0,1))
  duck[start:start+len(clip)]=np.minimum(duck[start:start+len(clip)],v)
def step(at,r=1,db=-1,pan=0):
 hit(at,1.769,1.99,db,r,pan,fade=.05)
for i,x in enumerate([.095,.435,.768,1.1,1.43,1.765,2.06,3.43,3.76,4.07,5.8,6.088,7.75,8.10,8.44,8.8,9.14,9.42]):
 step(x,.93+.14*(i%2),-3.6,(-1)**i*.14)
for i,x in enumerate([2.078,4.309,6.167]):
 hit(x,6.87,7.29,3.6,[1.09,.9,1.24][i],-.16,.26)
for x in [3.29,5.64,7.45]:
 step(x,.74,1.4)
 hit(x,11.26,11.99,1.5,1.28,.05,.23)
hit(2.27,2.12,3.34,0,.84,.2,.31)
hit(4.52,4.08,4.65,3.55,.94,-.24,.45)
hit(5.04,4.95,5.57,2.3,1.04,.25,.45)
hit(7.046,7.99,8.79,1.4,.997,.03,.45)
hit(9.09,6.87,7.29,.8,.73)
hit(9.94,10.34,11.27,5,1.16,0,.35,.121)
step(10.42,1.28,1.4,-.1)
hit(10.76,6.89,7.26,2,1.24)
for i in range(7):
 step(11.38+.197*i,1.44+.25*(i%2),.4,.24-i*.054)
hit(12.705,4.073,4.595,1.8,.74,-.1,.35)
hit(13.89,10.34,12.99,6.0,1.13,-.23,.3)
hit(14.08,7.995,8.53,-4.2,1.34,-.25)
hit(14.29,7.995,8.53,-4.3,1.59,.23)
hit(16.37,7.995,8.675,-4,1.12,0,.24)
mix=(bed*duck[:,None]+effects)*1.29
mix[-7400:]*=np.linspace(1,0,7400)[:,None]**.75
mix=.81*np.tanh(mix/.81)
with wave.open('mix.wav','wb') as out:
 out.setparams((2,2,hz,0,"NONE","not compressed"))
 out.writeframes(np.rint(mix*32767).astype('<i2').tobytes())
print(len(mix)/hz,np.abs(mix).max())
