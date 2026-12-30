# NZ Animation Studio · Guia da Geo

> **Entrada consolidada:** para o Nick RPG em recorte 2D, catálogo, workflows e pendências da fábrica, começar por [NZ — ponto único de entrada para a Geo](docs/NZ-GEO-OPERACAO.md). Esta página documenta a referência Obby 3D e o acabamento comum, não substitui o modelo 2D da série.

A referência visual aprovada por Nicolas é [Nick e a porta fujona](engines/nz-obby/referencia/NZ-Nick-Obby-web.mp4). A cópia para consulta tem 17 s, 1080 × 1920, 30 fps e áudio estéreo. O público vê a última vida, entende o perigo, acompanha a coleta da chave, vê a reação do personagem e escolhe entre dois caminhos. A música pausa para a piada. Esta é uma prova visual com efeitos e música, sem locução. O episódio completo da série Nick RPG continua seguindo sua própria duração.

## Para começar

Execute os comandos na raiz da cópia de trabalho ou na pasta extraída do pacote. A referência e o render funcionam sem as skills externas. O terminal deve ter Linux, Python 3.10 ou superior com NumPy, FFmpeg com libx264 e libass, FFprobe, g++ com C++17, Cairo 2, Fontconfig e Open Sans Extrabold. Node só é usado nos auxiliares em JavaScript. Nada instala pacotes, aciona serviços ou publica automaticamente.

```bash
python3 engines/nz-obby/render.py check
python3 engines/nz-obby/render.py preview --saida prova-01
python3 engines/nz-obby/render.py final --jobs 2 --saida nick-01
```

Use uma nova pasta a cada execução. O teste rápido compila e gera três quadros e o mix. A prévia monta dez poses. A execução completa entrega o vídeo em `nick-01/entrega/NZ-final.mp4`, a versão 720p, folhas de contato, o relatório e o SRT em `nick-01/NZ-Nick-Obby.srt`. A captura usa 2160 × 3840 e redução para Full HD. Se houver memória e processadores disponíveis, aumente os processos até seis. A saída depende da versão do compilador, da fonte e do encoder.

## Como criar a próxima cena

1. Faça uma cópia de [episodio.json](engines/nz-obby/episodio.json). Mude cores, as nove frases curtas e as duas escolhas. A primeira linha sai branca e a segunda, amarela. Deixe a primeira vazia para títulos de uma linha. A prévia deve ser legível no celular.
2. Rode `python3 engines/nz-obby/render.py preview --episodio minha-cena.json --saida poses-02`. Verifique se a atuação conta a história com o som desligado.
3. Para um episódio novo, altere também a ação. O JSON mantém a coreografia de 17 s. Em [src](engines/nz-obby/src), edite `world.h` para trajetória, câmera e eventos, `cast.h` para atuação e objetos, `stage.h` para ambiente, `ui.h` para enquadramento da legenda e inventário. A projeção, luz, superfícies e composição ficam em `base.h` e `film.cpp`. Preserve a versão aprovada em outra pasta.
4. Confira a sincronização ao alterar eventos. Os tempos de tela em `ui.h`, os quadros de corte em `render.py` e os efeitos de `mix.py` precisam concordar. O mapa de som usa [trilha](engines/nz-obby/audio/bed.flac) e [efeitos](engines/nz-obby/audio/cues.flac) originais feitos no Sound, comprimidos sem perda. A trilha tem 17 s e o banco de efeitos, 14 s. São estéreo, PCM 16 bits a 48 kHz depois de decodificados. Use som próprio adequado à nova história.
5. Para narração, forneça uma gravação autorizada e alinhada desde o instante zero por `--voz voz.wav` no modo `final`. O fundo baixa durante a fala. Para um episódio de outra duração, use o finalizador geral com a saída do motor original e o mix correspondente.

## Aplicar o mesmo cuidado aos outros estilos

Escolha o motor próprio da linguagem visual. Os módulos em [nz-motion.mjs](engines/shared/nz-motion.mjs) podem ser importados por cena em JavaScript. Eles não modificam o catálogo. Preserve o tema original, a identidade de cada personagem e a licença do motor. Não repita a história ou a porta em outros estilos.

