// MIT original Dan Koe native branching Canvas2D algorithm, technical calibration only.
// Seeded recursive grow and parent-tip per-time draw retained; bounded depth/scale/timing/color.
export const FPS=60,N=330,DURATION=5.5,X0=540,Y0=1510,DEPTH=5;
const SPEC={seed:1151,depth:DEPTH,light:true},TAU=Math.PI*2;
const BG='#e9e7e0',FG='#17272d',DOT='#17272d';
const need=(x,m)=>{if(!x)throw Error(m)};
export function compile(q){need(q&&Object.keys(q).sort().join(',')==='duration,fps,profile'&&q.profile==='branch-contact-v1'&&q.fps===FPS&&q.duration===DURATION,'closed profile');return Object.freeze({...q})}
let seed = SPEC.seed;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out3 = x => 1 - Math.pow(1 - clamp(x), 3);
const inOut = x => .5 - .5 * Math.cos(Math.PI * clamp(x));
// Exact native recursive binary tree, with neutral physical dimensions/timing.
const T0 = -.15, STEP = .95, GROW = 1.64;
const segs = [];
(function grow(x, y, ang, len, d, parent) {
  const s = { x, y, ang, len, d, parent, kids: [] };
  segs.push(s);
  if (d >= DEPTH - 1) return;
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  for (const side of [-1, 1]) {
    const a = ang + side * (.27 + rnd() * .17) + (rnd() - .5) * .1;
    grow(ex, ey, a, len * (.72 + rnd() * .06), d + 1, s);
  }
})(X0, Y0, -Math.PI / 2, 340, 0, null);
const ids=new Map(segs.map((s,i)=>[s,i]));
export const topology=Object.freeze(segs.map(s=>Object.freeze({id:ids.get(s),parent:s.parent?ids.get(s.parent):null,depth:s.d,len:s.len,angle:s.ang})));
function draw(t,ctx){
  // Original native moveTo/lineTo/arc path and out3 extension; depth-delayed flex is
  // coherent real geometry not pixel noise. Fixed root and exact parent endpoints.
  ctx?.setTransform(1, 0, 0, 1, 0, 0);
  if(ctx){ctx.fillStyle=BG;ctx.fillRect(0,0,1080,1920);}
  const pos = new Map();
  if(ctx){ctx.strokeStyle=FG;ctx.lineCap='round';}
  const tips=[],rows=[];
  for (const s of segs) {
    const k = out3((t - (T0 + s.d * STEP)) / GROW);
    if (k <= 0) continue;
    const base = s.parent ? pos.get(s.parent) : [s.x, s.y, s.ang];
    const sway = .075*Math.sin((t-s.d*.082)*3.4)+.036*Math.sin((t-s.d*.129)*2.1);
    const a = s.ang + sway * s.d * .35;
    const ex = base[0] + Math.cos(a) * s.len * k, ey = base[1] + Math.sin(a) * s.len * k;
    pos.set(s, [ex, ey]);
    const w=Math.max(5.0,22-s.d*3.0);
    if(ctx){ctx.lineWidth=w;ctx.globalAlpha=1;ctx.beginPath();ctx.moveTo(base[0],base[1]);ctx.lineTo(ex,ey);ctx.stroke();}
    rows.push({id:ids.get(s),parent:s.parent?ids.get(s.parent):null,depth:s.d,k,a,w,base:[base[0],base[1]],tip:[ex,ey],len:s.len*k});
    if (k < 1 || s.d === DEPTH - 1) tips.push([ex, ey, s.d, k]);
  }
  if(ctx){ctx.globalAlpha=1;ctx.fillStyle=DOT;}
  for (const [x,y,d,k] of tips) {
    const r=Math.max(3.5,16*Math.pow(.74,d));
    if(ctx){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
  }
  // Root remains physically fixed and visible, not an independent animated decoration.
  if(ctx){ctx.beginPath();ctx.arc(X0,Y0,13,0,TAU);ctx.fill();}
  return {rows,tips:tips.map(([x,y,d,k])=>({x,y,d,k,r:Math.max(3.5,16*Math.pow(.74,d))})),root:[X0,Y0]};
}
export function state(q,f,ctx=null){need(q.profile==='branch-contact-v1'&&Number.isInteger(f)&&f>=0&&f<N,'native frame');return draw(f/FPS,ctx)}
export function check(q){
 const rows=[];let minMargin=Infinity,maxGap=0,maxLengthError=0,maxTipStep=0,minMoving=Infinity,minVisible=Infinity,totalContacts=0,crossings=0,old=null;
 for(let i=0;i<2*N-1;i++){
  const st=draw(i/(2*FPS),null),m=new Map(st.rows.map(x=>[x.id,x]));let moved=0;
  for(const b of st.rows){
   const p=b.parent===null?st.root:m.get(b.parent).tip;maxGap=Math.max(maxGap,Math.hypot(b.base[0]-p[0],b.base[1]-p[1]));
   maxLengthError=Math.max(maxLengthError,Math.abs(Math.hypot(b.tip[0]-b.base[0],b.tip[1]-b.base[1])-b.len));
   minMargin=Math.min(minMargin,...[b.base,b.tip].flatMap(([x,y])=>[x,1080-x,y,1920-y]));
   if(b.parent!==null&&i%2===0)totalContacts++;
   if(old?.has(b.id)){const v=old.get(b.id),d=Math.hypot(v.tip[0]-b.tip[0],v.tip[1]-b.tip[1]);moved=Math.max(moved,d);maxTipStep=Math.max(maxTipStep,d);need(b.k+1e-10>=v.k,'branch growth never reverses')}
  }
  const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let j=0;j<st.rows.length;j++)for(let k=j+1;k<st.rows.length;k++){
   const a=st.rows[j],b=st.rows[k];if(a.parent===b.id||b.parent===a.id||a.parent===b.parent)continue;
   if(orient(a.base,a.tip,b.base)*orient(a.base,a.tip,b.tip)<-1e-8&&orient(b.base,b.tip,a.base)*orient(b.base,b.tip,a.tip)<-1e-8)crossings++;
  }
  if(i>0)minMoving=Math.min(minMoving,moved);
  minVisible=Math.min(minVisible,st.rows.length);
  if(i%2===0)rows.push(JSON.stringify(st));old=m;
 }
 for(let f=N-1;f>=0;f--)need(JSON.stringify(state(q,f))===rows[f],'reverse native state');
 const r={frames:N,unique:new Set(rows).size,reverse:N,halfFrames:2*N-1,branches:topology.length,finalBranches:state(q,N-1).rows.length,minVisible,minMargin,maxGap,maxLengthError,maxTipStep,minMoving,totalContacts,crossings};
 need(r.unique===N&&r.branches===31&&r.finalBranches===31&&r.crossings===0&&r.minMargin>30&&r.maxGap<1e-9&&r.maxLengthError<1e-9&&r.maxTipStep<12&&r.minMoving>.07,'meaningful connected branch growth');return r;
}
