# NZ_STATE — estado compacto (2026-12-29)

- Branch `feat/nz-obby-geo`, base `cf6855d`. Guia em `GEO.md`. A referência Nick e a porta fujona foi aprovada como exemplo visual pelo Nicolas. A distribuição não agenda conteúdo nem altera os motores existentes.
- `engines/nz-obby/` contém a cena 3D articulada, mapa, sons originais, SRT, JSON, referência web de 17 s e render local. Sem narração na referência. Uso de voz externa opcional.
- Etapa comum em `pipeline/scripts/nz_acabamento.py`, nove perfis para os estilos do catálogo. Auxiliares de movimento em `engines/shared/nz-motion.mjs`. Integração por cena no motor de origem. Sem dependência das 115 skills externas do PR 4, ausentes nesta sessão.
- Reprodução em cópia isolada concluída em 1080 × 1920 a 30 fps. 510 quadros, SRT idêntico, SSIM 0,995747 contra o aprovado, −14,24 LUFS, pico −2,40 dBTP. Variação de paleta, texto e escolhas conferida. Testes de movimento, SRT e bloqueio de vídeo sem áudio realizados. Ensaio de 12 poses/s com voz e legenda externa conforme em 90 quadros, −14,00 LUFS.
- Rã de vidro em toon-pov, 898 quadros. Teste de acabamento em cópia local com ajustes técnicos de áudio e cor. Pendente melhorar alternância de planos e leitura da legenda na fonte. Demais estilos aguardam validação individual. Nenhuma aprovação artística automática.
- Próximo passo da Geo é verificar o ambiente com o modo check e revisar cada nova produção no celular antes do aceite do Nicolas. Sem merge ou publicação. Protocolo de economia preservado, sem RTK/Distill. Medição histórica do compactador 2.290→567 bytes, 75,2%, sem medição de tokens.

## Prova isolada — 2026-12-31

- `test/dot-obby-cristais-20261231`: nova Rota dos Cristais (10 s, 300 quadros, três saltos e checkpoint). Mesmo motor C++ original e rig; perfil `OBBY_PROOF` separado preserva o modo legado. `proof_render.py` sem mix/voz; UI conta aterrissagens e +30 XP. Código testado em `8674527`, Actions 52977972323; artefato `nz-obby-cristais-review` (18334418238). Master 1080×1920 e proxy 720×1280, 30fps/BT.709, mudo. Verificados apoio, três saltos, checkpoint, smoke legado, determinismo, CRC/hash, decodificação e ausência de congelamento/preto. Revisão visual das aterrissagens e final: arco deslocado para trás, rosto livre no desfecho. Arte e uso em produção aguardam Nicolas/Geo. Sem merge, envio externo ou publicação.
