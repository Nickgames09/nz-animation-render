// NZ 2026-12-30 17h — "3 animais que dormem de um jeito impossivel"
// RANKING3 em cartoon-3d-short (fahniazz/shorts-studio-skills, MIT): mecanica
// paper-diorama (personagens articulados em mundo 3D three.js no Remotion),
// cena/personagens/roteiro 100% originais NZ, nada copiado do teste de 23/12.
// Correcoes do teste: sujeito GRANDE e centrado (camera perto, look no
// centro), metade inferior preenchida (chao/agua/props em primeiro plano),
// 8 microcenas com corte por frase, movimento em toda cena, sem barra no
// topo. Numero grande 3->2->1 por item, cenario proprio por item, voto de
// uma palavra no fim. Render enxuto p/ swangle sem GPU: esferas 14x10,
// particulas <=18/cena, shadow-map 512, sem pos. Tudo funcao pura do frame.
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
    <cylinderGeometry args={[0.5, 0.5, 1, 14]} />{mat(c, o, flat)}</mesh>);
const Cone: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <coneGeometry args={[0.5, 1, 14]} />{mat(c, o, flat)}</mesh>);
const Sph: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow receiveShadow>
    <sphereGeometry args={[0.5, 14, 10]} />{mat(c, o, flat)}</mesh>);
const Disc: React.FC<P> = ({ p, r, s = [1, 1, 1], c, o, flat }) => (
  <mesh position={p} rotation={r} scale={s} castShadow>
    <circleGeometry args={[0.5, 24]} />{mat(c, o, flat)}</mesh>);
/** arco (olho fechado / sorriso): meia-lua de torus */
const Arc: React.FC<{ p: [number, number, number]; s?: number; c?: string; flip?: boolean }> =
  ({ p, s = 1, c = "#241a2e", flip = false }) => (
    <mesh position={p} rotation={[0, 0, flip ? 0 : Math.PI]} scale={[s, s, s]}>
      <torusGeometry args={[0.09, 0.018, 6, 14, Math.PI]} />
      <meshBasicMaterial color={c} /></mesh>);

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
    <Cyl p={[0, -0.22, 0.4]} s={[15, 0.45, 12]} c="#5d4a63" />
    <Cyl p={[0, -0.02, 0.4]} s={[14.4, 0.1, 11.4]} c={ground} />
    {path && <Box p={[0, 0.04, 1.5]} s={[8, 0.05, 2.2]} c={path} />}
    <Sph p={[-4.2, -0.4, -5.6]} s={[7, 3.4, 3]} c={hill} />
    <Sph p={[4.2, -0.6, -6]} s={[8, 4, 3.2]} c={hill} />
    <Sph p={[0, -1.2, -7.4]} s={[9.5, 4.4, 3]} c={mixCol(hill, "#ffffff", 0.14)} />
  </group>);

const Moon: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={[s, s, s]}>
    <Disc s={[1.15, 1.15, 1]} c="#f7ead0" flat />
    <Disc p={[0.28, 0.12, 0.02]} s={[0.95, 0.95, 1]} c="#2c2440" flat />
  </group>);
const Cloud: React.FC<{ p: [number, number, number]; s?: number; c?: string }> = ({ p, s = 1, c = "#ffffff" }) => (
  <group position={p} scale={[s, s, s]}>
    <Sph s={[1.7, 0.75, 0.55]} c={c} flat />
    <Sph p={[-0.6, -0.1, 0]} s={[1.05, 0.6, 0.5]} c={c} flat />
    <Sph p={[0.6, -0.1, 0]} s={[1.1, 0.65, 0.5]} c={c} flat />
  </group>);

/** galho horizontal (eixo X) onde o morcego pendura */
const Branch: React.FC<{ p: [number, number, number]; len?: number; thick?: number }> =
  ({ p, len = 7, thick = 0.26 }) => (
    <group position={p}>
      <Cyl r={[0, 0, Math.PI / 2]} s={[thick, len, thick]} c="#6b4a2f" />
      <Cyl p={[-len * 0.32, 0.28, -0.1]} r={[0, 0, 2.25]} s={[thick * 0.55, 1.5, thick * 0.55]} c="#7a5636" />
      <Cyl p={[len * 0.36, 0.24, -0.12]} r={[0, 0, -2.35]} s={[thick * 0.5, 1.3, thick * 0.5]} c="#7a5636" />
      {[-0.42, -0.18, 0.22, 0.44].map((f, i) => (
        <Sph key={i} p={[f * len, 0.3, 0.05]} r={[0, 0, f * 2]} s={[0.55, 0.3, 0.12]} c="#3f7d4e" flat />))}
    </group>);

/** MORCEGO original pendurado: pes no galho (y local 1.62), cabeca embaixo.
 *  Anatomia conectada: pernas pes->corpo, asas enroladas sobrepostas ao
 *  corpo, orelhas/focinho/presas na cabeca. */
