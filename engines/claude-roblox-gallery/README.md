# NZ • Roblox nativo, candidato Galeria 60fps (privado)
**Código e preflight apenas. Sem MP4 novo, sem aprovação artística, sem publicação, sem Git/Actions.**
## Auditoria read-only
- Catálogo: Animation Skills `roblox`, diferente de Reel `reel-skills-roblox-blocky`.
- Upstream pin `artemnovitckii/claude-animation-skills@e225238a715e5533c0c8f1579eb159a2b849760a`, `skills/roblox/template.html` Git blob `b2cc58b0ddff32bf39087e473e6dd9e41be960e4` (MIT). Mantém STYLE KIT / makeKid / pose / shapes / face / stage. Nenhum asset do jogo.
- Base técnica: `test/dot-native-roblox-cafe-20261231` head a6fc18d0f2062c348a81902e8578fbea2b573735, run 52981455082 Success, artifact 18336472629, MP4 SHA 0d7359f94c271c7448bb82e0fd03516ce895bcfcf34368aecfae1019fb410943. Recebi ZIP/CRC e analisei oito quadros reais: mesa e pernas fixas, ombros exteriores/corpos cortados em várias fases, composição frontal quase invariável, copos se apinham visualmente e marcas pequenas. QA existente só verificava cabeça projetada e solo vertical (não ancoragem horizontal), portanto sucesso técnico não resolvia o comentário do Nicolas. Feedback anterior: “Pq sempre num jogo?! Tem várias histórias de Roblox aí na Net! Mas tirando isso tá legal! Mas ele tá tá muito rápido kkk”. Não confundir com homologação.
- Branch nativa obby testa jogo/plataforma e não satisfaz narrativa cotidiana: `test/dot-native-roblox-20261231` HEAD 34025444f9f58d4d21064dab2ba280cd1dce7802.
- Branches `test/dot-native-roblox-encomenda*` apesar do nome são Reel (`engines/reel-roblox-encomenda-v3`), V3 51cbadb0c1be306db459789cc2f4c2853910c4e7/run 53048880846. Não refiz essa prova nem usei roteiro privado do elevador Geo.
## Candidato genérico original
15s por código, galeria de bairro. A pintura (sol, flor e gramado) está invertida, dois amigos percebem, um chega andando e a corrige no pivô; final de alívio. Sem HUD/gameplay, sem logos, sem áudio. 900 estados a 60 poses/s de origem; clock `f/60` puro, **não interpolação** nem duplicação intencional. Nenhum corte brusco. Seis passos em 4,56s e final de ~3s. Pé apoiado tem coordenada mundial constante; swing tem clearance. Comprimentos nativos da perna 1 + sqrt(.95² + .05²) e apoio estimado pela sola inclinada; braço mantém .68/.38 da rig. Pose native still/mix, custom walking solve. Pega real do pivô projetada, rotação só depois de alcançar contato. Câmera deixa corpos completos no quadro com teste conservador de AABB; atual QA de WebGL testa Box3 inteira e não só cabeça.
## Preflight que foi realmente executado (sem instalação)
- 900 poses analíticas, seis intervalos de apoio fixo, lift dos dois pés, inversão FK/IK, busca determinística, grip antes de giro e payoff; câmera conservadora AABB max NDC x 0.879574 / y 0.372774. 
- JS combinado com os helpers/STYLE KIT reais do template pinado passou syntax; scene/render syntax e QA Python passaram.
- Chromium local é wrapper sem binário de navegador real, Three não está disponível; **não** fiz WebGL neste ambiente e não instalei dependências. Não alegar contatos, pixels, colisões, PTS reais, freeze real, nem aprovação visual. Se QA real falhar, corrigir causa, não relaxar gate artificialmente.
## Como usar após autorização separada
Este ZIP é apenas patch. Em pasta nova isolada, reusar `package.json`, `package-lock.json` e LICENSE de `engines/claude-roblox-cafe` no commit base exato, template upstream pinado verificado por `prepare.mjs`. O script prepare é o mesmo auditado do café, só cena original + novo timeline entram. NÃO rodar setup.sh, instalar Chrome ou acionar Actions sem aprovação coordenada. Use apenas runtime já disponível e bootstrap FFmpeg gratuito do runner se autorizado. Nenhuma busca de assets.
```
node timeline.test.mjs
node --check scene.mjs
node --check render.mjs
node prepare.mjs # upstream-template.html pinado já presente
CHROME=/path/to/existing/chrome node render.mjs out
ffmpeg -framerate 60 -i out/frames/f%04d.jpg -vf 'scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p' -an -c:v libx264 -crf 22 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart out/galeria.mp4
python3 qa.py out/galeria.mp4
```
Render deve produzir 900 imagens diferentes em 60fps, 15s, BT.709, mudo, PTS e decode íntegros; todas as solas e âncoras, pega e caixas reais verificadas. Só depois revisão visual em celular pela Geo/Nicolas antes de qualquer ledger aprovado. Não é vídeo para grade.

## Execução isolada autorizada
Solicitada uma única prova 60fps. Gate final confirmado: froze -50dB por 0,5s, preto 0,15s; PTS/CFR e imagens únicas de origem e decodificadas. A validação técnica não homologa a arte. Restauração exclusiva do package-lock nativo já auditado e FFmpeg condicional apenas no runner gratuito; sem setup de navegador/programa adicional.
