# NZ Technical Base — branch nz-technical-base

Base técnica compartilhada Geo (Muse da Meta) + ChatGPT + Codex. Sem merge na main sem QA aprovado e ok do Nicolas. Nenhum vídeo publica sem QA + aprovação dele.

## Conteúdo
- `nick-ep1-v8/` — peça, vozes, roteiro Nick RPG Ep.1 v8 (original NZ)
- `nz-engine/` — NZ Engine completo: `nzengine/` (rigs/módulos), `styles-originais/` NZ-O01…O14, `styles/` catálogo paramétrico 648 + presets, `examples/` Lumi/Bia/zumbi (código, sem vídeos finais), `docs/` arquitetura/licenças, `tests/`
- `qa-agent/` — código, docs, testes e exemplos do QA (sem reports pesados)
- `pecas-nz/toon-pov/`, `pecas-nz/toonshorts/` — peças/cenas originais NZ dos testes aprovados 2026-12-23
- `.github/workflows/nz-nick-ep1-v8.yml` — render Nick v8 via Actions

## Excluído de propósito
Vídeos finais .mp4, reports pesados do QA, caches/__pycache__, dependências instaladas, credenciais/tokens.

## Motores externos (não vendorizados)
Ver `MOTORES-EXTERNOS.md` — clone pinado por commit nos workflows, licenças MIT.
