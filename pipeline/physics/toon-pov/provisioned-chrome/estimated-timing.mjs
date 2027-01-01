// Neutral check fixture only: exact upstream fallback timing estimate, no voice/audio synthesis.
import fs from 'node:fs';
export function estimateNeutralTiming(script){
 if(!script||!Array.isArray(script.lines)||script.lines.length!==1||script.lines[0].id!=='fixture'||script.lines[0].text!=='Teste visual neutro.'||script.lines[0].after!==0.4)throw Error('neutral fixture only');
 let t=.3;const lines=[];
 for(const L of script.lines){const words=L.text.split(/\s+/).filter(Boolean),d=words.length/3.2;lines.push({id:L.id,text:L.text,t0:t,t1:t+d,words:words.map((w,i)=>({w,t0:t+(i*d)/words.length,t1:t+((i+1)*d)/words.length}))});t+=d+(L.after??.3)}
 return {duration:t+.6,lines,estimated:true};
}
