// Interface diegética NZ em Canvas 2D, dirigida somente pelo JSON da cena.
// Todos os tempos são locais ao plano; desenho determinístico, sem áudio ou dependências.
const GOLD='#ffda75', INK='#171b30', WHITE='#f7f4dc', MUTE='#a8b7cf', TEAL='#52dfd3', VIOLET='#c49aff';
const CLASS={
  guerreiro:{name:'GUERREIRO',color:'#e7aa65',desc:'Armadura e espada'},
  mago:{name:'MAGO',color:'#b7a1ff',desc:'Túnica e cajado'},
  arqueiro:{name:'ARQUEIRO',color:'#84d5ad',desc:'Manto e arco'},
  ladino:{name:'LADINO',color:'#a1b0d1',desc:'Capuz e adagas'},
  curandeiro:{name:'CURANDEIRO',color:'#80e4dc',desc:'Veste e amuleto'},
  paladino:{name:'PALADINO',color:'#f0d18a',desc:'Armadura e escudo'},
  oculta:{name:'CLASSE OCULTA',color:'#c49aff',desc:'Equipamento secreto'}
};
const ITEMS={
  chave:'CHAVE',chave_roxa:'CHAVE ROXA',pocao:'POÇÃO',mapa:'MAPA',simbolo:'SÍMBOLO',luneta:'LUNETA',moeda:'MOEDA'
};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};

export function rpgUiLayout(kind,w,h,ui=null){
  // Dentro da área livre de controles do vídeo (x < 87%; legenda em y=76%).
  const panelH={ficha:.565,xp:.134,item:.116,inventario:.153,custo:.122,missao:.139}[kind];
  const height=kind==='ficha'&&ui?Math.min(h*panelH,(252+ui.classes.length*210)*w*.786/850):h*panelH;
  return {x:w*.075,y:h*.051,w:w*.786,h:height};
}

