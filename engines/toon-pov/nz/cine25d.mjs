// Cinematic 2.5D technique: independently staged foreground, middle plane and light path.
const K=[
 {cam:[[-82,-86,315,-.5],[15,-87,275,.15]],orb:[[-42,-76],[56,-94]],focus:"wide"},
 {cam:[[27,-88,258,0],[28,-77,230,.35]],orb:[[56,-94],[53,-62]],focus:"near"},
 {cam:[[-9,-97,400,-.25],[0,-93,358,-.10]],orb:[[-8,-112],[15,-108]],focus:"wide"},
 {cam:[[12,-95,255,0],[3,-88,225,.20]],orb:[[-25,-111],[-36,-77]],focus:"near"},
 {cam:[[-39,-96,390,-.20],[49,-93,352,.20]],orb:[[-2,-94],[94,-115]],focus:"wide"},
 {cam:[[0,-103,350,0],[0,-107,380,0]],orb:[[0,-112],[0,-180]],focus:"wide"},
];
export const cine25dProfile="prova-25d-luz";
export function smoother(u){u=Math.max(0,Math.min(1,u));return u*u*u*(u*(u*6-15)+10)}
function key(phase){if(!Number.isInteger(phase)||phase<0||phase>=K.length)throw Error("Fase 2.5D desconhecida");return K[phase]}
function blend(a,b,k){return a+(b-a)*k}
export function cineCamera(phase,t,dur){
 const [a,b]=key(phase).cam,k=smoother(t/dur);
 const [x,y,h,rot]=a.map((v,i)=>blend(v,b[i],k));
 return {x,y,h,rot};
}
export function cineOrb(phase,t,dur){
 const [a,b]=key(phase).orb,k=smoother(t/dur);
 return {x:blend(a[0],b[0],k)+Math.sin(t*3.0)*2.2,y:blend(a[1],b[1],k)+Math.sin(t*3.3+phase)*2,focus:key(phase).focus};
}

/* Preserve native gait and spacing for two actors walking at the same pace instead of
   clamping their endpoints into individual lanes. No overlap at any interpolated time. */
export function cineTravel(items){
 if(items.length!==2)throw Error("Travessia pede dupla");
 const a=[...items].sort((l,r)=>l.x-r.x);
 const m=a.map(x=>x.atuacao.filter(e=>e[1]==="andar"));
 if(m.some(x=>x.length!==1))throw Error("Cada ator precisa de uma só caminhada");
 const [l,r]=m.map(x=>x[0]);
 const gap=a[1].x-a[0].x;
 const dl=l[2]-a[0].x, dr=r[2]-a[1].x;
 if(gap<84||Math.abs(dl-dr)>1e-6||Math.abs(dl)<80||Math.abs(l[0]-r[0])>.18||Math.abs(l[3]-r[3])>.18)throw Error("Dupla sem passo coordenado ou espaço");
 const sk=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
 for(let i=0;i<=60;i++){const t=i/30;if(gap+dr*sk((t-r[0])/r[3])-dl*sk((t-l[0])/l[3])<84)throw Error("Trajetórias se aproximam demais")}
 return items.map(x=>({...x,atuacao:x.atuacao.map(e=>[...e])}));
}
