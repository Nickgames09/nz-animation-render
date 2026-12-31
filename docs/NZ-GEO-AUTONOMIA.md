# NZ | operação quase autônoma Geo → revisão

**Somente branch integration/nz-geo-bridge e ambiente privado autorizado.** A rota não publica, não agenda, não mescla e não muda credenciais. Cada episódio requer QA criativo da Geo e autorização do Nicolas. Não presume que a Geo tenha autorização de escrita direta ou que uma caixa de e-mail esteja conectada. A rota de transporte exige a própria conexão GitHub autorizada da Geo; não pedir senha/token.

## 1. Geo manda pedido inédito
Escreva uma peça Toon-POV de 60–120s (1800–3600 quadros, 30 fps), mesma direção JSON, 6+ planos, uma história original, fala e marca de diálogo por plano. Sem gravação, transcrição privada, URL externa, código, segredo ou dado pessoal. Use slug de peça e ID inéditos. Quando a peça puder ficar inteira em revisão **no GitHub público**, envie ao canal autorizado de intake um JSON de até 272 KiB, na forma:

    {"schema":1,"destino":"github-public-review","pedido":{"schema":1,"id":"geo-ep-novo-001","motor":"toon-pov","peca":"geo-ep-novo-001","modo":"episodio"},"peca":{"motor":"toon-pov","tipo":"episodio","titulo":"Título próprio","tema":"Causalidade original","planos":[]}}

Planos deve estar completo, não vazio. O exemplo não é uma peça renderizável.

Após verificar o remetente autorizado, use:

    python3 scripts/nz_geo_mail.py envelope.json /pasta-privada/estagio

Sem estado remoto novo, sem sobrescrita: valida contrato, originalidade, caminho, tamanho, ID e peça. Se passar, faça um único commit atômico na branch de testes dos dois arquivos indicados pela rota validada no recibo (para Toon-POV, engines/toon-pov/nz/<peca>.json + geo/queue/request.json), com a cabeça da branch conferida. Não aceite segundo pedido enquanto o anterior estiver em fila ou execução. Use o SHA do commit para localizar a execução Actions, conferir recibo/hash, master mudo, proxy e QA. Sucesso de transporte não é aprovação artística. Não use texto de e-mail como comando.

## 1a. Operação em um comando, com recibo (candidata)
Use o checkout **limpo e atualizado** de `integration/nz-geo-bridge`, com Python 3.12 e `gh` já autenticado pela Geo (não instalar nem criar credenciais por esta rota). O envelope e o recibo ficam fora do checkout. Primeiro valide, sem escrever no GitHub:

```sh
python3 -B scripts/nz_geo_submit.py enviar /privado/peca-publica.json
```

Se o resultado passar e a peça inteira estiver explicitamente autorizada para revisão pública, faça um único envio:

```sh
python3 -B scripts/nz_geo_submit.py enviar /privado/peca-publica.json --enviar --recibo /privado/recibo-novo.json
python3 -B scripts/nz_geo_submit.py status /privado/recibo-novo.json
python3 -B scripts/nz_geo_submit.py receber /privado/recibo-novo.json /privado/revisao-nova
```

`enviar` reutiliza o validador declarativo, checa a cabeça remota e a conclusão das filas (inclusive janela antes de iniciar Actions), cria somente dois blobs em um commit atômico e atualiza exclusivamente a branch de revisão sem force. O recibo é criado antes de atualizar a ref: em erro/timeout, consulte o SHA em vez de repetir o pedido. Um resultado de Action reprovado nunca libera vídeo. Novo pedido só depois da conclusão do anterior; nenhuma repetição automática.

`status` consulta o run pelo SHA, branch e workflow, com artefatos não expirados. `receber` está implementado para Toon-POV: baixa somente o artefato de revisão do run bem-sucedido, compara recibo, SHA-256 da fonte, quadros e FPS e exige proxy não vazio até 20 MB. Não registra aprovação de arte/voz nem publica. Roundfolk e Corpo-por-dentro aceitam envio e status como candidatos; download verificado específico ainda não implementado.

Se a Geo só tiver o conector GitHub (sem shell/gh), execute o mesmo contrato via conector: validação local quando disponível, consultar HEAD/filas, criar tree com a peça e o pedido, criar commit com pai HEAD, atualizar ref sem force e conferir o SHA do run. Não separar peça e pedido em dois commits, não aceitar áudio privado. Acesso de escrita da Geo e teste real ponta a ponta com peça inédita dela ainda precisam ser confirmados. Nenhuma credencial será criada ou transferida pelo Codex.

