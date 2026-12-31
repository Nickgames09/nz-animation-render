// Uma instância do mesmo adaptador por peça. O JSON escolhe o elenco e a montagem.
import {stage,props,effect} from './arte.js';
import {cineCamera,cine25dProfile,cineTravel} from './cine25d.mjs';
import {drawRpgUI} from './rpg-ui.mjs';
import {leverBody,leverCamera,drawLeverHud} from './lever.mjs';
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
function ator(S,item,lever=false,cine=false){
  item=propPose(item);
  const base=cast[item.id];
  if(!base)throw Error('Ficha ausente');
  const {id,x=0,turn=0,pose='down',expr='neutral',gaze,escala=1,objeto}=item;
  const A=S.char({...base,x,y:0,turn,pose,expr,gaze,headScale:lever?1.52:cine?1.62:2.04,scale:escala,
    poseOpts:item.opcoes||{},mouthSize:.8,blush:.13,...(lever?{idle:.12}:cine?{idle:.09}:{})});
  for(const [at,key,value,d=.3,opts={}] of item.atuacao||[]){
    switch(key){
      case 'pose': A.pose(value,at,d,opts);break;
      case 'rosto': A.expr(value,at,d);break;
      case 'olhar': A.look(...value,at,d);break;
      case 'virar': A.turn(value,at,d);break;
      case 'cabeca': A.head(value,at,d);break;
      case 'postura': A.stance(value,at,d);break;
      case 'andar':case 'correr': A.move({to:[value,0],t0:at,t1:at+d,gait:key==='andar'?'walk':'run'});break;
      default: throw Error('Movimento desconhecido')
    }
  }
  if(objeto)A.hold(props[objeto],propGrip(item));
  if(item.reduzir)S.every(t=>{
    const [start,d,to]=item.reduzir;
    A.scale=follow(t,start,d,escala,to)+bounce(t,start+d,.045,3)
  });
  // Sombra no piso acompanha o centro real e a mudança de escala.
  S.draw((c,t)=>{
    const f=A.frame(t);
    c.save();c.globalAlpha=.46;c.fillStyle='#1d1532';
    if(cine){
      const x=A.x+f.mx, y=A.y+f.my+1, s=A.scale;
      c.globalAlpha=.24;c.fill(core.ellipse(x,y,33*s,6*s).p);
      c.globalAlpha=.40;
      for(let side of [-1,1]){
        const u=((f.phase/(2*Math.PI)+(side>0?.5:0))%1+1)%1;
        if(f.walk>.05 && u>=.60)continue;
        const shift=f.walk>.05?(.5-u/.6)*.6*f.cycleL*f.dirX*f.walk*f.wdir:0;
        const footX=x+(side*f.B.hw*.42*Math.cos(f.phi)+shift)*s;
        c.fill(core.ellipse(footX,y+1,9*s,2.8*s).p);
      }
    }else c.fill(core.ellipse(A.x+f.mx,A.y+f.my,32*A.scale,5*A.scale).p);
    c.restore();
  },{depth:.999});
  return A
}
for(const p of plan.planos){
  scenes[p.id]=S=>{
    const cine=plan.perfil===cine25dProfile;
    S.look(p.look);stage(S,p,plan.tipo==='episodio'||!!p.alavanca||cine);
    const staged=(cine&&p.cine25d===4)?cineTravel(p.atores):blocking(p.atores,p.acao);
    const people=staged.map(a=>ator(S,a,!!p.alavanca,cine));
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
    }else if(cine){
      S.cam.fn(t=>cineCamera(p.cine25d,t,S.dur));
    }else if(p.queda){
      S.cam.fn(t=>({x:0,y:follow(t,0,S.dur*.82,-180,p.queda-75),h:267,rot:follow(t,0,S.dur,-4,3)}));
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
    S.layer(3,(c,t)=>{
      if(p.alavanca)drawLeverHud(c,t,S.dur,p.alavanca,W,H);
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
        textLine(c,p.texto.toLocaleUpperCase('pt-BR').split(' '),H*.763,74,p.destaque)
      }
    },{screen:true,post:true})
  }
}
