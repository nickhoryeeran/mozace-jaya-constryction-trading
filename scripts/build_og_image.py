"""One-off: compose the 1200x630 Open Graph / Twitter Card share image."""
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

W, H = 1200, 630
INK = (10, 9, 8)
GOLD = (217, 178, 95)
LIGHT_GOLD = (240, 215, 154)
BONE = (242, 235, 219)

img = Image.new("RGB", (W, H), INK)
draw = ImageDraw.Draw(img)

# Right-side architecture photo, darkened and faded into the ink background
photo = Image.open("assets/img/about-facade-480.jpg").convert("RGB")
ph_w = 640
ph_h = round(photo.height * (ph_w / photo.width))
photo = photo.resize((ph_w, ph_h), Image.LANCZOS)
photo = ImageEnhance.Brightness(photo).enhance(0.55)
photo = ImageEnhance.Contrast(photo).enhance(1.05)
py = (H - ph_h) // 2 if ph_h < H else 0
if ph_h > H:
    photo = photo.crop((0, (ph_h - H) // 2, ph_w, (ph_h - H) // 2 + H))
    py = 0
img.paste(photo, (W - ph_w, py))

# Left-to-right ink gradient over the photo for legibility, fading to solid ink on the left
grad = Image.new("L", (W, 1))
for x in range(W):
    t = x / W
    # fully opaque ink until ~45%, then fade out by ~78%
    if t < 0.45:
        a = 255
    elif t < 0.80:
        a = int(255 * (1 - (t - 0.45) / (0.80 - 0.45)))
    else:
        a = 0
    grad.putpixel((x, 0), a)
grad = grad.resize((W, H))
overlay = Image.new("RGB", (W, H), INK)
img = Image.composite(overlay, img, grad)
draw = ImageDraw.Draw(img)

f_wordmark = ImageFont.truetype("/tmp/jost.ttf", 34)
f_wordmark.set_variation_by_axes([600])
f_tagline = ImageFont.truetype("/tmp/jost.ttf", 22)
f_tagline.set_variation_by_axes([400])
f_h1 = ImageFont.truetype("/tmp/cormorant.ttf", 64)
f_h1.set_variation_by_axes([700])
f_sub = ImageFont.truetype("/tmp/jost.ttf", 24)
f_sub.set_variation_by_axes([400])

x = 72
y = 110

draw.text((x, y), "MOZACE JAYA", font=f_wordmark, fill=BONE)
draw.text((x, y + 44), "CONSTRUCTION & TRADING", font=f_tagline, fill=GOLD)

draw.line([(x, y + 92), (x + 70, y + 92)], fill=GOLD, width=3)

draw.text((x, y + 130), "Finishes that outlast", font=f_h1, fill=BONE)
draw.text((x, y + 130 + 76), "the building.", font=f_h1, fill=LIGHT_GOLD)

draw.text((x, y + 130 + 76 + 92), "Tiling · Granite Flooring · Plasterglass Ceilings", font=f_sub, fill=BONE)
draw.text((x, y + 130 + 76 + 92 + 34), "Johor · Penang · Kuala Lumpur", font=f_sub, fill=(167, 156, 134))

img.save("assets/img/og-share.jpg", "JPEG", quality=88, optimize=True)
print("saved", img.size)
