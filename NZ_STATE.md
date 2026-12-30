# NZ_STATE — estado compacto (2026-12-30)

- Branch atual: fix/nz-finishing-validation, a partir de chore/nz-operational-upgrade. Main preservada; na consulta estava 4 commits à frente do ancestral comum.
- Referência operacional: brief Geo de 30/12. Motores originais, identidade NZ, todos os 115 itens a mapear, sem clone de estilos, sem gasto, QA bloqueante. Nick RPG em recorte 2D, >=60 s, não voxel. Geo produz; Codex infraestrutura.
- Economia: AGENTS.md e scripts/nz-compact.sh mantidos. Histórico: compacto 230015 -> 5077 bytes em teste sintético (não mede créditos/tokens); não repetir.
- Base operacional: nz-motion.mjs e testes, nz-skills.py e testes, nz_acabamento.py, loudness.py e docs/NZ-INTEGRACAO-GEO.md; ainda sem integração/QA de cada motor.
- Nesta branch: finalizador vertical com --destaques (JSON lista de palavras, uma por legenda na ordem do SRT), contorno fino, mínimo 56 px; saída High/TV/GOP <=2, CFR por PTS, SAR/rotação, AAC 48 kHz estéreo, origem.json e QA schema_version=2. Preserva stream copy quando o vídeo satisfaz gates; não certifica poses nativas nem cor artística. Sem mudança nos motores ou assets.
- Testes locais com arquivos da branch: movimento 540 amostras OK; skills 5/5; acabamento 7/7. FFmpeg 7.1.6, NumPy 2.3.5, Node 24.24.0. Provas sintéticas: 3 s/90 quadros a 30fps, 2 s/120 quadros a 60fps, ambos 1080x1920, High, TV, CFR, GOP 2s, LUFS -13,84/-13,85, técnica OK, arte PENDENTE. Reuso sem recodificar imagem OK. Inspecionado quadro sintético: TESTE amarelo, CURTO branco. Não são provas de estilos. Sem render externo ou publicação.
- Próximo: render A/B via Actions usando motor original toon-pov, tema novo e arte Geo, depois roundfolk, corpo-por-dentro e cartoon-3d; validar o acabamento com o proxy e Geo; registrar por estilo. Rig Nick/Mira, confiabilidade Actions, QA master/proxy e canal dark horizontal ainda pendentes.
- Sem instalação, sem merge, sem publicar ou agendar modelo novo até revisão Geo + ok Nicolas.
