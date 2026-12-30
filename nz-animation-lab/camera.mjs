// Original NZ camera: normalized world coordinates, zoom relative to viewport.
export function cameraAt(keys,t){
 if(!Array.isArray(keys)||!keys.length||!Number.isFinite(t))throw new RangeError('Invalid camera timeline');
 for(let i=0;i<keys.length;i++){
 const k=keys[i];if(![k.t,k.x,k.y,k.zoom].every(Number.isFinite)||k.zoom<=0||(i&&k.t<=keys[i-1].t))throw new RangeError('Invalid keyframe');
 }
 const read=k=>({x:k.x,y:k.y,zoom:k.zoom});
 if(t<=keys[0].t)return read(keys[0]);
 for(let i=1;i<keys.length;i++)if(t<=keys[i].t){
 const a=keys[i-1],b=keys[i];let u=(t-a.t)/(b.t-a.t);u=u*u*(3-2*u);
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,zoom:a.zoom+(b.zoom-a.zoom)*u};
 }
 return read(keys[keys.length-1]);
}
export function parallax(camera,depth){
 if(!Number.isFinite(depth)||depth<0||depth>1)throw new RangeError('Invalid depth');
 return {x:camera.x*depth,y:camera.y*depth,zoom:1+(camera.zoom-1)*depth};
}
