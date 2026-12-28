// NZ 2026-12-28 17h — "Se voce passar um dia sem piscar, seus olhos secam?"
// SE_VOCE em cartoon-3d-short (fahniazz/shorts-studio-skills, MIT): mecanica
// paper-diorama (personagem 2D articulado em mundo 3D three.js no Remotion),
// cena/personagem/roteiro 100% originais NZ, nada copiado do teste de 23/12.
// Correcoes do teste: sujeito GRANDE e centrado (escala 1.3+, camera perto,
// look no centro), metade inferior preenchida (chao/props em primeiro plano),
// 8 microcenas com corte por frase, movimento em toda cena, sem barra no topo.
// QA 17h REPROVADO 2026-12-28: correcoes aplicadas (HUD alto/menor, camera
// recuada+look alto p/ centrar e preencher base, maos frontais grandes,
// palpebra curva, camadas translucidas rotuladas, PISCA/AGUENTA fora do rosto).
// Sem pos pesado (swangle sem GPU no Actions). Tudo funcao pura do frame.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { FPS, HEIGHT, LINES, WIDTH, shotAt, shotEnd, SHOT_STARTS } from "./story";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mixCol = (a: string, b: string, t: number) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t)).getHexString();

type P = { p?: [number, number, number]; r?: [number, number, number];
  s?: [number, number, number]; c: string; o?: number; flat?: boolean };
const mat = (c: string, o = 1, flat = false) => flat
  ? <meshBasicMaterial color={c} transparent={o < 1} opacity={o} />
  : <meshStandardMaterial color={c} roughness={0.9} metalness={0} transparent={o < 1} opacity={o} />;
const Box: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />{mat(c, o, flat)}</mesh>);
const Cyl: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <cylinderGeometry args={[0.5, 0.5, 1, 20]} />{mat(c, o, flat)}</mesh>);
const Cone: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <coneGeometry args={[0.5, 1, 18]} />{mat(c, o, flat)}</mesh>);
const Sph: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <sphereGeometry args={[0.5, 18, 12]} />{mat(c, o, flat)}</mesh>);
const Disc: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow>
    <circleGeometry args={[0.5, 28]} />{mat(c, o, flat)}</mesh>);

/** olho grande legivel: branco, iris, pupila, brilho, veias quando seco */
const Eye: React.FC<{ p: [number, number, number]; s?: number; open?: number;
  dry?: number; lookX?: number }> = ({ p, s = 1, open = 1, dry = 0, lookX = 0 }) => (
  <group position={p} scale={[s, s * Math.max(0.62, open), s]}>
    <Disc s={[0.34, 0.4, 1]} c={mixCol("#ffffff", "#ffd9d2", dry)} flat />
    {dry > 0.05 && [-1, 1].map((side) => (
      <Box key={side} p={[side * 0.145, 0.02, 0.012]} r={[0, 0, side * 1.25]}
        s={[0.012, 0.07, 0.01]} c="#d64541" o={dry * 0.65} flat />))}
    <Disc p={[lookX, 0, 0.02]} s={[0.19, 0.22, 1]} c="#5b3a24" flat />
    <Disc p={[lookX, 0, 0.03]} s={[0.1, 0.12, 1]} c="#1c1713" flat />
    <Disc p={[lookX + 0.035, 0.05, 0.04]} s={[0.045, 0.045, 1]} c="#ffffff" flat />
  </group>);

/** personagem NZ original: hoodie teal, calca mostarda, cabelo castanho */
type CharProps = { t: number; p: [number, number, number]; scale?: number;
  armL?: number; armR?: number; legL?: number; legR?: number; lean?: number;
  open?: number; dry?: number; mouth?: "o" | "smile" | "flat" | "wince"; seed?: number; holdEyes?: boolean };
