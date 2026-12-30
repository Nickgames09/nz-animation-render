# NZ Animation Studio — plano de integração técnica
Data: 2026-12-30 · Revisão: Geo + Nicolas · Status: plano proposto; nenhum motor novo aprovado por este documento.

## Objetivo
Evoluir toda a biblioteca NZ (meta de inventário: 115 estilos), incluindo RPG 2D em terceira pessoa, curiosidades, 3D, explainer, canal dark e comédia, reaproveitando a base existente. Não reescrever motores, replicar obras/arte de terceiros ou criar um catálogo paralelo. Custo zero, execução isolada, PRs pequenos e validação visual obrigatória. A qualidade tem prioridade sobre economia de tokens e velocidade.

## Base existente — conferência de 2026-12-30
- `main:engines/`: há protótipos/testes de HyperFrames, motlab, givemotion, shortcast e shotlist, auditoria e QA. A auditoria existente registra HyperFrames 0.10.51 e pin de origem, mas documentação não equivale a execução/aprovação atual.
- `main:pipeline/`: já documenta testes TTS, faster-whisper, Rhubarb, legendas ASS, normalização e QA; reaproveitar antes de propor outra cadeia de áudio.
- `nz-catalogo-documentacao:nz-catalogo-estilos.md`: catálogo existente a consolidar, sem assumir que todos os estilos estão aprovados.
- Branches encontradas: `feat/nz-animation-skills`, `feat/nz-inventario`, `feat/nz-duo-rig`, `feat/nz-roundfolk-dupla`, `feat/nz-horizontal-qa`, `qa/nz-mel-18s`, `nz-technical-base`. Inventariar apenas os arquivos pertinentes de cada uma antes de integrar; existência da branch não comprova qualidade ou conclusão.

## Cinco sistemas (contratos de integração, não cinco motores)
| Sistema | Reuso obrigatório | Entrega mínima / critério |
|---|---|---|
| NZ Engine Manager | engines/, workflows e adaptadores existentes | Recebe estilo, formato, duração, recursos e restrições; seleciona somente motor elegível e fixado; fallback explícito, sem imitação local de motor reprovado. Teste de seleção determinística e bloqueio de ferramenta não aprovada. |
| NZ Style Registry | catálogo NZ e branch feat/nz-inventario | Uma fonte de verdade para os 115 estilos esperados: ID estável, família, repo/pin, licença de código e assets, custo, motor, formatos, requisitos, prova visual, QA, último tema e status. Detectar duplicatas; contar cobertura real; sem prova = pendente. |
| NZ Character System | rigs/dupla/roundfolk existentes | Fichas versionadas e assets próprios; identidade consistente, rig em peças, juntas e deformação corretas, expressões, grip, contato, sombra, atuação e reutilização entre planos. Nick/Mira em terceira pessoa; não aceitar imagem estática apenas deslocada. Testar composição e continuidade entre cenas. |
| NZ Render Optimizer | engines/, pipeline/ e scripts atuais | Medir mesmo roteiro/qualidade/pin; proxy para QA, master 1080×1920 ou formato solicitado; FFmpeg, CFR, BT.709, log/tempo/timeout, cache por hash de entradas e invalidação em mudanças. Não substituir qualidade por velocidade. |
| NZ Quality Gate | engines/qa, pipeline e branches QA | Validar formato, A/V, legendas, safe zone, loudness, direitos, evidência de render e análise artística por plano/crop. Estados pendente, testando, reprovado, aprovado. Aprovação técnica não substitui aprovação artística e do Nicolas. Bloquear merge/publicação quando o gate não passa. |

Contrato comum: ID do job, versão do estilo e motor, parâmetros, duração/formato, hashes de entradas/saídas, tempo/recursos, licenças e resultados de QA. Não incluir credenciais, chaves, dados pessoais ou assets privados em logs ou repositório público. Separar status de instalação, render e aprovação artística.

