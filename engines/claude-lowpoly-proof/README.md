# NZ — teste isolado do estilo procedural low-poly (#3)
Aproveita a técnica de `skills/low-poly/template.html` de Claude Animation Skills de Artem Novitckii, licença MIT, commit e225238a715e5533c0c8f1579eb159a2b849760a. Shader snap/dither e WebGL/Three.js já existentes; cena, robô, antena, cenário e história escritos originalmente para NZ. Não reutiliza o cachorro/trem ou outros assets da referência.

A prova silenciosa de 8s é revisão técnica/artística, não episódio aprovado. Não integra nem altera qualquer engine oficial, não toca filas, main ou publicação. Sem I2V, Wan, mídia de terceiros ou APIs pagas. Dependências de projeto restauradas com o lock do upstream, scripts de instalação bloqueados, Chrome fornecido pelo runner. Sem execução do setup.sh. A saída é um MP4 1080×1920/30fps BT.709 e proxy, ambos mudos. Arte requer QA humano.

Comandos: `npm ci --ignore-scripts --no-audit --no-fund`, `node --test timeline.test.mjs`, `CHROME=/caminho/do/chrome-existente node render.mjs out`. A prova não promete suporte autônomo para roteiros de 60s ainda.
