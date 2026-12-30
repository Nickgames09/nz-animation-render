# Operação Geo/Codex: referências de 30/12/2026

Procedimentos próprios NZ, sem importar cursos, prompts, downloads ou motores de terceiros. Ler AGENTS.md e NZ_STATE.md; ativar só a skill necessária em .agents/skills/. Geo opera arte e canais, Codex mantém infraestrutura, Nicolas autoriza modelo novo e merge. Trabalhar em branch. Sem custo adicional, afiliados, publicação automática ou contas pessoais.

## Comandos locais (somente leitura do material)

- python3 pipeline/scripts/nz_editorial.py preflight plano.json historico.json
- python3 pipeline/scripts/nz_editorial.py transcricao whisper.json
- python3 pipeline/scripts/nz_editorial.py metricas metricas.json
- python3 pipeline/scripts/nz_editorial.py misterio
- python3 pipeline/scripts/nz_editorial.py freeze bruto.mp4

Não executar skills ou motores externos localmente; conferir direitos, secrets e cota gratuita antes de qualquer Actions. Usar compactador para comandos volumosos; evitar varrer a biblioteca inteira a cada tarefa. Histórico real, relatórios, vozes, licenças privadas e credenciais ficam fora do repo público. Nunca confundir preflight com aprovação ou distribuição.

## Contrato de entrada 
JSON do plano, exemplo sintético (não é um tema aprovado):
```json
{"data":"2026-12-31","tema":"Tema inédito a verificar","aliases":["variação de tema"],"formato":"curiosidade","slot":"17:00","estilo":"reel-skills-cut-paper","motor":"referência do motor original","revisao_motor":"commit verificado","motor_original":true,"resolucao":[1080,1920],"duracao":45,"custo_adicional":0,"afiliados":false,"canais":["instagram","youtube","tiktok","facebook"],"promessa":"Pergunta original","entrega":"Resposta com prova","fontes":[{"item":"arte","autor":"NZ","origem":"produção própria","licenca":"própria","comprovante":"revisão local","conferido":true}]}
```
Histórico JSON: cobertura_completa (bool), conferido_em, itens (lista de objetos com tema, aliases, data ISO, formato, estilo, tendencia booleano quando aplicável). Só declarar cobertura completa após consultar publicados E agendados. Comparar semanticamente além dos aliases. Não marcar tema como inédito se histórico inacessível.
Para série: formato serie, slot 20:00, >=60s; Nick/Mira roundfolk 2D em terceira pessoa, diálogo, progresso, USAR x GUARDAR, usar rig/motor existente. O PR #14 contém proposta, NÃO aprovação. Nunca reutilizar v1–v8 ou #9 reprovados.
Tendência: tendencia true, fonte_tendencia, audio_seguro true (revisão real). Máximo 1/dia no slot 17h; sem mudar grade.

Dark: formato dark, faceless true, animacao false, resolucao [1920,1080], duracao 480–720, canais inclui youtube. titulo e thumbnail complementar até 3 palavras, roteiro_original/conclusao_original true, marcos em segundos {gancho, entrega_parcial, virada, payoff}. Roteiro falado 1100–1500 palavras, capítulos 90–150s, troca visual 3–6s como alvo editorial, 2–3 piadas leves, visual próprio/licenciado com ficha por item. O PR #10 (branch irmã feat/nz-longo-cortes) oferece nz_longo.py e plano de capítulos/cortes; utilizar apenas após revisão/integração autorizada, não copiar código nem reconstruir validador. 3–5 cortes de 35–55s; adaptar foco por tomada; não publicar recorte truncado. Piloto 2 longos/semana por quatro semanas sem alterar os quatro slots de shorts. Rever após oito vídeos, nunca prometer monetização.

Transcrição: JSON existente do Whisper com segments [{start,end,text}], segundos ordenados. A ferramenta propõe pausas >=0,65s e janelas de 35–55s em fronteiras de segmento; não ordena relevância nem renderiza. Geo ouve frase, escolhe corte auto-suficiente, revê foco, legenda/destaques e passa ao finalizador existente. Se Whisper não estiver disponível, use transcrição fornecida; não instalar por conta própria.

Métricas: lista JSON [{canal,formato,janela,video_id,views,ctr,retencao30,retencao_media,horas_assistidas,inscritos}], janela 48h ou 7d, percentuais 0–100, ausente é null. Não comparar plataformas/janelas diferentes; 2x mediana com n>=4 é candidato de mecânica, nunca causalidade; conferir retenção e amostra. Geo lê das contas NZ, sem automação de postagem ou comentários; registrar experimento por vez. IG/TikTok: capa nativa, frame 1 conflito legível, 2–3 batidas cômicas naturais (deadpan, expectativa x realidade), comentário de voto onde permitido; sem áudio protegido embutido, spam ou baixaria.

## Tratamentos e movimento
NZ-MISTERIO.json mapeia dez tratamentos a candidatos dos 83 IDs classificados como estilo; não cria IDs novos nem declara motor instalado/aprovado. Prova individual tem arte própria, tema inédito, parâmetros de luz/câmera/textura próprios. Rotular ficção como ficção; nunca fingir evidência. Para movimento importar overlap, bounce, idle, follow de engines/shared/nz-motion.mjs somente quando o motor de origem suporta; manter juntas/parallax/câmera existentes. Segundos e unidades do motor; janela de entrada/saída sobreposta, bounce amortecido por material, respiração discreta, ação antecipada, atraso de roupa/prop. Não aplicar bounce indiscriminado. Testar A/B no motor de origem. Detector freeze sinaliza congelamentos/tela preta (inclusive legítimos); não detecta pose repetida com câmera em movimento, nem todos os quadros vazios claros.

## QA: bloquear até revisão
1. Preflight sem bloqueios não autoriza render pago, agenda ou publicação; verifica apenas declarações e colisões lexicais.
2. Render do motor original: guardar commit, licença, parâmetros, MP4 bruto/master/proxy, artifact. Usar nz_acabamento.py e QA técnico existentes. 1080x1920 ou 1920x1080, H.264 High, BT.709, AAC 48k, ~-14 LUFS, true peak <= -1 dBTP; não declarar cadência inventada. 
3. QA artístico independente: contato/grip/sombra, rosto/pose/atuação de corpo inteiro, >=45% altura quando personagem, >=6 planos no short, parallax/coerência de luz, movimento contínuo, nenhuma transição vazia ou pose parada sem intenção, legenda amarela 2–5 palavras >=56px, proxy 720p, áudio atuado. Narrador curiosidade voz C 110; personagens jovens distintos ~100; dark 100–105; música original/livre 19–21 dB abaixo da voz. Verificar licença de cada item e promessa entregue. Pausas intencionais documentadas e revisadas.
4. Sócio cético: anotar defeitos, risco, alternativa e evidência; nenhum status técnico simula aprovação artística. Geo revisa quadro a quadro e Nicolas aprova modelo novo. PENDENTE/REPROVADO bloqueia; nenhum script altera o histórico ou publica.

Testes: python3 -m unittest discover -s pipeline/scripts -p test_nz_editorial.py; node engines/shared/test-nz-motion-editorial.mjs. Execução de testes numéricos/sintéticos não homologa estilos nem personagens.
