#!/usr/bin/env python3
"""Vaurel: make a lighter WebP copy of every JPG photo in images/.

The website shows the .webp copies (about a third of the size, same quality),
and keeps the .jpg files as a fallback for very old browsers and for link
previews. Run this after adding or replacing photos:

  python3 tools/webp.py

It needs Pillow once:  python3 -m pip install pillow
Only photos that are new or changed since their .webp copy are converted.
"""
import os
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Please install Pillow first:  python3 -m pip install pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUALITY = 82

done = before = after = 0
for folder, _, files in os.walk(os.path.join(ROOT, "images")):
    for name in files:
        if not name.lower().endswith((".jpg", ".jpeg")):
            continue
        src = os.path.join(folder, name)
        dst = os.path.splitext(src)[0] + ".webp"
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            continue
        with Image.open(src) as im:
            im.convert("RGB").save(dst, "WEBP", quality=QUALITY, method=6)
        done += 1
        before += os.path.getsize(src)
        after += os.path.getsize(dst)
if done:
    print("Converted %d photos: %.1f MB as JPG, %.1f MB as WebP (%d%% smaller)"
          % (done, before / 1e6, after / 1e6, round(100 - 100 * after / before)))
else:
    print("All WebP copies are up to date.")
