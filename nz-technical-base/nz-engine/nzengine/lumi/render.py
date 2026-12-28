"""Episode renderer: 1080x1920, 60fps, voice-envelope lipsync, clean
captions, synthesized immersive stereo, loudnorm -14 LUFS, QA gate."""
import math, os, subprocess, wave
from dataclasses import dataclass, field
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from .scene import Village, GROUND_Y, WORLD_W, WORLD_H
from .rig import Explorer, Pose
from .camera import Camera3Acts, ease, lerp
from .captions import CaptionTrack
from .qa import qa_frame, qa_episode

SR = 48000
def _make_glow():
    g = Image.new("RGBA", (256, 256), (0, 0, 0, 0)); gd = ImageDraw.Draw(g)
    gd.ellipse([8, 8, 248, 248], fill=(255, 190, 90, 80))
    return g.filter(ImageFilter.GaussianBlur(48))
_GLOW = _make_glow()
_VIG = {}
def _vignette(w, h):
    if (w, h) not in _VIG:
        v = Image.new("RGBA", (w, h), (0, 0, 0, 110)); vd = ImageDraw.Draw(v)
        vd.ellipse([-420, -260, w+420, h+260], fill=(0, 0, 0, 0))
        _VIG[(w, h)] = v.filter(ImageFilter.GaussianBlur(90))
    return _VIG[(w, h)]
CUES = [  # (start, voice_file, caption, keyword)
    (0.4, "line1.mp3", "Na vila onde a noite nunca acabava", "noite"),
    (4.0, "line2.mp3", "Lumi seguia pegadas que brilhavam", "pegadas"),
    (7.6, "line3.mp3", "A sombra de chapéu parou... e olhou", "sombra"),
    (12.2, "line4.mp3", "Entra... ou tranca a porta? Comenta!", "tranca"),
]
DUR = 15.2

@dataclass
class EpisodeSpec:
    voice_dir: str
    out_mp4: str
    fps: int = 60
    width: int = 1080
    height: int = 1920
    cover_png: str = ""
    sheet_png: str = ""
    start_frame: int = 0
    end_frame: int = -1      # -1 = all
    segment: bool = False    # video-only chunk (concat later, low memory)

def _load_wav(path):
    with wave.open(path) as w:
        n, ch = w.getnframes(), w.getnchannels()
        a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
        return a.reshape(-1, ch).mean(axis=1) if ch > 1 else a

