// Renderer-agnostic normalized bounding-box QA. Malformed input is fatal.
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const plain=obj=>obj!==null&&typeof obj==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(obj))&&Object.getOwnPropertySymbols(obj).length===0;
const exact=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const id=v=>typeof v==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v);
const area=r=>(r.right-r.left)*(r.bottom-r.top);
const pairKey=pair=>[...pair].sort().join('/');
function rectOk(r){return exact(r,['left','right','top','bottom'])&&Object.values(r).every(v=>number(v,-1e6,1e6))&&r.left<r.right&&r.top<r.bottom;}
function demand(cond,message){if(!cond)throw Error('blocking: '+message);}
export function checkFrame(input){
 demand(plain(input)&&Object.keys(input).every(k=>['t','rects','required','contacts','margin','minGap','maxBottom'].includes(k))&&Object.values(input).every(v=>v!==undefined),'invalid frame input');
 const {t,rects,required,contacts=[],margin=.035,minGap=.025,maxBottom=.585}=input;
 demand(number(t,0,86400),'invalid time');
 demand(number(margin,1e-6,.49)&&number(minGap,1e-6,1)&&number(maxBottom,0,1)&&maxBottom>margin,'invalid thresholds');
 demand(Array.isArray(required)&&required.length>=1&&required.length<=64&&Array.from(required).every(id)&&new Set(required).size===required.length,'invalid required cast');
 demand(plain(rects)&&Object.keys(rects).length<=64&&Object.keys(rects).every(id),'invalid rectangle map');
 const ids=Object.keys(rects), errors=[], pairs=[], byPair=new Map();
 if(ids.some(i=>!required.includes(i))||required.some(i=>!own(rects,i)))errors.push('visible cast differs from shot contract');
 demand(Array.isArray(contacts)&&contacts.length<=64,'invalid contact list');
 for(const c of contacts){
  demand(exact(c,['pair','from','to','reason','maxOverlapFraction'])&&Array.isArray(c.pair)&&c.pair.length===2&&Array.from(c.pair).every(i=>id(i)&&required.includes(i))&&c.pair[0]!==c.pair[1]&&number(c.from,0,86400)&&number(c.to,0,86400)&&c.from<c.to&&typeof c.reason==='string'&&c.reason.trim().length>0&&c.reason.length<=200&&number(c.maxOverlapFraction,0,.25),'invalid contact exception');
  const key=pairKey(c.pair),previous=byPair.get(key)||[];
  demand(!previous.some(p=>Math.max(p.from,c.from)<Math.min(p.to,c.to)),'overlapping contact windows');
  byPair.set(key,[...previous,c]);
 }
 for(const [name,r] of Object.entries(rects)){
  demand(rectOk(r),`${name}: invalid rectangle`);
  if(Math.min(r.left,1-r.right,r.top,1-r.bottom)<margin)errors.push(`${name}: crop/edge margin`);
  if(r.bottom>maxBottom)errors.push(`${name}: reserved overlay region`);
 }
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const [a,b]=[ids[i],ids[j]], A=rects[a],B=rects[b];
  const dx=Math.max(A.left-B.right,B.left-A.right),dy=Math.max(A.top-B.bottom,B.top-A.bottom);
  const overlap=Math.max(0,-dx)*Math.max(0,-dy),fraction=overlap/Math.min(area(A),area(B));
  demand(Number.isFinite(fraction),'degenerate box area');
  const gap=Math.hypot(Math.max(0,dx),Math.max(0,dy));
  const active=(byPair.get(pairKey([a,b]))||[]).find(c=>c.from<=t&&t<c.to);
  if(active?fraction>active.maxOverlapFraction+1e-9:(overlap>1e-9||gap<minGap))errors.push(`${a}/${b}: unwanted overlap/contact`);
  pairs.push({pair:[a,b],overlap,fraction,gap,intentional:!!active});
 }
 return {ok:errors.length===0,errors,pairs};
}
