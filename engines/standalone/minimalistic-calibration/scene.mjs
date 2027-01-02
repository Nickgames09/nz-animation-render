// MIT upstream's generic paused SVG/GSAP seek mechanism and monochrome marks.
// All geometry and mechanical motion below are new, not the old motivational stairs.
import {state,audit,FPS,N,DURATION,PRESETS} from './timeline.mjs';
const NS = 'http://www.w3.org/2000/svg';
const gsap = window.gsap;
const tl = gsap.timeline({ paused: true });
const profile=new URLSearchParams(location.search).get('profile');if(!PRESETS.includes(profile))throw Error('closed calibration');
const svg=document.getElementById('svg'),FG='#f4f4f4',SOFT='#bdbdbd';
function make(name,attrs,parent=svg){const x=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);parent.appendChild(x);return x;}
const base=make('line',{stroke:SOFT,'stroke-width':12,'stroke-linecap':'round'}),armA=make('line',{stroke:FG,'stroke-width':18,'stroke-linecap':'round'}),armB=make('line',{stroke:FG,'stroke-width':18,'stroke-linecap':'round'}),coupler=make('line',{stroke:FG,'stroke-width':16,'stroke-linecap':'round'});
const moving=make('g',{}),plate=make('rect',{fill:'#777',stroke:FG,'stroke-width':10,rx:6},moving),mark=make('circle',{r:31,fill:FG},moving);
const trimA=make('line',{stroke:SOFT,'stroke-width':6},moving),trimB=make('line',{stroke:SOFT,'stroke-width':6},moving);
const pivots=['A','B','C','D'].map(k=>[k,make('circle',{r:25,fill:'#111',stroke:FG,'stroke-width':7})]);
const clock={frame:0};let cur;
function line(el,a,b){el.setAttribute('x1',a[0]);el.setAttribute('y1',a[1]);el.setAttribute('x2',b[0]);el.setAttribute('y2',b[1]);}
function circle(el,p){el.setAttribute('cx',p[0]);el.setAttribute('cy',p[1]);}
function paint(){const nearest=Math.round(clock.frame),nativeFrame=Math.abs(clock.frame-nearest)<.0001?nearest:clock.frame;cur=state(nativeFrame/FPS,profile);line(base,cur.A,cur.B);line(armA,cur.A,cur.C);line(armB,cur.B,cur.D);line(coupler,cur.C,cur.D);for(const [k,v] of Object.entries(cur.plate))plate.setAttribute(k,v);circle(mark,cur.mark);
 const r=cur.plate;line(trimA,[r.x+26,r.y+31],[r.x+100,r.y+31]);line(trimB,[r.x+r.width-100,r.y+r.height-31],[r.x+r.width-26,r.y+r.height-31]);
 for(const [k,el] of pivots)circle(el,cur[k]);}
tl.to(clock,{frame:N,duration:DURATION,ease:'none',onUpdate:paint},0);
window.__timelines=window.__timelines||{};window.__timelines.main=tl;
function seek(t){tl.time(t,false);paint();}
function qa(){const get=(el,n)=>Number(el.getAttribute(n)),a=(el)=>[get(el,'x1'),get(el,'y1')],b=(el)=>[get(el,'x2'),get(el,'y2')],point=(el)=>[get(el,'cx'),get(el,'cy')],d=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
 const actual={A:a(armA),B:a(armB),C:b(armA),D:b(armB),plate:{x:get(plate,'x'),y:get(plate,'y'),width:get(plate,'width'),height:get(plate,'height')},mark:point(mark)};
 const p=audit(actual),jointGap=Math.max(d(a(base),actual.A),d(b(base),actual.B),d(a(coupler),actual.C),d(b(coupler),actual.D),...pivots.map(([k,e])=>d(point(e),actual[k])));
 const expectedGap=Math.max(...Object.keys(actual).filter(k=>k!=='plate').map(k=>d(actual[k],cur[k])),...Object.keys(actual.plate).map(k=>Math.abs(actual.plate[k]-cur.plate[k])));
 return{state:cur,...p,jointGap,expectedGap,actualClock:clock.frame,mark:[Math.round(actual.mark[0]*2/3),Math.round(actual.mark[1]*2/3)]};}
window.calibration={seek,qa,hide:v=>{moving.style.visibility=v?'hidden':'visible';}};
seek(0);window.__ready=true;