const Bat: React.FC<{ t: number; p: [number, number, number]; scale?: number; seed?: number }> =
  ({ t, p, scale = 1.12, seed = 0 }) => {
    const swing = Math.sin(t * 1.5 + seed) * 0.045;
    const breathe = Math.sin(t * 1.9 + seed) * 0.015;
    return (
      <group position={p} scale={[scale, scale, scale]}>
        {/* gira em torno do galho (pivo no grip) */}
        <group position={[0, 1.62, 0]} rotation={[0, 0, swing]}>
          <group position={[0, -1.62, 0]}>
            {/* pernas: do topo do corpo ate os pes no galho */}
            {([-1, 1] as const).map((side) => (
              <group key={side}>
                <Box p={[side * 0.22, 1.32, 0]} r={[0, 0, side * 0.1]} s={[0.15, 0.62, 0.14]} c="#5a4368" />
                {/* dedos enrolados no galho: esferas em volta da secao */}
                {[0, 1, 2, 3].map((i) => {
                  const a = -0.5 + i * 0.85;
                  return <Sph key={i} p={[side * 0.25 + (i - 1.5) * 0.055, 1.62 + Math.sin(a) * 0.15, Math.cos(a) * 0.15]}
                    s={[0.11, 0.11, 0.11]} c="#8a6a9e" />; })}
              </group>))}
            {/* corpo */}
            <Sph p={[0, 0.55, 0]} s={[1.02 * (1 + breathe), 1.5, 0.82]} c="#6d5285" />
            <Sph p={[0, 0.5, 0.3]} s={[0.66, 1.1, 0.42]} c="#9a7fb5" />
            {/* asas enroladas: membranas sobrepostas dos dois lados */}
            {([-1, 1] as const).map((side) => (
              <group key={side}>
                <Sph p={[side * 0.47, 0.48, 0.16]} r={[0, 0, side * -0.3]} s={[0.72, 1.72, 0.3]} c="#4c3860" />
                <Box p={[side * 0.42, 0.78, 0.34]} r={[0, 0, side * 0.5]} s={[0.07, 1.05, 0.05]} c="#7a5f96" flat />
                {[0, 1, 2].map((i) => (
                  <Sph key={i} p={[side * (0.62 - i * 0.17), -0.32 + i * 0.05, 0.2]} s={[0.3, 0.34, 0.16]} c="#4c3860" />))}
              </group>))}
            {/* cabeca embaixo */}
            <group position={[0, -0.34, 0.12]}>
              <Sph s={[0.78, 0.72, 0.66]} c="#7d619b" />
              {([-1, 1] as const).map((side) => (
                <group key={side}>
                  <Cone p={[side * 0.3, -0.42, 0]} r={[0, 0, Math.PI + side * 0.45]} s={[0.34, 0.55, 0.16]} c="#6d5285" />
                  <Cone p={[side * 0.3, -0.4, 0.09]} r={[0, 0, Math.PI + side * 0.45]} s={[0.18, 0.36, 0.08]} c="#e8a0b8" flat />
                </group>))}
              <Arc p={[-0.17, 0.06, 0.34]} s={1.15} />
              <Arc p={[0.17, 0.06, 0.34]} s={1.15} />
              <Sph p={[0, -0.1, 0.36]} s={[0.2, 0.15, 0.1]} c="#e8a0b8" flat />
              {([-1, 1] as const).map((side) => (
                <Cone key={side} p={[side * 0.09, -0.26, 0.34]} r={[0, 0, Math.PI]} s={[0.07, 0.16, 0.05]} c="#ffffff" flat />))}
              <Disc p={[-0.3, -0.14, 0.3]} s={[0.17, 0.11, 1]} c="#e88a9e" o={0.6} flat />
              <Disc p={[0.3, -0.14, 0.3]} s={[0.17, 0.11, 1]} c="#e88a9e" o={0.6} flat />
            </group>
          </group>
        </group>
      </group>);
  };

/** LONTRA-MARINHA original flutuando de barriga p/ cima (vista frontal).
 *  inner=1: pata interna p/ direita (lontra da esquerda); -1 espelha. */
