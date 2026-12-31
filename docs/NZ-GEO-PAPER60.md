# Lua • P01, revisão visual A/B 60fps nativos
Base gateway P01 `1bb8abe109a36a9237aee7f3363acf7cec4a0390`, prova
52989482741 / artifact 18340021858. Fonte integral de 2162f a 30fps e
intervalo P01 [0,194) (6,4666667s) preservados, sem alteração de roteiro,
metragem, origem, hash ou master anterior. O original possui 194 quadros
distintos, mas Δ abs. luma mediano 0,139375/255 entre pares em 180×320;
181/193 pares abaixo de 0,25 (93,8%), ou percepção de quase imobilidade.
O compositor nativo `step:30` e clock inteiro limitam a cadência. Subir
apenas fps do encoder não resolveria.
A operação isolada `piloto-revisao-60` com `plano_id:1` exige intake e
piloto P01 exatos previamente registrados, novo ID único e mesmo
manifesto visual. Nenhum outro plano/motor ou full render é liberado.
O prepare original continua em 30 e gera o recibo original. A variante
de visualização muda só arquivos temporários gerados (guardas de
assinatura) para `step:60`, fps 60 e `clockFor` em meio-quadro; 388
amostras independentes de origem i/2 a i/60. Sem interpolação pós,
duplicação, áudio, alteração do motor pinado ou nova dependência.
Revisão artística dirigida: push-in 16% vs 7%, estrelas cintilam e
deslizam em cadência contínua, duas camadas de movimento, inclinação
da criança mais legível, criança 20% maior na janela, casa reposicionada
para manter margem direita e rótulo um pouco maior. A trama, texto,
recortes, cores e marcação da falsa impressão da Lua permanecem.
QA: 388 estados fracionários e seeks em simulação, 8 pixels em Chrome
incluindo amostras adjacentes e finais, 388 capturas nativas e 388
quadros decodificados únicos, CFR/PTS i/60, BT.709, 720×1280, sem
áudio e freeze/black. Compare métricas adjacentes 60 e pares a cada
2 frames (mesmo intervalo 1/30s) ao original. Gate de movimento:
mediana equivalente ≥20% acima da base e fração próxima de imóvel
(<0,25/255) ≤90%; não substitui comparação perceptual/artística.
Apenas após gates o estado `pilot_revision_rendered`; QA artístico
continua pendente. O custo é o runner CPU padrão gratuito, sem merge,
publicação ou agendamento. Uma execução, sem retry automático.
