/* NZ original imaginary valley. All positions are illustration units, not geographic data. */
globalThis.NZ_VALLEY_PLAN=(()=>{
 const duration=9.6,fps=60,beats=[{t:0,d:3.2,label:'Rio sinuoso'},{t:3.2,d:3.0,label:'Bosque e vila'},{t:6.2,d:3.4,label:'Horizonte'}];
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,p)=>a+(b-a)*p,smooth=p=>{p=clamp(p);return p*p*(3-2*p)};
 const river=z=>8.6*Math.sin(z*.047)+3.8*Math.sin(z*.021+1.25),halfWidth=z=>3.15+.55*Math.sin(z*.055+.6);
 function terrain(x,z){const d=Math.max(0,Math.abs(x-river(z))-halfWidth(z));const rise=Math.min(1,d/30);return .12+10.6*rise*rise+1.4*rise*Math.sin(z*.038+x*.10)+.45*Math.sin(z*.083+x*.14)*rise;}
 function at(raw){const t=clamp(raw,0,duration-.0001),z=-10+14.2*t,high=smooth((t-5.9)/3.1),height=lerp(14.8,25.4,high)+.6*Math.sin(t*.65),x=river(z+11)*.86+2.5*Math.sin(t*.54),pitch=(lerp(18,11.5,high))*Math.PI/180;return {t,z,x,height,pitch,high,focal:760,day:smooth(t/duration),i:t<3.2?0:t<6.2?1:2};}
 function project(q,x,y,z){const dx=x-q.x,dy=y-q.height,dz=z-q.z,c=Math.cos(q.pitch),s=Math.sin(q.pitch),depth=dz*c-dy*s;return{depth,x:360+q.focal*dx/Math.max(.1,depth),y:640-q.focal*(dy*c+dz*s)/Math.max(.1,depth),scale:q.focal/Math.max(.1,depth)};}
 const props=[],rand=n=>{const r=Math.sin(n*127.1+23.4)*43758.5453;return r-Math.floor(r)};
 // Trees grow on fixed banks; village is wholly fictional with no functional infrastructure.
 for(let k=0;k<320;k++){const z=5+rand(k*7+1)*254,side=k%2?1:-1,x=river(z)+side*(halfWidth(z)+3.3+rand(k*7+2)*24);if(z>68&&z<94&&side>0&&x-river(z)<16)continue;const height=1.7+rand(k*7+3)*2.5;props.push({id:'tree'+k,type:'tree',x,z,y:terrain(x,z),h:height,w:height*.63,seed:k});}
 for(let j=0;j<7;j++){const z=69+j*3.7,x=river(z)+halfWidth(z)+5.2+(j%2)*3.7;props.push({id:'house'+j,type:'house',x,z,y:terrain(x,z),h:2.1+(j%3)*.16,w:2.6,d:2.4,seed:j});}
 props.sort((a,b)=>b.z-a.z);
 return{duration,fps,beats,river,halfWidth,terrain,at,project,props};
})();
globalThis.STORY={title:'Vale das Nuvens',duration:NZ_VALLEY_PLAN.duration,fps:NZ_VALLEY_PLAN.fps,beats:NZ_VALLEY_PLAN.beats.map(b=>({...b,line:b.label,seconds:b.d,words:[]}))};
