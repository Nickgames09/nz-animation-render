# NZ_STATE — estado compacto (2026-12-30)

- Branch de trabalho: `chore/nz-operational-upgrade`, criada a partir de main. Base observada antes da criação: `cf6855db9aee97ddc308b1c8aa500864d6122ac3`.
- Economia: AGENTS.md, NZ_STATE.md e scripts/nz-compact.sh presentes na main. Commit histórico `2d0698497b45885af9662fea435ede5ef384d42a` é ancestral da main; branch chore/nz-token-economy estava 45 commits atrás na consulta.
- Branches identificadas: feat/nz-animation-skills, feat/nz-obby-geo, nz-ab-ferramentas, nz-animation-lab, nz-catalogo-documentacao, nz-native-rpg-proof, nz-native-rpg-rune, nz-nick-v8-corrigido, nz-nick-v9-art, nz-paralelo-geo, nz-technical-base, qa/nz-mel-18s, main e chore/nz-token-economy. Nomes não comprovam integração nem aprovação visual.
- Testes históricos reportados: bash -n; git --help 2290 → 567 bytes (75,2%; 47 → 12 linhas); preservação de exit code, stderr, avisos, logs e umask. Não são medições de tokens; não repetidos nesta sessão.
- Compactador anterior: limita stdout no sucesso, mas imprime stdout integral na falha e stderr integral. Avaliar limites seguros e acesso explícito aos logs completos antes de mudar comportamento.
- Pendências: conferir catálogo, skills, motores e entrega Geo por caminhos específicos; validar render Full HD e qualidade visual; não presumir aprovação de versões V8/V9 ou de todos os estilos.
- Restrições: preservar motores, rigs, assets e estilos; sem instalação RTK/Distill ou outras dependências sem autorização; sem merge na main sem autorização; QA antes de publicar.
- Validação atual: consultas GitHub de branches, ancestralidade e três arquivos de economia. Sem checkout, execução de testes ou render nesta sessão.
- Compactador atualizado: prévias limitadas por linhas e bytes, logs integrais e NZ_COMPACT_FULL=1. Testes locais isolados: bash -n, exit 0/7/9, logs integrais, diretório 0700, modo integral. Caso sintético: 230015 bytes de logs para cerca de 5077 bytes exibidos; não mede tokens. Sem teste de render ou checkout completo.
- Próxima tarefa: verificar documentação de catálogo e entrega Geo. Atualizar este estado ao concluir cada etapa relevante.
