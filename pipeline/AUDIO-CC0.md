# Áudio CC0 — fontes, licenças e registro (NZ)

Regra: **nada entra no canal sem licença conferida na página do autor/pack
e registrada** em `audio-cc0/registro.json` via
`scripts/registrar_audio_cc0.py`. Este pacote **não baixa nem redistribui**
nenhum arquivo de áudio: download é manual, depois da conferência, e o
registro guarda URL, autor, data e `sha256` do arquivo baixado. Na dúvida,
não usa — CC0 de verdade não falta.

## Fontes aprovadas como CC0 (registrar arquivo a arquivo)

| Fonte | O que tem | Licença | Cuidados |
|---|---|---|---|
| Kenney (kenney.nl) | Interface Sounds, UI Audio, Impact Sounds, RPG Audio, Sci-fi Sounds, Music Jingles | **CC0** em cada pack (página + `License.txt` no zip); crédito opcional | Registrar pack + página; não usar o logo Kenney (marca não é CC0) |
| Freesound (freesound.org) | SFX/ambientes específicos | **Por arquivo**: CC0, CC BY ou CC BY-NC | Filtrar **só CC0**; CC BY-NC é proibido em canal monetizado; download exige conta; conferir se o upload não é cópia de biblioteca comercial |
| OpenGameArt (opengameart.org) | SFX/música de jogos | **Por arquivo** (várias licenças) | Filtrar CC0 e registrar a página da peça, não a do site |

## Fontes úteis que NÃO são CC0 (não registrar como CC0)

| Fonte | Licença real | Pode usar na NZ? | Limites |
|---|---|---|---|
| Pixabay (música/SFX) | Pixabay Content License (própria) | Sim, dentro do vídeo | **Não** redistribuir standalone/pack; risco de Content ID em música (guardar URL da faixa; preferir sem selo de registro) |
| Sonniss GDC Bundle | EULA royalty-free própria | Sim, dentro do projeto | **Não** redistribuir como SFX/pack; **proibido** treinar IA com os arquivos; bundles são GBs — baixar só o necessário, manualmente |
| YouTube Audio Library | Termos do YouTube (algumas CC BY) | Só no YouTube | Não é CC0 nem portátil para TikTok/Instagram/Facebook; CC BY exige crédito na descrição |
| Incompetech | CC BY 4.0 | Sim, com crédito | Não é CC0; crédito obrigatório |

O validador rejeita Pixabay/Sonniss/YouTube/BBC/Incompetech no registro
CC0 de propósito: se um dia usarmos essas fontes, elas ganham registro
próprio com a licença real, nunca disfarçadas de CC0.

## Fluxo de registro (manual, 1 arquivo por vez)

1. Abrir a página do pack/arquivo e confirmar "CC0" nela (não em agregador).
2. Baixar manualmente e guardar o arquivo fora do repo público se preferir.
3. Registrar (o script calcula o `sha256` e recusa licença/fonte errada):

```bash
python scripts/registrar_audio_cc0.py --add audio-cc0/registro.json \
  --arquivo ~/Downloads/impactWood_light_000.ogg \
  --fonte Kenney --pack "Impact Sounds" --autor Kenney \
  --url https://kenney.nl/assets/impact-sounds --licenca CC0-1.0
python scripts/registrar_audio_cc0.py --check audio-cc0/registro.json
```

4. Só depois usar no vídeo. Crédito não é exigido no CC0, mas registrar
   autor/pack custa nada e protege contra claim futuro.

## Referências da auditoria (2026-12-19)
- https://github.com/kmilo93sd/agent-video-editor/blob/HEAD/skills/editing-videos/references/licenses.md
- https://egmatic.com/blog/free-game-audio-tools-cc0-sound-libraries
- https://mysoundlib.com/blog/free-sound-effects-for-video-editing/
- https://sonniss.com/gameaudiogdc/
