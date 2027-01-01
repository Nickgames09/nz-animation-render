// Recovered manual t→k route; derive beat from integer frame to avoid 4.8/1.6 precision error.
if(document.readyState!=='loading')throw Error('manual adapter must load synchronously');
const canvas=document.getElementById('c'),h=canvas.getContext('2d');
if(window.nzDef.init)window.nzDef.init();
window.nzSeek=(i,format='image/png')=>{if(!Number.isInteger(i)||i<0||i>=576)throw Error('bad frame');
 let t=i/60,j=Math.min(5,Math.floor(i/96)),u=(i%96)/60,k={t,i:j,u,p:u/1.6,words:STORY.beats[j].words};
 h.clearRect(0,0,720,1280);window.nzDef.scenes[j](h,k);
 return {frame:i,t,beat:j,state:window.NZ_QUOTE_TEST.pose(t),image:canvas.toDataURL(format)};
};
