// One scoped native gaze anticipation: same timing and action, only independent head angles change.
export function anticipateHead(s){
 if(!s||!Number.isFinite(s.frame)||s.frame<0||s.frame>=150||!Number.isFinite(s.headPitch)||!Number.isFinite(s.headTurn))throw Error('Invalid head anticipation state');
 if(s.frame>=9)return s;
 const k=s.frame/9,w=1-k*k*(3-2*k);
 return {...s,headPitch:s.headPitch-18*w,headTurn:s.headTurn-24*w};
}
export function withHeadAnticipation(t){
 if(!t||t.FPS!==30||t.DURATION!==5||t.FRAME_COUNT!==150||t.START!==0||t.END!==150||typeof t.stateAtFrame!=='function'||typeof t.stateAt!=='function')throw Error('Unexpected native anticipation scope');
 return {...t,stateAtFrame:f=>anticipateHead(t.stateAtFrame(f)),stateAt:seconds=>anticipateHead(t.stateAt(seconds))};
}
