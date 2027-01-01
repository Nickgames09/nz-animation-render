export const keys=[0,66,125,215,325,410,480,539];
const rows=(xs,phase)=>xs.map(target=>({target,phase}));
export const probe=[
 ...rows(keys,'warm-forward'),{target:270,phase:'separator'},
 ...rows(keys.slice().reverse(),'warm-reverse'),{target:271,phase:'separator'},
 ...rows(keys,'forward'),{target:272,phase:'separator'},
 ...rows(keys.slice().reverse(),'reverse'),
];
export const samplePairs=keys.map(target=>({target,forward:probe.findIndex(r=>r.target===target&&r.phase==='forward'),reverse:probe.findIndex(r=>r.target===target&&r.phase==='reverse')}));