const Character: React.FC<CharProps> = ({ t, p, scale = 1.32, armL = 0.2, armR = -0.2,
  legL = 0.06, legR = -0.06, lean = 0, open = 1, dry = 0, mouth = "flat", seed = 0, holdEyes = false }) => {
  const breathe = Math.sin(t * 2.2 + seed) * 0.012;
  const sway = Math.sin(t * 1.4 + seed) * 0.018;
  const arm = (side: 1 | -1, ang: number) => (
    <group position={[side * 0.36, 1.44, 0]} rotation={[0, 0, ang]}>
      <Box p={[0, -0.3, -0.025]} s={[0.23, 0.68, 0.03]} c="#fffaf0" />
      <Box p={[0, -0.24, 0]} s={[0.18, 0.5, 0.08]} c="#14707e" />
      <Box p={[0, -0.56, 0.06]} s={[0.13, 0.24, 0.06]} c="#f0bd93" />
      <Disc p={[0, -0.72, 0.12]} s={[0.2, 0.2, 1]} c="#f0bd93" />
    </group>);
  const leg = (side: 1 | -1, ang: number) => (
    <group position={[side * 0.17, 0.82, 0]} rotation={[0, 0, ang]}>
      <Box p={[0, -0.34, 0]} s={[0.21, 0.72, 0.09]} c="#e0a83c" />
      <Box p={[0.04, -0.76, 0.06]} s={[0.3, 0.11, 0.18]} c="#274156" />
    </group>);
  return (
    <group position={p} rotation={[0, 0, sway]} scale={[scale, scale * (1 + breathe), scale]}>
      {/* sombra de contato */}
      <Cyl p={[0, 0.02, -0.05]} s={[1.15, 0.04, 0.55]} c="#000000" o={0.18} flat />
      {leg(-1, legL)}{leg(1, legR)}
      <group rotation={[0, 0, lean]}>
        <Box p={[0, 1.16, -0.03]} s={[0.78, 0.9, 0.03]} c="#fffaf0" />
        <Box p={[0, 1.16, 0]} s={[0.7, 0.84, 0.12]} c="#14707e" />
        <Box p={[0, 0.95, 0.07]} s={[0.42, 0.3, 0.03]} c="#0f5b66" />
        <Box p={[0, 1.42, 0.07]} s={[0.08, 0.3, 0.03]} c="#ffd66e" flat />
        {holdEyes ? ([-1, 1] as const).map((side) => (
          // QA v4: manga pendurada vazia + antebraco solto liam 4 bracos.
          // v5: segmentos ombro->cotovelo (manga curta horizontal) e
          // cotovelo->mao no MESMO plano z, cotovelo sobreposto as duas
          // pontas, mao no canto externo do olho com dedos paralelos
          // apontando p/ dentro sobre a palpebra (nao no cabelo).
          <group key={side}>
            <Box p={[side * 0.48, 1.46, 0.1]} r={[0, 0, side * -1.29]} s={[0.2, 0.36, 0.1]} c="#14707e" />
            <Box p={[side * 0.49, 1.73, 0.14]} r={[0, 0, side * 0.4]} s={[0.13, 0.68, 0.08]} c="#f0bd93" />
            <Disc p={[side * 0.62, 1.42, 0.15]} s={[0.21, 0.21, 1]} c="#14707e" />
            {/* QA v5: dedos-palito palidos flutuando sobre os olhos.
                v6: sem palitos; mao maior sobreposta a tempora/canto
                externo, mesmo tom do antebraco, segurando a palpebra. */}
            <Disc p={[side * 0.37, 2.02, 0.18]} s={[0.2, 0.24, 1]} c="#f0bd93" />
          </group>)) : <>{arm(-1, armL)}{arm(1, armR)}</>}
        <group position={[0, 1.92, 0]} rotation={[0, 0, Math.sin(t * 0.9 + seed) * 0.03]}>
          <Disc p={[0, 0, -0.03]} s={[0.84, 0.84, 1]} c="#fffaf0" />
          <Disc s={[0.76, 0.76, 1]} c="#f0bd93" />
          <Disc p={[0, 0.24, 0.02]} s={[0.78, 0.42, 1]} c="#4a2f22" />
          <Box p={[-0.3, 0.1, 0.02]} s={[0.14, 0.34, 0.03]} c="#4a2f22" />
          <Box p={[0.3, 0.1, 0.02]} s={[0.14, 0.34, 0.03]} c="#4a2f22" />
          {/* sobrancelhas: sobem no esforco, franzem no ardor */}
          <Box p={[-0.16, 0.2 + dry * -0.04, 0.05]} r={[0, 0, 0.25 + dry * 0.35]} s={[0.2, 0.045, 0.02]} c="#33241a" flat />
          <Box p={[0.16, 0.2 + dry * -0.04, 0.05]} r={[0, 0, -0.25 - dry * 0.35]} s={[0.2, 0.045, 0.02]} c="#33241a" flat />
          <Eye p={[-0.16, 0.02, 0.05]} open={open} dry={dry} lookX={Math.sin(t * 1.7) * 0.02} />
          <Eye p={[0.16, 0.02, 0.05]} open={open} dry={dry} lookX={Math.sin(t * 1.7) * 0.02} />
          <Disc p={[-0.27, -0.17, 0.04]} s={[0.16, 0.1, 1]} c="#e88a6a" o={0.55 + dry * 0.35} flat />
          <Disc p={[0.27, -0.17, 0.04]} s={[0.16, 0.1, 1]} c="#e88a6a" o={0.55 + dry * 0.35} flat />
          {mouth === "o"
            ? <Disc p={[0, -0.24, 0.05]} s={[0.14, 0.18, 1]} c="#7a3b2e" flat />
            : <mesh position={[0, -0.22, 0.05]} rotation={[0, 0, mouth === "smile" ? Math.PI : mouth === "wince" ? 0.15 : Math.PI * 0.94]}>
                <torusGeometry args={[0.11, 0.02, 8, 20, Math.PI]} />
                <meshBasicMaterial color="#7a3b2e" /></mesh>}
        </group>
      </group>
    </group>);
};

