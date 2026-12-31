export const FPS=30,DURATION=8,FRAME_COUNT=240;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
export function sceneAt(seconds){
 const t=clamp(seconds,0,DURATION-1/FPS), approach=smooth(0,2.3,t),align=smooth(3.3,5.3,t);
 return {t,x:approach>=1?-.9:-2.1+1.2*approach,align,contact:smooth(2.4,3.1,t)*(1-smooth(5.8,6.5,t)),signal:smooth(5.6,6.1,t),
 caption:t<2.65?'O sinal desapareceu':t<5.65?'Ajustar a antena':'Contato recuperado!',
 camera:smooth(2.4,3.1,t)*(1-smooth(5.7,6.35,t)),wheel:1.2*approach/.19,blink:(0.5+0.5*Math.sin(t*8))};
}
