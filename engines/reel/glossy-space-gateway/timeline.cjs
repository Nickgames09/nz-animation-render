const N=540,FPS=60,FOV=36;
const clamp=x=>Math.max(0,Math.min(1,x)),rnd=x=>Math.round(x*1e8)/1e8,vec=a=>a.map(rnd);
function state(key,t){
 if(!['deriva-paralela','deriva-obliqua'].includes(key))throw Error('Closed optical profile');
 const q=clamp(t/9),a=t*2*Math.PI/6,b=t*2*Math.PI/4.5-Math.PI/2,variant=key==='deriva-obliqua',sign=variant?-1:1,center=vec([.20*Math.sin(a),2.45+.34*Math.cos(a+.25),0]);
 const beads=[
  {id:0,r:.85,c:center,material:'pearl'},
  {id:1,r:.54,c:vec([sign*1.50*Math.sin(b),2.14+.69*Math.cos(b),2.95+.12*Math.sin(b+.4)]),material:'cyan'},
  {id:2,r:.65,c:vec([-sign*1.40*Math.sin(b+.52),2.83+.56*Math.cos(b+.65),-2.75+.12*Math.sin(b)]),material:'violet'}
 ];
 return {beads,ring:{c:center,r:1.43,tube:.115,rot:vec([.92+.34*Math.sin(a),.32+.31*Math.cos(a),.55*t])},camera:vec([-.14+.28*q,2.45+.12*Math.cos(a),16.2-.25*q]),target:[0,2.45,0],fov:FOV};
}
function clearance(q){
 const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));let v=[];
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)v.push(d(q.beads[i].c,q.beads[j].c)-q.beads[i].r-q.beads[j].r);
 // Exact central inside-hole clearance; conservative sphere-to-outer torus envelope for other spheres.
 v.push(q.ring.r-q.ring.tube-q.beads[0].r);
 for(const p of q.beads.slice(1))v.push(d(p.c,q.ring.c)-q.ring.r-q.ring.tube-p.r);
 return v;
}
module.exports={state,clearance,N,FPS,FOV};
