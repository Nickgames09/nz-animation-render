// NZ cartoon-3d-short (teste 2026-12-23) — cena 100% original.
// "Se voce quisesse gelo no verao de 1800..." — SE_VOCE historico encenado
// em paper-diorama: personagens 2D articulados (planos finos com margem de
// papel branca) num mundo 3D three.js dentro do Remotion, camera alta
// olhando para a maquete (mecanica do template diorama da skill
// fahniazz/shorts-studio-skills, MIT — nenhum codigo/asset dela copiado).
// Sem pos-processamento pesado (sem DOF/bloom/AO): o render de teste roda
// em GitHub Actions sem GPU (GL swangle) e precisa ser leve.
// Tudo e funcao pura do frame: nenhum relogio, nenhum aleatorio em runtime.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { FPS, HEIGHT, LINES, WIDTH, shotAt, shotEnd, SHOT_STARTS } from "./story";

// ---------- utilidades deterministicas ----------
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixCol = (a: string, b: string, t: number) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t)).getHexString();

// ---------- primitivas de papel ----------
type P = {
  p?: [number, number, number]; r?: [number, number, number];
  s?: [number, number, number]; c: string; o?: number; flat?: boolean;
};
const mat = (c: string, o = 1, flat = false) =>
  flat
    ? <meshBasicMaterial color={c} transparent={o < 1} opacity={o} />
    : <meshStandardMaterial color={c} roughness={0.92} metalness={0} transparent={o < 1} opacity={o} />;

const Box: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />{mat(c, o, flat)}
  </mesh>
);
const Cyl: React.FC<P & { segN?: number }> = ({ p, r, s = [1, 1, 1], c, o, flat, segN = 24 }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <cylinderGeometry args={[0.5, 0.5, 1, segN]} />{mat(c, o, flat)}
  </mesh>
);
const Cone: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <coneGeometry args={[0.5, 1, 20]} />{mat(c, o, flat)}
  </mesh>
);
const Sph: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <sphereGeometry args={[0.5, 20, 14]} />{mat(c, o, flat)}
  </mesh>
);
/** disco plano virado para a camera (peca de papel do personagem/cenario) */
const Disc: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow>
    <circleGeometry args={[0.5, 28]} />{mat(c, o, flat)}
  </mesh>
);

// ---------- personagem 2D articulado (original) ----------
// Silhueta limpa, membros conectados nos pivos (ombro/quadril), margem de
// papel branca atras das pecas principais, idle sempre (respira/balanca).
export type Palette = { coat: string; pants: string; hat: string; skin: string; scarf?: string };
export const HERO: Palette = { coat: "#1f7a8c", pants: "#5b4636", hat: "#e9b44c", skin: "#f2c49b", scarf: "#c94f4f" };
export const WORKER: Palette = { coat: "#b0563a", pants: "#3e4a5a", hat: "#7a4a2b", skin: "#c98a5e", scarf: "#e9b44c" };

