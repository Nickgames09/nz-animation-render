 if(checkOnly){
  const samples=[0,59,119,179,239,299,359,419,479,539],hashes=[];
  for(const f of samples){const a=await seek(f/60);await seek(0.22);const b=await seek(f/60);if(hash(a)!==hash(b))throw Error('grid seek not exact');hashes.push(hash(a))}
  if(new Set(hashes).size!==samples.length)throw Error('grid duplicate');
  const motion=[];
  for(let f=0;f<COUNT;f++){const m=await page.evaluate(t=>{window.renderAt(t);return window.NZ_PHYSICS_LAST},f/FPS);if(m.frame!==f||Math.abs(m.t-f/FPS)>1e-6)throw Error('actual state missing');motion.push(m)}
  fs.writeFileSync(path.join(folder,'motion-check.json'),JSON.stringify(motion,null,2));
  const sha=f=>hash(fs.readFileSync(f)),origin=JSON.parse(fs.readFileSync('envelope.json','utf8')).origem_sha256;
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(folder,'native-check.json'),JSON.stringify({schema:'nz-isometric-native-check/1',samples,hashes,seek_exact:true,native_states:540,source_sha256:sha('scene.js'),plan_sha256:sha('timeline.js'),brief_sha256:sha('brief.json'),renderer_sha256:sha('render.mjs'),compiled_sha256:sha('story.js'),origin_sha256:origin,motion_sha256:sha(path.join(folder,'motion-check.json')),render_executado:false,publicacao:false}));
 }
 if(!checkOnly){
