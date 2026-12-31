// Canvas call recorder: affine and operation counts only; never draws pixels.
const id=()=>[1,0,0,1,0,0];
export function mul(m,n){const [a,b,c,d,e,f]=m,[A,B,C,D,E,F]=n;return [a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f]}
export const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
export function inverse(m){const [a,b,c,d,e,f]=m,dt=a*d-b*c;if(!Number.isFinite(dt)||Math.abs(dt)<1e-10)throw Error('singular draw transform');return [d/dt,-b/dt,-c/dt,a/dt,(c*f-d*e)/dt,(b*e-a*f)/dt]}
export const matrix=m=>[m.a,m.b,m.c,m.d,m.e,m.f];
export function mockCanvas(){let m=id(),stack=[],counts={},transforms=[];
 const bump=k=>{counts[k]=(counts[k]||0)+1};const change=(k,n)=>{bump(k);m=mul(m,n);transforms.push([k,...m])};const gradient={addColorStop(){bump('addColorStop')}};
 const ctx=new Proxy({globalAlpha:1,getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f}},save(){bump('save');stack.push([...m])},restore(){bump('restore');if(!stack.length)throw Error('restore underflow');m=stack.pop()},translate(x,y){change('translate',[1,0,0,1,x,y])},rotate(a){change('rotate',[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0])},scale(x,y){change('scale',[x,0,0,y,0,0])},transform(...v){change('transform',v)},setTransform(...v){bump('setTransform');if(v.length!==6)throw Error('matrix form');m=v;transforms.push(['setTransform',...m])},resetTransform(){bump('resetTransform');m=id()},measureText(s){return {width:String(s).length*8}},createLinearGradient(){bump('linearGradient');return gradient},createRadialGradient(){bump('radialGradient');return gradient},counts,transforms,depth:()=>stack.length},{get:(o,k)=>k in o?o[k]:(()=>{bump(String(k))})});
 return ctx;
}
export const MockPath2D=class{constructor(){return new Proxy({}, {get:()=>()=>{}})}};
