# Seleção de motores NZ
O inventário contém 115 IDs, dos quais 83 são estilos e 32 são apoios. O registro de sete motores tem cinco candidatos para revisão. As provas de Toon-POV (#19) e Roundfolk (#22) estão registradas por execução. O registro não adiciona IDs ao inventário.

Apenas dois estilos têm associação explícita com o registro. Cartoon-3d-short continua bloqueado pelas pendências da cadeia. Reel-skills-cut-paper passou a candidato para revisão vertical em 30 fps após a conferência do pin, do manifesto, da licença do código e da prova Correio da Lua. O ID do motor é reel-cut-paper. Animate-cut-paper permanece outro fluxo. Os 65 packs Reel restantes continuam bloqueados. Os 115 manifestos apontam para 114 caminhos distintos, com um alias. Uma evidência documental por si só não aprova execução nem arte.

    python scripts/nz-engine-manager.py selecionar --estilo reel-skills-cut-paper --fps 30
    python scripts/nz-engine-manager.py status
    python scripts/nz-engine-manager.py selecionar --motor toonshorts-roundfolk --fps 30
    python scripts/nz-engine-manager.py selecionar --estilo cartoon-3d-short

O comando retorna candidato para revisão ou bloqueio (exit 2). Não instala, executa, renderiza, faz fallback nem publica. As cadências e formatos são os observados nos artefatos antigos, não todas as capacidades do motor. O código MIT foi conferido nos commits indicados. Direitos de assets, fontes, dependências e uso comercial continuam sujeitos a verificação. Cartoon exige análise dos termos da cadeia Remotion; ply2d exige comprovação da integridade do pacote npm 0.1.1 em execução. Nunca substituir por motor genérico.
 
Usar pipeline/scripts/nz_editorial.py do PR #16 para o preflight editorial e histórico. Depois executar o motor original no Actions, com a autorização e orçamento existentes; gerar master, proxy e evidência da arte; usar o finalizador, o QA artístico da Geo e a aprovação de Nicolas. O seletor não autoriza produção/publicação. Acrescentar novos vínculos somente após conferir o arquivo de origem, o pin, licenças e a prova correspondente.
