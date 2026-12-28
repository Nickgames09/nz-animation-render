#!/usr/bin/env python3
"""Agente QA NZ — gate obrigatório pré-postagem (zero custo, código original).

Analisa o arquivo FINAL frame a frame (amostra densa 10 fps p/ métricas,
folhas de contato 4 fps + transições + faixa de legenda p/ revisão visual),
legenda travada/sincronia, áudio/loudness/música sob a voz, cue sheet SFX
(--cues: schema, licença CC0/original via manifest, pico declarado x medido
na fonte, onset/energia no áudio final perto da ação), cena parada,
frames duplicados/pretos, cortes/cenas, cenário repetido (hash perceptual)
e funde a revisão visual obrigatória do agente (roupa/corpo, contato físico,
progresso visível, bugs visuais) vinda de um JSON --manual.

Veredito e código de saída (gate de agendamento):
  0  APROVADO                  -> pode agendar
  2  REPROVADO                 -> BLOQUEADO: corrigir e reanalisar
  3  PENDENTE-REVISAO-VISUAL   -> BLOQUEADO: falta o agente olhar as folhas
Nunca agendar com saída != 0. Ver README.md / SKILL.md / CHECKLIST.md.
"""
import argparse, hashlib, importlib.util, json, math, os, subprocess, sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SEV_ORDER = {"CRITICO": 0, "ALTO": 1, "MEDIO": 2, "BAIXO": 3}
BLOCKING = {"CRITICO", "ALTO"}
MANUAL_CHECKS = ["roupa_corpo", "contato_fisico", "cenario_progresso",
                 "legenda_visual", "bugs_visuais", "capa_texto"]
# checks visuais extras quando o destino inclui YouTube Shorts (--shorts)
SHORTS_MANUAL_CHECKS = ["shorts_capa_feed", "shorts_titulo_gancho"]


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def fmt_t(t):
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


class Findings:
    def __init__(self):
        self.items = []

    def add(self, severity, category, t0, t1, description, fix=""):
        self.items.append({
            "severity": severity, "category": category,
            "t_start": round(float(t0), 2), "t_end": round(float(t1), 2),
            "timestamp": fmt_t(t0) if abs(t1 - t0) < 0.05
                         else f"{fmt_t(t0)}–{fmt_t(t1)}",
            "description": description, "fix": fix,
            "source": "automatico"})

    def blocking(self):
        return [f for f in self.items if f["severity"] in BLOCKING]


# ------------------------------------------------------------------ probe
def probe(path):
    r = run(["ffprobe", "-v", "error", "-show_entries",
             "stream=codec_type,codec_name,width,height,avg_frame_rate,"
             "sample_rate,channels,nb_frames",
             "-show_entries", "format=duration,size,bit_rate",
             "-of", "json", str(path)])
    if r.returncode != 0:
        raise SystemExit(f"ffprobe falhou: {r.stderr.strip()}")
    return json.loads(r.stdout)


def fps_of(stream):
    v = stream.get("avg_frame_rate", "0/1")
    if "/" in v:
        a, b = v.split("/")
        return float(a) / float(b) if float(b) else 0.0
    return float(v)


