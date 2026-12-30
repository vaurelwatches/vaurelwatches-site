#!/usr/bin/env python3
"""Vaurel: make the Try It On cut-outs.

For each watch in images/watches/<id>/, cuts the watch out of its front photo
(front.jpg), softly fades the ends of the strap so it blends into the wrist,
trims the empty space, and saves images/watches/<id>/tryon.webp (transparent).
It also measures each case's width in the photo, so Try It On can draw the
watch at its true size, removes the photographed second hand (Try It On draws
a moving one), and writes the measurements, the hand and the balance wheel
positions to js/tryon-cutouts.js.

Run it after adding a watch or replacing a front photo:

  python3 -m pip install rembg onnxruntime pillow opencv-python-headless   (once; about 250 MB)
  python3 tools/cutouts.py                              (all watches)
  python3 tools/cutouts.py mens-emerald-green           (just one)

The first run downloads the background removal model (about 170 MB).
"""
import json
import os
import sys

try:
    import cv2
    import numpy as np
    from PIL import Image
    from rembg import new_session, remove
except ImportError:
    sys.exit("Please install the tools first:  python3 -m pip install rembg onnxruntime pillow opencv-python-headless")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WATCHES = os.path.join(ROOT, "images", "watches")
DATA = os.path.join(ROOT, "js", "tryon-cutouts.js")
FADE = 0.14           # fraction of the height faded out at each end of the strap

# Where the hands and the balance wheel are, as a fraction of the case width, from the case centre
# (measured on the photos: every watch in a collection is photographed the same way).
#   pin: centre of the hands; tip and tail: the two ends of the second hand; balance: the beating wheel
DIAL = {
    "men": {"pin": (0.0045, -0.0089), "tip": (-0.1244, 0.2941), "tail": (0.0538, -0.1070), "hand": 0.0062,
            "balance": (-0.1066, 0.1635, 0.036)},
    "women": {"pin": (0.0045, -0.0089), "tip": (-0.1331, 0.2978), "tail": (0.0542, -0.1070), "hand": 0.0068,
              "balance": (-0.0416, 0.1827, 0.030)},
}


def remove_second_hand(im, info, dial):
    """Paint out the photographed second hand, so a moving one can be drawn in its place."""
    w = info["caseWidth"]
    at = lambda p: (info["cx"] + p[0] * w, info["cy"] + p[1] * w)
    pin, tip, tail = at(dial["pin"]), at(dial["tip"]), at(dial["tail"])
    rgba = np.array(im)
    rgb = cv2.cvtColor(rgba[:, :, :3], cv2.COLOR_RGB2BGR)
    mask = np.zeros(rgb.shape[:2], np.uint8)
    thick = max(3, int(round(w * dial["hand"] * 1.9)))
    cv2.line(mask, (int(tail[0]), int(tail[1])), (int(tip[0]), int(tip[1])), 255, thick, cv2.LINE_AA)
    cv2.circle(mask, (int(pin[0]), int(pin[1])), int(w * 0.022), 0, -1)     # keep the centre and the other hands
    # The colour of the hand, for drawing the new one (sampled half way along, before painting it out)
    mid = (int(pin[0] + (tip[0] - pin[0]) * 0.55), int(pin[1] + (tip[1] - pin[1]) * 0.55))
    colour = rgba[mid[1] - 1:mid[1] + 2, mid[0] - 1:mid[0] + 2, :3].reshape(-1, 3).mean(axis=0)
    out = cv2.inpaint(rgb, mask, 3, cv2.INPAINT_TELEA)
    rgba[:, :, :3] = cv2.cvtColor(out, cv2.COLOR_BGR2RGB)
    return Image.fromarray(rgba, "RGBA"), "#%02x%02x%02x" % tuple(int(c) for c in colour)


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
        dial = DIAL["women" if wid.startswith("women") else "men"]
        im, hand_colour = remove_second_hand(im, info, dial)
        im = fade_ends(im)
        box = im.getchannel("A").getbbox()
        im = im.crop(box)
        w = info["caseWidth"]
        cx, cy = info["cx"] - box[0], info["cy"] - box[1]
        at = lambda p: [round(cx + p[0] * w, 1), round(cy + p[1] * w, 1)]
        info = {"width": im.width, "height": im.height, "caseWidth": w, "cx": round(cx, 1), "cy": round(cy, 1),
                "pin": at(dial["pin"]), "tip": at(dial["tip"]), "tail": at(dial["tail"]),
                "hand": round(w * dial["hand"], 2), "handColour": hand_colour,
                "balance": at(dial["balance"][:2]) + [round(w * dial["balance"][2], 1)]}
        im.save(os.path.join(WATCHES, wid, "tryon.webp"), "WEBP", quality=88, method=6)
        data[wid] = info
        print("%-24s case %d px wide, cut-out %dx%d" % (wid, info["caseWidth"], im.width, im.height))
    with open(DATA, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* Built by tools/cutouts.py: the Try It On cut-out of each watch (images/watches/<id>/tryon.webp),\n"
                 "   its size in pixels, the case width in pixels and the case centre. Don't edit by hand. */\n")
        fh.write("window.VAUREL_TRYON_CUTOUTS = " + json.dumps(data, indent=1, sort_keys=True) + ";\n")


if __name__ == "__main__":
    main()
