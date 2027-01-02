# Procedência do catálogo NZ

A execução [52815348446](https://github.com/Nickgames09/nz-animation-render/actions/runs/52815348446) leu os arquivos de definição nos sete repositórios fixados, sem carregar os programas externos. SHA-256 do ZIP original ad40b03003499191e32ebb33effa6ad3d0b8a2b4b2d7462fc587b56aba55746c. A coluna sha256 de NZ-ORIGENS.tsv identifica o conteúdo de cada manifesto. A coluna exemplo_git identifica o blob de cada story.js de referência para evitar reutilizá-lo como roteiro.

- 115 IDs, 114 caminhos distintos. zach-3d-films e zach-d-films são aliases no mesmo arquivo.
- 83 IDs de estilos e 32 apoios. Os 66 pacotes Reel têm família e identificador conferidos no pack.json e arquivo de exemplo localizado.
- A ferramenta effects é de uso não comercial. Consulta preservada, seleção comercial bloqueada pelo CLI. Para o acabamento de vídeo use o finalizador próprio da NZ.
- Licença do código, dos recursos e das dependências devem ser verificadas separadamente. Remotion e ativos de terceiros pendentes. Nenhum manifesto representa instalação na Geo, prova visual ou aprovação.

Para consultar um ID, execute `python scripts/nz-engine-manager.py selecionar --estilo reel-skills-cut-paper`. A seção manifesto contém o link fixado por commit inclusive para ferramentas de apoio. O código de saída 2 indica que a execução continua bloqueada. Para renovar a evidência, execute o workflow manual NZ de manifestos e, após conferir o artifact, rode `python scripts/nz-origens.py --indexar origens.json docs/NZ-ORIGENS.tsv`. Revise as diferenças antes de atualizar. Não altere pins para contornar falhas.
