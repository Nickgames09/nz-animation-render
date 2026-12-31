// Reconstructed from previous candidate shown in the conversation; unexecuted recovery copy.
const NH=NZHorizon;
const expectedCuts=cutTimes(SPEC.worlds,SPEC.lastCut*30/FPS).map(s=>({name:s.name,at:s.at*FPS/30}));
if(JSON.stringify(expectedCuts)!==JSON.stringify(NH.SHOTS)||FPS!==SPEC.fps)throw Error('native authored cut conversion mismatch');
const originalStationDraw=TRAVELLERS.station.draw;
TRAVELLERS.station.draw=function(g,t,x){g.save();g.scale(SPEC.orbit.nativeScale,SPEC.orbit.nativeScale);originalStationDraw(g,t,x);g.restore();};
function renderAt(t){
 const s=NH.stateAt(t);shoot({world:s.world,t:s.local,x:s.x,frame:s.frame,lift:s.lift});title(SPEC.title,s.title);
 const curve=[horizonY(0),horizonY(540),horizonY(1080)],camera=[HZ.cx,HZ.apex,HZ.R],station=s.station;
 if(station){const up=s.lift+TRAVELLERS.station.lift(s.local),tilt=horizonTilt(s.x),center=[s.x+Math.sin(tilt)*up,horizonY(s.x)-Math.cos(tilt)*up];if(center.some((v,i)=>Math.abs(v-station.center[i])>1e-7))throw Error('draw state and orbit plan diverged');}
 return {...s,f:s.frame,curve,camera};
}
window.seek=renderAt;window.addEventListener('hf-seek',(e)=>renderAt(e.detail.time));renderAt(window.__hfThreeTime||0);