type CharProps = {
  t: number; pal: Palette; p: [number, number, number]; ry?: number; scale?: number;
  armL?: number; armR?: number; legL?: number; legR?: number; lean?: number;
  headTilt?: number; expr?: "hot" | "work" | "happy" | "wow" | "calm"; seed?: number;
};
const Character: React.FC<CharProps> = ({
  t, pal, p, ry = 0, scale = 1, armL = 0.15, armR = -0.15,
  legL = 0, legR = 0, lean = 0, headTilt = 0, expr = "calm", seed = 0,
}) => {
  const breathe = Math.sin(t * 2.1 + seed) * 0.012;
  const sway = Math.sin(t * 1.3 + seed * 2) * 0.02;
  const blink = (t + seed * 0.7) % 3.4 > 3.28 ? 0.12 : 1;
  const mouthY = expr === "happy" ? 1.66 : expr === "hot" ? 1.63 : 1.65;
  const arm = (side: 1 | -1, ang: number) => (
    <group position={[side * 0.34, 1.42, 0]} rotation={[0, 0, ang]}>
      <Box p={[0, -0.3, -0.025]} s={[0.21, 0.68, 0.03]} c="#fffaf0" />
      <Box p={[0, -0.3, 0]} s={[0.16, 0.64, 0.07]} c={pal.coat} />
      <Disc p={[0, -0.66, 0.02]} s={[0.17, 0.17, 1]} c={pal.skin} />
    </group>
  );
  const leg = (side: 1 | -1, ang: number) => (
    <group position={[side * 0.16, 0.8, 0]} rotation={[0, 0, ang]}>
      <Box p={[0, -0.34, 0]} s={[0.19, 0.72, 0.08]} c={pal.pants} />
      <Box p={[0.03, -0.76, 0.05]} s={[0.26, 0.1, 0.16]} c="#33241a" />
    </group>
  );
  return (
    <group position={p} rotation={[0, ry, sway]} scale={[scale, scale * (1 + breathe), scale]}>
      {leg(-1, legL)}{leg(1, legR)}
      <group rotation={[0, 0, lean]}>
        <Box p={[0, 1.14, -0.03]} s={[0.72, 0.86, 0.03]} c="#fffaf0" />
        <Box p={[0, 1.14, 0]} s={[0.64, 0.8, 0.1]} c={pal.coat} />
        <Box p={[0, 0.82, 0.06]} s={[0.66, 0.1, 0.04]} c="#33241a" />
        <Box p={[0, 1.14, 0.06]} s={[0.07, 0.72, 0.03]} c="#fffaf0" o={0.85} />
        {pal.scarf && <Box p={[0, 1.5, 0.05]} s={[0.5, 0.14, 0.06]} c={pal.scarf} />}
        {arm(-1, armL)}{arm(1, armR)}
        <group position={[0, 1.86, 0]} rotation={[0, 0, headTilt + Math.sin(t * 0.9 + seed) * 0.03]}>
          <Disc p={[0, 0, -0.03]} s={[0.76, 0.76, 1]} c="#fffaf0" />
          <Disc p={[0, 0, 0]} s={[0.68, 0.68, 1]} c={pal.skin} />
          {expr === "hot" && <>
            <Disc p={[-0.2, -0.1, 0.02]} s={[0.18, 0.12, 1]} c="#e88a6a" o={0.8} flat />
            <Disc p={[0.2, -0.1, 0.02]} s={[0.18, 0.12, 1]} c="#e88a6a" o={0.8} flat />
          </>}
          <Disc p={[-0.13, 0.05, 0.03]} s={[0.09, 0.11 * blink, 1]} c="#26221f" flat />
          <Disc p={[0.13, 0.05, 0.03]} s={[0.09, 0.11 * blink, 1]} c="#26221f" flat />
          <Box p={[0, -0.06, 0.03]} s={[0.05, 0.1, 0.02]} c="#d99a6c" flat />
          {expr === "wow"
            ? <Disc p={[0, mouthY - 1.86, 0.03]} s={[0.13, 0.16, 1]} c="#7a3b2e" flat />
            : <mesh position={[0, mouthY - 1.86 + (expr === "happy" ? 0.03 : 0), 0.03]}
                rotation={[0, 0, expr === "happy" ? Math.PI : expr === "hot" ? 0.25 : Math.PI * 0.92]}>
                <torusGeometry args={[0.1, 0.018, 8, 20, Math.PI]} />
                <meshBasicMaterial color="#7a3b2e" />
              </mesh>}
          <Box p={[0, 0.3, 0.01]} s={[0.82, 0.07, 0.2]} c={pal.hat} />
          <Box p={[0, 0.44, 0]} s={[0.5, 0.24, 0.16]} c={pal.hat} />
          <Box p={[0, 0.35, 0.02]} s={[0.52, 0.07, 0.18]} c="#33241a" o={0.55} />
        </group>
      </group>
    </group>
  );
};

// ---------- cenario paper-diorama ----------
const Tree: React.FC<{ p: [number, number, number]; s?: number; c?: string; snow?: number }> =
  ({ p, s = 1, c = "#2e7d5b", snow = 0 }) => (
    <group position={p} scale={[s, s, s]}>
      <Cyl p={[0, 0.35, 0]} s={[0.22, 0.7, 0.22]} c="#6b4a2f" />
      <Cone p={[0, 1.15, 0]} s={[1.5, 1.7, 1.5]} c={c} />
      <Cone p={[0, 1.85, 0]} s={[1.1, 1.4, 1.1]} c={c} />
      {snow > 0 && <Cone p={[0, 2.32, 0]} s={[0.62, 0.55, 0.62]} c="#ffffff" o={snow} />}
    </group>
  );

const House: React.FC<{ p: [number, number, number]; ry?: number; wall?: string; roof?: string; s?: number }> =
  ({ p, ry = 0, wall = "#f3e2c2", roof = "#b0563a", s = 1 }) => (
    <group position={p} rotation={[0, ry, 0]} scale={[s, s, s]}>
      <Box p={[0, 0.8, 0]} s={[1.9, 1.6, 1.5]} c={wall} />
      <Cone p={[0, 2.05, 0]} r={[0, Math.PI / 4, 0]} s={[2.9, 1.0, 2.3]} c={roof} />
      <Box p={[-0.45, 0.55, 0.77]} s={[0.5, 1.1, 0.06]} c="#6b4a2f" />
      <Box p={[0.5, 1.0, 0.77]} s={[0.55, 0.55, 0.06]} c="#ffe9a8" flat />
      <Box p={[0.5, 1.0, 0.8]} s={[0.06, 0.55, 0.03]} c="#6b4a2f" flat />
      <Box p={[0.5, 1.0, 0.8]} s={[0.55, 0.06, 0.03]} c="#6b4a2f" flat />
    </group>
  );

