# Oficina da Geo

A fila pública de revisão fica na branch [integration/nz-geo-oficina](https://github.com/Nickgames09/nz-animation-render/tree/integration/nz-geo-oficina). O envio adiciona um único JSON em `geo/gateway/inbox/`. Vozes, arquivos pessoais, credenciais e instruções privadas ficam fora do repositório. O vídeo de revisão sai mudo. Arte, licenças, dublagem e aceite do Nicolas continuam pendentes.

## Preparar um pedido

O modo terminal é opcional: use Python 3.11 ou superior, Git e um checkout limpo da branch da fila. Para o acesso remoto pelo terminal, use a sessão autorizada do GitHub CLI (`gh`). Guarde arquivos de trabalho e downloads em uma pasta privada fora do checkout. Os exemplos usam `../revisao`. Rode na raiz do projeto.

| Motor | Operação disponível |
| --- | --- |
| Toon-POV | Validar, conferir no motor com `check` ou renderizar |
| Roundfolk e Corpo por Dentro | Validar ou renderizar uma prova |
| Papel/Lua | Validar o roteiro. Gerar um piloto de um plano elegível da peça já registrada |
| PS1 e Roblox | Validar a proposta. O render desses pilotos tem rota própria |
| Bar Race, Line Graph, Timeline Rail, Versus, Code Live Split, Kinetic Black, Map Route e Logo Reveal | Validar, usar `check` ou renderizar uma prova (Map Route e Logo Reveal candidatos nesta revisão) |

Para uma peça nova, use o formato do motor, um ID inédito e um nome de peça exclusivo. O comando abaixo só cria o pedido local.

```bash
mkdir -p ../revisao
python3 -B scripts/nz_geo_oficina.py montar ../revisao/peca.json --id "$ID" --slug "$PECA" --operacao validar --saida ../revisao/pedido.json
python3 -B scripts/nz_geo_oficina.py enviar ../revisao/pedido.json
```

Confira o conteúdo exato do JSON que ficará público. Na operação `validar`, espere o kit de edição sem MP4. O estado `blocked_adapter` indica que a proposta textual ainda depende de um adaptador. Para uma peça validada, use `continuar` com o ID da validação e um novo ID. Ele conserva a direção original. Atualize a cópia da fila antes de continuar.

### Próximo piloto independente da Geo

O plano 2 de Lua tem 121 quadros a 30 fps. Ele vai do quadro 194 ao 314 da peça, com início local em zero. Antes de usar este exemplo, verifique se o pedido já entrou na fila. Os planos 1 e 4 têm provas anteriores.

```bash
python3 -B scripts/nz_geo_oficina.py continuar geo-lua-intake-01 --id geo-lua-pilot-02 --operacao piloto --plano 2 --saida ../revisao/lua-p02.json
python3 -B scripts/nz_geo_oficina.py enviar ../revisao/lua-p02.json
```

Ambos os comandos ficam no computador. Para um envio público autorizado, escolha **um** caminho.

- No GitHub, adicione o arquivo com o nome exato `geo/gateway/inbox/geo-lua-pilot-02.json` em um commit exclusivo na branch da fila. Guarde os 40 caracteres do commit.
- Pelo terminal, no checkout atualizado da fila, use o comando explícito abaixo. Ele cria o recibo privado antes de avançar a branch e recusa sobrescrita.

```bash
python3 -B scripts/nz_geo_oficina.py enviar ../revisao/lua-p02.json --confirmar-publico --recibo ../revisao/recibo.json
```

## Consultar ou recuperar um envio

Nesta revisão do cliente, `recuperar` consulta o commit original, a execução da oficina e o conteúdo enviado. Em uma continuação, lê a peça no commit anterior ao envio. Use apenas se faltou o recibo local. O comando só faz leituras no GitHub e cria um arquivo local novo. É possível recuperá-lo mesmo que o render falhe.

```bash
python3 -B scripts/nz_geo_oficina.py recuperar "$COMMIT" --recibo ../revisao/recibo.json
python3 -B scripts/nz_geo_oficina.py status ../revisao/recibo.json
```

Se o status indicar `aguardando_registro`, consulte o commit em [Actions](https://github.com/Nickgames09/nz-animation-render/actions) e aguarde o registro. Em caso de falha, preserve o diagnóstico e o ID. Evite reenviar o pedido. A recuperação exige uma execução original identificável, no fluxo da oficina, com um único JSON novo.

Após o sucesso da primeira tentativa, escolha uma das formas de recebimento.

```bash
# Download e conferência em uma pasta nova
python3 -B scripts/nz_geo_oficina.py receber ../revisao/recibo.json ../revisao/entrega

# Conferência sem rede de um ZIP já extraído na pasta que contém receipt.json
python3 -B scripts/nz_geo_oficina.py conferir ../revisao/recibo.json ../revisao/entrega
```

Para Corpo por Dentro, a pasta do ZIP manual é `out/`. Para Roundfolk, use o artefato de revisão com o vídeo final. Nos demais casos, procure `nz-geo-gateway-receipt-<run>-1`. O download expira de acordo com a retenção do Actions. Recuperar um recibo não restaura arquivos expirados.

Confira a cópia original antes de editar. O cliente confere o pedido e o commit, os hashes dos arquivos, a grade, as legendas previstas e a ficha pendente. Em uma cópia separada, use `edicao/montagem.json` para sincronizar a voz, `guia.srt` quando existir e `parecer.json` para registrar a revisão. Revise legendas já gravadas no vídeo antes de aplicar outra camada. A conferência local pressupõe que o recibo privado e o pacote venham da origem correta. Ela não substitui a revisão visual nem autentica terceiros.

## Prova técnica de 1º de janeiro de 2027

[Validação](https://github.com/Nickgames09/nz-animation-render/actions/runs/53155545244) e [continuação com render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53155679163) do Kinetic Black. O Codex usou dados sintéticos. A segunda execução preservou a peça, produziu 540 quadros únicos em 9 s a 60 fps e entregou três cortes. O envio independente da Geo ainda precisa de um pedido dela.

## Entrada e catálogo sem terminal

Esta é uma revisão candidata, não altera a oficina em uso. A Geo pode escrever seu próprio JSON schema 3 direto pela interface web do GitHub, sem Python, gh ou instalação. Confira antes o ID e o arquivo, depois adicione apenas `geo/gateway/inbox/<id>.json` à branch de produção de revisão com um único commit. A interface Actions mostra o run associado ao commit; baixe o ZIP do recibo e confira localmente antes de editar. Nunca envie voz ou arquivo privado ao Git público. Se não houver permissão de escrita, registre a mensagem de erro, sem credencial. 

[Mapa de encaminhamento dos 83 estilos](NZ-GEO-ESTILOS-ROTEAMENTO.md): separar disponibilidade de prova, adaptação declarativa e render de episódio. Não executar templates arbitrários nem marcar estilo disponível enquanto seu contrato de entrada e prova nativa não passarem.

### Logo Reveal (candidato)

Entrada fechada `reel-skills-logo-reveal`: 540 quadros a 60 FPS (9s), emblema fictício, formas `petala`/`compacta`, paletas `oceano`/`aurora`/`ambar`, número inteiro 1–99 exceto 4. Escolher nova combinação forma/paleta; mudar número apenas não conta como originalidade. Não enviar logomarca de terceiro, textos livres, imagens, URLs, áudio ou arquivos privados. A rota específica usa o Canvas original, não o renderer padrão de 576 quadros. Validar primeiro, continuar pelo schema 3 e receber recibo/MP4 mudo com QA. Nada habilitado na oficina atual até revisão Geo e aceite de Nicolas.

### Três rotas de prova em avaliação (não liberadas na oficina ativa)

| Motor | Entrada fechada, sem texto/asset privado | Duração |
| --- | --- | --- |
| `reel-skills-stat-reveal` | tema `agrupamento-ilustrativo`, quatro grupos inteiros de 3–6 em ordem crescente (não todos 6) | 9,6 s / 576 quadros |
| `reel-skills-kinetic-quote` | tema `tipografia-autoral`, preset `linha` ou `ponto` | 9,6 s / 576 quadros |
| `reel-skills-ascii-art` | tema `ave-vale-ficticio`, inicio_x 165–180, fim_x 540–555, altura_voo 235–260, exceto a combinação histórica 165/555/260 | 9 s / 540 quadros |

Todas: schema 2, modo/tipo prova, fps 60, destino github-public-review, SHA256 canônico e operações explícitas validar/check/render. Provas locais e verificação de geometria não equivalem a exportação; navegador, determinismo, fontes originais e QA pós-exportação são gates independentes. Sem episódios, sem voz embutida, sem merge, sem publicação automática. Ativação somente após provas reais e QA artístico.
