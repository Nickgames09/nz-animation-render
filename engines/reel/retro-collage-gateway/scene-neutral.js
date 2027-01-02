(()=>{
// EXACT_RETRO_NATIVE
let st,bb={},renderedTitle;
const alphaBounds=c=>{const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(a[4*(y*c.width+x)+3]>0){minX=Math.min(minX,x-c.width/2);minY=Math.min(minY,y-c.height/2);maxX=Math.max(maxX,x+1-c.width/2);maxY=Math.max(maxY,y+1-c.height/2);}return[minX,minY,maxX,maxY];};
// Neutral abstract newsprint columns, same historical native cached paper/gradient construction,
// no original story text, imagery, photographs or old newspaper headings.
const news=()=>RS.cache('neutralRetroNews',(g,w,h)=>{
 g.fillStyle=C.paper;g.fillRect(0,0,w,h);const r=rng(59);
 renderedTitle='PRANCHA TÉCNICA';text(g,renderedTitle,w/2,116,{font:S,size:43,align:'center',color:C.ink,ls:1});g.fillStyle=C.ink;g.fillRect(30,138,w-60,4);g.fillRect(30,146,w-60,1.5);
 for(let c=0;c<4;c++)for(let y=194;y<h-20;y+=17){let x=32+c*168;while(x<164+c*168){const l=12+r()*32;g.fillStyle='rgba(40,34,28,.20)';g.fillRect(x,y,l,3+r()*2);x+=l+7;}}
 RS.grain(g,.25,0,{blend:'multiply',scale:2});const l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,'rgba(150,110,50,.16)');l.addColorStop(.5,'rgba(255,250,230,.12)');l.addColorStop(1,'rgba(120,80,40,.18)');g.fillStyle=l;g.fillRect(0,0,w,h);
});
function init(){
 SP.pin=sprite(144,144,(g,w,h)=>{g.fillStyle='#222';g.beginPath();g.arc(w/2,h/2,50,0,TAU);g.fill();g.fillStyle='#b9b9b9';g.beginPath();g.arc(w/2,h/2,22,0,TAU);g.fill();},5);
 SP.slider=sprite(140,98,(g,w,h)=>{g.fillStyle='#5b5b5b';g.beginPath();g.roundRect(20,15,w-40,h-30,12);g.fill();g.fillStyle='#ddd';g.fillRect(w/2-14,h/2-14,28,28);},5);
 for(const [k,L] of [['crank',88],['rod',220]])SP[k]=sprite(L+44,66,(g,w,h)=>{path(g,[[22,h/2],[w-22,h/2]],'#474747',30);path(g,[[22,h/2],[w-22,h/2]],'#b2b2b2',13);},5);
 SP.axle=sprite(90,90,(g,w,h)=>{g.fillStyle='#333';g.beginPath();g.arc(w/2,h/2,27,0,TAU);g.fill();},4);
 for(const k of ['pin','slider','crank','rod','axle']){bb[k]=alphaBounds(SP[k]);if(!bb[k].every(Number.isFinite))throw Error('empty native cutout');}
 if(bb.pin[2]-bb.pin[0]<105||bb.pin[3]-bb.pin[1]<105)throw Error('pin paper edge');
}
function draw(g,k){
 const q=nativeState(k.t,CFG);g.drawImage(news(),0,0);head(g,k,-1,'BIELA E CURSO',360,265,66,{bg:C.ink,rot:0});stamp(g,k,-1,CFG.axis?'V':'H',555,1060,61,-.1);
 g.fillStyle='#f5eedb';g.fill(RS.wobble([[65,374],[656,380],[648,945],[65,950]],6,55,true,12));tape(g,115,391,-.18);tape(g,606,930,.18);
 g.save();g.translate(...q.origin);g.rotate(q.axis);const fixedM=g.getTransform();
 // A physical paper carriage feeds through two stationary perpendicular guides,
 // advancing the complete crank-slider rig while its own links remain rigid.
 path(g,[[-114,-205],[-114,205]],C.teal,8);path(g,[[404,-205],[404,205]],C.teal,8);
 g.translate(0,q.feed);g.fillStyle='#e0d2b4';g.fillRect(-110,-150,510,300);
 g.strokeStyle='#a79270';g.lineWidth=1;g.strokeRect(-109.5,-149.5,509,299);
 const M=g.getTransform(),railLo=bb.slider[1],railHi=bb.slider[3];
 // Exact physical slider touches its guides on the alpha-measured painted bounds.
 path(g,[[60,railLo-4],[390,railLo-4]],C.ink,8);path(g,[[60,railHi+4],[390,railHi+4]],C.ink,8);
 slap(g,k,-1,SP.axle,0,0);RS.put(g,SP.crank,q.p[0]/2,q.p[1]/2,{rot:q.a});
 RS.put(g,SP.rod,(q.p[0]+q.s[0])/2,(q.p[1]+q.s[1])/2,{rot:q.theta});
 RS.put(g,SP.slider,...q.s,{});RS.put(g,SP.pin,...q.p,{});
 const anchor=(x,y)=>{const p=M.transformPoint(new DOMPoint(x,y));return[p.x,p.y];},p=anchor(...q.p),s=anchor(...q.s),o=anchor(0,0),v=bb.pin,pts=[anchor(q.p[0]+v[0],q.p[1]+v[1]),anchor(q.p[0]+v[0],q.p[1]+v[3]),anchor(q.p[0]+v[2],q.p[1]+v[1]),anchor(q.p[0]+v[2],q.p[1]+v[3])];
 const roi=[Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),Math.max(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[1]))];
 // Actual endpoints of the drawn links, computed through the same draw transform.
 const end=(c,theta,d)=>anchor(c[0]+Math.cos(theta)*d,c[1]+Math.sin(theta)*d),mc=[q.p[0]/2,q.p[1]/2],mr=[(q.p[0]+q.s[0])/2,(q.p[1]+q.s[1])/2],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const contacts=[dist(end(mc,q.a,-q.R/2),o),dist(end(mc,q.a,q.R/2),p),dist(end(mr,q.theta,-q.L/2),p),dist(end(mr,q.theta,q.L/2),s),Math.abs(q.s[1]+bb.slider[1]-railLo),Math.abs(q.s[1]+bb.slider[3]-railHi)];
 const fixed=(x,y)=>{const p=fixedM.transformPoint(new DOMPoint(x,y));return[p.x,p.y];};
 const left=anchor(-110,-150),right=anchor(400,150),bedContacts=[dist(left,fixed(-110,q.feed-150)),dist(right,fixed(400,q.feed+150))],bedTravel=dist(o,fixed(0,0));
 st={q,contacts,roi,crankLength:dist(o,p),rodLength:dist(p,s),sliderBounds:[q.s[0]+bb.slider[0],q.s[0]+bb.slider[2]],pinBounds:v,bedContacts,bedTravel,matrices:{stationary:[fixedM.a,fixedM.b,fixedM.c,fixedM.d,fixedM.e,fixedM.f],carrier:[M.a,M.b,M.c,M.d,M.e,M.f]},bedGuideMargins:[q.feed-150+205,205-q.feed-150],projected:[...p,...s,...left,...right]};g.restore();
}
RS.cues=()=>[];RS.define({scenes:[draw],step:60,transition:'cut',init,caption(){}});
window.nzState=()=>st;window.nzTitle=()=>renderedTitle;
})();