const IceBlock: React.FC<{ p: [number, number, number]; s?: number; ry?: number; o?: number }> =
  ({ p, s = 1, ry = 0, o = 0.92 }) => (
    <group position={p} rotation={[0, ry, 0]} scale={[s, s, s]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.95, 0.95, 0.95]} />
        <meshStandardMaterial color="#a8dcf5" roughness={0.18} metalness={0}
          transparent opacity={o} emissive="#3d7ea6" emissiveIntensity={0.18} />
      </mesh>
      <Box p={[-0.2, 0.18, 0.49]} s={[0.5, 0.07, 0.02]} c="#ffffff" o={0.75} flat />
      <Box p={[0.24, -0.22, 0.49]} s={[0.34, 0.06, 0.02]} c="#ffffff" o={0.55} flat />
    </group>
  );

const Sun: React.FC<{ p: [number, number, number]; s?: number; t: number }> = ({ p, s = 1, t }) => (
  <group position={p} scale={[s, s, s]}>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + t * 0.05;
      return <Box key={i} p={[Math.cos(a) * 0.85, Math.sin(a) * 0.85, -0.05]}
        r={[0, 0, a]} s={[0.42, 0.13, 0.05]} c="#f6c453" flat />;
    })}
    <Disc p={[0, 0, 0]} s={[1.25, 1.25, 1]} c="#ffd66e" flat />
    <Disc p={[0, 0, 0.02]} s={[1.0, 1.0, 1]} c="#ffe9a8" flat />
  </group>
);

const Cloud: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={[s, s, s]}>
    <Sph p={[0, 0, 0]} s={[1.6, 0.7, 0.5]} c="#ffffff" flat />
    <Sph p={[-0.55, -0.08, 0]} s={[1.0, 0.55, 0.45]} c="#ffffff" flat />
    <Sph p={[0.55, -0.08, 0]} s={[1.05, 0.6, 0.45]} c="#ffffff" flat />
  </group>
);

/** base da maquete: chao em camadas de papel + colinas ao fundo */
const DioramaBase: React.FC<{ ground: string; hill: string; path?: string }> = ({ ground, hill, path }) => (
  <group>
    <Cyl p={[0, -0.16, -1]} s={[17, 0.32, 15]} c="#8a6844" />
    <Cyl p={[0, -0.02, -1]} s={[16.4, 0.08, 14.4]} c={ground} />
    {path && <Box p={[0, 0.035, 0.9]} s={[7.5, 0.05, 1.7]} c={path} />}
    <Sph p={[-4.6, -0.5, -6.5]} s={[7, 3.2, 3]} c={hill} />
    <Sph p={[4.4, -0.7, -7]} s={[8, 3.8, 3.2]} c={hill} />
    <Sph p={[0, -1.1, -8.5]} s={[9, 4.2, 3]} c={mixCol(hill, "#ffffff", 0.18)} />
  </group>
);

const Particles: React.FC<{
  t: number; n: number; area: [number, number, number]; base: [number, number, number];
  fall: number; size: number; c: string; seed?: number;
}> = ({ t, n, area, base, fall, size, c, seed = 0 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const x = base[0] + (rnd(i + seed) - 0.5) * area[0] + Math.sin(t * 1.4 + i) * 0.08;
      const y = base[1] + area[1] * (1 - ((t * fall + rnd(i + seed + 50)) % 1));
      const z = base[2] + (rnd(i + seed + 90) - 0.5) * area[2];
      return <Sph key={i} p={[x, y, z]} s={[size, size, size]} c={c} flat />;
    })}
  </group>
);

// ---------- camera ----------
type CamKey = { pos: [number, number, number]; look: [number, number, number]; fov: number };
const CAMS: [CamKey, CamKey][] = [
  // 1 gancho verao (perto, bloco grande no quadro)
  [{ pos: [0.35, 2.6, 6.9], look: [0.05, 1.05, 0], fov: 42 },
   { pos: [-0.15, 2.35, 6.1], look: [0, 1.0, 0], fov: 42 }],
  // 2 lago congelado (aberto, de cima da maquete)
  [{ pos: [-0.7, 3.6, 8.6], look: [0, 0.8, -0.6], fov: 44 },
   { pos: [0.55, 3.2, 7.9], look: [0.1, 0.85, -0.4], fov: 44 }],
  // 3 bloco sobe
  [{ pos: [1.5, 2.9, 7.4], look: [-0.1, 1.0, -0.3], fov: 43 },
   { pos: [0.7, 2.5, 6.6], look: [-0.15, 1.1, -0.2], fov: 43 }],
  // 4 deposito de serragem
  [{ pos: [-0.9, 3.1, 8.2], look: [0.1, 1.1, -1], fov: 43 },
   { pos: [-0.25, 2.7, 7.3], look: [0.1, 1.05, -0.8], fov: 43 }],
  // 5 meses passam (orbita lenta)
  [{ pos: [-2.6, 3.4, 7.6], look: [0, 1.0, -0.8], fov: 44 },
   { pos: [2.6, 3.4, 7.6], look: [0, 1.0, -0.8], fov: 44 }],
  // 6 carroca chega -> glide ate o copo (l6+l7)
  [{ pos: [0.9, 3.0, 8.4], look: [-0.2, 1.0, 0], fov: 43 },
   { pos: [-0.6, 2.15, 5.2], look: [-0.75, 1.2, 0.5], fov: 40 }],
];

