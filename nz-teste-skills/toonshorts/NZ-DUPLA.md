# Nick e Mira • revisão de direção
Nicolas escolheu cabeça redonda e corpo blocado em terceira pessoa. O PR #9 e os pacotes antigos com o boneco anterior foram reprovados. Não usar aquelas peças nem animar uma imagem estática.
 
## Base
Usar o film.js NZ da borboleta UV existente no repositório e o mesmo roundfolk 7d6d0cf9154a4eb5a5037a30d80e40e0e0557886. O patch é aplicado na pasta temporária do exemplo pelo workflow. Mantém o rig person, act, a simulação do mundo, câmera, luz, expressões e pós-processamento. Ajusta o volume da camisa e da parte inferior no modelo existente. O cenário é provisório e serve apenas para avaliar atuação. Não reutilizar a história da borboleta.
 
## Revisão
O workflow manual nz-roundfolk-dupla.yml precisa estar disponível no Actions para execução. Ele usa a preparação do kit do teste original no runner. Não rodar o motor localmente. Não instalar serviços pagos. A prova prevê seis segundos, sem áudio. Conferir os 180 quadros e a folha de 24 amostras. Verificar caminhada e peso da parada, troca de olhar, resposta da Mira, impulso e aterrissagem, recuperação e reação dos dois. Reprovar se o rosto ficar colado, se os pés deslizarem ou se a roupa atravessar braços ou quadril. Conferir cortes e silhuetas na tela do celular. Exigir parecer da Geo e decisão do Nicolas. Não agendar.

## Rodadas de teste
- Prova 01: Actions 52763506109, 1080×1920, 30 fps, 180 quadros, seis segundos, mudo. O contato visual revelou figurinos parecidos e câmera próxima demais. Não aprovada.
- Prova 02: commit 35085d5, Actions 52810139866. Diferencia os dois personagens por cabelo, tons de pele e roupa. Reorganiza o cenário do motor original, iluminação fria e quente, câmera mais aberta e artefato luminoso flutuando junto da mão. Não há grip comprovado nem episódio final. Execução manual restaurada; resultado e QA visual pendentes.
