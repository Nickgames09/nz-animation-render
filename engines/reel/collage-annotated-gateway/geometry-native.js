function point(s,n=0){return [start[0]+ux*s+uy*n,start[1]+uy*s-ux*n];}
function pose(t){const q=Math.max(0,t),s=S0+V0*q+.5*ACC*q*q,speed=V0+ACC*q,base=point(s),center=point(s,52*SCALE),wheels=[-AX,AX].map(o=>({c:point(s+o,R),contact:point(s+o),s:s+o}));return {s,speed,base,center,wheels,rot:(s-S0)/R};}
function shape(g,path,color,bounds,d=8,weight=4){g.save();g.shadowColor='#3b29184d';g.shadowOffsetX=4;g.shadowOffsetY=7;g.shadowBlur=6;g.fillStyle=color;g.fill(path);g.restore();engrave(g,path,...bounds,1,d);g.strokeStyle=C.ink;g.lineWidth=weight;g.stroke(path);}
function circP(x,y,r){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p;}
