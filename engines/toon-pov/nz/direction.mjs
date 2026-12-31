// Bloqueio de palco para planos compartilhados, preservando o JSON da Geo.
const GAP=84, MOVE=['andar','correr'];
export function blocking(items,action){
  if(items.length<2)return items;
  const actors=items.map(a=>({...a, x:a.x??0, atuacao:(a.atuacao??[]).map(e=>[...e])}));
  const ordered=[...actors].sort((a,b)=>a.x-b.x);
  const center=ordered.reduce((n,a)=>n+a.x,0)/ordered.length;
  for(let i=1;i<ordered.length;i++)ordered[i].x=Math.max(ordered[i].x,ordered[i-1].x+GAP);
  const shift=center-ordered.reduce((n,a)=>n+a.x,0)/ordered.length;
  ordered.forEach(a=>a.x+=shift);
  const boundaries=ordered.slice(0,-1).map((a,i)=>(a.x+ordered[i+1].x)/2);
  ordered.forEach((a,i)=>{
    const low=i?boundaries[i-1]+GAP/2:-Infinity;
    const high=i<boundaries.length?boundaries[i]-GAP/2:Infinity;
    // Entrada de aproximação continua visível quando o destino cruzaria a outra silhueta.
    if(a.atuacao.some(e=>MOVE.includes(e[1]) && e[2]<low) && high===Infinity)
      a.x=Math.min(90,Math.max(a.x,low+24));
    if(a.atuacao.some(e=>MOVE.includes(e[1]) && e[2]>high) && low===-Infinity)
      a.x=Math.max(-90,Math.min(a.x,high-24));
    for(const e of a.atuacao)if(MOVE.includes(e[1]))e[2]=Math.max(low,Math.min(high,e[2]));
  });
  if(action==='mira_resgata' && ordered.length===2){
    // Atores mantêm separação de silhueta; mão mais próxima alcança o centro.
    ordered.forEach((a,i)=>{
      const reach=(op={})=>({...op,side:i?'left':'right',dx:15,dy:8,ha:90,fore:0,hand:'open'});
      if(a.pose==='reach')a.opcoes={...reach(a.opcoes),dx:4,dy:16,ha:45};
      a.atuacao=a.atuacao.map(e=>e[1]==='pose' && e[2]==='reach'?[...e.slice(0,4),reach(e[4])]:e);
    });
  }
  return actors;
}
export function framing(camera,count){
  const shot=camera.plano;
  const size={ws:count>1?.60:.58,fs:.65,ms:.16,mcu:.22,cu:.30,xcu:.55}[shot];
  const swing=camera.move==='left'?-0.5:camera.move==='right'?0.5:0;
  return {shot,fill:camera.fill??size,move:camera.move,amt:camera.forca??.08,rot:-swing,rotTo:swing};
}
export function sceneObject(p){
  if(p.objeto_cena)return p.objeto_cena;
  // Compatibilidade com a ação já escrita pela Geo na prova sino-v2.
  if(p.acao==='sino_certo')return {nome:'sino',x:3,y:-180,escala:.8};
  if(p.acao==='selo_vibra')return {nome:'sino',x:0,y:-108,escala:.85};
  return null;
}

// Âncoras do pergaminho nas extremidades externas, não no meio da folha.
export function propGrip(item){
  const obj=item.objeto,turn=item.turn??0;
  return {name:obj,grip:'wrap',angle:item.angulo??(obj==='luneta'?(turn<0?180:0):obj==='mapa'?0:-90),
    ...(obj==='simbolo'?{grip:'rest',angle:0,box:[-11,-11,11,11]}:obj==='luneta'?{box:[-9,-42,9,17]}:
    obj==='mapa'?{hand:'both',grip:'pinch',anchors:[[-26,0],[26,0]],box:[-26,-19,26,19]}:{})};
}

// Cenografia contextual sem mudar o contrato ou reutilizar o olho/embarcação de outras histórias.
export function storyBackdrop(p,rpg=false){
  if(!rpg)return p.fundo;
  if(p.fundo==='olho')return p.acao==='simbolo_mao'?'torre':'telhados';
  if(p.fundo==='nuvens' && !p.queda)return 'ponte';
  return p.fundo;
}

// Mantém o mapa abaixo do rosto com as duas mãos, inclusive durante a abertura.
export function propPose(item){
  if(item.objeto!=='mapa')return item;
  const low=(op={})=>({...op,y:Math.max(op.y??18,18)});
  return {...item,opcoes:item.pose==='hold-both'?low(item.opcoes):item.opcoes,
    atuacao:(item.atuacao??[]).map(e=>e[1]==='pose' && e[2]==='hold-both'?[...e.slice(0,4),low(e[4])]:e)};
}
