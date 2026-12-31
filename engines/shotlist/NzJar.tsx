// Original NZ motion-design proof. Jar/shape and palette retained from NzMel.
// Remotion timing and sequencing from remotion-dev/skills audit; no audio or media.
import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, interpolate, Easing} from 'remotion';
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp=(a:number,b:number,p:number)=>a+(b-a)*p;
const rnd=(i:number)=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const Jar:React.FC<{x:number;y:number;s?:number;fill:number;t:number;lid?:number;lidAngle?:number}> = ({x,y,s=1,fill,t,lid=0,lidAngle=0})=>(
 <g transform={`translate(${x} ${y}) scale(${s})`}>
  <ellipse cx="0" cy="362" rx="240" ry="34" fill="#000" opacity=".3"/>
  <rect x="-238" y="-288" width="476" height="636" rx="72" fill="#fff4d6" opacity=".3"/>
  <path d={`M-238 348 L-238 ${lerp(220,-120,fill)} Q-100 ${lerp(190,-150,fill)} 0 ${lerp(220,-120,fill)} Q100 ${lerp(250,-90,fill)} 238 ${lerp(215,-125,fill)} L238 348 Z`} fill="#f59e0b"/>
  {Array.from({length:12},(_,i)=>{const by=320-((t*(30+rnd(i)*40)+rnd(i*9)*520)%520);
    return by>lerp(220,-120,fill)+30?<circle key={i} cx={-190+rnd(i*3)*380} cy={by} r={5+rnd(i*5)*9} fill="#fff3c4" opacity=".4"/>:null;})}
  <rect x="-196" y="-250" width="54" height="540" rx="27" fill="#fff" opacity=".4"/>
  <rect x="-238" y="-288" width="476" height="636" rx="72" fill="none" stroke="#7a3c00" strokeWidth="9" opacity=".6"/>
  <g transform={`translate(0 ${-lid}) rotate(${lidAngle} 0 -320)`}><rect x="-260" y="-374" width="520" height="108" rx="36" fill="#8a4b12"/><path d="M-220 -344H220" stroke="#e8b56a" strokeWidth="10" strokeLinecap="round" opacity=".8"/></g>
  <rect x="-152" y="-24" width="304" height="216" rx="30" fill="#fff8e6"/>
  <text x="0" y="88" textAnchor="middle" fontSize="98" fontWeight="900" fill="#33200c">NZ</text>
  <text x="0" y="152" textAnchor="middle" fontSize="44" fontWeight="800" fill="#b96a00">POTE</text></g>);

const ramp=(f:number,ins:number[],outs:number[],smooth=true)=>interpolate(f,ins,outs,{extrapolateLeft:'clamp',extrapolateRight:'clamp',...(smooth?{easing:Easing.bezier(.22,.61,.36,1)}:{})});
const Shelf:React.FC<{f:number;shot:number}>=({f,shot})=>{
 const x=shot===0?ramp(f,[0,58,82],[280,660,710]):shot===1?ramp(f,[0,16,32,65],[710,746,718,700]):ramp(f,[0,76],[700,560],false);
 const angle=shot===0?ramp(f,[0,65,89],[0,-8,13]):shot===1?ramp(f,[0,15,34,61,89],[13,21,-8,3,0]):ramp(f,[0,19,42],[0,-4,0]);
 const lift=shot===0?0:shot===1?ramp(f,[0,18,30,55,68,89],[0,70,220,115,22,0],false):0;
 const lidAngle=shot===1?ramp(f,[0,22,56,89],[0,-18,9,0]):0;
 const zoom=shot===0?ramp(f,[0,89],[1,1.03]):shot===1?ramp(f,[0,89],[.98,1.02],false):ramp(f,[0,89],[1.04,.98],false);
 const txt=shot===0?['O pote foi','LONGE DEMAIS']:shot===1?['A tampa','DECOLOU']:['Por pouco!','SALVO'];
 return <AbsoluteFill style={{background:'#17354a'}}><svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{fontFamily:'system-ui,sans-serif'}}>
  <defs><linearGradient id="wall" x2="0" y2="1"><stop stopColor="#88a8b6"/><stop offset=".8" stopColor="#203e51"/><stop offset="1" stopColor="#122b3b"/></linearGradient><linearGradient id="wood" x2="0" y2="1"><stop stopColor="#d59e61"/><stop offset="1" stopColor="#805336"/></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#wall)"/>
  <g opacity=".27" transform={`translate(${-f*.18} 0)`}><rect x="70" y="210" rx="40" width="520" height="580" fill="#eef6cf"/><path d="M330 210V790M70 490H590" stroke="#466f7e" strokeWidth="26"/><rect x="720" y="215" width="250" height="600" rx="32" fill="#456377"/></g>
  <g transform={`translate(${shot===1?500:540} 960) scale(${zoom}) translate(-540 -960)`}>
    <path d="M0 1250H874L960 1310H0Z" fill="url(#wood)" stroke="#543924" strokeWidth="5"/><path d="M0 1310H960V1410H0Z" fill="#684229"/><path d="M960 1310L874 1250V1350L960 1410Z" fill="#41291e"/>
    {[0,1,2,3].map(i=><path key={i} d={`M${i*250-100} 1265q140 12 210 5`} stroke="#89582f" strokeWidth="6" opacity=".45" fill="none"/>)}
    <ellipse cx={x} cy="1260" rx={190-Math.abs(angle)*2} ry="28" fill="#2d251f" opacity=".42"/>
    <g transform={`translate(${x} 1250) rotate(${angle}) translate(${-x} -1250)`}><Jar x={x} y={952} s={.82} t={(shot*90+f)/30} fill={.56} lid={lift} lidAngle={lidAngle}/></g>
    {shot===2&&<g transform={`translate(${ramp(f,[0,43],[940,825])} 1230)`}><rect x="-32" y="-100" width="64" height="120" rx="6" fill="#bd8446" stroke="#593e28" strokeWidth="6"/><path d="M-20 -84V4M0 -84V4M20 -84V4" stroke="#e4bd7c" strokeWidth="5"/></g>}
  </g>
  <rect x="65" y="280" width="268" height="68" rx="18" fill="#142f41e6"/><text x="199" y="328" fontSize="32" fill="#e8efdb" textAnchor="middle" fontWeight="800">PLANO {shot+1}/3</text>
  <rect x="75" y="1480" width="930" height="190" rx="38" fill="#122936d9"/><text x="540" y="1550" textAnchor="middle" fill="#f3f3ef" fontSize="62" fontWeight="800">{txt[0]}</text><text x="540" y="1635" textAnchor="middle" fill="#ffd64a" fontSize="75" fontWeight="900">{txt[1]}</text></svg></AbsoluteFill>;
};
const Shot:React.FC<{shot:number}>=({shot})=>{const f=useCurrentFrame();return <Shelf f={f} shot={shot}/>};
export const NzJar:React.FC=()=> <AbsoluteFill>{[0,1,2].map(i=><Sequence key={i} from={i*90} durationInFrames={90}><Shot shot={i}/></Sequence>)}</AbsoluteFill>;