const Otter: React.FC<{ t: number; p: [number, number, number]; scale?: number;
  inner?: 1 | -1; seed?: number; kelp?: boolean }> =
  ({ t, p, scale = 0.95, inner = 1, seed = 0, kelp = false }) => {
    const bob = Math.sin(t * 1.7 + seed) * 0.05;
    const rock = Math.sin(t * 1.3 + seed) * 0.03;
    return (
      <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, 0, rock]} scale={[scale, scale, scale]}>
        {/* sombra/ondulacao na agua */}
        <Cyl p={[0, -1.02, -0.08]} s={[1.7, 0.05, 0.75]} c="#0d3a4a" o={0.3} flat />
        {/* cauda atras, entrando na agua */}
        <Cone p={[-inner * 0.62, -0.78, -0.18]} r={[0, 0, inner * 2.5]} s={[0.42, 1.15, 0.34]} c="#5d4030" />
        {/* corpo + barriga */}
        <Sph s={[1.18, 1.66, 0.88]} c="#7a5636" />
        <Sph p={[0, -0.08, 0.32]} s={[0.82, 1.28, 0.5]} c="#d9b98c" />
        {kelp && (
          <group>
            <Box p={[0, -0.28, 0.56]} r={[0, 0, 0.5]} s={[1.35, 0.2, 0.1]} c="#2e7d5b" />
            <Box p={[0.1, -0.52, 0.56]} r={[0, 0, -0.42]} s={[1.25, 0.18, 0.1]} c="#359268" />
            {[-0.45, 0, 0.45].map((x, i) => (
              <Sph key={i} p={[x, -0.4 + (i % 2) * 0.18, 0.62]} r={[0, 0, x]} s={[0.42, 0.2, 0.08]} c="#46b07c" flat />))}
          </group>)}
        {/* pata externa levantada (fora da agua) */}
        <group position={[-inner * 0.52, 0.42, 0.3]} rotation={[0, 0, inner * 0.85 + Math.sin(t * 2 + seed) * 0.06]}>
          <Box p={[0, 0.3, 0]} s={[0.24, 0.66, 0.2]} c="#6b4a2f" />
          <Sph p={[0, 0.68, 0.04]} s={[0.34, 0.36, 0.22]} c="#5d4030" />
        </group>
        {/* pata interna estendida p/ segurar a parceira */}
        {/* braco curto e quase horizontal: centro da patinha em x local
            inner*0.956, y 0.584 — parceiras posicionadas p/ as patinhas se
            tocarem no centro sem cruzar (sem X, sem vao) */}
        <group position={[inner * 0.5, 0.38, 0.42]} rotation={[0, 0, inner * -1.15]}>
          <Box p={[0, 0.22, 0]} s={[0.24, 0.52, 0.2]} c="#6b4a2f" />
          <Sph p={[0, 0.5, 0.05]} s={[0.38, 0.4, 0.24]} c="#5d4030" />
          {[-0.1, 0, 0.1].map((x, i) => (
            <Sph key={i} p={[x, 0.6, 0.1]} s={[0.11, 0.13, 0.1]} c="#4c3423" />))}
        </group>
        {/* pes nadadeira na linha d'agua */}
        {([-1, 1] as const).map((side) => (
          <group key={side} position={[side * 0.38, -0.92, 0.3]} rotation={[0, 0, side * -0.5]}>
            <Sph s={[0.42, 0.62, 0.2]} c="#5d4030" />
            {[-0.11, 0, 0.11].map((x, i) => (
              <Box key={i} p={[x, 0.3, 0.08]} s={[0.035, 0.2, 0.03]} c="#3d2a1c" flat />))}
          </group>))}
        {/* cabeca */}
        <group position={[0, 1.08, 0.14]} rotation={[0, 0, Math.sin(t * 0.9 + seed) * 0.04]}>
          {([-1, 1] as const).map((side) => (
            <group key={side}>
              <Disc p={[side * 0.34, 0.3, -0.02]} s={[0.26, 0.26, 1]} c="#6b4a2f" />
              <Disc p={[side * 0.34, 0.3, 0.02]} s={[0.14, 0.14, 1]} c="#d9b98c" flat />
            </group>))}
          <Sph s={[0.86, 0.8, 0.72]} c="#8a6844" />
          <Sph p={[0, -0.16, 0.3]} s={[0.52, 0.38, 0.3]} c="#e8d3ae" />
          <Arc p={[-0.18, 0.14, 0.38]} s={1.1} c="#33241a" />
          <Arc p={[0.18, 0.14, 0.38]} s={1.1} c="#33241a" />
          <Sph p={[0, -0.05, 0.46]} s={[0.2, 0.14, 0.1]} c="#33241a" flat />
          <Arc p={[0, -0.2, 0.46]} s={0.85} c="#33241a" />
          {([-1, 1] as const).map((side) => [0, 1].map((i) => (
            <Box key={`${side}-${i}`} p={[side * 0.36, -0.1 - i * 0.09, 0.42]} r={[0, 0, side * (0.12 + i * 0.18)]}
              s={[0.3, 0.022, 0.02]} c="#fff7e6" o={0.85} flat />)))}
        </group>
      </group>);
  };

/** GOLFINHO original de perfil nadando devagar (cabeca p/ direita).
 *  eyeOpen: olho visivel aberto (vigia) ou fechado (descansa). */
const Dolphin: React.FC<{ t: number; p: [number, number, number]; scale?: number;
  eyeOpen?: boolean; seed?: number; tilt?: number }> =
  ({ t, p, scale = 0.8, eyeOpen = true, seed = 0, tilt = 0 }) => {
    const swim = Math.sin(t * 2.1 + seed);
    const tail = Math.sin(t * 2.1 + seed - 0.7) * 0.16;
    return (
      <group position={[p[0], p[1] + swim * 0.07, p[2]]} rotation={[0, 0, tilt + swim * 0.03]}
        scale={[scale, scale, scale]}>
        {/* cauda: pedunculo + nadadeira caudal bifurcada */}
        <group position={[-1.28, 0, 0]} rotation={[0, 0, tail]}>
          <Cone p={[-0.3, 0, 0]} r={[0, 0, Math.PI / 2 + 0.12]} s={[0.52, 0.95, 0.4]} c="#4a7fa5" />
          <Sph p={[-0.92, 0.3, 0]} r={[0, 0, 0.65]} s={[0.85, 0.34, 0.14]} c="#3d6d91" />
          <Sph p={[-0.92, -0.3, 0]} r={[0, 0, -0.65]} s={[0.85, 0.34, 0.14]} c="#3d6d91" />
        </group>
        {/* corpo + barriga */}
        <Sph s={[2.65, 1.02, 0.92]} c="#5b93b8" />
        <Sph p={[0.12, -0.24, 0.28]} s={[2.15, 0.64, 0.52]} c="#dceef7" />
        {/* cabeca/melao + focinho */}
        <Sph p={[1.08, 0.16, 0]} s={[0.95, 0.88, 0.84]} c="#5b93b8" />
        <Cone p={[1.62, -0.04, 0]} r={[0, 0, -Math.PI / 2 + 0.08]} s={[0.42, 0.85, 0.36]} c="#6ea6c9" />
        <Box p={[1.02, 0.58, 0]} s={[0.22, 0.06, 0.12]} c="#3d6d91" flat />
        {/* nadadeira dorsal + peitoral */}
        <Cone p={[-0.18, 0.62, 0]} r={[0, 0, 0.42]} s={[0.6, 0.85, 0.16]} c="#3d6d91" />
        <group position={[0.55, -0.42, 0.3]} rotation={[0, 0, 2.45 + swim * 0.14]}>
          <Cone p={[0, 0.32, 0]} s={[0.42, 0.8, 0.14]} c="#3d6d91" />
        </group>
        {/* olho visivel + sorriso */}
        {eyeOpen ? (
          <group position={[1.02, 0.14, 0.44]}>
            <Disc s={[0.17, 0.17, 1]} c="#14202a" flat />
            <Disc p={[0.04, 0.05, 0.02]} s={[0.06, 0.06, 1]} c="#ffffff" flat />
          </group>) : <Arc p={[1.02, 0.16, 0.44]} s={1.05} c="#14202a" />}
        <Arc p={[1.38, -0.16, 0.3]} s={1.25} c="#2c4a61" />
        <Disc p={[0.72, -0.12, 0.42]} s={[0.2, 0.13, 1]} c="#e8a0b8" o={0.55} flat />
      </group>);
  };

