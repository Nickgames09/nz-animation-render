/* Original fictional island construction, tile positions fixed to native isometric grid. */
globalThis.NZ_DIORAMA_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Torre em construção'},{t:3,d:3,label:'Farol e casinha'},{t:6,d:3,label:'Baía completa'}],base=[],build=[];
 const key=(x,y,z)=>[x,y,z].join(','),keys=new Set;
 function B(x,y,z,c){const k=key(x,y,z);if(keys.has(k))throw Error('duplicate base '+k);keys.add(k);base.push({x,y,z,c});}
 function A(x,y,z,c,at){const k=key(x,y,z);if(keys.has(k))throw Error('duplicate build '+k);keys.add(k);build.push({x,y,z,c,at});}
 for(let x=-7;x<=7;x++)for(let y=-7;y<=7;y++){if(Math.abs(x)+Math.abs(y)>11)continue;const edge=Math.abs(x)>=6||Math.abs(y)>=6||Math.abs(x)+Math.abs(y)>=10,c=edge?'sand':(x>=-1&&x<=1&&y>0?'stone':'grass');for(let z=-2;z<=-1;z++)B(x,y,z,'dirt');B(x,y,0,c);}
 // Tower: grounded 3x3 layered decorative blocks, capped by colorful lantern.
 for(let z=1;z<=9;z++){const at=.48+(z-1)*.40;for(let x=-3;x<=-1;x++)for(let y=-3;y<=-1;y++){const c=z===1?'stone':z===8?'blue':z===9?'red':z===4||z===6?'red':(z===2&&x===-1&&y===-2?'dark':'white');A(x,y,z,c,at);}}
 A(-2,-2,10,'amber',3.85);
 // Cottage: grounded walls with a window/door and stepped decorative roof.
 for(let z=1;z<=4;z++)for(let x=2;x<=4;x++)for(let y=-1;y<=1;y++)A(x,y,z,z===1?'stone':z===4?'red':(y===1&&x===3&&z===2?'dark':x===4&&y===0&&z===3?'blue':'white'),4.20+(z-1)*.36);
 for(let x=2;x<=4;x++)A(x,0,5,'red',5.63);
 // Scenic pier on a sandy ledge and trees rooted directly in terrain.
 for(let x=2;x<=4;x++)for(let y=5;y<=6;y++)A(x,y,1,'wood',5.95+(y-5)*.17);
 for(const [i,x,y] of [[0,-5,2],[1,3,-5]]){const t=6.25+i*.32;A(x,y,1,'wood',t);A(x,y,2,'wood',t+.18);A(x,y,3,'leaf',t+.36);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])A(x+dx,y+dy,3,'leaf',t+.36);A(x,y,4,'leaf',t+.62);}
 for(const [i,x,y] of [[0,-4,5],[1,-2,5],[2,1,4],[3,4,3],[4,-5,-3]])A(x,y,1,i%2?'amber':'red',7.20+i*.13);
 build.sort((a,b)=>a.at-b.at);
 function boat(t){const x=25+130*Math.max(0,Math.min(9,t))/9,y=249+1.6*Math.sin(2.8*t);return{x,y,vx:130/9,roll:.10*Math.sin(2.8*t+.4),sail:.8*Math.sin(5.6*t)};}
 function wake(t){const a=[];for(let i=1;i<=14;i++){const age=i*.083,u=t-age;if(u<0)continue;const b=boat(u);a.push({x:b.x-19,y:b.y+2+Math.sin(u*6)*1.5,age,len:Math.max(1,12*(1-age/1.21))});}return a;}
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),count=build.filter(b=>b.at<=t).length,ox=Math.round(85+10*t/9),oy=Math.round(181-8*t/9),progress=count/build.length;return{t,count,progress,ox,oy,boat:boat(t),wake:wake(t),beam:t*.85};}
 return{duration,fps,beats,base,build,at,boat,wake};
})();
globalThis.STORY={title:'Farol da baía',duration:NZ_DIORAMA_PLAN.duration,fps:NZ_DIORAMA_PLAN.fps,beats:NZ_DIORAMA_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};