# ------------------------------------------------------------------ frames
def extract_frames(path, sample_fps, w, h):
    """Frames RGB pequenos em memória p/ métricas (10 fps por padrão)."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path),
           "-vf", f"fps={sample_fps},scale={w}:{h}",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.run(cmd, capture_output=True).stdout
    n = len(raw) // (w * h * 3)
    if n == 0:
        raise SystemExit("ffmpeg não extraiu frames (arquivo inválido?)")
    return np.frombuffer(raw[:n * w * h * 3], dtype=np.uint8).reshape(n, h, w, 3)


def ahash(frame_rgb_top):
    """Hash perceptual 8x8 da parte superior (sem legenda)."""
    g = frame_rgb_top.mean(axis=2)
    small = np.array(Image.fromarray(g.astype(np.uint8)).resize((8, 8)),
                     dtype=np.float32)
    bits = (small > small.mean()).flatten()
    return bits


def hamming(a, b):
    return int(np.count_nonzero(a != b))


# ------------------------------------------------------------------ áudio
def audio_pcm(path, sr=16000):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "2",
         "-ar", str(sr), "-f", "f32le", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    if len(x) < 2:
        return None, sr
    return x.reshape(-1, 2), sr


def loudnorm(path):
    r = run(["ffmpeg", "-v", "info", "-i", str(path), "-vn",
             "-af", "loudnorm=print_format=json", "-f", "null", "-"])
    txt = r.stderr
    i, j = txt.rfind("{"), txt.rfind("}")
    if i < 0 or j < i:
        return None
    try:
        return json.loads(txt[i:j + 1])
    except json.JSONDecodeError:
        return None


def silence_segments(path, noise_db=-38, min_dur=0.35):
    r = run(["ffmpeg", "-v", "info", "-i", str(path), "-vn",
             "-af", f"silencedetect=noise={noise_db}dB:d={min_dur}",
             "-f", "null", "-"])
    segs, start = [], None
    for line in r.stderr.splitlines():
        if "silence_start:" in line:
            start = float(line.split("silence_start:")[1].strip())
        elif "silence_end:" in line and start is not None:
            end = float(line.split("silence_end:")[1].split("|")[0].strip())
            segs.append((start, end)); start = None
    return segs


# ------------------------------------------------------------------ legendas
def load_captions(path):
    """Aceita: lista [{start,end,text}] OU spec NZ {scenes:[{duration,
    caption:{words:[{text,t0,t1}]}}]} (agrupa 4 palavras como o render)."""
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if isinstance(data, list):
        return [{"start": float(c["start"]), "end": float(c["end"]),
                 "text": c.get("text", ""),
                 "progressive": bool(c.get("progressive"))} for c in data]
    blocks, acc = [], 0.0
    dangling = {"com", "de", "e", "a", "o", "em", "um", "uma", "do", "da", "que"}
    for scene in data.get("scenes", []):
        cur = []
        for w in scene.get("caption", {}).get("words", []):
            cur.append(w)
            if (len(cur) >= 4 and w["text"].strip(".,!?…").lower() not in dangling) \
                    or w["text"][-1:] in ".!?…":
                blocks.append({"start": acc + cur[0]["t0"],
                               "end": acc + cur[-1]["t1"],
                               "text": " ".join(x["text"] for x in cur)})
                cur = []
        if cur:
            blocks.append({"start": acc + cur[0]["t0"],
                           "end": acc + cur[-1]["t1"],
                           "text": " ".join(x["text"] for x in cur)})
        acc += scene["duration"]
    return blocks


def check_captions(blocks, duration, silences, F):
    if not blocks:
        F.add("CRITICO", "legenda", 0, duration,
              "Nenhum bloco de legenda informado/encontrado.",
              "Gerar legenda limpa sincronizada e passar --captions.")
        return {}
    blocks = sorted(blocks, key=lambda b: b["start"])
    durs = [b["end"] - b["start"] for b in blocks]
    for b, d in zip(blocks, durs):
        words = len(b["text"].split())
        if d > 3.2 and b.get("progressive"):
            F.add("MEDIO", "legenda_longa_progressiva", b["start"], b["end"],
                  f"Frase longa {d:.2f}s com revelação palavra a palavra: "
                  f"“{b['text']}” — não trava, mas foge do bloco 2–5 palavras.",
                  "Preferir blocos curtos sincronizados à voz.")
        elif d > 3.2:
            F.add("ALTO", "legenda_travada", b["start"], b["end"],
                  f"Bloco preso {d:.2f}s (>3,2s): “{b['text']}” — leitura de "
                  "legenda travada/atrasada.", "Quebrar em blocos de 2–5 "
                  "palavras com timestamps derivados da voz.")
        elif d > 2.6:
            F.add("MEDIO", "legenda_travada", b["start"], b["end"],
                  f"Bloco longo {d:.2f}s: “{b['text']}”.",
                  "Encurtar p/ ≤2,6s.")
        if d < 0.30:
            F.add("MEDIO", "legenda_rapida", b["start"], b["end"],
                  f"Bloco relâmpago {d:.2f}s: “{b['text']}” (ilegível).",
                  "Mínimo ~0,4s por bloco.")
        if words > 6:
            F.add("MEDIO", "legenda_longa", b["start"], b["end"],
                  f"{words} palavras num bloco: “{b['text']}” (padrão 2–5).",
                  "Dividir o bloco.")
    for a, b in zip(blocks, blocks[1:]):
        if b["start"] < a["end"] - 0.02:
            F.add("ALTO", "legenda_sobreposta", b["start"], a["end"],
                  f"Blocos sobrepostos: “{a['text']}” x “{b['text']}”.",
                  "Corrigir timestamps.")
        gap = b["start"] - a["end"]
        # buraco sem legenda mas com voz (fora de silêncio)
        if gap > 1.2:
            speech = gap - sum(max(0.0, min(b["start"], e) - max(a["end"], s))
                               for s, e in silences)
            if speech > 0.8:
                F.add("ALTO", "legenda_ausente", a["end"], b["start"],
                      f"{gap:.2f}s sem legenda com voz ativa "
                      f"(~{speech:.2f}s de fala descoberta).",
                      "Cobrir toda a narração com blocos.")
    if blocks[0]["start"] > 1.0:
        F.add("MEDIO", "legenda_atraso", 0, blocks[0]["start"],
              f"Primeira legenda só em {fmt_t(blocks[0]['start'])}.",
              "Legenda desde o gancho (≤1,0s).")
    if duration - blocks[-1]["end"] > 1.5:
        F.add("MEDIO", "legenda_ausente", blocks[-1]["end"], duration,
              "Vídeo termina >1,5s depois da última legenda (CTA sem texto?).",
              "Legendar até o CTA final.")
    return {"blocos": len(blocks),
            "dur_media_s": round(float(np.mean(durs)), 2),
            "dur_max_s": round(float(np.max(durs)), 2),
            "lista": [{"start": round(b["start"], 2),
                       "end": round(b["end"], 2), "text": b["text"]}
                      for b in blocks]}


# ------------------------------------------------------------------ folhas
def _font(size):
    for p in ("/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def grab_frame(path, t, width):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}",
                        "-i", str(path), "-frames:v", "1",
                        "-vf", f"scale={width}:-2", "-f", "image2pipe",
                        "-vcodec", "png", "-"], capture_output=True)
    if r.returncode != 0 or not r.stdout:
        return None
    import io
    return Image.open(io.BytesIO(r.stdout)).convert("RGB")


def tile_sheet(imgs, out, cols=5, label_h=26):
    imgs = [(t, im) for t, im in imgs if im is not None]
    if not imgs:
        return None
    width = max(im.width for _, im in imgs)
    ih = max(im.height for _, im in imgs)
    rows = math.ceil(len(imgs) / cols)
    sheet = Image.new("RGB", (cols * width, rows * (ih + label_h)), (18, 18, 24))
    d = ImageDraw.Draw(sheet)
    for k, (t, im) in enumerate(imgs):
        x, y = (k % cols) * width, (k // cols) * (ih + label_h)
        sheet.paste(im, (x, y + label_h))
        d.text((x + 6, y + 4), fmt_t(t), fill=(255, 209, 71), font=_font(18))
    sheet.save(out)
    return str(out)


def make_sheet(path, times, out, cols=5, width=270):
    return tile_sheet([(t, grab_frame(path, t, width)) for t in times],
                      out, cols=cols)


# ------------------------------------------------------------------ Shorts
def _parse_dt(value):
    try:
        dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except (ValueError, TypeError):
        return None
    return dt if dt.tzinfo else None  # exige fuso explícito


def check_shorts(meta, duration, first_lum, first_std, F):
    """QA de publicação YouTube Shorts (mecânicas gratuitas, 2026-12-19):
    1º frame = capa do feed, título-gancho, capa, comentário de UMA palavra,
    vídeo relacionado, divulgação de IA, programação e análise 48h registrada.
    Retorna resumo p/ o relatório. Bug ALTO bloqueia igual ao resto do gate."""
    # 1º frame como capa do feed (legível sem depender de thumbnail)
    if first_lum < 25:
        F.add("ALTO", "shorts_primeiro_frame", 0, 0.25,
              f"Primeiro frame quase preto (luminância {first_lum:.0f}/255): "
              "no feed do Shorts ele é a capa e não segura o dedo.",
              "Abrir no brilho cheio, gancho visual + texto grande legível "
              "em miniatura (conferir folha-primeiro-frame-capa-feed.png).")
    elif first_lum < 45:
        F.add("MEDIO", "shorts_primeiro_frame", 0, 0.25,
              f"Primeiro frame escuro (luminância {first_lum:.0f}/255) "
              "p/ capa de feed.", "Clarear abertura/gancho.")
    if first_std < 18:
        F.add("MEDIO", "shorts_primeiro_frame", 0, 0.25,
              f"Primeiro frame com pouco contraste (desvio {first_std:.0f}): "
              "ilegível em miniatura.", "Personagem/texto grandes, contraste alto.")
    if duration > 180:
        F.add("ALTO", "shorts_duracao", 0, duration,
              f"{duration:.0f}s passa do limite de Short (3 min).",
              "Cortar p/ ≤3 min ou postar como vídeo longo.")
    # título-gancho
    titulo = str(meta.get("titulo") or "").strip()
    if not titulo:
        F.add("ALTO", "shorts_titulo", 0, duration, "Shorts sem título-gancho.",
              "Título curto com gancho (pergunta/número/conflito).")
    else:
        if len(titulo) > 70:
            F.add("MEDIO", "shorts_titulo", 0, duration,
                  f"Título longo ({len(titulo)} caracteres): “{titulo}” — "
                  "corta no feed.", "Encurtar p/ ≤70, gancho no começo.")
        if not any(c in titulo for c in "?!") and not any(c.isdigit() for c in titulo):
            F.add("MEDIO", "shorts_titulo", 0, duration,
                  f"Título sem gancho óbvio (sem ?/!/número): “{titulo}”.",
                  "Pergunta, número ou conflito nos primeiros caracteres.")
        letras = [c for c in titulo if c.isalpha()]
        if letras and sum(c.isupper() for c in letras) / len(letras) > 0.7 and len(titulo) > 15:
            F.add("MEDIO", "shorts_titulo", 0, duration,
                  "Título quase todo em CAIXA ALTA (spam/clique-isca).",
                  "Caixa normal, destaque só na palavra-gancho.")
    # capa (quando a plataforma permitir; 1º frame continua sendo o principal)
    capa = meta.get("capa")
    if capa and not Path(str(capa)).expanduser().exists():
        F.add("ALTO", "shorts_capa", 0, duration,
              f"Capa declarada não existe: {capa}", "Gerar capa chamativa real.")
    elif not capa:
        F.add("BAIXO", "shorts_capa", 0, duration,
              "Sem capa declarada: vale o 1º frame como capa do feed "
              "(conferir legibilidade na folha).", "")
    # comentário de UMA palavra
    comentario = str(meta.get("comentario_uma_palavra") or "").strip()
    if not comentario:
        F.add("ALTO", "shorts_comentario", 0, duration,
              "Sem comentário de votação/resposta de UMA palavra planejado.",
              "Ex.: 'ENTRA ou TRANCA? Responde com UMA palavra 👇' fixado.")
    elif "uma palavra" not in comentario.lower() and "1 palavra" not in comentario.lower():
        F.add("MEDIO", "shorts_comentario", 0, duration,
              f"Comentário não pede resposta de uma palavra: “{comentario}”.",
              "Pedir explicitamente UMA palavra (fricção mínima).")
    # vídeo relacionado
    relacionado = meta.get("video_relacionado")
    if not relacionado:
        if meta.get("sem_relacionado_justificativa"):
            F.add("BAIXO", "shorts_relacionado", 0, duration,
                  "Sem vídeo relacionado: " +
                  str(meta["sem_relacionado_justificativa"]), "")
        else:
            F.add("MEDIO", "shorts_relacionado", 0, duration,
                  "Sem vídeo relacionado (episódio anterior/seguinte) nem "
                  "justificativa.", "Apontar o relacionado no Studio quando "
                  "houver episódio vizinho.")
    # regras IA / divulgação
    ia = meta.get("divulgacao_ia") or {}
    if "conteudo_ia" not in ia:
        F.add("ALTO", "shorts_divulgacao_ia", 0, duration,
              "Não declarado se há conteúdo gerado/alterado por IA.",
              "Declarar e, quando a plataforma exigir, marcar a divulgação "
              "de conteúdo alterado/sintético no upload.")
    elif ia.get("conteudo_ia") and not ia.get("divulgado"):
        F.add("ALTO", "shorts_divulgacao_ia", 0, duration,
              "Conteúdo de IA sem divulgação marcada.",
              "Marcar divulgação exigida pela plataforma antes de programar; "
              "manter originalidade, sem spam/repetição.")
    # programar + análise 48h registrada
    prog = _parse_dt(meta.get("programado_para"))
    if not prog:
        F.add("ALTO", "shorts_programacao", 0, duration,
              "Sem horário de programação válido (ISO com fuso, ex.: "
              "2026-12-20T20:00:00-03:00).",
              "Programar no horário da rotina NZ.")
    elif prog < datetime.now(timezone.utc):
        F.add("MEDIO", "shorts_programacao", 0, duration,
              f"Horário programado no passado: {meta.get('programado_para')}.",
              "Reprogramar p/ próximo slot da rotina.")
    analise = meta.get("analise_48h") or {}
    quando = _parse_dt(analise.get("agendada_para"))
    if not quando or not analise.get("registro"):
        F.add("ALTO", "shorts_analise_48h", 0, duration,
              "Análise de desempenho em 48h não registrada/agendada.",
              "Registrar onde e quando (+48h da publicação) p/ ajustar "
              "gancho/título/tema com os números.")
    elif prog:
        delta_h = (quando - prog).total_seconds() / 3600
        if not (42 <= delta_h <= 54):
            F.add("MEDIO", "shorts_analise_48h", 0, duration,
                  f"Análise marcada {delta_h:.0f}h após publicar (alvo ~48h).",
                  "Reagendar p/ ~48h da publicação.")
    return {"titulo": titulo, "capa": capa,
            "comentario_uma_palavra": comentario,
            "video_relacionado": relacionado, "divulgacao_ia": ia,
            "programado_para": meta.get("programado_para"),
            "analise_48h": analise,
            "primeiro_frame_luminancia": round(float(first_lum), 1),
            "primeiro_frame_contraste": round(float(first_std), 1)}


# ------------------------------------------------------------------ SFX cues
def _load_nz_sfx():
    """Carrega a ferramenta original ../sfx/nz_sfx.py (schema/licença/pico)."""
    p = Path(__file__).resolve().parent.parent / "sfx" / "nz_sfx.py"
    if not p.exists():
        return None
    spec = importlib.util.spec_from_file_location("nz_sfx", p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def check_cues(cues_path, duration, pcm, sr, F):
    """QA da cue sheet SFX contra o áudio FINAL.

    1) schema + licença (só original/CC0 com procedência via manifest) e
       start = ação − pico, via nz_sfx.validate_cue_sheet;
    2) pico declarado x pico medido na fonte (ALTO se >80 ms de erro);
    3) energia/onset no mix final perto da ação: pico em ±150 ms, subida
       de envelope (hop 5 ms) perto da ação vs fundo (voz/música).
    Sem energia = SFX ausente/baixo demais (ALTO); onset mascarado pela
    voz/música = MEDIO (conferir ouvindo/mix), nunca passa em silêncio.
    """
    nz_sfx = _load_nz_sfx()
    if nz_sfx is None:
        F.add("ALTO", "sfx_ferramenta", 0, duration,
              "../sfx/nz_sfx.py não encontrado p/ validar --cues.", "")
        return {"cue_sheet": str(cues_path), "cues": []}
    try:
        sheet, issues, resolved = nz_sfx.load_and_validate(cues_path,
                                                           duration)
    except (OSError, json.JSONDecodeError) as e:
        F.add("ALTO", "sfx_schema", 0, duration,
              f"Cue sheet ilegível: {e}", "Corrigir o JSON da cue sheet.")
        return {"cue_sheet": str(cues_path), "cues": []}
    for i in issues:
        F.add(i["severity"], i["category"], i["t"], i["t"],
              i["description"], i["fix"])
    if pcm is None:
        F.add("ALTO", "sfx_ausente", 0, duration,
              "Cue sheet declarada mas o vídeo final não tem áudio.",
              "Mixar a trilha SFX (nz_sfx.py render) no áudio final.")
        return {"cue_sheet": str(cues_path), "cues": resolved}

    # envelope do mix final: RMS por hop de 5 ms (dBFS), máx. entre canais
    hop = max(1, sr // 200)
    mag = np.abs(pcm).max(axis=1)
    nh = len(mag) // hop
    env = np.sqrt(np.mean(mag[:nh * hop].reshape(nh, hop) ** 2, axis=1)
                  + 1e-12)
    env_db = 20 * np.log10(env + 1e-9)
    rise = np.zeros(nh)                       # subida em 20 ms (4 hops):
    if nh > 4:                                # ataque suave de SFX (pop
        rise[4:] = env_db[4:] - env_db[:-4]    # ~80 ms) aparece; 10 ms não
    actions = [c["action_time_s"] for c in resolved]

    def hops(t0, t1):
        return range(max(0, int(t0 * sr / hop)),
                     min(nh, int(t1 * sr / hop) + 1))

    out_cues = []
    for c in resolved:
        a, cid = c["action_time_s"], c["id"]
        rec = dict(c)
        # --- pico declarado x medido na fonte
        meas = nz_sfx.measure_peak(c["source_file"]) \
            if c.get("source_file") else None
        if meas is None:
            F.add("ALTO", "sfx_fonte_ausente", a, a,
                  f"cue '{cid}': não deu p/ medir a fonte "
                  f"{c.get('source_file')}.", "Fonte válida e legível.")
        else:
            rec["fonte_pico_medido_s"] = meas["peak_time_s"]
            rec["fonte_pico_dbfs"] = meas["peak_dbfs"]
            rec["fonte_onset_s"] = meas["onset_time_s"]
            diff = abs(meas["peak_time_s"] - c["peak_offset_s"])
            rec["pico_erro_ms"] = round(diff * 1000)
            if meas["peak_dbfs"] < -60:
                F.add("ALTO", "sfx_fonte_silenciosa", a, a,
                      f"cue '{cid}': fonte praticamente silenciosa "
                      f"(pico {meas['peak_dbfs']} dBFS).",
                      "Trocar/regenerar a fonte.")
            elif diff > 0.08:
                F.add("ALTO", "sfx_pico_divergente", a, a,
                      f"cue '{cid}': peak_offset_s declarado "
                      f"{c['peak_offset_s']:.3f}s, medido na fonte "
                      f"{meas['peak_time_s']:.3f}s (erro {diff*1000:.0f} ms) "
                      "— o pico NÃO cai sobre a ação.",
                      f"Declarar peak_offset_s={meas['peak_time_s']} "
                      "(nz_sfx.py measure) e re-renderizar a trilha.")
            elif diff > 0.03:
                F.add("MEDIO", "sfx_pico_divergente", a, a,
                      f"cue '{cid}': pico declarado x medido difere "
                      f"{diff*1000:.0f} ms.", "Ajustar peak_offset_s.")
            if meas["peak_dbfs"] + c["gain_db"] > -0.5:
                F.add("MEDIO", "sfx_gain", a, a,
                      f"cue '{cid}': pico da fonte {meas['peak_dbfs']} dBFS "
                      f"+ gain {c['gain_db']} dB estoura perto de 0 dBFS.",
                      "Baixar gain_db (SFX sob a voz, sem clipar).")
        # --- energia/onset no áudio final perto da ação
        near = list(hops(a - 0.15, a + 0.15))
        peak_near = float(mag[int(max(0, a - 0.15) * sr):
                              int((a + 0.15) * sr) + 1].max()) \
            if near else 0.0
        peak_near_db = 20 * math.log10(peak_near + 1e-9)
        base_idx = [h for h in list(hops(a - 0.70, a - 0.20)) +
                    list(hops(a + 0.35, a + 0.85))
                    if all(abs(h * hop / sr - o) > 0.30
                           for o in actions if o != a)]
        baseline_db = float(np.median(env_db[base_idx])) if base_idx else -90.0
        rms_near_db = float(env_db[list(hops(a - 0.02, a + 0.18))].max()) \
            if near else -90.0
        rise_near_idx = list(hops(a - 0.10, a + 0.10))
        rise_wide_idx = list(hops(a - 0.30, a + 0.30))
        rise_near = float(rise[rise_near_idx].max()) if rise_near_idx else 0.0
        k_wide = max(rise_wide_idx, key=lambda h: rise[h]) \
            if rise_wide_idx else None
        rise_wide = float(rise[k_wide]) if k_wide is not None else 0.0
        onset_t = (k_wide * hop / sr) if k_wide is not None else None
        rec.update({
            "final_pico_perto_acao_dbfs": round(peak_near_db, 1),
            "final_rms_perto_acao_dbfs": round(rms_near_db, 1),
            "final_fundo_dbfs": round(baseline_db, 1),
            "final_subida_perto_db": round(rise_near, 1),
            "final_onset_mais_forte_s": round(onset_t, 3)
            if onset_t is not None else None,
            "final_onset_offset_ms": round((onset_t - a) * 1000)
            if onset_t is not None else None})
        if peak_near_db < -50:
            F.add("ALTO", "sfx_ausente", a, a,
                  f"cue '{cid}': sem energia no áudio final perto da ação "
                  f"{fmt_t(a)} (pico {peak_near_db:.0f} dBFS em ±150 ms) — "
                  "SFX não entrou no mix ou está inaudível.",
                  "Renderizar a trilha (nz_sfx.py render) e mixar; "
                  "conferir gain_db.")
        elif rise_near >= 4.0:
            pass  # onset confirmado perto da ação
        elif rise_wide >= 8.0 and rise_near < 2.0 and onset_t is not None \
                and abs(onset_t - a) > 0.12:
            F.add("ALTO", "sfx_desalinhado_final", onset_t, onset_t,
                  f"cue '{cid}': subida de energia mais forte em "
                  f"{fmt_t(onset_t)} ({rise_wide:.0f} dB), "
                  f"{abs(onset_t - a)*1000:.0f} ms longe da ação "
                  f"{fmt_t(a)}, sem onset perto dela — SFX fora do lugar.",
                  "Re-renderizar com start = ação − peak_offset_s e "
                  "re-mixar sem deslocar a trilha.")
        elif rms_near_db - baseline_db < 3.0:
            F.add("MEDIO", "sfx_mascarado", a, a,
                  f"cue '{cid}': energia perto da ação "
                  f"({rms_near_db:.0f} dBFS) não se destaca do fundo "
                  f"({baseline_db:.0f} dBFS) — mascarado por voz/música "
                  "ou baixo demais.",
                  "Subir gain_db com parcimônia ou abrir espaço (ducking) "
                  "no instante da ação; conferir ouvindo.")
        else:
            F.add("MEDIO", "sfx_onset_nao_confirmado", a, a,
                  f"cue '{cid}': há energia perto da ação, mas sem onset "
                  f"claro em ±100 ms (subida {rise_near:.1f} dB) — pode "
                  "estar mascarado ou com ataque suave demais.",
                  "Conferir ouvindo; se inaudível, ajustar gain/ataque.")
        out_cues.append(rec)
    return {"cue_sheet": str(cues_path), "total": len(out_cues),
            "cues": out_cues}


# ------------------------------------------------------------------ análise
def analyze(video, kind="curiosidade", captions_path=None, manual_path=None,
            out_dir=None, scenes_expected=None, allow_same_setting=False,
            shorts_path=None, cues_path=None):
    video = Path(video).expanduser()
    if not video.exists():
        raise SystemExit(f"vídeo não encontrado: {video}")
    info = probe(video)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if v is None:
        raise SystemExit("sem stream de vídeo")
    duration = float(info["format"]["duration"])
    W, H, fps = v["width"], v["height"], fps_of(v)
    vertical = H > W
    F = Findings()
    metrics = {"arquivo": str(video), "duracao_s": round(duration, 2),
               "resolucao": f"{W}x{H}", "fps": round(fps, 2),
               "codec_video": v["codec_name"],
               "sha256": hashlib.sha256(video.read_bytes()).hexdigest()}

    # ---- formato
    if kind == "zumbi":
        # Episódio completo da série horizontal: Nicolas definiu em
        # 2026-12-19 que ~1 min é curto demais; mínimo de 5 min.
        if vertical:
            F.add("ALTO", "zumbi_formato", 0, duration,
                  "Episódio zumbi completo deve ser horizontal 1920x1080; "
                  "corte vertical usa --kind zumbi-corte.",
                  "Renderizar episódio em 16:9 ou analisar como corte.")
        if duration < 300:
            F.add("ALTO", "zumbi_duracao", 0, duration,
                  f"Episódio zumbi com {duration:.1f}s; mínimo obrigatório "
                  "de 300s (5 min).",
                  "Expandir roteiro/atos até 5:20–6:00 sem acelerar a voz.")
    elif kind == "zumbi-corte":
        # Nicolas 2026-12-19: cada corte vertical tem 1 minuto.
        if not vertical:
            F.add("ALTO", "zumbi_corte_formato", 0, duration,
                  "Corte zumbi deve ser vertical 1080x1920, com a cena 16:9 "
                  "centralizada.",
                  "Renderizar corte vertical centralizado.")
        if not 58 <= duration <= 62:
            F.add("ALTO", "zumbi_corte_duracao", 0, duration,
                  f"Corte zumbi com {duration:.1f}s; padrão é 1 minuto "
                  "(60s, tolerância 58–62s).",
                  "Reeditar o corte para 60s sem acelerar a voz.")
    exp = (1080, 1920) if vertical else (1920, 1080)
    if (W, H) != exp:
        F.add("ALTO", "formato", 0, duration,
              f"Resolução {W}x{H}, esperado {exp[0]}x{exp[1]}.",
              "Renderizar no formato do canal.")
    if fps < 29:
        F.add("ALTO", "fps", 0, duration, f"{fps:.1f} fps (<30).",
              "Renderizar 60 fps nativos (mínimo 30).")
    elif fps < 59:
        F.add("BAIXO", "fps", 0, duration,
              f"{fps:.1f} fps; padrão NZ é 60 fps nativos.", "")
    if a is None:
        F.add("CRITICO", "audio", 0, duration, "Vídeo sem áudio.",
              "Adicionar narração/música e loudnorm −14 LUFS.")
    else:
        metrics["audio"] = f"{a['codec_name']} {a.get('sample_rate')}Hz " \
                           f"{a.get('channels')}ch"
        if int(a.get("channels", 0)) < 2:
            F.add("MEDIO", "audio", 0, duration, "Áudio mono (padrão: estéreo).",
                  "Mix estéreo imersivo, voz centrada.")
        if int(a.get("sample_rate", 0)) < 44100:
            F.add("MEDIO", "audio", 0, duration,
                  f"Sample rate {a.get('sample_rate')} Hz (<44,1 kHz).", "")

    # ---- frames densos (métricas)
    sw, sh = (216, 384) if vertical else (384, 216)
    # episodio longo (>3min): amostra menor p/ nao estourar memoria
    sample_fps = 10 if duration <= 180 else 4
    frames = extract_frames(video, sample_fps, sw, sh)
    gray = frames.mean(axis=3, dtype=np.float32)
    # corte zumbi: cena 16:9 centralizada ocupa y 34-66%; painéis estáticos
    # topo/base não podem diluir movimento nem virar "legenda travada".
    if kind == "zumbi-corte" and vertical:
        band = gray[:, int(sh*0.34):int(sh*0.66)]
    else:
        band = gray
    diffs = np.abs(np.diff(band, axis=0)).mean(axis=(1, 2))
    lum = gray.mean(axis=(1, 2))
    metrics["frames_amostrados"] = int(len(frames))
    if shorts_path:
        meta = json.loads(Path(shorts_path).read_text(encoding="utf-8"))
        metrics["shorts"] = check_shorts(
            meta, duration, float(gray[0].mean()), float(gray[0].std()), F)
    metrics["movimento_medio"] = round(float(diffs.mean()), 2)

    # frames pretos/brancos
    for name, mask in (("pretos", lum < 6), ("brancos", lum > 249)):
        idx = np.where(mask)[0]
        if len(idx):
            F.add("ALTO", f"frame_{name}", idx[0] / sample_fps,
                  (idx[-1] + 1) / sample_fps,
                  f"{len(idx)} frames {name} na amostra "
                  f"({100 * len(idx) / len(frames):.1f}%).",
                  "Remover frames vazios/flash do render.")

    # duplicados / freeze
    dup = float(np.mean(diffs < 0.08)) if len(diffs) else 0.0
    metrics["frames_duplicados_pct"] = round(100 * dup, 1)
    if dup > 0.10:
        F.add("ALTO", "fps_duplicado", 0, duration,
              f"{100 * dup:.1f}% dos frames ~idênticos ao anterior "
              "(fps efetivo baixo/travado).", "Renderizar fps nativo real.")
    elif dup > 0.04:
        F.add("MEDIO", "fps_duplicado", 0, duration,
              f"{100 * dup:.1f}% de frames duplicados na amostra.", "")

    # cena parada (janela 1s sem movimento)
    win = sample_fps
    still_runs, run_start = [], None
    for i in range(max(0, len(diffs) - win)):
        if diffs[i:i + win].mean() < 0.55:
            if run_start is None:
                run_start = i
        elif run_start is not None:
            still_runs.append((run_start, i)); run_start = None
    if run_start is not None:
        still_runs.append((run_start, len(diffs) - win))
    for s, e in still_runs:
        length = (e - s) / sample_fps + 1.0
        if length >= 1.4:
            F.add("ALTO", "cena_parada", s / sample_fps, s / sample_fps + length,
                  f"Cena praticamente parada por ~{length:.1f}s.",
                  "Câmera/personagem/ambiente vivos em todo plano.")
    metrics["janelas_paradas"] = len(still_runs)

    # cortes/transições (picos de diff agrupados)
    cuts, i = [], 0
    thresh = max(10.0, float(np.percentile(diffs, 99)) if len(diffs) else 10)
    while i < len(diffs):
        if diffs[i] > thresh:
            j = i
            while j + 1 < len(diffs) and diffs[j + 1] > thresh * 0.45:
                j += 1
            peak = i + int(np.argmax(diffs[i:j + 1]))
            cuts.append(round((peak + 1) / sample_fps, 2))
            i = j + 3
        else:
            i += 1
    metrics["transicoes_detectadas_s"] = cuts
    n_scenes = scenes_expected or (len(cuts) + 1)
    metrics["cenas_estimadas"] = n_scenes
    min_scenes = {"curiosidade": 4, "lumi": 4, "zumbi": 20,
                  "zumbi-corte": 3, "prototipo": 1}.get(kind, 4)
    if n_scenes < min_scenes:
        F.add("ALTO", "poucas_cenas", 0, duration,
              f"Só ~{n_scenes} cena(s)/plano(s) detectado(s) "
              f"(mínimo {min_scenes} p/ {kind}; regra dura NZ).",
              "Multi-cena com cortes sincronizados às frases.")
    # flash abrupto (luminância salta e volta)
    dlum = np.abs(np.diff(lum))
    flash_idx = [int(k) for k in np.where(dlum > 70)[0]
                 if all(abs(k / sample_fps - c) > 0.35 for c in cuts)]
    for k in flash_idx[:5]:
        F.add("MEDIO", "flash", k / sample_fps, (k + 1) / sample_fps,
              "Salto brusco de luminância fora de transição (flash/pop).",
              "Conferir frame fantasma/pop de elemento.")

    # cenário repetido (hash perceptual fora da legenda, a cada 0,5s)
    top = frames[:, int(sh*0.34):int(sh*0.66)] if kind == "zumbi-corte" and vertical else frames[:, :int(sh * 0.72)]
    step = sample_fps // 2
    hashes = [ahash(top[i]) for i in range(0, len(frames), step)]
    times_h = [i / sample_fps for i in range(0, len(frames), step)]
    similar_pairs = [(times_h[x], times_h[y])
                     for x in range(len(hashes)) for y in range(x + 6, len(hashes))
                     if hamming(hashes[x], hashes[y]) <= 6]
    covered = set()
    for x in range(len(hashes)):
        if any(hamming(hashes[x], hashes[y]) <= 6
               for y in range(len(hashes)) if abs(y - x) >= 6):
            covered.add(x)
    rep_ratio = len(covered) / max(1, len(hashes))
    metrics["cenario_repetido_ratio"] = round(rep_ratio, 2)
    if duration >= 12 and rep_ratio > 0.55:
        sev = "MEDIO" if (allow_same_setting or kind in ("lumi", "prototipo")) \
            else "ALTO"
        F.add(sev, "cenario_repetido", 0, duration,
              f"{100 * rep_ratio:.0f}% das amostras (0,5s) têm cenário "
              "perceptualmente igual a outro momento ≥3s distante "
              f"({len(similar_pairs)} pares).",
              "Variar cenário/composição por microcena; progresso visível "
              "mudando o estado do mundo.")

    # ---- legenda na imagem (máscara de texto claro/amarelo no terço inferior)
    zone = frames[:, int(sh*0.56):int(sh*0.66)] if kind == "zumbi-corte" and vertical else frames[:, int(sh * 0.78):int(sh * 0.97)]
    bright = ((zone.min(axis=3) > 175) |
              ((zone[:, :, :, 0] > 200) & (zone[:, :, :, 1] > 150) &
               (zone[:, :, :, 2] < 130)))
    presence = bright.mean(axis=(1, 2))
    has_cap = presence > 0.002
    metrics["legenda_presente_pct"] = round(100 * float(has_cap.mean()), 1)
    # segmentos com a MESMA máscara (legenda travada na imagem)
    mask_small = bright[:, ::4, ::4].reshape(len(frames), -1)
    seg_start = 0
    for i in range(1, len(frames) + 1):
        changed = i == len(frames) or \
            np.mean(mask_small[i] != mask_small[seg_start]) > 0.004 or \
            has_cap[i] != has_cap[seg_start]
        if changed:
            seg_len = (i - seg_start) / sample_fps
            if has_cap[seg_start] and seg_len > 3.2:
                F.add("ALTO", "legenda_travada_imagem",
                      seg_start / sample_fps, i / sample_fps,
                      f"Mesma legenda imóvel por {seg_len:.1f}s na imagem.",
                      "Trocar blocos no ritmo da fala (2–5 palavras).")
            seg_start = i
    # ausência longa de legenda
    absent, a_start = [], None
    for i, h in enumerate(has_cap):
        if not h and a_start is None:
            a_start = i
        elif h and a_start is not None:
            absent.append((a_start / sample_fps, i / sample_fps)); a_start = None
    if a_start is not None:
        absent.append((a_start / sample_fps, duration))
    # silêncios derivados do PCM (uma decodificação só, sem silencedetect)
    pcm, sr = audio_pcm(video) if a is not None else (None, 16000)
    silences = []
    if pcm is not None:
        mono0 = pcm.mean(axis=1); wn = sr // 20
        nw = len(mono0) // wn
        db0 = 20 * np.log10(np.sqrt(np.mean(
            mono0[:nw * wn].reshape(nw, wn) ** 2, axis=1)) + 1e-9)
        s0 = None
        for i, quiet in enumerate(db0 < -38):
            if quiet and s0 is None:
                s0 = i
            elif not quiet and s0 is not None:
                if (i - s0) / 20 >= 0.35:
                    silences.append((s0 / 20, i / 20))
                s0 = None
        if s0 is not None and (nw - s0) / 20 >= 0.35:
            silences.append((s0 / 20, nw / 20))
    metrics["silencios"] = [[round(s, 2), round(e, 2)] for s, e in silences]
    for s, e in absent:
        if e - s > 1.6 and s > 0.3 and e < duration - 0.3:
            speech = (e - s) - sum(max(0.0, min(e, se) - max(s, ss))
                                   for ss, se in silences)
            if speech > 1.0:
                F.add("ALTO", "legenda_ausente_imagem", s, e,
                      f"Sem legenda visível por {e - s:.1f}s com voz ativa.",
                      "Legendar toda a narração.")

    # ---- legendas declaradas (timestamps)
    cap_info = {}
    if captions_path:
        blocks = load_captions(captions_path)
        cap_info = check_captions(blocks, duration, silences, F)
        metrics["legendas"] = cap_info
    else:
        F.add("MEDIO", "legenda_sem_timestamps", 0, duration,
              "Sem --captions: sincronia conferida só pela imagem/áudio. "
              "Passe os blocos p/ QA completo de timestamps.", "")

    # ---- áudio: loudness, clipping, música sob a voz
    if a is not None:
        ln = loudnorm(video)
        if ln:
            li, tp = float(ln["input_i"]), float(ln["input_tp"])
            metrics["loudness_lufs"] = li
            metrics["true_peak_db"] = tp
            metrics["lra"] = float(ln["input_lra"])
            if abs(li - (-14.0)) > 1.5:
                F.add("ALTO", "loudness", 0, duration,
                      f"Loudness {li:.2f} LUFS (alvo −14 ±1,5).",
                      "Loudnorm 2 passadas p/ −14 LUFS.")
            elif abs(li - (-14.0)) > 0.8:
                F.add("MEDIO", "loudness", 0, duration,
                      f"Loudness {li:.2f} LUFS (alvo −14).", "")
            if tp > -0.8:
                F.add("ALTO", "true_peak", 0, duration,
                      f"True peak {tp:.2f} dB (>−0,8: risco de clipping).",
                      "TP ≤ −1,0 dB no loudnorm.")
        if pcm is not None:
            clipped = float(np.mean(np.abs(pcm) >= 0.999))
            metrics["clipping_pct"] = round(100 * clipped, 3)
            if clipped > 0.0005:
                F.add("ALTO", "clipping", 0, duration,
                      f"{100 * clipped:.2f}% das amostras clipadas.",
                      "Baixar ganho/limitador.")
            mono = pcm.mean(axis=1)
            win_n = sr // 10
            nwin = len(mono) // win_n
            rms = np.sqrt(np.mean(mono[:nwin * win_n].reshape(nwin, win_n) ** 2,
                                  axis=1) + 1e-12)
            db = 20 * np.log10(rms + 1e-9)
            loud = db[db > -32]
            voice_db = float(np.median(loud)) if len(loud) else float(db.max())
            core = db[3:-3] if len(db) > 10 else db
            floor_db = float(np.percentile(core, 8))
            gap = voice_db - floor_db
            metrics["voz_mediana_db"] = round(voice_db, 1)
            metrics["piso_musica_db"] = round(floor_db, 1)
            metrics["musica_abaixo_da_voz_db"] = round(gap, 1)
            if gap < 8:
                F.add("ALTO", "musica_alta", 0, duration,
                      f"Piso (música/SFX nas pausas) só {gap:.1f} dB abaixo "
                      "da voz — música competindo com a narração.",
                      "Ducking: música ~19–21 dB abaixo da voz.")
            elif gap < 12:
                F.add("MEDIO", "musica_alta", 0, duration,
                      f"Música ~{gap:.1f} dB abaixo da voz (alvo 19–21 dB).",
                      "Abaixar música/ducking mais forte.")
            if pcm.shape[1] == 2 and pcm[:, 0].std() > 0 and pcm[:, 1].std() > 0:
                corr = float(np.corrcoef(pcm[:, 0], pcm[:, 1])[0, 1])
                metrics["correlacao_estereo"] = round(corr, 3)
                if corr > 0.995:
                    F.add("MEDIO", "audio_estreito", 0, duration,
                          f"Correlação estéreo {corr:.3f} (quase mono).",
                          "Espacializar música/SFX, voz centrada.")

    # ---- cue sheet SFX (schema/licença/pico/onset no mix final)
    if cues_path:
        metrics["sfx"] = check_cues(cues_path, duration, pcm, sr, F)

    # ---- folhas p/ revisão visual obrigatória
    out = Path(out_dir) if out_dir else \
        Path(__file__).parent / "reports" / \
        f"{video.stem}-{datetime.now().strftime('%Y%m%d-%H%M%S')}"
    out.mkdir(parents=True, exist_ok=True)
    sheets = []
    # uma passagem só: frames 4 fps p/ folhas densas/legenda/início-meio-fim
    dw, dh = (270, 480) if vertical else (480, 270)
    dense_fps = 4 if duration <= 180 else 2
    dense = extract_frames(video, dense_fps, dw, dh)
    dense_imgs = [(i / dense_fps, Image.fromarray(dense[i])) for i in range(len(dense))]
    del dense
    for k in range(0, len(dense_imgs), 20):              # 5s por folha
        p = tile_sheet(dense_imgs[k:k + 20],
                       out / f"folha-densa-{k // 20 + 1:02d}.png", cols=5)
        if p:
            sheets.append(p)
    if cuts:  # transições: seeks pontuais ao redor de cada corte
        t_times = []
        for c in cuts:
            t_times += [max(0.05, c - 0.20), max(0.05, c - 0.05),
                        min(duration - 0.05, c + 0.15),
                        min(duration - 0.05, c + 0.40)]
        p = make_sheet(video, t_times, out / "folha-transicoes.png",
                       cols=4, width=300)
        if p:
            sheets.append(p)
    # faixa de legenda a cada 0,5s a partir dos frames densos
    strip = [(t, im.crop((0, int(im.height * 0.70), im.width, im.height))
              .resize((480, int(480 * im.height * 0.30 / im.width))))
             for t, im in dense_imgs[::2]]
    p = tile_sheet(strip, out / "folha-legenda.png", cols=4)
    if p:
        sheets.append(p)
    if dense_imgs:  # 1º frame grande + tamanho de miniatura do feed
        first = dense_imgs[0][1]
        thumb = first.resize((135, int(135 * first.height / first.width)))
        p = tile_sheet([(0.0, first.resize(
                            (360, int(360 * first.height / first.width)))),
                        (0.0, thumb)],
                       out / "folha-primeiro-frame-capa-feed.png", cols=2)
        if p:
            sheets.append(p)
    picks = [dense_imgs[1], dense_imgs[len(dense_imgs) // 2], dense_imgs[-2]] \
        if len(dense_imgs) > 4 else dense_imgs
    p = tile_sheet([(t, im.resize((360, int(360 * im.height / im.width))))
                    for t, im in picks],
                   out / "folha-inicio-meio-fim.png", cols=3)
    if p:
        sheets.append(p)
    metrics["folhas"] = sheets

    # ---- revisão visual do agente (obrigatória p/ aprovar)
    manual = None
    if manual_path:
        manual = json.loads(Path(manual_path).read_text(encoding="utf-8"))
        checks = manual.get("checks", {})
        for key in MANUAL_CHECKS + (SHORTS_MANUAL_CHECKS if shorts_path else []):
            c = checks.get(key)
            if c is None:
                F.add("ALTO", "revisao_visual_incompleta", 0, duration,
                      f"Check visual '{key}' não preenchido no --manual.",
                      "Agente QA deve olhar as folhas e preencher tudo.")
            elif not c.get("ok", False):
                has_finding = any(f.get("category") == key
                                  for f in manual.get("findings", []))
                if not has_finding:
                    F.add("ALTO", key, 0, duration,
                          f"Check '{key}' reprovado sem finding detalhado: "
                          f"{c.get('nota', '')}",
                          "Detalhar erro com timestamp/severidade.")
        for f in manual.get("findings", []):
            item = {"severity": f.get("severity", "ALTO"),
                    "category": f.get("category", "visual"),
                    "t_start": round(float(f.get("t_start", 0)), 2),
                    "t_end": round(float(f.get("t_end", f.get("t_start", 0))), 2),
                    "description": f.get("description", ""),
                    "fix": f.get("fix", ""), "source": "revisao_visual"}
            item["timestamp"] = fmt_t(item["t_start"]) if \
                abs(item["t_end"] - item["t_start"]) < 0.05 else \
                f"{fmt_t(item['t_start'])}–{fmt_t(item['t_end'])}"
            F.items.append(item)

    F.items.sort(key=lambda f: (SEV_ORDER.get(f["severity"], 9), f["t_start"]))
    blocking = F.blocking()
    if blocking:
        verdict, code = "REPROVADO", 2
    elif manual is None:
        verdict, code = "PENDENTE-REVISAO-VISUAL", 3
    else:
        verdict, code = "APROVADO", 0

    report = {
        "veredito": verdict, "exit_code": code,
        "agendamento": "LIBERADO" if code == 0 else "BLOQUEADO",
        "kind": kind, "gerado_em": datetime.now(timezone.utc).isoformat(),
        "metrics": metrics,
        "revisao_visual": ({"reviewer": manual.get("reviewer"),
                            "checks": manual.get("checks"),
                            "folhas_revisadas": manual.get("folhas_revisadas")}
                           if manual else None),
        "findings": F.items,
    }
    (out / "qa-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (out / "qa-report.md").write_text(render_md(report), encoding="utf-8")
    report["_out_dir"] = str(out)
    return report


def render_md(r):
    m = r["metrics"]
    lines = [f"# QA NZ — {Path(m['arquivo']).name}",
             f"\n**Veredito: {r['veredito']}** · agendamento "
             f"**{r['agendamento']}** · tipo `{r['kind']}` · {r['gerado_em']}",
             f"\n- {m['resolucao']} · {m['fps']} fps · {m['duracao_s']}s · "
             f"{m.get('audio', 'sem áudio')}",
             f"- Loudness {m.get('loudness_lufs', '?')} LUFS · TP "
             f"{m.get('true_peak_db', '?')} dB · música "
             f"{m.get('musica_abaixo_da_voz_db', '?')} dB abaixo da voz · "
             f"correlação estéreo {m.get('correlacao_estereo', '?')}",
             f"- Cenas estimadas {m.get('cenas_estimadas')} · transições "
             f"{m.get('transicoes_detectadas_s')} · movimento médio "
             f"{m.get('movimento_medio')} · duplicados "
             f"{m.get('frames_duplicados_pct')}% · cenário repetido "
             f"{m.get('cenario_repetido_ratio')}",
             f"- Legenda presente {m.get('legenda_presente_pct')}% do tempo"
             + (f" · {m['legendas']['blocos']} blocos, máx "
                f"{m['legendas']['dur_max_s']}s" if "legendas" in m else "")]
    lines.append("\n## Folhas p/ revisão visual")
    lines += [f"- `{s}`" for s in m.get("folhas", [])]
    if m.get("sfx"):
        lines.append("\n## SFX (cue sheet)")
        lines.append(f"- `{m['sfx']['cue_sheet']}` · "
                     f"{m['sfx'].get('total', len(m['sfx']['cues']))} cue(s)")
        for c in m["sfx"]["cues"]:
            lines.append(
                f"- **{c['id']}** ação {fmt_t(c['action_time_s'])} · start "
                f"{c['start_s']:.3f}s (ação − pico {c['peak_offset_s']:.3f}s) "
                f"· {c.get('source_id')} ({c.get('license')}) gain "
                f"{c['gain_db']} dB pan {c['pan']} · pico fonte medido "
                f"{c.get('fonte_pico_medido_s', '?')}s (erro "
                f"{c.get('pico_erro_ms', '?')} ms) · final: pico perto da "
                f"ação {c.get('final_pico_perto_acao_dbfs', '?')} dBFS, "
                f"fundo {c.get('final_fundo_dbfs', '?')} dBFS, subida "
                f"{c.get('final_subida_perto_db', '?')} dB, onset mais "
                f"forte offset {c.get('final_onset_offset_ms', '?')} ms")
    if r.get("revisao_visual"):
        lines.append("\n## Revisão visual (agente QA)")
        for k, c in (r["revisao_visual"].get("checks") or {}).items():
            lines.append(f"- {'OK ' if c.get('ok') else 'FALHA'} **{k}**: "
                         f"{c.get('nota', '')}")
    else:
        lines.append("\n## Revisão visual\n- ⚠️ NÃO FEITA — veredito não pode "
                     "ser APROVADO sem o agente olhar as folhas "
                     "(roupa/corpo, contato, progresso, bugs).")
    lines.append("\n## Erros/observações (timestamp · severidade)")
    if not r["findings"]:
        lines.append("- Nenhum.")
    for f in r["findings"]:
        lines.append(f"- **[{f['severity']}] {f['timestamp']}** "
                     f"`{f['category']}` ({f['source']}): {f['description']}"
                     + (f" → Correção: {f['fix']}" if f.get("fix") else ""))
    lines.append("\n## Regra do gate\nBug CRITICO/ALTO ou revisão visual "
                 "pendente = **não agendar**. Corrigir, re-renderizar e "
                 "rodar o QA de novo no arquivo final.")
    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description="QA NZ obrigatório pré-postagem")
    sub = ap.add_subparsers(dest="cmd")
    an = sub.add_parser("analyze", help="analisar vídeo final")
    an.add_argument("video")
    an.add_argument("--kind", default="curiosidade",
                    choices=["curiosidade", "lumi", "zumbi", "zumbi-corte",
                             "prototipo"])
    an.add_argument("--captions", help="JSON de blocos ou spec NZ (mel.json)")
    an.add_argument("--manual", help="JSON da revisão visual do agente QA")
    an.add_argument("--shorts", help="JSON de publicação Shorts (título-gancho, "
                    "capa, comentário uma palavra, relacionado, divulgação IA, "
                    "programação, análise 48h)")
    an.add_argument("--cues", help="cue sheet SFX (../sfx/README.md): schema, "
                    "licença original/CC0 via manifest, pico declarado x "
                    "medido, onset/energia no áudio final perto da ação")
    an.add_argument("--out", help="pasta do relatório/folhas")
    an.add_argument("--scenes", type=int, help="nº de cenas declarado")
    an.add_argument("--allow-same-setting", action="store_true",
                    help="mesmo cenário é intencional (ex.: episódio Lumi) "
                         "— repetição vira MEDIO, progresso continua manual")
    gt = sub.add_parser("gate", help="checar qa-report.json (exit 0 = liberado)")
    gt.add_argument("report")
    args = ap.parse_args(argv)

    if args.cmd == "gate":
        r = json.loads(Path(args.report).read_text(encoding="utf-8"))
        print(f"{r['veredito']} — agendamento {r['agendamento']}")
        return int(r["exit_code"])
    if args.cmd != "analyze":
        ap.print_help()
        return 64
    r = analyze(args.video, kind=args.kind, captions_path=args.captions,
                manual_path=args.manual, out_dir=args.out,
                scenes_expected=args.scenes,
                allow_same_setting=args.allow_same_setting,
                shorts_path=args.shorts, cues_path=args.cues)
    print(render_md(r))
    print(f"Relatório: {r['_out_dir']}/qa-report.md (+ .json e folhas)")
    return int(r["exit_code"])


if __name__ == "__main__":
    sys.exit(main())