const CameraRig: React.FC<{ t: number; shot: number }> = ({ t, shot }) => {
  const { camera } = useThree();
  const a = CAMS[shot][0], b = CAMS[shot][1];
  const u = seg(t, SHOT_STARTS[shot], shotEnd(shot));
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(lerp(a.pos[0], b.pos[0], u), lerp(a.pos[1], b.pos[1], u), lerp(a.pos[2], b.pos[2], u));
  cam.lookAt(lerp(a.look[0], b.look[0], u), lerp(a.look[1], b.look[1], u), lerp(a.look[2], b.look[2], u));
  const fov = lerp(a.fov, b.fov, u);
  if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  return null;
};

// ---------- shots ----------
const Shot1Hook: React.FC<{ t: number }> = ({ t }) => {
  const wipe = Math.sin(t * 5.2) * 0.35;             // enxuga o suor
  const drip = (t * 0.9) % 1;
  return (
    <group>
      <DioramaBase ground="#7fb069" hill="#5d9c6e" path="#d9b380" />
      <Sun p={[2.9, 4.4, -5.5]} s={1.15} t={t} />
      <Cloud p={[-3.1, 4.3, -5.8]} s={0.9} />
      <House p={[-2.7, 0, -3.4]} ry={0.35} s={1.05} />
      <Tree p={[3.0, 0, -3.2]} s={1.25} />
      <Tree p={[-3.6, 0, -1.6]} s={0.95} />
      {/* bloco gigante derretendo: o payoff ja no frame 1 */}
      <IceBlock p={[0.85, 0.62, 0.1]} s={1.3} ry={0.3} />
      <Cyl p={[0.85, 0.03, 0.35]} s={[1.9, 0.05, 1.5]} c="#7ec8e3" o={0.75} />
      <Sph p={[0.45, 1.25 - drip * 1.1, 0.62]} s={[0.09, 0.14, 0.09]} c="#bfe9ff" flat />
      <Character t={t} pal={HERO} p={[-0.72, 0, 0.35]} expr="hot" seed={1}
        armR={-2.5 + wipe} armL={0.55 + Math.sin(t * 5.2 + 1) * 0.18} lean={0.06} />
      {/* gotas de suor */}
      {[0, 1, 2].map((i) => {
        const ph = (t * 1.1 + i / 3) % 1;
        return <Sph key={i} p={[-0.72 + (i - 1) * 0.34, 2.25 - ph * 0.5, 0.55]}
          s={[0.07, 0.11, 0.07]} c="#8fd3f4" flat />;
      })}
      <Particles t={t} n={14} area={[6, 2.6, 2]} base={[0, 0.4, -1]} fall={0.12} size={0.05} c="#fff3b0" seed={7} />
    </group>
  );
};

const Saw: React.FC<{ p: [number, number, number]; t: number }> = ({ p, t }) => (
  <group position={[p[0] + Math.sin(t * 7) * 0.16, p[1], p[2]]} rotation={[0, 0, -0.35]}>
    <Box s={[1.15, 0.16, 0.04]} c="#c9d4dc" />
    <Box p={[-0.68, 0.05, 0]} s={[0.24, 0.3, 0.07]} c="#8a5a33" />
    {Array.from({ length: 9 }, (_, i) => (
      <Box key={i} p={[-0.48 + i * 0.12, -0.11, 0]} s={[0.07, 0.07, 0.04]} c="#c9d4dc" />
    ))}
  </group>
);

