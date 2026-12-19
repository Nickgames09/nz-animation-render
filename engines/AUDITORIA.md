# Auditoria dos 5 repos (leitura pública via GitHub, 2026-12-19)

Método: leitura de README/LICENSE/package.json/docs/árvore e último commit de
cada repo público (GitHub read). **Nada de terceiro foi executado, instalado ou
clonado localmente.** Pins = HEAD lido nesta data; o workflow clona e confere
`rev-parse HEAD == pin` antes de renderizar.

| Motor | Repo | Pin (commit, data) | Licença (arquivo lido) | CLI / formato de cena | Requisitos |
|---|---|---|---|---|---|
| HyperFrames | heygen-com/hyperframes | `ac9c73981209c5bb683ce13ebe97b4dc8f48b6c5` (2026-12-19) | Apache-2.0 (`LICENSE`); CLI `packages/cli` v0.10.51 | `npx hyperframes init/preview/render`; composição HTML com `data-composition-id`, clips `data-start/data-duration/data-track-index`, animação seekável (GSAP/CSS/WAAPI) | Node ≥22.19, FFmpeg, Chrome headless (Puppeteer) |
| motlab | staryone/motlab | `947330e9630d8638347d7e72af10e18586cc1fef` (2026-12-13, Release 1.1.0) | MIT **ou** Apache-2.0 (`LICENSE-MIT`/`LICENSE-APACHE`, package `MIT OR Apache-2.0`) | `motlab render <projeto> [out.mp4] [--scale] [--parallel]`, `motlab check`, `motlab doctor`; projeto = `project.json` + cenas canvas `window.renderAt(t)`/`TOTAL`/`ready` | Node ≥24, Chromium, ffmpeg/ffprobe; dep única `mediabunny@1.66.5` (MPL-2.0) |
| givemotion | givemotion/givemotion | `d7847c8b1e27486c06dbb05d97bb3646f4c12eb9` (2026-12-17), v0.1.9 | MIT (`LICENSE`, Leonardo Grigorio e contribuidores) | `givemotion init/check/snapshot/render <index.html> -o out.mp4`, `doctor/install`; HTML `data-width/height/fps`, `main[data-sequence]`, `section[data-duration][data-camera]` | Node ≥20, ffmpeg; Chrome achado ou baixado por `givemotion install`; zero deps npm |
| shortcast | rkstory1/shortcast | `7e1f7ec7e022dcbe0530d21133204502e5ff9bc8` (2026-11-29) | MIT (`LICENSE`, "tooncast contributors") sobre **Remotion** (licença própria, ver riscos) | Skill + template Remotion: `templates/remotion/render.mjs [scale]`, shots em `src/shots.tsx` (`SHOTS=[[Shot,start]]`, Shot recebe `t`), `timeline.json` palavras, `audio.json` | Node 20+, ffmpeg, Python 3.9–3.13 (scripts), three.js/WebGL; voz do fluxo original = ElevenLabs (**não usado**) |
| shotlist | Liamrjohnston/shotlist | `86fe963da5f0552f087996329f5ad10cc7033d25` (2026-12-15) | MIT (`LICENSE`, Liam Johnston AI) sobre **Remotion** | 34 shots Remotion 1080x1920/30fps registrados em `src/Root.tsx`; `npx remotion render src/index.ts <Id> out.mp4`; `node scripts/check-shots.mjs` | Node ≥20; deps pinadas no lockfile (remotion 4.0.534, react 19.3.0) |

## Riscos e exclusões (por motor)
- **HyperFrames**: monorepo grande e muito ativo (HEAD do mesmo dia) — pin
  obrigatório. Studio/cloud/share/auth e catálogo de blocos **fora** (pagos ou
  licença própria por asset; `CREDITS.md` lista GSAP sob licença própria,
  mediabunny MPL-2.0, modelo Parakeet CC-BY). Nossa cena não usa catálogo,
  GSAP, CDN nem fonte externa. Build do monorepo (bun) é pesado; o workflow
  clona/pina a fonte para auditoria e roda a CLI npm pinada `hyperframes@0.10.51`
  (versão do `packages/cli` no pin) — se essa versão não existir no npm, o job
  falha alto em vez de pegar outra. Clone com `GIT_LFS_SKIP_SMUDGE=1`.
- **motlab**: projeto jovem (~1 mês, v1.1.0); `check` é experimental (docs).
  Sons do exemplo são do mantenedor sob MIT/Apache, mas **não usamos** nenhum;
  pesquisa anterior apontava sons CC BY em material do projeto — só CC0/próprio.
  Cenas podem carregar libs de CDN (three/p5/GSAP…) — a nossa é canvas puro,
  sem rede. Resolução vem do canvas da cena (1080x1920); confirmar no ffprobe.
  WebCodecs em Chrome headless sem GPU pode cair para encoder software (lento).
- **givemotion**: v0.1.9, API ainda mexendo; Chrome baixado por `install` se
  não achar o do runner. Fontes embutidas OFL (ok comercial, sem vender a
  fonte) — não dependemos delas (fonte do sistema). Evitar 3D pesado/blur em
  Actions sem GPU (o próprio README mostra render lento nesse caso).
- **shortcast**: **Remotion é source-available** — grátis comercial só para
  indivíduo/equipe ≤3 (pesquisa 2026-12-19); teto futuro se a NZ crescer.
  Fluxo original pede ElevenLabs (pago) e música do usuário: excluídos —
  teste sem voz/música (`audio.json` desligado, composição `Clean` sem a
  legenda palavra-a-palavra deles, pois a nossa legenda limpa já vai na cena).
  `Video.tsx` carrega fonte via `@remotion/google-fonts` (rede no render).
  WebGL (three.js) em runner sem GPU = gargalo/flash; nosso `shots.tsx` de
  teste é SVG 2D dentro do sistema de shots/timeline deles, **não** exercita
  o `World/Person` 3D — fase 2 só se o pipeline aprovar. `render.mjs` sem
  lockfile no template (`npm install` resolve na hora; versões do
  `package.json` são exatas para remotion/three, `^` em types).
- **shotlist**: mesmo teto Remotion. É biblioteca de planos (tecnologia/logos),
  não motor de história: nosso teste registra uma composição própria
  (`NzMel`) usando o projeto/config deles, sem usar os 34 shots nem os assets
  demo de `public/`. Valor real = roubar mecânica de câmera/plano, não o tema.
- **Gerais**: Actions público sem GPU (4 vCPU/16 GB); concorrência limitada a
  2 renders/Chrome; artefato ≠ aprovação — QA visual comparativo decide.
  Manter avisos MIT/Apache ao redistribuir código deles; nossas cenas são
  originais e não copiam personagens/arte/texto de nenhum repo.
