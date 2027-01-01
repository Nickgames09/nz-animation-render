// Recovered manual t→k compositing route: no RS.renderAt equivalence claimed.
if(document.readyState!=='loading')throw Error('manual adapter must load synchronously');
const canvas=document.getElementById('c'),h=canvas.getContext('2d');
if(window.nzDef.init)window.nzDef.init();
window.nzSeek=(i,format='image/png')=>{if(!Number.isInteger(i)||i<0||i>=576)throw Error('bad frame');
 let t=i/60,j=Math.min(5,Math.floor(t/1.6)),k={t,i:j,u:t-j*1.6,p:(t-j*1.6)/1.6,words:STORY.beats[j].words};
 h.clearRect(0,0,720,1280);window.nzDef.scenes[j](h,k);window.RS.caption(h,k,window.nzDef.caption);
 return {frame:i,t,beat:j,state:window.NZ_STAT_TEST.pose(t),image:canvas.toDataURL(format)};
};
