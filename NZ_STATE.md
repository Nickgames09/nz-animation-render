# NZ_STATE — Nick V9 (2026-12-28)

- Branch: nz-nick-v9-art, isolada da main e da V8; protocolo de economia incorporado pelo PR #3.
- Base artística: nz-nick-v8-corrigido (3d8a432); roteiro, áudio e timings preservados.
- Alteração V9: 69fd8e8 — ancoragem da espada e poção, transformação da mão, sombra de contato, cotovelo da Mira, golpe sincronizado ao slime.
- Arquivos-chave: nz-nick-ep1-v8/piece/story.js (caminho legado mantido), .github/workflows/nz-nick-ep1-v8.yml, AGENTS.md, scripts/nz-compact.sh.
- Teste local: node --check aprovado; 14 cenas em 6 instantes usando API simulada; trajetória finita (30 fps) e ponta da espada coincide com o centro do slime no contato. Não equivale a render real.
- Próxima tarefa: conferir check, sheet e MP4 V9 no GitHub Actions, ajustar composição e atuação com base no vídeo. Motores externos além do toon-pov ainda não validados.
- RTK/Distill não instalados. Não mesclar V9 em main sem autorização.
