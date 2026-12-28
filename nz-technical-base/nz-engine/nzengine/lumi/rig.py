"""Articulated explorer rig (original mascot design, simple shapes).

Joints: hips/torso/head, shoulder-elbow-wrist both arms, hip-knee-ankle
both legs, ushanka ear-flaps, scarf tail, lantern pendulum in the LEFT
hand (screen-right, facing camera). Walk cycle plants feet on GROUND_Y;
contact shadow is drawn by the renderer from the same joint data (QA).
Expressions + mouth viseme come from the voice envelope (lipsync).
"""
import math
from dataclasses import dataclass
from PIL import Image, ImageDraw

@dataclass
class Pose:
    walk: float = 1.0        # 1 walking -> 0 stopped (eased by caller)
    phase: float = 0.0       # walk cycle phase (radians)
    mouth: float = 0.0       # 0..1 lipsync openness
    fear: float = 0.0        # 0 calm -> 1 scared
    gaze_x: float = 0.0; gaze_y: float = 0.0
    lantern_raise: float = 0.0
    blink: float = 0.0       # 0 open -> 1 closed
    breath: float = 0.0

def _limb(d, pts, width, color):
    d.line(pts, fill=color, width=width, joint="curve")
    for p in pts[1:-1]:
        r = width / 2; d.ellipse([p[0]-r, p[1]-r, p[0]+r, p[1]+r], fill=color)