/** olho gigante de maquete com filme lacrimal e palpebra-limpador */
const GiantEye: React.FC<{ p: [number, number, number]; s?: number; dry?: number;
  film?: number; lid?: number; t: number }> = ({ p, s = 1, dry = 0, film = 1, lid = 0, t }) => (
  <group position={p} scale={[s, s, s]}>
    <Cyl p={[0, -1.28, -0.1]} s={[2.6, 0.06, 0.9]} c="#000000" o={0.16} flat />
    <Sph s={[2.7, 2.15, 1.15]} c={mixCol("#ffffff", "#ffd9d2", dry)} />
    {dry > 0.05 && Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      return <Box key={i} p={[Math.cos(a) * 1.0, Math.sin(a) * 0.8, 0.52]} r={[0, 0, a + 1.2]}
        s={[0.02, 0.22, 0.02]} c="#d64541" o={dry * 0.45} flat />; })}
    <Disc p={[Math.sin(t * 1.3) * 0.08, 0, 0.56]} s={[1.25, 1.25, 1]} c="#2e7d9c" flat />
    <Disc p={[Math.sin(t * 1.3) * 0.08, 0, 0.58]} s={[0.62, 0.62, 1]} c="#14202a" flat />
    <Disc p={[0.24, 0.3, 0.6]} s={[0.24, 0.24, 1]} c="#ffffff" flat />
    {/* filme lacrimal: camada azul translucida que encolhe ao secar */}
    {film > 0.02 && <Disc p={[0, -0.12, 0.62]} s={[2.45 * film, 1.75 * film, 1]} c="#7ec8e3" o={0.38} flat />}
    {/* palpebra superior descendo (lid 0..1). QA v4: esfera solida lia
        pao de hamburguer. v5: meia-lua frontal (semicirculo) cuja margem
        reta com cilios desce e cuja altura CRESCE, topo acompanhando o
        contorno do globo — cortina, nao domo. */}
    {lid > 0.02 && (
    <group position={[0, lerp(0.92, -0.5, lid), 0.64]}>
      {/* QA v5: margem reta + cilios soltos com vao liam panqueca.
          v6: palpebra mais estreita que o globo, linha de margem
          curva (segmentos seguindo o arco) e cilios SOBREPOSTOS a
          margem (sem vao), mais curtos e inclinados p/ fora. */}
      <mesh scale={[2.42, lerp(0.55, 3.0, lid), 1]}>
        <circleGeometry args={[0.5, 36, 0, Math.PI]} />
        {mat("#f0bd93", 1, true)}
      </mesh>
      {[-1.0, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1.0].map((x) => (
        <Box key={`m${x}`} p={[x, 0.015 - Math.abs(x) * 0.045, 0.015]}
          r={[0, 0, -x * 0.22]} s={[0.27, 0.035, 0.02]} c="#d99a6c" flat />))}
      {[-1.0, -0.67, -0.34, 0, 0.34, 0.67, 1.0].map((x) => (
        <Box key={x} p={[x, -0.035 - Math.abs(x) * 0.04, 0.02]} r={[0, 0, x * 0.35]}
          s={[0.045, 0.11, 0.03]} c="#33241a" flat />))}
    </group>)}
  </group>);

const Particles: React.FC<{ t: number; n: number; area: [number, number, number];
  base: [number, number, number]; fall: number; size: number; c: string; seed?: number; up?: boolean }> =
  ({ t, n, area, base, fall, size, c, seed = 0, up = false }) => (
    <group>{Array.from({ length: n }, (_, i) => {
      const ph = (t * fall + rnd(i + seed + 50)) % 1;
      const x = base[0] + (rnd(i + seed) - 0.5) * area[0] + Math.sin(t * 1.6 + i) * 0.09;
      const y = base[1] + area[1] * (up ? ph : 1 - ph);
      const z = base[2] + (rnd(i + seed + 90) - 0.5) * area[2];
      return <Sph key={i} p={[x, y, z]} s={[size, size * 1.35, size]} c={c} flat />; })}
    </group>);

/** base da maquete preenchendo a metade inferior + colinas/parallax */
const Base: React.FC<{ ground: string; hill: string; path?: string }> = ({ ground, hill, path }) => (
  <group>
    <Cyl p={[0, -0.22, 0.4]} s={[15, 0.45, 12]} c="#8a6844" />
    <Cyl p={[0, -0.02, 0.4]} s={[14.4, 0.1, 11.4]} c={ground} />
    {path && <Box p={[0, 0.04, 1.5]} s={[8, 0.05, 2.2]} c={path} />}
    <Sph p={[-4.2, -0.4, -5.6]} s={[7, 3.4, 3]} c={hill} />
    <Sph p={[4.2, -0.6, -6]} s={[8, 4, 3.2]} c={hill} />
    <Sph p={[0, -1.2, -7.4]} s={[9.5, 4.4, 3]} c={mixCol(hill, "#ffffff", 0.16)} />
  </group>);

const Tree: React.FC<{ p: [number, number, number]; s?: number; c?: string }> = ({ p, s = 1, c = "#2e7d5b" }) => (
  <group position={p} scale={[s, s, s]}>
    <Cyl p={[0, 0.4, 0]} s={[0.26, 0.8, 0.26]} c="#6b4a2f" />
    <Sph p={[0, 1.45, 0]} s={[1.7, 1.7, 1.2]} c={c} />
    <Sph p={[-0.55, 1.05, 0.15]} s={[1.05, 1.05, 0.85]} c={mixCol(c, "#ffffff", 0.12)} />
    <Sph p={[0.55, 1.1, 0.1]} s={[1.1, 1.1, 0.9]} c={c} />
  </group>);

const Sun: React.FC<{ p: [number, number, number]; s?: number; t: number }> = ({ p, s = 1, t }) => (
  <group position={p} scale={[s, s, s]}>
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + t * 0.12;
      return <Box key={i} p={[Math.cos(a) * 0.82, Math.sin(a) * 0.82, -0.05]} r={[0, 0, a]}
        s={[0.44, 0.14, 0.05]} c="#f6c453" flat />; })}
    <Disc s={[1.25, 1.25, 1]} c="#ffd66e" flat />
    <Disc p={[0, 0, 0.02]} s={[1.0, 1.0, 1]} c="#ffe9a8" flat />
  </group>);

