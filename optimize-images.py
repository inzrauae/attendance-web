"""
Shrinks the site's images so pages load fast. Safe to run again at any time.

    python optimize-images.py
    python build.py

What it does (needs Pillow:  pip install pillow):
  * Homepage hero: source-images/blog-attendance-new.png (2.2 MB) -> hero-desktop.webp + hero-desktop-960.webp
  * Blog images: resized to 1200 px wide and recompressed, plus a 600 px copy (*-600.webp)
    used by the blog cards on the homepage, blog list and "related articles".
  * Product photos (*-regenerated.webp): resized to at most 900 px.
Add a new blog image as  public/assets/img/blog-<name>.webp  and run this again.
"""
import pathlib
from PIL import Image

IMG = pathlib.Path(__file__).parent / "public" / "assets" / "img"


def save_webp(im, dest, width, quality):
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    tmp = dest.with_suffix(".tmp.webp")
    im.save(tmp, "WEBP", quality=quality, method=6)
    tmp.replace(dest)
    return dest.stat().st_size


def report(name, before, after):
    print(f"{name:55s} {before // 1024:6d} KB -> {after // 1024:5d} KB")


def load(path):
    im = Image.open(path)
    im.load()
    return im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") and "transparency" in im.info or im.mode == "RGBA" else "RGB")


# 1. Homepage hero
src = pathlib.Path(__file__).parent / "source-images" / "blog-attendance-new.png"  # kept out of public/ so it is not deployed
if src.exists():
    im = load(src).convert("RGB")
    report("hero-desktop.webp", src.stat().st_size, save_webp(im, IMG / "hero-desktop.webp", 1672, 72))
    report("hero-desktop-960.webp", src.stat().st_size, save_webp(im, IMG / "hero-desktop-960.webp", 960, 72))

# 2. Blog images
for f in sorted(IMG.glob("blog-*.webp")):
    if f.stem.endswith("-600"):
        continue
    before = f.stat().st_size
    im = load(f)
    if im.width > 1200 or before > 120_000:
        report(f.name, before, save_webp(im, f, 1200, 74))
    report(f.stem + "-600.webp", before, save_webp(im, f.with_name(f.stem + "-600.webp"), 600, 72))

# 3. Product photos
for f in sorted((IMG / "products").glob("*-regenerated.webp")):
    before = f.stat().st_size
    im = load(f)
    if max(im.size) > 900:
        scale = 900 / max(im.size)
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        report("products/" + f.name, before, save_webp(im, f, im.width, 80))
