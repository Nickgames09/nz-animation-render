/* Original cut-paper cycling story; virtual paper motion only. */
globalThis.NZ_COLLAGE_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Saída'},{t:3,d:3,label:'Pela vila'},{t:6,d:3,label:'Chegada'}],r=70,wheelY=40,roadY=835,x0=235,halfWidth=202,hip=[-36,-70],leg1=73,leg2=72,crank=23;
 function knee(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),l=(leg1*leg1-leg2*leg2+d*d)/(2*d),h=Math.sqrt(Math.max(0,leg1*leg1-l*l));return[a[0]+dx/d*l+dy/d*h,a[1]+dy/d*l-dx/d*h];}
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),x=x0+250*t/9,scroll=t*105,y=roadY-wheelY-r,roll=(x-x0+scroll)/r,pedal=t*4.3,legs=[0,1].map(i=>{const a=pedal+i*Math.PI,foot=[crank*Math.cos(a),30+crank*Math.sin(a)];return{foot,knee:knee(hip,foot)};});return{t,x,y,scroll,roll,pedal,legs};}
 return{duration,fps,beats,r,wheelY,roadY,x0,halfWidth,hip,leg1,leg2,crank,at};
})();
globalThis.STORY={title:'Pedal pelo bairro',duration:NZ_COLLAGE_PLAN.duration,fps:NZ_COLLAGE_PLAN.fps,beats:NZ_COLLAGE_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};