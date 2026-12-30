# Direção de cena para a Geo

**Modelo em revisão.** Trabalhar sobre o Toon-POV de 1890 em terceira pessoa. Nick é o aprendiz de lenço laranja e Mira usa violeta e turquesa. Nilo pertence à prova marítima. Estas fichas são propostas. Os personagens, a história e o vídeo dependem de aprovação artística.

## Como montar outra história

1. Leia o histórico de temas da NZ e confira agendamentos. Defina o objetivo do personagem, o que impede a ação, o que muda fisicamente e a consequência. Faça um novo JSON em engines/toon-pov/nz. Mantenha as vozes e informações privadas fora do Git.
2. Selecione o elenco em elenco.json e escreva a ordem dos planos. Cada um traz id único, frames a 30 fps, acao, texto de 2–5 palavras, destaque contando de zero, fundo, look, camera e atores. Para mudar o tempo, altere frames e os tempos das ações internas, que são segundos relativos ao plano.
3. A câmera usa plano fs, ms, mcu, cu, xcu ou ws e move in, out, left ou right. Use seguir com um deslocamento do protagonista ou detalhe em close. Para um objeto isolado declare camera.caixa em centímetros e atores vazio. As marcações de fala associam um intérprete presente a uma lista boca de inícios e fins.
4. A atuação aceita uma sequência de [segundo, gesto, valor, duração, opções]. Ações existentes incluem andar, correr, olhar, virar, cabeca, postura, pose e rosto. Os acessórios chave e luneta usam o fechamento da mão do motor. Vale conferir a sobreposição dos dedos nos extremos do movimento.
5. Fundos disponíveis nesta branch são telhados, torre, baia, olho e nuvens. Para outro ambiente, acrescente uma função em arte.js sobre S.draw, core e S.layer. Registre o fundo também em preparar.py. A alteração não exige tocar no renderer, no rig nem na tomada de outro episódio.
6. Use a checagem abaixo com os JSONs anteriores completos, inclusive os arquivos privados da Geo. Bases inclui três resumos identificados. O detector compara ordem das ações, falas, poses e cortes. Mudar cores, nomes e duração preservando as poses gera alerta. Revisar a semântica, causalidade e arte manualmente. A comparação não cobre vídeos sem roteiro anotado.
7. Em Actions, o workflow NZ Direção 2D prepara apenas o material selecionado, com pin, lockfile, rig ajustado no clone efêmero e música do modelo desativada. Entrada peca recebe o nome do arquivo sem extensão ou ambas. O despacho pelo menu do GitHub depende do workflow constar na branch padrão. Até a integração, usar a revisão dedicada pela rota autorizada do projeto. Sem publicação.

## Comandos de preparação e revisão

Executar na raiz. Os comandos de Python abaixo tratam dados e mídias do projeto. A execução do motor acontece somente em Actions.

```sh
D=engines/toon-pov/nz
python3 pipeline/scripts/test_nz_direcao.py
python3 pipeline/scripts/nz_originalidade.py "$D/torre.json" "$D/mare.json"
python3 pipeline/scripts/nz_falas.py "$D/torre.json"
# Somente quando a Geo tiver gravado as três falas, isoladas em uma pista seca de 12 segundos
python3 pipeline/scripts/nz_falas.py "$D/torre.json" --voz voz.wav --saida torre-marcada.json
# Conferir as novas marcas antes de renderizar a imagem correspondente
python3 pipeline/scripts/nz_acabamento.py bruto.mp4 --mix efeitos.wav --voz voz.wav --perfil recorte --estilo toon-pov --saida revisao
python3 pipeline/scripts/nz_prova.py torre-marcada.json bruto.mp4 revisao/NZ-final.mp4 revisao evidencias --anterior "$D/mare.json"
```

A pista precisa ter silêncio fora das três cenas faladas. nz_falas usa energia em janelas de 20 ms. A marcação controla abertura e pausa, sem reconhecimento fonético. Os tempos da guia são provisórios. As legendas já estão na imagem. Para uma imagem muda use --prova-muda sem mix nem voz e espere REVISAR. nz_prova relaciona hashes, contagem, cortes, alertas de vídeo e relatório. O material precisa de QA da Geo em 720p, comparativo com a referência, revisão dos demais quadros e autorização de Nicolas. Produção real exige também preflight de nz_editorial.py com histórico completo. A série exige no mínimo 60 segundos. Não preencher o horário com estas provas.

## Evidência

[Execução 52816888337](https://github.com/Nickgames09/nz-animation-render/actions/runs/52816888337), commit de render 9bcddb7. O mesmo adaptador preparou sete planos da torre (360 quadros, 59 s de render no kit) e seis planos do mar (270 quadros, 40 s). Full HD vertical nativo, H.264 a 30 fps. Os 39 testes de enquadramento por amostragem passaram, assim como o teste de repetibilidade. A legenda NZ é desenhada em camada própria e precisa da revisão de tamanho e oclusão adicional. SHA-256 do ZIP 76bff547bd8556c1f686e472a036bd3c6db7a1f32d1544e59212e584600700b5.

Na finalização privada da torre, com efeitos e sem fala gravada, o controle mediu −14,31 LUFS e −1,1 dBTP. A prova marítima segue muda. A revisão das duas não substitui a aprovação dos modelos. O arquivo de efeitos e eventuais gravações permanecem fora do repositório público.

## Ampliar a ação antes do parecer artístico

Em cada arquivo de áreas, associe o ID do plano a uma observação e a um retângulo em pixels do master. A ordem é x, y, largura, altura. Use números pares e uma margem para o movimento. As áreas de torre e mare são exemplos medidos nas provas da execução acima. Revise as áreas se mudar a câmera.

```bash
D=engines/toon-pov/nz
python3 pipeline/scripts/nz_detalhes.py "$D/torre.json" "$D/torre-areas.json" revisao/NZ-final.mp4 detalhes
python3 pipeline/scripts/test_nz_detalhes.py
```

A ficha detalhes.json registra o SHA-256 do master, os quadros a partir do zero e o que observar em cada folha. Leia da esquerda para a direita, de cima para baixo. O programa inclui as duas pontas e o meio de cada plano, com intervalo máximo de sete quadros. As amostras servem para localizar problemas. Revise também os intervalos e a tela cheia. A saída sempre mantém a arte pendente e a publicação desativada.

Nas provas, 66 amostras da torre e 49 do mar cobrem 13 planos. Na torre, veja em especial a chave nos dedos e o texto à frente dos braços de Mira no fechamento. No mar, confira a luneta e o apoio dos pés no balanço. A guia de fala da torre tem entradas em 1,40 s, 3,00 s e 10,00 s. A abertura segue sem voz. Uma produção para a grade precisa rever também o gancho sonoro e a primeira fala.
