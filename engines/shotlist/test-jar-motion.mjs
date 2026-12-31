import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motion, IMPACT, STOP, RELEASE, LAND, SCALE, BASE, BODY_Y, LID_H, STOP_X, HALF, LID_HALF, ballRadius, rotateAbout, boundsFor} from './JarMotion.ts';
const eps=.001;
const close=(a,b)=>assert.ok(Math.abs(a-b)<eps,`expected ${a} ≈ ${b}`);
test('a bola toca a lateral antes do pote mover; calço fixo intercepta a base',()=>{
  const start=motion(0), hit=motion(IMPACT), after=motion(IMPACT+8), stop=motion(STOP);
  close(start.jarX,hit.jarX);
  close(hit.ballX+ballRadius,hit.jarX-HALF);
  assert.ok(after.jarX>hit.jarX && after.ballX<hit.ballX);
  close(stop.jarX+HALF,STOP_X);
  for(let f=0;f<270;f++){const s=motion(f);assert.ok(s.jarX+HALF<=STOP_X+eps);assert.equal(s.stopX,STOP_X);}
});
test('inclinação amarrada à chegada ao calço; contato e sombra têm geometria comum',()=>{
  assert.equal(motion(0).angle,0);
  assert.equal(motion(STOP).angle,0);
  const s=motion(STOP+10);assert.ok(s.angle>12 && s.angle<25);
  assert.ok(Math.abs(s.pivot.x-STOP_X)<16);
  close(s.pivot.y,BASE-78);
  assert.ok(motion(225).angle===0);
});
test('tampa solta na mesma posição do encaixe, arco para cima, queda e bounce sem atravessar madeira',()=>{
  const a=motion(RELEASE-0.001), b=motion(RELEASE), up=motion(RELEASE+18), landing=motion(LAND);
  assert.ok(Math.hypot(a.lidX-b.lidX,a.lidY-b.lidY)<.1);
  assert.ok(up.lidY<b.lidY-40 && up.lidX<b.lidX);
  close(landing.lidY+54*SCALE,BASE);
  close(landing.lidAngle,0);
  assert.ok(motion(LAND+5).lidY<landing.lidY);
  for(let f=LAND;f<270;f++){const s=motion(f);assert.ok(s.lidY+54*SCALE<=BASE+eps);}
  close(motion(269).lidY,landing.lidY);
});
test('cada quadro mantém pote e tampa dentro da area útil horizontal da camera',()=>{
  for(let f=0;f<270;f++){const s=motion(f),b=boundsFor(s);const p=x=>540+s.zoom*(x-s.focusX);assert.ok(p(b.left)>=45-eps && p(b.right)<=1035+eps,`frame ${f}: ${p(b.left)} ${p(b.right)}`);assert.ok(s.zoom>.84);}
});
test('os cortes não teletransportam a cena, só mudam a camera',()=>{
  for(const f of [90,180]){const a=motion(f-.001),b=motion(f);assert.ok(Math.abs(a.jarX-b.jarX)<.1&&Math.hypot(a.lidX-b.lidX,a.lidY-b.lidY)<.1);}
});
test('transição ao descolar do calço não muda pivot de um quadro para outro',()=>{
 for(const f of [IMPACT,STOP,112,115,124,RELEASE,LAND]){
  const a=motion(f-.001),b=motion(f+.001);const center=s=>rotateAbout(s.jarX,BASE-348*SCALE,s.pivot,s.angle);const p=center(a),q=center(b);
  assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<.25,`salto de pose no frame ${f}`);
 }
});

test('tampa sai do encaixe antes de cruzar: retângulos orientados separados depois de 6 frames',()=>{
  const corners=(p,center,halfW,top,bottom,a,pivot)=>[-1,1].flatMap(s=>[top,bottom].map(y=>rotateAbout(center+s*halfW,y,pivot,a)));
  const gap=(a,b)=>{
    let max=-Infinity;
    for(const q of [a,b])for(const [i,j] of [[0,1],[0,2]]){const dx=q[j].x-q[i].x,dy=q[j].y-q[i].y,len=Math.hypot(dx,dy),n=[-dy/len,dx/len];
      const pa=a.map(p=>p.x*n[0]+p.y*n[1]),pb=b.map(p=>p.x*n[0]+p.y*n[1]);
      max=Math.max(max,Math.min(...pa)-Math.max(...pb),Math.min(...pb)-Math.max(...pa));}
    return max;
  };
  for(let f=RELEASE+6;f<270;f+=.25){
   const s=motion(f),body=corners(s,s.jarX,HALF,BODY_Y-288*SCALE,BASE,s.angle,s.pivot),lid=corners(s,s.lidX,LID_HALF,s.lidY-LID_H,s.lidY+LID_H,s.lidAngle,{x:s.lidX,y:s.lidY});
   assert.ok(gap(body,lid)>5,`tampa cruza vidro f=${f}, separação ${gap(body,lid)}`);
   assert.ok(Math.max(...lid.map(p=>p.y))<=BASE+.2,`tampa atravessa madeira f=${f}`);
  }
});
test('velocidade contínua no impacto e soltura; movimento dissipa no chão',()=>{
  const dv=(key,f)=>Math.abs((motion(f+.01)[key]-motion(f)[key])/.01-(motion(f)[key]-motion(f-.01)[key])/.01);
  for(const [key,f] of [['ballX',IMPACT],['jarX',IMPACT],['jarX',STOP],['lidX',RELEASE],['lidY',RELEASE],['lidAngle',RELEASE],['lidX',LAND]]) assert.ok(dv(key,f)<.65,`salto de velocidade ${key} f${f}: ${dv(key,f)}`);
  assert.ok(Math.abs(motion(262).ballX-motion(260).ballX)<.30);
  for(let f=IMPACT;f<IMPACT+6;f+=.05){const s=motion(f);assert.ok(s.ballX+ballRadius-s.ballCompression<=s.jarX-HALF+.02);}
  for(let f=0;f<270;f++){let s=motion(f);assert.ok(s.ballCompression>=0&&s.ballCompression<=9);assert.ok(Number.isFinite(s.lidLift));}
});

test('bola recua e deixa livre o local da aterrissagem da tampa',()=>{
 for(let f=RELEASE+6;f<270;f+=.25){const s=motion(f),center={x:s.lidX,y:s.lidY};
 const corners=[-LID_HALF,LID_HALF].flatMap(dx=>[-LID_H,LID_H].map(dy=>rotateAbout(s.lidX+dx,s.lidY+dy,center,s.lidAngle)));
 const minX=Math.min(...corners.map(p=>p.x)),maxY=Math.max(...corners.map(p=>p.y));
 assert.ok(maxY<BASE-2*ballRadius||minX>s.ballX+ballRadius+4,`tampa passa na bola f=${f}`);}
});
