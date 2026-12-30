# Integração NZ / Geo — 2026-12-30

Não substituir motores nem copiar histórias. Este mapa é operacional, não aprovação de render.

| Recurso | Origem | Próximo gate |
|---|---|---|
| Movimento e acabamento | feat/nz-obby-geo: engines/shared/nz-motion.mjs, pipeline/scripts/nz_acabamento.py | testar módulo Node e dependência loudness.py; validar render A/B |
| Obby | feat/nz-obby-geo: GEO.md, engines/nz-obby | separar eventos e duração da coreografia fixa de 17 s; manter referência |
| Skills | feat/nz-animation-skills: engines/NZ_SKILLS.md, scripts/nz-skills.py | doctor e testes; nenhuma instalação automática |
| Catálogo | nz-catalogo-documentacao: nz-catalogo-estilos.md | verificar licença e nome exato por estilo; não somar coleções como estilos únicos |
| Reuso | nz-paralelo-geo: paralelo-geo/reuso/reuso-100-estilos.md | preservar identidade e rigs; adaptar por técnica |

Prioridades do catálogo histórico: toon-pov, roundfolk, corpo-por-dentro, cartoon-3d; animate cut-paper e sprite-stacking ocasionais. Coleções 39, 99, 16 e 132 entram em rodízio, sem presumir aprovação individual. Catálogo relata 15 estilos da coleção de 16 sem vídeo no lote, e protótipo mel simples reprovado como referência de qualidade.

## Contrato de cena proposto (ainda não implementado no motor)
- Identificador, estilo exato, motor e revisão, duração em segundos, resolução, fps.
- Eventos com início/fim dentro da duração; ação, personagem, objeto, câmera e som sincronizados.
- Separar roteiro, assets, atuação, câmera e HUD; manter o motor original.
- Nick RPG: episódio >=60 s, escolhas USAR/GUARDAR quando aplicável. Prova Obby de 17 s não é episódio.
- Novo tema e história; nenhuma repetição obrigatória da porta ou da coreografia.

## Entrega
Usar links GitHub para código e documentação em vez de ZIP único; validar acesso da Geo e licenças antes de distribuir assets. Não iniciar workflows pagos ou publicar. QA técnico não substitui revisão artística: anatomia, contato, câmera, textura, áudio, legenda, originalidade e aprovação Nicolas. Registrar resultado por estilo, revisão e vídeo. Sem merge sem autorização.
