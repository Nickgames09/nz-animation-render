/* NZ original 9-second stop-motion story. Positions in miniature scene units. */
globalThis.NZ_CLAY_PLAN=(()=>{
 const duration=9,fps=60,poseFPS=60,TABLE=1.30,R=.275;
 const beats=[{t:0,d:2.4,label:'Empilha'},{t:2.4,d:3.6,label:'Fugiu!'},{t:6,d:3,label:'Salvo!'}];
 const clamp=(n)=>Math.max(0,Math.min(1,n)),smooth=(p)=>{p=clamp(p);return p*p*(3-2*p)},mix=(a,b,p)=>a+(b-a)*p,vec=(a,b,p)=>a.map((v,i)=>mix(v,b[i],p));
 const lerpT=(t,keys)=>{for(let i=1;i<keys.length;i++)if(t<=keys[i][0])return vec(keys[i-1][1],keys[i][1],smooth((t-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));return keys.at(-1)[1];};
 function at(raw){const f=Math.min(539,Math.max(0,Math.floor(raw*60+1e-6))),t=f/60,i=t<2.4?0:t<6?1:2;
  // Grounded plate only moves once the chef grips it; tray follows the bun after catch.
  const plate=lerpT(t,[[0,[2.03,1.41,.69]],[3.3,[2.03,1.41,.69]],[4.7,[2.12,1.41,.69]],[5.25,[2.12,1.41,.69]],[6.0,[1.65,1.89,.69]],[7.2,[1.65,1.89,.69]],[8.9,[1.5,1.76,.69]]]);
  let bun,squash=1,rot=0,phase='held';
  if(t<1.9){bun=lerpT(t,[[0,[-1.65,2.19,.68]],[.55,[-1.20,2.18,.68]],[.95,[-.83,2.30,.68]],[1.35,[-.73,2.96,.68]],[1.9,[0,2.65,.68]]]);squash=1+.06*Math.sin(t*3.4);}
  else if(t<2.5){phase='stack';squash=1-.13*Math.sin(Math.PI*clamp((t-1.9)/.4));bun=[.05*Math.sin((t-1.9)*9),2.375+R*squash,.68];}
  else if(t<3.5){phase='tip';const q=clamp((t-2.5));bun=[.52*q,2.65-.17*q,.68];rot=-.75*q;squash=1;}
  else if(t<4.1){phase='fall';const p=(t-3.5)/.6;bun=[.52+.58*p,2.48-.905*p*p,.68];rot=-.75-p*.9;}
  else if(t<5.2){phase='roll';const q=(t-4.1)/1.1;const x=1.1+(plate[0]-1.1)*q;squash=1-.14*Math.sin(Math.PI*clamp((t-4.1)/.19));const y=TABLE+R*squash+.19*smooth((x-1.38)/.45);bun=[x,y,.68];rot=-1.65-(x-1.1)/R;}
  else {phase='caught';bun=[plate[0],plate[1]+R+.08,plate[2]];rot=-1.65-(2.12-1.1)/R;squash=1;}
  // Closed contact hand on right rim of plate; left withdraws and celebrates.
  const left=phase==='held'?[bun[0]-.29,bun[1]-.10,bun[2]+.04]:lerpT(t,[[1.9,[-.29,2.55,.72]],[2.5,[-.78,2.12,.52]],[4.0,[-1.30,2.44,.45]],[5.2,[-1.50,2.25,.65]],[6.4,[-1.32,3.06,.26]],[8.9,[-1.32,3.06,.26]]]);
  let right=lerpT(t,[[0,[.2,2.2,.4]],[2.4,[.68,2.32,.42]],[3.5,[plate[0]+.65,plate[1]+.08,plate[2]]]]);
  if(t>=3.5)right=[plate[0]+.65,plate[1]+.08,plate[2]];
  const shift=-.72+.22*smooth((t-1.35)/.55)+2.30*smooth((t-2.10)/1.24)-.48*smooth((t-6.2)/2.1);if(phase!=='held')left[0]+=.9*shift*smooth((t-1.9)/.45);
  const headLean=-.37*smooth((t-.55)/.65)*(1-smooth((t-1.65)/.42));const mood=t<2.5?'happy':t<5.2?'worry':'happy',blink=1-.89*Math.max(0,1-Math.abs((t%2.3)-.50)/.12);
  const cam=i===0?{pos:[.14,4.64,11.1-.25*t/2.4],target:[.20,2.18,.2],fov:52}:i===1?{pos:[.55,4.18,10.10],target:[.60,2.13,.24],fov:51}:{pos:[.76,3.85,8.6-.15*(t-6)/3],target:[.81,2.30,.2],fov:50};
  return{f,t,i,phase,shift,headLean,plate,bun,squash,rot,left,right,mood,blink,cam,title:t<1.1};
 }
 return{duration,fps,poseFPS,TABLE,R,beats,at};
})();
globalThis.STORY={title:'O bolinho fugitivo',duration:NZ_CLAY_PLAN.duration,fps:NZ_CLAY_PLAN.fps,beats:NZ_CLAY_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};
