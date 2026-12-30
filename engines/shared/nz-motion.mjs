// Unidades do motor de origem, tempo em segundos. Sem estado, DOM ou dependências.
const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
function finite(...args) {
  if (!args.every(Number.isFinite)) throw new RangeError('Coordenada inválida');
}

// Ombro/cotovelo/mão ou quadril/joelho/tornozelo em espaço da cena.
// Se o alvo estiver fora do alcance, o prop acompanha end, sem alongar o braço.
export function joint(root, target, upper, lower, side=1) {
  finite(root.x,root.y,target.x,target.y,upper,lower,side);
  if (Math.min(upper,lower)<=0 || Math.abs(side)!==1) throw new RangeError('Rig inválido');
  const dx=target.x-root.x, dy=target.y-root.y, d=Math.hypot(dx,dy);
  const ux=d?dx/d:1, uy=d?dy/d:0;
  const reach=clamp(d,Math.abs(upper-lower),upper+lower);
  const along=reach ? (upper**2-lower**2+reach**2)/(2*reach) : 0;
  const across=side*Math.sqrt(Math.max(0,upper**2-along**2));
  return {
    middle:{x:root.x+along*ux-across*uy,y:root.y+along*uy+across*ux},
    end:{x:root.x+reach*ux,y:root.y+reach*uy},
    reachable:Math.abs(d-reach)<1e-6
  };
}

// Limita a câmera à área desenhada de cada plano. HUD e legendas ficam fora.
export function layer({width,height,artW,artH,dx,dy,zoom=1,depth=1,pixel=false}) {
  finite(width,height,artW,artH,dx,dy,zoom,depth);
  if (Math.min(width,height,artW,artH,zoom)<=0 || depth<0) throw new RangeError('Plano inválido');
  let scale=Math.max(1+(zoom-1)*depth,width/artW,height/artH);
  if (pixel) scale=Math.max(1,Math.ceil(width/artW),Math.ceil(height/artH),Math.round(scale));
  function offset(size,view,delta) {
    const n=clamp((view-size*scale)/2-delta*depth,view-size*scale,0);
    return pixel?Math.round(n):n;
  }
  return {x:offset(artW,width,dx),y:offset(artH,height,dy),scale};
}

// Pouso exato e sombra de contato. Eixo vertical positivo para baixo.
export function leap(t,start,duration,from,to,height) {
  finite(t,start,duration,from.x,from.y,to.x,to.y,height);
  if(duration<=0 || height<0) throw new RangeError('Salto inválido');
  const f=clamp((t-start)/duration,0,1), u=4*f*(1-f);
  const ground=mix(from.y,to.y,f);
  return {x:mix(from.x,to.x,f),y:ground-height*u,ground,
    shadowScale:1-.43*u,shadowOpacity:.5-.31*u,grounded:f===0||f===1};
}

// Amostra poses na cadência artística, com relógio contínuo para trilha e legenda.
export function poseTime(t,rate) {
  finite(t,rate);
  if(rate<=0) throw new RangeError('Cadência inválida');
  return Math.floor(t*rate+1e-8)/rate;
}

export function camera(t,begin,end,from,to) {
  finite(t,begin,end,from.x,from.y,from.zoom,to.x,to.y,to.zoom);
  if(end<=begin || Math.min(from.zoom,to.zoom)<=0) throw new RangeError('Plano inválido');
  const k=ease(clamp((t-begin)/(end-begin),0,1));
  return {dx:mix(from.x,to.x,k),dy:mix(from.y,to.y,k),zoom:mix(from.zoom,to.zoom,k)};
}
