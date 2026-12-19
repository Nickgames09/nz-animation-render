
// Cena NZ própria "Uma vida por uma gota" — arte SVG desenhada para este teste,
// nenhum asset/fonte/personagem de terceiro. 1080x1920, 30fps, 6 cenas de 3s.
import React from 'react';
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const prog=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
const ease=(x:number)=>1-Math.pow(1-clamp(x),3);
const lerp=(a:number,b:number,p:number)=>a+(b-a)*p;
const rnd=(i:number)=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const CAPS:[string,string,string][]=[
 ['ESSE POTE DE MEL','custou uma VIDA INTEIRA?','VIDA INTEIRA?'],
 ['UMA ABELHA FAZ SÓ','1/12 DE COLHER DE CHÁ','1/12'],
 ['EM CADA VIAGEM','50 A 100 FLORES','50 A 100 FLORES'],
 ['ELA VENTILA COM AS ASAS','pra água EVAPORAR','EVAPORAR'],
 ['A COLMEIA INTEIRA','até virar MEL','MEL'],
 ['CADA COLHERADA','é trabalho de MILHARES','MILHARES']];
const Bee:React.FC<{x:number;y:number;s?:number;t:number;flip?:number}> = ({x,y,s=1,t,flip=1})=>{
 const flap=Math.sin(t*42)*14;
 return <g transform={`translate(${x} ${y+Math.sin(t*3+x)*14}) scale(${s*flip} ${s}) rotate(${Math.sin(t*2.2)*3})`}>
  <ellipse cx="-30" cy="-86" rx="92" ry="34" fill="#dff4ff" opacity=".6" transform={`rotate(${-24-flap} -30 -86)`}/>
  <ellipse cx="34" cy="-92" rx="92" ry="34" fill="#dff4ff" opacity=".45" transform={`rotate(${-8-flap} 34 -92)`}/>
  <path d="M-52 62 q-14 44 -32 62 M-4 74 q-6 46 -20 66 M44 66 q8 44 -2 68" stroke="#3a2410" strokeWidth="11" fill="none" strokeLinecap="round"/>
  <ellipse cx="0" cy="0" rx="122" ry="92" fill="#f5a623"/>
  <path d="M-64 -84 q26 84 0 168 M-4 -92 q26 92 0 184 M56 -80 q22 80 0 160" stroke="#33200c" strokeWidth="34" fill="none"/>
  <ellipse cx="-40" cy="-52" rx="66" ry="26" fill="#fff" opacity=".35" transform="rotate(-18 -40 -52)"/>
  <path d="M-116 -10 L-160 6 L-116 24 Z" fill="#33200c"/>
  <circle cx="114" cy="-28" r="56" fill="#4a2c10"/>
  <path d={`M128 -76 q22-44 ${52+Math.sin(t*5)*8}-56 M104 -80 q4-48 30-70`} stroke="#33200c" strokeWidth="8" fill="none" strokeLinecap="round"/>
  <circle cx="184" cy="-134" r="12" fill="#f5a623"/><circle cx="136" cy="-152" r="12" fill="#f5a623"/>
  <ellipse cx="132" cy="-38" rx="18" ry="24" fill="#fff"/><circle cx="138" cy="-36" r="10" fill="#1c1005"/>
  <circle cx="142" cy="-42" r="4" fill="#fff"/>
  <path d="M128 2 q16 14 34 4" stroke="#1c1005" strokeWidth="7" fill="none" strokeLinecap="round"/></g>;};
const Jar:React.FC<{x:number;y:number;s?:number;fill:number;t:number}> = ({x,y,s=1,fill,t})=>(
 <g transform={`translate(${x} ${y}) scale(${s})`}>
  <ellipse cx="0" cy="362" rx="240" ry="34" fill="#000" opacity=".3"/>
  <rect x="-238" y="-288" width="476" height="636" rx="72" fill="#fff4d6" opacity=".3"/>
  <path d={`M-238 348 L-238 ${lerp(220,-120,fill)} Q-100 ${lerp(190,-150,fill)} 0 ${lerp(220,-120,fill)} Q100 ${lerp(250,-90,fill)} 238 ${lerp(215,-125,fill)} L238 348 Z`} fill="#f59e0b"/>
  {Array.from({length:12},(_,i)=>{const by=320-((t*(30+rnd(i)*40)+rnd(i*9)*520)%520);
    return by>lerp(220,-120,fill)+30?<circle key={i} cx={-190+rnd(i*3)*380} cy={by} r={5+rnd(i*5)*9} fill="#fff3c4" opacity=".4"/>:null;})}
  <rect x="-196" y="-250" width="54" height="540" rx="27" fill="#fff" opacity=".4"/>
  <rect x="-238" y="-288" width="476" height="636" rx="72" fill="none" stroke="#7a3c00" strokeWidth="9" opacity=".6"/>
  <rect x="-260" y="-374" width="520" height="108" rx="36" fill="#8a4b12"/>
  <rect x="-152" y="-24" width="304" height="216" rx="30" fill="#fff8e6"/>
  <text x="0" y="88" textAnchor="middle" fontSize="98" fontWeight="900" fill="#33200c">MEL</text>
  <text x="0" y="152" textAnchor="middle" fontSize="44" fontWeight="800" fill="#b96a00">NZ animações</text></g>);
