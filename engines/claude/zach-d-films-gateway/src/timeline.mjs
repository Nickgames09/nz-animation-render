export const FPS=60,DURATION=9,FRAMES=540,WIDTH=.90,HEIGHT=1.68,DEPTH=1.62,BASE_TOP=.28,BASE_W=5.8,BASE_D=2.2;
const cfg={compasso:{periods:[3.45,3.45],phases:[.25,.25+Math.PI/2],yaw:[24,33]},alternado:{periods:[2.9,2.9],phases:[1.3,1.3+Math.PI/2],yaw:[33,24]}};
export function preset(p){if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||!Object.hasOwn(cfg,p.perfil))throw Error('closed preset');return JSON.parse(JSON.stringify(cfg[p.perfil]));}
export function stateAt(t,c){if(!Number.isFinite(t)||t<0||t>=9)throw Error('time');const u=t/9,yaw=(c.yaw[0]+(c.yaw[1]-c.yaw[0])*u)*Math.PI/180,radius=18.9-.7*u;
 // Two genuine clamp actuators share a cycle but are phase-staggered by a quarter period.
 // Either jaw can reverse while its companion carries real translational motion.
 const centers=c.periods.map((p,i)=>{const a=2*Math.PI*t/p+c.phases[i],x=(i?1:-1)*(1.29+.72*Math.sin(a));return[x,BASE_TOP+HEIGHT/2,0];});
 return{t,frame:Math.round(t*FPS),centers,camera:[radius*Math.sin(yaw),5.55-.36*u,radius*Math.cos(yaw)],look:[0,.95,0],fov:35};
}
