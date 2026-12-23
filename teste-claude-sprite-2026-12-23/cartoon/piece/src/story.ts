// Plano de shots sincronizado aos timings REAIS da Voz C (timings.json,
// gerado por finalizar/voz.py a partir de ../linhas.json e copiado para ca;
// se a voz for regerada, recopiar ../voz/timings.json para src/timings.json).
import timings from "./timings.json";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION_S = timings.duration; // 32.67 s
export const DURATION_FRAMES = Math.ceil(timings.duration * FPS);

export type Line = { id: string; text: string; t0: number; t1: number };
export const LINES: Line[] = timings.lines.map((l) => ({
  id: l.id, text: l.text, t0: l.t0, t1: l.t1,
}));

/** inicio (s) de cada shot: corta ~0,15 s ANTES da linha que ele ilustra
 *  (regra da skill: o corte pousa 0-3 frames antes da palavra). */
export const SHOT_STARTS = [
  0,                          // 1 gancho verao: bloco de gelo + heroi suando (l1)
  LINES[1].t0 - 0.15,         // 2 lago congelado, serrando o gelo (l2)
  LINES[2].t0 - 0.15,         // 3 bloco enorme sobe do buraco (l3)
  LINES[3].t0 - 0.15,         // 4 deposito de serragem (l4)
  LINES[4].t0 - 0.15,         // 5 meses passam, neve vira verde (l5)
  LINES[5].t0 - 0.15,         // 6 carroca chega + copo (l6+l7, glide continuo)
];

export const shotAt = (t: number): number => {
  let s = 0;
  for (let i = 0; i < SHOT_STARTS.length; i++) if (t >= SHOT_STARTS[i]) s = i;
  return s;
};
export const shotEnd = (shot: number): number =>
  shot + 1 < SHOT_STARTS.length ? SHOT_STARTS[shot + 1] : DURATION_S;
