'use strict';
const cfgs={
 axial:{w:[4.20,3.90,4.10,3.72,4.02],l:[5.6,5.25,5.4,5.10,5.3],thickness:[.28,.20,.30,.22,.26],gap:[.78,1.04,.90,1.12],aperture:[false,true,false,true,false],order:[3,2,1,0],turn:[-28,28]},
 alternado:{w:[4.28,3.80,4.12,3.88,4.20],l:[5.4,5.65,5.08,5.58,5.28],thickness:[.24,.28,.20,.30,.22],gap:[1.04,.80,1.18,.88],aperture:[true,false,true,false,true],order:[0,2,1,3],turn:[31,-25]},
};
function preset(p){if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||!Object.hasOwn(cfgs,p.perfil))throw Error('closed preset');return JSON.parse(JSON.stringify(cfgs[p.perfil]));}
function motionAt(t,c){if(!Number.isFinite(t)||t<0||t>=8)throw Error('time');const cl=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)},mix=(a,b,q)=>a+(b-a)*q;
 // Each independent clearance grows from initially exact contact. No layer overtakes another.
 const gaps=c.gap.map((v,i)=>v*ease((t-.08-c.order.indexOf(i)*.23)/6.5));
 const panel=ease((t-.85)/2.9),progress=t/8;
 return{t,gaps,rotationY:mix(c.turn[0],c.turn[1],progress),rotationX:mix(-2,3,progress),lookY:.65+2.25*ease(t/7.5),distance:37+9*ease(t/7.5),elevation:mix(52,26,ease(t/7.5)),layoutWidth:mix(820,510,panel),layoutHeight:mix(1060,1040,panel),centerX:mix(535,335,panel),centerY:905};
}
function labelAt(t,index){const c=x=>Math.max(0,Math.min(1,x)),q=x=>{x=c(x);return x*x*(3-2*x)},start=4.0+index*.31;return{leader:q((t-start)/.32),text:q((t-start-.15)/.36)};}
module.exports={preset,motionAt,labelAt};
