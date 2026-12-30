# Prova visual do mel

Esta versão reaproveita as seis cenas de `engines/hyperframes/index.html`, os desenhos de abelhas e os potes do NZ. O arquivo anterior para a comparação é o da base `14511d2`, antes da correção dos dois marcadores da cena 4. A nova composição também ajusta as legendas, a luz e os movimentos. É uma comparação de versões do mesmo episódio. Como várias coisas mudaram, ela não isola o ganho de uma ferramenta.

O teste é silencioso. Os textos temporizados da versão nova estão no próprio HTML. O roteiro compartilhado em `engines/shared/` continua servindo à comparação histórica dos outros motores. Usar os textos do HTML caso esta variação passe à produção.

## Reproduzir

O script local usa Node.js, Playwright com Chromium e FFmpeg com libx264. Para repetir o teste com o Playwright 1.49.1 já instalado no kit, use os comandos abaixo na raiz do projeto. O navegador captura os tempos exatos da animação em CSS sem rede, sem servidor e sem executar a CLI HyperFrames. A fonte das legendas é DM Sans com fallback do sistema. Ambientes com fontes diferentes devem conferir as quebras de linha.

```bash
export NODE_PATH="$HOME/claude-animation-skills/kit/node_modules"
dest=$(mktemp -d)
git show 14511d2f9eddaca8a732e41b333032c52cdf83a0:engines/hyperframes/index.html > "$dest/antes.html"
node engines/qa/render-mel.cjs "$dest/antes.mp4" "$dest/antes.html"
node engines/qa/render-mel.cjs "$dest/depois.mp4"
bash engines/qa/conferir.sh "$dest"
```

A comparação precisa que o commit original esteja disponível no histórico. O argumento HTML explícito serve somente à referência antiga e desliga as verificações visuais para preservar os defeitos originais. Sem esse argumento o teste exige uma cena opaca por quadro, a quantidade esperada de abelhas, rostos sem achatamento, legendas e rostos dentro das margens de segurança e a gota afastada do número. A exportação é de 540 quadros, com 90 por cena. Confira a entrada da gota, as flores, a ventilação aos 10,8 s e a chamada final.

O resultado ainda precisa de revisão da Geo e aceite do Nicolas antes de qualquer publicação.

## Fontes consultadas em 29 de dezembro de 2026

- [Georgia Department of Agriculture, Apiary Program](https://agr.georgia.gov/apiary-program-honeybees). A produção de 1/12 de colher de chá por operária ao longo da vida é uma estimativa média.
- [Hive Alive!, Illinois DNR, página 5](https://dnr.illinois.gov/content/dam/soi/en/web/dnr/education/documents/hivealivehoney.pdf#page=5). Uma viagem de coleta pode chegar a 100 flores.
- [Purdue Extension, Learning About Beekeeping, página 11](https://www.extension.purdue.edu/extmedia/4H/4-H-1057-W.pdf#page=11). A ventilação com as asas acelera a evaporação da água durante a maturação do mel.
