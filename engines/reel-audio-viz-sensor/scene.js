// Original generic sensor sweep fixture, silent. Native Reel FFT visualizer helpers retained.
RS.cues=()=>[];
(()=>{
 const {clamp,TAU}=RS,MONO='"Cascadia Mono", Consolas, monospace',N=72;let au,drawn;
 // NATIVE_VIZ_HELPERS
 RS.define({
  spectrum:true,step:60,
  // NATIVE_VIZ_BEFORE
  scenes:[(g,k)=>{
   const f=drawn.frame,peak=window.NZ_SIGNAL_PEAKS[f],R=178*(1+.03*au.level);drawn.radius=R;drawn.peak=peak;
   RS.text(g,'VARREDURA DE SENSOR',360,140,{font:MONO,size:32,weight:700,color:'#d9e2ff',align:'center'});
   num(g,'SINAL DE TESTE',360,194,23,'#8a91c5');
   ring(g,360,500,R,{len:130,w:9});
   disc(g,360,500,R-16,()=>{num(g,'PICO MEDIDO',0,-35,22,'#b8bbea');num(g,String(peak),0,28,65,'#ffffff');num(g,'Hz',0,71,26,'#5cd6ff');});
   num(g,'48 FAIXAS  •  FFT',360,810,27,'#b8bbea');
  }],
  after:(g,k)=>{
   wave(g,900,70);
   num(g,'FORMA DE ONDA',360,1005,26,'#b8bbea');
   num(g,'AMOSTRA '+String(drawn.frame+1).padStart(3,'0')+'/360',360,1080,27,'#dce5ff');
   num(g,'ANÁLISE VISUAL · SEM ÁUDIO',360,1160,19,'#8a91c5');
   RS.bloom(g,.45,14,{bright:.9,contrast:1.5});
   window.NZ_AUDIO_DRAWN=drawn;
  },
  transition:'cut',caption:()=>{}
 });
})();
