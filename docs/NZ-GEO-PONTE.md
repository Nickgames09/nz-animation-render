# Ponte Geo → fábrica NZ (revisão, nunca publicação)

## Acesso e operação direta
A Geo usa o conector GitHub ou navegador autorizado na Muse; se necessário Nicolas autoriza uma vez pela interface segura da Muse. Não enviar senha, token nem gravações no chat/GitHub. Somente o repositório `Nickgames09/nz-animation-render` e a branch `integration/nz-geo-bridge`. A conexão exige permissão de escrita da conta na branch e leitura dos Actions; não concedemos credenciais pela ponte. Um token de repositório não limita sozinho a escrita por branch: mantenha a main protegida e restrinja o conector às operações abaixo; não alterar regras da conta automaticamente.

1. Leia [contrato de direção](NZ-DIRECAO-2D.md), `engines/toon-pov/nz/` e histórico. Crie um JSON de direção original (sem áudio, segredos, executáveis), com `tipo: "episodio"` para 60–120s, ou `tipo: "prova"` para até 30s. Use 30 fps.
2. Salve `engines/toon-pov/nz/<slug>.json` na branch de testes. O endpoint GitHub Contents API aceita GET e PUT com ref/branch, conteúdo Base64 e SHA anterior (se atualizar). Não usar a branch padrão.
3. Atualize `geo/queue/request.json` após existir a peça:
   `{"schema":1,"id":"geo-episodio-001","motor":"toon-pov","peca":"<slug>","modo":"episodio"}`.
   Troque o ID a cada pedido, aguarde o render anterior. Apenas push nesse arquivo, nessa branch, dispara o Actions.
4. Abra a execução correspondente ao commit e baixe os artifacts de master e revisão. O recibo contém SHA-256 exato da peça, quadros e estado de áudio. O master corrigido é Full HD BT.709; o proxy 720p cabe no limite de envio, sem voz. QA artístico continua pendente.
5. Para dublagem original por CPU, atualize `geo/voice/request.json`: copiar schema do pedido atual, descrever personagens fictícios, falas e tempos em quadros. O workflow separado usa Chatterbox PT-BR oficial + Qwen3 VoiceDesign; não recebe referência humana. Áudios sintéticos em artefatos temporários de 3 dias, nunca commitados. **Artefatos do repo público podem ser acessíveis a usuários GitHub: não envie voz privada da Geo nem dados pessoais.** Os modelos oficiais ficam em cache; tempo de síntese/RTF por fala é medido. A descrição funciona como design de voz no Qwen; Chatterbox oferece voz base e modulação expressiva, não dois timbres garantidos. Fazer QA auditivo de identidade, sotaque e duração.
6. Após Nicolas escolher as vozes, baixar a pasta de WAVs, música própria/licenciada e efeitos sincronizados. Fora do checkout, executar:
   `python3 pipeline/scripts/nz_geo_voice.py preparar direcao.json /pasta-privada/falas /pasta-privada/sync`.
   Regravar **somente** `direcao-sync.json` no mesmo caminho da peça (conteúdo exato, com autorização de Nicolas); atualizar o pedido para renderizar marcas de boca reais. Pista seca, recibo privado, gravações e fontes de áudio nunca entram no Git. Marcas de energia não equivalem a visemas fonéticos.
7. Com master mudo BT.709 e recibo do Actions correspondentes à direção sincronizada, finalizar localmente:
   `python3 pipeline/scripts/nz_geo_voice.py finalizar /pasta-privada/sync master.mp4 geo-receipt.json musica.wav efeitos.wav /pasta-privada/entrega`.
   Música atenuada 18 dB abaixo da voz, efeitos 10 dB abaixo, ducking e -14 LUFS com pico ≤-1 dBTP medidos; bloqueia discrepância de hash, áudio e QA. Nada de música sem direitos.

## Regras
Somente runner CPU padrão do repositório público; nenhuma API de inferência paga. QA de originalidade compara todas as peças declarativas existentes e referências, sem substituir revisão criativa. Revisão técnica não autoriza publicar, agendar ou mesclar. Novos motores entram somente após prova visual aprovada individualmente: Roundfolk (rota existente), corpo-por-dentro, cartoon-3d e demais catálogo ainda não homologados nesta ponte.

## Evidência anterior
- [Actions 52867986517](https://github.com/Nickgames09/nz-animation-render/actions/runs/52867986517): torre 12s, 360 frames, 66s, prova de transporte.
- [Actions 52873510730](https://github.com/Nickgames09/nz-animation-render/actions/runs/52873510730): primeira peça inédita da Geo, sino-v2, 22,2s, 666 frames, 128s de exportação, QA técnico passou. Dot intermediou a escrita. Original sem voz e matriz bt470bg.
- Ep. 1: A classe que ninguém vê, 79s/2370 quadros/18 planos, 17 falas. Direção local validada, ajustes visuais sem alterar história e falas. Execução, escolha de vozes, mix e QA artístico ainda pendentes.

## Validação sem exportar novamente
Para corrigir um defeito de enquadramento/pegada antes de gastar tempo re-renderizando, envie o mesmo schema de pedido a geo/queue/check.json, com ID novo. Não altere request.json no mesmo commit. O Actions prepara o motor e roda check nativo, entrega o log e o recibo, sem MP4 novo. Só reexportar quando os testes e as vozes escolhidas estiverem prontos.

## Revisão de voz — decisão do Nicolas/Geo
Qwen rejeitado pelo sotaque e timbre. O primeiro Chatterbox usou a mesma base para ambos e não serve como voz oficial. Novo schema 2: referências sintéticas distintas Nick (Kokoro pm_alex) e Mira (Kokoro pf_dora), geradas no runner por modelos/presets licenciados Apache-2.0; Chatterbox pt-BR MIT condiciona nelas, registra hash de cada referência e embedding para confirmar que são distintos. Não aceita URL ou arquivo de voz humana. As duas intensidades (.35/.85) reutilizam as referências e seeds por fala; os 34 WAVs e tempos ficam em artefato temporário, nunca em commit. As referências são candidatas sintéticas, não vozes oficiais; Geo compara com as próprias vozes e Nicolas escolhe pelo ouvido.

## Roundfolk: candidato separado, somente revisão
A mesma estrutura de pedido agora pode entrar na fila exclusiva `geo/queue/roundfolk.json`, com motor `toonshorts-roundfolk`, modo `prova`, peça `engines/roundfolk/<slug>.json`. O PIN, rig, patch, preparação de palco e divisão/junção de quadros existentes são preservados. A prova está limitada a 180 quadros (6s) até validar rendimento e arte. O push usa três runners CPU padrão, sem recodificar na reunião, e entrega recibo/hash, master/proxy e QA. Uma prova de regressão do palco existente não é novo episódio nem homologação. Geo e Nicolas devem aprovar visualmente uma direção inédita antes de promover este estilo; corpo-por-dentro, cartoon-3d e demais rotas permanecem por validar.
