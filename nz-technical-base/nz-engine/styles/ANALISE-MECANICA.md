# Análise da mecânica de referência (abstrata)

Referência descrita ao agente: três "skills" gratuitas de animação por IA
em estilos de jogos conhecidos (mundo de blocos, avatar blocado, simulador
de vida, console retrô) e uma quarta com um catálogo de centenas de
estilos 3D. **Nada foi acessado, baixado ou copiado** — nem código, nem
personagens, nem marcas, nem a lista de estilos. O que se incorporou foi
só a *mecânica*, reimplementada do zero com geometria/paletas originais:

## A mecânica, destilada

1. **Skill = pack de estilo declarativo.** Em vez de "desenhe bonito", um
   pack fixa a linguagem visual inteira: geometria (cubos em grade /
   primitivas articuladas / caixa-cenário / malha facetada), paleta,
   material, luz, câmera e acabamento de render. Quem produz só troca o
   conteúdo; o visual sai consistente e reconhecível em 2 segundos
   (gancho visual forte para feed).
2. **Estilos-âncora com apelo nostálgico/genérico.** Linguagens visuais
   amplamente conhecidas (blocos, diorama, low-poly retrô) comunicam o
   gênero antes de qualquer legenda — sem precisar de marca/personagem.
3. **Catálogo combinatório.** A "centenas de estilos" não é uma lista
   desenhada à mão: é o produto cartesiano de eixos (família × material ×
   luz × câmera × paleta × acabamento). Cada ponto do espaço vira um
   preset nomeável e reproduzível — variedade infinita para rotação
   diária sem repetir visual em dias seguidos.
4. **Parâmetros, não pixels.** Material (rugosidade, flat shading,
   contorno, escala de textura), luz (tipo, direção, sombra), câmera
   (projeção, elevação, FOV) e render (escala de resolução, pixelação,
   dither, antialias) são números — dá para interpolar, sortear com seed
   e testar A/B por desempenho.
5. **QA embutido no pack.** Cada preset carrega suas regras (contato
   físico, câmera em movimento, parallax, sem texto no cenário), no mesmo
   espírito das regras NZ já existentes.

## Como entrou na NZ Engine

| Mecânica | Implementação original em `styles/` |
|---|---|
| Pack voxel blocado | `presets/voxel-blocado.json` + `frame_voxel` |
| Pack avatar blocado | `presets/avatar-blocado.json` + `frame_avatar` (articulado) |
| Pack diorama life-sim isométrico | `presets/diorama-isometrico.json` + `frame_diorama` |
| Pack low-poly retrô (sem nome/marca) | `presets/lowpoly-retro.json` + `frame_retro` (baixa resolução + upscale nearest, névoa, dither, jitter quantizado) |
| Catálogo amplo de estilos 3D | `nzstyles/catalog.py`: 12 famílias × 9 materiais × 6 luzes = **648 estilos** em `catalog.json`; com câmera/paleta/acabamento o espaço passa de 139 mil pontos |
| Reproduzibilidade | demos são função pura `frame(t)`; mesmo `t`, mesmo frame (QA confere hash) |

Os packs vivem isolados em `styles/` (sem tocar `nzengine/`, que estava em
construção paralela). A ponte futura está em
`nzstyles.presets.to_scene_hint()`: registrar um painter `style:<id>` em
`elements.PAINTERS` chamando a função do pack, para o estilo entrar numa
spec normal da engine (câmera/legenda/áudio/QA reaproveitados).