/** cerebro metade/metade: acordada amarela, dormindo azul-acinzentada */
const Brain: React.FC<{ p: [number, number, number]; s?: number; awakeLeft: boolean }> =
  ({ p, s = 1, awakeLeft }) => (
    <group position={p} scale={[s, s, s]}>
      <mesh scale={[1.15, 0.95, 1]}>
        <circleGeometry args={[0.5, 24, Math.PI / 2, Math.PI]} />
        {mat(awakeLeft ? "#ffd66e" : "#8fa8c8", 1, true)}</mesh>
      <mesh scale={[1.15, 0.95, 1]}>
        <circleGeometry args={[0.5, 24, -Math.PI / 2, Math.PI]} />
        {mat(awakeLeft ? "#8fa8c8" : "#ffd66e", 1, true)}</mesh>
      {[-0.32, -0.12, 0.12, 0.32].map((x, i) => (
        <Sph key={i} p={[x, 0.4 - Math.abs(x) * 0.35, 0.02]} s={[0.3, 0.26, 0.1]}
          c={(x < 0) === awakeLeft ? "#ffd66e" : "#8fa8c8"} flat />))}
      <Box p={[0, 0, 0.03]} s={[0.035, 0.85, 0.02]} c="#5d4a63" flat />
      {/* olho na metade acordada / arco na dormindo */}
      <Disc p={[awakeLeft ? -0.26 : 0.26, 0.05, 0.05]} s={[0.16, 0.16, 1]} c="#14202a" flat />
      <Arc p={[awakeLeft ? 0.26 : -0.26, 0.07, 0.05]} s={0.95} c="#33415c" />
    </group>);

const Kelp: React.FC<{ p: [number, number, number]; s?: number; t: number; seed?: number }> =
  ({ p, s = 1, t, seed = 0 }) => (
    <group position={p} scale={[s, s, s]}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[(i - 1) * 0.34, 0, -i * 0.12]} rotation={[0, 0, Math.sin(t * 1.2 + seed + i) * 0.07]}>
          <Box p={[0, 1.1, 0]} s={[0.09, 2.3, 0.06]} c="#2e7d5b" />
          {[0.45, 1.05, 1.65, 2.15].map((y, j) => (
            <Sph key={j} p={[(j % 2 ? 0.2 : -0.2), y, 0.04]} r={[0, 0, (j % 2 ? -0.7 : 0.7)]}
              s={[0.52, 0.22, 0.08]} c={j % 2 ? "#46b07c" : "#359268"} flat />))}
        </group>))}
    </group>);

const Waves: React.FC<{ t: number; y?: number; c?: string }> = ({ t, y = 0.55, c = "#7ec8e3" }) => (
  <group>
    <Box p={[0, y - 0.55, 1.15]} s={[11, 1.15, 0.5]} c={c} o={0.5} flat />
    {Array.from({ length: 9 }, (_, i) => (
      <Sph key={i} p={[-3.6 + i * 0.9 + Math.sin(t * 1.8 + i * 1.4) * 0.14, y + Math.sin(t * 2.2 + i) * 0.045, 1.3]}
        s={[0.95, 0.3, 0.3]} c="#e8f7fd" o={0.85} flat />))}
  </group>);

// ---------- shots (corte ~0,12 s antes de cada frase) ----------
const Shot0: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {/* tres faixas: caverna / superficie / fundo do mar */}
    <Box p={[0, 3.85, -2.6]} s={[11, 2.3, 0.3]} c="#2c2440" />
    <Box p={[0, 2.05, -2.6]} s={[11, 1.5, 0.3]} c="#f2a65a" />
    <Box p={[0, 0.45, -2.6]} s={[11, 1.9, 0.3]} c="#1d5f7a" />
    <Moon p={[2.55, 4.35, -2.3]} s={0.62} />
    <Branch p={[0, 4.35, -0.6]} len={6.4} thick={0.2} />
    {/* pes no galho: p.y = 4.35 - 1.62*scale */}
    <Bat t={t} p={[-0.55, 3.35, -0.4]} scale={0.62} />
    <Bat t={t} p={[1.05, 3.64, -0.9]} scale={0.44} seed={2.4} />
    {/* lontras deitadas flutuando: corpo baixo na faixa da agua, patinhas
        juntas no centro (x = 0.956*0.52 + 0.07), espuma na linha d'agua
        cobrindo os pes — nada em pe sobre a faixa */}
    <Otter t={t} p={[-0.57, 1.45, -0.2]} scale={0.52} inner={1} />
    <Otter t={t} p={[0.57, 1.45, -0.2]} scale={0.52} inner={-1} seed={1.7} />
    <Cyl p={[0, 1.14, -0.05]} s={[2.5, 0.07, 0.95]} c="#2e93ad" o={0.75} flat />
    {[-0.95, -0.48, 0, 0.48, 0.95].map((x, i) => (
      <Sph key={i} p={[x + Math.sin(t * 2 + i * 1.7) * 0.05, 1.2, 0.32]} s={[0.55, 0.2, 0.22]} c="#e8f7fd" o={0.9} flat />))}
    <Dolphin t={t} p={[0, 0.78, -0.2]} scale={0.52} eyeOpen />
    <Particles t={t} n={16} area={[6, 4.4, 1]} base={[0, 0.5, 0.6]} fall={0.16} size={0.045} c="#fff3b0" seed={3} />
  </group>);

