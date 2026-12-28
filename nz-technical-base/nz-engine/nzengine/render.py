"""Render determinístico frame(t): câmera cinematográfica (1 movimento/plano),
parallax multicamada, partículas/atmosfera, legenda limpa palavra a palavra,
gradação (vinheta + grão estático anti-banding). Código original NZ.
"""
import math, subprocess, hashlib
from pathlib import Path
from PIL import Image, ImageDraw
from . import spec as spec_mod
from .drawkit import font, hex2rgb, sparkle, outlined_text, text_size
from .easing import clamp01, lerp, ease_in_out, ease_out_back, smoothstep
from .elements import PAINTERS
from .rig import draw_bee

CAMERA = {  # move: (escala0, escala1, dx0, dx1, dy0, dy1)
    "push_in":   (1.00, 1.14, 0, 0, 10, -14),
    "pull_out":  (1.15, 1.01, 0, 0, -10, 8),
    "pan_left":  (1.07, 1.07, 62, -62, 0, 0),
    "pan_right": (1.07, 1.07, -62, 62, 0, 0),
    "tilt_up":   (1.07, 1.10, 0, 0, 58, -58),
    "tilt_down": (1.07, 1.10, 0, 0, -58, 58),
    "arc":       (1.04, 1.13, -48, 48, 22, -22),
}

class Ctx:
    def __init__(self, renderer, scene, lt, t):
        self.r = renderer; self.W, self.H = renderer.W, renderer.H
        self.scene = scene; self.lt = lt; self.t = t; self.dur = scene["duration"]
        cam = scene.get("camera", {})
        s0, s1, x0, x1, y0, y1 = CAMERA.get(cam.get("move", "push_in"), CAMERA["push_in"])
        amt = cam.get("amount", 1.0)
        p = ease_in_out(clamp01(lt / max(self.dur, 0.01)))
        self.cam_scale = lerp(s0, s1, p) if amt == 1 else 1 + (lerp(s0, s1, p) - 1) * amt
        self.cam_x = lerp(x0, x1, p) * amt
        self.cam_y = lerp(y0, y1, p) * amt
        shake = cam.get("shake", 0.0)
        if shake:
            self.cam_x += (math.sin(t*2.3) + math.sin(t*3.7+1.3)*0.6) * shake
            self.cam_y += (math.cos(t*2.9+0.5) + math.sin(t*4.3)*0.5) * shake * 0.7
        self.img = None; self.d = None

    def _sf(self, depth):
        return 1 + (self.cam_scale - 1) * (0.35 + 0.65 * depth)

    def P(self, x, y, depth=0.6):
        sf = self._sf(depth)
        return (self.W/2 + (x - self.W/2) * sf + self.cam_x * (depth - 0.45),
                920 + (y - 920) * sf + self.cam_y * (depth - 0.45))

    def S(self, size, depth=0.6):
        return size * self._sf(depth)

def _hash01(n):
    return (math.sin(n * 127.1 + 311.7) * 43758.5453) % 1.0

