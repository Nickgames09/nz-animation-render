// NZ original sequence: Mars, polar ice, then Earth's orbit.
// Native STYLE KIT and fixed horizon retained; only narrative rhythm/path/title change.
const END=SPEC.lastCut,SHOTS=cutTimes(SPEC.worlds,END),travellerX=t=>SPEC.startX+SPEC.speed*t;
function renderAt(t){
 const f=Math.max(0,Math.min(Math.round(t*FPS),Math.round(DUR*FPS)-1));
 let i=SHOTS.length-1;while(i>0&&f<SHOTS[i].at)i--;
 const s=SHOTS[i],x=travellerX(f/FPS);
 shoot({world:s.name,t:(f-s.at)/FPS,x,frame:f});
 const on=smooth(END/FPS+.18,END/FPS+.55,f/FPS);
 title(SPEC.title,on);
 return {f,world:s.name,at:s.at,x,curve:[horizonY(0),horizonY(540),horizonY(1080)],title:on};
}
window.seek=renderAt;
window.addEventListener('hf-seek',(e)=>renderAt(e.detail.time));
renderAt(window.__hfThreeTime||0);
