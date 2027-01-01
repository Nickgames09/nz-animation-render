globalThis.NZ_GLITCH=(()=>{
const CUTS=[2.75,6.15],clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u,curve=v=>{v=clamp(v);return .28*v+.72*ease(v);};
function state(t){t=Math.max(0,Math.min(539/60,t));const frame=Math.round(t*60),phase=t<CUTS[0]?0:t<CUTS[1]?1:2,u=curve(t/CUTS[0]),ins=curve((t-CUTS[0])/(4.76-CUTS[0])),flap=curve((t-4.76)/(5.74-4.76)),lift=42*curve((t-4.15)/1.52),v=clamp((t-CUTS[1])/(9-CUTS[1])),exit=.25*v+.75*v*v*(2-v);
 const card={x:mix(150,360,u),y:mix(415,450,u)+240*ins-lift,rot:-.17*(1-u),visible:1-clamp((mix(415,450,u)+240*ins-505)/146)};
 const envelope={x:360+155*exit,y:695-lift-113*exit,rot:-.13*Math.sin(v*Math.PI)*exit+.04*exit};if(phase===2)card.visible=0;
 const d=CUTS.map(c=>frame-Math.round(c*60)).find(f=>f>=-2&&f<=5),glitch=d!==undefined,alpha=glitch?.31*Math.sin(Math.PI*(d+3)/9):0;
 const tip=envelope.y-115-110*Math.cos(Math.PI*flap),stampShow=t>=5.30&&t<CUTS[1],down=curve((t-5.30)/(5.94-5.30)),up=curve((t-6.02)/(6.15-6.02)),targetY=envelope.y-4,stamp={x:envelope.x,y:mix(292,targetY,down)-((targetY-292)*up),show:stampShow,contact:t>=5.94&&t<=6.02,press:Math.sin(Math.PI*clamp((t-5.94)/.08))},sealed=t>=5.94,imprint=curve((t-5.94)/.08);
 return {t,frame,phase,card,envelope,flap,lift,tip,stamp,sealed,imprint,glitch,alpha,camera:[1,0,0,1,0,0]};}
return {state,CUTS};
})();
globalThis.STORY={"id": "nz-glitch-postal-v2", "title": "Carta, dobra, segue", "duration": 9, "fps": 60, "beats": [{"id": "carta", "t": 0, "d": 2.75, "seconds": 2.75, "line": "ALINHE A CARTA", "words": [{"word": "ALINHE", "key": false, "start": 0.0, "end": 0.5958333333333333}, {"word": "A", "key": false, "start": 0.5958333333333333, "end": 1.1916666666666667}, {"word": "CARTA", "key": true, "start": 1.1916666666666667, "end": 1.7875000000000003}]}, {"id": "dobra", "t": 2.75, "d": 3.4, "seconds": 3.4, "line": "DOBRE O ENVELOPE", "words": [{"word": "DOBRE", "key": false, "start": 2.75, "end": 3.486666666666667}, {"word": "O", "key": false, "start": 3.486666666666667, "end": 4.223333333333334}, {"word": "ENVELOPE", "key": true, "start": 4.223333333333334, "end": 4.96}]}, {"id": "segue", "t": 6.15, "d": 2.85, "seconds": 2.85, "line": "SEGUE AO DESTINO", "words": [{"word": "SEGUE", "key": false, "start": 6.15, "end": 6.7675}, {"word": "AO", "key": false, "start": 6.7675, "end": 7.385000000000001}, {"word": "DESTINO", "key": true, "start": 7.385000000000001, "end": 8.002500000000001}]}]};

window.nzStateAt=NZ_GLITCH.state;