const Cloud: React.FC<{ p: [number, number, number]; s?: number; c?: string }> = ({ p, s = 1, c = "#ffffff" }) => (
  <group position={p} scale={[s, s, s]}>
    <Sph s={[1.7, 0.75, 0.55]} c={c} flat />
    <Sph p={[-0.6, -0.1, 0]} s={[1.05, 0.6, 0.5]} c={c} flat />
    <Sph p={[0.6, -0.1, 0]} s={[1.1, 0.65, 0.5]} c={c} flat />
  </group>);

/** relogio de parede com ponteiros girando (o dia passando) */
const Clock: React.FC<{ p: [number, number, number]; t: number; speed?: number }> = ({ p, t, speed = 2.4 }) => (
  <group position={p}>
    <Disc s={[1.15, 1.15, 1]} c="#274156" flat />
    <Disc p={[0, 0, 0.02]} s={[0.98, 0.98, 1]} c="#fff7e6" flat />
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return <Box key={i} p={[Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.04]} r={[0, 0, -a]}
        s={[0.035, 0.09, 0.02]} c="#274156" flat />; })}
    <group position={[0, 0, 0.05]} rotation={[0, 0, -t * speed]}>
      <Box p={[0, 0.17, 0]} s={[0.05, 0.36, 0.02]} c="#d64541" flat /></group>
    <group position={[0, 0, 0.05]} rotation={[0, 0, -t * speed / 6]}>
      <Box p={[0, 0.12, 0]} s={[0.07, 0.26, 0.02]} c="#274156" flat /></group>
    <Disc p={[0, 0, 0.06]} s={[0.11, 0.11, 1]} c="#274156" flat />
  </group>);

/** ventilador soprando no rosto (vento que seca) */
const Fan: React.FC<{ p: [number, number, number]; t: number }> = ({ p, t }) => (
  <group position={p}>
    <Cyl p={[0, -0.85, 0]} s={[0.14, 1.1, 0.14]} c="#5a6b7a" />
    <Cyl p={[0, -1.42, 0]} s={[0.85, 0.1, 0.6]} c="#5a6b7a" />
    <mesh position={[0, 0, 0.02]}>
      <torusGeometry args={[0.62, 0.045, 8, 28]} />
      <meshStandardMaterial color="#8fa5b5" roughness={0.6} /></mesh>
    <group rotation={[0, 0, t * 14]}>
      {[0, 1, 2].map((i) => (
        <Sph key={i} p={[Math.cos(i * 2.09) * 0.3, Math.sin(i * 2.09) * 0.3, 0]}
          r={[0, 0, i * 2.09]} s={[0.62, 0.34, 0.06]} c="#cfe3ee" o={0.9} />))}
    </group>
    <Disc p={[0, 0, 0.06]} s={[0.24, 0.24, 1]} c="#5a6b7a" flat />
  </group>);

const DeskSet: React.FC<{ t: number; dry: number; open: number; mouth: CharProps["mouth"]; happy?: boolean }> =
  ({ t, dry, open, mouth, happy = false }) => (
    <group>
      <Base ground="#c98d5f" hill="#a8c6a2" path="#e6c391" />
      <Box p={[0, 2.6, -3.6]} s={[11, 5.6, 0.3]} c="#f3e2c2" />
      <Box p={[-2.15, 3.15, -3.4]} s={[1.9, 2.2, 0.12]} c="#a8dcf5" flat />
      <Box p={[-2.15, 3.15, -3.32]} s={[0.09, 2.2, 0.05]} c="#8a5a3b" flat />
      <Box p={[-2.15, 3.15, -3.32]} s={[1.9, 0.09, 0.05]} c="#8a5a3b" flat />
      <Sun p={[-2.6, 3.7, -3.3]} s={0.55} t={t} />
      <Clock p={[2.2, 3.55, -3.35]} t={t} speed={happy ? 0.7 : 2.6} />
      <Tree p={[-3.3, 0, -2.2]} s={1.05} />
      <Fan p={[2.05, 1.75, 0.5]} t={t} />
      {/* mesa em primeiro plano preenchendo a base */}
      <Box p={[0, 0.32, 2.05]} s={[6.4, 0.16, 1.5]} c="#8a5a3b" />
      <Box p={[-2.7, -0.25, 2.05]} s={[0.22, 1.0, 1.2]} c="#6b4a2f" />
      <Box p={[2.7, -0.25, 2.05]} s={[0.22, 1.0, 1.2]} c="#6b4a2f" />
      <Box p={[-1.85, 0.52, 2.0]} r={[0, 0.3, 0]} s={[0.85, 0.12, 0.62]} c="#c94f4f" />
      <Box p={[-1.8, 0.64, 2.02]} r={[0, -0.15, 0]} s={[0.75, 0.12, 0.55]} c="#2e7d9c" />
      <Cyl p={[1.75, 0.58, 2.05]} s={[0.34, 0.38, 0.34]} c="#ffd66e" />
      {/* papeis voando com o vento */}
      {!happy && [0, 1, 2].map((i) => {
        const ph = (t * 0.55 + i / 3) % 1;
        return <Box key={i} p={[lerp(1.7, -2.2, ph), 1.5 + Math.sin(ph * 9 + i) * 0.45, 1.1]}
          r={[ph * 6, ph * 4, ph * 5]} s={[0.38, 0.27, 0.02]} c="#ffffff" o={0.92} flat />; })}
      <Character t={t} p={[-0.1, 0.42, 0.55]} scale={1.38} dry={dry} open={open} mouth={mouth}
        holdEyes={!happy}
        armL={-2.55 + Math.sin(t * 3) * 0.12}
        armR={2.55 - Math.sin(t * 3) * 0.12}
        lean={Math.sin(t * 2.4) * 0.015} />
      {!happy && <Particles t={t} n={16} area={[4.6, 2.4, 1]} base={[0, 0.9, 0.9]} fall={0.5} size={0.04} c="#ffffff" seed={4} />}
    </group>);

