# Correio da Lua

Prova de recorte de papel em revisão. Uma carta perdida vira uma ave e enfrenta a chuva até chegar à Lua. O gesto final é a resposta do destinatário. A referência de foguete foi excluída pelo adaptador. Esta prova não substitui o Nick 2D e não é um vídeo de grade.

## Como a Geo reutiliza

No PR de procedência, a ficha reel-skills-cut-paper em docs/NZ-ORIGENS.tsv fixa o commit, o manifesto e o blob do exemplo. Este adaptador verifica os três antes de usar o kit e suas rotinas de recorte, fibras, nuvens e sombras. Mantém a licença no clone temporário e desliga sons da demonstração. Nenhum áudio privado entra no repositório.

1. Copie engines/reel/correio.json para uma peça de prova. Defina tema, ações, duração em quadros, texto, destaque e fundo. Para outra história, escreva uma função de movimento por novo ID em papel.js. Os gestos e a câmera dessa prova ficam no JavaScript. Mudar só o texto e os IDs não cria outra direção de cena.
2. Rode `python3 engines/reel/test_papel.py` e `python3 pipeline/scripts/nz_originalidade.py engines/reel/correio.json`. Inclua os JSONs privados anteriores como argumentos na conferência local. A verificação de rótulos não comprova ineditismo. Revise o histórico da Geo e a narrativa visual.
3. O workflow manual de recorte usa somente GitHub Actions, sem serviços pagos. A entrada peca corresponde ao nome do JSON sem extensão. O menu de despacho depende do workflow na branch padrão. Até a integração, consulte a execução de revisão. O kit original precisa estar disponível. Um erro de pin ou de API bloqueia a prova.
4. Confira os movimentos, sombras, transições rasgadas, contraste e legenda no celular. A cadência de recorte foi ajustada para doze poses por segundo dentro do arquivo de 30 fps. No kit, o espaço entre palavras usa pixels de cena. A primeira prova tratava o valor como fração da fonte. A revisão usa 15 pixels.
5. Para o teste sem áudio use `python3 pipeline/scripts/nz_acabamento.py correio.mp4 --perfil papel --estilo reel-skills-cut-paper --prova-muda --saida revisao`. O resultado técnico esperado é REVISAR por falta de áudio no master e no proxy. A produção requer direitos, som da Geo, QA completo e aprovação.

## Evidência

[Execução 52859054500](https://github.com/Nickgames09/nz-animation-render/actions/runs/52859054500) em 14184fc, 303 s de render no kit. Seis planos, 8,4 s e 252 quadros 1080 × 1920. ZIP de origem com SHA-256 4992b61b85e485d84b0406ac06b168fe4ef207a31636fe347c54fe1d2265e2df. Controle local sem alerta de preto ou congelamento prolongado. Revisão das bordas e da passagem pássaro–envelope ainda necessária. A prova vale para este único pack. Os demais exigem adaptação de direção e prova própria.

## Prova adicional: O jardim da semente

Na branch de testes foi criada uma peça inédita de 9 s/270 quadros no mesmo kit: queda de uma semente, fenda, gota, raízes, broto e flor. A semente mantém coordenadas de contato e silhueta de plano a plano, separando a transformação em eventos contínuos, sem depender de trocar um desenho inteiro pelo outro. As camadas de solo, relevo, nuvens, chuva e plantas usam apenas recortes do kit já pinado. A peça não é uma homologação. As 108 amostras de geometria dos dois roteiros verificam valores finitos e preservam o contrato anterior; a imagem final ainda precisa de render e revisão humana. Workflow experimental da branch dispara em push relevante, com prévia 720×1280, verificação de quadros e BT.709 e recibo contendo hash do JSON, sem áudio ou publicação. O Correio existente permanece disponível. Para reusar: adicionar roteiro com ações inéditas e direção de cena explícita; não basta trocar legendas. Sem merge na principal.

V1 ([Actions 52976211035](https://github.com/Nickgames09/nz-animation-render/actions/runs/52976211035)): 210s de render, verificação de 270 quadros/9s e BT.709 em ambas versões; ZIP íntegro, originalidade sem alerta em 4 bases. A inspeção de 18 quadros reprovou escala da semente e enquadramento repetido. V2 amplia macro da fenda e raiz, acompanha queda/gota, afasta na evolução do broto e jardim; o teste verifica cobertura da tela e 54 poses de câmera do jardim sem bordas. Nada disso homologa a arte. O novo render reusa a história como revisão, não como peça inédita adicional.

V2 ([Actions 52977108738](https://github.com/Nickgames09/nz-animation-render/actions/runs/52977108738)): Success, 376s de render. ZIP SHA-256 `350d2362e7c0e77f8fe664758b0e18edbdc630740afa5afa3271f88b9bf24bde`, CRC íntegro; recibo SHA-256 da peça `58ad97fee1affddb7ced97246ba6f12026ea2552265b2f950529a46c31ea20ca` confere. Master 1080×1920 e proxy 720×1280, 270f/9s/30fps BT.709, mudos; proxy 2.066.274 bytes. Decodificação exit 0; freeze >=0,65s e preto >=0,15s sem alerta. QA de 18 quadros: macro e continuidade melhores, gota tangencia legenda e fundo ainda repetitivo. Arte não homologada. Render V2 79% mais demorado que V1; avaliar antes de prometer rotina de episódios longos. Sem merge/publicação.
