# NZ — homologação individual de 83 estilos
Registro de trabalho, não lista de estilos liberados. Fonte dos IDs: scripts/nz-inventario.py, scripts/nz-skills.py e scripts/nz-reel.tsv na integração. 66 Reel + 16 Animation Skills + 1 Animated Shorts. Há aliases e técnicas que se sobrepõem; os 32 apoios não são estilos e não contam como aprovados. Reuso obrigatório dos motores existentes.

## Procedimento
1. Selecionar uma técnica e um brief original (sem copiar histórias, personagens, mapas, interfaces, assets ou trilhas de terceiros; sem I2V/Wan/serviço pago).
2. Confirmar licença de código e cada asset, dependências existentes e route code-only; usar branch de testes separada.
3. Render de prova 6–12s vertical 1080×1920 com proxy móvel, registro de fps/quadros/duração/tempo/hash/run. QA visual REAL: composição, movimento, anatomia/oclusão, contato, câmera, fundos, legibilidade. Reprovar se houver congelamento, corte indesejado, colisão, alvo invisível ou narrativa repetida. Render técnico nunca implica arte aprovada.
4. Só evoluir para vídeo completo após parecer artístico Geo e aceite do Nicolas para o modelo; áudio/dublagem privada, mix e QA final. Nenhum merge, publicação ou agendamento sem aprovação específica.
5. Reutilizar resultados, não reexecutar provas aprovadas tecnicamente sem uma hipótese de correção. Priorizar próximos packs do grupo game-and-retro e 3d-and-cinematic. Testar em lotes pequenos para não consumir runner ou recursos pagos. Atualizar TSV com somente evidências reais.