def build_audio(spec):
    """Voice + original synthesized ambience/SFX, stereo, ducked pad."""
    total = int(DUR * SR); mix = np.zeros((total, 2), np.float32)
    voice = np.zeros(total, np.float32); rng = np.random.default_rng(7)
    for start, fname, _, _ in CUES:
        src = os.path.join(spec.voice_dir, fname)
        wav = src.rsplit(".", 1)[0] + ".wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-ar", str(SR),
                        "-ac", "1", wav], check=True)
        a = _load_wav(wav); i0 = int(start * SR)
        n = min(len(a), total - i0); voice[i0:i0+n] += a[:n]
    # wind: decorrelated filtered noise L/R, slow pan swell
    for ch in range(2):
        noise = rng.standard_normal(total).astype(np.float32)
        k = np.exp(-np.arange(4000) / 900); k = (k / k.sum()).astype(np.float32)
        nfft = 1 << int(np.ceil(np.log2(total + len(k))))
        wind = np.fft.irfft(np.fft.rfft(noise, nfft) *
                            np.fft.rfft(k, nfft), nfft)[:total].astype(np.float32) * 2.2
        swell = 0.5 + 0.5 * np.sin(2*np.pi*0.07*np.arange(total)/SR + ch*1.7)
        mix[:, ch] += wind * swell * 0.16
    t = np.arange(total) / SR
    cs = np.concatenate([[0], np.cumsum(np.abs(voice), dtype=np.float64)])
    ma = (cs[4800:] - cs[:-4800]) / 4800
    duck = 1.0 - 0.55 * np.minimum(1, np.pad(ma, (2400, total - len(ma) - 2400),
           mode="edge") * 6)
    for f, g in ((55, .20), (110, .10), (164.8, .05), (220, .035)):  # A-minor drone
        tone = np.sin(2*np.pi*f*t + np.sin(2*np.pi*0.11*t)) * g * duck
        mix[:, 0] += tone; mix[:, 1] += np.roll(tone, 700)
    def note(at, f, dur, g, pan=0.0):  # soft piano-ish sine+harmonic
        i0, n = int(at*SR), int(dur*SR); tt = np.arange(n)/SR
        env = np.exp(-tt*3.2) * np.minimum(1, tt*90)
        s = (np.sin(2*np.pi*f*tt) + .35*np.sin(4*np.pi*f*tt)) * env * g
        mix[i0:i0+n, 0] += s*(1-pan); mix[i0:i0+n, 1] += s*(1+pan)
    for at, f in [(0.6,220),(2.4,261.6),(4.2,329.6),(6.0,261.6),(8.2,196),(10.4,185)]:
        note(at, f, 2.2, .16)
    for i in range(9):  # footprint chimes, receding pan
        note(4.3 + i*0.38, 880 * (1 + i*0.06), 0.7, .07, pan=-0.4 + i*0.1)
    steps = np.arange(0.5, 8.0, 0.52)  # footsteps while walking
    for at in steps:
        i0, n = int(at*SR), int(0.14*SR); tt = np.arange(n)/SR
        th = np.sin(2*np.pi*72*tt) * np.exp(-tt*30) * .22
        mix[i0:i0+n, 0] += th; mix[i0:i0+n, 1] += th*0.85
    for at in (9.6, 10.5, 11.4, 12.3):  # heartbeat act 3
        for dt, g in ((0, .5), (0.22, .32)):
            i0, n = int((at+dt)*SR), int(0.22*SR); tt = np.arange(n)/SR
            th = np.sin(2*np.pi*54*tt) * np.exp(-tt*16) * g
            mix[i0:i0+n, 0] += th; mix[i0:i0+n, 1] += th
    i0, n = int(8.6*SR), int(1.6*SR); tt = np.arange(n)/SR  # riser + impact
    riser = np.sin(2*np.pi*(60+90*tt/1.6)*tt) * (tt/1.6)**2 * .18
    mix[i0:i0+n, 0] += riser; mix[i0:i0+n, 1] += riser
    i0, n = int(10.2*SR), int(1.2*SR); tt = np.arange(n)/SR
    imp = np.sin(2*np.pi*46*tt) * np.exp(-tt*5) * .7
    mix[i0:i0+n, 0] += imp; mix[i0:i0+n, 1] += imp
    mix[:, 0] += voice * 0.95; mix[:, 1] += voice * 0.95
    mix = np.tanh(mix * 1.05) * 0.92
    path = os.path.join(spec.voice_dir, "mix.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    # lipsync envelope per video frame
    env = []
    for i in range(int(DUR * spec.fps)):
        seg = voice[int(i/spec.fps*SR):int((i+1)/spec.fps*SR)]
        env.append(float(np.sqrt(np.mean(seg**2))) if len(seg) else 0.0)
    peak = max(env) or 1
    return path, [min(1.0, e / peak * 1.5) for e in env]

def _shadow_figure(h, alpha, t):
    img = Image.new("RGBA", (420, 900), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    col = (8, 8, 22, alpha); sway = math.sin(t * 0.9) * 8
    d.polygon([(150, 880), (185, 380), (235, 380), (275, 880)], fill=col)  # long coat
    d.ellipse([160+sway, 240, 262+sway, 385], fill=col)                    # head
    d.rectangle([118+sway, 238, 304+sway, 262], fill=col)                  # hat brim
    d.rectangle([158+sway, 96, 264+sway, 242], fill=col)                   # top hat
    _ = h
    for sx in (-1, 1):  # glowing eyes
        ex = 211 + sway + sx * 26
        d.ellipse([ex-8, 308, ex+8, 322], fill=(140, 240, 255, min(255, alpha+40)))
    return img.filter(ImageFilter.GaussianBlur(2))

def render_episode(spec: EpisodeSpec):
    village, explorer, cam = Village(), Explorer(), Camera3Acts()
    back = village.sky.convert("RGBA"); back.alpha_composite(village.far)
    back.alpha_composite(village.houses)  # merged far layers: 3 crops/frame
    caps = CaptionTrack([(s, s + 3.4, txt, kw) for s, _, txt, kw in CUES])
    mix_wav, envelope = build_audio(spec)
    footprints = [(790 + i*52 + (30 if i % 2 else -30), 1665 - i*24) for i in range(9)]
    frames = int(DUR * spec.fps)
    end = frames if spec.end_frame < 0 else min(frames, spec.end_frame)
    reports, lit_counts, zooms, stills = [], [], [], {}
    proc = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{spec.width}x{spec.height}", "-r", str(spec.fps), "-i", "-",
         ] + ([] if spec.segment else ["-i", mix_wav]) + [
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-threads", "1",
         "-x264-params", "rc-lookahead=5:sliced-threads=0",
         "-pix_fmt", "yuv420p"] + ([] if spec.segment else
         ["-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1:LRA=11",
          "-shortest"]) + [spec.out_mp4],
        stdin=subprocess.PIPE)
    phase = 0.0
    for i in range(spec.start_frame):  # fast-forward walk phase for chunks
        phase += (1 - ease((i / spec.fps - 8.2) / 0.9)) * (2 * math.pi * 0.96) / spec.fps
    for i in range(spec.start_frame, end):
        t = i / spec.fps
        zoom, pan_x, pan_y = cam.state(t); zooms.append(zoom)
        cw, ch = spec.width / zoom, spec.height / zoom
        ox, oy = (WORLD_W - cw) / 2 + pan_x, (WORLD_H - ch) / 2 + pan_y
        def crop(layer, depth):
            box = (ox + pan_x * (depth - 1) * 0.6, oy + pan_y * (depth - 1) * 0.6,
                   ox + pan_x * (depth - 1) * 0.6 + cw, oy + pan_y * (depth - 1) * 0.6 + ch)
            return layer.crop(box).resize((spec.width, spec.height), Image.BILINEAR)
        def W2S(x, y, depth=1.0):
            return ((x - ox - pan_x*(depth-1)*0.6) * zoom,
                    (y - oy - pan_y*(depth-1)*0.6) * zoom)
        frame = crop(back, 0.45)
        d = ImageDraw.Draw(frame, "RGBA")
        for sx, sy, r, ph in village.stars:  # twinkle
            x, y = W2S(sx, sy, 0.15)
            if 0 <= x < spec.width and 0 <= y < spec.height:
                a = int(120 + 110 * math.sin(t * 2.4 + ph))
                d.ellipse([x-r, y-r, x+r, y+r], fill=(230, 238, 255, max(0, a)))
        frame.alpha_composite(crop(village.ground, 0.85))
        d = ImageDraw.Draw(frame, "RGBA")
        # chimney smoke (living environment)
        for hx in (260, 825, 1265):
            for k in range(5):
                yy = 640 - ((t * 46 + k * 58) % 290)
                xx = hx + math.sin(t + k) * 16 + (640 - yy) * 0.12
                x, y = W2S(xx, yy, 0.65); r = (16 + k * 9) * zoom
                d.ellipse([x-r, y-r, x+r, y+r], fill=(200, 205, 230, 20))
        # cyan footprints ignite in act 2
        lit = 0
        for k, (fx, fy) in enumerate(footprints):
            on = ease((t - (4.3 + k * 0.38)) / 0.35)
            if on <= 0: continue
            lit += 1; x, y = W2S(fx, fy, 0.85)
            pulse = 0.75 + 0.25 * math.sin(t * 4 - k)
            for r, a in ((64, 50), (42, 100), (24, 220)):
                d.ellipse([x-r*zoom, y-r*0.45*zoom, x+r*zoom, y+r*0.45*zoom],
                          fill=(70, 230, 255, int(a * on * pulse)))
        lit_counts.append(lit)
        # top-hat shadow rises in act 3 (behind explorer, right side)
        rise = ease((t - 8.6) / 1.8)
        if rise > 0:
            sh = _shadow_figure(760, int(235 * rise), t)
            sh_h = int(860 * zoom * (0.55 + 0.45 * rise)); sh_w = int(sh_h * 560 / 900)
            x, y = W2S(960, 1465, 0.7)
            frame.alpha_composite(sh.resize((sh_w, sh_h), Image.BICUBIC),
                                  (int(x - sh_w/2), int(y - sh_h)))
        # explorer state by act
        walk = 1 - ease((t - 8.2) / 0.9)
        phase += walk * (2 * math.pi * 0.96) / spec.fps
        fear = ease((t - 9.4) / 1.2)
        gaze_y = 0.55 * ease((t - 4.2) / 0.8) * (1 - ease((t - 8.4) / 0.7)) - fear * 0.2
        blink = 1.0 if (t % 3.7) > 3.58 else 0.0
        pose = Pose(walk=walk, phase=phase, mouth=envelope[i], fear=fear,
                    gaze_x=lerp(0, 0.85, fear), gaze_y=gaze_y,
                    lantern_raise=ease((t - 9.8) / 1.0), blink=blink,
                    breath=t * 2.1)
        char, joints = explorer.draw(pose, t)
        char_h = int(900 * zoom); char_w = int(char_h * 800 / 1020)
        char_x_world = lerp(590, 735, ease(min(1, t / 8.2)))
        fx, fy = W2S(char_x_world, GROUND_Y, 1.0)
        # lantern warm glow (additive feel via soft alpha disc)
        lx = fx + (joints["lantern"][0] - 400) / 800 * char_w
        ly = fy - char_h + joints["lantern"][1] / 1020 * char_h
        gr = int(300 * zoom * (0.92 + 0.08 * math.sin(t * 17)))
        frame.alpha_composite(_GLOW.resize((gr*2, gr*2), Image.BILINEAR),
                              (int(lx-gr), int(ly-gr)))
        # contact shadow (QA-checked, never floating)
        sh_alpha = 150
        d = ImageDraw.Draw(frame, "RGBA")
        sw = char_w * 0.62
        d.ellipse([fx-sw/2, fy-26*zoom, fx+sw/2, fy+30*zoom], fill=(4, 6, 24, sh_alpha))
        frame.alpha_composite(char.resize((char_w, char_h), Image.BICUBIC),
                              (int(fx - char_w/2), int(fy - char_h + 22 * zoom)))
        # fireflies + foreground parallax
        d = ImageDraw.Draw(frame, "RGBA")
        for fx0, fy0, ph in village.fireflies:
            x, y = W2S(fx0 + math.sin(t*0.7+ph)*36, fy0 + math.cos(t*0.9+ph)*24, 0.9)
            a = int(90 + 80 * math.sin(t * 3 + ph))
            if a > 0: d.ellipse([x-4, y-4, x+4, y+4], fill=(255, 240, 160, a))
        frame.alpha_composite(crop(village.fore, 1.25))
        # vignette + captions
        frame = Image.alpha_composite(frame, _vignette(spec.width, spec.height))
        out = frame.convert("RGB")
        caps.draw(out, t)
        reports.append(qa_frame(joints, sh_alpha, t))
        for mark in (1.2, 5.8, 10.8, 13.8):
            if abs(t - mark) < 1 / spec.fps / 2:
                stills[mark] = out.copy()
        proc.stdin.write(out.tobytes())
    proc.stdin.close(); proc.wait()
    if proc.returncode != 0:
        raise RuntimeError("ffmpeg failed")
    qa = qa_episode(reports, lit_counts, zooms)
    if spec.cover_png and 10.8 in stills:
        cover = stills[10.8].copy(); cd = ImageDraw.Draw(cover)
        from PIL import ImageFont
        f1 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 118)
        f2 = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
        cd.text((540, 210), "LUMI", font=f1, fill=(255, 255, 255), anchor="mm",
                stroke_width=5, stroke_fill=(10, 12, 40))
        cd.text((540, 320), "remaster v7+", font=f2, fill=(255, 214, 64), anchor="mm",
                stroke_width=3, stroke_fill=(10, 12, 40))
        cover.save(spec.cover_png)
    if spec.sheet_png and len(stills) == 4:
        sheet = Image.new("RGB", (1080, 960), (12, 14, 34))
        for idx, mark in enumerate(sorted(stills)):
            thumb = stills[mark].resize((270, 480))
            sheet.paste(thumb, (idx * 270, 0))
            sheet.paste(thumb.crop((90, 240, 270, 480)).resize((270, 480)), (idx * 270, 480))
        sheet.save(spec.sheet_png)
    return qa
