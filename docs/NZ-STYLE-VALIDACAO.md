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
