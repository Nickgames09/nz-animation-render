# Ponte Geo — corpo-por-dentro (diagnóstico)

**Candidato técnico, não homologado.** Usa exatamente o motor MIT já usado pela NZ, `talescavalcanti/reel-corpo-por-dentro` no commit `02c6325cbee8c7df178236d42eb2fa599a69aa57`, e seu `kit/lowrender.js` (grade nativa 270×480, 60 fps). Os temas são fontes existentes da NZ, farpa e soluco (revisão do roteiro publicado no repo), com figuras e timeline preservadas. Não substitui o motor HyperFrames da execução histórica: usa o caminho de diagnóstico local do próprio kit, sem navegador, pacote npm, voz, trilha, gastos pagos ou novo motor. Exporta a grade pixelada com escala 4× inteira em 1080×1920 e proxy 720×1280, BT.709 limitado. A prova é muda. Dois perfis fixados: farpa existente e soluco (recuperação da direção já versionada pela Geo, revisão técnica sem publicação).

## Pedir diagnóstico
1. Trabalhe **somente** na branch `integration/nz-geo-bridge`. Salve o JSON de peça em `engines/corpo/<slug>.json` (minúsculas, sem caminhos). Não escreva `tema.js` ou scripts.
2. Peça o render atualizando apenas `geo/queue/corpo.json`, ID novo por pedido; espere a prova anterior terminar. O workflow **NZ Geo corpo-por-dentro — prova nativa (sem áudio)** roda exclusivamente quando esse caminho é alterado na branch de integração.
3. Baixe o artefato `nz-corpo-prova-revisao`: master `NZ-corpo-prova.mp4`, proxy `NZ-corpo-celular.mp4`, folha `NZ-corpo-contato.png`, recibo, licença MIT e metadados de QA. Compare grade, tempo, proporção e rótulos no celular. Se houver falha, revisar o pedido e rodar nova prova; não publicar.
 
### Peça mínima
```json
{"schema":1,"motor":"corpo-por-dentro","tipo":"prova","perfil":"farpa","janela":[0,360]}
```
janela são quadros absolutos da timeline já existente (início inclusivo, fim exclusivo). Intervalo 0–1740, duração 60–360 quadros (1–6s). Sem mudança na cronologia biológica, tecido, ferida, células, adereços ou narração. Use para examinar o gancho, o corte e etapas já desenhadas. A janela não é episódio, roteiro novo nem prova de originalidade.

### Campos opcionais de direção
```json
{
  "schema":1,"motor":"corpo-por-dentro","tipo":"prova","perfil":"farpa",
  "janela":[175,330],
  "camera":[[175,1.08,135,195],[215,1.1,135,190],[262,1.35,134,226]],
  "rotulos":["FARPA ENTROU","NERVO ACORDOU"]
}
```
- camera: de 1 a 8 chaves já existentes de câmera interna (quadro, zoom, x, y), em ordem crescente, dentro da janela. Quadros permitidos: 124, 150, 175, 215, 262, 330, 380, 500, 570, 720, 800, 960, 1080, 1250, 1310, 1440, 1540. Zoom 1,0–1,95; x 110–160; y 175–280. Chaves não especificadas permanecem originais.
- rotulos: seleção opcional dos textos existentes, sem mudar tempo, alvo ou posição: FARPA ENTROU, NERVO ACORDOU, ÁREA ISOLADA, DEFESA CHEGA, PELE SELANDO, CASCA PROTETORA, NEUTRÓFILOS, MACRÓFAGOS, PELE FECHANDO, QUASE SUMIU. Não criar novas afirmações médicas nem modificar os atos existentes. Omitir preserva todos. Selecionar um rótulo não o exibe fora de sua janela original.
- Campo extra, upload, URL, JS, narração, voz ou arquivo externo são rejeitados. O compilador aplica somente JSON validado a funções versionadas do tema. Esta proteção valida o pedido; não concede permissão para alterar scripts ou workflows.

### Pedido
```json
{"schema":1,"id":"geo-corpo-farpa-002","motor":"corpo-por-dentro","peca":"farpa-regressao","modo":"prova"}
```
## QA / limites
O recibo registra o hash do pedido, da peça, do tema original/compilado e dos vídeos, o PIN do motor, a janela, tempo real de render e total, a contagem dos quadros, amostra nativa repetida, pixels magenta exatos e pausas detectadas (≥0,75s). Valida dimensão, cadência, duração, H.264, BT.709 e ausência de áudio. O detector é diagnóstico; o QA artístico continua PENDENTE, `originalidade: false` e `publicacao: false`. Não avalia licenças/medicina/arte por si só, não demonstra episódio novo e não é autorização de agendamento.

O perfil soluco usa o tema existente do commit 2c59f6b76abdea9d65850a324920b8776c8d12b8, adaptado somente para legibilidade/posições/câmera e clareza da imagem; fonte médica: https://my.clevelandclinic.org/health/symptoms/17672-hiccups. A animação de melhora é ilustrativa; técnicas caseiras podem ajudar, mas não são cura garantida. Para publicação, revisar voz e precisão da narrativa com Geo. Para diagnóstico, use perfil soluco e janela absoluta de 60–360 quadros no intervalo 0–2040. Câmera interna autorizada: 124, 220, 460, 730, 960, 1210, 1500, 1770, 1980. Rótulos permitidos: SOLUÇO, DIAFRAGMA, GLOTE FECHOU, NERVO IRRITADO, GATILHO GÁS, PODE AJUDAR, NÃO É O ESTÔMAGO, SOLUÇA OU SEGURA.

O próximo tema depende de **briefing original da Geo e revisão das afirmações e direção visual**, com homologação técnica/artística antes de liberar um novo perfil declarativo. A ponte ainda não aceita histórias inéditas livres, episódio longo, áudio ou outros modelos do kit automaticamente. Não reutilizar farpa como vídeo novo.
