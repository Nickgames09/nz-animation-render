// Neutral calibration geometry. No narrative, assets or text art.
const CFG=/* CONFIG */;
const duration=9,fps=60;
// Actual geometry grid (1e-9 px) removes last-ULP transcendental differences
// across JS runtimes before drawing or measurement; QA remains byte-exact.
const pixel = value => Number(value.toFixed(9));
function at(raw){
 const t=Math.max(0,Math.min(8.99999,raw)),progress=t/9,x=CFG.x0+CFG.dx*progress,y=pixel(CFG.y0+CFG.amp*Math.sin(t*CFG.freq)),r=pixel(CFG.r+4*Math.sin(t*.61)),phase=t*CFG.rate;
 return {t,progress,x,y,r,phase,mode:CFG.mode};
}
module.exports={duration,fps,at};
