// NZ original artwork. One connected, constant-distance pen path through a landscape.
const ids=['inicio','montanha','casa','arvore','flor','lar'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('brief divergente');
const pts=[],arcs=[0];let pathLen=0,breaks=[];
function push(...p){for(const v of p){if(pts.length){const a=pts.at(-1),d=Math.hypot(v[0]-a[0],v[1]-a[1]);if(d<1e-7)continue;pathLen+=d;arcs.push(pathLen)}pts.push(v)}}
function bez(b,c,d,n=26){let a=pts.at(-1);for(let j=1;j<=n;j++){const t=j/n,u=1-t;push([u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]])}}
function end(){breaks.push(pathLen)}
function init(){
 // Horizon rolls into a mountain ridge; no jumps or separate strokes.
 push([-85,744],[-10,744]);bez([40,735],[75,702],[112,663]);bez([140,636],[156,650],[175,686]);push([220,744]);end();
 push([260,744],[326,610],[378,665],[452,463],[510,546],[547,507],[622,744],[672,744]);end();
 // House silhouette with connected doorway/notch and roof; all on one path.
 push([704,744],[704,578],[684,578],[813,461],[942,578],[921,578],[921,744],[855,744],[855,646],[790,646],[790,744],[974,744]);end();
 // Tree silhouette: trunk, flowing canopy lobes, second edge and ground.
 push([1000,744],[1000,632]);bez([929,630],[930,561],[979,541]);bez([954,486],[1006,440],[1040,478]);bez([1077,418],[1145,449],[1143,506]);bez([1212,500],[1230,574],[1178,606]);bez([1162,641],[1129,647],[1080,632]);push([1080,744],[1210,744]);end();
 // Flower stem curls into leaf and a five-petal crown, then exits via the other side.
 bez([1248,744],[1278,708],[1296,649]);bez([1264,642],[1248,614],[1240,591]);bez([1277,583],[1291,607],[1302,635]);bez([1316,607],[1324,577],[1320,543]);
 const cx=1320,cy=508;for(let j=0;j<=100;j++){let a=Math.PI/2+j/100*Math.PI*2,r=53+16*Math.cos(5*(a-Math.PI/2));push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
 bez([1329,593],[1363,664],[1378,707]);bez([1416,670],[1428,660],[1452,660]);bez([1445,699],[1412,720],[1387,719]);push([1410,744],[1480,744]);end();
 // A heart-shaped continuous flourish completes the garden metaphor; no standalone icons.
 bez([1510,742],[1534,694],[1573,655]);bez([1524,615],[1497,571],[1516,531]);bez([1539,481],[1595,491],[1626,541]);bez([1657,491],[1712,481],[1737,531]);bez([1764,582],[1717,631],[1625,706]);bez([1694,739],[1771,744],[1845,744]);push([1960,744]);end();
}
function point(q){let s=clamp(q)*pathLen;let lo=0,hi=arcs.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(arcs[m]<=s)lo=m;else hi=m}let u=(s-arcs[lo])/(arcs[hi]-arcs[lo]);return[lerp(pts[lo][0],pts[hi][0],u),lerp(pts[lo][1],pts[hi][1],u)]}
function progress(t){return clamp(.075+t/9.6*.925)}
function camera(t){
 // The pen is the actor: follow its average path ahead, not random movement.
 let sx=0,sy=0;for(let i=-5;i<=5;i++){let v=point(progress(clamp(t+.12+i*.055,0,9.6)));sx+=v[0];sy+=v[1]}
 const u=clamp((t-8.4)/1.2),q=u*u*(3-2*u);return{x:lerp(sx/11+18,1745,q),y:570+clamp((sy/11-585)*.19,-35,28),z:lerp(1.33,1.19,q)}
}
function frame(g,k){
 const t=k.t,q=progress(t),c=camera(t);
 g.fillStyle='#0b0b0c';g.fillRect(0,0,720,1280);
 g.save();g.beginPath();g.rect(0,130,720,780);g.clip();g.translate(360,555);g.scale(c.z,c.z);g.translate(-c.x,-c.y);
 pen(g,pts,q,k);
 g.restore();
 // Only the connected artwork uses the pen glow. Text belongs outside the drawing.
 text(g,'UM TRAÇO, UM LAR',360,135,{font:F,size:30,weight:400,align:'center',color:INK,ls:4});
 g.fillStyle='rgba(244,241,234,.18)';g.fillRect(95,1095,530,2);g.fillStyle=GOLD;g.fillRect(95,1095,530*q,2);
}
RS.cues=()=>[];RS.define({init,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:F,size:44,weight:400,ls:1.2,y:977,color:INK,hi:GOLD,maxw:620},sound:{}});
if(globalThis.NZ_LINE_TEST)globalThis.NZ_LINE_TEST={pts,arcs,breaks,point,progress,camera,get length(){return pathLen}};
