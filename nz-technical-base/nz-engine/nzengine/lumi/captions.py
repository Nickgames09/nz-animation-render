"""Clean captions (Nicolas 2026-12-15): bold white, NO box/heavy shadow,
thin outline, yellow keyword, 2-5 synced words, lower third."""
from PIL import ImageDraw, ImageFont
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

class CaptionTrack:
    def __init__(self, cues):
        """cues: [(start, end, text, keyword)]"""
        self.cues = cues
        self.font = ImageFont.truetype(FONT, 64)
    def active(self, t):
        for s, e, text, kw in self.cues:
            if s <= t < e:
                # word-by-word reveal inside the cue (synced feel)
                words = text.split()
                shown = max(1, int(len(words) * (t - s) / (e - s)) + 1)
                return " ".join(words[:shown]), kw
        return None, None
    def draw(self, img, t):
        text, kw = self.active(t)
        if not text:
            return
        d = ImageDraw.Draw(img)
        W, H = img.size
        words = text.split()
        widths = [d.textlength(w + " ", font=self.font) for w in words]
        total = sum(widths) - d.textlength(" ", font=self.font)
        # wrap to max 2 lines
        lines, cur, cw = [], [], 0
        for w, wd in zip(words, widths):
            if cw + wd > W - 140 and cur:
                lines.append(cur); cur, cw = [], 0
            cur.append((w, wd)); cw += wd
        lines.append(cur)
        y = H - 330 - (len(lines) - 1) * 78
        for line in lines:
            lw = sum(wd for _, wd in line)
            x = (W - lw) / 2
            for w, wd in line:
                color = (255, 214, 64) if kw and w.strip(".,!?…").lower() == kw.lower() else (255, 255, 255)
                d.text((x, y), w, font=self.font, fill=color,
                       stroke_width=3, stroke_fill=(10, 12, 30))
                x += wd
            y += 78
