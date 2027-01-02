export const N=540,FPS=60,RADII=[80,70],lanes=[[0,0,720,640],[0,640,720,1280]];
export function at(i){if(!Number.isInteger(i)||i<0||i>=N)throw Error('native index');const a=2*Math.PI*i/N, b=.7-2*Math.PI*1.2*i/N;return [{x:360+220*Math.cos(a),y:320+165*Math.sin(a),angle:a,r:RADII[0]},{x:360+215*Math.cos(b),y:960+174*Math.sin(b),angle:b,r:RADII[1]}];}
