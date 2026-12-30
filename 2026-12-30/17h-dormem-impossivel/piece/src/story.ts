// Plano de shots sincronizado aos timings REAIS da Voz C (timings.json,
// gerado por ../gen_voz.py e copiado para ca; se a voz for regerada,
// recopiar ../voz/timings.json para src/timings.json).
import timings from "./timings.json";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION_S = timings.duration; // 35.767 s
export const DURATION_FRAMES = Math.ceil(timings.duration * FPS); // 1073

export type Line = { id: string; text: string; t0: number; t1: number };
export const LINES: Line[] = timings.lines.map((l) => ({
  id: l.id, text: l.text, t0: l.t0, t1: l.t1,
}));

/** 8 microcenas, uma por frase: corta ~0,12 s ANTES da linha que ilustra.
 *  1 gancho 3 faixas (morcego/lontras/golfinho ja dormindo) (l1) ·
 *  2 nº3 morcego de cabeca p/ baixo na caverna (l2) ·
 *  3 close pes/tendoes travados no galho, gravidade (l3) ·
 *  4 nº2 lontras de mao dada na superficie (l4) ·
 *  5 correnteza + kelp, par segurado nao vai embora (l5) ·
 *  6 nº1 golfinho submerso, cerebro metade/metade (l6) ·
 *  7 golfinho sobe p/ respirar, metades trocam (l7) ·
 *  8 podio 3-2-1, voto MORCEGO x LONTRA x GOLFINHO (l8). */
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
