"""Áudio original NZ: música sintetizada, SFX sintetizados, ducking,
narração posicionada por cena, envelope p/ lipsync e loudnorm -14 LUFS.
Nenhum sample de terceiros; tudo gerado por código.
"""
import json, math, subprocess
from pathlib import Path
import numpy as np

SR = 48000

def decode_audio(path):
    """Decodifica qualquer áudio p/ float32 mono 48k via ffmpeg."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR),
           "-f", "f32le", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def trim_silence(x, thresh=0.012, pad=0.04):
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0: return x
    a = max(0, idx[0] - int(pad * SR)); b = min(len(x), idx[-1] + int(pad * SR))
    return x[a:b]

def envelope(x, hop_ms=10):
    hop = int(SR * hop_ms / 1000)
    n = max(len(x) // hop, 1)
    rms = np.sqrt(np.mean(x[:n*hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    ref = np.percentile(rms, 92) or 1.0
    return [round(float(v), 4) for v in np.clip(rms / ref, 0, 1)]

def _tone(freq, dur, kind="pluck", gain=0.2, pan=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == "pluck":
        env = np.exp(-t * 6.5) * (1 - np.exp(-t * 220))
        wave = (np.sin(2*np.pi*freq*t) + 0.45*np.sin(2*np.pi*freq*2*t)
                + 0.18*np.sin(2*np.pi*freq*3.01*t))
    elif kind == "pad":
        env = np.minimum(t / 0.4, 1) * np.minimum((dur - t) / 0.5, 1)
        wave = np.sin(2*np.pi*freq*t) + 0.5*np.sin(2*np.pi*freq*1.005*t) + 0.3*np.sin(2*np.pi*freq*2*t)
    elif kind == "bass":
        env = np.exp(-t * 3.2) * (1 - np.exp(-t * 160))
        wave = np.sin(2*np.pi*freq*t) + 0.35*np.sin(2*np.pi*freq*2*t)
    else:
        env = np.exp(-t * 5); wave = np.sin(2*np.pi*freq*t)
    mono = (wave * env * gain).astype(np.float32)
    left = mono * math.sqrt((1 - pan) / 2) * 1.414
    right = mono * math.sqrt((1 + pan) / 2) * 1.414
    return np.stack([left, right], axis=1)

def _add(track, clip, at):
    i = int(at * SR)
    if i >= len(track): return
    end = min(len(track), i + len(clip))
    track[i:end] += clip[:end - i]

def synth_music(duration, seed=7):
    """Trilha quente original: C–Am–F–G, arpejo dedilhado, baixo, pad, shaker."""
    rng = np.random.default_rng(seed)
    track = np.zeros((int(duration * SR), 2), dtype=np.float32)
    chords = [(130.81, [261.63, 329.63, 392.00, 493.88]),   # C
              (110.00, [220.00, 261.63, 329.63, 392.00]),   # Am
              (87.31,  [174.61, 220.00, 261.63, 329.63]),   # F
              (98.00,  [196.00, 246.94, 293.66, 392.00])]   # G
    beat = 60 / 112
    bar = beat * 4
    t = 0.0; bar_i = 0
    while t < duration:
        bass_f, notes = chords[bar_i % 4]
        for b in range(4):
            _add(track, _tone(bass_f * (2 if b == 3 else 1), beat * 0.95, "bass", 0.30), t + b * beat)
        for note in notes:
            _add(track, _tone(note / 2, bar, "pad", 0.045, pan=float(rng.uniform(-0.4, 0.4))), t)
        steps = 8
        order = [0, 1, 2, 3, 2, 3, 1, 2]
        for st in range(steps):
            f = notes[order[st]] * (2 if st in (3, 6) else 1)
            _add(track, _tone(f, beat * 0.9, "pluck", 0.115, pan=-0.45 + st * 0.13),
                 t + st * beat / 2)
        # shaker + bumbo suave
        for st in range(8):
            n = int(0.07 * SR)
            noise = rng.standard_normal(n).astype(np.float32)
            noise = np.diff(np.concatenate([[0], noise])) * np.exp(-np.arange(n) / (0.02 * SR))
            pan = 0.35 if st % 2 else -0.35
            clip = np.stack([noise * (0.5 - pan * 0.3), noise * (0.5 + pan * 0.3)], axis=1) * 0.05
            _add(track, clip.astype(np.float32), t + st * beat / 2)
        for b in (0, 2):
            n = int(0.16 * SR); tt = np.arange(n) / SR
            kick = np.sin(2*np.pi*(95*np.exp(-tt*22)+42)*tt) * np.exp(-tt*16) * 0.34
            _add(track, np.stack([kick, kick], axis=1).astype(np.float32), t + b * beat)
        t += bar; bar_i += 1
    # fade in/out
    fade = int(0.35 * SR)
    track[:fade] *= np.linspace(0, 1, fade)[:, None]
    fade_o = int(0.9 * SR)
    track[-fade_o:] *= np.linspace(1, 0, fade_o)[:, None]
    return track

def synth_sfx(kind, pan=0.0):
    rng = np.random.default_rng(abs(hash(kind)) % 9999)
    if kind == "whoosh":
        n = int(0.42 * SR); t = np.arange(n) / SR
        noise = rng.standard_normal(n).astype(np.float32)
        # passa-baixa móvel simples (sweep percebido)
        kernel = np.ones(90) / 90
        wave = np.convolve(noise, kernel, mode="same") * np.sin(np.pi * t / 0.42) ** 1.5 * 2.6
    elif kind == "sparkle":
        track = np.zeros((int(0.8 * SR), 2), dtype=np.float32)
        for i, f in enumerate((1318.5, 1568.0, 2093.0, 2637.0)):
            _add(track, _tone(f, 0.5, "pluck", 0.10, pan=-0.4 + i * 0.27), i * 0.09)
        return track
    elif kind == "pop":
        n = int(0.14 * SR); t = np.arange(n) / SR
        wave = np.sin(2*np.pi*(520*np.exp(-t*18)+180)*t) * np.exp(-t*26) * 0.5
    elif kind == "plip":
        n = int(0.3 * SR); t = np.arange(n) / SR
        wave = np.sin(2*np.pi*(880*np.exp(-t*7)+420)*t) * np.exp(-t*13) * 0.34
    elif kind == "thud":
        n = int(0.4 * SR); t = np.arange(n) / SR
        wave = (np.sin(2*np.pi*72*t) + 0.4*np.sin(2*np.pi*118*t)) * np.exp(-t*11) * 0.65
    elif kind == "buzz":
        n = int(0.9 * SR); t = np.arange(n) / SR
        f = 185 + 26 * np.sin(2*np.pi*3*t)
        phase = np.cumsum(f) / SR * 2 * np.pi
        wave = (np.sin(phase) + 0.4*np.sin(2*phase) + 0.18*np.sin(3*phase))
        wave *= (0.55 + 0.45*np.sin(2*np.pi*23*t)) * np.sin(np.pi*t/0.9) * 0.075
    elif kind == "chime":
        track = np.zeros((int(1.2 * SR), 2), dtype=np.float32)
        for i, f in enumerate((1046.5, 1318.5, 1568.0)):
            _add(track, _tone(f, 0.9, "pluck", 0.12, pan=-0.3 + i*0.3), i * 0.13)
        return track
    else:
        wave = np.zeros(int(0.1 * SR), dtype=np.float32)
    mono = wave.astype(np.float32)
    return np.stack([mono * math.sqrt((1-pan)/2)*1.414,
                     mono * math.sqrt((1+pan)/2)*1.414], axis=1)

def write_wav(path, stereo):
    import wave as wavemod
    pcm = np.clip(stereo, -1, 1)
    pcm16 = (pcm * 32767).astype(np.int16)
    with wavemod.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm16.tobytes())

def build_mix(spec, narration_files, out_wav):
    """Monta mix estéreo: narração por cena + música com ducking + SFX.
    Retorna (envelope_lipsync, durações_aparadas)."""
    scenes = spec["scenes"]
    total = sum(s["duration"] for s in scenes)
    starts, acc = [], 0.0
    for s in scenes:
        starts.append(acc); acc += s["duration"]
    narr = np.zeros(int(total * SR), dtype=np.float32)
    durations = []
    for i, f in enumerate(narration_files):
        clip = trim_silence(decode_audio(f))
        durations.append(round(len(clip) / SR, 3))
        at = int((starts[i] + scenes[i].get("narr_offset", 0.14)) * SR)
        end = min(len(narr), at + len(clip))
        narr[at:end] += clip[:end-at] * 1.12
    env = envelope(narr)
    music = synth_music(total)
    # ducking pela envelope da voz (suavizada)
    env_arr = np.array(env, dtype=np.float32)
    kernel = np.ones(25) / 25
    env_smooth = np.convolve(env_arr, kernel, mode="same")
    gain = 1.0 - 0.46 * np.clip(env_smooth * 1.35, 0, 1)
    gain_full = np.repeat(gain, int(SR * 0.01))[:len(music)]
    if len(gain_full) < len(music):
        gain_full = np.pad(gain_full, (0, len(music)-len(gain_full)), constant_values=gain_full[-1])
    music = music * gain_full[:, None] * 0.9
    # alarga o palco da música (mid-side) sem mexer na voz centrada
    _mid = (music[:, 0] + music[:, 1]) / 2; _side = (music[:, 0] - music[:, 1]) / 2 * 1.85
    mix = np.stack([_mid + _side, _mid - _side], axis=1).astype(np.float32)
    mix[:, 0] += narr; mix[:, 1] += narr
    # SFX: whoosh em cada corte + cues da spec
    for st in starts[1:]:
        _add(mix, synth_sfx("whoosh", pan=0.15), max(st - 0.18, 0))
    for cue in spec.get("audio", {}).get("cues", []):
        _add(mix, synth_sfx(cue["type"], pan=cue.get("pan", 0.0)), cue["t"])
    # reverb leve decorrelacionado (espaço sem abafar a voz)
    for delay_ms, g, ch in ((83, 0.14, 1), (127, 0.10, 0)):
        d = int(delay_ms * SR / 1000)
        mix[d:, ch] += mix[:-d, 1-ch] * g
    mix = np.tanh(mix * 1.06) * 0.96  # limitador suave
    write_wav(out_wav, mix)
    return env, durations

def measure_loudness(path):
    cmd = ["ffmpeg", "-i", str(path), "-vn", "-af",
           "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"]
    out = subprocess.run(cmd, capture_output=True, text=True).stderr
    start = out.rfind("{"); end = out.rfind("}") + 1
    return json.loads(out[start:end])

def mux_loudnorm(video_in, wav_in, out_path, target_i=-14.0, target_tp=-1.5):
    """Loudnorm em 2 passadas + AAC 48kHz + faststart."""
    m = measure_loudness(wav_in)
    filt = (f"loudnorm=I={target_i}:TP={target_tp}:LRA=11:"
            f"measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:"
            f"offset={m['target_offset']}:linear=true")
    cmd = ["ffmpeg", "-y", "-i", str(video_in), "-i", str(wav_in),
           "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", filt,
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
           "-movflags", "+faststart", "-shortest", str(out_path)]
    subprocess.run(cmd, check=True, capture_output=True)
    return measure_loudness(out_path)
