// Reconstructed from previous explicit V2 implementation. Does not certify byte-for-byte prior source.
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict'),{createCanvas,loadImage}=require('@napi-rs/canvas'),{once}=require('node:events');
const source=fs.readFileSync('original-template.html','utf8');
const func=source.slice(source.indexOf('function planet('),source.indexOf('const earth = planet('));
const defs=source.match(/<defs>[\s\S]*?<\/defs>/)[0];
const random=(()=>{let seed=11;return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2**32}})();
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const el=(tag,attrs,parent)=>{const obj={tag,attrs,children:[]};if(parent)parent.children.push(obj);return obj;};
const serialize=n=>'<'+n.tag+Object.entries(n.attrs).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')+'>'+n.children.map(serialize).join('')+'</'+n.tag+'>';
const pg=el('g',{},null),ctx={pg,el,rnd:random};vm.createContext(ctx);vm.runInContext('let uid=0;'+func+';globalThis.makePlanet=planet;',ctx);
ctx.makePlanet(0,0,160,['#78bada','#4098af','#b1d7bc','#48718f'],{rings:false});
ctx.makePlanet(0,0,138,['#efc185','#c77b64'],{});
const planet=serialize(pg.children[0]),moon=serialize(pg.children[1]),stars=[];
for(let i=0;i<130;i++)stars.push({x:Math.round(random()*1080),y:Math.round(random()*1920),r:1+random()*3,phase:random()*6.283});
const W=720,H=1280,canvas=createCanvas(W,H),g=canvas.getContext('2d'),f=60,N=540,baseX=540,baseY=855,R=270,minor=210,omega=4*Math.PI/9;
function at(t){const a=-Math.PI/2+omega*t;return{t,a,x:baseX+R*Math.cos(a),y:baseY+minor*Math.sin(a)};}
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
let minDistance=Infinity,maxRadiusError=0,prev=null,maxStep=0;
for(let i=0;i<N;i++){const q=at(i/f);minDistance=Math.min(minDistance,Math.hypot(q.x-baseX,q.y-baseY));maxRadiusError=Math.max(maxRadiusError,Math.abs(Math.hypot(q.x-baseX,(q.y-baseY)*R/minor)-R));if(prev)maxStep=Math.max(maxStep,Math.hypot(q.x-prev.x,q.y-prev.y));prev=q;}
assert.ok(2*minDistance>160+138);assert.ok(maxRadiusError<1e-9);assert.ok(maxStep<7);
console.error(JSON.stringify({states:N,cameraFixed:true,minimumProjectedSeparation:2*minDistance,centerOfMassFixed:true,orbitRadiusError:maxRadiusError,maximumStep:maxStep}));
async function seek(t){const q=at(t),st=stars.map(s=>'<circle cx="'+s.x+'" cy="'+s.y+'" r="'+s.r+'" fill="#b9aaff" opacity="'+(.35+.15*Math.sin(t+s.phase))+'"/>').join('');
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 1080 1920">'+defs+'<rect width="1080" height="1920" fill="url(#bg)"/><rect width="1080" height="1920" fill="url(#haze)"/>'+st+'<ellipse cx="540" cy="855" rx="270" ry="210" stroke="#706db3" stroke-width="4" fill="none" stroke-dasharray="12 14"/><circle cx="540" cy="855" r="7" fill="#e1c8ff"/><g transform="translate('+(2*baseX-q.x)+' '+(2*baseY-q.y)+')">'+planet+'</g><g transform="translate('+q.x+' '+q.y+')">'+moon+'</g></svg>';
const im=await loadImage(Buffer.from(svg));g.clearRect(0,0,W,H);g.drawImage(im,0,0,W,H);
g.textAlign='center';g.textBaseline='middle';g.font='bold 56px DejaVu Sans';g.fillStyle='#f3edff';g.fillText('ÓRBITA',360,112);g.font='bold 42px DejaVu Sans';g.fillStyle='#72dedb';g.fillText('DUPLA',360,173);
g.font='bold 26px DejaVu Sans';g.fillStyle='#c6b9fa';g.fillText('SISTEMA FICTÍCIO',360,229);
g.fillStyle='#d3caff';g.font='bold 30px DejaVu Sans';g.fillText(t<3?'MASSAS IGUAIS':t<6?'CENTRO DE MASSA FIXO':'DUAS VOLTAS',360,995);
g.font='24px DejaVu Sans';g.fillStyle='#bfb6ec';g.fillText('Modelo circular projetado; distância fixa',360,1047);
g.fillStyle='#44316e';g.fillRect(100,1136,520,11);g.fillStyle='#72dedb';g.fillRect(100,1136,520*t/9,11);
return Buffer.from(g.getImageData(0,0,W,H).data);}
(async()=>{const ts=[0,1.23,4.5,8.75],expected=[];for(const t of ts)expected.push(hash(await seek(t)));for(let i=ts.length-1;i>=0;i--)assert.equal(hash(await seek(ts[i])),expected[i]);const distinct=new Set();
for(let i=0;i<N;i++){const b=await seek(i/f);distinct.add(hash(b));if(!process.stdout.write(b))await once(process.stdout,'drain');}assert.equal(distinct.size,N);console.error(N+'/'+N+' distinct source frames, exact seek PASS');})().catch(e=>{console.error(e);process.exit(1)});
