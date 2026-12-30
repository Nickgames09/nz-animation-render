// Adaptador das peças NZ v10 e da ficha de Mira v8. Tempo absoluto em segundos.
import {joint} from './nz-motion.mjs';
const sat=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>sat(x)**2*(3-2*sat(x));
const P=(x,y)=>({x,y});
export function pose(t,role,mode='idle',phase=t,hit=0) {
  if(!['Nick','Mira'].includes(role)||!['idle','walk','run','guard','strike','cast'].includes(mode)) throw Error('Ficha ou ação inválida');
  const run=mode==='run', cast=mode==='cast', strike=mode==='strike';
  const stride=run?48:mode==='walk'?32:0, beat=phase*Math.PI*2;
  const load=cast?1:mode==='guard'?1:strike?1-hit:0;
  const hip=P(0,-154+load*17+(stride?6*Math.cos(2*beat):2*Math.sin(3*t)));
  const chest=P((run?20:6)+(strike?hit*32:0),hip.y-95+load*6);
  const legs=[],arms=[];
  for (const s of [-1,1]) {
    const p=(phase+(s===1?.5:0))%1;
    const swing=p<.5, f=swing?smooth(p*2):2-2*p;
    const foot=P(s*(stride?13:34)+stride*(2*f-1),-12-(swing&&stride?(run?44:26)*Math.sin(2*Math.PI*p):0));
    const root=P(s*19,hip.y);
    legs.push({root,...joint(root,foot,78,78,-1)});
    const shoulder=P(chest.x+s*34,chest.y);
    const x=foot.x-s*13;
    let target=P(shoulder.x+18-x,shoulder.y+108-(run?45:0));
    if(s===1&&['strike','guard'].includes(mode)) target=P(shoulder.x+58+57*hit,shoulder.y+27-51*hit);
    if(cast) target=P(shoulder.x+s*47,shoulder.y-46+10*Math.sin(t*6+s));
    arms.push({root:shoulder,...joint(shoulder,target,66,65,cast?s:1)});
  }
  return {hip,chest,legs,arms,grip:arms[1].end,angle:.23-hit*.37,
    blink:(t+(role==='Mira'?.55:0))%2.65<.095,expression:cast?'focus':strike?'attack':'calm'};
}
