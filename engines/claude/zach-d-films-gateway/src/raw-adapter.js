window.ready=document.fonts.ready.then(()=>true);
window.capturePhysical=()=>{
 renderer.setRenderTarget(null);renderer.render(renderPass.scene,renderPass.camera);renderer.getContext().finish();
 const raw=document.createElement('canvas');raw.width=360;raw.height=640;const g=raw.getContext('2d',{willReadFrequently:true});g.drawImage(renderer.domElement,0,0,360,640);
 const rgba=g.getImageData(0,0,360,640).data,N=360*640,rgb=new Uint8Array(N*3);
 for(let i=0;i<N;i++){rgb[3*i]=rgba[4*i];rgb[3*i+1]=rgba[4*i+1];rgb[3*i+2]=rgba[4*i+2];}
 // Return exact physical RGB bytes separately; these are never affected by Bloom/Bokeh/grade.
 let s='';for(let i=0;i<rgb.length;i+=8192)s+=String.fromCharCode(...rgb.subarray(i,i+8192));return btoa(s);
};
