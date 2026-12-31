// NZ motion-design proof V4. Keep original Jar SVG, palette and three shots.
// The pose is now driven by a single deterministic trajectory, shared by all shots.
import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {motion,SCALE,BASE,BODY_Y,LID_HALF,ballRadius,RELEASE,LAND,STOP_X} from './JarMotion';

const lerp=(a:number,b:number,p:number)=>a+(b-a)*p;
const rnd=(i:number)=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const Jar:React.FC<{x:number;y:number;s?:number;fill:number;t:number;slosh:number}> = ({x,y,s=1,fill,t,slosh})=>{
 const level=lerp(220,-120,fill);
 return <g transform={`translate(${x} ${y}) scale(${s})`}>
  <rect x="-238" y="-288" width="476" height="636" rx="72" fill="url(#glass)" opacity=".84"/>
  <g clipPath="url(#jarClip)">
   <path d={`M-238 348 L-238 ${level-slosh} Q-100 ${level-22-slosh*.5} 0 ${level+4} Q100 ${level+25+slosh*.5} 238 ${level+slosh} L238 348 Z`} fill="url(#honey)"/>
   <path d={`M-238 ${level-slosh} Q-100 ${level-22-slosh*.5} 0 ${level+4} Q100 ${level+25+slosh*.5} 238 ${level+slosh}`} fill="none" stroke="#ffe0a0" strokeWidth="8" opacity=".72"/>
   {Array.from({length:12},(_,i)=>{const by=320-((t*(30+rnd(i)*40)+rnd(i*9)*520)%520);
     return by>level+Math.abs(slosh)+22?<circle key={i} cx={-190+rnd(i*3)*380} cy={by} r={5+rnd(i*5)*9} fill="#fff3c4" opacity=".48"/>:null;})}
   <ellipse cx="100" cy="328" rx="174" ry="38" fill="#c67819" opacity=".28"/>
   <rect x="-196" y="-250" width="54" height="540" rx="27" fill="#fff" opacity=".36"/>
   <path d="M195 -236V282" stroke="#adc3be" strokeWidth="18" strokeLinecap="round" opacity=".4"/>
  </g>
  <rect x="-238" y="-288" width="476" height="636" rx="72" fill="none" stroke="#7a3c00" strokeWidth="9" opacity=".62"/>
  <path d="M-198 -283H198" stroke="#f6eebf" strokeWidth="13" strokeLinecap="round" opacity=".63"/>
  <path d="M-152 184H152" stroke="#5d3017" strokeWidth="12" opacity=".15"/>
  <rect x="-152" y="-24" width="304" height="216" rx="30" fill="#fff8e6"/>
  <rect x="-143" y="-15" width="286" height="198" rx="24" fill="none" stroke="#d7c6a8" strokeWidth="3"/>
  <text x="0" y="88" textAnchor="middle" fontSize="98" fontWeight="900" fill="#33200c">NZ</text>
  <text x="0" y="152" textAnchor="middle" fontSize="44" fontWeight="800" fill="#b96a00">POTE</text>
 </g>;
};
const Lid:React.FC<{x:number;y:number;a:number}>=({x,y,a})=><g transform={`translate(${x} ${y}) rotate(${a}) scale(${SCALE})`}>
 <rect x="-260" y="-54" width="520" height="108" rx="36" fill="url(#lidMetal)" stroke="#582b0e" strokeWidth="5"/>
 <path d="M-220 -24H220" stroke="#e8b56a" strokeWidth="10" strokeLinecap="round" opacity=".8"/>
 <path d="M-222 33H222" stroke="#512c13" strokeWidth="9" strokeLinecap="round" opacity=".59"/>
 {[...Array(13)].map((_,i)=><path key={i} d={`M${-192+i*32} -9V25`} stroke="#a3652b" strokeWidth="4" opacity=".55"/>)}
 </g>;
