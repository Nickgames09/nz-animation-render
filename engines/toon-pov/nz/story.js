// Uma instância do mesmo adaptador por peça. O JSON escolhe o elenco e a montagem.
import {stage,props,effect} from './arte.js';
import {drawRpgUI} from './rpg-ui.mjs';
import {leverBody,leverCamera,drawLeverHud,nickAnchorLayout} from './lever.mjs';
import {orientationOptions} from './orientation.mjs';
import * as orientationPolicy from './orientation-policy.mjs';
const {ALLOW_REAR,ALLOW_CAPTION_ANCHOR=false,ALLOW_CAMERA_MOTION=false,ALLOW_CAMERA_FOLLOW=false,ALLOW_LONG_CALIBRATION=false}=orientationPolicy;
import {follow,bounce} from './nz-motion.mjs';
import {blocking,framing,sceneObject,propGrip,propPose} from './direction.mjs';
const {scenes,W,H,core}=TOON;
const read=async name=>(await fetch('/piece/'+name+'.json')).json();
const [cast,plan]=await Promise.all([read('elenco'),read('roteiro')]);
function textLine(c,words,y,size,highlight,center=W*.47){
  c.save();
  c.font=size+'px ToonHead';c.textBaseline='middle';c.lineJoin='round';
  const widths=words.map(s=>c.measureText(s).width);
  const gap=size*.25,w=widths.reduce((a,b)=>a+b,0)+gap*(words.length-1);
  const fit=Math.min(1,W*.775/w);
  if(size*fit<56)throw Error('Dividir legenda: '+words.join(' '));
  c.translate(center,y);c.scale(fit,fit);let x=-w/2;
  words.forEach((s,i)=>{
    c.strokeStyle='#18152d';c.lineWidth=10;c.strokeText(s,x,0);
    c.fillStyle=i===highlight?'#ffda47':'#fffaf1';c.fillText(s,x,0);
    x+=gap+widths[i]
  });
  c.restore()
}
// Optional trusted proof only. No arbitrary positions, no silent fallback.
const hasCaptionAnchor=p=>Object.hasOwn(p,'legenda_ancora');
function captionAnchorY(p,allowed){
  if(!hasCaptionAnchor(p))return null;
  const ok=(x,m)=>{if(!x)throw Error(p.id+': '+m)};
  ok(allowed===true&&(plan.perfil==='orientacao-neutra-nick-v1'||(ALLOW_LONG_CALIBRATION===true&&plan.perfil==='calibracao-tecnica-nick-60-v1'))&&plan.tipo==='prova','legenda ancorada aguarda QA');
  ok(['inferior','superior'].includes(p.legenda_ancora),'âncora de legenda inválida');
  ok(Object.keys(p).every(k=>['id','frames','acao','fundo','look','camera','texto','destaque','atores','legenda_ancora'].includes(k))&&p.fundo==='bosque'&&!sceneObject(p),'camada não registrada para legenda');
  ok(p.atores.length===1&&p.atores[0].id==='nick'&&Object.hasOwn(p.atores[0],'orientacao')&&Object.keys(p.atores[0]).every(k=>['id','orientacao','x','pose','expr','atuacao','escala','olhar','turn','gaze','opcoes'].includes(k)),'elenco não registrado para legenda');
  if(Object.hasOwn(p.camera,'seguir')){
    const a=p.atores[0],ev=a.atuacao||[],step=ev[0];
    ok(ALLOW_CAMERA_FOLLOW===true&&ALLOW_CAMERA_MOTION===true&&p.camera.seguir===true&&p.camera.plano==='fs'&&p.camera.forca===0&&p.frames===75&&a.orientacao==='costas-3-4-direita'&&Number.isFinite(a.x)&&(a.escala??1)===1&&ev.length===1&&step.length===4&&step[0]===.1&&step[1]==='andar'&&step[2]===a.x+30&&step[3]===2,'seguimento traseiro não registrado');
  }
  ok(Object.keys(p.camera).every(k=>['plano','move','forca','fill','seguir'].includes(k))&&['ws','ms','fs'].includes(p.camera.plano)&&p.camera.move==='in'&&(p.camera.forca===0||(ALLOW_CAMERA_MOTION===true&&p.camera.plano==='ws'&&p.camera.forca===.08)),'câmera não registrada para legenda');
  return H*(p.legenda_ancora==='superior'?.105:.770);
}
function captionInkRect(c,words,y){
  c.font='74px ToonHead';c.textBaseline='middle';c.textAlign='left';c.direction='ltr';
  const metrics=words.map(s=>c.measureText(s)),keys=['width','actualBoundingBoxLeft','actualBoundingBoxRight','actualBoundingBoxAscent','actualBoundingBoxDescent'];
  if(!metrics.every(m=>keys.every(k=>Number.isFinite(m[k]))&&m.width>0&&m.actualBoundingBoxRight+m.actualBoundingBoxLeft>0&&m.actualBoundingBoxAscent+m.actualBoundingBoxDescent>0))throw Error('Métrica real ToonHead ausente');
  const gap=74*.25,w=metrics.reduce((sum,m)=>sum+m.width,0)+gap*(metrics.length-1),fit=Math.min(1,W*.775/w);
  if(74*fit<56)throw Error('Dividir legenda: '+words.join(' '));
  let x=-w/2,loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
  for(const m of metrics){loX=Math.min(loX,x-m.actualBoundingBoxLeft);hiX=Math.max(hiX,x+m.actualBoundingBoxRight);loY=Math.min(loY,-m.actualBoundingBoxAscent);hiY=Math.max(hiY,m.actualBoundingBoxDescent);x+=m.width+gap}
  const pad=5*fit+2,center=W*.47;
  return [center+fit*loX-pad,y+fit*loY-pad,center+fit*hiX+pad,y+fit*hiY+pad];
}
function captionClearance(a,b){return Math.max(b[0]-a[2],a[0]-b[2],b[1]-a[3],a[1]-b[3])}
function captionAnchorPreflight(S,p,actor,y){
  if(y===null)return;
  if(W!==1080||H!==1920||!Number.isInteger(p.frames)||p.frames<=0||Math.abs(S.dur-p.frames/30)>1e-6||!actor.isActor||actor.pov||typeof S.bounds!=='function')throw Error(p.id+': medição nativa indisponível');
  if(!Array.from(document.fonts).some(f=>f.family==='ToonHead'&&f.status==='loaded'))throw Error(p.id+': fonte ToonHead não carregada');
  const c=document.createElement('canvas').getContext('2d');
  if(!c)throw Error(p.id+': Canvas de métrica indisponível');
  const words=p.texto.toLocaleUpperCase('pt-BR').split(' ');
  c.font='74px ToonHead';c.textBaseline='middle';c.textAlign='left';c.direction='ltr';
  const metrics=words.map(word=>{const m=c.measureText(word);return {word,width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}});
  const measuredW=metrics.reduce((sum,m)=>sum+m.width,0)+74*.25*(metrics.length-1),fit=Math.min(1,W*.775/measuredW);
  const options=['inferior','superior'].map(anchor=>{
    const cy=H*(anchor==='superior'?.105:.770),cap=captionInkRect(c,words,cy);
    const xLimit=W*(cap[3]>H*.45?.86:.94),safeMargins={left:cap[0]-W*.06,right:xLimit-cap[2],top:cap[1]-H*.08,bottom:H*.8-cap[3]};
    return {anchor,cy,cap,safeMargins,inside:Object.values(safeMargins).every(v=>v>=0),frames:0,below30:0,firstFailure:null,minActor:null,minHUD:null,worst:null,best:null,first:null};
  });
  const chosen=options.find(o=>o.anchor===p.legenda_ancora);
  if(!chosen||y!==chosen.cy)throw Error(p.id+': âncora diagnóstica incompatível');
  let occupied=null;
  const union=(a,b)=>a?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:b.slice();
  for(let n=0;n<p.frames;n++){
    const t=n/30,cam=S.cam.get(t),b=S.bounds(actor,t);
    if(!cam||![cam.x,cam.y,cam.h,cam.rot??0].every(Number.isFinite)||cam.h<=0||cam.rot||!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[2]<=b[0]||b[3]<=b[1])throw Error(p.id+': geometria nativa inválida no quadro '+n);
    // Native raster bounds are measured in a 384px scratch surface; protect a further 10 screen px.
    const box=[(b[0]-cam.x)*H/cam.h+W/2-10,(b[1]-cam.y)*H/cam.h+H/2-10,(b[2]-cam.x)*H/cam.h+W/2+10,(b[3]-cam.y)*H/cam.h+H/2+10];
    const hb=actor.headBox(t),tag=nickAnchorLayout({...hb,x0:hb.x0-3,x1:hb.x1+3,y0:hb.y0-3,y1:hb.y1+3},cam,W,H),r=[tag.x-2,tag.y-2,tag.x+tag.w+2,tag.y+tag.h+2];
    if(!r.every(Number.isFinite))throw Error(p.id+': HUD inválido no quadro '+n);
    occupied=union(union(occupied,box),r);
    for(const o of options){
      const actorClearance=captionClearance(o.cap,box),hudClearance=captionClearance(o.cap,r),clearance=Math.min(actorClearance,hudClearance);
      if(![actorClearance,hudClearance,clearance].every(Number.isFinite))throw Error(p.id+': distância inválida no quadro '+n);
      const row={n,camera:{x:cam.x,y:cam.y,h:cam.h,rot:cam.rot??0},worldActor:b,screenActorPadded:box,screenHUDPadded:r,actorClearance,hudClearance,clearance};
      o.frames++;
      if(n===0)o.first=row;
      if(!o.worst||clearance<o.worst.clearance)o.worst=row;
      if(!o.best||clearance>o.best.clearance)o.best=row;
      if(!o.minActor||actorClearance<o.minActor.actorClearance)o.minActor=row;
      if(!o.minHUD||hudClearance<o.minHUD.hudClearance)o.minHUD=row;
      if(clearance<30){o.below30++;if(!o.firstFailure)o.firstFailure=row}
    }
  }
  for(const o of options){
    const [x0,y0,x1,y1]=o.cap;
    const dx=[W*.06-x0,W*(o.anchor==='inferior'?.86:.94)-x1];
    const dy=o.anchor==='inferior'?[Math.max(H*.45-y0,occupied[3]+30-y0),H*.8-y1]:[H*.08-y0,Math.min(H*.45-y1,occupied[1]-30-y1)];
    o.conservativeShift={dx,dy,feasible:dx[0]<=dx[1]&&dy[0]<=dy[1]};
  }
  // Evidence only; never move, reselect, resize, or waive the requested caption.
  console.warn('NZ_CAPTION_DIAGNOSTIC '+JSON.stringify({shot:p.id,requested:chosen.anchor,frames:p.frames,minClearance:30,metrics,measuredW,fit,fontPx:74*fit,occupied,options}));
  if(!chosen.inside)throw Error(p.id+': legenda fora da área segura');
  if(chosen.frames!==p.frames||chosen.firstFailure)throw Error(p.id+': legenda sem 30px livres no quadro '+(chosen.firstFailure?.n??0));
}
function ator(S,item,leverPhase=false,p={}){
  const lever=!!leverPhase;
  item=propPose(item);
  const base=cast[item.id];
  if(!base)throw Error('Ficha ausente');
  const {id,x=0,turn=0,pose='down',expr='neutral',gaze,escala=1,objeto}=item;
  const namedNick=id==='nick'&&Object.hasOwn(item,'orientacao');
  const look=(lever||namedNick)&&id==='nick'?{...base,outfit:'farmerVest',colors:{...base.colors,vest:'#294f52',shoeColor:'#714936'}}:base;
  const native={...look,x,y:0,turn:leverPhase==='aproximar'?.9:turn,pose,expr,gaze,headScale:lever||namedNick?1.24:2.04,scale:escala,
    poseOpts:item.opcoes||{},mouthSize:.8,blush:.13,...(lever?{idle:leverPhase==='aproximar'?.12:0,spring:leverPhase==='aproximar'}:namedNick?{idle:.16,spring:false}:{})};
  const A=S.char(orientationOptions(item,p,native,ALLOW_REAR));
  for(const [at,key,value,d=.3,opts={}] of item.atuacao||[]){
    switch(key){
      case 'pose': A.pose(value,at,d,opts);break;
      case 'rosto': A.expr(value,at,d);break;
      case 'olhar': A.look(...value,at,d);break;
      case 'virar': A.turn(value,at,d);break;
      case 'cabeca': A.head(value,at,d);break;
      case 'postura':
        // Same pull beat: partial knee bend, returning at the original stand cue.
        // A slower native crouch blend prevents the fixed handle crossing Nick's face.
        A.stance(value,at,leverPhase==='puxar'&&value==='crouch'?4:d);break;
      case 'andar':case 'correr': A.move({to:[value,0],t0:at,t1:at+d,gait:key==='andar'?'walk':'run'});break;
      default: throw Error('Movimento desconhecido')
    }
  }
  if(leverPhase==='aproximar')A.turn(.52,1.55,.22);
  if(objeto)A.hold(props[objeto],propGrip(item));
  if(item.reduzir)S.every(t=>{
    const [start,d,to]=item.reduzir;
    A.scale=follow(t,start,d,escala,to)+bounce(t,start+d,.045,3)
  });
  // Sombra no piso acompanha o centro real e a mudança de escala.
  S.draw((c,t)=>{
    const f=A.frame(t);
    if(lever||namedNick){
      c.save();c.translate(A.x+f.mx,A.y);c.scale(A.scale,A.scale*.21);
      const soft=c.createRadialGradient(0,0,3,0,0,38);
      soft.addColorStop(0,'rgba(26,34,27,.48)');soft.addColorStop(.55,'rgba(26,34,27,.24)');soft.addColorStop(1,'rgba(26,34,27,0)');
      c.fillStyle=soft;c.beginPath();c.ellipse(0,0,38,38,0,0,Math.PI*2);c.fill();c.restore();
      if(namedNick&&f.rearStride)for(const foot of Object.values(f.rearStride.feet))if(foot.planted){
        const px=A.x+f.mx+f.sway*.5+f.tremble*.6+foot.ank[0]*A.scale*(f.mirror?-1:1);
        c.save();c.fillStyle='rgba(26,34,27,.34)';c.fill(core.ellipse(px,A.y,7*A.scale,1.6*A.scale).p);c.restore();
      }
      return;
    }
    c.save();c.globalAlpha=.46;c.fillStyle='#1d1532';
    c.fill(core.ellipse(A.x+f.mx,A.y+f.my,32*A.scale,5*A.scale).p);c.restore();
  },{depth:.999});
  return A
}
for(const p of plan.planos){
  scenes[p.id]=S=>{
    const anchorY=captionAnchorY(p,ALLOW_CAPTION_ANCHOR);
    S.look(p.look);stage(S,p,plan.tipo==='episodio'||!!p.alavanca);
    const staged=blocking(p.atores,p.acao);
    const people=staged.map(a=>ator(S,a,p.alavanca||false,p));
    if(p.alavanca)leverBody(S,p,people[0]);
    if(p.queda)S.every(t=>{people[0].y=follow(t,0,S.dur*.82,-100,p.queda)+bounce(t,S.dur*.82,8,2.5)});
    const object=sceneObject(p);
    const subject=object?[...people,[object.x-23*object.escala,object.y-36*object.escala,object.x+23*object.escala,object.y+17*object.escala]]:people;
    if(p.fala){
      const i=p.atores.findIndex(a=>a.id===p.fala);
      for(const [start,end] of p.boca||[])people[i].talk(start,end)
    }
    if(p.alavanca){
      S.cam.fn(t=>leverCamera(p.alavanca,t,S.dur));
    }else if(p.queda){
      S.cam.fn(t=>({x:0,y:follow(t,0,S.dur*.82,-180,p.queda-75),h:267,rot:follow(t,0,S.dur,-4,3)}));
    } else if(ALLOW_CAMERA_FOLLOW===true&&hasCaptionAnchor(p)&&p.camera.seguir===true){
      // Native cached full-shot framing, then follow half the planted gait root to keep feet in safe area.
      S.cam.frame(subject,framing(p.camera,people.length));
      const fixed=S.cam.get(0),hero=people[0],start=hero.frame(0).mx,end=hero.frame(S.dur).mx;
      if(![start,end,fixed.x,fixed.y,fixed.h].every(Number.isFinite)||Math.abs(end-start-30)>1e-8||fixed.rot||fixed.h<=0)throw Error(p.id+': raiz de caminhada não registrada');
      const mid=(start+end)/2;
      S.cam.fn(t=>({...fixed,x:fixed.x+(hero.frame(t).mx-mid)*.5}));
    } else if(p.camera.seguir){
      const hero=staged[0];
      const [t0,,x,d]=hero.atuacao.find(e=>['andar','correr'].includes(e[1]));
      S.cam.move({from:{x:(hero.x??0)+3,y:-70,h:270,rot:-.4},to:{x:x+4,y:-68,h:262,rot:.4},t0,t1:t0+d});
    }else if(p.camera.detalhe){
      S.cam.frame(subject,framing(p.camera,people.length));
    }else if(p.camera.voo){
      S.cam.move({from:{x:0,y:-82,h:277,rot:-2},to:{x:2,y:-46,h:434,rot:2}});
    }else if(p.camera.caixa){
      S.cam.frame([p.camera.caixa],{shot:'fs',fill:.70,move:p.camera.move,amt:.13,rot:-.5,rotTo:.5});
      S.subject(p.camera.caixa,{name:p.id})
    } else S.cam.frame(subject,framing(p.camera,people.length));
    if(p.tremor)S.cam.shake(p.tremor);
    effect(S,p);S.captions({hide:true});
    if(anchorY!==null){S.cam.get(0);core.setLook(S.lookName,S.lookOver);try{captionAnchorPreflight(S,p,people[0],anchorY)}finally{core.setLook('day')}}
    S.layer(3,(c,t)=>{
      if(p.alavanca)drawLeverHud(c,t,S.dur,p.alavanca,W,H,people[0],leverCamera(p.alavanca,t,S.dur));
      else if(staged.length===1&&staged[0].id==='nick'&&Object.hasOwn(staged[0],'orientacao')){
        const hb=people[0].headBox(t);
        const tag=nickAnchorLayout({...hb,x0:hb.x0-3,x1:hb.x1+3,y0:hb.y0-3,y1:hb.y1+3},S.cam.get(t),W,H);
        c.save();c.strokeStyle='#95b195';c.fillStyle='#222e2bea';c.lineWidth=3;
        c.beginPath();c.roundRect(tag.x,tag.y,tag.w,tag.h,12);c.fill();c.stroke();
        c.textAlign='center';c.textBaseline='middle';c.font='43px ToonHead';c.fillStyle='#fff7da';
        c.fillText('NICK · NV.1',tag.x+tag.w/2,tag.y+tag.h/2,tag.w-14);c.restore();
      }
      if(p.rpg_ui)drawRpgUI(c,t,S.dur,p.rpg_ui,W,H,props);
      if(p.nivel && !p.rpg_ui){
        const n=Math.round(follow(t,.19,.8,p.nivel[0],p.nivel[1]??p.nivel[0]));
        const y=H*.084+14*bounce(t,1,1,2.7);
        c.save();c.fillStyle='#18152ddd';c.strokeStyle='#ffda47';c.lineWidth=6;
        c.beginPath();c.roundRect(W*.25,y-58,W*.44,116,33);c.fill();c.stroke();c.restore();
        textLine(c,['NÍVEL',String(n)],y,84,1,W*.47);
      }
      if(p.hud && !p.escolha && !p.rpg_ui){
        const y=H*(p.nivel ? .16 : .088);
        c.save();c.fillStyle='#18152ddd';c.beginPath();c.roundRect(W*.12,y-47,W*.70,94,24);c.fill();c.restore();
        textLine(c,p.hud,y,64,p.hud.length-1);
      }
      if(p.escolha && t>=(p.escolha_entrada??0)){
        textLine(c,['CLASSE','???'],H*.103,58,1);
        // Etiquetas para voto por comentário. Os dois lados recebem o mesmo peso.
        p.escolha.forEach((label,i)=>{
          const x=W*(i ? .663 : .277),y=H*.787+follow(t,0,.19,30,0);
          c.save();c.beginPath();c.roundRect(x-191,y-60,382,120,34);
          c.fillStyle=i?'#183559':'#542c40';c.strokeStyle=i?'#67fff2':'#ffd269';
          c.lineWidth=7;c.fill();c.stroke();
          c.fillStyle='#fffef1';c.font='58px ToonHead';c.textBaseline='middle';c.textAlign='center';
          c.fillText(label,x,y,344);c.restore()
        })
      }else if(p.texto && t>=(p.entrada??0) && t<(p.saida??S.dur)){
        // MS profile fills the lower frame; place this reserved proof caption
        // in its measured clean upper region, keeping the existing type and stroke.
        const captionY=anchorY??(ALLOW_REAR&&plan.perfil==='orientacao-neutra-nick-v1'&&p.id==='perfil_direito'&&p.camera.plano==='ms'?H*.105:H*.763);
        textLine(c,p.texto.toLocaleUpperCase('pt-BR').split(' '),captionY,74,p.destaque)
      }
    },{screen:true,post:true})
  }
}