export function rpgUiFrame(ui,t,dur){
  if(!ui)return null;
  const start=ui.entrada??0,end=ui.saida??dur;
  if(t<start||t>=end)return null;
  const d=end-start,u=t-start,p=clamp(u/d);
  const fade=Math.min(smooth(u/.24),smooth((end-t)/.21));
  const pulse=.5+.5*Math.sin(u*6.2);
  const frame={fade,pulse,p,shift:(1-fade)*-15};
  if(ui.tipo==='ficha'){
    const candidates=ui.classes.filter(c=>c!==ui.selecionar);
    const scan=Math.floor(clamp(p/.52)*candidates.length);
    frame.selected=scan<candidates.length?candidates[scan]:ui.selecionar;
    const idx=ui.classes.indexOf(frame.selected);
    frame.index=idx;
  }
  if(ui.tipo==='xp'){
    const earned=Math.round(ui.ganho*smooth((p-.07)/.71));
    const total=ui.atual+earned;
    frame.level=ui.nivel+Math.floor(total/ui.meta);
    frame.xp=total%ui.meta;frame.gained=earned;
    frame.levelUp=frame.level>ui.nivel;
  }
  if(ui.tipo==='missao' && ui.meta!==undefined)frame.progress=ui.atual/ui.meta*smooth(p/.76);
  return frame;
}
function round(c,x,y,w,h,r,fill,stroke=null,line=3){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function txt(c,s,x,y,size,max,color=WHITE,align='left'){
  c.save();c.font='700 '+size+'px ToonHead, Arial, sans-serif';
  const width=c.measureText(s).width;
  if(width>max)c.font='700 '+Math.max(23,Math.floor(size*max/width))+'px ToonHead, Arial, sans-serif';
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  c.fillText(s,x,y,max);c.restore();
}
function poly(c,pts,fill,stroke=INK,line=3){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function line(c,pts,color,width=5){
  c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();c.restore();
}
function circle(c,x,y,r,fill,stroke=null,width=2){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function lock(c,x,y,s,color=VIOLET){
  c.save();c.translate(x,y);c.scale(s,s);
  c.beginPath();c.arc(0,-10,15,Math.PI,0);c.strokeStyle=color;c.lineWidth=7;c.stroke();
  round(c,-23,-9,46,34,8,color,INK,3);circle(c,0,6,4,INK);
  round(c,-2,7,4,8,1,INK);c.restore();
}
function star(c,x,y,r,color=GOLD){
  const pts=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4-Math.PI/2,rr=i%2?r*.34:r;return[x+Math.cos(a)*rr,y+Math.sin(a)*rr]});
  poly(c,pts,color,null);
}

// Pequenos figurinos originais desenhados por formas de Canvas, não imagens externas.
function wardrobe(c,kind,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  const col=CLASS[kind].color;
  if(kind==='oculta'){
    lock(c,0,0,1.55);c.restore();return;
  }
  // Ombros, corpo e capa formam a silhueta do traje.
  if(kind==='guerreiro'||kind==='paladino'){
    poly(c,[[-32,-19],[-13,-24],[13,-24],[33,-19],[40,1],[27,9],[22,36],[-22,36],[-27,9],[-40,1]],'#687991',INK,4);
    poly(c,[[-20,-18],[0,-9],[20,-18],[16,20],[0,30],[-16,20]],col,INK,3);
    line(c,[[-11,3],[0,9],[11,3]],'#fff4c8',4);
    poly(c,[[-19,-25],[-24,-43],[-12,-56],[12,-56],[24,-43],[19,-25]],'#b2bfcc',INK,4);
    round(c,-17,-43,34,10,3,INK);line(c,[[0,-55],[0,-44]],col,4);
    if(kind==='paladino'){
      poly(c,[[25,-8],[49,-8],[47,23],[37,35],[27,23]],col,INK,3);
      line(c,[[37,1],[37,24]],WHITE,4);line(c,[[29,11],[45,11]],WHITE,4);
    }else{
      line(c,[[36,25],[47,-39]],WHITE,7);line(c,[[31,13],[45,15]],col,5);
    }
  }else if(kind==='mago'){
    poly(c,[[-18,-21],[18,-21],[33,7],[20,15],[29,40],[-29,40],[-20,15],[-33,7]],'#7965b9',INK,4);
    poly(c,[[-18,-23],[0,-6],[18,-23],[7,18],[-7,18]],col,INK,3);
    poly(c,[[-35,-27],[36,-27],[10,-58],[0,-66],[-10,-43]],col,INK,4);
    line(c,[[-18,-34],[19,-34]],'#fff4c8',4);line(c,[[-15,19],[15,19]],GOLD,4);
    line(c,[[41,40],[41,-38]],'#c0a06c',6);circle(c,41,-44,10,TEAL,INK,3);star(c,41,-44,6,WHITE);
  }else if(kind==='arqueiro'||kind==='ladino'){
    poly(c,[[-24,-17],[24,-17],[35,5],[22,13],[18,40],[-18,40],[-22,13],[-35,5]],kind==='arqueiro'?'#456c56':'#425173',INK,4);
    poly(c,[[-24,-23],[-19,-45],[0,-59],[19,-45],[24,-23],[0,-9]],col,INK,4);
    poly(c,[[-13,-29],[0,-39],[13,-29],[0,-20]],'#34475c');
    line(c,[[-21,-15],[18,29]],'#d7aa71',5);
    if(kind==='arqueiro'){
      c.beginPath();c.arc(38,0,27,-Math.PI*.48,Math.PI*.48);c.strokeStyle=GOLD;c.lineWidth=5;c.stroke();
      line(c,[[40,-27],[40,27]],WHITE,2);line(c,[[30,2],[66,2]],WHITE,4);poly(c,[[66,2],[57,-3],[57,7]],WHITE,null);
    }else{
      line(c,[[34,31],[46,-20]],WHITE,6);line(c,[[29,11],[42,15]],GOLD,4);
    }
  }else{
    poly(c,[[-22,-18],[22,-18],[36,5],[24,14],[30,40],[-30,40],[-24,14],[-36,5]],'#c4e4db',INK,4);
    poly(c,[[-14,-18],[0,6],[14,-18],[11,36],[-11,36]],'#4da79f',INK,3);
    poly(c,[[-20,-22],[-22,-45],[0,-56],[22,-45],[20,-22],[0,-13]],col,INK,4);
    circle(c,0,6,11,GOLD,INK,3);star(c,0,6,7,WHITE);
  }
  c.restore();
}
function icon(c,props,kind,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);
  if(kind==='moeda'){
    circle(c,0,0,18,GOLD,INK,3);circle(c,0,0,12,'#c6974f',INK,2);star(c,0,0,8,WHITE);
  }else if(props?.[kind]){
    c.translate(0,kind==='chave_roxa'||kind==='chave'?5:0);props[kind](c,t);
  }else{
    // Só para teste unitário; produção fornece os mesmos props da cena.
    star(c,0,0,18,TEAL);
  }
  c.restore();
}
function frame(c,w,h,f,accent=TEAL){
  const grad=c.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,'#14263bf5');grad.addColorStop(.5,'#172338f8');grad.addColorStop(1,'#27203bf5');
  round(c,0,0,w,h,29,grad,'#76929f',4);
  round(c,14,14,w-28,h-28,22,'#151c2e75','#50667d',2);
  // Linha luminosa corre na borda sem cintilação brusca, mesmo depois da entrada.
  const pos=(w-110)*f.p;
  line(c,[[25+pos,6],[83+pos,6]],accent,4+2*f.pulse);
}
function chip(c,x,y,w,h,fill,stroke,label,color=WHITE){
  round(c,x,y,w,h,13,fill,stroke,2.5);txt(c,label,x+w/2,y+h/2,38,w-22,color,'center');
}
function ficha(c,ui,f,w,h){
  frame(c,w,h,f,f.selected===ui.selecionar?GOLD:TEAL);
  txt(c,'FICHA DO PERSONAGEM',34,57,48,w-68,GOLD);
  txt(c,'CLASSES E EQUIPAMENTOS',34,110,32,w-68,MUTE);
  line(c,[[34,145],[w-34,145]],'#50667d',2);
  const rowH=Math.min(210,(h-252)/ui.classes.length),pad=10;
  ui.classes.forEach((id,i)=>{
    const cls=CLASS[id],y=167+i*rowH,isSelected=id===f.selected,locked=ui.bloqueadas?.includes(id);
    const border=isSelected?cls.color:'#40546b',fill=isSelected?'#293a55':'#19263b';
    round(c,32,y,w-64,rowH-pad,22,fill,border,isSelected?5:2.5);
    round(c,46,y+13,132,rowH-pad-26,16,'#0f1b2c','#52657a',2);
    wardrobe(c,id,112,y+(rowH-pad)/2,0.91);
    txt(c,cls.name,197,y+39,41,w-270,isSelected?WHITE:cls.color);
    txt(c,cls.desc,197,y+86,31,w-260,MUTE);
    if(locked){
      lock(c,w-91,y+(rowH-pad)/2,.62,VIOLET);
    }else{
      circle(c,w-91,y+(rowH-pad)/2,10,cls.color,INK,2);
    }
    if(isSelected){
      poly(c,[[19,y+rowH*.42],[19,y+rowH*.62],[31,y+rowH*.52]],cls.color,null);
    }
  });
  const locked=ui.bloqueadas?.includes(f.selected);
  const msg=locked?'CLASSE BLOQUEADA':f.selected===ui.selecionar?'CLASSE SELECIONADA':'CONSULTANDO FICHA';
  txt(c,msg,w/2,h-48,42,w-78,locked?VIOLET:TEAL,'center');
}
function xp(c,ui,f,w,h){
  frame(c,w,h,f,f.levelUp?GOLD:TEAL);
  txt(c,'NÍVEL '+f.level,35,49,49,w*.45,GOLD);
  txt(c,'+'+f.gained+' XP',w-36,49,42,w*.45,TEAL,'right');
  const x=35,y=93,bw=w-70,bh=46;
  round(c,x,y,bw,bh,17,'#0b1728','#516b83',3);
  const frac=f.xp/ui.meta;
  if(frac>0){
    const grd=c.createLinearGradient(x,y,x+bw,y);grd.addColorStop(0,'#3496be');grd.addColorStop(1,TEAL);
    round(c,x+5,y+5,Math.max(5,(bw-10)*frac),bh-10,11,grd);
    const sx=x+Math.max(8,(bw-15)*frac);circle(c,sx,y+bh/2,5+3*f.pulse,WHITE);
  }
  txt(c,`${f.xp} / ${ui.meta} XP`,35,179,34,bw*.62,MUTE);
  if(f.levelUp){star(c,w-230,179,19+4*f.pulse,GOLD);txt(c,'SUBIU!',w-36,179,43,bw*.36,GOLD,'right')}
}
function item(c,ui,f,w,h,props,t){
  frame(c,w,h,f,GOLD);
  round(c,28,23,158,h-46,18,'#121b2c','#b39a67',3);
  icon(c,props,ui.item,107,h/2,2.0,t);
  txt(c,'ITEM OBTIDO',211,53,32,w-240,GOLD);
  txt(c,ITEMS[ui.item],211,109,51,w-350,WHITE);
  chip(c,w-127,h-87,91,53,'#253c51','#5bb3b2','×'+(ui.quantidade??1),TEAL);
}
function inventario(c,ui,f,w,h,props,t){
  frame(c,w,h,f,TEAL);txt(c,'INVENTÁRIO',35,55,50,w-70,GOLD);
  const slots=ui.slots,n=slots.length,gap=12,sw=(w-70-(n-1)*gap)/n,sh=h-145;
  slots.forEach((v,i)=>{
    const x=35+i*(sw+gap),y=105,active=i===ui.selecionar;
    round(c,x,y,sw,sh,18,active?'#2b3a52':'#121c2c',active?GOLD:'#576a82',active?4:2);
    if(v){
      icon(c,props,v.item,x+sw/2,y+sh*.42,Math.min(2.15,sw/78),t);
      txt(c,'×'+(v.quantidade??1),x+sw-12,y+sh-26,34,sw-20,TEAL,'right');
    }else{
      line(c,[[x+sw*.42,y+sh*.47],[x+sw*.58,y+sh*.47]],'#435b72',3);
      line(c,[[x+sw*.5,y+sh*.40],[x+sw*.5,y+sh*.54]],'#435b72',3);
    }
  });
  const count=slots.filter(Boolean).length;
  const label=ui.selecionar!==undefined?ITEMS[slots[ui.selecionar].item]:count+' / '+n+' OCUPADOS';
  txt(c,label,w/2,h-25,31,w-70,MUTE,'center');
}
function custo(c,ui,f,w,h,props,t){
  frame(c,w,h,f,'#f1a37d');
  round(c,28,25,147,h-50,18,'#171c2d','#9c7a92',3);
  icon(c,props,ui.item,101,h/2,1.9,t);
  const resource={nivel:ui.valor===1?'NÍVEL':'NÍVEIS',xp:'XP',moeda:ui.valor===1?'MOEDA':'MOEDAS'}[ui.recurso];
  txt(c,'CUSTO PARA USAR',199,48,32,w-229,MUTE);
  txt(c,ui.valor+' '+resource,199,112,53,w-229,'#ffd09c');
  txt(c,ITEMS[ui.item],199,169,32,w-229,VIOLET);
}

