# Paper Relief Map — O caminho de um rio (prova genérica)
 
Origem MIT satyaxbt/reel-skills pin abb8f8b0849714fe220bf7a8c49b4e00b6e96079, manifesto a3315cf9ff172b76c97e64678869ad231f995141fc029a3e6371eaedbc685772 (hash origem), story ee309db36ad75e317bea83006aaae678c790fde4, licença bb58862b3ee49d80d51ec8b054cbd23a9f619087. Reusa só build (máscaras de altitude), drop, sea, land, pin, paleta e runtime genéricos. Ilha e curvas de nível originais matemáticas, rio fictício, sem geografia real, mídia ou objetos do demo. 
 
## Direção
576 seeks t=i/60, 9,6s 720×1280, seis beats de alto relevo → nascente → afluentes → vale → foz → mapa. Sete bandas escalonadas em papel, sombras e contornos, árvorezinhas de colagem posicionadas só em altitudes baixas/médias e afastadas do rio; água azul desce sobre superfície projetada por altura, dois afluentes encontram o curso principal, espessura visual aumenta no trecho abaixo das junções (qualitativo somente), termina na costa demonstrativa e duas saídas esquemáticas, pequeno barco na água. Câmera acompanha em vista vertical e revela percurso, tags e legenda PT-BR separados; chave alto/baixo, indicação de mapa ilustrativo. Não implica que todos os rios vão ao mar.
 
## Testes locais
Adaptador integral conferido com source MIT pinado e guard intacto; 3003 verificações de altitude esquemática: cada percurso desce monotonicamente, mínimos positivos 0,000698 (principal), 0,000165 (afluente esquerdo), 0,000266 (direito) por amostra; junções exatas, costa em u=.707, câmera 576 finitas max3,668px, zoom 1–1,26. Seis stills locais verificados: capas de relevo, árvores de papel, curso e afluentes, close/foz, tags. 
 
## Execução proposta
Uma única execução autorizada CPU runner GitHub público padrão, branch isolada, draft separado do gatilho. Allowlist código/texto 11 arquivos, sem mídia/voz/música, MP4 somente artefato. Strict gate escala180×320 n=-50dB/d=.65 e blackdetect d=.15/pic_th=.98, 576f CFR 60/1, BT709, PTS/decode, recibo hash, proxy <5MB; QA visual real/arte humana pendente. Sem merge/publicação/agenda, falha bloqueia e não retentar sem aval.
