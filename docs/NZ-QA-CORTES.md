# NZ | evidência de continuidade nos cortes (candidato)

A ferramenta local `pipeline/scripts/nz_cut_review.py` usa FFmpeg/ffprobe e Pillow já disponíveis. Não baixa código ou modelos, não cria música/voz, não altera o vídeo, não publica, não agenda e não homologa estilos. Recebe um MP4 local autorizado e um JSON com `planos` em ordem, cada um com `id` único e `frames` inteiros. Não requer narração/legendas/tema no JSON. Para não expor direção sincronizada com áudio privado, execute no ambiente privado; o relatório, as folhas e o plano de corte ficam no mesmo ambiente autorizado, nunca no GitHub público sem consentimento.

```bash
python3 pipeline/scripts/nz_cut_review.py --video /privado/revisao.mp4 --plan /privado/roteiro.json --fps 30 --out /privado/cortes-revisao-nova
```

O diretório de saída deve ser novo; o script não substitui trabalho anterior. Verifica todos os timestamps de vídeo contra a duração declarada e a cadência constante de frames; divergência bloqueia a evidência. Extrai em uma passada os últimos/primeiros frames antes/depois de cada corte e amostras a três quadros de distância, sem ultrapassar o plano vizinho. Cada folha agrupa quatro cortes com IDs, número real e timestamp de cada amostra; `cut-review.json` inclui hashes, metadata, avisos e lista de folhas. Quadros de revisão iguais dos dois lados geram aviso, não implicam congelamento por si sós. O check não valida continuidade durante todo o plano: ainda é necessário QA artístico, props, posição, escalas, atuação, sombras e leitura de texto. Um resultado `evidence_ready` nunca é aprovação de vídeo/artística, publicação permanece false.

Teste local: `python3 -m unittest discover -s pipeline/scripts -p test_nz_cut_review.py`. Inclui casos de limite, frame curto, timestamp variável, entrada malformada, não sobrescrita, mismatch e pequeno MP4 sintético sem áudio. Use em qualquer motor cuja direção declare os frames precisos, com adaptador específico quando o contrato divergir. Não substitui o gate de blocking Roundfolk, gate Toon-POV ou QA editorial.
