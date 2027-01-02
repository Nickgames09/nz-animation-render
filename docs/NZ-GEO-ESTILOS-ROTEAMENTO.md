# NZ — encaminhamento dos 83 estilos para autonomia da Geo

Atualização 01/01/2027 (22h40 BRT), revisão candidata. Este arquivo **não habilita motores**. É o inventário de trabalho do gateway: escolher um ID, encontrar a família e implementar contrato declarativo fechado, validação, adaptação para o motor original e recibo de QA. Não aceitar código, comando, URL ou caminho arbitrário de um pedido. Não publicar nem agendar. Somente custo zero, sem I2V, sem novas dependências sem aprovação.

Fonte dos 83 IDs: [manifesto pinado de templates](https://github.com/Nickgames09/nz-animation-render/blob/test/nz-83-estilos-qa-20261231/docs/NZ-STYLE-TEMPLATES.json) e [provas históricas](https://github.com/Nickgames09/nz-animation-render/blob/geo-dot-conversa/NZ-GEO-HANDOFF-20270101.md). Dos 83 IDs, seis têm correspondência exata com a oficina ativa; sete adicionais (Map Route, Logo Reveal, Stat Reveal, Kinetic Quote, ASCII Art, Math Manim, Shape Morph) têm prova técnica e integram a candidata cumulativa sucessora da PR42. Restam 70 IDs exatos para adaptação ou equivalência. São 12 motores/perfis ativos e 19 IDs na candidata, contando os seis perfis NZ de nomes distintos. Os outros seis IDs aceitos na oficina são motores/perfis NZ de nomes distintos: Toon-POV, Roundfolk, Corpo por Dentro, Papel, Roblox nativo e PS1. Não inferir equivalência entre nome semelhante e ID do catálogo. A contagem de motores e estilos não é intercambiável.

**Legenda**: operacional curto = contrato fechado com prova; candidato = comprovado em branch de testes, revisão/integração pendente; adaptar = a prova histórica existe, mas não há rota declarativa própria de produção comprovada. Nenhum estado significa revisão artística definitiva, nem episódio completo.

## Ordem de execução

1. Aprovar a integração isolada de recibos recuperáveis, Toon e Map. Geo faz o próprio envio da Lua para comprovar o ciclo de acesso e devolução real.
2. Próxima leva: pacote declarativo UI/abstrato (Logo Reveal candidato comprovado em teste e rota em revisão), restantes de dados, variantes papel/flat. Reutilizar o executor Reel pinado; um esquema específico por família de parâmetros, sem execução de código vindo do pedido.
3. Lotes de jogos/retro e cinema: preservar rig/contatos/câmera/tempos, apoiar primeiro os episódios que a Geo já dirige. A rota PS1/Roblox nome distinto ainda requer adaptação, mesmo com MP4 de piloto.
4. Templates Claude e Animated Shorts: preservar o código e o ambiente comprovados; Animated Shorts somente contexto único. Sem converter materiais privados em arquivos públicos. Cada estilo necessita validação, check visual e teste de exportação com recibo; não rerender provas antigas só para contar de novo.
5. Fluxo de duração completa e voz privada: Geo usa suas próprias peças e arquivos, montagem por quadro e QA ≥8/10 sem falhas físicas. Só a Geo e Nicolas podem concluir revisão artística e publicação.

## Catálogo, por família

### Templates Claude (HTML/SVG/3D) — 16

| ID | Acesso à oficina |
| --- | --- |
| `anthropic` | adaptar |
| `breakdown` | adaptar |
| `dan-koe` | adaptar |
| `graph` | adaptar |
| `kurzgesagt` | adaptar |
| `low-poly` | adaptar |
| `map-route` | adaptar |
| `minecraft` | adaptar |
| `minimalistic-graphics` | adaptar |
| `ps2` | adaptar |
| `roblox` | adaptar |
| `sims` | adaptar |
| `stick-figure` | adaptar |
| `vox` | adaptar |
| `zach-3d-films` | adaptar |
| `zach-d-films` | adaptar |

### Animated Shorts (3D sessão única) — 1

| ID | Acesso à oficina |
| --- | --- |
| `cartoon-3d-short` | adaptar |

### Reel — dados e gráficos — 10

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-bar-race` | operacional curto |
| `reel-skills-data-3d` | adaptar |
| `reel-skills-kinetic-black` | operacional curto |
| `reel-skills-line-graph` | operacional curto |
| `reel-skills-map-route` | candidato comprovado; sem integração |
| `reel-skills-math-manim` | candidato PR42 comprovado; sem ativação |
| `reel-skills-probability-physics` | adaptar |
| `reel-skills-stat-reveal` | candidato PR42 comprovado; sem ativação |
| `reel-skills-timeline-rail` | operacional curto |
| `reel-skills-versus` | operacional curto |

### Reel — papel e impressão — 10

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-collage-annotated` | adaptar |
| `reel-skills-blueprint` | adaptar |
| `reel-skills-boil-line` | adaptar |
| `reel-skills-chalkboard` | adaptar |
| `reel-skills-cut-paper` | adaptar |
| `reel-skills-ink-zine` | adaptar |
| `reel-skills-paper-relief-map` | adaptar |
| `reel-skills-retro-collage` | adaptar |
| `reel-skills-single-line-art` | adaptar |
| `reel-skills-vox-editorial` | adaptar |

### Reel — desenho e adesivos — 9

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-bauhaus-beat` | adaptar |
| `reel-skills-cartoon-explainer` | adaptar |
| `reel-skills-flat-vector` | adaptar |
| `reel-skills-isometric-2-5d` | adaptar |
| `reel-skills-shape-morph` | candidato comprovado 53231803470; sem ativação |
| `reel-skills-sticker-explainer` | adaptar |
| `reel-skills-stickman` | adaptar |
| `reel-skills-tool-reel-host` | adaptar |
| `reel-skills-variety-captions` | adaptar |

### Reel — jogos e retro — 11

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-pixel-16bit` | adaptar |
| `reel-skills-lego-brick` | adaptar |
| `reel-skills-claymation` | adaptar |
| `reel-skills-crt-matrix` | adaptar |
| `reel-skills-low-poly-city` | adaptar |
| `reel-skills-pixel-diorama` | adaptar |
| `reel-skills-ps1-lowpoly` | adaptar |
| `reel-skills-ps2-y2k` | adaptar |
| `reel-skills-roblox-blocky` | adaptar |
| `reel-skills-synthwave-vhs` | adaptar |
| `reel-skills-game-story-shorts` | adaptar |

### Reel — 3D e cinema — 13

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-billboard-2-5d` | adaptar |
| `reel-skills-city-night-glow` | adaptar |
| `reel-skills-cutaway-xray` | adaptar |
| `reel-skills-landing-replay` | adaptar |
| `reel-skills-glossy-space` | adaptar |
| `reel-skills-process-3d-host` | adaptar |
| `reel-skills-hero-object-doc` | adaptar |
| `reel-skills-liminal-horror` | adaptar |
| `reel-skills-miniature-room` | adaptar |
| `reel-skills-case-file-moody` | adaptar |
| `reel-skills-product-spin` | adaptar |
| `reel-skills-terrain-flyover` | adaptar |
| `reel-skills-cartoon-3d` | adaptar |

### Reel — interface e abstrato — 9

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-audio-viz` | adaptar |
| `reel-skills-aurora-glass` | adaptar |
| `reel-skills-cyber-hud` | adaptar |
| `reel-skills-glitch-cut` | adaptar |
| `reel-skills-glow-particles` | adaptar |
| `reel-skills-kinetic-quote` | candidato PR42 comprovado; sem ativação |
| `reel-skills-liquid-motion` | adaptar |
| `reel-skills-logo-reveal` | candidato comprovado; sem integração |
| `reel-skills-ui-launch` | adaptar |

### Reel — pixel, dot e ASCII — 4

| ID | Acesso à oficina |
| --- | --- |
| `reel-skills-ascii-art` | candidato PR42 comprovado; sem ativação |
| `reel-skills-code-live-split` | operacional curto |
| `reel-skills-dot-matrix-art` | adaptar |
| `reel-skills-pixel-science-3d` | adaptar |


**Candidata cumulativa PR42:** as seis rotas adicionais já têm provas técnicas nativas; Math Manim passou o render 53209939285 e a regressão cumulativa check-only 53211886235 (186 testes aprovados, 2 skips opcionais). A oficina ativa permanece inalterada. Shape Morph passou check nativo isolado 53230880286 e exportação pela oficina cumulativa 53231803470: 576 JPEG nativos e quadros decodificados distintos, 10 seeks exatos, movimento 575/575, sem freeze/black nos dois gates; 191 testes passaram e 2 skips opcionais. Candidata técnica, não rota ativa. Nenhuma ativação, publicação ou aprovação artística.
