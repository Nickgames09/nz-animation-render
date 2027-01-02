'use strict';
const profiles={horizontal:{axis:0,origin:[200,620],period:4.2,direction:1},vertical:{axis:Math.PI/2,origin:[360,505],period:3.6,direction:-1}};
function preset(p){if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||!Object.hasOwn(profiles,p.perfil))throw Error('closed preset');return {...profiles[p.perfil],origin:[...profiles[p.perfil].origin]};}
function nativeState(t,c){if(!Number.isFinite(t)||t<0||t>=9)throw Error('time');const R=88,L=220,a=c.direction*t*2*Math.PI/c.period+.24,p=[R*Math.cos(a),R*Math.sin(a)],s=[p[0]+Math.sqrt(L*L-p[1]*p[1]),0];return {t,R,L,a,p,s,feed:-48+(t*60)*(91/512),theta:Math.atan2(-p[1],s[0]-p[0]),axis:c.axis,origin:c.origin};}
module.exports={preset,nativeState};
