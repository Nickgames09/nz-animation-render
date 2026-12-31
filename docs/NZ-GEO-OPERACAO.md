# NZ — ponto único de entrada para a Geo
Data: 2026-12-30. Branch candidata `integration/nz-studio-consolidado`. **Não é uma liberação de produção.** Os motores originais permanecem em uso; as provas existentes não precisam ser refeitas para a integração.


**Rota de pedidos sem merge na main:** consultar [Ponte Geo → motor original](NZ-GEO-PONTE.md). A branch isolada de ponte aceita apenas um pedido de prova Toon-POV por commit autorizado.

**Atualização da rota:** este consolidado é histórico. Para o fluxo vigente na branch de testes (episódios de 60–120s, UI RPG nativa e finalização privada), use [NZ-GEO-AUTONOMIA.md](NZ-GEO-AUTONOMIA.md).

## Começar pela fonte, não pelo MP4
- **Nick em recorte 2D:** [guia de direção](NZ-DIRECAO-2D.md), arquivos `engines/toon-pov/nz/` (elenco, planos JSON, preparação, arte e história). `torre.json` + `escolha.json`: modelo de 20 s / 600 frames / 13 planos; `mare.json` é uma história independente. A voz, o histórico de roteiros e os efeitos privados ficam fora do Git público. O adaptador atual aceita `tipo: prova`; não é ainda uma fábrica de episódios de 60 s com dublagem.
- **Roundfolk original:** [prova Nick/Mira](../nz-teste-skills/toonshorts/NZ-DUPLA.md), [palco Lia/Beto](NZ-PALCO.md), `engines/roundfolk/`, workflow manual de direção. O PR #20 melhora o patch sem substituir o rig; render real de contato e medição 1/3 runners faltam.
- **Reel / papel:** [Correio da Lua](NZ-REEL-PAPEL.md), `engines/reel/`, kit original fixado. Prova de 8,4 s, não homologação de toda a família.
- **Obby 3D histórico:** [guia e fonte próprios](../GEO.md), `engines/nz-obby/`. Referência da família 3D, não substituto do Nick RPG 2D.
- **Mel e skills:** [guia opt-in](../engines/NZ_SKILLS.md); a prova existente e o seletor foram preservados. Não instalar ou executar uma skill indiscriminadamente.

## Fluxo de revisão de uma peça Toon-POV
Na raiz da branch candidata, consulte primeiro o histórico privado de temas e a ficha de elenco. Para revisar as fontes atuais (sem executar o motor):

```sh
python3 scripts/nz-engine-manager.py status
python3 pipeline/scripts/test_nz_direcao.py
python3 engines/toon-pov/nz/preparar.py engines/toon-pov/nz/torre.json /tmp/nz-torre-revisao --anterior engines/toon-pov/nz/mare.json
```

A preparação gera `story.js`, `arte.js`, `elenco.json`, `nz-motion.mjs`, `piece.json`, `roteiro.json` e `voice.json` (tempos editoriais estimados, não lip-sync comprovado). Para outra prova, partir de um JSON novo com ações, causalidade, fundos, câmera, elenco, tempos e texto próprios; não mudar apenas nome ou cores. As funções de cenário existentes têm extensões declaradas em JS. A direção e o roteiro nunca exigem reescrever o renderer.

Os workflows `nz-direcao-2d.yml`, `nz-palco.yml`, `nz-reel-papel.yml` e `nz-roundfolk-dupla.yml` são exclusivamente manuais, com fonte fixada e artifacts. **O despacho pelo menu depende de disponibilizar o workflow na branch padrão ou de outra rota autorizada.** Não afirmar que a Geo já consegue disparar sozinha só porque a branch está integrada. Nenhum merge na main ou dispatch foi feito por esta consolidação.

A voz alinhada e o mix autorizados entram pelo [finalizador e guia](NZ-DIRECAO-2D.md). Conservar origem/hash, master/proxy, relatório técnico, folha e crops. O [preflight](NZ-EDITORIAL.md), [seletor](NZ-ENGINE-MANAGER.md) e revisão artística da Geo são gates distintos. `REVISAR`, falta de áudio, ausência de direitos ou ausência de aprovação bloqueiam produção. Não enviar gravações privadas ao repositório público.

## Checklist de liberação da fábrica
| Critério | Evidência atual | Ainda falta |
|---|---|---|
| Fonte reproduzível | Adaptadores, peças e workflows reunidos; preparo de torre/mare/escolha confirmado localmente | Geo escrever nova peça, disparar e receber o MP4 sem ajuda |
| Nick RPG | Modelo 2D de 20 s, 13 planos, efeitos; guia das quatro falas | Pipeline de episódio ≥60 s (hoje o validador aceita apenas provas), ficha definitiva reutilizável, voz alinhada e aceite artístico |
| Assets/licenças | 115 IDs / 114 manifestos documentados; código de 7 motores com pin/licença; uso comercial de effects bloqueado | Fichas, props, cenários e fontes com licença individual; dependências e direitos de produção |
| Desempenho | Provas históricas: Toon-POV torre 59 s/12 s; Roundfolk palco 668,5 s/6 s; Reel 303 s/8,4 s | Medição real do episódio de 60 s e short de 30 s; metas ≤15 e ≤8 min; Roundfolk 1 vs 3 runners ainda sem benchmark |
| Homologação | 83 estilos e 32 apoios; 2 associações explícitas e 5 candidatos entre 7 motores | Prova inédita e aprovação individual de cada estilo; cartoon e ply2d têm bloqueios explícitos |
| Geo autônoma | Guia consolidado e código em uma branch | Acesso ao ambiente/skills, teste de ponta a ponta com peça escrita pela Geo, áudio, QA e aceite do Nicolas |

## Unificação sem rebaixar funcionalidades
Entraram as cadeias dos PRs #4–8 e #10–22 (18 PRs); #1 é laboratório experimental sem aceite e #9 foi reprovado, ambos fora. Os arquivos comuns mais novos permanecem: finalizador com QA master/proxy e bloqueio de silêncio, motion com overlap/bounce/idle/follow e seletor com restrição comercial. As três provas de direção usam uma única cópia do verificador de originalidade. Cada branch anterior e os quatro commits mais recentes da main ficam intactos.

Próximo passo recomendado: testar o fluxo de fonte do Nick com a Geo e evoluir o perfil de episódio ≥60 s antes de ampliar o catálogo. Fazer o benchmark Roundfolk separadamente, com parâmetros e conteúdo idênticos. Revisar junto com a Geo antes de pedir autorização de integração na principal.
