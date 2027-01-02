# Oficina NZ • revisão de 2 de janeiro

Esta revisão é aditiva sobre b168cfd. A produção diária, os gatilhos de Actions e os arquivos de mídia privados ficam fora da alteração. As amostras de fila são dados públicos preexistentes para regressão. O workflow em scripts/fixtures é apenas texto para teste.

## Operação local

Use Python 3.11+, Git, FFmpeg e ffprobe. O comando não instala dependências. Use saídas novas fora do checkout.

- `./nz catalogo` cruza os 83 IDs com os registros locais de origem. A conferência verifica formato de hash e referência de commit. Não baixa manifestos, não concede licenças e mantém a rotação bloqueada.
- `./nz montar --help` mostra como transformar a peça declarativa da Geo em pedido local. `./nz validar ARQUIVO` verifica o envelope e o histórico presente nesta cópia. A autenticação, o histórico remoto completo e a aprovação humana continuam separados.
- `./nz cena tools/nz-cena-office-candidate/requests/nz-cena-piloto-001.json /tmp/nz-preparo` prepara uma prova neutra de 240 quadros no motor de galeria. Não reenvie o ID de teste.
- `./nz conferir-cena PEDIDO ZIP COMMIT RUN PASTA` recompila a entrada, confere hashes, origem, recibo e gates do executor, decodifica e entrega vídeo, folhas, montagem e parecer. Obtenha commit e run da execução original confiável. O número do run é informativo e não é autenticado offline. O ZIP é o artefato original do executor, não o pacote de revisão.
- `./nz qa VIDEO PERFIL BRANCH COMMIT RUN PASTA` gera uma folha e recibo técnico local. Perfis proxy e master verticais a 30 fps, galeria a 60 fps e dark-h ou dark-v em Full HD. O teste Dark informa cor desconhecida. Não aprova voz, flashes, anatomia ou sincronismo.
- `./nz status RECIBO` e `./nz receber RECIBO PASTA` dependem de gh autenticado e de pedido já enviado à oficina existente. O envio público permanece fora do comando.

## Decisões e reversão

- #39 inclui logo e documentação. Comparar a versão review/nz-identity-docs-only-20270102 antes de incorporar, para evitar substituir documentação atual. Reverter só o commit de identidade.
- #23 agrupa motores e finalização. O caminho comum com as mudanças posteriores da main é NZ_STATE.md. Preservar o registro diário e revalidar scripts, licenças e rotas antes de integrar. Esta revisão traz o subconjunto utilizado pela oficina e pelo catálogo.
- #24 depende de #23. Os gatilhos apontam para branches específicas. Mudar a base por si só não transfere a fila. Evitar reimportar os mesmos arquivos após esta revisão. Validar peça inédita da Geo e áudio privado antes de qualquer migração.
- Para desfazer esta revisão, voltar à base anterior ou reverter seu único commit em uma branch de correção. Preservar histórico e arquivos.

## Testes

Rodar na raiz com Python 3.11 ou mais recente.

```sh
python3 -m unittest discover -s scripts
PYTHONPATH=tools/nz-cena-cli python3 -m unittest discover -s tools/nz-cena-cli/tests
PYTHONPATH=tools/nz-cena-office-candidate python3 -m unittest discover -s tools/nz-cena-office-candidate/tests
```

Não há liberação editorial. Geo revisa o arquivo por versão e quadro. Nicolas decide o modelo e a integração.
