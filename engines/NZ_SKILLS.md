# Extensão de skills NZ — opt-in

Os motores, rigs, assets e catálogo do NZ continuam sendo a fonte principal. As skills externas são ferramentas de apoio, não um novo motor obrigatório. Não copiar histórias, personagens, arte, props, interfaces ou trilhas de terceiros; referências são para estudo técnico e QA. PT-BR, formato e narrativa definidos pelo NZ prevalecem sobre regras externas. Não ativar telemetria, serviços pagos, instalações automáticas ou publicação.

## Usar na Geo / Codex

```sh
python3 scripts/nz-skills.py doctor
python3 scripts/nz-skills.py route rpg
python3 scripts/nz-skills.py route character
python3 scripts/nz-skills.py route style --style cut-paper
python3 scripts/nz-skills.py route style --animation-skill low-poly
python3 scripts/nz-skills.py route render --renderer hyperframes
python3 scripts/nz-skills.py route qa
```

Selecione somente o resultado relevante e leia os `SKILL.md` indicados, mais as referências estritamente necessárias. O padrão `--renderer nz` preserva o motor atual. `NZ_SKILLS_DIR` ou `--skills-dir` ajusta a pasta; o padrão é `~/.agents/skills`. Se a skill estiver ausente, o comando retorna 1; não baixa nem executa nada, e a Geo pode continuar com o motor original. O `doctor` confere manifestos e presença de binários, não testa render, dependências, licença ou persistência entre sessões. As rotas RPG, personagem e cenário selecionam somente técnicas por código; `codeart2d` deve ser usado explicitamente no modo procedural, sem chamada a resolvedores de mídia/modelos ou I2V. A presença das outras skills no inventário não autoriza seu uso na produção. Não usar todos os packs ao mesmo tempo.

| Tarefa | Recurso complementar | Guardrail |
|---|---|---|
| RPG/atuação | Codeart2D, Animated Shorts, Reel game-story | Animação procedural por código; reutilizar rig NZ, sem I2V ou modelo gerador de imagem. |
| Cenários | Codeart2D, Reel 2.5D billboards | Reutilizar geometria, assets/licenças NZ, planos de fundo/meio/frente separados. |
| Estilo | Reel / Animation Skills | Escolher técnica no catálogo NZ; não substituir estilo nem reproduzir assets de referência. |
| Cinematografia 2.5D | Animated Shorts | Adaptar câmera, profundidade e luz, não copiar o filme de exemplo nem suas regras de idioma/legenda. Requer runtime Remotion/three se for renderizar; checar licença. |
| Legendas | Reel / pipeline NZ | pt-BR, palavra-chave amarela quando aplicável, sem cobrir ação. |
| Pós | Video Effects | Usar somente efeitos úteis; face tracking pode falhar em personagens desenhados; setup Python pendente. |
| Render | Motor atual / HyperFrames / Remotion | Versões pinadas nos workflows existentes; não substituir pela versão 0.8.34 do kit. Remotion runtime não confirmado. |
| QA | Reel QA + `engines/qa/checklist-qa.md` | Render técnico não é aprovação visual; sem agendar antes do QA e ok do Nicolas. |

## Primeiro teste recomendado

Duplicar uma cena existente do Nick RPG ou curiosidades em branch isolada (não alterar a origem). Manter roteiro/arte originais NZ e produzir A/B com o mesmo enquadramento, duração e resolução. Alterar uma dimensão de cada vez: poses/grip, parallax/câmera, ou legenda. Comparar movimento, contato, legibilidade e tempo com o QA existente. O render de 10 s vertical 1080×1920 é uma prova, não um episódio aprovado; imagem/arte deve ser aprovada antes de animar quando solicitado. Não postar sem aceite.

## Resultado inicial (2026-12-29)

Na prova de mel existente, o frame de 10,8 s foi comparado antes/depois em Chromium (CSS pausado no mesmo tempo, sem render MP4): dois placeholders `{BEE}` foram substituídos pelo SVG já presente no NZ (0 → 2 abelhas); a largura do personagem espelhado passou de 80 para 364 px; mesma legenda, 6 cenas e 1080×1920. A captura depois foi inspecionada visualmente. O teste não aprova o vídeo para publicar.
