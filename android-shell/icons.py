"""Puts the app's own pictures where Android looks for them. Usage: icons.py <assets> <res>"""
import os, sys
from PIL import Image
assets, res = sys.argv[1:3]
for name, side in (('mdpi', 108), ('hdpi', 162), ('xhdpi', 216), ('xxhdpi', 324), ('xxxhdpi', 432)):
    os.makedirs(f'{res}/mipmap-{name}', exist_ok=True)
    Image.open(f'{assets}/adaptive-foreground.png').convert('RGBA').resize((side, side), Image.LANCZOS).save(f'{res}/mipmap-{name}/ic_launcher_foreground.png', optimize=True)
os.makedirs(f'{res}/drawable-xxhdpi', exist_ok=True)
Image.open(f'{assets}/splash-icon.png').convert('RGBA').resize((540, 540), Image.LANCZOS).save(f'{res}/drawable-xxhdpi/splash_icon.png', optimize=True)
