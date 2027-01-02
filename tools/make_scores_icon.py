"""Scores app icon: a scoreboard panel, SCORES over a red dot-matrix 3. Run from the repo root."""
import io
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
S, OUT = 2048, 'site/scores/'
f = TTFont(OUT + 'cond.woff2'); f.flavor = None; b = io.BytesIO(); f.save(b)
THREE = ['111', '001', '011', '001', '111']
STEP, R, TOP = 208, 84, 750                     # dot spacing, radius, first row of the 3
cx = lambda c: S / 2 + (c - 1) * STEP
def dots(d, color, on):
    for r in range(-1, 8):
        for c in range(-5, 8):
            if on == (0 <= r < 5 and 0 <= c < 3 and THREE[r][c] == '1'):
                x, y = cx(c), TOP + r * STEP
                if on or y > TOP - STEP / 2: d.ellipse((x - R, y - R, x + R, y + R), fill=color)
im = Image.new('RGB', (S, S), '#141517'); d = ImageDraw.Draw(im)
dots(d, '#292b2e', False); dots(d, '#ff352b', True)
b.seek(0); font = ImageFont.truetype(b, 330); font.set_variation_by_axes([800])
# spaced by hand so SCORES stays readable at home-screen size, and inside Android's circle crop
w = [font.getlength(ch) for ch in 'SCORES']; gap = 24; x = (S - sum(w) - gap * 5) / 2
for ch, cw in zip('SCORES', w): d.text((x, 560), ch, font=font, fill='#ffffff', anchor='ls'); x += cw + gap
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).save(f'{OUT}icon-{n}.png')
badge = Image.new('RGBA', (S, S)); STEP, R, TOP = 400, 175, S / 2 - 800; dots(ImageDraw.Draw(badge), '#fff', True)
badge.resize((96, 96), Image.LANCZOS).save(OUT + 'badge.png')   # Android draws status-bar icons from the shape only
