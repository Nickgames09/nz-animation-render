# Nick RPG Ep.1 v6 — 2026-12-28 (65,05s, 14 cenas)
Motor: repositorio ORIGINAL haiderfarooq3/toon-pov (MIT, commit 2cd881e) via
GitHub Actions Nickgames09/nz-animation-render. Identidade NZ: paleta
teal/roxo/dourado, Mira curandeira LV5, HUD proprio. Nao copia do teste 1890,
nao clone em codigo proprio (maos POV/captions/camera/musica sao do motor;
cenarios/Mira/slime/props/HUD sao desenho NZ sobre ele, como no tardigrado
aprovado 27/12).

Correcoes QA v5 (REPROVADO): Nick nunca inteiro — so maos POV do motor
(kind:'hands', grips nos props) em primeiro plano; Mira de frente pra camera
acenando/expressiva; slime no chao da ponte com sombra de contato vindo pra
camera; golpe de espada com recuo+arco+contato (splash, some); pocao grande
nas maos com loja atras (sem balcao quebrando a cena); legenda nativa y=0.79
zona segura; cenarios variados proprios (clareira, estudio HUD, vila, ponte,
loja, por-do-sol); HUD CLASSE:??? HP/XP/inventario mudando (XP 0->40,
HP 100->82, pocao x1, mapa); fecho USAR x GUARDAR (padrao 0x0: GUARDAR).
Loop: risco (vila atacada/slime) -> pergunta (classe secreta) -> virada
(simbolo + custo HP) -> proximo gancho (USAR x GUARDAR).

Vozes nuvem distintas (Pocket TTS reprovado por Nicolas 28/12, fora):
Nick vdc_2561 speed 110, Mira vdc_11859 speed 97 — wavs/timings reaproveitados
da v5 (mesmo roteiro aprovado), 65,054s.
Legenda post: Nick RPG Ep. 1 ⚔️ Ele acordou nível 1… e a classe dele é
SECRETA 👀 Que classe você acha que é? E no Ep. 2: USAR ou GUARDAR a
habilidade? 👇 Me segue e curte para o Ep. 2.

Upload (pai/navegador logado Nickgames09): extrair
nz-nick-ep1-pacote-v6.zip na raiz do repo (bootstrap se preciso); push dispara
workflow nz-nick-ep1-v6.yml; artifact nick-ep1-v6 (mp4 bruto + sheet + logs).
Depois: finalizar.py --sem-voz-extra --sem-legenda (loudnorm -14 LUFS,
BT.709, capa), QA agente frame a frame + crops; REPROVADO/PENDENTE nao agenda.
Aprovado -> pronto pra agendar 20h nos 4 canais NZ, nunca conta pessoal.
