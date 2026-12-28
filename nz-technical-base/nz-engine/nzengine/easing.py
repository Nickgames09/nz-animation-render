"""Funções de easing puras e determinísticas (código original NZ)."""
import math

def clamp01(x): return 0.0 if x < 0 else 1.0 if x > 1 else x
def lerp(a, b, t): return a + (b - a) * t

def smoothstep(t):
    t = clamp01(t); return t * t * (3 - 2 * t)

def ease_out_cubic(t):
    t = clamp01(t); return 1 - (1 - t) ** 3

def ease_in_out(t):
    t = clamp01(t)
    return 4 * t ** 3 if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2

def ease_out_back(t, c=1.35):
    t = clamp01(t)
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2

def ease_out_elastic_soft(t):
    t = clamp01(t)
    if t in (0.0, 1.0): return t
    return 1 + math.pow(2, -7 * t) * math.sin((t * 7 - 0.75) * (2 * math.pi / 3)) * 0.6

EASINGS = {
    "linear": clamp01, "smooth": smoothstep, "out_cubic": ease_out_cubic,
    "in_out": ease_in_out, "out_back": ease_out_back, "elastic_soft": ease_out_elastic_soft,
}

def apply(name, t):
    return EASINGS.get(name, smoothstep)(t)
