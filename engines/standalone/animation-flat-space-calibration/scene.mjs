import {at,N,RADII} from './timeline.mjs';
const canvas=document.getElementById('c'),g=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),palette=[['#b6e1b1','#639b80','#ceeac0','#90c99e'],['#f0ab83','#c66f67','#f6c4a0','#da8c76']];
const sprites=await Promise.all(RADII.map(async(r,k)=>{const node=planet(0,0,r,palette[k],{}),xml=new XMLSerializer().serializeToString(node),R=r*1.4,img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+2*R+'" height="'+2*R+'" viewBox="'+(-R)+' '+(-R)+' '+2*R+' '+2*R+'"><defs><filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="4"/></filter><filter id="soft" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2"/></filter></defs>'+xml+'</svg>');await img.decode();return img;}));
window.frame=(i,hide=-1)=>{const q=at(i);g.fillStyle='#203137';g.fillRect(0,0,720,1280); // fixed neutral technical field; no stars/twinkle
g.strokeStyle='#445b60';g.lineWidth=2;for(let k=0;k<2;k++){g.beginPath();g.ellipse(360,k?960:320,k?215:220,k?174:165,0,0,2*Math.PI);g.stroke();}
for(let k=0;k<2;k++){if(k===hide)continue;const p=q[k],d=RADII[k]*2.8;g.drawImage(sprites[k],p.x-d/2,p.y-d/2,d,d);}
return q;};
window.__ready=true;window.frame(0);
