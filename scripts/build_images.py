"""
One-off asset pipeline: crops photo regions from the raw company-profile
slide exports in assets/source/ and writes optimised, multi-width WebP +
JPEG variants into assets/img/. Not shipped to production; re-run manually
if source slides change.
"""
from PIL import Image
import os

SRC = "assets/source"
IMG = "assets/img"
os.makedirs(IMG, exist_ok=True)

WIDTHS = [480, 800, 1400]

def export(name, crop_img, widths=WIDTHS, quality_webp=82, quality_jpg=80):
    w0, h0 = crop_img.size
    for w in widths:
        if w > w0:
            continue
        h = round(h0 * (w / w0))
        resized = crop_img.resize((w, h), Image.LANCZOS)
        resized.save(f"{IMG}/{name}-{w}.webp", "WEBP", quality=quality_webp)
        resized.convert("RGB").save(f"{IMG}/{name}-{w}.jpg", "JPEG", quality=quality_jpg, optimize=True, progressive=True)
    print(f"{name}: source {w0}x{h0}, exported {[w for w in widths if w <= w0]}")

def crop(src, box):
    return Image.open(os.path.join(SRC, src)).convert("RGB").crop(box)

# --- About section facade photo (black & white architecture shard) ---
export("about-facade", crop("p03-about.png", (860, 140, 1491, 985)), widths=[480, 800])

# --- Logo lockup (raster stand-in; TODO real SVG) ---
logo = crop("p03-about.png", (82, 15, 466, 93))
logo.save(f"{IMG}/logo-mj.png")
icon = crop("p03-about.png", (82, 15, 185, 95))
icon.save(f"{IMG}/mj-icon-source.png")

# --- Completed projects gallery (9 projects) ---
# box insets trimmed 6-8px to remove thin gold slide borders
projects = {
    "proj-langkawi-airport":   ("p07-langkawi-airport.jpeg", (58, 123, 970, 657)),
    "proj-ipk-alor-setar":     ("p09-ipk-federalgovt.jpeg", (583, 123, 1435, 522)),
    "proj-federal-govt":       ("p09-ipk-federalgovt.jpeg", (63, 551, 915, 952)),
    "proj-national-school":    ("p10-school-fireresuce.jpeg", (583, 123, 1435, 522)),
    "proj-perlis-fire-rescue": ("p10-school-fireresuce.jpeg", (63, 551, 915, 952)),
    "proj-miec":               ("p11-miec-langkawisaga.jpeg", (583, 123, 1435, 522)),
    "proj-langkawi-saga":      ("p11-miec-langkawisaga.jpeg", (63, 551, 915, 952)),
    "proj-kedah-art-gallery":  ("p06-projects-2018.png", (533, 163, 1435, 522)),
    "proj-perlis-ipk-kangar":  ("p06-projects-2018.png", (533, 553, 1435, 925)),
}
for name, (src, box) in projects.items():
    export(name, crop(src, box), widths=[480, 800])

print("done")
