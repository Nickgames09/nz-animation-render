# NZ • Glowing Process 3D Host — catavento
Estilo `reel-skills-process-3d-host`, catálogo pendente. MIT do kit Reel,
pin `abb8f8b0849714fe220bf7a8c49b4e00b6e96079`, manifesto SHA256
`3aeeec729950729ab6524aa9b72b3babfe9b30fbe843762085f169aa4c3ef810`,
blob exemplo `b1e3f23217d154427c687f70b607a5f72800924f`.
Reaproveita material standard e exatamente o glass/fresnel do pack
(um shell transparente com bordo colorido; sem alegar transmissão
física cara não implementada), R3 nativo, luz azul/quente,
template/story-kit/renderer pinado. A composição original é assembly
genérico de catavento de brinquedo: quatro pás de papel, cubo e
tampa, depois gira com aceleração contínua; host robô próprio apontando
no canto. Nenhum objeto, texto, rosto, mídia ou roteiro do exemplo.
9s/540 poses 60fps nativas, sem música/voz/IA, 720×1280 BT709.
Cada pá aproxima radialmente sem invadir setores vizinhos;
tampa fecha com contato axial e rotação só após todas peças fechadas.
Geometria dentro da esfera, host separado da área do modelo,
braço articulado de comprimentos fixos. Prewarm fixo de 16 seeks
e duas séries de reversos PNG exatos; 540 quadros distintos, PTS,
0 freeze/black; métrica perceptual matched30 mediana ≥.22/255 e
quase parado (<.25) ≤75%. Câmera e luz seguem estética de laboratório.
QA artístico pendente, sem merge/publicação/agendamento,
sem dependências/instalação local; CPU público gratuito.

## Nota de auditoria do run 53020452853 (sem reexecução)
O recibo histórico do artifact 18352498022 contém `duration:8`
por um literal residual no preparador, mas `frames:540`, `fps:60`,
o gate de ffprobe e a saída real correspondem a 9 segundos.
Verificação independente: MP4 SHA256
`92ded98a7a0bdb0d478466f579134aab4d74a9400fe8f2025c854a3a45603614`,
arquivo 1.282.253 B; ffprobe duração 9.000000, 540 frames, 60/1,
720×1280, BT.709, somente stream vídeo. Artifact ZIP original SHA256
`cfbfd2026490f0bf62a805dc2555df41b4d5297af0d1b0306eab093491a37983`.
O arquivo e o recibo históricos permanecem imutáveis. Esta correção
apenas calcula duração no preparo pelos frames/fps, exige coerência
no QA e grava duração medida de ffprobe em novos recibos. Não gera
um novo resultado técnico nem autoriza outro run/publicação.