const WinterSet: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <DioramaBase ground="#eef4f8" hill="#d7e6ef" />
    <Sun p={[-3.2, 4.2, -5.5]} s={0.8} t={t} />
    <Cloud p={[2.8, 4.5, -5.8]} />
    <Tree p={[-3.3, 0, -3.4]} s={1.3} c="#2b6a52" snow={0.9} />
    <Tree p={[3.4, 0, -3.1]} s={1.15} c="#2b6a52" snow={0.9} />
    <Tree p={[2.2, 0, -4.3]} s={0.95} c="#357a5e" snow={0.85} />
    <Tree p={[-2.1, 0, -4.4]} s={0.9} c="#357a5e" snow={0.85} />
    {/* lago congelado com grade de cortes */}
    <Cyl p={[0, 0.04, 0.2]} s={[6.4, 0.09, 4.6]} c="#bfe3f2" />
    {[-1.6, -0.55, 0.55, 1.6].map((x) => (
      <Box key={x} p={[x, 0.1, 0.2]} s={[0.05, 0.03, 3.6]} c="#eaf7fd" flat />
    ))}
    {[-0.9, 0.2, 1.2].map((z) => (
      <Box key={z} p={[0, 0.1, z]} s={[5.2, 0.03, 0.05]} c="#eaf7fd" flat />
    ))}
    <Particles t={t} n={46} area={[7.5, 4.2, 3.5]} base={[0, 0.2, -0.6]} fall={0.16} size={0.055} c="#ffffff" seed={3} />
  </group>
);

const Shot2Lake: React.FC<{ t: number }> = ({ t }) => {
  const sawArm = -1.15 + Math.sin(t * 7) * 0.28;
  return (
    <group>
      <WinterSet t={t} />
      <Character t={t} pal={HERO} p={[-1.05, 0.08, 0.55]} ry={0.25} expr="work" seed={1}
        armR={sawArm} armL={-0.85 + Math.sin(t * 7) * 0.2} lean={0.22}
        legL={0.18} legR={-0.14} />
      <Saw p={[-0.7, 0.55, 0.82]} t={t} />
      <Character t={t} pal={WORKER} p={[1.25, 0.08, 0.35]} ry={-0.3} expr="work" seed={4}
        armR={-1.5 + Math.sin(t * 2.4) * 0.3} armL={0.4} lean={-0.08} />
      <IceBlock p={[1.95, 0.42, 1.15]} s={0.85} ry={0.4} />
      <IceBlock p={[-2.05, 0.36, 1.3]} s={0.72} ry={-0.25} />
      {/* spray de gelo do corte */}
      <Particles t={t} n={12} area={[0.7, 0.8, 0.3]} base={[-0.4, 0.15, 0.85]} fall={0.9} size={0.045} c="#eaf7fd" seed={11} />
    </group>
  );
};

const Shot3Lift: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[2], b = shotEnd(2);
  const lift = seg(t, a + 0.7, b - 0.9);            // bloco sobe do buraco
  const pull = Math.sin(t * 3.4) * 0.16;
  const blockY = lerp(-0.15, 1.05, lift);
  return (
    <group>
      <WinterSet t={t} />
      <Cyl p={[0, 0.1, 0.35]} s={[1.7, 0.06, 1.5]} c="#2e6f8e" />{/* buraco na agua */}
      {/* tripé + cordas */}
      <Cyl p={[-0.95, 1.35, 0.1]} r={[0, 0, 0.42]} s={[0.13, 2.9, 0.13]} c="#7a5230" />
      <Cyl p={[0.95, 1.35, 0.1]} r={[0, 0, -0.42]} s={[0.13, 2.9, 0.13]} c="#7a5230" />
      <Cyl p={[0, 1.4, -0.75]} r={[0.42, 0, 0]} s={[0.13, 2.9, 0.13]} c="#7a5230" />
      <Cyl p={[0, (2.62 + blockY + 0.5) / 2, 0.3]} s={[0.045, Math.max(0.2, 2.62 - blockY - 0.5), 0.045]} c="#d9c49a" />
      <IceBlock p={[0, blockY, 0.35]} s={1.15} ry={0.18 + Math.sin(t * 1.8) * 0.05} />
      {lift > 0.05 && lift < 0.98 && (
        <Particles t={t} n={16} area={[1.1, 0.9, 0.6]} base={[0, blockY - 0.9, 0.4]} fall={1.4} size={0.05} c="#bfe9ff" seed={21} />
      )}
      <Character t={t} pal={HERO} p={[-1.55, 0.08, 0.9]} ry={0.5} expr="work" seed={1}
        armR={-1.9 + pull} armL={-1.55 + pull} lean={-0.24} legL={0.3} legR={-0.22} />
      <Character t={t} pal={WORKER} p={[1.55, 0.08, 0.9]} ry={-0.5} expr="work" seed={4}
        armR={1.55 - pull} armL={1.9 - pull} lean={0.24} legL={-0.22} legR={0.3} />
      {/* cordas das maos ao bloco */}
      <Cyl p={[-0.85, 1.45, 0.72]} r={[0, 0, 1.15]} s={[0.04, 1.7, 0.04]} c="#d9c49a" />
      <Cyl p={[0.85, 1.45, 0.72]} r={[0, 0, -1.15]} s={[0.04, 1.7, 0.04]} c="#d9c49a" />
    </group>
  );
};

