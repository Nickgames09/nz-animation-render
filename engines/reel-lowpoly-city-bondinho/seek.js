(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,120,240,360,461,462,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_CITY_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let maxCableError=0,minCity=Infinity,minStation=Infinity,minCamera=Infinity,prev=-Infinity,firstArrived=null,bounds=[Infinity,Infinity,-Infinity,-Infinity],startZ=null,endZ=null,startY=null,endY=null;
 for(let i=0;i<540;i++){
  const q=NZ_CITY.qa(i/60);
  if(q.blocked!==0)throw Error("station blocks cabin window at frame "+i);
  if(!Number.isFinite(q.cabinBottom)||!q.cabinBox.every(Number.isFinite))throw Error("invalid cabin geometry "+i);
  if(q.u<prev-1e-9)throw Error("trajectory reversed");
  prev=q.u;maxCableError=Math.max(maxCableError,...q.wheelErrors);minCity=Math.min(minCity,q.cityClearance);minStation=Math.min(minStation,q.stationClearance);minCamera=Math.min(minCamera,q.cameraCorridor);
  if(i===0){startZ=q.z;startY=q.roofY;}endZ=q.z;endY=q.roofY;
  if(q.arrived){if(firstArrived===null)firstArrived=i;if(!Number.isFinite(q.arrivalStep)||Math.abs(q.arrivalStep-.08)>1e-5)throw Error("platform contact mismatch");}
  for(const b of [q.cabinBox,...q.wheelBoxes]){bounds=[Math.min(bounds[0],b[0]),Math.min(bounds[1],b[1]),Math.max(bounds[2],b[2]),Math.max(bounds[3],b[3])];if(b[0]<18||b[2]>702||b[1]<210||b[3]>1000)throw Error("crop "+i+" "+b);}
 }
 if(maxCableError>.006||minCity<1.8||minStation<.07||minCamera<1||firstArrived!==462||startZ-endZ<24||endY-startY<3.6)throw Error("trajectory/contact clearance");
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {station_visibility_frames:540,poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,max_cable_error:maxCableError,min_city_clearance:minCity,min_station_clearance:minStation,min_camera_corridor:minCamera,arrival_frame:firstArrived,travel_z:startZ-endZ,elevation_gain:endY-startY,screen_bounds:bounds};
})()
