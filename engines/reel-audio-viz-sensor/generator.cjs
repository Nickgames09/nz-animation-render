// Synthetic non-musical sensor sweep. No waveform is saved or played; only native analysis bytes.
const FPS=60,BANDS=48,WAVE=64,N=4096,SR=48000,DURATION=6,FRAMES=FPS*DURATION;
const clamp=x=>Math.min(1,Math.max(0,x));
const f0=120,f1=9000,k=Math.log(f1/f0)/DURATION;
const expectedHz=t=>f0*Math.exp(k*t);
function signal(){
 let rng=0x27e42b19;
 return Float64Array.from({length:SR*DURATION},(_,i)=>{
  const t=i/SR,phase=2*Math.PI*f0/k*Math.expm1(k*t);
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const noise=(rng/4294967296)*2-1,amp=.29+.16*(t/DURATION)**.85;
  return amp*Math.sin(phase)+.035*noise;
 });
}
// NATIVE_POWER
const edge=b=>40*(12000/40)**(b/BANDS);
function build(){
 const mono=signal(),out=Buffer.alloc(FRAMES*(BANDS+WAVE)),peaks=[],rawPeaks=[],prev=new Float64Array(BANDS),hashes=[];
 let maxSample=0;for(let x of mono)maxSample=Math.max(maxSample,Math.abs(x));
 // Preserve original smoothing time constant when source rate changes native 30->60fps.
 const attack=1-Math.sqrt(.35),release=1-Math.sqrt(.7);
 for(let f=0;f<FRAMES;f++){
  const at=Math.round((f/FPS)*SR),P=power(Float64Array.from({length:N},(_,i)=>mono[at+i-N/2]||0));
  let pi=1;for(let j=2;j<P.length;j++)if(P[j]>P[pi])pi=j;
  peaks.push(Math.round(pi*SR/N));rawPeaks.push(pi);
  for(let b=0;b<BANDS;b++){
   const a=Math.floor(edge(b)*N/SR),z=Math.max(a+1,Math.ceil(edge(b+1)*N/SR));let m=0;
   for(let i=a;i<z;i++)m=Math.max(m,P[i]);
   const v=clamp((20*Math.log10(m+1e-6)+66+b*.35)/56),s=prev[b]+(v-prev[b])*(v>prev[b]?attack:release);prev[b]=s;
   out[f*(BANDS+WAVE)+b]=Math.round(s*255);
  }
  for(let i=0;i<WAVE;i++)out[f*(BANDS+WAVE)+BANDS+i]=Math.round(clamp((mono[at+i*12]||0)*.5+.5)*255);
 }
 return {mono,out,peaks,rawPeaks,maxSample,meta:{fps:FPS,bands:BANDS,wave:WAVE,frames:FRAMES,data:out.toString('base64')}};
}

const assert=require('node:assert/strict'),crypto=require('node:crypto');
const v=build(),w=build();assert.ok(v.out.equals(w.out));assert.deepEqual(v.peaks,w.peaks);
assert.equal(v.out.length,360*112);assert.equal(v.meta.fps,60);assert.ok(v.maxSample<1);
const a=Float64Array.from({length:N},(_,i)=>.5*Math.sin(2*Math.PI*96*i/N)),p=power(a);let best=0;for(let i=1;i<p.length;i++)if(p[i]>p[best])best=i;assert.equal(best,96);
function refDFT(x,k){let r=0,m=0;for(let i=0;i<N;i++){const v=x[i]*(.5-.5*Math.cos(2*Math.PI*i/(N-1))),q=-2*Math.PI*k*i/N;r+=v*Math.cos(q);m+=v*Math.sin(q)}return Math.hypot(r,m)/(N/4)}
for(const j of [95,96,97])assert.ok(Math.abs(p[j]-refDFT(a,j))<1e-10);
const rows=[],bands=[],deltas=[],peakErr=[];
for(let f=0;f<FRAMES;f++){
 const at=f*SR/FPS,row=v.out.subarray(f*112,(f+1)*112);rows.push(row.toString('hex'));bands.push(row.subarray(0,BANDS).toString('hex'));
 for(let i=0;i<WAVE;i++)assert.equal(row[BANDS+i],Math.round(clamp((v.mono[at+i*12]||0)*.5+.5)*255));
 if(f>=8&&f<352)peakErr.push(Math.abs(v.peaks[f]-expectedHz(f/FPS))/expectedHz(f/FPS));
 if(f>0){const prev=v.out.subarray((f-1)*112,f*112);deltas.push(row.subarray(0,BANDS).reduce((s,x,i)=>s+Math.abs(x-prev[i]),0)/BANDS)}
}
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const metrics={frames:FRAMES,fps:FPS,data_sha256:crypto.createHash('sha256').update(v.out).digest('hex'),unique_rows:new Set(rows).size,unique_bands:new Set(bands).size,peak_at_start:v.peaks[0],peak_at_end:v.peaks[359],max_peak_rel_err:Math.max(...peakErr),median_band_delta:median(deltas),tail_band_delta:median(deltas.slice(-60)),wave_samples_verified:FRAMES*WAVE,stationary_dft_bin:best,max_sample:v.maxSample};
console.log(JSON.stringify(metrics));
assert.equal(metrics.unique_rows,360);assert.ok(metrics.unique_bands>=320);assert.ok(metrics.peak_at_end>metrics.peak_at_start*25);assert.ok(metrics.max_peak_rel_err<.12);assert.ok(metrics.median_band_delta>.7&&metrics.tail_band_delta>.7);

const fs=require('node:fs'),path=require('node:path'),dest=process.argv[2];
if(!dest)throw Error('output destination required');
fs.writeFileSync(path.join(dest,'spectrum.js'),'// Synthetic non-musical sensor signal, native FFT analysis only. No audio asset.\nwindow.RS_SPECTRUM = '+JSON.stringify(v.meta)+';\nwindow.NZ_SIGNAL_PEAKS = '+JSON.stringify(v.peaks)+';\n',{flag:'wx'});
fs.writeFileSync(path.join(dest,'analysis.json'),JSON.stringify({...metrics,signal:'deterministic logarithmic non-musical sensor chirp plus seeded sensor noise',pcm_saved:false,soundtrack:false,band_count:48,wave_points:64,source_sr:SR,fft_size:N,peak_expected:'derived from actual Hann/Radix2 analysis'},null,2)+'\n',{flag:'wx'});
