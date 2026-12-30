// Uma instância do mesmo adaptador por peça. O JSON escolhe o elenco e a montagem.
import {stage,props,effect} from './arte.js';
import {follow,bounce} from './nz-motion.mjs';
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
function ator(S,item){
  const base=cast[item.id];
  if(!base)throw Error('Ficha ausente');
  const {id,x=0,turn=0,pose='down',expr='neutral',gaze,escala=1,objeto}=item;
  const A=S.char({...base,x,y:0,turn,pose,expr,gaze,headScale:2.04,scale:escala,
    poseOpts:item.opcoes||{},mouthSize:.8,blush:.13});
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
  if(objeto)A.hold(props[objeto],{name:objeto,grip:'wrap',angle:item.angulo??-90});
  if(item.reduzir)S.every(t=>{
    const [start,d,to]=item.reduzir;
    A.scale=follow(t,start,d,escala,to)+bounce(t,start+d,.045,3)
  });
  // Sombra no piso acompanha o centro real e a mudança de escala.
  S.draw((c,t)=>{
    const f=A.frame(t);
    c.save();c.globalAlpha=.46;c.fillStyle='#1d1532';
    c.fill(core.ellipse(A.x+f.mx,A.y+f.my,32*A.scale,5*A.scale).p);c.restore();
  },{depth:.999});
  return A
}
for(const p of plan.planos){
  scenes[p.id]=S=>{
    S.look(p.look);stage(S,p);
    const people=p.atores.map(a=>ator(S,a));
    if(p.fala){
      const i=p.atores.findIndex(a=>a.id===p.fala);
      for(const [start,end] of p.boca||[])people[i].talk(start,end)
    }
    if(p.camera.seguir){
      const hero=p.atores[0];
      const [t0,,x,d]=hero.atuacao.find(e=>['andar','correr'].includes(e[1]));
      S.cam.move({from:{x:hero.x+3,y:-64,h:291},to:{x:x+4,y:-63,h:284},t0,t1:t0+d});
    }else if(p.camera.detalhe){
      const [x,y]=people[0].headPos();
      const margin=cast[p.atores[0].id].hat?42:0;
      S.cam.move({from:{x,y:y+30,h:216+margin},to:{x,y:y+21,h:172+margin}});
    }else if(p.camera.voo){
      S.cam.move({from:{x:0,y:-82,h:277,rot:-2},to:{x:2,y:-46,h:434,rot:2}});
    }else if(p.camera.caixa){
      S.cam.frame([p.camera.caixa],{shot:'fs',fill:.56,move:p.camera.move,amt:.1});
      S.subject(p.camera.caixa,{name:p.id})
    } else S.cam.frame(people,{shot:p.camera.plano,move:p.camera.move,amt:p.camera.forca??.065});
    if(p.tremor)S.cam.shake(p.tremor);
    effect(S,p);S.captions({hide:true});
    S.layer(3,(c,t)=>{
      if(p.nivel){
        const n=Math.round(follow(t,.19,.8,p.nivel[0],p.nivel[1]??p.nivel[0]));
        textLine(c,['NICK','NV',String(n)],H*.107,58,2);
      }
      if(p.escolha){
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
