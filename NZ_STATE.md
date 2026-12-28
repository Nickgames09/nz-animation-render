# NZ_STATE — estado compacto (2026-12-28)

- Branch de trabalho: `chore/nz-token-economy`; base `main` em `019a692`.
- Estado: pipeline de renderização Nick EP1 v7; último commit da base moveu o workflow para `.github/workflows/nz-nick-ep1-v7.yml`. Catálogo e motores não inspecionados nesta tarefa.
- Últimas alterações: protocolo permanente de economia e compactador local opt-in; nenhuma mudança em código de animação, rigs, estilos, assets ou workflows.
- Arquivos relevantes: `AGENTS.md`, `NZ_STATE.md`, `scripts/nz-compact.sh`; workflow existente citado acima.
- Testes anteriores (não repetidos): `bash -n`; `git --help` 2.290 → 567 bytes (75,2%; 47 → 12 linhas); código de saída, avisos, stderr, log integral e umask verificados. Medição de bytes, não de tokens.
- Integração: protocolo e script conferidos localmente com os arquivos preparados; validação restrita aos arquivos desta alteração. Sem executar renderização ou suíte de animação.
- Impedimentos: sem checkout local nesta sessão; RTK/Distill não instalados por decisão do usuário; merge em main não autorizado.
- Próxima tarefa: revisar esta branch e aguardar autorização para merge; depois seguir o protocolo em novas tarefas.