const Comb:React.FC<{t:number;wave?:number}> = ({t,wave})=>(
 <g opacity=".55">{Array.from({length:84},(_,i)=>{
   const col=i%7,row=Math.floor(i/7),r=105;
   const x=col*r*1.74+(row%2?r*.87:0)-60+Math.sin(t*.4+row)*6;
   const y=row*r*1.5-60-(t*14%(r*1.5));
   const filled=wave!==undefined&&Math.hypot(x-540,y-800)/900<wave;
   const pts=Array.from({length:6},(_,k)=>{const a=Math.PI/3*k+Math.PI/6;
     return `${x+(r-7)*Math.cos(a)},${y+(r-7)*Math.sin(a)}`;}).join(' ');
   return <polygon key={i} points={pts} fill={filled?'rgba(245,166,35,.95)':'rgba(255,196,64,.18)'}
     stroke="rgba(120,62,0,.4)" strokeWidth="5"/>;})}</g>);
const Flower:React.FC<{x:number;y:number;s:number;c:string;t:number}> = ({x,y,s,c,t})=>(
 <g transform={`translate(${x} ${y}) rotate(${Math.sin(t*1.6+x*.01)*4}) scale(${s})`}>
  <path d="M0 0 q14 130 0 260" stroke="#2e7d32" strokeWidth="12" fill="none" strokeLinecap="round"/>
  <ellipse cx="-44" cy="150" rx="52" ry="20" fill="#43a047" transform="rotate(-34 -44 150)"/>
  {Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;
    return <ellipse key={i} cx={Math.cos(a)*58} cy={Math.sin(a)*58} rx="52" ry="34" fill={c}
      transform={`rotate(${a*180/Math.PI} ${Math.cos(a)*58} ${Math.sin(a)*58})`}/>;})}
  <circle r="42" fill="#ffca28"/></g>);
const Caption:React.FC<{n:number;t:number}> = ({n,t})=>{
 const [a,b,kw]=CAPS[n-1], block=t<1.45?0:1, lt=block?t-1.45:t, p=ease(prog(lt,0,.28));
 const text=block?b:a, parts=text.includes(kw)?[text.slice(0,text.indexOf(kw)),kw,text.slice(text.indexOf(kw)+kw.length)]:[text];
 return <g opacity={p} transform={`translate(0 ${(1-p)*36})`}>
  <text x="540" y="1580" textAnchor="middle" fontSize={text.length>22?64:78} fontWeight="900"
   stroke="rgba(40,20,0,.85)" strokeWidth="10" paintOrder="stroke" strokeLinejoin="round">
   {parts.map((s2,i)=><tspan key={i} fill={s2===kw?'#ffd94d':'#fff'}>{s2}</tspan>)}</text></g>;};
