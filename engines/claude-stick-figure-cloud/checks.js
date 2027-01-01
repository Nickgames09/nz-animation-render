// Native rig measurements in the original 1080x1920 logical canvas. Not artistic approval.
window.measurePhysics=()=>{let reach=0,err=0,checks=0,penetrations=0,footError=0,completed=0,maxHandStep=0,maxRootStep=0,maxBlockStep=0,gripChecks=0,gripError=0,previous=null;
 for(let f=0;f<540;f++){const q=state(f/60),tx=(q.hand[0]-q.rootX)/S,ty=(q.hand[1]-q.rootY)/S;reach=Math.max(reach,Math.hypot(tx-.1,ty+.535)*S);
 const angles=ik(1,.1,-.535,tx,ty,.14,.13,1),p=limbPts(.1,-.535,1,...angles,.14,.13)[2];err=Math.max(err,Math.hypot(p[0]-tx,p[1]-ty)*S);
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const a=q.blocks[i].pos,b=q.blocks[j].pos;checks++;if(Math.abs(a[0]-b[0])<SIZE-1e-6&&Math.abs(a[1]-b[1])<SIZE-1e-6)penetrations++}
 for(const [side,targetX] of [[-1,480],[1,600]]){const angles=ik(side,side*.055,-.3,(targetX-q.rootX)/S,(GROUND-.026*S-q.rootY)/S,.155,.155,1);const foot=limbPts(side*.055,-.3,side,...angles,.155,.155)[2];footError=Math.max(footError,Math.abs(q.rootY+(foot[1]+.004+.022)*S-GROUND),Math.abs(q.rootX+foot[0]*S-targetX));}
 if(q.grip){gripChecks++;const a=q.blocks[q.idx].pos;gripError=Math.max(gripError,Math.hypot(q.hand[0]-a[0]-SIZE/2,q.hand[1]-a[1]));}
 if(previous){maxHandStep=Math.max(maxHandStep,Math.hypot(q.hand[0]-previous.hand[0],q.hand[1]-previous.hand[1]));maxRootStep=Math.max(maxRootStep,Math.hypot(q.rootX-previous.rootX,q.rootY-previous.rootY));for(let i=0;i<3;i++){const a=q.blocks[i].pos,b=previous.blocks[i].pos;maxBlockStep=Math.max(maxBlockStep,Math.hypot(a[0]-b[0],a[1]-b[1]));}}previous=q;completed=q.done;
 }return {reach,err,checks,penetrations,footError,completed,maxHandStep,maxRootStep,maxBlockStep,gripChecks,gripError};};
