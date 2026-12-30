# Seleção de motores NZ
Usa scripts/nz-inventario.py como fonte dos 115 IDs (83 estilos, 32 apoios na classificação proposta). Registra seis motores com provas históricas em NZ-MOTORES.json sem acrescentar IDs ao inventário. O id de um motor e o id da skill são entidades distintas. A associação explícita de cartoon-3d-short é a única correspondência direta nesta fase. Os 82 IDs restantes têm referência de catálogo no README original fixado por commit: 66 Reel (7 famílias) e 16 comandos Animation Skills (um alias). A fonte documental não é uma prova de execução nem vínculo a motor homologado. O caminho SKILL.md segue a estrutura documentada, não uma conferência individual de todos os arquivos. Nenhum desses IDs passa automaticamente para produção.

    python scripts/nz-engine-manager.py status
    python scripts/nz-engine-manager.py selecionar --motor toonshorts-roundfolk --fps 30
    python scripts/nz-engine-manager.py selecionar --estilo cartoon-3d-short

O comando retorna candidato para revisão ou bloqueio (exit 2). Não instala, executa, renderiza, faz fallback nem publica. As cadências e formatos são os observados nos artefatos antigos, não todas as capacidades do motor. O código MIT foi conferido nos commits indicados. Direitos de assets, fontes, dependências e uso comercial continuam sujeitos a verificação. Cartoon exige análise dos termos da cadeia Remotion; ply2d exige comprovação da integridade do pacote npm 0.1.1 em execução. Nunca substituir por motor genérico.
 
Usar pipeline/scripts/nz_editorial.py do PR #16 para o preflight editorial e histórico. Depois executar o motor original no Actions, com a autorização e orçamento existentes; gerar master, proxy e evidência da arte; usar o finalizador, o QA artístico da Geo e a aprovação de Nicolas. O seletor não autoriza produção/publicação. Acrescentar novos vínculos somente após conferir o arquivo de origem, o pin, licenças e a prova correspondente.