export const NzScene:React.FC<{n:number;t:number}> = ({n,t})=>{
 const zoom=n===5?lerp(1.04,.96,ease(prog(t,0,3))):lerp(.97,1.07,ease(prog(t,0,3)));
 let body:React.ReactNode=null, bg='#2a1200';
 if(n===1){bg='#3a1c00';const p=ease(prog(t,0,1.6));
  body=<><Comb t={t}/><Jar x={540} y={920} s={1.05} fill={ease(prog(t,.2,2.6))*.92} t={t}/>
   <Bee x={lerp(-160,800,p)} y={lerp(460,540,p)} s={1.1} t={t}/></>;}
 else if(n===2){bg='#ffe9bd';const dp=prog(t,.7,1.9);
  body=<><text x="540" y="420" textAnchor="middle" fontSize="210" fontWeight="900" fill="#7a3c00"
    opacity={ease(prog(t,1.5,2.1))}>1/12</text>
   <g transform={`translate(430 980) rotate(${-18+Math.sin(t*1.4)*1.2})`}>
    <ellipse cx="60" cy="250" rx="330" ry="60" fill="#000" opacity=".18"/>
    <ellipse rx="300" ry="205" fill="#cfd8dc"/><ellipse cy="-8" rx="252" ry="162" fill="#eceff1"/>
    <rect x="240" y="-42" width="640" height="84" rx="42" fill="#b0bec5"/>
    {dp<1?<path d={`M0 ${lerp(-560,-110,dp*dp)} q52 80 40 124 q-40 40 -80 0 q-12-44 40-124`} fill="#f5a623"/>
     :<><ellipse cy="-8" rx={62+prog(t,1.9,2.7)*90} ry={34+prog(t,1.9,2.7)*50} fill="none" stroke="#f5a623" strokeWidth="8" opacity={1-prog(t,1.9,2.7)}/>
       <ellipse cy="-8" rx="62" ry="34" fill="#f5a623"/></>}</g>
   <Bee x={810} y={600} s={.9} t={t} flip={-1}/></>;}
 else if(n===3){bg='#a8e2ff';const stops=[[210,1010],[540,820],[860,1010]];
  const seg=Math.min(2,Math.floor(t/1.05)),lp=ease(prog(t,seg*1.05,seg*1.05+.95));
  const from=seg===0?[60,640]:[stops[seg-1][0],stops[seg-1][1]-170],to=[stops[seg][0],stops[seg][1]-170];
  body=<><circle cx="880" cy="300" r="105" fill="#fff59d"/>
   {Array.from({length:7},(_,i)=><Flower key={i} x={60+i*165} y={1180+(i%2)*130} s={.62} c={['#f48fb1','#ba68c8','#fff176'][i%3]} t={t}/>)}
   <ellipse cx="540" cy="2050" rx="900" ry="430" fill="#43a047"/>
   {stops.map((s2,i)=><Flower key={i} x={s2[0]} y={s2[1]} s={1.15} c={['#ec407a','#ab47bc','#ff7043'][i]} t={t}/>)}
   {Array.from({length:5},(_,i)=><Flower key={i} x={40+i*260} y={1460+(i%2)*90} s={1.35} c={['#f06292','#9575cd','#ffb74d'][i%3]} t={t}/>)}
   <Bee x={lerp(from[0],to[0],lp)} y={lerp(from[1],to[1],lp)-Math.sin(lp*Math.PI)*190} s={.95} t={t}/></>;}
 else if(n===4){bg='#4a2400';
  body=<><Comb t={t}/>
   {Array.from({length:16},(_,i)=>{const y=1250-((t*(90+rnd(i)*80)+rnd(i*9)*900)%900);
     return <circle key={i} cx={140+rnd(i*3)*800+Math.sin(t*3+i)*22} cy={y} r={7+rnd(i*5)*11} fill="#b3e5fc" opacity=".75"/>;})}
   {[0,1,2].map(i=>{const off=(t*260+i*130)%390;
     return <path key={i} d={`M${300+off} ${640+i*190} Q${480+off} ${590+i*190} ${640+off} ${650+i*190}`}
      stroke="#ffecb3" strokeWidth="13" fill="none" strokeLinecap="round" opacity={.5-i*.13}/>;})}
   <Bee x={400} y={900} s={1.45} t={t}/><Bee x={790} y={1080} s={1} t={t} flip={-1}/></>;}
 else if(n===5){bg='#331600';
  body=<><Comb t={t} wave={ease(prog(t,.25,2.5))*1.25}/>
   <Bee x={300+Math.sin(t*1.7)*60} y={620+Math.cos(t*2.3)*46} t={t}/>
   <Bee x={800+Math.cos(t*1.5)*54} y={980+Math.sin(t*2.1)*42} s={.86} t={t} flip={-1}/>
   <Bee x={560+Math.sin(t*1.3+2)*70} y={1180+Math.cos(t*1.9)*36} s={.74} t={t}/></>;}
 else {bg='#2a1200';
  body=<><Comb t={t}/><Jar x={540} y={920} s={1.02} fill={.94} t={t}/>
   {[0,1,2].map(i=>{const a=t*.9+i*Math.PI*2/3;
     return <Bee key={i} x={540+Math.cos(a)*430} y={760+Math.sin(a)*300} s={.72} t={t} flip={Math.cos(a+.4)>0?1:-1}/>;})}
   <circle cx="880" cy="300" r="104" fill="#fff" stroke="#33200c" strokeWidth="8"/>
   <text x="880" y="334" textAnchor="middle" fontSize="92" fontWeight="900" fill="#111">NZ</text>
   <text x="540" y="300" textAnchor="middle" fontSize="66" fontWeight="900" fill="#fff"
    stroke="rgba(40,20,0,.85)" strokeWidth="9" paintOrder="stroke" opacity={ease(prog(t,2.1,2.7))}>Segue pra próxima!</text></>;}
 return <svg viewBox="0 0 1080 1920" width="1080" height="1920"
   style={{position:'absolute',inset:0,fontFamily:'"Segoe UI",system-ui,sans-serif'}}>
  <rect width="1080" height="1920" fill={bg}/>
  <g transform={`translate(540 960) scale(${zoom}) translate(-540 -960)`}>{body}</g>
  {Array.from({length:24},(_,i)=><circle key={i}
    cx={(rnd(i*3+n)*1080+Math.sin(t*.7+i)*30+1080)%1080}
    cy={(rnd(i*7+n)*1920-t*(18+rnd(i)*30)%1920+1920)%1920}
    r={3+rnd(i*5)*6} fill="#ffe9a8" opacity={.3+.4*rnd(i)}/>)}
  <Caption n={n} t={t}/></svg>;};

import {useCurrentFrame} from 'remotion';
export const NzMel:React.FC = () => {
 const frame=useCurrentFrame(), t=frame/30, n=Math.min(6,Math.floor(t/3)+1);
 return <div style={{position:'absolute',inset:0,background:'#000'}}>
   <NzScene n={n} t={t-(n-1)*3}/></div>;};