## Stack candidata e triagem
- Base: HyperFrames + GSAP, FFmpeg, three.js onde necessário; Remotion apenas nos casos em que compensa e os termos de uso comercial gratuito forem confirmados. Preservar também motores alternativos existentes.
- Estilos: toon-pov, toonshorts, reel-corpo-por-dentro, reel-skills, claude-animation-skills, cartoon-3d e demais famílias já catalogadas. Motion Canvas/Revideo/Manim e Lottie/Rive apenas complementares quando a prova mostrar ganho real.
- Voz/legenda: reutilizar pipeline atual; Whisper/faster-whisper/WhisperX e Rhubarb em A/B pt-BR. Chatterbox é experimental, sem trocar voz vencedora sem prova.
- Antes de qualquer instalação: conferir FFmpeg, Node (conforme pin; HyperFrames exige 22+ segundo auditoria), Python e espaço; auditar README, LICENSE, SKILL.md, setup/hooks/dependências e termos de modelos/fontes/assets. Fixar versão/commit e pedir autorização para instalar programas. Terceiros só em sandbox/Actions autorizados, sem credenciais; sem custos ou serviços pagos. Licenças informadas na pesquisa anterior não foram auditadas novamente nesta alteração.
- Ferramenta com licença desconhecida, uso comercial restrito, instalação suspeita, custo obrigatório ou dependência não autorizada fica bloqueada. Marcas, personagens, arte, trilhas e histórias de referências não fazem parte da identidade NZ.

## Ordem de execução e evidência
1. Consolidar o inventário já existente: reconciliar IDs dos estilos, motores e branches, registrar lacunas e provas existentes. Entregar contagem real, sem declarar 115 aprovados.
2. Adaptar Engine Manager ao registro existente, com seleção por capacidade e testes de custo/licença/status; manter compatibilidade com os motores atuais.
3. Integrar motion seekável, rigs e atuação em terceira pessoa; prova toon-pov/roundfolk e toonshorts com cenário e história novos, grip, articulação e câmera por cena; só depois corpo-por-dentro/cartoon-3d e demais famílias.
4. Corrigir o que estiver comprovadamente bloqueado nos motores atuais (incluindo instalação/CLI quando pertinente); comparar render com a mesma cena, resolução, fps e qualidade. Otimizar cache/proxy/encode, registrar métricas e regressões.
5. Conectar Quality Gate à saída; produzir MP4, folha de contato, crops, proxy 720p, ffprobe, tempo e nota técnica/artística. Teste de falha deve impedir aprovação/publicação; nenhuma aprovação automática por simples existência de MP4.
6. Validar templates originais para curiosidades, dark longo, comédia e 3D; expandir o catálogo em lotes. Testar cada estilo individualmente; reutilizar evidências válidas sem repetir benchmarks desnecessários.

## Fluxo de trabalho
Geo (roteiro/direção de arte) → escolha de estilo e motor → personagens/cenário → animação/voz/legenda → render/otimização → QA técnico (Codex) → QA artístico (Geo) → aprovação Nicolas → publicação autorizada.

## Regras de aceitação
- Para o Nick: cartoon de cabeça redonda e corpo blocado, rig articulado, não uma imagem deslocada; cenário novo, identidade visual NZ, duração ≥60s para episódio, inventário e escolhas NZ, se pertinentes ao roteiro.
- Para qualquer estilo: tema original e ação legível, câmera/atuação adequadas à linguagem, contato/grip quando aplicável, legibilidade do proxy; sem copiar acontecimentos ou assets de referências. Render final conforme formato, legendas sincronizadas e áudio original/autorizado; alvo de loudness já registrado no pipeline.
- Codex informa PR, arquivos, testes realmente executados, provas e bloqueios; Geo revisa arte/código conforme fluxo e Nicolas valida antes de merge/postagem. Nenhuma postagem aprovada por este plano, nenhuma mudança em main sem autorização.
- Observar `AGENTS.md`, `NZ_STATE.md` e `scripts/nz-compact.sh`: só ler/testar o necessário, sem reinstalar ou repetir análises, sem ativar RTK/Distill enquanto não autorizados.

Próxima tarefa: inventário e reconciliação direcionada da base existente; só então implementar a primeira integração por PR pequeno.
