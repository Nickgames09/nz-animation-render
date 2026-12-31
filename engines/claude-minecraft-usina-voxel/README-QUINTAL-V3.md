# NZ · Quintal V3 (teste artístico, sem publicação)
Revisão da mesma maquete decorativa fictícia V2, sem alterar o motor Minecraft nativo e sem conteúdo funcional/técnico. 
- 405 blocos novos e casa preexistente; 6 fases de crescimento.
- Paisagismo original em `yard` (canteiros, cerca, caminho, pedras), enquadramentos declarativos em `SHOTS`, dois closes de encaixe do prédio/telhado, final dourado; barra discreta inferior, 100% apenas no último assentamento.
- Alterações futuras pela Geo em `build-plan.mjs` (dados de cena, jardim, fases, câmera). Rodar testes e então workflow isolado; jamais aprovar publicação apenas pelo QA automático.
- Commit da prova: 3c2008a302c539d57519dac4470d1c79124badda; V2 permanece intacta.
- Execução: https://github.com/Nickgames09/nz-animation-render/actions/runs/52985696100 (success).
- Artefato 18337409853: ZIP 40344914 bytes SHA256 87a88217a56e6e17e552afe7b552fcfff25f1149631f3df7f71e1fb7c81c1636, CRC OK.
- review.mp4 4176165 bytes, master.mp4 35956235 bytes; ambos 14s, 720x1280, 840 quadros nativos/decodificados únicos, 60 fps CFR, BT.709, mudos, PTS verificado, sem freeze/black. 15/15 seeks determinísticos, 6 testes de plano, margem de foco verificada; render 142.331s / 175.700s / 233.979s (3 runners públicos descartáveis, sem instalação na máquina do usuário).
- QA visual: caminho e vegetação ricos; câmera alterna visão ampla e baixa, contato de blocos legível, revelação final completa e quente. Terreno ainda predominantemente verde, estética simplificada; aprovação artística depende do Nicolas/Geo. Nenhuma autorização de merge, publicação ou agendamento.