function missao(c,ui,f,w,h){
  const labels={nova:'NOVA MISSÃO',etapa:'ETAPA CONCLUÍDA',area:'ÁREA DESBLOQUEADA',concluida:'MISSÃO CONCLUÍDA'};
  const complete=ui.evento==='etapa'||ui.evento==='concluida',accent=complete?GOLD:TEAL;
  frame(c,w,h,f,accent);
  round(c,28,26,125,125,20,'#102337',accent,3);
  const x=90,y=89;
  if(complete){
    circle(c,x,y,39,'#325c59',accent,3);line(c,[[x-17,y],[x-5,y+13],[x+23,y-15]],accent,8);
  }else if(ui.evento==='area'){
    round(c,x-27,y-37,54,75,10,'#526079',accent,4);round(c,x-14,y-23,30,61,5,'#111e32');
    line(c,[[x-2,y+24],[x+22,y+2],[x-2,y-19]],accent,6);
  }else{
    poly(c,[[x-26,y-34],[x+26,y-34],[x+26,y+35],[x-26,y+35]],'#f3e0ad',INK,4);
    line(c,[[x-12,y-14],[x+12,y-14]],'#73577a',4);line(c,[[x-12,y],[x+7,y]],'#73577a',4);star(c,x+7,y+23,10,GOLD);
  }
  txt(c,labels[ui.evento],180,48,34,w-214,accent);
  txt(c,ui.titulo.toLocaleUpperCase('pt-BR'),180,106,48,w-214,WHITE);
  if(ui.meta!==undefined){
    const x=36,y=185,bw=w-72,bh=36;
    round(c,x,y,bw,bh,12,'#0e182b','#576a82',2);
    const fW=(bw-8)*f.progress;
    if(fW>0)round(c,x+4,y+4,Math.max(4,fW),bh-8,9,'#418e9d');
    txt(c,ui.atual+' / '+ui.meta,w/2,y+bh/2,29,bw-18,WHITE,'center');
  }else txt(c,'PROGRESSO DA JORNADA',180,177,30,w-214,MUTE);
}

export function drawRpgUI(c,t,dur,ui,w,h,props){
  const f=rpgUiFrame(ui,t,dur);if(!f)return false;
  const box=rpgUiLayout(ui.tipo,w,h,ui), scale=box.w/850;
  const ph=box.h/scale;
  c.save();c.globalAlpha*=f.fade;
  c.translate(box.x,box.y+f.shift*scale);c.scale(scale,scale);
  switch(ui.tipo){
    case 'ficha': ficha(c,ui,f,850,ph);break;
    case 'xp': xp(c,ui,f,850,ph);break;
    case 'item': item(c,ui,f,850,ph,props,t);break;
    case 'inventario': inventario(c,ui,f,850,ph,props,t);break;
    case 'custo': custo(c,ui,f,850,ph,props,t);break;
    case 'missao': missao(c,ui,f,850,ph);break;
  }
  c.restore();return true;
}