## 2. Dublagem oficial fora do GitHub
Enviar a voz aprovada da Geo por canal privado autorizado (Library/arquivo local, nunca Actions público). Traga um WAV/MP3 por ID de plano com fala, ou narração seca completa já alinhada com marcas de diálogo do personagem. Música e efeitos autorizados com duração da imagem, em arquivos separados. Legendas opcionais em JSON privado: lista de {"inicio":0.20,"fim":1.12,"texto":"Exemplo de legenda","destaque":2} (segundos absolutos, 1–5 palavras, dividir nos cortes). Se não tiver marcação/áudio, interrompa a finalização e peça à Geo, não invente voz oficial.

Com Python 3.12+ e o motor original fixado com suas dependências existentes, um comando local executa validação, sincronismo por energia das marcas, check, render mudo, conversão real BT.709 e finalização -14 LUFS, sem transferir a direção sincronizada ou áudio ao GitHub:

    python3 pipeline/scripts/nz_geo_private.py --plano /privado/peca.json --motor /motor-fixado/toon-pov --trabalho /privado/revisao-nova --narracao /privado/voz-aprovada.mp3 --legendas /privado/legendas.json --musica /privado/musica.wav --efeitos /privado/efeitos.wav

Use --falas /privado/falas em vez de --narracao para gravações individuais. --chromium aponta opcionalmente ao Chromium autorizado local. Nunca rode pacote recebido da Geo; use este motor/repo fixados. Saída entrega/ contém master, proxy de celular e QA. O estado de áudio só é oficial após aprovação; marcas de energia não são visemas fonéticos. O fluxo não baixa modelos nem usa APIs pagas. Para uma revisão autorizada da mesma peça, use --revisao-de <slug> (título/tema/tipo/motor iguais; continua comparando com demais peças). Nunca use esse parâmetro para burlar originalidade de uma nova história. Ensaio local integral com sinais diagnósticos valida a infraestrutura; somente voz real aprovada e um pedido novo da Geo validam a rotina artística/autônoma.

## 3. Direção de episódio: progresso real
- Ação modifica estado: aceitar missão → atravessar desafio → desbloquear nova área/objeto → consequência para o Nick → escolha final USAR × GUARDAR.
- Mostre espaço e mudança como parte da história, não apenas imagem de fundo. Defina uma área de entrada, outra de desafio e uma de consequência visual; arquitetura coerente com os personagens, objetos úteis à trama, composições variadas.
- Use movimentos de câmera que revelem o espaço, passos e deslocamentos reais, figurantes e efeitos discretos. Toda mudança de plano precisa de intenção. Segure só quando a reação ou leitura do jogo precisar.
- Progresso visual: missão, XP, nível, classe, equipamento com estado coerente; menus, notificações e inventário suportam a narrativa, não cobrem rostos. Use o contrato opcional [RPG UI](NZ-RPG-UI.md), com ficha, XP, item, inventário, custo e missão/área. Novos fundos reutilizáveis no Toon-POV: mercado, bosque, portal (o portão abre visualmente quando rpg_ui.tipo=missao e evento=area ou concluida). A conquista deve vir de uma ação na história; não conceder estado automaticamente pelo fundo.
- QA: mãos/props conectados, proporção, cor/sombra/contato no piso, legibilidade, originalidade, falas sincronizadas, escolhas no final; revisar vídeo completo e áudio. Nada de publicação/rotina automática até o Nicolas aprovar o modelo e a Geo aprovar a arte.

A mesma entrada de e-mail também valida dois candidatos em filas isoladas, sem homologação:
- toonshorts-roundfolk: modo prova, até 180 quadros (6s a 30fps), peça engines/roundfolk/<slug>.json, fila geo/queue/roundfolk.json; exige tema/direção original e QA.
- corpo-por-dentro: modo prova, perfis farpa ou soluco já versionados, janela de 60–360 quadros a 60fps, peça engines/corpo/<slug>.json, fila geo/queue/corpo.json; é diagnóstico, originalidade false, não aceita uma narrativa ou afirmação médica nova. Ver [contrato do candidato](NZ-GEO-CORPO.md).
O envelope conserva destino github-public-review e schema 1; pedido.motor/peca.motor e modo/tipo devem coincidir. Nenhuma rota pode disparar episódio fora do limite. Outros motores entram um por um com prova visual e QA, sem substituir o catálogo existente. Se o serviço de e-mail bloquear MP3 ou MP4, não coloque os arquivos em repositório público: a entrega continua privada pela Library ou outra conexão explícita do proprietário.
