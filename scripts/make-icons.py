"""Draws the app icon: a DevOps loop around a terminal prompt. Run: python3 scripts/make-icons.py"""
import math, os
from PIL import Image, ImageDraw
S = 2048
def loop(d, cx, cy, a, w):
    pts = []
    for i in range(1441):
        t = 2 * math.pi * i / 1440
        k = a / (1 + math.sin(t) ** 2)
        pts.append((cx + k * math.cos(t), cy + 1.25 * k * math.sin(t) * math.cos(t), t))
    for x, y, t in pts:
        m = (math.cos(t) + 1) / 2
        c = tuple(round(p + (q - p) * m) for p, q in zip((63, 208, 196), (122, 162, 255)))
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=c + (255,))
def prompt(d, cx, cy, s, col=(255, 255, 255, 255)):
    w = round(s * 0.2)
    p = [(cx - s, cy - s * .55), (cx - s * .4, cy), (cx - s, cy + s * .55)]
    d.line(p, fill=col, width=w, joint='curve')
    for x, y in (p[0], p[2]): d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=col)
    d.rounded_rectangle([cx - s * .1, cy + s * .55 - w / 2, cx + s * .75, cy + s * .55 + w / 2], w / 2, fill=col)
def art(size, scale, bg):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if bg:
        for y in range(S):
            m = y / S; d.line([(0, y), (S, y)], fill=(round(20 + -8 * m), round(38 - 14 * m), round(84 - 30 * m), 255))
    loop(d, S / 2, S * (0.5 - 0.11 * scale), S * 0.40 * scale, S * 0.075 * scale)
    prompt(d, S / 2 + S * 0.02 * scale, S * (0.5 + 0.23 * scale), S * 0.13 * scale)
    return im.resize((size, size), Image.LANCZOS)
os.makedirs('assets', exist_ok=True)
art(1024, 0.95, True).convert('RGB').save('assets/icon.png')
art(1024, 0.62, False).save('assets/adaptive-foreground.png')
art(1024, 0.95, False).save('assets/splash-icon.png')
art(96, 0.95, True).save('assets/favicon.png')
