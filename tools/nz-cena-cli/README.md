# NZ Cena — piloto de composição nativa

O comando prepara uma composição neutra de 4 s, 60 fps, com dois personagens, duas poses/gestos distintos, galeria e mesa-globo do motor Roblox nativo já existente. Serve para validar a biblioteca inicial, não para renderizar ou publicar episódios.

Dentro deste checkout de revisão:

```bash
python3 tools/nz-cena-cli/nz_cena.py catalogo
python3 tools/nz-cena-cli/nz_cena.py validar tools/nz-cena-cli/example-verificado.json --proof tools/nz-cena-props-proof --origem engines/claude-roblox-gallery
python3 tools/nz-cena-cli/nz_cena.py preparar tools/nz-cena-cli/example-verificado.json --proof tools/nz-cena-props-proof --origem engines/claude-roblox-gallery --saida /tmp/nz-cena-preparo-novo
```

A saída deve ser nova e externa ao Git. O recibo distingue o exemplo de referência das novas combinações. As novas combinações ainda exigem prova nativa própria e revisão artística; não há render, upload, agendamento nem publicação no comando. O motor e o renderizador original permanecem intactos. A oficina ativa não recebe esta entrada nesta revisão.

Testes: `PYTHONPATH=tools/nz-cena-cli python3 -m unittest discover -s tools/nz-cena-cli/tests -v`.
