# NZ_STATE — estado compacto (2026-12-31)

- Branch de trabalho: `fix/nz-qa-gate-toon-pov`; base main `bf756c9`. Revisão sem merge nem publicação.
- Estado: integração consolidada nos PRs #23/#24 ainda em revisão; 115 IDs (83 estilos, 32 apoios), 7 motores; episódio Nick visual de 79s sem voz oficial. Soluço e Lobo/Hiena finalizados em branch de trabalho; aprovação artística não inferida.
- Última alteração: gate técnico obrigatório em 12 workflows Toon-POV; saída do check não é mascarada pelo tee, export e commit-back bloqueados se reprovados; diagnóstico separado sem vídeo. Vagalume e Rã de Vidro têm QA de texto reprovado e MP4s históricos NÃO liberados.
- Arquivos: `scripts/nz-toon-pov-qa.sh`, `scripts/test_nz_toon_pov_qa.py`, `docs/NZ-QA-TOON-POV.md`, workflows Toon-POV. Motores, rigs, arte, áudio e renders existentes intactos.
- Testes desta revisão: 10 testes Python OK; 12 YAML/contratos/shell OK; 2 logs reais rejeitados mesmo com comando exit 0; falha original reproduzida. Sem novo render ou validação artística.
- Economia preservada: protocolo AGENTS.md, compactador; medição histórica 2.290 → 567 bytes (75,2%, não mede tokens); RTK/Distill não instalados.
- Pendências: aprovação/integração deste gate, correção visual das legendas reprovadas e nova revisão; gate de outros motores e autonomia/voz oficial da Geo, QA artístico e licenças. Não agendar/publicar sem aceite.

- fix/codex-video-qa-20270101 | Gate compartilhado de MP4 para três rotas da grade 01/01 (sprite-stacking, massinha e cut-paper). Verifica resolução, contagem declarada, PTS, codec, decodificação, pausas/escuro e duração de áudio quando presente. Sem render histórico ou publicação automática. 7 testes Python locais e quatro workflows YAML validados. Prova sintética isolada no runner público; revisão e integração pendentes.