const IceHouse: React.FC<{ open: number }> = ({ open }) => (
  <group position={[0, 0, -1.7]}>
    <Box p={[-1.55, 1.15, 0]} s={[0.28, 2.3, 2.2]} c="#8a5a3b" />
    <Box p={[1.55, 1.15, 0]} s={[0.28, 2.3, 2.2]} c="#8a5a3b" />
    <Box p={[0, 1.15, -1.05]} s={[3.4, 2.3, 0.28]} c="#7c4f32" />
    <Cone p={[0, 2.95, 0]} r={[0, Math.PI / 4, 0]} s={[5.0, 1.5, 3.6]} c="#5d3d26" />
    {/* pilha de blocos dentro (corte frontal aberto) */}
    <IceBlock p={[-0.72, 0.48, -0.25]} s={0.95} ry={0.08} />
    <IceBlock p={[0.3, 0.48, -0.3]} s={0.95} ry={-0.06} />
    <IceBlock p={[-0.2, 1.42, -0.28]} s={0.95} ry={0.14} />
    <Cone p={[1.05, 0.3, 0.45]} s={[1.25, 0.62, 1.1]} c="#e3c07f" />
    <Cone p={[-1.05, 0.22, 0.55]} s={[1.0, 0.45, 0.9]} c="#dcb26e" />
    {/* porta que fecha no fim do shot 4 */}
    <group position={[-1.4, 0, 1.12]} rotation={[0, lerp(-1.9, 0, open), 0]}>
      <Box p={[1.4, 1.12, 0]} s={[2.8, 2.24, 0.12]} c="#96633e" />
      <Box p={[1.4, 1.85, 0.08]} s={[2.8, 0.18, 0.05]} c="#7c4f32" />
      <Box p={[1.4, 0.45, 0.08]} s={[2.8, 0.18, 0.05]} c="#7c4f32" />
      <Sph p={[2.55, 1.12, 0.14]} s={[0.14, 0.14, 0.14]} c="#33241a" />
    </group>
  </group>
);

const Shot4Store: React.FC<{ t: number }> = ({ t }) => {
  const b = shotEnd(3);
  const door = seg(t, b - 1.15, b - 0.15);
  const shovel = Math.sin(t * 3.1) * 0.4;
  return (
    <group>
      <DioramaBase ground="#dfe9ee" hill="#c9dbe6" path="#cbb28a" />
      <Sun p={[3.1, 4.3, -5.5]} s={0.85} t={t} />
      <Tree p={[-3.4, 0, -3.2]} s={1.2} c="#2b6a52" snow={0.7} />
      <Tree p={[3.5, 0, -3.0]} s={1.05} c="#2b6a52" snow={0.7} />
      <IceHouse open={door} />
      {/* heroi jogando serragem com a pa */}
      <Character t={t} pal={HERO} p={[-1.75, 0, 0.75]} ry={0.45} expr="work" seed={1}
        armR={-1.3 + shovel} armL={-0.7 + shovel * 0.7} lean={0.18 + shovel * 0.12} />
      <group position={[-1.38, 0.92 + shovel * 0.35, 0.95]} rotation={[0, 0, -0.7 + shovel * 0.5]}>
        <Cyl s={[0.07, 1.15, 0.07]} c="#8a5a33" />
        <Box p={[0, -0.68, 0]} s={[0.42, 0.34, 0.06]} c="#9fb2bd" />
        <Sph p={[0, -0.55, 0.06]} s={[0.36, 0.2, 0.16]} c="#e3c07f" />
      </group>
      <Particles t={t} n={20} area={[1.6, 1.5, 0.7]} base={[-0.55, 0.7, 0.3]} fall={0.85} size={0.05} c="#e9cf95" seed={31} />
      <Cone p={[-2.35, 0.32, 1.35]} s={[1.5, 0.66, 1.3]} c="#e3c07f" />
      <Character t={t} pal={WORKER} p={[2.0, 0, 0.6]} ry={-0.4} expr="calm" seed={4}
        armR={-0.5 + Math.sin(t * 2) * 0.12} armL={0.35} />
      <IceBlock p={[2.55, 0.4, 1.45]} s={0.8} ry={0.5} />
      {door > 0.02 && door < 0.98 && (
        <Particles t={t} n={10} area={[2.6, 0.7, 0.4]} base={[0, 0.05, -0.4]} fall={0.7} size={0.05} c="#ffffff" seed={41} />
      )}
      <Particles t={t} n={26} area={[7.5, 4, 3]} base={[0, 0.2, -0.6]} fall={0.14} size={0.05} c="#ffffff" seed={5} />
    </group>
  );
};

