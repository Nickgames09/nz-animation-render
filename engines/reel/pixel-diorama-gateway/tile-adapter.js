/* Native MIT tile + painter; no old story or old palette. */
(()=>{
 const U=4,A=5,B=5,C={foot:['#54636b','#435259','#334048'],base:['#83949b','#65777c','#485c63'],indigo:['#7468d6','#4b439b','#302c6c'],azure:['#58b9df','#317eaa','#22516f'],coral:['#f39377','#b34845','#74362e'],ochre:['#f2cd78','#c08d42','#805e36']},tiles={};let V;
 const tile = (c) => { if (tiles[c]) return tiles[c]; const m = RS.mk(10, 11), g = m.getContext('2d'), [t, l, r] = C[c], f = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); }; f(4, 0, 2, 1, t); f(2, 1, 6, 1, t); f(0, 2, 10, 2, t); f(2, 4, 6, 1, t); f(4, 5, 2, 1, t); for (let x = 0; x < 10; x++) { const y = x < 5 ? 4 + Math.floor((x + 0) / 2) : 8 - Math.floor((x + 1) / 2) + 1; f(x, Math.min(6, Math.max(4, y)), 1, 5, x < 5 ? l : r); } return (tiles[c] = m); };
 // The native painter culls a covered cell only when all three neighbours exist.
 // Falling fractional layer has a true air gap; do not cull below it before contact.
 const draw = (g, ox, oy) => { const L = [...V.values()].filter(([x,y,z,c,dy]) => !(V.has(`${x + 1},${y},${z}`) && V.has(`${x},${y + 1},${z}`) && V.get(`${x},${y},${z + 1}`)?.[4]===dy)); L.sort((a,b)=>a[0]+a[1]+a[2]-a[4]/5-b[0]-b[1]-b[2]+b[4]/5||a[2]-b[2]);g.save();g.scale(U,U);g.imageSmoothingEnabled=false;for(const [x,y,z,c,dy] of L)g.drawImage(tile(c),Math.round(ox+(x-y)*A-5),Math.round(oy+(x+y)*2.5-z*B+dy));g.restore();};
 function paint(g,q){V=new Map(q.cells.map(b=>[[b.x,b.y,b.z].join(','),[b.x,b.y,b.z,b.c,b.dy]]));g.fillStyle='#dce6e8';g.fillRect(0,0,720,1280);draw(g,q.ox,q.oy);}
 globalThis.NZ_PIXEL_DRAW={paint};
})();
