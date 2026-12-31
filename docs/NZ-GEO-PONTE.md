# Ponte Geo → motor original (provas em revisão)

## Como usar agora
A Geo não precisa instalar nem executar código de terceiros. Para cada prova inédita, ela escreve a peça JSON seguindo [o contrato e exemplos Toon-POV](NZ-DIRECAO-2D.md) e [torre.json](../engines/toon-pov/nz/torre.json). Envia a peça ao Nicolas/Dot, que valida a direção, confere se o conteúdo pode ficar no repositório público e cria o arquivo `engines/toon-pov/nz/<slug>.json` na branch `integration/nz-geo-bridge`. Só enviar JSON declarativo; nunca credenciais, gravações, código executável ou informação privada.

Após a peça estar presente, o operador confirma o pedido com [EXEMPLO.json](../geo/queue/EXEMPLO.json) como modelo:

```json
{"schema":1,"id":"geo-teste-01","motor":"toon-pov","peca":"torre","modo":"prova"}
```

Apenas o commit explícito em `geo/queue/request.json`, nessa branch específica, dispara o workflow de direção já existente pelo evento push. O arquivo EXEMPLO não dispara nada. Não requer merge na main, nova API paga ou login no ambiente da Geo. O operador precisa de acesso de escrita autorizado no GitHub; esta ponte não concede automaticamente credenciais à Geo. Um pedido por vez, identificador novo a cada pedido.

## Entrega e limites
O workflow confere o contrato, usa o pin/lockfile e renderer original, verifica frames e movimento e disponibiliza artifact com MP4 vertical nativo, proxy mudo 720×1280 de até 20 MB, folha, logs, fonte JSON e recibo do pedido com hash. O proxy é para revisão/dublagem, não substitui o master. Nenhuma postagem ou release automática.

Por segurança e custo, esta primeira rota aceita uma prova Toon-POV de até 30 s (900 frames) por pedido. O episódio ≥60 s, dublagem, QA artístico e aprovação final ainda exigem a evolução do contrato de produção. Roundfolk, Reel e demais motores serão conectados via suas próprias rotas quando validados. Não declarar a Geo autônoma até ela conseguir entregar uma peça nova e receber o render sem improvisar o motor.

Runner ubuntu-24.04 padrão do repositório público; nenhuma credencial particular, nova dependência, serviço pago ou instalação na máquina de Nicolas. O checkout tem permissão de leitura. O fluxo recebe uma peça por vez, usa as mesmas guardas do motor e não altera a main.

## Prova ponta a ponta — 31/12/2026
[Actions 52867986517](https://github.com/Nickgames09/nz-animation-render/actions/runs/52867986517) recebeu geo-smoke-20261231, validou e renderizou a peça existente torre no Toon-POV original. Sucesso em todas as etapas; 360 quadros nativos, 1080×1920, 30 fps, 12 s, 66 s de exportação. Master 22.541.274 bytes; proxy 720×1280, mesmo tempo/quadros, 2.854.513 bytes (mudo). ZIP 25.801.342 bytes, CRC íntegro e SHA-256 da peça confere com recibo. Sem alerta freeze/black, sem aprovação artística. Isto comprova a ponte intermediada, não autonomia direta da conta Geo nem episódio completo. Não repetir esta prova; o próximo pedido deve ser peça inédita escrita pela Geo.
