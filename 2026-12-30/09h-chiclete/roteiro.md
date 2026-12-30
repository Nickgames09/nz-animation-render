# Roteiro — "Se você engolir chiclete, ele fica sete anos na barriga?"

NZ animações · 2026-12-30 09h · SE_VOCE · animate cut-paper
(cth9191/animate, MIT, commit `7e5eb56feb2dd573f890e1b7b34748af43d58263`)
1080×1920 · 24 fps · **33,48 s** · Voz C (avocado_v2 vdc_2561) speed 110,
frase a frase, tempos reais em `voz/timings.json`.

Gancho em movimento no frame 1 (mastigando, bolha crescendo, relógio
girando), escalada em 2 etapas (1: não digere a base; 2: atravessa quase
inteirinha empurrado pelas ondas), fecho volta à cozinha da abertura com
voto de uma palavra **MITO x VERDADE**. Faixa de papel embaixo mostra o
estado a cada microcena (sem barra no topo). Comédia leve, sem baixaria.

| # | Tempo real | Fala | Microcena / ação | Faixa |
|---|-----------|------|------------------|-------|
| 1 | 0,12–4,32 | Se você engolir chiclete, ele fica sete anos na barriga? | Cozinha ameixa: personagem mastiga, bolha rosa cresce e estoura aos 0,9 s, caroço desce pela garganta, susto, "7 ANOS?!" pipoca; relógio girando rápido e páginas do calendário voando | 7 ANOS NA BARRIGA?! |
| 2 | 4,46–8,51 | Calma: isso é mito! Mas tem um pedaço de verdade... | Mesma cozinha, relógio desacelera; carimbo "É MITO!" + X verde sobre o calendário aos 5,6 s; bolinha pisca aos 7,4 s ("mas tem um pedaço...") | CALMA: É MITO! |
| 3 | 8,65–12,66 | Seu corpo não consegue digerir a base do chiclete. | Morph relógio→bolinha; dentro da barriga rosa, estrelinhas doces dissolvem no ácido e a bolinha fica inteira, assustada | NÃO DIGERE A BASE |
| 4 | 12,80–16,96 | Ela atravessa você quase inteirinha, sem grudar em nada! | Bolinha desliza pela parede do estômago com rastro limpo, sem grudar; tag "quase inteirinha!" | ATRAVESSA INTEIRINHO |
| 5 | 17,10–20,82 | As ondas do seu intestino empurram tudo pra frente. | Morph bolinha→túnel; anéis do intestino pulsando em onda, setas amarelas descendo, bolinha empurrada pelo túnel | ONDAS DO INTESTINO |
| 6 | 20,96–25,09 | Em poucos dias ele sai do corpo. Sem fazer aniversário! | Contador DIA 1 → DIA 2 → DIA 3 pipocando; bolinha encolhe saindo pela portinha de luz; calendário riscado, tag "sem aniversário!" | SAI EM POUCOS DIAS! |
| 7 | 25,23–28,51 | Só não vira hábito: chiclete usado vai pro lixo! | Morph calendário→lixeira; volta à cozinha, personagem arremessa o papelzinho em arco pra lixeira verde | CHICLETE VAI PRO LIXO |
| 8 | 28,65–32,78 | E você, acreditava? Comenta: MITO ou VERDADE! | Braços pra cima em alívio, relógio parado, bolinha acenando ao lado do calendário; "MITO ou VERDADE?" pipoca aos 30,6 s | MITO ou VERDADE? |

## Padrão aplicado (upgrade/QA/legenda da skill)

- Personagem atuando: mastiga com queixo mexendo, bolha estoura, engole,
  susto com mãos na barriga, arremesso, alívio — nada parado. Bolinha com
  carinha reage (susto dentro da barriga, calma na saída).
- 8 microcenas com cortes nas frases + 3 morphs; cenário muda por etapa
  (cozinha ameixa → cozinha índigo → barriga rosa → túnel ameixa-rosa →
  cozinha), paleta/personagem próprios, diferentes da coruja (noite) e do
  gato (janela/madeira). Nada da vila/explorador da Lumi.
- Parallax 3 profundidades em toda cena: fundo estampado, props do meio
  derivando devagar (janela/relógio/estômago/anéis), tiras de papel em
  primeiro plano derivando rápido ao contrário; luz/sombra do kit
  cut-paper, bolhas/partículas vivas, grão do papel.
- Anatomia conectada: braços/pernas com raiz dentro do tronco/quadril,
  cabeça sobreposta ao pescoço, cabelo/olhos presos; conferir crops no QA.
- Legenda limpa ASS sincronizada bloco a bloco (23 blocos de 3–5 palavras,
  palavra-chave amarela, sem caixa), queimada na finalização; sem barra
  no topo; faixa de estado abaixo da legenda.
- Música baixa: pads ~0,016–0,02 e plucks ~0,04–0,06 no score, ducking
  do kit pelos tempos da voz; finalização normaliza a ~-14 LUFS.
- Fato conferido (fontes.md): mito desmentido sem promessa médica; a
  ressalva de segurança (não virar hábito, lixo) entra na fala 7.
