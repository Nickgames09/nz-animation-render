(async()=>{
 // Diagnostic only. No render-video output, no relaxation of original gate.
 const c=document.querySelector(SHOWCASE.canvas),frames=[0,1,80,236,237,350,478,479];
 const debug=NZ_HERO_STAMP.diagnostic;
 const compareRGBA=async(a,b)=>{
  if(a===b)return {pngEqual:true,rgbaEqual:true,differentChannels:0,differentPixels:0,max:0,mean:0,bounds:null};
  const images=await Promise.all([a,b].map(async u=>{const im=new Image();im.src=u;await im.decode();const v=document.createElement('canvas');v.width=720;v.height=1280;const g=v.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,720,1280).data;}));
  let differentChannels=0,differentPixels=0,max=0,sum=0,minX=720,minY=1280,maxX=0,maxY=0;
  for(let i=0;i<images[0].length;i+=4){let pixel=false;for(let j=0;j<4;j++){const v=Math.abs(images[0][i+j]-images[1][i+j]);if(v){differentChannels++;pixel=true;max=Math.max(max,v);sum+=v;}}if(pixel){differentPixels++;const p=i/4,x=p%720,y=Math.floor(p/720);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
  return {pngEqual:false,rgbaEqual:differentChannels===0,differentChannels,differentPixels,max,mean:sum/images[0].length,bounds:differentPixels?[minX,minY,maxX,maxY]:null};
 };
 const round=async(name,flags={},raw=false)=>{
  Object.assign(debug,{finish:false,double:false,noGrain:false,...flags});
  for(let i=0;i<480;i++)NZ_HERO_STAMP.qa(i/60);
  async function cap(f){await renderAt(f/60);const final=c.toDataURL('image/png');const q=NZ_HERO_STAMP.probe();return {final,raw:raw?q.canvas.toDataURL('image/png'):null,pose:JSON.stringify([q.matrices,q.sealVisible])};}
  const first=new Map();for(const f of frames)first.set(f,await cap(f));
  const deltas=[];
  for(const f of [...frames].reverse()){const a=first.get(f),b=await cap(f);deltas.push({frame:f,poseEqual:a.pose===b.pose,final:await compareRGBA(a.final,b.final),raw:raw?await compareRGBA(a.raw,b.raw):null});}
  return {name,flags,raw,unique:new Set([...first.values()].map(v=>v.final)).size,exactFinal:deltas.every(v=>v.final.pngEqual),exactFinalRGBA:deltas.every(v=>v.final.rgbaEqual),exactRaw:raw?deltas.every(v=>v.raw.pngEqual):null,exactRawRGBA:raw?deltas.every(v=>v.raw.rgbaEqual):null,poseEqual:deltas.every(v=>v.poseEqual),deltas};
 };
 const rounds=[];
 rounds.push(await round("baseline_exact"));
 rounds.push(await round("baseline_with_raw",{},true));
 rounds.push(await round("finish_before_copy",{finish:true},true));
 rounds.push(await round("double_draw_and_finish",{finish:true,double:true},true));
 rounds.push(await round("grain_off_control",{noGrain:true},true));
 rounds.push(await round("baseline_repeat",{},false));
 Object.assign(debug,{finish:false,double:false,noGrain:false});
 return {diagnosticOnly:true,fullRender:false,frames,rounds};
})()