const Shot5Months: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[4], b = shotEnd(4);
  const u = clamp01((t - a) / (b - a));
  const season = ease(u);                            // neve -> verde
  const sunA = u * Math.PI * 3;                      // 3 arcos de sol = meses
  const sunX = Math.cos(sunA) * 3.4;
  const sunY = 2.6 + Math.abs(Math.sin(sunA)) * 2.1;
  const ground = mixCol("#eef4f8", "#7fb069", season);
  const hill = mixCol("#d7e6ef", "#5d9c6e", season);
  return (
    <group>
      <DioramaBase ground={ground} hill={hill} path="#d9b380" />
      <Sun p={[sunX, sunY, -5.6]} s={0.95} t={t} />
      <Cloud p={[-2.9 + Math.sin(t * 0.22) * 0.5, 4.5, -5.8]} s={0.85} />
      <Tree p={[-3.4, 0, -3.2]} s={1.2} c={mixCol("#2b6a52", "#2e7d5b", season)} snow={1 - season} />
      <Tree p={[3.5, 0, -3.0]} s={1.05} c={mixCol("#2b6a52", "#357a5e", season)} snow={1 - season} />
      <IceHouse open={1} />
      {/* flores aparecem com a primavera */}
      {season > 0.45 && Array.from({ length: 16 }, (_, i) => (
        <group key={i} position={[-3 + rnd(i + 60) * 6, 0.12, 0.9 + rnd(i + 80) * 1.6]}>
          <Cyl s={[0.04, 0.24, 0.04]} c="#3f7d4e" />
          <Sph p={[0, 0.16, 0]} s={[0.15, 0.15, 0.15]} c={["#e86a92", "#f6c453", "#ffffff"][i % 3]} flat />
        </group>
      ))}
      {season < 0.55 && (
        <Particles t={t} n={30} area={[7.5, 4, 3]} base={[0, 0.2, -0.6]} fall={0.15} size={0.05} c="#ffffff" seed={9} />
      )}
      {/* heroi espera, abanando mais conforme esquenta */}
      <Character t={t} pal={HERO} p={[2.15, 0, 0.85]} ry={-0.35}
        expr={season > 0.75 ? "hot" : "calm"} seed={1}
        armR={-0.6 - season * 1.6 + Math.sin(t * (2 + season * 5)) * (0.1 + season * 0.3)}
        armL={0.3} lean={season * 0.07} />
    </group>
  );
};

const Cart: React.FC<{ p: [number, number, number]; wheel: number }> = ({ p, wheel }) => (
  <group position={p}>
    <Box p={[0, 0.78, 0]} s={[1.9, 0.16, 1.05]} c="#8a5a3b" />
    <Box p={[0, 1.05, -0.5]} s={[1.9, 0.5, 0.1]} c="#96633e" />
    <Box p={[0, 1.05, 0.5]} s={[1.9, 0.5, 0.1]} c="#96633e" />
    <Box p={[-0.92, 1.05, 0]} s={[0.1, 0.5, 1.05]} c="#96633e" />
    <Box p={[0.92, 1.05, 0]} s={[0.1, 0.5, 1.05]} c="#96633e" />
    <IceBlock p={[-0.45, 1.32, 0]} s={0.88} ry={0.12} />
    <IceBlock p={[0.48, 1.3, -0.05]} s={0.84} ry={-0.15} />
    <Cone p={[0, 1.05, 0.42]} s={[1.7, 0.4, 0.5]} c="#e3c07f" />
    {[-0.62, 0.62].map((x) => (
      <group key={x} position={[x, 0.42, 0.56]} rotation={[0, 0, wheel]}>
        <mesh castShadow>
          <torusGeometry args={[0.4, 0.07, 10, 24]} />
          <meshStandardMaterial color="#5d3d26" roughness={0.9} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <Box key={i} r={[0, 0, (i * Math.PI) / 3]} s={[0.78, 0.07, 0.07]} c="#8a5a3b" />
        ))}
        <Sph s={[0.18, 0.18, 0.18]} c="#33241a" />
      </group>
    ))}
    <Cyl p={[-1.45, 0.62, 0.3]} r={[0, 0, 1.25]} s={[0.08, 1.25, 0.08]} c="#7a5230" />
    <Cyl p={[-1.45, 0.62, -0.3]} r={[0, 0, 1.25]} s={[0.08, 1.25, 0.08]} c="#7a5230" />
  </group>
);