class Renderer:
    def __init__(self, spec, envelope=None):
        self.spec = spec
        self.W = spec["meta"]["width"]; self.H = spec["meta"]["height"]
        self.fps = spec["meta"]["fps"]
        self.envelope = envelope or []
        self._grade = self._make_vignette()
        self._grade.alpha_composite(self._make_grain())

    def _make_vignette(self):
        small = Image.new("L", (270, 480), 0)
        px = small.load()
        for y in range(480):
            for x in range(270):
                dx, dy = (x-135)/135, (y-240)/240
                dist = math.sqrt(dx*dx*0.85 + dy*dy)
                px[x, y] = int(150 * clamp01((dist - 0.62) / 0.55) ** 1.6)
        mask = small.resize((self.W, self.H), Image.BILINEAR)
        overlay = Image.new("RGBA", (self.W, self.H), (8, 4, 16, 0))
        overlay.putalpha(mask)
        return overlay

    def _make_grain(self):
        import random
        rng = random.Random(20261219)  # grão ESTÁTICO (nunca ciclar tiles: flicker)
        tile = Image.new("L", (270, 480))
        tile.putdata([rng.randrange(0, 46) for _ in range(270*480)])
        mask = tile.resize((self.W, self.H), Image.NEAREST)
        overlay = Image.new("RGBA", (self.W, self.H), (255, 250, 240, 0))
        overlay.putalpha(mask.point(lambda v: v // 4))
        return overlay

    def mouth_open(self, t):
        if not self.envelope: return 0.0
        i = int(t * 100)
        vals = self.envelope[max(0, i-2):i+3]
        return clamp01((sum(vals) / max(len(vals), 1)) * 1.9) if vals else 0.0

    def frame(self, t, caption=True):
        """Frame determinístico no instante t (segundos)."""
        idx, scene, lt, start = spec_mod.scene_at(self.spec, t)
        ctx = Ctx(self, scene, lt, t)
        ctx.img = Image.new("RGB", (self.W, self.H), (20, 12, 30))
        ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
        elements = sorted(scene.get("elements", []), key=lambda e: e.get("depth", 0.5))
        char = scene.get("character") or {}
        char_depth = char.get("depth", 0.85)
        drawn_char = False
        for el in elements:
            if char and not drawn_char and el.get("depth", 0.5) > char_depth:
                self._draw_character(ctx, scene, lt, t, start); drawn_char = True
            painter = PAINTERS.get(el["type"])
            if painter is None:
                raise ValueError(f"elemento desconhecido: {el['type']}")
            painter(ctx, el)
            ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
        if char and not drawn_char:
            self._draw_character(ctx, scene, lt, t, start)
        self._particles(ctx, scene, t)
        base = ctx.img.convert("RGBA")
        base.alpha_composite(self._grade)
        img = base.convert("RGB")
        if caption: self._caption(img, scene, lt)
        if lt < 0.07 and idx > 0:  # clarão curto do corte (assentamento)
            flash = Image.new("RGB", (self.W, self.H), (255, 246, 220))
            img = Image.blend(img, flash, 0.16 * (1 - lt / 0.07))
        return img

    def _draw_character(self, ctx, scene, lt, t, start):
        ch = scene["character"]
        depth = ch.get("depth", 0.85)
        enter = ch.get("enter", "pop")
        p = ease_out_back(clamp01(lt / 0.55))
        x, y = ch.get("x", 540), ch.get("y", 980)
        if enter == "left": x = lerp(x - 520, x, ease_in_out(clamp01(lt/0.6)))
        elif enter == "right": x = lerp(x + 520, x, ease_in_out(clamp01(lt/0.6)))
        elif enter == "bottom": y = lerp(y + 560, y, ease_in_out(clamp01(lt/0.6)))
        # deslocamento por keyframes simples (from -> to na cena)
        if "to_x" in ch: x = lerp(x, ch["to_x"], ease_in_out(clamp01(lt / ctx.dur)))
        if "to_y" in ch: y = lerp(y, ch["to_y"], ease_in_out(clamp01(lt / ctx.dur)))
        cx, cy = ctx.P(x, y, depth)
        scale = ctx.S(ch.get("scale", 1.0), depth) * (0.55 + 0.45 * p if enter == "pop" else 1.0)
        ground_y = None
        if ch.get("grounded"):
            _, ground_y = ctx.P(x, ch.get("ground_y", y + 265), depth)
        words = scene.get("caption", {}).get("words", [])
        active = None
        for w in words:
            if w["t0"] <= lt <= w["t1"]: active = w["text"]
        if ctx.img.mode != "RGBA":
            ctx.img = ctx.img.convert("RGBA")
        draw_bee(ctx.img, cx, cy, scale, t, pose=ch.get("pose", "present"),
                 expression=ch.get("expression", "happy"),
                 mouth_open=self.mouth_open(t), viseme=spec_mod.viseme_for(active),
                 look=tuple(ch.get("look", (0, 0))), flip=ch.get("flip", 1),
                 grounded=bool(ch.get("grounded")), ground_y=ground_y,
                 seed=ch.get("seed", 1))
        ctx.d = ImageDraw.Draw(ctx.img, "RGBA")

    def _particles(self, ctx, scene, t):
        cfg = scene.get("particles") or {}
        count = cfg.get("count", 0)
        if not count: return
        kind = cfg.get("type", "pollen")
        d = ImageDraw.Draw(ctx.img, "RGBA") if ctx.img.mode == "RGBA" else ctx.d
        if ctx.img.mode != "RGBA":
            ctx.img = ctx.img.convert("RGBA"); d = ImageDraw.Draw(ctx.img, "RGBA")
        col = hex2rgb(cfg.get("color", "#ffe9a8"))
        for i in range(count):
            depth = 0.25 + _hash01(i * 3 + 1) * 1.05
            bx = _hash01(i * 7 + 2) * 1240 - 80
            by = _hash01(i * 11 + 3) * 2050 - 60
            speed = cfg.get("speed", 26) * (0.5 + depth)
            if kind in ("pollen", "dust", "embers"):
                yy = (by - t * speed) % 2050 - 60
                xx = bx + math.sin(t * (0.7 + _hash01(i)) + i) * 34
            elif kind == "bubbles":
                yy = 2050 - ((by + t * speed * 1.6) % 2050)
                xx = bx + math.sin(t * 2.2 + i * 1.7) * 16
            else:  # sparkles fixos cintilando
                xx, yy = bx, by
            x, y = ctx.P(xx, yy, depth)
            r = ctx.S(cfg.get("size", 5) * (0.5 + _hash01(i * 13) * 1.1), depth)
            tw = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t * (2 + _hash01(i*17)*3) + i * 2.4))
            if kind == "sparkles":
                if tw > 0.55: sparkle(d, x, y, r * 3.2 * tw, color=col + (int(230*tw),), rot=t*0.6+i)
            elif kind == "bubbles":
                d.ellipse([x-r, y-r, x+r, y+r], outline=col + (int(190*tw),), width=2)
                d.ellipse([x-r*0.4, y-r*0.5, x-r*0.05, y-r*0.15], fill=(255, 255, 255, int(160*tw)))
            else:
                d.ellipse([x-r, y-r, x+r, y+r], fill=col + (int(200*tw),))
        ctx.d = d

    def _caption(self, img, scene, lt):
        words = scene.get("caption", {}).get("words", [])
        if not words: return
        block, active = spec_mod.caption_block(words, lt, size=4)
        if not block or lt < block[0]["t0"] - 0.02: return
        d = ImageDraw.Draw(img, "RGBA")
        size = 68
        while size > 40:
            fnt = font(size, black=True)
            widths = [text_size(d, w["text"].upper(), fnt)[0] for w in block]
            total = sum(widths) + 22 * (len(block) - 1)
            if total <= 950: break
            size -= 6
        # entrada suave do bloco + pop da palavra ativa
        fade = clamp01((lt - block[0]["t0"]) / 0.12)
        y = 1568
        x = (self.W - total) / 2
        for i, w in enumerate(block):
            is_active = (i == active)
            col = (255, 211, 61) if (is_active or w.get("keyword")) else (255, 255, 255)
            alpha = int(255 * fade * (1.0 if i <= active else 0.82))
            pop = 1.0
            if is_active:
                pop = 1 + 0.10 * (1 - clamp01((lt - w["t0"]) / 0.16))
            f = font(int(size * pop), black=True) if pop != 1.0 else fnt
            ww = text_size(d, w["text"].upper(), f)[0]
            outlined_text(d, (x + widths[i]/2, y), w["text"].upper(), f,
                          col + (alpha,), stroke=(26, 16, 6), stroke_w=4)
            x += widths[i] + 22

    # ---------- saídas ----------
    def contact_sheet(self, out_path, step=0.5, cols=6, thumb_w=270):
        total = spec_mod.duration(self.spec)
        times = [round(i * step, 3) for i in range(int(total / step))]
        thumb_h = int(thumb_w * self.H / self.W)
        rows = math.ceil(len(times) / cols)
        sheet = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 30)), (24, 24, 30))
        d = ImageDraw.Draw(sheet)
        for i, t in enumerate(times):
            fr = self.frame(t).resize((thumb_w, thumb_h), Image.LANCZOS)
            cx, cy = (i % cols) * thumb_w, (i // cols) * (thumb_h + 30)
            sheet.paste(fr, (cx, cy))
            idx, scene, lt, _ = spec_mod.scene_at(self.spec, t)
            d.text((cx + 8, cy + thumb_h + 6), f"{t:.1f}s cena{idx+1} {scene.get('id','')}",
                   font=font(19), fill=(255, 230, 170))
        sheet.save(out_path)
        return out_path

    def cover(self, out_path, t=1.2, title="MEL DE\n3.000 ANOS?!", subtitle="ainda comestível?"):
        img = self.frame(t, caption=False).convert("RGBA")
        d = ImageDraw.Draw(img, "RGBA")
        # faixa superior escura suave p/ leitura (capa, não legenda)
        for i in range(720):
            a = int(158 * (1 - i / 720) ** 1.5)
            d.line([(0, i), (self.W, i)], fill=(24, 10, 2, a))
        lines = title.split("\n")
        for i, line in enumerate(lines):
            outlined_text(d, (self.W/2, 215 + i * 150), line, font(138, black=True),
                          (255, 211, 61, 255) if i == 1 else (255, 255, 255, 255),
                          stroke=(40, 20, 2), stroke_w=10)
        outlined_text(d, (self.W/2, 215 + len(lines) * 150 + 26), subtitle,
                      font(62, black=True), (255, 255, 255, 255), stroke=(40, 20, 2), stroke_w=6)
        img.convert("RGB").save(out_path)
        return out_path

# ---------- encode paralelo determinístico ----------
_WORKER = {}
def _worker_init(spec, envelope):
    _WORKER["r"] = Renderer(spec, envelope)
def _worker_frame(args):
    i, t = args
    return _WORKER["r"].frame(t).tobytes()

def render_video(spec, out_path, envelope=None, workers=4, crf=14):
    """Renderiza frames em paralelo (ordem preservada) e codifica H.264."""
    import multiprocessing as mp
    total = spec_mod.duration(spec); fps = spec["meta"]["fps"]
    n = int(round(total * fps))
    W, H = spec["meta"]["width"], spec["meta"]["height"]
    cmd = ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(fps), "-i", "-", "-an", "-c:v", "libx264", "-profile:v", "high",
           "-pix_fmt", "yuv420p", "-crf", str(crf), "-preset", "fast",
           "-maxrate", "24M", "-bufsize", "48M", "-g", str(fps * 2), "-sc_threshold", "0",
           "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
           str(out_path)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    tasks = [(i, i / fps) for i in range(n)]
    try:
        if workers > 1:
            with mp.Pool(workers, initializer=_worker_init, initargs=(spec, envelope)) as pool:
                for raw in pool.imap(_worker_frame, tasks, chunksize=2):
                    proc.stdin.write(raw)
        else:
            r = Renderer(spec, envelope)
            for _, t in tasks:
                proc.stdin.write(r.frame(t).tobytes())
    finally:
        proc.stdin.close(); proc.wait()
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg falhou ({proc.returncode})")
    return {"frames": n, "duration": total, "fps": fps, "path": str(out_path)}

def frame_hash(renderer, t):
    return hashlib.sha256(renderer.frame(t).tobytes()).hexdigest()[:16]
