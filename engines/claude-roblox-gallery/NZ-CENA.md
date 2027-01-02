# NZ Cena — primeira biblioteca candidata
O comando único terá um despachante de estilos: JSON declarativo → compilador do motor original → render → montagem privada de voz/legenda → QA técnico e artístico → aceite. Não substitui nenhum motor.
## Primeira implementação (Roblox nativo)
Apenas dois modelos base (moletom-azul e bob-verde), galeria-bairro, dois lugares fixos e quatro gestos: respirar, observar, reacao, apontar. Os três arquivos fonte são verificados por SHA-256 a partir do V4; mesmos construtores e kit nativos com licença original, sem as falas ou sequência da história anterior.
```sh
python3 nz_cena.py validar example.json
python3 nz_cena.py preparar example.json --saida ./prepared
```
O compilador aceita 4 a 12 segundos, 60 FPS. Ele gera os arquivos de cena e recibo. PREPARADO não equivale a RENDERIZADO; requer kit cromium/three já fixado e a prova do runner. Nunca usar este JSON de teste como episódio.
## Metas seguintes
- Biblioteca inicial: 6 cenários, 10 ações e 5 espécies animais, provados individualmente nos motores existentes; IDs fechados, compatibilidade de rig, contato e oclusão. Sem cadastrar como disponível antes de validar.
- Formatos SE_VOCE, X_VS_Y, ANIMAL_ACAO, RANKING3, série e comédia; Geo escreve roteiro original. 6 planos ou mais, título/voto/metadados, validação de gancho, payoff, legendas seguras.
- Exportação final somente após material privado aprovado: 1080x1920 H.264 BT.709 CRF16–18, AAC 48 kHz, ~-14 LUFS, faststart, capa/legenda. A prova visual é 720x1280 muda. Nada de trilha/voz no Git público.
- QA técnico e artístico bloqueiam publicação; 8/10 e nenhum zero; não agendar, ativar ou mesclar sem aceite.
