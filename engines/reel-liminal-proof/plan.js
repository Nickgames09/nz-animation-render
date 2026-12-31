/* Original NZ fictional suspense, no real-place claims. */
globalThis.NZ_LIMINAL_PLAN=(()=>{
 const duration=10.2,fps=30,beats=[
 {t:0,d:3.4,words:[],label:'Corredor vazio'},
 {t:3.4,d:3.5,words:[],label:'Máquina 03 muda para 00'},
 {t:6.9,d:3.3,words:[],label:'Porta que não existia'}
 ];
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 function at(t){t=clamp(t,0,duration-1e-4);const i=t<3.4?0:t<6.9?1:2,u=t-beats[i].t,p=u/beats[i].d;
 const bob=Math.sin(t*5.7)*.027;
 let position,target,number,door=false,light=1;
 if(i===0){position=[0.05+Math.sin(t*2.85)*.04,1.82+bob,10-4.4*p];target=[0,1.65,-6];number='03';}
 else if(i===1){position=[.92-.20*p,1.72+.024*Math.sin(t*4),1.25-.42*p];target=[-2.03,1.23,1.15];number=u<1.72?'03':'00';light=u>1.52&&u<1.87?.58:1; }
 else {position=[0.02,1.80+bob,2.8-1.7*p];target=[0,1.65,12.8];door=true;number='00';light=.81+Math.sin(t*4)*.02;}
 return {t,i,u,p,position,target,number,door,light,drum:t*(i===1?1.8:.7),title:i===0&&u<1.55};
 }
 return{duration,fps,beats,at};
})();
globalThis.STORY={title:'A máquina zero',duration:NZ_LIMINAL_PLAN.duration,fps:NZ_LIMINAL_PLAN.fps,beats:NZ_LIMINAL_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label}))};