// ---------- shots (corte ~0,12 s antes de cada frase) ----------
const Shot0: React.FC<{ t: number }> = ({ t }) => {
  const dry = seg(t, SHOT_STARTS[0] + 0.4, shotEnd(0));
  return <DeskSet t={t} dry={dry * 0.45} open={1} mouth="o" />;
};
const Shot1: React.FC<{ t: number }> = ({ t }) => {
  const u = seg(t, SHOT_STARTS[1], shotEnd(1));
  return (
    <group>
      <Base ground="#e8c07a" hill="#d9a55c" path="#f0d29a" />
      <Sun p={[2.5, 3.9, -4.6]} s={1.2} t={t} />
      <Cloud p={[-2.7, 4.1, -4.8]} s={0.85} c="#fff3d6" />
      {/* cactos */}
      {[-3.1, 3.2].map((x) => (
        <group key={x} position={[x, 0, -1.6]}>
          <Cyl p={[0, 0.85, 0]} s={[0.5, 1.7, 0.5]} c="#3f8a5c" />
          <Cyl p={[x > 0 ? -0.42 : 0.42, 1.05, 0]} s={[0.3, 0.8, 0.3]} c="#3f8a5c" />
        </group>))}
      {/* chao rachado de deserto */}
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} p={[-3 + rnd(i + 3) * 6, 0.05, 0.8 + rnd(i + 8) * 1.9]} r={[0, rnd(i) * 3, 0]}
          s={[0.9, 0.03, 0.07]} c="#b57f3e" flat />))}
      <GiantEye p={[0, 1.62, 0.2]} s={1.0} t={t} dry={0.25 + u * 0.65} film={1 - u * 0.72} />
      <Particles t={t} n={20} area={[5, 2.8, 1.4]} base={[0, 0.4, 0.6]} fall={0.42} size={0.05} c="#ffe9b8" seed={9} up />
    </group>);
};
const Shot2: React.FC<{ t: number }> = ({ t }) => {
  const blinkPhase = (t * 2.6) % 1;                    // piscando no ritmo normal
  const open = blinkPhase > 0.86 ? 0.66 : 1;
  return (
    <group>
      <Base ground="#7fb069" hill="#5d9c6e" path="#e6d3a3" />
      <Sun p={[-2.7, 4.0, -4.8]} s={1.0} t={t} />
      <Cloud p={[2.6 + Math.sin(t * 0.3) * 0.4, 4.2, -5]} s={0.95} />
      <Tree p={[-2.9, 0, -2.3]} s={1.35} /><Tree p={[3.0, 0, -2.5]} s={1.2} />
      <Tree p={[-3.5, 0, -0.4]} s={0.95} /><Tree p={[3.6, 0, -0.2]} s={0.9} />
      {/* banco + flores em primeiro plano */}
      <Box p={[1.95, 0.42, 1.15]} s={[1.7, 0.12, 0.5]} c="#8a5a3b" />
      <Box p={[1.95, 0.78, 0.92]} s={[1.7, 0.5, 0.1]} c="#96633e" />
      {Array.from({ length: 14 }, (_, i) => (
        <group key={i} position={[-3.2 + rnd(i + 20) * 6.4, 0.1, 1.5 + rnd(i + 30) * 1.3]}>
          <Cyl s={[0.045, 0.26, 0.045]} c="#3f7d4e" />
          <Sph p={[0, 0.2, 0]} s={[0.17, 0.17, 0.17]} c={["#e86a92", "#f6c453", "#ffffff"][i % 3]} flat />
        </group>))}
      <Character t={t} p={[-0.35, 0.05, 0.55]} scale={1.42} open={open} dry={0} mouth="smile"
        armL={-0.28 + Math.sin(t * 2.6) * 0.1} armR={0.28 - Math.sin(t * 2.6) * 0.1}
        legL={Math.sin(t * 2.6) * 0.12} legR={-Math.sin(t * 2.6) * 0.12} />
      {/* borboletas */}
      {[0, 1].map((i) => (
        <group key={i} position={[Math.sin(t * 0.9 + i * 3) * 2.7, 3.75 + Math.sin(t * 2.2 + i) * 0.3, 0.5]}>
          <Sph p={[-0.11, 0, 0]} r={[0, 0, 0.5 + Math.sin(t * 16) * 0.5]} s={[0.24, 0.3, 0.04]} c="#e86a92" flat />
          <Sph p={[0.11, 0, 0]} r={[0, 0, -0.5 - Math.sin(t * 16) * 0.5]} s={[0.24, 0.3, 0.04]} c="#f6a8c0" flat />
        </group>))}
      <Particles t={t} n={16} area={[6, 3, 1.6]} base={[0, 0.5, 0]} fall={0.18} size={0.045} c="#fff3b0" seed={6} />
    </group>);
};
const Shot3: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[3];
  const sweep = Math.abs(Math.sin((t - a) * 2.1));      // palpebra-limpador vai e volta
  const film = 0.35 + sweep * 0.65;
  return (
    <group>
      <Base ground="#bfe3f2" hill="#8fc6dd" path="#e8f7fd" />
      <Cloud p={[-2.7, 4.2, -4.8]} s={0.95} /><Cloud p={[2.8, 4.4, -5]} s={0.8} />
      <GiantEye p={[0, 1.72, 0.2]} s={1.02} t={t} dry={0.35 - sweep * 0.3} film={film} lid={sweep * 0.92} />
      {/* gotinhas espalhadas pelo filme */}
      <Particles t={t} n={24} area={[4.6, 2.6, 1]} base={[0, 0.7, 1.1]} fall={0.55} size={0.055} c="#7ec8e3" seed={12} />
      {/* ondas na base */}
      {[0, 1, 2].map((i) => (
        <Cyl key={i} p={[0, 0.06 + i * 0.02, 1.7]} s={[3.4 + i * 1.3 + Math.sin(t * 3 + i) * 0.2, 0.05, 1.1 + i * 0.4]}
          c="#7ec8e3" o={0.5 - i * 0.13} flat />))}
    </group>);
};
const Shot4: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[4];
  const u = seg(t, a + 0.3, shotEnd(4) - 0.4);
  const layers = ["#f6c453", "#7ec8e3", "#b8e0c8"];    // oleo / agua / mucina
  return (
    <group>
      <Base ground="#d9ecf5" hill="#a9cfc0" path="#eef9fd" />
      <Sun p={[2.8, 4.1, -4.8]} s={0.85} t={t} />
      <GiantEye p={[-0.68, 1.42, 0]} s={0.82} t={t} dry={0.05} film={0.95} />
      {/* as 3 camadinhas: folhas curvas translucidas sobre o olho (rotulos DOM) */}
      {layers.map((c, i) => (
        // QA v4: discos pontudos flutuando longe do olho. v5: nascem mais
        // perto, mais espessos/opacos e assentam abraçando o topo do globo.
        // QA v5: ainda pairavam com vao sobre o globo (z frontal).
        // v6: descem 0.2, recuam p/ z=0.32 (dentro da silhueta do
        // globo) e alargam, assentando empilhadas no topo do olho.
        <Sph key={c} p={[-0.68, lerp(2.62 - i * 0.22, 2.12 - i * 0.11, u), 0.32]}
          r={[0, Math.sin(t * 1.5 + i) * 0.05, Math.sin(t * 2 + i * 2) * 0.02]}
          s={[2.05 - i * 0.1, 0.3, 0.72]} c={c} o={0.92} />))}
      {/* poeira varrida para o canto */}
      <Particles t={t} n={18} area={[1.6, 2.2, 0.8]} base={[lerp(-0.4, 2.5, u), 1.1, 1.0]}
        fall={0.7} size={0.05} c="#c9b18a" seed={15} />
      <Character t={t} p={[1.0, 0.05, 0.75]} scale={0.9} open={1} dry={0} mouth="smile"
        armL={-2.35 + Math.sin(t * 3.2) * 0.14} armR={0.4} lean={-0.03} seed={3} />
      <Particles t={t} n={14} area={[5.5, 3, 1.4]} base={[0, 0.6, 0.4]} fall={0.3} size={0.045} c="#ffffff" seed={18} />
    </group>);
};
const Shot5: React.FC<{ t: number }> = ({ t }) => {
  const u = seg(t, SHOT_STARTS[5], shotEnd(5));
  const wob = Math.sin(t * 9) * 0.05 * u;              // visao embacando
  return (
    <group>
      <Base ground="#e0aa63" hill="#c47f4a" path="#eec98e" />
      <Sun p={[0, 4.15, -4.9]} s={1.35} t={t} />
      <Cloud p={[-2.9, 4.3, -5]} s={0.8} c="#ffe3c2" />
      {[-3.2, 3.3].map((x) => (
        <group key={x} position={[x, 0, -1.8]}>
          <Cyl p={[0, 0.8, 0]} s={[0.48, 1.6, 0.48]} c="#357a52" />
          <Cyl p={[x > 0 ? -0.4 : 0.4, 1.0, 0]} s={[0.28, 0.75, 0.28]} c="#357a52" />
        </group>))}
      {/* placa embacada (duplicada translucida tremendo) */}
      <group position={[2.15 + wob, 0, -0.7]}>
        <Cyl p={[0, 0.7, 0]} s={[0.12, 1.4, 0.12]} c="#6b4a2f" />
        <Box p={[0, 1.75, 0]} s={[1.25, 0.85, 0.09]} c="#fff7e6" o={0.92} />
        <Box p={[wob * 2.4, 1.75, 0.06]} s={[1.25, 0.85, 0.05]} c="#fff7e6" o={0.4 * u} flat />
        <Disc p={[0, 1.82, 0.08]} s={[0.52, 0.36, 1]} c="#ffffff" flat />
        <Disc p={[0, 1.82, 0.1]} s={[0.24, 0.24, 1]} c="#d64541" flat />
        <Box p={[0, 1.48, 0.08]} s={[0.8, 0.09, 0.03]} c="#8a5a3b" flat />
      </group>
      <Character t={t} p={[-0.55, 0.05, 0.6]} scale={1.45} dry={0.45 + u * 0.55}
        open={1 - u * 0.30} mouth="wince"
        armL={-0.55 + Math.sin(t * 7) * 0.12} armR={0.55 - Math.sin(t * 7 + 1) * 0.12}
        lean={Math.sin(t * 5) * 0.02} />
      {/* vento com areia */}
      <Particles t={t} n={30} area={[6.5, 2.8, 1.6]} base={[0, 0.5, 0.7]} fall={0.85} size={0.05} c="#f0d29a" seed={22} />
      {Array.from({ length: 6 }, (_, i) => {
        const ph = (t * 0.8 + i / 6) % 1;
        return <Box key={i} p={[lerp(3.4, -3.4, ph), 1.1 + i * 0.42, 1.25]} s={[0.85, 0.045, 0.03]}
          c="#ffffff" o={0.55} flat />; })}
    </group>);
};
const Shot6: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[6], b = shotEnd(6);
  const drop = seg(t, a + 0.9, a + 2.0);               // lagrima cai
  const blink = seg(t, b - 1.15, b - 0.75) * (1 - seg(t, b - 0.55, b - 0.15));
  const relief = seg(t, b - 1.1, b - 0.2);
  return (
    <group>
      <Base ground="#a9d6c5" hill="#7fb8a4" path="#e2f2ea" />
      <Cloud p={[0, 4.35, -2.6]} s={1.5} c="#eaf6ff" />
      <Cloud p={[-2.9, 4.0, -4.6]} s={0.9} /><Cloud p={[2.9, 4.15, -4.7]} s={0.85} />
      <Tree p={[-3.1, 0, -2.2]} s={1.25} /><Tree p={[3.2, 0, -2.3]} s={1.15} />
      <Character t={t} p={[0, 0.05, 0.6]} scale={1.5} dry={1 - relief * 0.95}
        open={1 - blink * 0.34} mouth={relief > 0.5 ? "smile" : "o"}
        armL={-0.25 - relief * 1.9 + Math.sin(t * 3) * 0.1}
        armR={0.25 + relief * 1.9 - Math.sin(t * 3) * 0.1} lean={-relief * 0.02} />
      {/* lagrima gigante caindo no olho */}
      {drop < 1 && (
        <group position={[lerp(0.3, 0.38, drop), lerp(2.8, 2.28, drop), 1.05]}>
          <Cone p={[0, 0.1, 0]} s={[0.15, 0.22, 0.14]} c="#7ec8e3" o={0.92} />
          <Sph p={[0, -0.05, 0]} s={[0.19, 0.21, 0.17]} c="#7ec8e3" o={0.92} />
          <Disc p={[-0.04, -0.03, 0.11]} s={[0.07, 0.1, 1]} c="#ffffff" flat />
        </group>)}
      {relief > 0.05 && <Particles t={t} n={22} area={[3.4, 2.2, 1]} base={[0, 1.2, 1.15]}
        fall={0.6} size={0.06} c="#7ec8e3" seed={26} />}
      {/* pocinha de alivio na base */}
      <Cyl p={[0, 0.05, 1.75]} s={[2.6 + relief * 1.6, 0.05, 1.15]} c="#7ec8e3" o={0.65} flat />
    </group>);
};
const Shot7: React.FC<{ t: number }> = ({ t }) => {
  const blinkPhase = (t * 1.8) % 1;
  const open = blinkPhase > 0.88 ? 0.66 : 1;
  return <DeskSet t={t} dry={0} open={open} mouth="smile" happy />;
};