const Shot6CartCup: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[5];
  const arrive = seg(t, a + 0.25, LINES[5].t1 - 0.35);   // carroca entra
  const cartX = lerp(4.6, 1.25, arrive);
  const wheel = (4.6 - cartX) / 0.42;
  const cubeAt = LINES[6].t0 + 0.55;                     // cubo cai no copo
  const drop = seg(t, cubeAt, cubeAt + 0.5);
  const sip = seg(t, LINES[6].t1 - 0.75, LINES[6].t1 - 0.1);
  const heroArmR = lerp(-0.75, -2.35, sip);              // leva o copo a boca
  return (
    <group>
      <DioramaBase ground="#7fb069" hill="#5d9c6e" path="#d9b380" />
      <Sun p={[3.0, 4.5, -5.5]} s={1.1} t={t} />
      <Cloud p={[-3.0, 4.4, -5.8]} s={0.9} />
      <House p={[-2.9, 0, -3.5]} ry={0.3} s={1.1} />
      <House p={[3.2, 0, -3.8]} ry={-0.35} wall="#f7dcc0" roof="#7a8c5c" s={0.95} />
      <Tree p={[-3.8, 0, -1.4]} s={1.0} />
      <Tree p={[3.9, 0, -1.2]} s={1.15} />
      <Cart p={[cartX, Math.abs(Math.sin(t * 9)) * 0.03 * (1 - arrive), 0.15]} wheel={wheel} />
      {arrive < 0.98 && (
        <Particles t={t} n={12} area={[1.6, 0.7, 0.8]} base={[cartX + 0.9, 0.05, 0.4]} fall={0.8} size={0.07} c="#e8d9b8" seed={51} />
      )}
      <Character t={t} pal={WORKER} p={[cartX - 1.95, 0, 0.3]} ry={-0.2} expr="happy" seed={4}
        armR={1.0 + Math.sin(t * 6) * 0.1 * (1 - arrive)} armL={0.85 - Math.sin(t * 6) * 0.1 * (1 - arrive)}
        legL={Math.sin(t * 6) * 0.4 * (1 - arrive)} legR={-Math.sin(t * 6) * 0.4 * (1 - arrive)} lean={-0.14} />
      {/* heroi com o copo: payoff final */}
      <Character t={t} pal={HERO} p={[-1.25, 0, 1.0]} ry={0.18}
        expr={sip > 0.4 ? "happy" : drop > 0.9 ? "wow" : "hot"} seed={1}
        armR={heroArmR} armL={0.45} lean={0.04} headTilt={-sip * 0.22} />
      <group position={[-1.36 - sip * 0.02, 1.02 + sip * 0.68, 1.22]}>
        <Cyl s={[0.34, 0.42, 0.34]} c="#dff4ff" o={0.55} />
        <Cyl p={[0, -0.08, 0]} s={[0.29, 0.24, 0.29]} c="#f6a83c" o={0.9} />
        {drop > 0 && (
          <IceBlock p={[0, lerp(1.15, 0.16, drop), 0]} s={0.24} ry={drop * 0.7} />
        )}
      </group>
      {drop > 0.92 && (
        <Particles t={t} n={14} area={[0.9, 0.9, 0.4]} base={[-1.36, 1.3, 1.22]} fall={0.55} size={0.05} c="#fff3b0" seed={61} />
      )}
    </group>
  );
};

const SKY = ["#a8dcf5", "#cfe6f2", "#cfe6f2", "#d9e9f0", "#bfe0f2", "#a8dcf5"];
const SUN_POS: [number, number, number][] = [
  [4, 6, 4], [-4, 5, 3], [3, 5.5, 4], [4, 5, 3.5], [2, 6, 4], [4, 6, 4],
];

const Inner: React.FC<{ t: number; shot: number }> = ({ t, shot }) => (
  <>
    <CameraRig t={t} shot={shot} />
    <color attach="background" args={[SKY[shot]]} />
    <fog attach="fog" args={[SKY[shot], 16, 30]} />
    <hemisphereLight args={["#fff4e0", "#7a9a6e", 0.95]} />
    <directionalLight
      position={SUN_POS[shot]} intensity={2.1} color="#ffe3b3" castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-7} shadow-camera-right={7}
      shadow-camera-top={7} shadow-camera-bottom={-4}
      shadow-camera-near={1} shadow-camera-far={22} shadow-bias={-0.0004}
    />
    {shot === 0 && <Shot1Hook t={t} />}
    {shot === 1 && <Shot2Lake t={t} />}
    {shot === 2 && <Shot3Lift t={t} />}
    {shot === 3 && <Shot4Store t={t} />}
    {shot === 4 && <Shot5Months t={t} />}
    {shot === 5 && <Shot6CartCup t={t} />}
  </>
);

export const NzCartoonGelo: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const shot = shotAt(t);
  return (
    <AbsoluteFill style={{ background: SKY[shot] }}>
      <ThreeCanvas
        width={WIDTH} height={HEIGHT} shadows
        gl={{ antialias: true, stencil: false, powerPreference: "default" }}
        camera={{ fov: 42, near: 0.1, far: 60, position: [0, 2.6, 7] }}
      >
        <Inner t={t} shot={shot} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
