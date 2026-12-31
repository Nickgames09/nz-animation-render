# Geo Lua • candidato adaptador episódico, sem render

## Escopo
Os 12 planos originais de “A Lua não muda de forma” foram dirigidos em código, no mesmo kit Reel fixado em `abb8f8b0849714fe220bf7a8c49b4e00b6e96079`. Base P4 validada em cloud (52987324495), mantém arquivos e comportamento anteriores; somente a composição gerada troca a busca de beat por parâmetro para executar o P4 no relógio global. Nenhum render novo foi disparado, nenhum áudio ou metadado privado foi incluído. Este candidato não é MP4 nem homologação.

Source SHA-256: `fceab618c451292cf4a01dfde1fe7684ccc745585f50b224781595e683fa74ac`. Manifest visual gateway (canonical JSON UTF-8, sort_keys, minified, newline) SHA-256 `d5849895656d9b54302cada8eb64e28bf8401fb3f0911b42333ca01b741bf0f3`. Conferidos com o JSON privado integral e o fixture schema2 da Gateway. Originalidade do episódio inteiro: 7 referências sem coincidência detectada (gate local do piloto), QA humano obrigatório.

## Contrato para gateway
Entrada: envelope schema2 já existente (operacao validar/check/render; destino github-public-review; origem_sha256, pedido schema1 motor reel-recorte-papel, peca ep3-papel-lua; peca visual-only integral). Não aceitar campos extras, aliases ou manifesto divergente; textos nunca são executados. A autorização de render é externa: mesmo operacao render, este adaptador apenas prepara.

```json
{"start_frame":424,"frames":231,"shot_id":4}
```
Intervalo meio-aberto [424,655). Um plano exige seu ID numérico; múltiplos planos exigem `shot_id:null` explícito. Exemplo de teste atravessando fronteira: [420,432) = 4 quadros do plano 3 e 8 do plano 4. O recibo apresenta `origem_sha256_declarado`, `sha256_peca_canonica`, `sha256_intervalo_canonico`, `render_interval`, `segments`, `estado:prepared_not_rendered`; também aliases internos source_sha256, piece_sha256, interval_sha256 para consistência do adaptador. Nunca marcar rendered aqui; isso exige MP4 e QA real no gateway. O manifesto e intervalo são vinculados pelo hash.

```sh
python3 engines/reel/preparar_geo_ep.py plan envelope.json intervalo.json
python3 engines/reel/preparar_geo_ep.py verify-private envelope.json /caminho/ep3-papel-lua.json
# kit já clonado no pin auditado, destino precisa pasta NOVA filha de kit:
python3 engines/reel/preparar_geo_ep.py prepare envelope.json intervalo.json kit kit/nz-geo-lua-episode
node --check kit/nz-geo-lua-episode/story.js
```
O `prepare` usa os quatro helpers nativos já auditados, verifica pin/manifesto/blob, escreve brief/story e receipt, copia template/licença; não executa browser, FFmpeg, música ou pipeline remoto. Sem workflow novo/gatilho. A execução real deve ser autorizada separadamente, começar por intervalos curtos de cada tipo e passar gates de PTS/CFR/frames/decode/BT709/som e QA humano. Nenhuma instalação nova.

## Direção exata e decisões de ciência
Planos [0,194,315,424,655,934,1128,1334,1492,1613,1844,1978,2162] no relógio 30fps. Legendas derivadas dos tempos originais sem recomeçar quando o intervalo é recortado. Plano 1–2: metáfora de mordida em papel, marcada como impressão visual, criança na janela e disco que sai; céu e câmera contínuos. Plano 3: deslizamento para diagrama, metade iluminada com pulso de brilho, não variação da área. P4: mesma direção e estado originais. P5–8: órbita contínua, nova → crescente → cheia → minguante; inset usa exatamente o mesmo ângulo, fração (1+cos(a))/2 e terminador projetado. Órbita idealizada fora de escala/inclinada anotada para não representar eclipse mensal; feixes vindos da esquerda e linha de visão distinta. P7 aproxima painel, completa a fase antes da palavra “CHEIA”, P8 retorna suavemente. Plano 9: retorno por slide, três movimentos da metáfora (apertar, crescer, disco tenta entrar e sai), criança nega. P10: carrossel de recortes identificado como fases, câmera lateral com janela em primeiro plano e criança acompanha/aponta. P11: crescente com lado claro orientado ao Sol e seta até ocaso. P12: Lua cheia, duas fases espelhadas, opções do voto e aceno. Braços articulados com comprimentos fixos, não alongados. Nenhuma sequência narrativa nova.

Atenção artística: desenho da criança, HUD e janelas são propostas de arte por código consistentes com o kit, não imagens já aprovadas; a revisão quadro a quadro da Geo/Nicolas é pendente. Atribuir “visual final” só depois de efetivamente renderizar e inspecionar.

## Evidência pré-render (local)
`python3 engines/reel/test_geo_ep.py` 4/4, incluindo intervalo cruzado, manifesto adulterado, IDs e limites inválidos. Fonte integral real comparada ao fixture, CLI plan testada com [420,432), SHA intervalo `3f98742a9b7302e4f7bdc64a36987d5598149b129b83940d2a523c83067239e1`. 
`node engines/reel/test_geo_ep.cjs` 2162 estados e callbacks (Canvas simulado), seeks fora de ordem, 11 fronteiras, continuidade de órbita e câmera, poses P4 idênticas, ciência nova/crescente/cheia/minguante, caixas de corpos/rótulos/inset sem colisões nos diagramas 5–8, braço comprimentos 38/39. Syntax do JS combinado com helpers reais do kit passou. A inspeção do MP4 dos onze novos planos e execução do prepare sobre checkout real ainda não foram realizadas. Não foi rodado workflow nem render integral.
