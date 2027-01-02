 // Closed timing/pointer route based on recovered native UI state logic.
 const down=[.08,3.36,6.08],up=[3.02,5.67,6.2],C=NZ_UI_CONFIG,
   slidePhase=C.sequence==='drag-adjust-assemble'?1:0,dragPhase=1-slidePhase,
   startSlide=C.reverse?592:128,endSlide=C.reverse?128:592,
   source=C.reverse?500:195,target=C.reverse?195:500;
 function state(raw){
  const z=clamp(raw/9)*9;
  const prog=i=>clamp((z-down[i])/(up[i]-down[i]));
  const adjust=prog(slidePhase),drag=prog(dragPhase),slider=C.reverse?1-adjust:adjust,
        tileX=mix(source,target,drag),tileY=825-120*Math.sin(drag*Math.PI);
  const from=i=>i===2?[360,985]:i===slidePhase?[startSlide,690]:[source,825];
  const to=i=>i===2?[360,985]:i===slidePhase?[endSlide,690]:[target,825];
  const at=i=>i===slidePhase?[128+464*slider,690]:i===dragPhase?[tileX,tileY]:[360,985];
  let xy=from(0);
  if(z<down[0]){const p=z/down[0];xy=[mix(xy[0]+(C.reverse?12:-12),xy[0],p),mix(xy[1]+20,xy[1],p)]}
  else if(z<up[0])xy=at(0);
  else if(z<down[1]){const v=smooth((z-up[0])/(down[1]-up[0]));xy=to(0).map((x,i)=>mix(x,from(1)[i],v))}
  else if(z<up[1])xy=at(1);
  else if(z<down[2]){const v=smooth((z-up[1])/(down[2]-up[1]));xy=to(1).map((x,i)=>mix(x,from(2)[i],v))}
  else if(z<up[2])xy=at(2);
  else{const p=clamp((z-up[2])/(9-up[2]));xy=[360+245*p,985+145*p]}
  const isDown=down.some((a,i)=>z>=a&&z<up[i]),dropped=z>=up[dragPhase],adjusted=z>=up[slidePhase],run=dropped&&adjusted&&z>=down[2],p=run?clamp((z-down[2])/(8.98-down[2])):0;
  const action=isDown?(z>=down[2]?'assemble':z>=down[dragPhase]&&z<up[dragPhase]?'drag':'adjust'):'none';
  return{z,x:xy[0],y:xy[1],isDown,slider,adjust,hue:198+145*slider,drag,tileX,tileY,dropped,adjusted,run,p,done:run&&p>=1,action,sequence:C.sequence};
 }
