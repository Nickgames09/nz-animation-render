// NZ overlay only: preserve the native map city, route, timing, camera and pin.
// This is fictional. DOM capture previously varied on rounded HUD borders; compose
// the original map overlays and explicit simulation label directly on Canvas2D.
const NZ_canvas=document.createElement('canvas');NZ_canvas.width=W;NZ_canvas.height=H;
const NZ_ui=NZ_canvas.getContext('2d',{alpha:false,willReadFrequently:true});
let NZ_q={};
const NZ_number=x=>x.toFixed(1).replace('.',',');
const NZ_dist=x=>NZ_number(x)+' '+UNIT;
function NZ_box(x,y,w,h,r,fill,stroke=null,lw=1){
 const g=NZ_ui;g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}
}
function NZ_text(s,x,y,size,weight,color,align='left'){
 const g=NZ_ui;g.font=weight+' '+size+'px Arial,sans-serif';g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(s,x,y);
}
function NZ_measure(s,size,w=600){NZ_ui.font=w+' '+size+'px Arial,sans-serif';return NZ_ui.measureText(s).width;}
function NZ_card(x,y,w,h,r=26){NZ_box(x,y+7,w,h,r,'#29394d24');NZ_box(x,y,w,h,r,'#fff','#e0e5e7',2);}
function NZ_overlap(a,b){return a.x<b.x+b.w+12&&a.x+a.w+12>b.x&&a.y<b.y+b.h+12&&a.y+a.h+12>b.y;}
function NZ_compose(t,pr,k,py){
 const g=NZ_ui;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,W,H);g.drawImage(renderer.domElement,0,0,W,H);
 const left=KM*(1-pr),arrived=pr>=1;
 // Persistent original NZ header makes clear these are invented map and travel data.
 NZ_card(92,250,896,235,26);
 NZ_text('NZ  ·  ROTA ILUSTRATIVA',120,287,31,700,'#236a69');
 NZ_text(SPEC.places[0]+' → '+SPEC.destination,120,333,38,700,'#18282f');
 NZ_text('Cidade fictícia · distâncias e tempos simulados',120,370,28,500,'#57686b');
 NZ_box(120,393,64,64,17,ACC);
 g.beginPath();g.moveTo(152,404);g.lineTo(173,448);g.lineTo(152,438);g.lineTo(131,448);g.closePath();g.fillStyle='#fff';g.fill();
 NZ_text(arrived?'Chegou':Math.max(1,Math.round(MIN*(1-pr)))+' min',203,420,36,700,'#18282f');
 NZ_text(arrived?NZ_dist(KM)+' · '+MIN+' min (sim.)':NZ_dist(Math.max(.1,left))+' restantes (sim.)',203,453,28,500,'#57686b');
 const blocked=[{x:92,y:250,w:896,h:235}];
 const [cx,cy]=project(END.x,3.4,END.y),ca=smooth(T_PIN+.45,T_PIN+.7,t);
 const sub=MIN+' min · '+NZ_dist(KM)+' (sim.)';
 const cw=Math.max(350,NZ_measure(SPEC.destination,38,700)+64,NZ_measure(sub,28,500)+92);
 const cardPos={x:clamp(cx,100+cw/2,980-cw/2)-cw/2,y:clamp(cy-18+16*(1-ca)-120,505,1420),w:cw,h:120};
 if(ca>.02)blocked.push(cardPos);
 const visible=[];
 for(let i=0;i<LBL.length;i++){
   const [,x,z]=LBL[i],name=SPEC.places[i]||'',p=project(x,.3,z),w=NZ_measure(name,27),b={x:p[0]-w/2,y:p[1]-22,w,h:32};
   const inside=name&&p[0]>140&&p[0]<940&&p[1]>510&&p[1]<1545&&p[2]<1;
   if(!inside||blocked.some(q=>NZ_overlap(b,q)))continue;
   blocked.push(b);visible.push({name,x:p[0],y:p[1]});
   g.save();g.globalAlpha=smooth(.15,.5,t);g.font='600 27px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.lineJoin='round';g.strokeStyle='#ffffffeb';g.strokeText(name,p[0],p[1]);g.fillStyle='#606d70';g.fillText(name,p[0],p[1]);g.restore();
 }
 if(ca>.02){
   g.save();g.globalAlpha=ca;NZ_card(cardPos.x,cardPos.y,cardPos.w,cardPos.h,26);
   NZ_text(SPEC.destination,cardPos.x+28,cardPos.y+47,38,700,'#18282f');
   g.beginPath();g.arc(cardPos.x+36,cardPos.y+82,7,0,2*Math.PI);g.fillStyle=ACC;g.fill();
   NZ_text(sub,cardPos.x+55,cardPos.y+92,28,500,'#57686b');g.restore();
 }
 const hp=pathAt(pr),hs=project(hp.x,.2,hp.y);
 NZ_q={sourceTime:t,progress:pr,drawSegments:k,head:[hp.x,hp.y],headScreen:hs,pinVisible:pin.visible,pinY:py,cardAlpha:ca,card:cardPos,labels:visible,simulated:true};
}
function NZ_hash(p){let h=2166136261;for(let i=0;i<p.length;i++)h=Math.imul(h^p[i],16777619);return(h>>>0).toString(16);}
window.nzOutput=(q=.93)=>NZ_canvas.toDataURL('image/jpeg',q);
window.nzState=()=>NZ_q;
window.nzSnapshot=()=>{const gl=renderer.getContext(),pix=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pix);const m=x=>x.elements.map(v=>Math.round(v*1e7)/1e7);return {pixelHash:NZ_hash(pix),outputHash:NZ_hash(NZ_ui.getImageData(0,0,W,H).data),state:{q:NZ_q,camera:m(camera.matrixWorld),pin:m(pin.matrixWorld),head:m(headOuter.matrixWorld),routeCount:routeLine.geometry.drawRange.count}};};
