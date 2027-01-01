# QA comum de MP4 — revisão técnica

Uso no runner gratuito após exportação e antes de commit-back ou entrega de revisão.

```sh
python3 scripts/nz-video-qa.py out/bruto.mp4 --size 1080x1920 --fps 30 --frames 984 --native-fps 15 --report out/video-qa.json
```

O vídeo deve ter um stream H.264 4:2:0 vertical com pelo menos 720×1280, PTS regulares e contagem compatível; `--bt709` exige os metadados BT.709 quando previstos pelo motor. Arquivos ausentes, decodificação inválida, discrepância na duração do áudio e intervalos quase imóveis (≥0,75 s) ou escuros (≥0,20 s) bloqueiam revisão. Um intervalo deliberado precisa de avaliação artística da Geo; não alterar o limiar apenas para liberar um vídeo. A aprovação técnica não prova quantidade de poses nativas, nem direitos ou qualidade do áudio. A declaração de cadência nativa de 15 fps na massinha preserva o modo existente. Sem interpolação ou recodificação pelo gate.

O relatório JSON mantém arte PENDENTE e publicacao false, inclui hash no sucesso e registra falha com diagnóstico separado. O artifact de um job reprovado é material de diagnóstico; não usar sua existência como aprovação. As rotas históricas só disparam ao alterar suas peças em main, ou via dispatch manual. Teste sintético limitado à branch de revisão, sem commit-back. Testes Python com biblioteca padrão; FFmpeg somente no runner autorizado.
