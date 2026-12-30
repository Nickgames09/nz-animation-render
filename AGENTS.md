# AGENTS.md — NZ Animation Studio

<!-- NZ_TOKEN_PROTOCOL_BEGIN -->
## NZ Animation Studio — economia permanente de tokens

A prioridade é a qualidade final: preservar todos os estilos do catálogo, motores, rigs, assets, pipelines, funcionalidades, segurança e estabilidade. Nunca ocultar erros nem simular testes.

### Contexto e continuidade
- No início, consultar este arquivo e `NZ_STATE.md` (se existir); verificar branch/status compacto e ler apenas instruções adicionais e arquivos diretamente pertinentes. Não reconstituir todo o histórico nem repetir leituras/planos sem motivo.
- Não fazer varreduras gerais. Limitar buscas a caminhos pertinentes; excluir dependências, caches, builds, renders, logs extensos e arquivos gerados, a menos que sejam o objeto da tarefa.
- Ao finalizar mudanças relevantes, atualizar `NZ_STATE.md` com branch, estado, últimas alterações, arquivos-chave, testes reais/resultados, impedimentos e próxima tarefa. Manter o estado curto, sem copiar logs.

### Terminal e execução
- Priorizar comandos locais e filtros determinísticos, como `git status --short --branch`, `git diff --stat` e buscas por caminho/padrão; não clonar novamente nem executar testes redundantes.
- Para comandos não interativos de saída volumosa cuja saída integral não seja necessária à análise, usar explicitamente `bash scripts/nz-compact.sh COMANDO ARG...`. Preserva stdout/stderr completos em diretório temporário privado; mostra stderr, diagnósticos convencionais e cauda de stdout no sucesso, e toda a saída na falha, mantendo o código original. Inspecionar o log direcionadamente quando necessário. Não usar em comandos interativos, pipelines que dependem do stdout, saídas de dados ou diagnósticos que exijam todas as linhas. Não enviar logs com segredos ao modelo ou ao Git.
- Não usar subagentes, pesquisa externa, MCP ou ferramentas adicionais quando comandos locais bastarem. Não executar loops/benchmarks extensos nem gerar relatórios longos; priorizar implementação concreta.
- RTK/Distill são opcionais; antes de ativar avaliar licença da versão, proveniência, checksum, dependências, segurança, compatibilidade e custos. Não instalar por curl|sh sem inspeção, não habilitar proxy global, hooks automáticos ou APIs adicionais pagas. Preferir a opção local já testada; sem ferramentas redundantes.

### Validação
- Manter mudanças pequenas e reversíveis; testar o necessário e relevante, medir saídas antes/depois quando alterar a otimização. Se falhar, manter logs e comunicar o erro real. Não trocar qualidade visual ou funcional por economia.
- Resposta final compacta: alterações, arquivos, ferramentas, economia medida (distinguir bytes/linhas de tokens), testes e pendências.
<!-- NZ_TOKEN_PROTOCOL_END -->

## NZ — qualidade em todos os estilos

Antes de trabalhar em um vídeo, consultar a seção pertinente de `GEO.md`. Usar Nick e a porta fujona como referência de acabamento. Preservar a identidade do motor, inventar ação e cenário próprios, planejar reação, profundidade, apoio, luz, cortes, palavras em destaque e som sincronizado. Comparar no celular com um exemplo aprovado da mesma família. Em cada estilo, conferir se algo novo acontece a cada ideia.

Na revisão de uma exportação, usar `python3 pipeline/scripts/nz_acabamento.py VIDEO --somente-qa --estilo NOME --perfil PERFIL --saida PASTA_NOVA` ou a etapa equivalente da Geo. Tratar falhas técnicas e revisão artística pendente como bloqueio para publicação. O relatório automático não concede aprovação artística. Manter revisão da Geo, aceite do Nicolas, custo zero e nenhuma publicação, instalação ou integração automática.
