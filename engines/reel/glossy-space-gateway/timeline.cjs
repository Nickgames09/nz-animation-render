const N=540,FPS=60,FOV=36;
const clamp=x=>Math.max(0,Math.min(1,x)),rnd=x=>Math.round(x*1e8)/1e8,vec=a=>a.map(rnd);
function state(key,t){
 if(!['deriva-paralela','deriva-obliqua'].includes(key))throw Error('Closed optical profile');
 const q=clamp(t/9),a=t*2*Math.PI/9,variant=key==='deriva-obliqua',center=vec([.12*Math.sin(a),2.45+.13*Math.sin(a+.3),0]);
 const beads=[
  {id:0,r:.85,c:center,material:'pearl'},
  {id:1,r:.54,c:vec([(variant?2.15:-2.15)*(1-2*q),2.02+.2*Math.sin(a+.6),2.95+.08*Math.cos(a)]),material:'cyan'},
  {id:2,r:.65,c:vec([(variant?-1.95:1.95)*(1-2*q),2.88+.17*Math.cos(a+.5),-2.75+.08*Math.sin(a)]),material:'violet'}
 ];
 return {beads,ring:{c:center,r:1.43,tube:.115,rot:vec([.92+.2*Math.sin(a),.32+.24*Math.cos(a),.24*t])},camera:vec([-.25+.5*q,2.45+.08*Math.cos(a),20-.18*q]),target:[0,2.45,0],fov:FOV};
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
