# Ponte de avaliação cartoon-3d-short

**Pendente de render CI e parecer artístico.** Este é um diagnóstico não comercial para verificar viabilidade da ponte. Não é homologação, episódio, rotina de produção, nem vídeo novo.

## Origem e licença
- Referência da skill `fahniazz/shorts-studio-skills` no PIN `63b9d9f9f1d3b43b1cd6a882bb12efff76cc15ee`: `skills/cartoon-3d-short/LICENSE` é MIT (hash 0c88b6c1afe23ba94a2326eb289868fa4bb24edfd6994ad0c6bb7f2f2ed517e2). É uma metodologia e templates; o render existente da NZ é Three.js + Remotion, não uma nova engine da skill.
- Composição histórica NZ `2026-12-30/17h-dormem-impossivel/piece` de RANKING3, maquete procedural, arquivo existente no repositório. O adaptador confere hashes dos nove arquivos conhecidos, copia somente esse código/configuração e o timing já público, não executa/modifica código recebido da Geo, não copia pasta de áudio nem assets privados. O renderer original `scripts/render.mjs` continua usando bundle + selectComposition + renderMedia; só acrescentamos opções oficiais de browser local, mudo e cor BT.709. Não altera a arte original.
- Remotion **4.0.290** tem licença própria, não MIT. O `LICENSE.md` da distribuição npm examinada (SHA-256 8b9c0cfdd4f9b3082fc506b4ba05a1e54f78c3fb439c40f995fa15e0d3370cdf) permite avaliação gratuita antes do uso comercial e condições de Free License. A [FAQ oficial](https://www.remotion.dev/docs/license/faq) e os [termos atuais](https://www.remotion.dev/docs/terms) confirmam avaliação sem uso comercial. A avaliação não é permissão para operação contínua: a elegibilidade real NZ (em particular número de pessoas/funcionários conforme termos aplicáveis) não foi confirmada. Não comprar licença, não habilitar produção/rotina sem confirmação de elegibilidade pelo Nicolas ou licença apropriada. O workflow é fechado ao primeiro diagnóstico e não aceita novas solicitações automáticas.
- Dependências exatas do projeto preservadas; lockfile npm v3 novo e verificado (SHA-256 37a821327f28a2dcfcbafa8b954d40fb75aa18a705a307db89fef3a6c6825aa1). npm ci sem scripts de instalação, registry público e integridades fixadas. A licença efetiva instalada é verificada antes de renderizar e vai para o artefato.
 
## Avaliação técnica local (o que foi verificado)
Node 24.24.0, Chromium headless existente 156.0.8078.159, Remotion 4.0.290, Three 0.170.0. A instalação local npm ci --ignore-scripts passou (201 pacotes da árvore de 231 descritos, incluindo opcionais de plataforma); typecheck passou. O bundle foi construído. A chamada selectComposition do renderer falhou no ambiente sandbox local porque `os.networkInterfaces()` acionou `uv_interface_addresses` com erro de permissão (ERR_SYSTEM_ERROR/EPERM). Não se alterou o SDK ou contornou a restrição, nenhum MP4 novo foi gerado, e não existe QA de imagem aprovado por esta ponte. A avaliação no runner Ubuntu padrão será o próximo teste, uma única vez.

## Contrato da prova (não homologação)
Peça em `engines/cartoon/dormem-regressao.json`:
```json
{"schema":1,"motor":"cartoon-3d-short","tipo":"prova","perfil":"dormem-impossivel","janela":[0,30],"escala":0.5,"licenca":"avaliacao"}
```
Janela de frames absolutos da composição existente (fim exclusivo); o validador conhece janelas de 15–60 quadros (0,5–2s), no intervalo original 0–1073 e meia escala. **Além disso, a licença não confirmada bloqueia qualquer pedido diferente do único diagnóstico fixado acima.** Não aceita código, props arbitrárias, URL, caminho, voz, roteiro, estilo, outro perfil ou publicação. Não considera mudar a janela como originalidade.
 
Pedido em `geo/queue/cartoon.json`:
```json
{"schema":1,"id":"geo-cartoon-dormem-avaliacao-01","motor":"cartoon-3d-short","peca":"dormem-regressao","modo":"prova"}
```
O workflow **NZ Geo cartoon-3d-short — avaliação não comercial** dispara somente por push desta fila na branch `integration/nz-geo-bridge`. A criação inicial da fila é o gatilho; não repetir o pedido nem usar para calendário de vídeos. Valida a fila antes de instalar dependências, confere o PIN e a fonte, testa o contrato, instala o lockfile, confere licença, typecheck, executa o renderer com Chrome já existente (sem instalar programas/browser por conta própria). Falhas geram recibo bloqueado quando a preparação foi concluída. O GitHub Actions histórico usava esta composição. A primeira execução de avaliação (52894344677) falhou no preflight antes de chegar a instalar dependências ou renderizar. Uma única correção de pré-requisito permite ffmpeg no runner efêmero e repete o mesmo ID de avaliação, mantendo a proibição de produção/novos pedidos. Chrome deve existir no runner; não instalar programas no computador do usuário.
 
Artefato temporário `nz-cartoon-avaliacao-nao-comercial`: MP4 mudo 540×960 (não é master Full HD e não há upscale), folha, recibo de hash/duração/quadros/colorimetria/congelamento, licença MIT da referência e licença Remotion instalada. O QA técnico só pode passar se o vídeo real existir e der 30 quadros a 30fps/H264/BT.709 sem áudio nem pausa detectada ≥0,75s. O QA artístico permanece PENDENTE; `originalidade:false`, `publicacao:false`. O novo tema de curiosidade exige um briefing original da Geo, mais direção/ativos revisados e licença de uso confirmada antes de liberar uma fila de produção.