const Ball:React.FC<{x:number;angle:number;compression:number}>=({x,angle,compression})=>{
 const sx=1-compression/ballRadius,sy=1+compression/ballRadius*.30;
 return <g transform={`translate(${x} ${BASE-ballRadius*sy}) scale(${sx} ${sy})`}>
 <circle r={ballRadius} fill="url(#ballGrad)" stroke="#692b20" strokeWidth="5"/>
 <g transform={`rotate(${angle})`} clipPath="url(#ballClip)">
  <path d="M-66 -28Q0 -7 66 -28M-66 28Q0 7 66 28M0 -60V60" stroke="#f5b27d" strokeWidth="6" fill="none" opacity=".74"/>
 </g>
 <ellipse cx="-18" cy="-23" rx="18" ry="11" fill="#fff2c8" opacity=".52" transform="rotate(-32)"/>
 </g>;
};
const Shelf:React.FC<{f:number;shot:number}>=({f,shot})=>{
 const g=shot*90+f, m=motion(g);
 const txt=shot===0?['Uma bola','BATEU NO POTE']:shot===1?['A tampa','DECOLOU']:['O calço segurou','POTE SALVO'];
 const lift=m.lidLift, lidGround=g>=LAND;
 const shadowX=m.shadowX+Math.min(m.jarLift*.18,12), contactOpacity=.44*Math.exp(-Math.max(0,BASE-m.contactY)/28);
 const lightT=(m.focusX-540)*.18;
 return <AbsoluteFill style={{background:'#17354a'}}><svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{fontFamily:'system-ui,sans-serif'}}>
 <defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#88a8b6"/><stop offset=".62" stopColor="#31556b"/><stop offset="1" stopColor="#122b3b"/></linearGradient>
  <radialGradient id="windowGlow"><stop stopColor="#e6e6b9" stopOpacity=".42"/><stop offset="1" stopColor="#a6b3a5" stopOpacity="0"/></radialGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e5ba83"/><stop offset=".56" stopColor="#b78653"/><stop offset="1" stopColor="#805336"/></linearGradient>
  <linearGradient id="woodFront" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#9d663f"/><stop offset="1" stopColor="#482c23"/></linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#c7d8c0" stopOpacity=".5"/><stop offset=".5" stopColor="#e8eee0" stopOpacity=".32"/><stop offset="1" stopColor="#aab5a4" stopOpacity=".67"/></linearGradient>
  <linearGradient id="honey" x1="0" y1="0" x2=".75" y2="1"><stop stopColor="#ffc657"/><stop offset=".46" stopColor="#f59e0b"/><stop offset="1" stopColor="#d37b13"/></linearGradient>
  <linearGradient id="lidMetal" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#bc7936"/><stop offset=".4" stopColor="#9a521c"/><stop offset="1" stopColor="#71390c"/></linearGradient>
  <radialGradient id="ballGrad" cx=".32" cy=".27" r=".86"><stop stopColor="#efab6c"/><stop offset=".55" stopColor="#c85c35"/><stop offset="1" stopColor="#783923"/></radialGradient>
  <clipPath id="jarClip"><rect x="-238" y="-288" width="476" height="636" rx="72"/></clipPath><clipPath id="ballClip"><circle r={ballRadius}/></clipPath>
  <filter id="softShadow" x="-.35" y="-.9" width="1.7" height="2.8"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="backBlur"><feGaussianBlur stdDeviation="4"/></filter>
 </defs>
 <rect width="1080" height="1920" fill="url(#wall)"/>
 <g opacity=".28" transform={`translate(${-lightT} 0)`} filter="url(#backBlur)">
  <rect x="62" y="218" rx="38" width="530" height="602" fill="#eef6cf"/>
  <path d="M327 218V820M62 519H592" stroke="#466f7e" strokeWidth="26"/>
  <rect x="70" y="228" width="515" height="586" rx="35" stroke="#294557" strokeWidth="13" fill="none"/>
  <path d="M30 820H640" stroke="#142d3c" strokeWidth="16" strokeLinecap="round"/>
  <rect x="734" y="236" width="248" height="616" rx="28" fill="#234655"/>
  <path d="M720 434H1000M720 653H1000" stroke="#183342" strokeWidth="18"/>
  <rect x="775" y="326" width="59" height="101" rx="18" fill="#a0b0a2"/><rect x="850" y="352" width="70" height="75" rx="10" fill="#bb9970"/>
  <rect x="800" y="559" width="70" height="86" rx="9" fill="#bd9161"/><rect x="898" y="581" width="56" height="70" rx="13" fill="#53828b"/>
 </g>
 <ellipse cx="390" cy="720" rx="720" ry="910" fill="url(#windowGlow)"/>
 <g transform={`translate(540 960) scale(${m.zoom}) translate(${-m.focusX} -960)`}>
  <path d="M-260 1232H978L1065 1310H-260Z" fill="url(#wood)" stroke="#543924" strokeWidth="5"/>
  <path d="M-260 1310H1065V1410H-260Z" fill="url(#woodFront)"/>
  <path d="M1065 1310L978 1232V1330L1065 1410Z" fill="#41291e"/>
  <path d="M-200 1305H1040" stroke="#f1c18a" strokeOpacity=".47" strokeWidth="5"/>
  {[0,1,2,3,4].map(i=><path key={i} d={`M${i*250-120} 1275q140 12 210 5`} stroke="#89582f" strokeWidth="6" opacity=".38" fill="none"/>)}
  <ellipse cx={shadowX} cy="1254" rx={179+Math.min(28,m.jarLift*.30)} ry={17+Math.min(12,m.jarLift*.15)} fill="#39241c" opacity={.40*Math.exp(-m.jarLift/160)} filter="url(#softShadow)"/>
  <ellipse cx={m.contactX} cy="1251" rx={Math.abs(m.angle)>4?34:76} ry="7" fill="#302017" opacity={contactOpacity}/>
  {g>=RELEASE&&<><ellipse cx={m.lidX+Math.min(lift*.09,44)} cy="1255" rx={170+Math.min(64,lift*.13)} ry={15+Math.min(lift*.026,14)} fill="#412c23" opacity={.35*Math.exp(-lift/530)} filter="url(#softShadow)"/>
   {lidGround&&<ellipse cx={m.lidX} cy="1252" rx={LID_HALF*.7} ry="7" fill="#382217" opacity={.35*Math.exp(-lift/9)}/>}</>}
  <ellipse cx={STOP_X+25} cy="1255" rx="50" ry="16" fill="#3e271b" opacity=".44" filter="url(#softShadow)"/>
  <g transform={`translate(${STOP_X} ${BASE})`}>
   <path d="M0 -78L15 -94H62L46 -78Z" fill="#e5bf81" stroke="#805535" strokeWidth="3"/>
   <rect x="0" y="-78" width="46" height="78" rx="7" fill="#bd8446" stroke="#593e28" strokeWidth="5"/>
   <path d="M46 -78L62 -94V-12L46 0Z" fill="#916033" stroke="#593e28" strokeWidth="3"/>
   <path d="M12 -63V-11M24 -60V-9M35 -67V-11" stroke="#e4bd7c" strokeWidth="4" opacity=".76"/>
  </g>
  {m.ballX+ballRadius>0&&<><ellipse cx={m.ballX} cy="1254" rx={55-m.ballCompression} ry="11" fill="#39241c" opacity=".4" filter="url(#softShadow)"/><Ball x={m.ballX} angle={m.ballAngle} compression={m.ballCompression}/></>}
  <g transform={`rotate(${m.angle} ${m.pivot.x} ${m.pivot.y})`}><Jar x={m.jarX} y={BODY_Y} s={SCALE} t={g/30} fill={.56} slosh={m.slosh}/></g>
  <Lid x={m.lidX} y={m.lidY} a={m.lidAngle}/>
 </g>
 <rect x="65" y="278" width="244" height="68" rx="18" fill="#142f41e6"/>
 <text x="187" y="326" fontSize="32" fill="#e8efdb" textAnchor="middle" fontWeight="800">PLANO {shot+1}/3</text>
 <rect x="75" y="1366" width="930" height="156" rx="32" fill="#122936e8"/>
 <text x="540" y="1426" textAnchor="middle" fill="#f3f3ef" fontSize="54" fontWeight="800">{txt[0]}</text>
 <text x="540" y="1491" textAnchor="middle" fill="#ffd64a" fontSize="67" fontWeight="900">{txt[1]}</text>
 </svg></AbsoluteFill>;
};
const Shot:React.FC<{shot:number}>=({shot})=>{const f=useCurrentFrame();return <Shelf f={f} shot={shot}/>};
export const NzJar:React.FC=()=> <AbsoluteFill>{[0,1,2].map(i=><Sequence key={i} from={i*90} durationInFrames={90}><Shot shot={i}/></Sequence>)}</AbsoluteFill>;
