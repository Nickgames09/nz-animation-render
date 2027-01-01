// Only redacted local HTTP status/path class, never URL query, port, third party or private input name.
const known=new Set(['/piece/piece.json','/piece/voice.json','/piece/voice/script.json','/piece/story.js','/engine/page.html','/engine/runtime.js','/engine/fonts/Montserrat-ExtraBold.ttf','/favicon.ico']);
export function localHttpFailure(raw,status,port){
 if(!Number.isInteger(status)||status<400||status>599)return null;
 try{const u=new URL(raw);if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||u.port!==String(port))return null;return {status,path:known.has(u.pathname)?u.pathname:'[redacted-local-path]'}}catch{return null}
}
