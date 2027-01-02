
// Technical opt-in only; no change to leverBody or its historical props.
// In native wrap order this material is painted BEFORE the actual closed hands.
export function drawNeutralGripHandle(c,info,contact,drawHandle){
 const {span,unit,hand,grip}=info||{};
 if(typeof drawHandle!=='function')throw Error('Pintor nativo de calibração ausente');
 if(contact!==true&&contact!==false)throw Error('Contato de calibração inválido');
 if(hand!=='both'||grip!=='wrap'||!Number.isFinite(span)||Math.abs(span-18)>1e-6||!Number.isFinite(unit)||unit<.5||unit>2)throw Error('Pegada de calibração não registrada');
 drawHandle(c,span);
 if(!contact)return;
 // Clip exactly to the old wood stroke; ambient contact darkens the handle, not the skin or background.
 c.save();c.beginPath();c.roundRect(-span/2-5.5,-3,span+11,5,2.5);c.clip();
 for(const anchor of [-span/2,span/2]){
  const radius=6*unit,g=c.createRadialGradient(anchor,-.5,0,anchor,-.5,radius);
  g.addColorStop(0,'rgba(43,29,22,.55)');g.addColorStop(.55,'rgba(43,29,22,.34)');g.addColorStop(1,'rgba(43,29,22,0)');
  c.fillStyle=g;c.fillRect(anchor-radius,-3,radius*2,5);
 }
 c.restore();
}