const SHOTS = [Shot0, Shot1, Shot2, Shot3, Shot4, Shot5, Shot6, Shot7];
const SKY = ["#f7e3bd", "#ffe0ae", "#a8dcf5", "#cfeefb", "#d8f0e8", "#ffd9a8", "#c4e8dc", "#f7e3bd"];

// camera perto e centrada: sujeito grande, base preenchida, glide em todo shot
type CamKey = { pos: [number, number, number]; look: [number, number, number]; fov: number };
const CAMS: [CamKey, CamKey][] = [
  [{ pos: [0.55, 2.25, 6.95], look: [-0.1, 2.18, 0.40], fov: 47 }, { pos: [-0.35, 2.05, 6.30], look: [-0.15, 2.23, 0.40], fov: 47 }],
  [{ pos: [-0.7, 2.20, 7.05], look: [0.0, 1.98, 0.00], fov: 47 }, { pos: [0.45, 2.00, 6.35], look: [0.0, 2.03, 0.00], fov: 47 }],
  [{ pos: [0.8, 2.10, 6.85], look: [-0.2, 1.88, 0.30], fov: 47 }, { pos: [-0.5, 1.95, 6.25], look: [-0.25, 1.93, 0.30], fov: 47 }],
  [{ pos: [-0.6, 2.15, 6.95], look: [0.0, 2.03, 0.00], fov: 47 }, { pos: [0.5, 2.00, 6.30], look: [0.0, 2.08, 0.00], fov: 47 }],
  [{ pos: [0.7, 2.25, 8.1], look: [0.1, 2.0, 0.00], fov: 47 }, { pos: [-0.4, 2.05, 7.5], look: [0.1, 2.0, 0.00], fov: 47 }],
  [{ pos: [-0.8, 2.10, 6.85], look: [-0.2, 1.93, 0.30], fov: 47 }, { pos: [0.35, 1.95, 6.20], look: [-0.3, 1.98, 0.30], fov: 47 }],
  [{ pos: [0.6, 2.30, 7.05], look: [0.0, 2.13, 0.30], fov: 47 }, { pos: [-0.3, 2.05, 6.25], look: [0.0, 2.18, 0.30], fov: 47 }],
  [{ pos: [-0.5, 2.2, 6.75], look: [-0.1, 2.23, 0.40], fov: 47 }, { pos: [0.4, 2.05, 6.15], look: [-0.15, 2.28, 0.40], fov: 47 }],
];
const CameraRig: React.FC<{ t: number; shot: number }> = ({ t, shot }) => {
  const { camera } = useThree();
  const a = CAMS[shot][0], b = CAMS[shot][1];
  const u = seg(t, SHOT_STARTS[shot], shotEnd(shot));
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(lerp(a.pos[0], b.pos[0], u), lerp(a.pos[1], b.pos[1], u), lerp(a.pos[2], b.pos[2], u));
  cam.lookAt(lerp(a.look[0], b.look[0], u), lerp(a.look[1], b.look[1], u), lerp(a.look[2], b.look[2], u));
  if (Math.abs(cam.fov - a.fov) > 0.01) { cam.fov = a.fov; cam.updateProjectionMatrix(); }
  return null;
};