class Explorer:
    CW, CH = 800, 1020       # canvas at 2x; feet at (400, 980)
    def pose_joints(self, p: Pose, t: float):
        s = math.sin(p.phase); c = math.cos(p.phase)
        bob = abs(math.sin(p.phase)) * 14 * p.walk + math.sin(p.breath) * 3
        hip = (400, 640 - bob)
        lean = 8 * p.walk - 14 * p.fear
        neck = (400 + lean, 430 - bob)
        head = (400 + lean * 1.4 + p.gaze_x * 14, 300 - bob + p.gaze_y * 10)
        # legs: swing + knee bend; stance foot stays near ground line
        legs = {}
        for side, ph in (("r", 0.0), ("l", math.pi)):
            sw = math.sin(p.phase + ph) * 95 * p.walk
            lift = max(0.0, math.cos(p.phase + ph)) * 55 * p.walk
            ankle = (400 + (70 if side == "l" else -70) + sw * 0.55, 965 - lift)
            knee = ((hip[0] + ankle[0]) / 2 + sw * 0.25, 810 - lift * 0.5 - bob * 0.4)
            legs[side] = ((hip[0] + (45 if side == "l" else -45), hip[1]), knee, ankle)
        # arms: right swings, left carries lantern (pendulum + raise)
        swing = math.sin(p.phase + math.pi) * 45 * p.walk
        sh_r = (neck[0] - 105, neck[1] + 35)
        el_r = (sh_r[0] - 55 + swing * 0.5, sh_r[1] + 150)
        wr_r = (el_r[0] - 25 + swing, el_r[1] + 140 - p.fear * 60)
        sh_l = (neck[0] + 105, neck[1] + 35)
        raise_ = p.lantern_raise
        el_l = (sh_l[0] + 85, sh_l[1] + 120 - raise_ * 90)
        wr_l = (el_l[0] + 55, el_l[1] + 95 - raise_ * 150)
        pend = math.sin(t * 2.6) * (0.16 + 0.2 * p.walk) + p.fear * math.sin(t * 9) * 0.05
        lantern = (wr_l[0] + math.sin(pend) * 95, wr_l[1] + math.cos(pend) * 95)
        return dict(hip=hip, neck=neck, head=head, legs=legs, bob=bob,
                    arm_r=(sh_r, el_r, wr_r), arm_l=(sh_l, el_l, wr_l),
                    lantern=lantern, lantern_hand="left")
    def draw(self, p: Pose, t: float):
        j = self.pose_joints(p, t)
        img = Image.new("RGBA", (self.CW, self.CH), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        coat, coat_d = (38, 128, 140, 255), (26, 96, 108, 255)
        skin, fur, fur_d = (255, 214, 178, 255), (146, 96, 62, 255), (112, 70, 44, 255)
        # backpack (behind torso, screen-left)
        d.rounded_rectangle([j["neck"][0]-215, j["neck"][1]+30, j["neck"][0]-95,
                             j["hip"][1]+70], 42, fill=(196, 110, 62, 255))
        d.rounded_rectangle([j["neck"][0]-200, j["neck"][1]+120, j["neck"][0]-110,
                             j["hip"][1]+40], 30, fill=(168, 88, 48, 255))
        # legs + boots
        for side in ("r", "l"):
            hip, knee, ankle = j["legs"][side]
            _limb(d, [hip, knee, ankle], 62, (64, 70, 110, 255))
            d.rounded_rectangle([ankle[0]-48, ankle[1]-26, ankle[0]+62, ankle[1]+22], 20,
                                fill=(92, 56, 40, 255))
            d.rectangle([ankle[0]-48, ankle[1]+8, ankle[0]+62, ankle[1]+24], fill=(58, 36, 28, 255))
        # torso coat (tapered, belt, buttons, fur trim)
        nx, ny = j["neck"]; hx, hy = j["hip"]
        d.polygon([(nx-125, ny+10), (nx+125, ny+10), (hx+150, hy+95), (hx-150, hy+95)],
                  fill=coat)
        d.polygon([(nx, ny+10), (nx+125, ny+10), (hx+150, hy+95), (hx, hy+95)], fill=coat_d)
        d.rectangle([hx-148, hy+38, hx+148, hy+78], fill=(92, 56, 40, 255))
        d.rectangle([hx-30, hy+44, hx+30, hy+72], outline=(255, 210, 90, 255), width=7)
        for i in range(3):
            d.ellipse([nx-13, ny+80+i*72, nx+13, ny+106+i*72], fill=(255, 220, 130, 255))
        # right arm + mitten
        _limb(d, list(j["arm_r"]), 66, coat_d)
        wr = j["arm_r"][2]; d.ellipse([wr[0]-42, wr[1]-42, wr[0]+42, wr[1]+42], fill=(214, 84, 84, 255))
        # scarf tail (animated wave, behind head)
        wav = math.sin(t * 3.1) * 22
        d.polygon([(nx-70, ny-6), (nx-190, ny+60+wav), (nx-150, ny+185+wav),
                   (nx-55, ny+95)], fill=(232, 140, 52, 255))
        # head
        cx, cy = j["head"]; R = 150
        d.ellipse([cx-R, cy-R, cx+R, cy+R], fill=skin)
        d.ellipse([cx-R, cy-R, cx+R, cy+R], outline=(120, 80, 60, 255), width=5)
        for sx in (-1, 1):  # cheeks
            d.ellipse([cx+sx*88-34, cy+52, cx+sx*88+34, cy+96], fill=(255, 160, 140, 160))
        # ushanka: dome + ear flaps (flap bounce) + front badge
        flap = math.sin(p.phase * 2) * 7 * p.walk
        d.pieslice([cx-R-14, cy-R-42, cx+R+14, cy+R-30], 180, 360, fill=fur)
        d.rectangle([cx-R-14, cy-72, cx+R+14, cy-30], fill=fur_d)
        for sx in (-1, 1):
            x0 = cx + sx * (R - 6) - (58 if sx > 0 else 0)
            d.rounded_rectangle([x0, cy-64+flap*sx, x0+58, cy+118+flap*sx], 26, fill=fur)
            d.rounded_rectangle([x0+10, cy-40+flap*sx, x0+48, cy+92+flap*sx], 18, fill=fur_d)
        d.ellipse([cx-26, cy-R-6, cx+26, cy-R+46], fill=(255, 214, 92, 255),
                  outline=(160, 110, 40, 255), width=5)
        # eyes (gaze, blink, fear widen), brows, nose, mouth viseme
        for sx in (-1, 1):
            ex, ey = cx + sx*58 + p.gaze_x*16, cy + 22 + p.gaze_y*12
            eh = (34 + p.fear*16) * (1 - p.blink*0.92)
            d.ellipse([ex-24, ey-eh, ex+24, ey+eh], fill=(255, 255, 255, 255))
            if p.blink < 0.7:
                d.ellipse([ex-13+p.gaze_x*7, ey-16, ex+13+p.gaze_x*7, ey+16], fill=(34, 30, 44, 255))
                d.ellipse([ex-4, ey-12, ex+6, ey-2], fill=(255, 255, 255, 255))
            brow_y = ey - 56 - p.fear*20
            inner = -p.fear*22 + 4   # inner end rises with fear (not angry)
            d.line([(ex-30, brow_y + (inner if sx > 0 else 0)),
                    (ex+30, brow_y + (inner if sx < 0 else 0))],
                   fill=(90, 58, 40, 255), width=13)
        d.arc([cx-14, cy+38, cx+16, cy+72], 20, 150, fill=(190, 120, 90, 255), width=6)
        mo = p.mouth
        if p.fear > 0.55 and mo < 0.25:      # scared small 'o'
            d.ellipse([cx-17, cy+86, cx+17, cy+122], fill=(120, 50, 50, 255))
        elif mo > 0.08:                      # talking viseme from envelope
            h = 14 + mo * 52
            d.ellipse([cx-30-mo*8, cy+92-h/2, cx+30+mo*8, cy+92+h/2], fill=(130, 56, 54, 255))
            d.ellipse([cx-18, cy+92, cx+18, cy+92+h/2], fill=(214, 110, 104, 255))
        else:
            d.arc([cx-34, cy+66, cx+34, cy+112], 15, 165, fill=(140, 80, 70, 255), width=8)
        # scarf wrap
        d.rounded_rectangle([nx-108, ny-2, nx+108, ny+58], 34, fill=(244, 158, 60, 255))
        d.line([(nx-108, ny+28), (nx+108, ny+28)], fill=(214, 122, 42, 255), width=7)
        # left arm over torso + mitten gripping lantern handle
        _limb(d, list(j["arm_l"]), 66, coat)
        wl = j["arm_l"][2]
        lx, ly = j["lantern"]
        d.line([wl, (lx, ly-78)], fill=(70, 60, 60, 255), width=9)
        d.ellipse([wl[0]-42, wl[1]-42, wl[0]+42, wl[1]+42], fill=(214, 84, 84, 255))
        flick = 0.9 + 0.1 * math.sin(t * 23) * math.sin(t * 7.3)
        d.rounded_rectangle([lx-52, ly-78, lx+52, ly+78], 16, fill=(58, 50, 66, 255))
        d.rounded_rectangle([lx-38, ly-58, lx+38, ly+58], 12,
                            fill=(255, int(196*flick), int(96*flick), 255))
        d.ellipse([lx-17, ly-30, lx+17, ly+34], fill=(255, 244, 190, 255))
        d.polygon([(lx-60, ly-78), (lx+60, ly-78), (lx, ly-122)], fill=(44, 38, 54, 255))
        d.rectangle([lx-44, ly+78, lx+44, ly+96], fill=(44, 38, 54, 255))
        return img, j