| Perfil | Exemplos da NZ | Decisão visual que a Geo deve conferir |
|---|---|---|
| recorte | toon-pov, Nick RPG, NZ-O11 | Ombro, cotovelo e mão conectados. Dedos na frente do cabo. Reação após o contato e sombra no apoio. |
| 3d | roundfolk, cartoon-3d, low-poly, NZ-O10 e O14 | Plano aberto para a distância, aproximação no impacto, reação e profundidade. Evitar pé deslizando. |
| papel | animate cut-paper, pop-up, NZ-O01 e O05 | Separar planos e material. Pivôs coerentes, sombra entre recortes e margem de desenho para a câmera. |
| pixel | pixel RPG, ply2d | Grade inteira em cada plano. Animação de personagem e silhueta clara. Sprite stacking pode ter seu próprio cenário. |
| massinha | claymation, NZ-O03 | Poses marcadas, pequenas deformações, volume preservado e luz estável. Movimento a 12 poses por segundo pode sair a 30 fps. |
| ilustracao | aquarela, vitral, tinta, NZ-O02, O04, O06, O08, O09 e O13 | Preservar pincelada e textura. Variar planos e revelar um detalhe por gesto, luz ou deslocamento. |
| ciencia | corpo por dentro, animais, NZ-O12 | Mostrar causa e consequência. Validar anatomia, escala, espécie, números e fontes. |
| dados | gráficos, mapa, circuito, NZ-O07 | Revelar uma relação por vez. Movimentar o objeto explicado e manter rótulos e escalas legíveis. |
| geral | outros estilos do catálogo e híbridos | Escolher atuação e plano conforme o tema. Revisar com uma referência já aprovada para esse estilo. |

Para as coleções de 39, 99, 16 estilos e 132 templates, registre o nome efetivo em `--estilo` e escolha o perfil pela técnica. Esses números descrevem as coleções no [catálogo da NZ](https://github.com/Nickgames09/nz-animation-render/blob/e923236fbb392543f6dc44a6f77872e86cd19628/nz-catalogo-estilos.md). Não somar como estilos únicos nem presumir que todos foram testados. A disponibilidade das skills externas pode ser conferida no [PR 4](https://github.com/Nickgames09/nz-animation-render/pull/4). O diagnóstico de skills diz quais manifestos existem no ambiente que executar o teste.

### Movimento no motor original

```js
import {camera, layer, joint, leap, poseTime} from './engines/shared/nz-motion.mjs';
const cam = camera(t, 0, 2, {x:0,y:0,zoom:1}, {x:38,y:12,zoom:1.08});
const plano = layer({...cam, width:1080, height:1920, artW:1350, artH:2200, depth:0.55});
const braco = joint(ombro, alvo, 70, 65, -1);
const salto = leap(t, 0.4, 0.7, saida, chegada, 150);
const pose = poseTime(t, 12);
```

Passe pontos como objetos com x e y. Use `plano.x`, `plano.y` e `plano.scale` para desenhar o plano. Varie depth entre 0,18 no fundo, 0,55 no meio e 1,1 na frente. Mantenha texto e HUD fora da câmera. Use `pixel:true` para ampliar arte em escala inteira. O cotovelo é `braco.middle`, o ponto de contato é `braco.end`. Se o alvo não for alcançável, mova o ombro ou mude a pose. A sombra usa `salto.ground`, `shadowScale` e `shadowOpacity`. Aplique `pose` só a animações com cadência marcada, mantendo som e legenda no relógio contínuo.

## Acabamento em qualquer motor

```bash
python3 pipeline/scripts/nz_acabamento.py cena.mp4 --estilo toon-pov --perfil recorte --mix fundo.wav --voz voz.wav --srt texto.srt --saida revisao-01
python3 pipeline/scripts/nz_acabamento.py pronto.mp4 --estilo aquarela --perfil ilustracao --somente-qa --saida revisao-02
```

O arquivo de entrada deve ser SDR 9:16. O mix substitui o áudio de entrada e já deve incluir os efeitos. Omita `--mix` para manter o áudio existente. A voz é opcional. Use `--srt` apenas em vídeo ainda sem legenda. Aceita texto simples em UTF-8. Na linha única a última palavra fica amarela. Em duas linhas, a segunda recebe a cor. O SRT de referência do Obby acompanha a tela de escolhas personalizada e já está incorporado ao render 3D.

A revisão decodifica todos os quadros, mede volume e pico após a compressão e verifica resolução, cadência, BT.709, duração, quadros uniformes e pausas prolongadas. O proxy 720 × 1280 e as folhas de contato a 2 fps ajudam na inspeção. Um erro técnico retorna código diferente de zero. Inspecione pausas intencionais na fonte.

**Aprovação artística** continua com a Geo. Verifique os quadros de contato ampliados, assista pelo celular, confira linguagem visual, áudio e sincronização. Sem a revisão da Geo e o aceite do Nicolas, não publicar, agendar ou integrar à principal.
