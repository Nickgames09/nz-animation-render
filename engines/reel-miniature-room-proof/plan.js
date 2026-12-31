/* NZ original miniature room, all furniture moves on the floor like a model set. */
globalThis.NZ_ROOM_PLAN=(()=>{
 const duration=10,fps=60,FLOOR=.24;
 const beats=[{t:0,d:.8,label:'Quarto vazio'},{t:.8,d:1.8,label:'Cama'},{t:2.6,d:1.7,label:'Escrivaninha'},{t:4.3,d:1.1,label:'Estante'},{t:5.4,d:.9,label:'Tapete'},{t:6.3,d:.88,label:'Cadeira'},{t:7.18,d:1.02,label:'Planta'},{t:8.2,d:1.8,label:'Revelação'}];
 const props=[
 {id:'bed',from:.8,to:2.38,x:-1.82,start:2.48,end:-.74,w:1.88,d:2.85,h:1.22},
 {id:'desk',from:2.6,to:4.05,x:1.68,start:3.35,end:-1.80,w:2.12,d:1.02,h:2.26},
 {id:'shelf',from:4.3,to:5.40,x:.02,start:3.25,end:-2.04,w:1.12,d:.76,h:2.65},
 {id:'rug',from:5.40,to:6.16,x:.02,start:3.37,end:1.24,w:1.32,d:1.20,h:.035},
 {id:'chair',from:6.3,to:7.18,x:1.68,start:3.36,end:-.35,w:1.02,d:1.04,h:1.92},
 {id:'plant',from:7.18,to:8.08,x:2.68,start:3.48,end:1.50,w:.72,d:.72,h:1.46}
 ];
 const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,p)=>a+(b-a)*p,smooth=p=>{p=clamp(p);return p*p*(3-2*p)};
 const CAM=[
 {a:[5.9,11.8,18.8],b:[5.4,11.3,18.0],ta:[0,.3,.2],tb:[0,.4,.35],fov:46},
 {a:[5.8,7.9,11.8],b:[4.2,7.1,10.9],ta:[-1.65,.62,2.40],tb:[-1.55,.75,-.52],fov:43},
 {a:[6.9,8.4,12.2],b:[5.8,7.5,10.9],ta:[1.68,.72,3.05],tb:[1.55,1.0,-1.55],fov:43},
 {a:[4.8,10.1,13.5],b:[3.7,9.6,12.8],ta:[.02,.82,3.10],tb:[.04,1.02,-1.85],fov:42},
 {a:[2.7,8.2,10.2],b:[1.6,7.7,9.5],ta:[.10,.31,3.25],tb:[.04,.32,1.2],fov:43},
 {a:[6.8,7.9,12.4],b:[6.0,7.5,11.8],ta:[1.68,.72,3.16],tb:[1.45,.96,-.2],fov:43},
 {a:[7.6,6.7,11.0],b:[6.6,6.2,10.3],ta:[2.63,.70,3.35],tb:[2.63,.90,1.45],fov:43},
 {a:[5.8,11.0,18.9],b:[4.4,9.7,18.2],ta:[0,1.0,.46],tb:[0,1.12,.25],fov:48}
 ];
 function at(raw){const t=Math.max(0,Math.min(duration-.0001,raw));let i=beats.length-1;while(i&&t<beats[i].t)i--;const u=clamp((t-beats[i].t)/beats[i].d),c=CAM[i],cam={position:c.a.map((v,j)=>lerp(v,c.b[j],u)),target:c.ta.map((v,j)=>lerp(v,c.tb[j],u)),fov:c.fov};
 const states=props.map(p=>({...p,y:FLOOR,z:t>=p.to?p.end:lerp(p.start,p.end,smooth((t-p.from)/(p.to-p.from))),visible:t>=p.from,settled:t>=p.to}));
 return{t,i,cam,states,warm:smooth((t-8.08)/1.2),count:states.filter(p=>p.settled).length};
 }
 return{duration,fps,FLOOR,beats,props,at};
})();
globalThis.STORY={title:'Um quarto em miniatura',duration:NZ_ROOM_PLAN.duration,fps:NZ_ROOM_PLAN.fps,beats:NZ_ROOM_PLAN.beats.map(b=>({...b,line:b.label,seconds:b.d,words:[]}))};
