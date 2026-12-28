"""Contact + continuity QA (mandatory frame-by-frame gate, v7 standard).

Checks: planted foot touches ground line (no floating over ground/water),
contact shadow present under character, lantern stays in LEFT hand,
house order pink/yellow/green, footprint trail only grows, camera zoom
monotonic inside acts (no jumps), captions have no box (by construction).
"""
from .scene import HOUSES, GROUND_Y

def qa_frame(joints, shadow_alpha, t):
    errs = []
    feet = [joints["legs"][s][2][1] for s in ("r", "l")]  # canvas coords, ground=987
    if min(feet) > 990:
        errs.append(f"t={t:.2f} floating: lowest foot {min(feet):.0f} > ground")
    if shadow_alpha < 60:
        errs.append(f"t={t:.2f} contact shadow too faint ({shadow_alpha})")
    if joints["lantern_hand"] != "left":
        errs.append(f"t={t:.2f} lantern not in left hand")
    if joints["lantern"][0] < joints["head"][0]:
        errs.append(f"t={t:.2f} lantern crossed to screen-left of head")
    return errs

def qa_episode(frame_reports, lit_counts, zooms):
    errs = [e for r in frame_reports for e in r]
    walls = [h[3] for h in HOUSES]
    if not (walls[0][0] > walls[0][2] and walls[1][0] > 200 and walls[2][1] > walls[2][0]):
        errs.append("house order is not pink/yellow/green")
    if any(b < a for a, b in zip(lit_counts, lit_counts[1:])):
        errs.append("footprint trail shrank (continuity break)")
    if any(abs(b - a) > 0.02 for a, b in zip(zooms, zooms[1:])):
        errs.append("camera zoom jump >0.02 between frames")
    return {"ok": not errs, "errors": errs[:20], "frames": len(frame_reports),
            "ground_y_world": GROUND_Y}
