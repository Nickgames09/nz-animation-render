"""3-act cinematic camera: subpixel parallax + easing + micro handheld.

Lesson adapted from generic 2.5D tools (no code copied): separate depth
layers, move each by depth factor, ease every move, never jump-cut the
camera inside an act.
"""
import math

def ease(t):  # smoothstep
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)

def lerp(a, b, t): return a + (b - a) * t

class Camera3Acts:
    """Acts: 1 wide push-in, 2 tracking dolly, 3 push to reveal/freeze."""
    def __init__(self, act_bounds=(0.0, 4.0, 7.6, 15.2)):
        self.b = act_bounds
    def state(self, t):
        """-> (zoom, pan_x_px, pan_y_px) at time t (seconds)."""
        b = self.b
        if t < b[1]:      # act 1: slow push-in from wide
            k = ease(t / b[1]); zoom, px, py = lerp(1.0, 1.12, k), lerp(-30, 0, k), lerp(10, 0, k)
        elif t < b[2]:    # act 2: tracking dolly following footprints
            k = ease((t - b[1]) / (b[2] - b[1])); zoom, px, py = lerp(1.12, 1.22, k), lerp(0, 55, k), lerp(0, 18, k)
        else:             # act 3: push-in, then hold for the decision
            k = ease(min(1.0, (t - b[2]) / 2.2)); zoom, px, py = lerp(1.22, 1.38, k), lerp(55, 10, k), lerp(18, -6, k)
        # living handheld micro-shake (subpixel, deterministic)
        px += math.sin(t * 1.7) * 2.2 + math.sin(t * 4.3) * 0.7
        py += math.cos(t * 1.3) * 1.8
        return zoom, px, py
    @staticmethod
    def layer_offset(pan, depth):
        """Parallax: far layers move less than near layers."""
        return pan * depth
