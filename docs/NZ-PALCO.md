# Espelho atrasado

Lia tenta ensinar um gesto a Beto. A resposta ao salto só vem quando o show já terminou. A prova usa o palco de cortinas, camarotes de luz, figurinos próprios e uma câmera que alterna entre a dupla e cada intérprete. É uma opção de comédia em 3D para revisão. O modelo de Nick RPG permanece no recorte 2D.

## Preparar outra encenação

1. Duplique engines/roundfolk/palco.json com o nome da prova. Defina o que muda entre os personagens antes de escolher gestos. No arquivo de elenco, mantenha IDs e fichas estáveis. Leia o histórico privado da Geo. Trocar cores ou nomes preservando a coreografia é motivo para rever o roteiro.
2. Cada plano declara duração em quadros a 30 fps, ação, texto, posição da palavra amarela começando em zero, atores e câmera. A câmera solo exige exatamente um ator a menos de 0,2 unidade do x de referência. Em dupla confira os extremos dos braços. Atraso é em segundos dentro do plano. Salto representa a altura do arco. Para mudar a cenografia do teatro edite o bloco tridimensional em palco.js. O compilador preserva o renderer do motor e descarta ação e cenário de demonstração.
3. Execute `python3 engines/roundfolk/test_palco.py` e `python3 pipeline/scripts/nz_originalidade.py engines/roundfolk/palco.json`. Passe os planos anteriores como argumentos adicionais no ambiente privado de revisão. Os controles de semelhança são heurísticos.
4. No GitHub Actions, o workflow manual de direção Roundfolk recebe peca sem extensão. O menu padrão depende da integração do workflow na branch padrão. O clone descartável confere o commit e traz o kit e o exemplo Roundfolk. O FFmpeg do runner tem limite de três minutos para a preparação, e o render tem limite de 45 minutos. O artifact fica disponível por sete dias. Nenhum upload de voz ou acesso a serviço pago.
5. Confira o MP4 e a folha a quatro amostras por segundo. Para a prova sem áudio execute `python3 pipeline/scripts/nz_acabamento.py NZ-palco.mp4 --perfil 3d --estilo toonshorts-roundfolk --prova-muda --saida revisao`. O resultado esperado é REVISAR por falta de áudio. Compare quadro a quadro com a referência aprovada e reavalie o contraste, os apoios, as mãos e a atuação.

## Evidência de enquadramento

Primeira execução de palco [52816450747](https://github.com/Nickgames09/nz-animation-render/actions/runs/52816450747), 810,1 s de render, mãos perto do limite. A tentativa [52857689149](https://github.com/Nickgames09/nz-animation-render/actions/runs/52857689149) ficou na preparação do FFmpeg durante a revisão. A evidência de entrega é a [execução 52859606640](https://github.com/Nickgames09/nz-animation-render/actions/runs/52859606640), commit d5a29e5 em Ubuntu 24.04. SHA-256 do ZIP 730e3610c8a6b4678a1cbaff013590e3adeddfa6489ac8dfe0e05bfc97d995a6.

A câmera mais aberta preservou as mãos nas amostras 33–35, 63–65 e 131–133. A mão de Beto ainda passa junto à borda direita. Nos planos solo confira o texto sobre os figurinos. São seis planos, 180 quadros em 1080 × 1920, 6 s, 668,5 s de render e nenhuma reinicialização do navegador. Sem alerta de congelamento prolongado ou preto. Faltam som, revisão artística e aprovação. Os tempos são observações em runners diferentes e não medem o ganho do paralelismo.

## Compatibilidade

A prova foi renderizada sobre o patch do #14. A versão do #20 em 59b8c98 foi aplicada separadamente sem tolerância de contexto em cópia descartável. A preparação aceita somente os dois hashes verificados de film.js. Os cinco trechos de base usados têm conteúdo idêntico. Na variante #20, a montagem aplica o contorno apenas ao elenco. A verificação desta variante cobre preparação e sintaxe. Nenhum merge foi feito. Ainda é preciso renderizar a variante e medir um e três runners com o mesmo conteúdo. Esta cena de gestos sem caminhada ou objeto não certifica a empunhadura nem a passada do #20.
