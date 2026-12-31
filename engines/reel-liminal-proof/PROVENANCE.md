# NZ Reel Liminal: A máquina zero (candidato, não renderizado)
Ficção original da NZ, lavanderia imaginária sem pessoas/violência, 10,2s / 30fps / vertical 720×1280, teste mudo.
- 0–3,4s: câmera ao nível dos olhos desce corredor de máquinas vazias.
- 3,4–6,9s: close da máquina 03, fluorescente pisca, visor torna-se 00.
- 6,9–10,2s: corte para a direção oposta, a porta inexistente 00 surge na parede.
## Origem e licenças
Estilo `reel-skills-liminal-horror`, entrada verificada no registro NZ-STYLE-TEMPLATES.json; satyaxbt/reel-skills commit abb8f8b0849714fe220bf7a8c49b4e00b6e96079, MIT (LICENSE incluída). Arquivo nativo styles/3d-and-cinematic/liminal-horror/story.js blob 6fd851111dfa04b4217916d930697678239c729d: reutilização literal das funções wallpaper, carpet, ceil e rep, adaptação do pós-processamento nativo. story-kit.js blob 46bb1c28b030a2e64519baba570974a88b7042e7, mantido literalmente. r3-helpers.js: extrato das funções geométricas e texturas de kit/story-3d.js blob 2c35d4b6061f38d81a1704509665f60f4633750f; nenhuma função/objeto do enredo demo reutilizado. Não baixamos mídia, áudio ou referência externa, nem incluímos os arquivos de demonstração. O kit Three.js 0.169.0 e Playwright 1.49.1 vêm do lock já comprovado da NZ; sem instalação na máquina do usuário. Sem música, `RS.cues=()=>[]`.
## QA
4 testes puros passaram: progressão, causalidade, câmera determinística/clearance e enquadramento das pistas. `prepare.py` verifica SHA256 e compõe módulo local. `workflow-candidate.yml` é apenas proposta fora da pasta .github, não dispara Actions. Após autorização expressa, o workflow isolado coleta 10 stills/seek determinístico, luminância, 306 quadros, PTS e MP4/BT.709, e revisão visual posterior. Sem merge, publicação ou agenda; aprovação artística humana obrigatória.