const Shot1: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base ground="#3d3358" hill="#2c2440" path="#4c4068" />
    <Box p={[0, 3.4, -3.4]} s={[11, 4.4, 0.3]} c="#241c38" />
    {/* estalactites + abertura com lua */}
    {[-3.2, -2.1, -0.9, 0.6, 1.9, 3.1].map((x, i) => (
      <Cone key={i} p={[x, 4.55 - (i % 3) * 0.22, -2.4]} r={[0, 0, Math.PI]} s={[0.75, 1.7 + (i % 3) * 0.5, 0.6]} c="#4c4068" />))}
    <Moon p={[2.6, 3.9, -3.1]} s={0.85} />
    <Branch p={[0, 3.62, 0]} len={7.4} />
    <Bat t={t} p={[0, 1.8, 0.25]} scale={1.12} />
    <Bat t={t} p={[-2.15, 2.73, -1.5]} scale={0.55} seed={2.1} />
    <Bat t={t} p={[2.3, 2.87, -1.8]} scale={0.46} seed={4.2} />
    {/* cristais em primeiro plano */}
    {[-2.5, -2.05, 2.15, 2.6].map((x, i) => (
      <Cone key={i} p={[x, 0.42, 1.35]} r={[0, 0, (i % 2 ? -0.22 : 0.2)]} s={[0.5, 1.05 + (i % 2) * 0.35, 0.42]}
        c={i % 2 ? "#8fe3ff" : "#b8a8e8"} o={0.92} />))}
    <Particles t={t} n={18} area={[6, 3.4, 1.4]} base={[0, 0.5, 0.6]} fall={0.2} size={0.045} c="#cfc4f0" seed={7} />
  </group>);

const Shot2: React.FC<{ t: number }> = ({ t }) => {
  const u = seg(t, SHOT_STARTS[2], shotEnd(2));
  return (
    <group>
      <Base ground="#463a63" hill="#332a4d" path="#574a78" />
      <Box p={[0, 3.4, -3.4]} s={[11, 4.4, 0.3]} c="#2c2440" />
      {[-2.8, -1.4, 1.6, 3.0].map((x, i) => (
        <Cone key={i} p={[x, 4.6, -2.4]} r={[0, 0, Math.PI]} s={[0.7, 1.5 + (i % 2) * 0.5, 0.55]} c="#574a78" />))}
      {/* galho grosso em close, pes travados em cima */}
      <Branch p={[0, 3.35, 0.1]} len={7.6} thick={0.42} />
      <Bat t={t} p={[0, 1.52, 0.3]} scale={1.13} />
      {/* setas da gravidade puxando p/ baixo (o peso trava) */}
      {[-1.55, 1.55].map((x, i) => {
        const ph = (t * 0.9 + i * 0.5) % 1;
        return (
          <group key={i} position={[x, lerp(3.1, 1.7, ph), 0.75]} >
            <Box p={[0, 0.22, 0]} s={[0.13, 0.5, 0.06]} c="#ffd66e" flat />
            <Cone p={[0, -0.18, 0]} r={[0, 0, Math.PI]} s={[0.42, 0.42, 0.1]} c="#ffd66e" flat />
          </group>); })}
      {/* anel de destaque nos pes */}
      <mesh position={[0, 3.35, 0.55]} scale={[1.25, 0.62, 1]}>
        <torusGeometry args={[0.5, 0.028, 6, 32]} />
        <meshBasicMaterial color="#ffd66e" transparent opacity={0.35 + u * 0.6} /></mesh>
      {[-2.45, 2.5].map((x, i) => (
        <Cone key={i} p={[x, 0.4, 1.3]} r={[0, 0, i ? -0.2 : 0.22]} s={[0.48, 1.0, 0.4]} c="#8fe3ff" o={0.9} />))}
      <Particles t={t} n={14} area={[6, 3.2, 1.2]} base={[0, 0.5, 0.6]} fall={0.22} size={0.045} c="#cfc4f0" seed={11} />
    </group>);
};

const Shot3: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base ground="#1d7a8c" hill="#14606f" />
    <Box p={[0, 3.9, -3.6]} s={[11, 2.6, 0.3]} c="#f7b267" />
    <Disc p={[-2.55, 4.15, -3.3]} s={[1.25, 1.25, 1]} c="#ffd66e" flat />
    <Cloud p={[2.6 + Math.sin(t * 0.3) * 0.35, 4.35, -3.2]} s={0.9} c="#ffe9d6" />
    <Kelp p={[-2.75, 0.1, -1.6]} s={1.05} t={t} seed={1} />
    <Kelp p={[2.8, 0.1, -1.9]} s={0.92} t={t} seed={5} />
    <Otter t={t} p={[-0.98, 1.58, 0.15]} scale={0.92} inner={1} />
    <Otter t={t} p={[0.98, 1.58, 0.15]} scale={0.92} inner={-1} seed={1.7} />
    {/* coracaozinho sobre as patinhas juntas (patinhas em y~2.12) */}
    <group position={[0, 2.44 + Math.sin(t * 2.4) * 0.06, 0.75]} scale={[1 + Math.sin(t * 4.8) * 0.08, 1, 1]}>
      <Sph p={[-0.11, 0.07, 0]} s={[0.26, 0.26, 0.12]} c="#e86a92" flat />
      <Sph p={[0.11, 0.07, 0]} s={[0.26, 0.26, 0.12]} c="#e86a92" flat />
      <Cone p={[0, -0.14, 0]} r={[0, 0, Math.PI]} s={[0.42, 0.42, 0.12]} c="#e86a92" flat />
    </group>
    <Waves t={t} y={0.62} />
    <Particles t={t} n={14} area={[6, 2.6, 1]} base={[0, 1.0, 0.7]} fall={0.3} size={0.045} c="#ffffff" seed={13} />
  </group>);

