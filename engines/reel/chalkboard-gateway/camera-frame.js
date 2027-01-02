let stage,stageG;
function camera(t){const p=clamp(t*60/539),z=1+.10*Math.sin(Math.PI*p)+.02*p;return{x:(720-720*z)*.5+4*Math.sin(2*Math.PI*p),y:(1280-1280*z)*(.05+.9*p),z}}
function frame(g,k){
 stageG.setTransform(1,0,0,1,0,0);stageG.globalAlpha=1;stageG.globalCompositeOperation='source-over';stageG.clearRect(0,0,720,1280);scene(stageG,k);
 const a=camera(k.t);g.drawImage(stage,a.x,a.y,720*a.z,1280*a.z)
}

