# QA comparativo — artefatos nz-mel-* vs referências aprovadas

Referências de barra (Nicolas): **bug pixel v2** ("ficou muito boa") e
**planetas flat-space-explainer** ("Ficou perfeito"). Visual simples, chapado,
de cena única ou abaixo delas = **reprovação automática**, mesmo se rápido.

## Por artefato (preencher ao baixar do Actions)
| Item | hyperframes | motlab | givemotion | shortcast | shotlist |
|---|---|---|---|---|---|
| Renderizou? tempo (time.txt) | | | | | |
| ffprobe: 1080x1920, 30fps, ~18s, codec | | | | | |
| 6 cenas/cortes legíveis na folha de contato | | | | | |
| Parallax fg/mg/bg em cada cena | | | | | |
| Câmera move (push/pan/zoom com easing) | | | | | |
| Abelha viva: asas/pernas/antenas, sem congelar | | | | | |
| Contato físico/sombra (colher, flores) | | | | | |
| Legenda limpa legível, sem caixa, sem cobrir ação | | | | | |
| Sem texto cortado/frame fantasma/flash | | | | | |
| Comparado lado a lado com bug v2/planetas: passa? | | | | | |
| Veredito (rodízio / refazer / descartar) | | | | | |

## Como conferir
1. Baixar os 5 artefatos `nz-mel-<motor>` do run.
2. `bash qa/conferir.sh <pasta-com-mp4s>` gera ffprobe + folhas de contato.
3. Ler as folhas frame a frame (denso = 2fps) e assistir cada MP4 fora da
   prévia do chat (galeria/Instagram) para julgar fluidez.
4. motlab: ler `check.log` (cena parada/sem easing); givemotion: `check.log`
   + `givemotion-sheet.png`. Log limpo não aprova sozinho.
5. Áudio ainda não entra neste teste: narração pt-BR, SFX, ducking e
   -14 LUFS são do pipeline NZ depois que um motor for aprovado no visual.
