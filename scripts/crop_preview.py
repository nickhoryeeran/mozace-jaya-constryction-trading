"""Crop candidate regions from source slides for visual review before finalizing."""
from PIL import Image
import os

SRC = "assets/source"
OUT = "/tmp/crop_preview"
os.makedirs(OUT, exist_ok=True)

jobs = {
    "about_facade": ("p03-about.png", (700, 0, 1491, 1040)),
    "logo_mark": ("p03-about.png", (80, 15, 480, 95)),
    "structure_photo": ("p05-structure.png", (44, 163, 412, 958)),
    "proj_kedah_art_gallery": ("p06-projects-2018.png", (525, 155, 1443, 528)),
    "proj_perlis_ipk_2018": ("p06-projects-2018.png", (525, 545, 1443, 932)),
    "proj_airport_main": ("p07-langkawi-airport.jpeg", (53, 118, 975, 662)),
    "proj_ipk_alorsetar": ("p09-ipk-federalgovt.jpeg", (578, 118, 1440, 527)),
    "proj_federalgovt": ("p09-ipk-federalgovt.jpeg", (58, 546, 920, 957)),
    "proj_school": ("p10-school-fireresuce.jpeg", (578, 118, 1440, 527)),
    "proj_fireresuce": ("p10-school-fireresuce.jpeg", (58, 546, 920, 957)),
    "proj_miec": ("p11-miec-langkawisaga.jpeg", (578, 118, 1440, 527)),
    "proj_langkawisaga": ("p11-miec-langkawisaga.jpeg", (58, 546, 920, 957)),
}

for name, (src, box) in jobs.items():
    im = Image.open(os.path.join(SRC, src)).convert("RGB")
    crop = im.crop(box)
    crop.save(os.path.join(OUT, f"{name}.png"))
    print(name, crop.size)
