from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "store-assets"
ASSETS.mkdir(exist_ok=True)

PURPLE = (103, 57, 169)
LIGHT_PURPLE = (148, 92, 211)
PINK = (239, 77, 150)

def font(size, bold=False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()

def candy(draw, cx, cy, r, color, highlight):
    draw.ellipse((cx-r, cy-r, cx+r, cy+r), fill=color)
    draw.ellipse((cx-r*.55, cy-r*.58, cx-r*.25, cy-r*.28), fill=highlight)
    draw.ellipse((cx-r*.72, cy-r*.72, cx+r*.72, cy+r*.72), outline=(255, 255, 255, 70), width=max(2, r//12))

def icon(size):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, size-1, size-1), radius=size//5, fill=(107, 56, 183, 255))
    d.ellipse((size*.12, size*.12, size*.88, size*.88), fill=(255, 255, 255, 34))
    candy(d, int(size*.50), int(size*.48), int(size*.25), PINK+(255,), (255, 230, 245, 255))
    candy(d, int(size*.27), int(size*.67), int(size*.18), (89, 190, 245, 255), (220, 246, 255, 255))
    candy(d, int(size*.70), int(size*.68), int(size*.18), (255, 198, 57, 255), (255, 247, 190, 255))
    return im

icon(512).save(ASSETS / "app-icon-512.png")

mipmap = ROOT / "android/app/src/main/res"
icon_sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for density, size in icon_sizes.items():
    folder = mipmap / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon(size).save(folder / "ic_launcher.png")
    icon(size).save(folder / "ic_launcher_round.png")
    icon(int(size*.78)).save(folder / "ic_launcher_foreground.png")

feature = Image.new("RGBA", (1024, 500), (0, 0, 0, 0))
d = ImageDraw.Draw(feature)
d.rectangle((0, 0, 1024, 500), fill=(91, 48, 153, 255))
for x in range(-100, 1200, 80):
    d.ellipse((x, 420-(x%120), x+100, 520-(x%120)), fill=(121, 75, 184, 255))

title = "SUGAR SPLASH"
title_font = font(74, True)
subtitle_font = font(34, False)
d.text((70, 145), title, font=title_font, fill=(255, 255, 255, 255), stroke_width=3, stroke_fill=(206, 101, 180, 255))
d.text((74, 235), "Match • Pop • Play", font=subtitle_font, fill=(255, 232, 168, 255))

for i, (cx, cy, r, color) in enumerate([
    (790, 160, 65, (239,77,150,255)),
    (910, 260, 78, (89,190,245,255)),
    (760, 340, 58, (255,198,57,255)),
    (920, 390, 48, (112,220,175,255)),
]):
    candy(d, cx, cy, r, color, (255,255,255,255))
feature.save(ASSETS / "feature-graphic-1024x500.png")

for w, h, name in [(1080, 1920, "phone-portrait"), (1080, 1080, "phone-square")]:
    splash = Image.new("RGBA", (w, h), (91, 48, 153, 255))
    sd = ImageDraw.Draw(splash)
    sd.ellipse((-260, -180, w+260, h*.40), fill=(138, 82, 200, 255))
    candy(sd, w//2, int(h*.43), int(w*.15), PINK+(255,), (255,230,245,255))
    sd.text((w//2, int(h*.58)), "SUGAR SPLASH", font=font(int(w*.08), True), anchor="mm",
            fill=(255,255,255,255), stroke_width=3, stroke_fill=(206,101,180,255))
    splash.save(mipmap / "drawable/splash.png")
    splash.save(mipmap / f"drawable-{name}/splash.png") if (mipmap/f"drawable-{name}").exists() else None

(ASSETS / "store-description.txt").write_text(
"""Title: Sugar Splash

Short description:
Match colorful candies, trigger sweet cascades, and beat every level!

Full description:
Dive into Sugar Splash, a bright and satisfying match-3 puzzle adventure!

Swap adjacent candies to match three or more, create dazzling cascades, collect special colors, and complete each level before your moves run out.

Features:
• Easy-to-learn, colorful match-3 gameplay
• Hundreds of board combinations and cascading matches
• Level goals and move challenges
• Smooth touch and swipe controls
• Portrait design optimized for Android phones
• Fully playable offline

Whether you have a minute or want to relax for longer, Sugar Splash is a cheerful puzzle game for every skill level.

Note: This game contains no third-party account login or payment requirement.
""",
encoding="utf-8")
