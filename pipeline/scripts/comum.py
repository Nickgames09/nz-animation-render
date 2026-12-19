"""Utilidades proprias do pacote de testes NZ (somente stdlib)."""
from __future__ import annotations

import hashlib
import json
import re
import time
import unicodedata
import wave
from contextlib import contextmanager
from pathlib import Path


def ler_roteiro(path: str | Path) -> str:
    texto = Path(path).read_text(encoding="utf-8").strip()
    texto = re.sub(r"\s+", " ", texto)
    if not texto:
        raise ValueError(f"roteiro vazio: {path}")
    return texto


def sha256_texto(texto: str) -> str:
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


def sha256_arquivo(path: str | Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for bloco in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(bloco)
    return h.hexdigest()


def info_wav(path: str | Path) -> dict:
    """Duracao/canais/taxa de um WAV PCM via stdlib; {} se nao for PCM legivel."""
    try:
        with wave.open(str(path), "rb") as wav:
            frames = wav.getnframes()
            taxa = wav.getframerate()
            return {
                "duracao_s": round(frames / taxa, 3) if taxa else None,
                "sample_rate": taxa,
                "canais": wav.getnchannels(),
                "largura_bytes": wav.getsampwidth(),
            }
    except (wave.Error, EOFError, OSError):
        return {}


def escrever_manifest(wav_path: str | Path, dados: dict) -> Path:
    wav_path = Path(wav_path)
    manifest = {
        **dados,
        "arquivo": wav_path.name,
        "sha256": sha256_arquivo(wav_path),
        "bytes": wav_path.stat().st_size,
        **info_wav(wav_path),
    }
    destino = wav_path.with_suffix(".manifest.json")
    destino.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return destino


@contextmanager
def cronometro(resultado: dict, chave: str = "tempo_sintese_s"):
    inicio = time.perf_counter()
    try:
        yield
    finally:
        resultado[chave] = round(time.perf_counter() - inicio, 3)


def normalizar_token(token: str) -> str:
    token = unicodedata.normalize("NFKD", token.lower())
    token = "".join(c for c in token if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", token)


def tokens(texto: str) -> list[str]:
    return [t for t in (normalizar_token(p) for p in texto.split()) if t]
