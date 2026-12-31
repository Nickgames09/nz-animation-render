# NZ — QA obrigatório Toon-POV
Data: 2026-12-31. Revisão técnica; sem autorização de publicação.

## Falha confirmada
O Toon-POV fixado em `2cd881e91c67aa8e9ecacf529e33a2cb36778ba9` retorna erro quando texto, layout ou determinismo falham. O workflow anterior executava a CLI em pipe com `tee` sem pipefail, aceitava falha e exportava/entregava mesmo assim. Dois relatórios reais na main têm `text: FAIL`:
- [Vagalume, run 52882623816](https://github.com/Nickgames09/nz-animation-render/actions/runs/52882623816).
- [Rã de Vidro, relatório](../nz-engine/build/2026-12-29/17h-ra-de-vidro/out/check.log).

**Não usar esses MP4 históricos para agendamento ou publicação.** Os arquivos/histórico não foram apagados nem re-renderizados. Exigem corrigir a área segura e passar um novo QA, além de revisão artística.

## Contrato do gate
- `bash scripts/nz-toon-pov-qa.sh out/check.log node toon-pov/bin/toon-pov.mjs check "$PIECE_DIR" --format 9:16` preserva falha do comando/tee e exige uma confirmação inequívoca de cada check: texto PASS, layout PASS e deterministic true.
- Relatório ausente, incompleto, incompatível, duplicado ou reprovado bloqueia o export.
- A folha diagnóstica pode ser gerada após falha do check. O artefato `-qa-diagnostico` contém só logs e folha, nunca MP4. O nome do artefato de sucesso foi preservado; só é enviado depois do check e export com MP4 não vazio.
- Os dois workflows com commit-back só escrevem na main quando executados na própria main após todas as verificações. Push concorrente falha, não rebasa saída antiga.
- Retirados apenas os gatilhos de push pelo próprio YAML nos workflows corrigidos, para que a manutenção do gate não dispare renders históricos. Gatilhos de conteúdo e despacho manual continuam.
- Aplicado aos 12 workflows Toon-POV com este padrão na main. Não é homologação de outros motores nem QA artístico.

## Verificação
`python3 scripts/test_nz_toon_pov_qa.py`: 10 testes, sem dependências do motor. A validação desta alteração também analisou YAML, condições e sintaxe shell dos 12 workflows; reproduziu o exit mascarado e rejeitou os logs reais acima. Ainda falta verificação de um novo render autorizado em Actions após integrar a correção. Não disparar nem agendar automaticamente.