## Estado 31/12 11h BRT
- 83 IDs, nenhum homologado para grade automaticamente.
- low-poly PS1 run 52977174418: prova original 8s/240 quadros a 30fps BT.709, mudo, inspeção e feedback estético positivo; falta produção e aprovação formal.
- Cartoon 3D Short/Animated Shorts: técnica de paralaxe/luz/câmera adaptada ao Toon-POV run 52977203386 (12s, 360f BT.709 mudo); não equivale ao runtime 3D do pack.
- HyperFrames run 52977271151: prova procedural de duas abelhas em faixas distintas, 9s/270f, BT.709 mudo; render 47s, sem freeze/preto > gate; apoio de render validado. Isso não homologa 66 packs.
- Remotion run 52977437893: prova visual de objeto animado, 9s/270f, BT.709 mudo; render 34s, sem alerta de freeze/preto. Close inicial ainda deve ganhar margem. Remotion disponível sem custo para equipe elegível até três pessoas (https://www.remotion.dev/docs/license/pricing); verificar condições antes de expansão. Sprite Forge Codeart2D: somente técnicas procedurais. Video Effects bloqueado para uso comercial (PolyForm Noncommercial). Nenhum uso dos geradores de mídia.
- Roundfolk histórico v3 run 52976644144: 6s/180f, ainda sem tags BT.709, atores laterais parcialmente cortados; independente do catálogo de 83.
- Voxel v1 run 52977720228: 10s/300f BT709, mudo, render 22s. Nicolas reprovou caminhada rígida e direção do personagem, estética não suficientemente voxel; revisão em curso. Obby v2 run 52977972323: 300f/10s, BT709 mudo, oclusão do rosto corrigida; não é ainda o template Roblox Three.js. Reel cut-paper v2 run 52977108738: 270f/9s BT709 mudo, 376s; fundo repetitivo e legenda tangencia gota. Ambos entregues para revisão. Animated Shorts e Remotion também em refinamento por feedback do Nicolas. O vídeo de abelhas agradou, mas precisa percorrer cenário e variar perspectiva.

O TSV contém somente status de homologação dos estilos, não autorização de publicação.

## Preferência mais recente do Nicolas (11h05 BRT)
Já existem modelos prontos nos repositórios: priorizar templates e kits originais de cada skill, não reconstruir estética do zero a partir de outros motores. Skill minecraft e skill roblox do pin e225238a têm templates próprios Three.js, texturas voxel procedurais e rig/poses articuladas; usar suas rotinas prontas e criar história/cena original, nunca copiar assets do jogo/prova de terceiros. As provas C++ voxel/obby são independentes e não equivalem à validação das respectivas skills nativas. Nenhum setup.sh executado na máquina do usuário. Próximos modelos: outros templates existentes (Sims, PS2, voxel, low-poly, etc.), um por vez com prova.

Feedback 11h06 BRT: Reel v2 e Obby v2 agradaram, mas cortes secos/rápidos e movimento ainda precisam suavizar. Não aprovar modelo ou grade só pelo elogio. Reel v3 em revisão e native Roblox em preparação.

## Reuso de modelos prontos (roteador nativo)
`docs/NZ-STYLE-TEMPLATES.json` mapeia 83 IDs à origem pinada e hashes Git: 66 story.js originais Reel, 13 templates HTML + build.py do Claude Animation Skills, 1 kit Animated Shorts atual de mromidev (somente código de bridge). Três IDs têm apenas guia, sem modelo executável independente: stick-figure, zach-3d-films, zach-d-films. 80 entradas com código NÃO equivalem a 80 vídeos funcionais/homologados. O roteador apenas consulta, ou baixa explicitamente arquivos de código permitidos com verificação de hash e licença; não executa script, não instala nada, não busca mídia, nem renderiza sozinho. Use o runtime existente em runner descartável.

```
python3 scripts/nz-template.py --id minecraft
python3 scripts/nz-template.py --id minecraft --stage /tmp/nz-minecraft
python3 scripts/nz-template.py --id reel-skills-cut-paper --stage /tmp/nz-paper
```
Testes reais de staging: Minecraft, quatro arquivos (37.294 bytes); Reel cut-paper, três arquivos (15.698 bytes), todos hashes confirmados; 83 IDs e 80 templates, 3 guias. Nenhum script executado. O caminho `--runtime` só baixa código de referência listado e não comprova dependências; revisar antes de usar. Inclua apenas código autorizado e mantenha licenças na adaptação. Não copiar exemplos como história inédita.

Atualização 11h12: HF abelhas V4 run 52978509010 melhorou deslocamento; Nicolas pediu caule com raiz fixa, V5 em 52979420731. Remotion v3 52978723194 causa/impacto aprovado tecnicamente; Nicolas pediu maior suavidade e realismo, revisão V4 em preparo. Nick 2.5D V3 run 52978642001 entregue, 360f/12s BT709, gesto e luz ainda em revisão. Minecraft run 52978848715 e Roblox 52978907560 do template nativo em render. Reel V3 52979123244 em render, 399f. Sims template nativo em preparação. Zero homologações.

Atualização 11h16: Reel V3 52979123244 SUCCESS e entregue, 399f/13,3s, BT709, mudo, render 160s, transições e ritmo, detector baixa atividade 0,733s sem quadros idênticos; revisão artística. Abelhas V5 52979420731 entregue, todas 40 flores deformam com raiz fixa, 270f BT709, mudo. Roblox NATIVO [52978907560](https://github.com/Nickgames09/nz-animation-render/actions/runs/52978907560) SUCCESS e entregue, STYLE KIT Three.js original, prova 720×1280/270f/9s/BT709 mudo, 3 saltos, sola verificada, câmera contínua, legenda e lâmpada de checkpoint parcialmente em frente à perna; 1080p/arte/áudio pendentes. Minecraft nativo 52978848715 ainda render, Sims em preparação; Remotion V4 52980008769 em execução.

Sims nativo: [52980040411](https://github.com/Nickgames09/nz-animation-render/actions/runs/52980040411), template pinado, scene NZ de regar muda e XP, 3×90 quadros, em render sem áudio. Não homologado.

Feedback 11h17 BRT: Nicolas viu Nick V3 e disse 'até que gostei'; viu abelhas V5/Papel V3 e disse 'Agora sim!!!'. Referência visual positiva (não é aceite de publicação/QA final). Sims native 52980040411 reprovado no gate determinismo frame 180, causa sendo investigada; nenhuma aprovação ou repetição cega.

11h18–19 BRT: Nicolas gostou do visual Roblox native, mas pediu histórias cotidianas (não sempre dentro de jogos) e ritmo mais confortável. Nova prova Roblox nativa de história original sem HUD em preparação, preservar rig/estética. Remotion V4 52980008769 entregue: 9s/270f, BT709 proxy, mudo, nove testes PASS, arco da tampa sem cruzar vidro, impacto e bounce suaves, QA artístico pendente. Master original BT470BG, proxy convertido pelo fluxo. 

11h19 BRT: Minecraft V2 adaptado do template run 52978848715 SUCCESS, 300f/10s, FullHD/BT709 mudo, render 555s. Nicolas reprovou aparência e pediu render **puro do exemplo original** (cottage bloco a bloco; referência técnica privada, não história inédita/publicação). Preservar V2; prova pura em preparação. Usuário observou FPS aparentemente caindo em todos os vídeos. Auditoria de 11 proxies / 3189 quadros: 30 FPS/PTS 33,333–33,334ms sem gaps, encodes regulares; movimento efetivo com pares de baixa atividade 44,0% Reel V3 (cadência intencional de 15 poses/s) e 34,2% Remotion V4 (holds), demais 0–4%. Não confundir baixa atividade com perda real de FPS. `pipeline/scripts/nz_cadencia_visual.py VIDEO --fps 30 --quadros N` mede timestamps/frames decodificados/pares perceptuais/alternância, QA artístico distinto, 5 testes PASS. `docs/NZ-CADENCIA-VISUAL.md` registra resultados. Prova A/B abelhas native 60 FPS em preparação (9s, 540 quadros, não duplicar quadros de 30). Testar custo e playback antes de aplicar em todo catálogo.

11h30 BRT: A/B abelhas V5 52980942069 540f/9s native 60 FPS BT709, zero repetição adjacente/intermediários, salto visual mediano −47%, custo 62→94s e 766,8→816,8 KB; Nicolas gostou. Papel 30 poses/s 52981264377 399f/13,3s BT709, near-still 43,97%→9,30%, 156→2 isolados, render 157s vs 160s, mesmo arte/JSON/timing; entregue. Sims native V3 52980969753 e Minecraft demo puro 52980872898 entregues. Usuário aprovou referência de construção bloco por bloco e pediu usina fictícia decorativa, em preparo (não planta técnica). Roblox Café V2 52981455082 em render. PS2 native 52982033862, Graph+Minimalistic SVG nativos 52982000819 em render com GSAP 3.12.5 pin SHA, fontes OFL pinadas, spec original e 60fps; sem setup. Geo resposta direta b473263b479079474c96cf299d98d8208d63deec. Nenhum modelo de produção homologado.
