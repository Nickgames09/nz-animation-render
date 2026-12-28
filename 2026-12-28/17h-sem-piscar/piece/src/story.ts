// Plano de shots sincronizado aos timings REAIS da Voz C (timings.json,
// gerado por ../gen_voice.py e copiado para ca; se a voz for regerada,
// recopiar ../voz/timings.json para src/timings.json).
import timings from "./timings.json";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION_S = timings.duration; // 29.658 s
export const DURATION_FRAMES = Math.ceil(timings.duration * FPS); // 890

export type Line = { id: string; text: string; t0: number; t1: number };
export const LINES: Line[] = timings.lines.map((l) => ({
  id: l.id, text: l.text, t0: l.t0, t1: l.t1,
}));

/** 8 microcenas, uma por frase: corta ~0,12 s ANTES da linha que ilustra
 *  (regra da skill: o corte pousa 0-3 frames antes da palavra).
 *  1 gancho mesa/ventilador/relogio (l1) · 2 olho-deserto secando (l2) ·
 *  3 parque piscando normal, contador 0->20 (l3) · 4 palpebra-limpador
 *  espalha o filme (l4) · 5 as 3 camadinhas + poeira varrida (l5) ·
 *  6 vento/ardor/embaca (l6) · 7 lagrima forcada + piscada (l7) ·
 *  8 volta a mesa do gancho, PISCA x AGUENTA (l8). */
export const SHOT_STARTS = [
  0,
  LINES[1].t0 - 0.12,
  LINES[2].t0 - 0.12,
  LINES[3].t0 - 0.12,
  LINES[4].t0 - 0.12,
  LINES[5].t0 - 0.12,
  LINES[6].t0 - 0.12,
  LINES[7].t0 - 0.12,
];

export const shotAt = (t: number): number => {
  let s = 0;
  for (let i = 0; i < SHOT_STARTS.length; i++) if (t >= SHOT_STARTS[i]) s = i;
  return s;
};
export const shotEnd = (shot: number): number =>
  shot + 1 < SHOT_STARTS.length ? SHOT_STARTS[shot + 1] : DURATION_S;
