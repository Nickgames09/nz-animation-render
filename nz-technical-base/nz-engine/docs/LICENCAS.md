# Licenças e origem — NZ Engine v1

## Código e arte: 100% originais

Todo o código em `nzengine/`, `examples/` e `tests/` foi escrito do zero para
a NZ animações nesta sessão. Personagem (abelha exploradora de cachecol teal),
elementos de cena, música e SFX são criações originais geradas por código.
**Nenhum código, asset, personagem, arte, texto ou áudio de terceiros foi
copiado** — nem de repositórios de animação, nem de perfis de referência.
Referências externas contribuíram só com *mecânicas de formato* de alto nível
(ver `docs/LICOES.md`), reimplementadas de forma independente.

## Ferramentas livres usadas (já presentes no ambiente, custo zero)

| Ferramenta | Uso | Licença |
|---|---|---|
| Python 3.12 | linguagem | PSF License |
| Pillow | desenho 2D | HPND (permissiva) |
| NumPy | áudio/envelope/QA | BSD-3-Clause |
| ffmpeg/ffprobe | encode, loudnorm, probe | LGPL/GPL conforme build; usado como ferramenta externa via CLI |
| Fonte Noto Sans (ExtraBold/Black) | legenda/títulos | SIL Open Font License 1.1 |

## Narração

Voz pt-BR gerada pela ferramenta de TTS gratuita já disponível no ambiente
(`/opt/hatch/bin/tts`, a mesma da rotina NZ), acelerada com `atempo` do ffmpeg
(sem mudança de tom) para caber no formato curto. Nenhum serviço pago, nenhum
crédito consumido além do ambiente existente. Se um dia a voz trocar, basta
regenerar `build/narr/lineN*.mp3` e rodar `examples/build_mel_spec.py`.

## Fato do protótipo (mel)

Roteiro conferido em busca web em 2026-12-19: potes selados em tumbas do
Egito antigo e a química de conservação do mel (pouquíssima água livre,
pH ácido ~3,2–4,5, antisséptico natural via enzima da abelha) são bem
documentados; a frase "ainda comestível após 3.000 anos" é a lenda popular —
por isso o roteiro diz *"Parece lenda... mas a química explica!"* em vez de
afirmar que alguém provou. Fontes consultadas: artigos de divulgação sobre
mel em tumbas egípcias e revisão da defesa química do mel (American Journal
of Therapeutics, 2014, citada na divulgação).

## Regra permanente

Nada pago ("Não quero nada pago!"), só ferramentas livres/locais e assets
originais ou claramente livres. Qualquer elemento novo entra com origem
registrada aqui.