const Inner: React.FC<{ t: number; shot: number }> = ({ t, shot }) => {
  const Shot = SHOTS[shot];
  return (
    <>
      <CameraRig t={t} shot={shot} />
      <color attach="background" args={[SKY[shot]]} />
      <fog attach="fog" args={[SKY[shot], 17, 32]} />
      <hemisphereLight args={["#fff4e0", "#7a9a6e", 1.0]} />
      <directionalLight position={[4, 6.5, 5]} intensity={2.1} color="#ffe3b3" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7}
        shadow-camera-top={7} shadow-camera-bottom={-4}
        shadow-camera-near={1} shadow-camera-far={24} shadow-bias={-0.0004} />
      <Shot t={t} />
    </>);
};

/** contador de piscadas + umidade do olho (progresso contavel, sem barra no topo) */
const hudAt = (t: number, shot: number) => {
  let blinks = 0, moisture = 100;
  if (shot === 0) { moisture = Math.round(lerp(100, 72, seg(t, SHOT_STARTS[0], shotEnd(0)))); }
  if (shot === 1) { moisture = Math.round(lerp(72, 38, seg(t, SHOT_STARTS[1], shotEnd(1)))); }
  if (shot === 2) { const u = seg(t, LINES[2].t0 + 1.2, LINES[2].t1 - 0.3);
    blinks = Math.round(lerp(0, 20, u)); moisture = Math.round(lerp(88, 100, u)); }
  if (shot === 3) { blinks = 21; moisture = 100; }
  if (shot === 4) { blinks = 22; moisture = 100; }
  if (shot === 5) { blinks = 22; moisture = Math.round(lerp(96, 24, seg(t, SHOT_STARTS[5], shotEnd(5)))); }
  if (shot === 6) { const u = seg(t, shotEnd(6) - 1.15, shotEnd(6) - 0.2);
    blinks = u > 0.4 ? 23 : 22; moisture = Math.round(lerp(24, 98, u)); }
  if (shot === 7) { blinks = 23 + Math.floor((t - SHOT_STARTS[7]) * 1.8); moisture = 100; }
  return { blinks, moisture };
};

