import { mountHud } from './hud-view.mjs';
const hud=mountHud(document.getElementById('hud'),window.NZ_CYBER_PLAN);
window.seekHUD=(frame)=>hud.seek(frame);
window.__hudReady=true;