const Shot4: React.FC<{ t: number }> = ({ t }) => {
  const u = seg(t, SHOT_STARTS[4], shotEnd(4));
  return (
    <group>
      <Base ground="#175f73" hill="#0f4a5c" />
      <Box p={[0, 3.9, -3.6]} s={[11, 2.6, 0.3]} c="#7a5f96" />
      <Moon p={[2.6, 4.25, -3.3]} s={0.8} />
      <Cloud p={[-2.6, 4.4, -3.2]} s={0.85} c="#cfc4f0" />
      {/* kelp curto, atras e nas bordas: nao cobre pernas nem a legenda */}
      <Kelp p={[-2.35, 0.05, -1.9]} s={0.75} t={t} seed={2} />
      <Kelp p={[2.4, 0.05, -2.1]} s={0.68} t={t} seed={8} />
      {/* par segurado (kelp enrolado numa delas), firme no centro */}
      <Otter t={t} p={[-0.98, 1.54, 0.15]} scale={0.92} inner={1} kelp />
      <Otter t={t} p={[0.98, 1.54, 0.15]} scale={0.92} inner={-1} seed={1.7} />
      {/* folha solta levada pela correnteza p/ contraste */}
      <group position={[lerp(-2.9, 3.1, (t * 0.24) % 1), 0.78 + Math.sin(t * 3) * 0.05, 0.95]}
        rotation={[0, 0, t * 1.6]}>
        <Sph s={[0.62, 0.3, 0.1]} c="#46b07c" flat />
      </group>
      {/* correnteza ATRAS do par (z=-0.7) + espuma so nas laterais na
          linha d'agua: nenhuma fita atravessa a barriga como barra */}
      {[0, 1].map((i) => {
        const ph = (t * 0.5 + i / 2) % 1;
        return <Box key={i} p={[lerp(-3.2, 3.2, ph), 1.0 + i * 0.42, -0.7]} s={[1.25, 0.07, 0.04]}
          c="#bfe9f7" o={0.55} flat />; })}
      {([-1, 1] as const).map((side) => (
        <Box key={side} p={[side * (1.68 + Math.sin(t * 2.6 + side) * 0.07), 0.82, 0.95]}
          s={[0.55, 0.06, 0.04]} c="#dff4fc" o={0.8} flat />))}
      <Waves t={t} y={0.58} c="#2e93ad" />
      <Particles t={t} n={14} area={[6, 2.4, 1]} base={[0, 1.0, 0.7]} fall={0.34} size={0.045} c="#dff4fc" seed={17} />
      {/* leve deriva do par inteiro e volta (seguras, nao vao embora) */}
      <group position={[Math.sin(u * Math.PI) * 0.0, 0, 0]} />
    </group>);
};

const Shot5: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base ground="#14606f" hill="#0d4a5c" path="#1d7a8c" />
    <Box p={[0, 4.35, -3.6]} s={[11, 1.7, 0.3]} c="#7ec8e3" o={0.85} flat />
    {/* raios de luz descendo */}
    {[-2.4, -0.8, 0.9, 2.5].map((x, i) => (
      <Box key={i} p={[x, 2.9, -2.2]} r={[0, 0, 0.32]} s={[0.55, 3.6, 0.08]} c="#fff3b0" o={0.22} flat />))}
    <Dolphin t={t} p={[-0.15, 1.72, 0.1]} scale={0.82} eyeOpen />
    {/* cerebro metade/metade ligado a cabeca por pontinhos */}
    <Brain p={[0.72, 3.32, 0.55]} s={1.05} awakeLeft />
    {[0, 1, 2].map((i) => (
      <Sph key={i} p={[0.72, 2.78 - i * 0.24, 0.55]} s={[0.09, 0.09, 0.06]} c="#ffffff" o={0.85} flat />))}
    {/* corais/algas em primeiro plano */}
    {[-2.6, 2.65].map((x, i) => (
      <group key={i} position={[x, 0.05, 1.25]}>
        <Cyl p={[0, 0.35, 0]} s={[0.3, 0.75, 0.3]} c="#e86a92" />
        <Cyl p={[i ? -0.3 : 0.3, 0.55, 0]} r={[0, 0, i ? 0.6 : -0.6]} s={[0.2, 0.65, 0.2]} c="#f08cae" />
        <Sph p={[0, 0.78, 0]} s={[0.34, 0.3, 0.3]} c="#f6a8c0" flat />
      </group>))}
    <Kelp p={[-3.0, 0.0, -1.8]} s={0.95} t={t} seed={4} />
    <Particles t={t} n={18} area={[6, 3.6, 1.4]} base={[0, 0.4, 0.6]} fall={0.38} size={0.055} c="#e8f7fd" seed={19} up />
  </group>);

