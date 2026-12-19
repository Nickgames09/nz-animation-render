# NZ — pacote de teste dos motores (2026-12-19)

Mesmo roteiro de curiosidade em 5 motores candidatos, para comparar qualidade
e tempo de render antes de qualquer um entrar no rodízio: **HyperFrames,
motlab, givemotion, shortcast, shotlist**. Vertical 1080x1920, 30 fps, 18 s,
6 cenas, tema mel/abelha ("Uma vida por uma gota"), arte 100% própria, sem
áudio nesta etapa, **nada postado, nada pago, nenhum terceiro executado
localmente** — render só via GitHub Actions na conta do Nicolas, clonando cada
repo pinado por commit.

Base: `~/workspace/goals/3-anima-es-por-dia-na-nz-anims/hidden_files/pesquisa-videos-ia-ferramentas-2026-12-19.md`
(P0 HyperFrames/motlab, P1 shortcast/givemotion; shotlist como biblioteca de planos).

## Estrutura
```
engines/
  README.md                  este arquivo
  AUDITORIA.md               licença/CLI/requisitos/riscos por repo (leitura 2026-12-19)
  shared/roteiro-e-storyboard.md, captions.json
  hyperframes/index.html     composição HTML (data-composition/clips, CSS seekável)
  motlab/project.json, scenes/lib.js + 01..06.html   (canvas renderAt)
  givemotion/index.html      (data-sequence, seções data-duration/data-camera)
  shortcast/shots.tsx, timeline.json, audio.json     (substituem os do template no clone)
  shotlist/NzMel.tsx, Root.tsx                       (composição própria no projeto deles)
  workflows/nz-engines-test.yml   matrix dos 5, disparo manual, artefatos
  qa/checklist-qa.md, qa/conferir.sh
```

## Como rodar (exato)
1. No repo `Nickgames09/nz-animation-render`: copiar esta pasta `engines/`
   para a raiz e `engines/workflows/nz-engines-test.yml` para
   `.github/workflows/nz-engines-test.yml`. Commit/push (pelo navegador ou
   git do Nicolas — o conector GitHub daqui não escreve nesse repo).
2. GitHub → Actions → **nz-engines-test** → Run workflow → `engine: all`
   (ou um motor só para iterar rápido).
3. Baixar os artefatos `nz-mel-hyperframes`, `nz-mel-motlab`,
   `nz-mel-givemotion`, `nz-mel-shortcast`, `nz-mel-shotlist` (MP4 +
   `contact-sheet.png`, `contact-sheet-denso.png`, `ffprobe.json`,
   `time.txt`, logs de check/doctor).
4. Conferir localmente só os MP4s baixados (isso é arquivo nosso):
   `bash engines/qa/conferir.sh <pasta-dos-mp4s>` e preencher
   `qa/checklist-qa.md` comparando com bug v2/planetas.

Comandos que o workflow executa por motor (para reproduzir/depurar no log):
- HyperFrames: clone pinado + `npx -y hyperframes@0.10.51 init /tmp/hf-nz-mel`,
  copia `engines/hyperframes/index.html`, `npx -y hyperframes@0.10.51 render`
- motlab: clone pinado, `npm ci`, `node bin/motlab.js doctor|check engines/motlab`,
  `node bin/motlab.js render engines/motlab out.mp4 --scale 1 --parallel 2`
- givemotion: clone pinado, `node src/cli.js doctor|check|snapshot engines/givemotion/index.html`,
  `node src/cli.js render engines/givemotion/index.html -o out.mp4`
- shortcast: clone pinado, copia `templates/remotion`, troca
  `src/shots.tsx|timeline.json|audio.json` pelos nossos, `npm install`,
  `CONC=2 NOFLASH=1 ID=Clean node render.mjs 1` (sem ElevenLabs, sem música)
- shotlist: clone pinado, copia `NzMel.tsx` p/ `src/shots/` e `Root.tsx`,
  `npm ci`, `npx remotion render src/index.ts NzMel out.mp4 --concurrency=2`

Pins: hyperframes `ac9c7398…`, motlab `947330e9…`, givemotion `d7847c8b…`,
shortcast `7e1f7ec7…`, shotlist `86fe963d…` (completos no workflow e em
`AUDITORIA.md`; o job confere o HEAD antes de renderizar).

## Critério de aprovação
Não é "renderizou": é passar no QA comparativo contra bug pixel v2 e planetas
flat-space-explainer (6 cenas, parallax 3 profundidades, câmera com easing,
personagem articulado vivo, contato físico, legenda limpa). Simples/chapado =
reprovado mesmo rápido. Tempo de render (`time.txt`) entra como desempate e
para caber na rotina 9h/12h30/17h. Só depois de aprovado no visual é que o
motor recebe narração pt-BR + áudio imersivo ~-14 LUFS do pipeline NZ.

## Limitações honestas deste pacote
- Nenhum render foi executado ainda (local proibido p/ terceiro; Actions
  depende do push no repo do Nicolas). Contratos de cena foram lidos dos
  READMEs/docs/templates públicos nos pins acima; o primeiro run é também o
  teste desses contratos — logs (`cli-help.txt`, `doctor.log`, `check.log`,
  `render.log`) vão no artefato mesmo se falhar (`if: always()`).
- shortcast/shotlist rodam sobre Remotion (source-available, grátis comercial
  só até equipe de 3) e o teste usa SVG 2D próprio dentro do sistema deles —
  não exercita o mundo 3D do shortcast nem os 34 shots do shotlist.
- HyperFrames roda a CLI npm pinada na versão do pin, com a fonte clonada
  para auditoria (build do monorepo não entra no caminho crítico).
- Fatos do roteiro são estimativas clássicas (1/12 colher de chá; 50–100
  flores/viagem) — revalidar com fonte registrada antes de qualquer postagem.