export const NzSemPiscar: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const shot = shotAt(t);
  const { blinks, moisture } = hudAt(t, shot);
  const showChoice = shot === 7 && t > LINES[7].t1 - 1.7;
  const pill: React.CSSProperties = {
    background: "rgba(16,32,42,0.78)", color: "#ffffff", borderRadius: 999,
    padding: "13px 26px", fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 800,
    fontSize: 43, letterSpacing: 1, whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill style={{ background: SKY[shot] }}>
      <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
        gl={{ antialias: true, stencil: false, powerPreference: "default" }}
        camera={{ fov: 47, near: 0.1, far: 60, position: [0, 2.1, 6] }}>
        <Inner t={t} shot={shot} />
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 62, left: 48, right: 48,
        display: "flex", justifyContent: "space-between" }}>
        <div style={pill}>PISCADAS <span style={{ color: "#ffd66e" }}>{blinks}</span></div>
        <div style={pill}>UMIDADE <span style={{ color: moisture < 45 ? "#ff8a7a" : "#8fe3ff" }}>{moisture}%</span></div>
      </div>
      {shot === 4 && (
        <div style={{ position: "absolute", top: 400, left: 48, display: "flex",
          flexDirection: "column", gap: 22 }}>
          <div style={{ ...pill, fontSize: 40 }}><span style={{ color: "#f6c453" }}>●</span> ÓLEO</div>
          <div style={{ ...pill, fontSize: 40 }}><span style={{ color: "#7ec8e3" }}>●</span> ÁGUA</div>
          <div style={{ ...pill, fontSize: 40 }}><span style={{ color: "#b8e0c8" }}>●</span> MUCINA</div>
        </div>)}
      {showChoice && (
        <div style={{ position: "absolute", top: 1215, left: 48, right: 48,
          display: "flex", justifyContent: "center", gap: 28 }}>
          <div style={{ ...pill, background: "#ffd66e", color: "#14202a", fontSize: 56 }}>PISCA</div>
          <div style={{ ...pill, fontSize: 56 }}>AGUENTA?</div>
        </div>)}
    </AbsoluteFill>);
};