const Shot6: React.FC<{ t: number }> = ({ t }) => {
  const a = SHOT_STARTS[6];
  const swap = seg(t, a + 1.9, a + 2.5);          // metades trocam no meio da frase
  const rise = Math.sin(seg(t, a + 0.2, shotEnd(6) - 0.3) * Math.PI);
  return (
    <group>
      <Base ground="#1d7a8c" hill="#14606f" />
      <Box p={[0, 4.0, -3.6]} s={[11, 2.4, 0.3]} c="#a8dcf5" />
      <Disc p={[2.6, 4.35, -3.3]} s={[1.15, 1.15, 1]} c="#ffd66e" flat />
      <Cloud p={[-2.6 + Math.sin(t * 0.35) * 0.3, 4.45, -3.2]} s={0.9} />
      {/* golfinho sobe p/ respirar sem acordar de vez */}
      <Dolphin t={t} p={[-0.15, 1.35 + rise * 0.55, 0.1]} scale={0.82}
        eyeOpen={swap < 0.5} tilt={rise * 0.22} />
      {/* esguicho do espirculo */}
      {rise > 0.55 && <Particles t={t} n={12} area={[0.9, 0.9, 0.5]} base={[0.62, 2.35, 0.5]}
        fall={0.9} size={0.055} c="#e8f7fd" seed={23} up />}
      <Brain p={[0.72, 3.42, 0.55]} s={1.05} awakeLeft={swap < 0.5} />
      {[0, 1, 2].map((i) => (
        <Sph key={i} p={[0.72, 2.88 - i * 0.24, 0.55]} s={[0.09, 0.09, 0.06]} c="#ffffff" o={0.85} flat />))}
      <Waves t={t} y={0.72} />
      <Kelp p={[2.95, 0.0, -1.9]} s={0.85} t={t} seed={6} />
      <Particles t={t} n={12} area={[6, 2.2, 1]} base={[0, 1.1, 0.7]} fall={0.3} size={0.045} c="#ffffff" seed={29} />
    </group>);
};

const Shot7: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base ground="#3d3358" hill="#2c2440" path="#574a78" />
    <Box p={[0, 3.6, -3.6]} s={[11, 3.8, 0.3]} c="#241c38" />
    <Moon p={[-2.05, 4.15, -3.3]} s={0.68} />
    <Cloud p={[2.1, 4.3, -3.3]} s={0.72} c="#cfc4f0" />
    {/* podio 3-2-1 compacto e baixo (tops 0.75/1.0/1.3), largura total
        +-2.08 c/ margem nas bordas na camera afastada (z~8.45, fov 50) */}
    <Box p={[-1.45, 0.38, -0.3]} s={[1.25, 0.75, 1.1]} c="#8a6a3b" />
    <Box p={[1.45, 0.5, -0.3]} s={[1.25, 1.0, 1.1]} c="#a8b8c8" />
    <Box p={[0, 0.65, -0.3]} s={[1.4, 1.3, 1.15]} c="#f6c453" />
    {/* no3 morcego pendurado em arco com postes sobre o degrau dele */}
    <Box p={[-1.95, 1.68, -0.1]} s={[0.09, 1.86, 0.09]} c="#6b4a2f" />
    <Box p={[-0.95, 1.68, -0.1]} s={[0.09, 1.86, 0.09]} c="#6b4a2f" />
    <Branch p={[-1.45, 2.6, -0.1]} len={1.5} thick={0.16} />
    <Bat t={t} p={[-1.45, 1.63, 0.05]} scale={0.6} />
    {/* no2 DUAS lontras na banheirinha, patinhas juntas no centro dela,
        segunda lontra a frente e um pouco mais alta (nunca escondida) */}
    <Cyl p={[1.45, 1.18, -0.15]} s={[1.5, 0.36, 0.95]} c="#2e93ad" />
    <Otter t={t} p={[1.02, 1.52, 0.12]} scale={0.4} inner={1} />
    <Otter t={t} p={[1.88, 1.57, 0.3]} scale={0.4} inner={-1} seed={1.7} />
    {[-0.45, 0, 0.45].map((x, i) => (
      <Sph key={i} p={[1.45 + x, 1.38, 0.42]} s={[0.42, 0.16, 0.18]} c="#e8f7fd" o={0.9} flat />))}
    {/* no1 golfinho sobre a piscininha do topo, olho aberto */}
    <Cyl p={[0, 1.48, -0.2]} s={[2.0, 0.36, 1.05]} c="#2e93ad" />
    <Dolphin t={t} p={[0, 1.92, 0.1]} scale={0.44} eyeOpen />
    {[-0.6, -0.2, 0.25, 0.65].map((x, i) => (
      <Sph key={i} p={[x, 1.68, 0.45]} s={[0.44, 0.17, 0.18]} c="#e8f7fd" o={0.9} flat />))}
    <Brain p={[0.5, 2.85, 0.5]} s={0.65} awakeLeft />
    {/* confete calmo */}
    <Particles t={t} n={18} area={[5.4, 3.4, 1.2]} base={[0, 0.7, 0.8]} fall={0.28} size={0.055} c="#ffd66e" seed={31} />
  </group>);

const SHOTS = [Shot0, Shot1, Shot2, Shot3, Shot4, Shot5, Shot6, Shot7];
const SKY = ["#1d3a4a", "#241c38", "#2c2440", "#f7b267", "#5d4a7a", "#0f5b73", "#a8dcf5", "#241c38"];

