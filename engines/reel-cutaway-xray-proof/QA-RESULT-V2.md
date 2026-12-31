# Ampulheta Cutaway V2 — QA
V1 renderizou mas congelamento perceptual reprovou em 2.0–2.6s / 6.6–7.1s. V2 mantém mesma arte e história, com órbita física contínua, movimento de câmera e grãos maiores dentro do raio da garganta. Nenhum gate reduzido.
- Branch test/dot-reel-cutaway-xray-v2-20261231, commit a374ce762c665819c9747b0f875a1246c144a0d3, run https://github.com/Nickgames09/nz-animation-render/actions/runs/52991219074 SUCCESS.
- Artefato 18340583589 ZIP 4587384B SHA256 f1e816290c5d67b6d91fb4c56a4cee1e0b5cd7160fad2782f769a7e7f8d444e0 CRC OK; review.mp4 1108085B, master.mp4 1637459B.
- 540 quadros únicos nativos t=i/60 e decodificados, 60fps CFR, 9s, 720×1280, BT.709, mudo. PTS exatos, 10/10 seeks idênticos, decode OK, gate freeze/black passou. 6 testes em 540 amostras de câmera/perfil de vidro e grãos, conservação volumétrica de unidades normalizadas, sem medidas/tempo real. Render 132.175s.
- QA visual: corte e labels PT-BR legíveis, aumento do acúmulo acompanha redução superior, abertura/grãos visíveis, margem segura. Arte depende aprovação Nicolas/Geo; sem merge/publicação.
