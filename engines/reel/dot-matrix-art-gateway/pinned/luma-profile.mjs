export function lumaProfile(style,profile='standard'){
 if(profile==='standard')return Object.freeze({minMean:20,minBright:.15,minContrast:60});
 if(profile==='black-typography'&&style==='reel-skills-kinetic-black')return Object.freeze({minMean:8,minBright:.04,minContrast:180});
 throw Error('unapproved luma profile');
}
export function lumaPass(q,p){
 return [q?.mean,q?.bright,q?.min,q?.max].every(Number.isFinite)&&q.mean>=p.minMean&&q.bright>=p.minBright&&q.max-q.min>=p.minContrast;
}
