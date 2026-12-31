(function(g){
  const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},grow=(t,a,b)=>smooth((t-a)/(b-a));
  const FPS=60,DURATION=9,FRAME_COUNT=540;
  const busAt=t=>-4.42+5.70*grow(t,4.35,7.63);
  const truckAt=t=>3.03-7.23*grow(t,-.35,3.6);
  function stateAt(t){t=clamp(t/DURATION)*DURATION;return {t,truck:truckAt(t),path:grow(t,.22,1.62),lawn:grow(t,.95,2.13),fountain:grow(t,2.2,3.45),trees:grow(t,2.65,4.55),benches:grow(t,3.2,4.15),bus:busAt(t),walk:grow(t,7.4,8.98),ripple:t*1.2};}
  const api={FPS,DURATION,FRAME_COUNT,stateAt,grow};
  if(typeof module!=='undefined')module.exports=api;else g.NZISO=api;
})(globalThis);
