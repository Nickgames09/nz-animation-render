# Prova de movimento em terceira pessoa
Usar a pasta já extraída do laboratório NZ v10 com background.svg e assets. Os PNGs permanecem no pacote privado. Dependências já presentes no ensaio foram Node 24, @napi-rs/canvas e FFmpeg com libx264.
```
node engines/shared/test-nz-duo.mjs
bash engines/shared/render-duo.sh caminho/do/laboratorio prova.mp4
```
Amostra muda de 8 s a 30 fps. A função pose recebe tempo, Nick ou Mira, ação, fase do passo e progresso do ataque de zero a um. O apoio alterna entre os pés. Para ligar um objeto, usar grip como pivô e desenhar a luva por cima. A passagem entre poses na cena interpola alvos e recalcula as juntas. As peças e o fundo são do teste NZ, a ficha da curandeira adapta a v8. HUD fixo sobre câmera com aproximação, luz quente atrás da Mira e brilho frio do selo. Conferir em 4,85 s a distância entre espada, selo e rosto.
 
Não usar como episódio. Faltam harmonizar a arte das fichas com a Geo, revisar o apoio na arrancada, criar a sequência de planos, atuação facial final e incorporar voz e efeitos. Obter aprovação do modelo antes do episódio de 60 s.
