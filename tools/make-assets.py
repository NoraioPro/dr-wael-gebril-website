"""Generate optimized web images, favicons and the OG image from source-images/.

Run:  python tools/make-assets.py
Requires: Pillow
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source-images"
OUT = ROOT / "img"
OUT.mkdir(exist_ok=True)

NAVY = (11, 37, 69)
TEAL = (53, 194, 211)


def save_webp(img, name, quality=80):
    path = OUT / name
    img.save(path, "WEBP", quality=quality, method=6)
    print(f"{name:28s} {img.size[0]}x{img.size[1]}  {path.stat().st_size / 1024:.0f} KB")


def resized(img, width):
    h = round(img.height * width / img.width)
    return img.resize((width, h), Image.LANCZOS)


def photo(src, name, widths, crop=None):
    img = Image.open(SRC / src).convert("RGB")
    if crop:
        img = img.crop(crop)
    for w in widths:
        if w <= img.width:
            save_webp(resized(img, w), f"{name}-{w}.webp")
    if img.width < max(widths):
        save_webp(img, f"{name}-{img.width}.webp")


# Hero portrait (white coat), About portrait (suit), CTA/landscape, scrubs
photo("coat-portrait.jpeg", "hero", [480, 750])
photo("suit-arms-crossed.jpeg", "about", [480, 853])
photo("coat-landscape.jpeg", "banner", [640, 1125])
photo("scrubs-blue.jpeg", "surgeon", [480, 853])

# Open Graph / Twitter card 1200x630 (face near the top of the landscape shot)
land = Image.open(SRC / "coat-landscape.jpeg").convert("RGB")
crop = land.crop((0, 0, 1125, 591))
og = crop.resize((1200, 630), Image.LANCZOS)
og.save(OUT / "og-image.jpg", "JPEG", quality=84, optimize=True, progressive=True)
print("og-image.jpg", (OUT / "og-image.jpg").stat().st_size // 1024, "KB")


def draw_mark(size, bg=True):
    """The 'G' monogram: ring-G with an extended bar (echoes the coat embroidery)."""
    s = 8  # supersample
    n = size * s
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if bg:
        d.rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.22), fill=NAVY + (255,))
    u = n / 100.0
    cx, cy, r, w = 50 * u, 50 * u, 28 * u, 9 * u
    ro = r + w / 2  # PIL draws the stroke inward from the bbox, so grow it to centre the stroke on r
    d.arc((cx - ro, cy - ro, cx + ro, cy + ro), 0, 320, fill=TEAL + (255,), width=int(w))
    # round caps at the arc ends
    import math

    for ang in (0, 320):
        x = cx + r * math.cos(math.radians(ang))
        y = cy + r * math.sin(math.radians(ang))
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=TEAL + (255,))
    # bar
    d.line((cx + r, cy, cx + 2 * u, cy), fill=(255, 255, 255, 255), width=int(w))
    for x in (cx + r, cx + 2 * u):
        d.ellipse((x - w / 2, cy - w / 2, x + w / 2, cy + w / 2), fill=(255, 255, 255, 255))
    return img.resize((size, size), Image.LANCZOS)


draw_mark(180).save(ROOT / "apple-touch-icon.png")
draw_mark(192).save(ROOT / "icon-192.png")
draw_mark(512).save(ROOT / "icon-512.png")
ico = draw_mark(256)
ico.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("favicons written")
