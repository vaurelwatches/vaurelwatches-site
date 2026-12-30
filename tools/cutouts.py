#!/usr/bin/env python3
"""Vaurel: make the Try It On cut-outs.

For each watch in images/watches/<id>/, cuts the watch out of its front photo
(front.jpg), softly fades the ends of the strap so it blends into the wrist,
trims the empty space, and saves images/watches/<id>/tryon.webp (transparent).
It also measures each case's width in the photo, so Try It On can draw the
watch at its true size, and writes those measurements to js/tryon-cutouts.js.

Run it after adding a watch or replacing a front photo:

  python3 -m pip install rembg onnxruntime pillow      (once; about 200 MB)
  python3 tools/cutouts.py                              (all watches)
  python3 tools/cutouts.py mens-emerald-green           (just one)

The first run downloads the background removal model (about 170 MB).
"""
import json
import os
import sys

try:
    from PIL import Image
    from rembg import new_session, remove
except ImportError:
    sys.exit("Please install the tools first:  python3 -m pip install rembg onnxruntime pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WATCHES = os.path.join(ROOT, "images", "watches")
DATA = os.path.join(ROOT, "js", "tryon-cutouts.js")
FADE = 0.14           # fraction of the height faded out at each end of the strap


def opaque_span(alpha, y, threshold=128):
    """Left and right edge of the watch on row y."""
    w = alpha.width
    xs = [x for x in range(w) if alpha.getpixel((x, y)) >= threshold]
    return (xs[0], xs[-1]) if xs else (None, None)


def measure(alpha):
    """Case width and centre in the photo: the case is the widest part, apart from the crown."""
    h = alpha.height
    rows = []
    for y in range(0, h, 2):
        left, right = opaque_span(alpha, y)
        if left is not None:
            rows.append((y, left, right))
    widths = sorted(r[2] - r[1] for r in rows)
    strap = widths[len(widths) // 5]                 # most rows are strap
    case_rows = [r for r in rows if (r[2] - r[1]) > strap * 1.3]
    top, bottom = case_rows[0][0], case_rows[-1][0]
    # The crown sticks out on one side for a few rows: take the typical (median) width instead
    lefts = sorted(r[1] for r in case_rows)
    rights = sorted(r[2] for r in case_rows)
    left, right = lefts[len(lefts) // 2], rights[len(rights) // 2]
    return {"caseWidth": right - left, "cx": (left + right) / 2, "cy": (top + bottom) / 2,
            "caseTop": top, "caseBottom": bottom}


def fade_ends(im):
    alpha = im.getchannel("A")
    h = im.height
    fade = max(1, int(h * FADE))
    px = alpha.load()
    for y in range(h):
        k = 1.0
        if y < fade:
            k = y / fade
        elif y > h - fade:
            k = (h - y) / fade
        if k < 1:
            k = k * k * (3 - 2 * k)                  # smooth
            for x in range(im.width):
                px[x, y] = int(px[x, y] * k)
    im.putalpha(alpha)
    return im


def main():
    only = sys.argv[1:]
    data = {}
    if os.path.exists(DATA):
        text = open(DATA, encoding="utf-8").read()
        start = text.find("{")
        if start != -1:
            try:
                data = json.loads(text[start:text.rindex("}") + 1])
            except ValueError:
                data = {}
    session = new_session("isnet-general-use")
    for wid in sorted(os.listdir(WATCHES)):
        src = os.path.join(WATCHES, wid, "front.jpg")
        if not os.path.exists(src) or (only and wid not in only):
            continue
        im = remove(Image.open(src).convert("RGB"), session=session, post_process_mask=True).convert("RGBA")
        info = measure(im.getchannel("A"))
        im = fade_ends(im)
        box = im.getchannel("A").getbbox()
        im = im.crop(box)
        info = {"width": im.width, "height": im.height, "caseWidth": info["caseWidth"],
                "cx": round(info["cx"] - box[0], 1), "cy": round(info["cy"] - box[1], 1)}
        im.save(os.path.join(WATCHES, wid, "tryon.webp"), "WEBP", quality=88, method=6)
        data[wid] = info
        print("%-24s case %d px wide, cut-out %dx%d" % (wid, info["caseWidth"], im.width, im.height))
    with open(DATA, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* Built by tools/cutouts.py: the Try It On cut-out of each watch (images/watches/<id>/tryon.webp),\n"
                 "   its size in pixels, the case width in pixels and the case centre. Don't edit by hand. */\n")
        fh.write("window.VAUREL_TRYON_CUTOUTS = " + json.dumps(data, indent=1, sort_keys=True) + ";\n")


if __name__ == "__main__":
    main()
