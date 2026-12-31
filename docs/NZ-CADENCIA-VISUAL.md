# NZ — cadência real dos vídeos de revisão (31/12 11h20 BRT)
Nicolas observou perda aparente de FPS. Verificação dos próprios MP4s mudos entregues: 11 provas, 3.189 quadros decodificados; todos 30/1 FPS, PTS com intervalo 33,333–33,334 ms, zero gaps >50ms e zero timestamps ausentes. A percepção de movimento não é igual à cadência do arquivo; reprodução no aparelho também pode influenciar e não foi observada diretamente.

| Prova (run) | Quadros | Pares quase parados | Maior hold aproximado |
|---|---:|---:|---:|
| Alavanca v2 52974822461 | 300 | 0,0% | 0s |
| Nick luz v3 52978642001 | 360 | 0,6% | 0,067s |
| Low-poly PS1 v3 52977174418 | 240 | 0,0% | 0s |
| Abelhas v5 52979420731 | 270 | 0,0% | 0s |
| Remotion pote v4 52980008769 | 270 | 34,2% | 1,633s |
| Voxel C++ v1 52977720228 | 300 | 1,7% | 0,133s |
| Minecraft template adaptado 52978848715 | 300 | 4,0% | 0,2s |
| Reel papel v3 52979123244 | 399 | 44,0% | 0,333s |
| Obby C++ v2 52977972323 | 300 | 0,0% | 0s |
| Roblox nativo 52978907560 | 270 | 0,0% | 0s |
| Roundfolk v3 52976644144 | 180 | 0,0% | 0s |

Amostragem luma em 180×320, diferença média entre pares <=0,20 e <=0,5% pixels mudando mais que 5 tons. Não é detector de queda de FPS física do telefone, nem prova de poses iguais: pequenas mudanças de compressão/movimento podem passar limiar. Papel: 156 pares quase parados isolados/398 intervalos confirmam forte padrão de alternância, compatível com seu render a 15 poses/s dentro de 30 fps. Remotion: holds e baixa atividade sobretudo começo/final; cena pode precisar movimento secundário natural, não movimento contínuo artificial.

## Próximos gates
- Validar PTS, contagem/decodificação e CFR (30 ou 60) com subgate técnico.
- Medir cadência perceptual com `python3 pipeline/scripts/nz_cadencia_visual.py VIDEO --fps 30 --quadros 270`; alertas de ritmo são para QA artístico, não reprovação automática de pausa narrativa.
- Para estilos lisos, avaliar fonte calculada a 60 fps nativos: duração e movimentos preservados; 9s = 540 quadros, PTS 16,667ms. NÃO usar ffmpeg para duplicar quadros e chamar de 60fps.
- Para stop motion, preservar estética, mas se Nicolas prefere fluidez testar movimento calculado com 24/30 poses/s ou estilo alternativo. Evitar câmera que salta, pivô rígido, passos fora de sincronia e aceleração/desaceleração abruptas.
- Benchmark no runner grátis e proxy Android, sem custos/som privado. Nenhum estilo homologado por essa métrica isolada.
