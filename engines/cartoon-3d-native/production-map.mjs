import {keys,probe,samplePairs as startPairs} from './probe-map.mjs';
const rows=(xs,phase)=>xs.map(target=>({target,phase}));
export const production=[
 ...probe,{target:273,phase:'separator'},
 ...Array.from({length:540},(_,target)=>({target,phase:'episode'})),
 {target:274,phase:'separator'},
 ...rows(keys,'post-forward'),{target:275,phase:'separator'},...rows(keys.slice().reverse(),'post-reverse')
];
export const prePairs=startPairs;
export const postPairs=keys.map(target=>({target,forward:production.findIndex(r=>r.target===target&&r.phase==='post-forward'),reverse:production.findIndex(r=>r.target===target&&r.phase==='post-reverse')}));
export const episodeOffset=36;
export const needsGpu=(row)=>row.phase!=='episode'||keys.includes(row.target);
export const keepPng=(row)=>['forward','reverse','post-forward','post-reverse','episode'].includes(row.phase);
