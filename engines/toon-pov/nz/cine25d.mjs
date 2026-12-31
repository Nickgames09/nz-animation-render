// Cinematic 2.5D technique: independently staged foreground, middle plane and light path.
const K=[
 {cam:[[-61,-83,300,-.45],[-18,-83,270,.10]],orb:[[-15,-47],[29,-94]],focus:"wide"},
 {cam:[[-18,-88,245,0],[-5,-90,225,.35]],orb:[[29,-94],[30,-129]],focus:"near"},
 {cam:[[0,-98,390,0],[0,-94,362,-.35]],orb:[[-5,-112],[17,-108]],focus:"wide"},
 {cam:[[16,-96,247,0],[10,-91,218,.20]],orb:[[-25,-111],[-30,-80]],focus:"near"},
 {cam:[[-6,-95,390,-.30],[4,-91,352,.20]],orb:[[18,-111],[44,-123]],focus:"wide"},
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
