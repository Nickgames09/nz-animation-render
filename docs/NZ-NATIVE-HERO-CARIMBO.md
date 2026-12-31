# NZ • Hero Object Doc (carimbo de mesa original)
Estilo `reel-skills-hero-object-doc`, catálogo ainda pendente. Fonte
MIT do kit Reel, PIN `abb8f8b0849714fe220bf7a8c49b4e00b6e96079`,
manifesto SHA256 `5078f9c94291ffd72a0d6f535fcb95b3754a3069a176d0acb5407bb45569d54a`,
blob exemplo `999c892c700dff00da6ce5bd606d7c41621e3103`.
Aproveita material, callout fininho e tipografia do template, R3 native
builders/env/sun e story-kit/template/render-video. Cena genericamente
original: prensa de carimbo de mesa em porcelana, bronze e papel, luz
suave, câmera contínua, descida até contato, selo aparece e bandeja sai
quando o carimbo recua. Não importa nenhuma história, geometria ou mídia
do exemplo. Sem áudio, APIs pagas ou IA, nenhuma instalação no computador
do Nicolas; FFmpeg apenas fallback no runner efêmero.
Timing 8s, 480 amostras nativas 60fps; gate de contato físico: base do
carimbo chega ao topo do papel sem atravessar, selo somente após contato,
bandeja só desloca com folga, eixo telescópico positivo. QA real valida
480 poses/CFR/PTS, projeções dentro das margens, seeks de pixels,
BT.709, frames únicos, sem black/freeze. QA artístico/homologação pendentes;
não publica, agenda ou mescla. O render é uma prova visual de estilo,
não um episódio de produção nem engenharia de prensa real.

## V2 dirigida após falha em seek
V1 `53016582654` bloqueou antes de render. Diagnóstico único
`53017377935` reproduziu frame 350 frio: PNG e RGBA divergiram
(512306 pixels, Δ máximo 54, média 0,22749/255, caixa tela inteira),
com matrizes idênticas. Todas cinco séries posteriores, inclusive
baseline normal repetido, foram pixel-exatas. Evidência de transiente de
partida, não prova que GPU, grain ou gl.finish seja a causa específica.
V2 conserva arte, timeline, motor, pin e gates. A única correção é
prewarm explícito no HTML gerado via contrato de prontidão do template:
os oito estados [0,1,80,236,237,350,478,479], em ida e volta, são
renderizados/PNG lidos, incluindo selo visível; só então __ready=true.
Isso ocorre tanto na nova página de seek como na nova página de export.
Os 16 seeks de preparo NÃO contam como quadros exportados. O teste
exato original é repetido duas vezes, sem tolerância (PNG idêntico
em reverso) e só depois exporta as 480 amostras nativas a 60. Sem
mudança de motion/contact/freeze/PTS/BT.709 gate e sem retry automático.
