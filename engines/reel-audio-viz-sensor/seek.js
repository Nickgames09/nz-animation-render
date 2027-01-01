(() => {
 const req=(q,m)=>{if(!q)throw Error(m)},meta=window.SHOWCASE,canvas=document.querySelector(meta.canvas);
 req(window.__ready&&!window.__error&&meta.duration===6&&meta.fps===60&&meta.cues.length===0&&RS.def.step===60,'Native timeline/quiet grid');
 req(window.NZ_VIZ_PREWARM?.count===16,'Prewarm 16 native states');
 const raw=Uint8Array.from(atob(window.RS_SPECTRUM.data),c=>c.charCodeAt(0)),keys=[0,1,72,126,183,246,301,359];
 let maxBar=0,maxWave=0; const hashes=new Set(),bandRows=new Set(),prev=[],ringMotion=[],waveMotion=[];
 const g=canvas.getContext('2d'),sample=(roi)=>{const [x0,y0,x1,y1]=roi,w=x1-x0,h=y1-y0,b=g.getImageData(x0,y0,w,h).data,a=[];for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){const i=(y*w+x)*4;a.push(Math.round(.2126*b[i]+.7152*b[i+1]+.0722*b[i+2]))}return a};
 const delta=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length,med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)],metric=a=>({median:med(a),near_fraction_lt_0_25:a.filter(x=>x<.25).length/a.length,tail:med(a.slice(-58))});
 function state(f){
  window.renderAt(f/60);const d=window.NZ_AUDIO_DRAWN,row=raw.subarray(f*112,(f+1)*112);
  req(d.frame===f&&d.peak===window.NZ_SIGNAL_PEAKS[f]&&d.bars.length===72&&d.wave.length===128,'Actual native state '+f);
  for(let i=0;i<72;i++){const q=i/72,m=q<.5?q*2:2-q*2,idx=Math.min(47,Math.floor(m*46)),expected=5+(row[idx]/255)**1.5*130,b=d.bars[i];maxBar=Math.max(maxBar,Math.abs(b.r1-b.r0-expected),Math.abs(b.r0-d.radius));}
  for(let j=0;j<128;j++){const i=j%64,s=j<64?1:-1,v=row[48+i]/127.5-1,expected=900+s*Math.min(1,Math.max(-1,v*3.2))*70*Math.sin(i/63*Math.PI),p=d.wave[j];req(p.s===s&&p.i===i,'Native mirrored wave order');maxWave=Math.max(maxWave,Math.abs(p.y-expected),Math.abs(p.x-(60+i/63*600)));}
  req(maxBar<1e-9&&maxWave<1e-9,'Actual drawn geometry mismatch');
  return {png:canvas.toDataURL('image/png'),row};
 }
 for(let rnd=0;rnd<2;rnd++){const forward=keys.map(f=>state(f).png);req(new Set(forward).size===8,'Distinct exact seek states');for(let i=keys.length-1;i>=0;i--)req(state(keys[i]).png===forward[i],'Native seek nondeterminism '+keys[i]);}
 for(let f=0;f<360;f++){const p=state(f);hashes.add(p.png);bandRows.add(Array.from(p.row.slice(0,48)).join(','));const r=sample([40,200,680,790]),w=sample([40,825,680,975]);if(f>=2){ringMotion.push(delta(r,prev[f%2][0]));waveMotion.push(delta(w,prev[f%2][1]));}prev[f%2]=[r,w]}
 const ring=metric(ringMotion),wave=metric(waveMotion);
 req(hashes.size===360&&bandRows.size===360,'Source exact PNG/bands unique gate');
 req(ring.median>=.25&&wave.median>=.25&&ring.near_fraction_lt_0_25<=.7&&wave.near_fraction_lt_0_25<=.7&&ring.tail>=.25&&wave.tail>=.25,'Fixed camera true data ROI gate');
 return JSON.stringify({frames:360,fps:60,duration:6,source_unique:hashes.size,band_rows_unique:bandRows.size,unique_seeks:8,exact_rounds:2,deterministic:true,prewarm:16,bar_geometry_checks:25920,wave_point_checks:46080,max_bar_geo_error:maxBar,max_wave_geo_error:maxWave,ring,wave,silent:true,camera:'fixed native data view'});
})()