// camera perto e centrada: sujeito grande, base preenchida, glide em todo shot
type CamKey = { pos: [number, number, number]; look: [number, number, number]; fov: number };
const CAMS: [CamKey, CamKey][] = [
  [{ pos: [0.5, 2.5, 7.3], look: [0, 2.42, 0], fov: 47 }, { pos: [-0.4, 2.38, 6.9], look: [0, 2.42, 0], fov: 47 }],
  [{ pos: [-0.55, 2.35, 6.9], look: [0, 2.25, 0], fov: 47 }, { pos: [0.4, 2.2, 6.4], look: [0, 2.28, 0], fov: 47 }],
  [{ pos: [0.55, 2.45, 6.9], look: [0, 2.38, 0], fov: 47 }, { pos: [-0.4, 2.32, 6.45], look: [0, 2.4, 0], fov: 47 }],
  [{ pos: [-0.5, 2.3, 7.0], look: [0, 2.18, 0], fov: 47 }, { pos: [0.45, 2.18, 6.55], look: [0, 2.2, 0], fov: 47 }],
  [{ pos: [0.55, 2.3, 7.0], look: [0, 2.15, 0], fov: 47 }, { pos: [-0.45, 2.18, 6.55], look: [0, 2.18, 0], fov: 47 }],
  [{ pos: [-0.5, 2.4, 7.45], look: [0, 2.3, 0], fov: 47 }, { pos: [0.4, 2.28, 7.0], look: [0, 2.32, 0], fov: 47 }],
  [{ pos: [0.5, 2.45, 7.45], look: [0, 2.35, 0], fov: 47 }, { pos: [-0.4, 2.32, 7.0], look: [0, 2.38, 0], fov: 47 }],
  [{ pos: [-0.15, 2.2, 8.6], look: [0, 2.05, 0], fov: 50 }, { pos: [0.15, 2.14, 8.3], look: [0, 2.05, 0], fov: 50 }],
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
      <hemisphereLight args={["#fff4e0", "#4a5a7a", 1.0]} />
      <directionalLight position={[4, 6.5, 5]} intensity={2.1} color="#ffe3b3" castShadow
        shadow-mapSize={[512, 512]} shadow-camera-left={-7} shadow-camera-right={7}
        shadow-camera-top={7} shadow-camera-bottom={-4}
        shadow-camera-near={1} shadow-camera-far={24} shadow-bias={-0.0004} />
      <Shot t={t} />
    </>);
};

/** item do ranking por shot (progresso contavel, sem barra no topo) */
const RANK_OF_SHOT = [0, 3, 3, 2, 2, 1, 1, 0];

export const NzDormemImpossivel: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const shot = shotAt(t);
  const rank = RANK_OF_SHOT[shot];
  const showChoice = shot === 7 && t > LINES[7].t0 + 0.6;
  const pill: React.CSSProperties = {
    background: "rgba(16,32,42,0.78)", color: "#ffffff", borderRadius: 999,
    padding: "13px 26px", fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 800,
    fontSize: 43, letterSpacing: 1, whiteSpace: "nowrap",
  };
  // Zzz flutuando perto de quem dorme (posicao por shot, em px)
  const zzzPos: Record<number, [number, number]> = {
    1: [640, 880], 2: [650, 1010], 3: [600, 430], 4: [600, 470], 5: [300, 620], 6: [300, 560],
  };
  const zp = zzzPos[shot];
  return (
    <AbsoluteFill style={{ background: SKY[shot] }}>
      <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
        gl={{ antialias: true, stencil: false, powerPreference: "default" }}
        camera={{ fov: 47, near: 0.1, far: 60, position: [0, 2.3, 6.5] }}>
        <Inner t={t} shot={shot} />
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 62, left: 48, right: 48,
        display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={pill}>SONO <span style={{ color: "#ffd66e" }}>IMPOSSÍVEL</span></div>
        <div style={{ display: "flex", gap: 14 }}>
          {[3, 2, 1].map((n) => (
            <div key={n} style={{ ...pill, padding: "10px 22px",
              background: rank === n ? "#ffd66e" : "rgba(16,32,42,0.78)",
              color: rank === n ? "#14202a" : "#ffffff",
              opacity: shot === 7 || rank === 0 || n >= rank ? 1 : 0.45 }}>{n}</div>))}
        </div>
      </div>
      {shot === 0 && (
        <div style={{ position: "absolute", top: 168, left: 48, right: 48,
          display: "flex", justifyContent: "center" }}>
          <div style={{ ...pill, fontSize: 54, background: "#ffd66e", color: "#14202a" }}>
            3 SONOS IMPOSSÍVEIS</div>
        </div>)}
      {rank > 0 && (
        <div style={{ position: "absolute", top: 158, left: 48, width: 190, height: 190,
          borderRadius: 999, background: "#ffd66e", color: "#14202a",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 900, fontSize: 128,
          border: "10px solid rgba(16,32,42,0.85)" }}>{rank}</div>)}
      {zp && [0, 1, 2].map((i) => {
        const ph = (t * 0.45 + i / 3) % 1;
        return (
          <div key={i} style={{ position: "absolute", left: zp[0] + ph * 70, top: zp[1] - ph * 150,
            fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 900,
            fontSize: 44 + ph * 40, color: "#ffffff", opacity: 0.9 * (1 - ph),
            textShadow: "0 2px 0 rgba(16,32,42,0.8)" }}>Z</div>); })}
      {(shot === 5 || shot === 6) && (
        <div style={{ position: "absolute", top: 158, right: 48 }}>
          <div style={{ ...pill, fontSize: 40 }}>METADE <span style={{ color: "#ffd66e" }}>ACORDADA</span></div>
        </div>)}
      {showChoice && (
        <div style={{ position: "absolute", top: 1130, left: 72, right: 72,
          display: "flex", justifyContent: "center", gap: 14 }}>
          <div style={{ ...pill, fontSize: 40, padding: "12px 20px" }}>MORCEGO</div>
          <div style={{ ...pill, fontSize: 40, padding: "12px 20px" }}>LONTRA</div>
          <div style={{ ...pill, background: "#ffd66e", color: "#14202a", fontSize: 40, padding: "12px 20px" }}>GOLFINHO?</div>
        </div>)}
    </AbsoluteFill>);
};
