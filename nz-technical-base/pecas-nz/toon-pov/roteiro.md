# Roteiro — teste toon-pov: "Se você acordasse em 1890, sem luz elétrica?"

Formato SE_VOCE histórico/suspense, 8 linhas, 9:16, 30 fps. Arco: lampião a óleo →
noite curta (dormir cedo) → acordar com o galo → payoff com o sol.
Música: mood `tense` (suspense) com `musicDb: -18` (bem abaixo da voz; o padrão do
starter é -12). Sem barra no topo; único texto extra é o callout "1890" na linha 1.

## Linhas (6–12 palavras cada)

| # | id | texto | palavras |
|---|----|-------|----------|
| 1 | `acordar` | Se você acordasse em 1890, sem luz elétrica? | 8 |
| 2 | `oleo` | O óleo do lampião você comprava no armazém. | 8 |
| 3 | `chama` | Você acendia a chama e torcia para não apagar. | 9 |
| 4 | `noite` | Sem tela brilhando, a noite chegava bem mais cedo. | 9 |
| 5 | `dormir` | Então você dormia cedo, seguindo o ritmo da escuridão. | 9 |
| 6 | `galo` | E acordava com o galo, junto do amanhecer. | 8 |
| 7 | `caneca` | Com caneca na mão, o dia já começava. | 8 |
| 8 | `sol` | Sem interruptor, era o sol quem ligava você. | 8 |

A linha 1 tem `say` com o ano por extenso ("mil oitocentos e noventa") para a voz
não ler "1890" como número solto; a legenda mostra os dígitos. Os cues de
expressão/pose usam as palavras exatamente como escritas no `text` (com acento),
porque o motor normaliza removendo acentos dos dois lados — cue sem acento não casa.

## Base histórica (sem número inventado)

O roteiro **não** afirma que luz elétrica não existia no Brasil em 1890, nem usa
porcentagem/maioria. A hipótese é doméstica e em segunda pessoa: na casa dele, a
luz era de lampião. Isso é compatível com as fontes:

- A iluminação elétrica começou de forma pontual: primeira aplicação permanente no
  Rio em 1879 (estação ferroviária) e primeiro serviço público em Campos (RJ) em
  1883, com capacidade para 39 lâmpadas — ou seja, em 1890 era novidade rara e
  localizada, não item comum de casa. Fontes: Memória da Eletricidade
  (https://www.memoriadaeletricidade.com.br/webstories/%40id/84596) e Enel
  (https://www.enel.com.br/pt/midia/news/d2025-4/energia-eletrica-no-Brasil-dos-primordios-a-modernidade.html).
- Lampiões a óleo/querosene eram a luz doméstica corrente e permaneceram nos lares
  mesmo quando gás/eletricidade começaram a chegar, exigindo limpeza e reabastecimento
  constantes. Fonte: Midiateca Capixaba, "A casa e as coisas: e fez-se a luz"
  (https://midiateca.es.gov.br/site/curadorias/a-casa-e-as-coisas-e-fez-se-a-luz/).
- "Dormir cedo / acordar ao amanhecer com o galo" é formulação narrativa do ritmo
  sem luz artificial forte, não uma estatística — por isso o texto diz "seguindo o
  ritmo da escuridão", sem horário nem duração de sono inventados.
- Comprar óleo no armazém (linha 2) é cena ficcional do POV, não alegação histórica
  específica; o quadro de preços do set diz ÓLEO / VELAS / QUEROSENE.

## Notas de cena (uma cena por linha, `piece/story.js`)

Personagem recorrente idêntico nas 8 cenas: mesmo `seed: 'nz1890'`, outfit
`farmer1840` com as mesmas cores, mesmo cabelo/barba/pele. Sujeito grande em todas
(`cu`/`mcu`/`ms`/`fs` com fill 0,58) e câmera sempre via `S.cam.frame`.

1. **acordar** — `studio` azul-noite, close `cu`. Sono → choque em "acordasse" →
   preocupação em "elétrica". Callout numérico **1890** em "1890" (y 0,15).
   Legendas baixas (y 0,74) para não cobrir o rosto.
2. **oleo** — `store` (armazém) à luz de lampião, `ms`. Segura o lampião **apagado**
   pela alça (grip `hook`, origem no topo da alça, corpo pendendo abaixo da mão).
   Neutro → determinado em "comprava"; olhar vai do lampião ao balcão.
3. **chama** — `cabin` escura, `ms`. Mesmo lampião agora **aceso** (chama tremulando,
   glow + `fx light` na posição da mão). Levanta o lampião em "chama"
   (pose `hold-one` sobe), preocupação em "apagar".
4. **noite** — `river` ao entardecer (`dusk`), `fs` fill 0,58. Cansaço em "noite",
   cruza os braços em "cedo". A noite "chega" pela luz do set, sem texto extra.
5. **dormir** — `cabin` à noite com lampião da mesa aceso, sentado à mesa
   (pose `table`, `armsDepth`), `ms`. Cansaço → sono em "dormia", cabeça cai em
   "escuridão".
6. **galo** — `river` de manhã (`morning`), `ms`. Sono → susto com mãos para cima em
   "galo" → sorriso e mãos na cintura em "amanhecer". Não há prop de galo no kit;
   o susto + olhar para o lado contam a piada.
7. **caneca** — `cabin` de manhã, `mcu`, raios de janela + poeira. Caneca segurada
   pela alça (grip `wrap`, punho fecha na alça, como no starter). Sorriso → risada
   em "começava".
8. **sol** — `river` dourado (`golden`), `ms` abrindo. Determinado → sorriso em
   "sol", braços de comemoração (`cheer`) em "ligava". Payoff visual: luz dourada
   + brilhos na água.

Sets usados: `studio`, `store`, `cabin`, `river`. O set `kitchen` foi evitado de
propósito: é moderno (armários, azulejos, geladeira) e quebraria 1890 mesmo com
`fridge: false`. Props segurados são desenhados em grip space (lampião e caneca);
o lampião da mesa na cena 5 é o `oillamp` do próprio set `cabin`.

## Riscos conhecidos antes do render

- O set `store` traz rótulos em inglês no fundo (barris/sacos) e itens de garimpo;
  em `ms` devem ficar pequenos/desfocados, mas só o still sheet confirma.
- A `cabin` é uma cabana norte-americana dos anos 1840 — leitura "casa antiga"
  funciona, mas não é arquitetura brasileira de 1890.
- Layout (cabeça/prop dentro da safe zone, legenda sem sobrepor) só o `check` no
  GitHub Actions valida; localmente nada de terceiros foi executado.
- Os `words` de `timings.json` precisam corresponder aos tokens do `text` de cada
  linha (com acentos), senão os cues caem para o início da cena.
