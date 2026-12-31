/* NZ original schematic: normalized miniature units, not a real timer or measured flow. */
globalThis.NZ_XRAY_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:2.8,label:'Ampulheta exterior e corte'},{t:2.8,d:3.0,label:'Abertura e queda'},{t:5.8,d:3.2,label:'Areia acumulada'}];
 const profile=[[-2.60,1.34],[-2.48,1.46],[-2.13,1.49],[-1.78,1.40],[-1.40,1.22],[-1.05,.93],[-.70,.62],[-.37,.33],[-.13,.16],[.13,.16],[.37,.33],[.70,.62],[1.05,.93],[1.40,1.22],[1.78,1.40],[2.13,1.49],[2.48,1.46],[2.60,1.34]];
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,p)=>a+(b-a)*p,smooth=p=>{p=clamp(p);return p*p*(3-2*p)},TAU=Math.PI*2;
 function radius(y){if(y<=profile[0][0])return profile[0][1];for(let i=1;i<profile.length;i++){const [b,r]=profile[i],[a,s]=profile[i-1];if(y<=b)return lerp(s,r,(y-a)/(b-a));}return profile.at(-1)[1];}
 const inner=y=>radius(y)-.045;
 function upper(h){return [ [0,.10],...[...Array(24)].map((_,i)=>{const y=lerp(.10,h,i/23);return [inner(y),y];}),[0,h] ];}
 function lower(h){let peak=h+.30;return [[0,-2.54],...[...Array(22)].map((_,i)=>{const y=lerp(-2.54,h,i/21);return [inner(y),y];}),...[...Array(9)].map((_,i)=>{const q=(i+1)/9,y=lerp(h,peak,q);return [Math.min(inner(y),inner(h)*(1-q)),y];})];}
 function volume(pts){let v=0;for(let i=1;i<pts.length;i++){const [a,y]=pts[i-1],[b,z]=pts[i];v+=Math.PI*(z-y)*(a*a+a*b+b*b)/3;}return v;}
 const total=volume(upper(2.36))+volume(lower(-2.35)),initialLower=volume(lower(-2.35)),finalLower=volume(lower(-1.08));
 function solve(fn,target,a,b){for(let i=0;i<40;i++){let m=(a+b)/2;if(volume(fn(m))<target)a=m;else b=m;}return(a+b)/2;}
 function at(raw){const t=clamp(raw,0,duration-.0001),i=t<2.8?0:t<5.8?1:2,trans=smooth((t-.55)/1.5),flow=smooth((t-.25)/.65)*smooth((9-t)/.18);
 const amount=lerp(initialLower,finalLower,clamp(t/9));const h0=solve(upper,total-amount,.10001,2.5),h1=solve(lower,amount,-2.539,-.85),peak=h1+.30;
 const q=i===0?0:i===1?smooth((t-2.8)/.45):1-smooth((t-5.8)/.75);
 // One continuous physical orbit across the face of the cut, plus visible dolly.
 const az=lerp(-.18,.18,t/9),distance=15.4-1.18*Math.sin(Math.PI*t/9)+.25*(t/9);
 const cam={pos:[Math.sin(az)*distance,.72-.16*t,Math.cos(az)*distance],target:[.89-.33*Math.sin(Math.PI*t/9),.16-.31*t/9,0],fov:43};
 return {t,i,trans,flow,amount,total,upperHeight:h0,lowerHeight:h1,upperProfile:upper(h0),lowerProfile:lower(h1),peak,cam};
 }
 function grain(q,index){const cycle=.76,age=((q.t+index/48*cycle)%cycle)/cycle,dist=.13-q.peak,rad=.084*(.35+.65*age),a=index*2.39996323;const r=.034+index%3*.006;return{x:Math.sin(a)*rad,y:.13-dist*age*age,z:Math.cos(a)*rad,r,visible:q.flow>.02};}
 return {duration,fps,profile,beats,total,radius,inner,upper,lower,volume,at,grain};
})();
globalThis.STORY={title:'Por dentro de uma ampulheta',duration:NZ_XRAY_PLAN.duration,fps:NZ_XRAY_PLAN.fps,beats:NZ_XRAY_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};
