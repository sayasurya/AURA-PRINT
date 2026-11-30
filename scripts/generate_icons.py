import os
from PIL import Image, ImageDraw, ImageFilter

def create_auraprint_icon(size=1024):
    # Palette definition
    CHARCOAL = (48, 56, 65, 255)       # #303841
    CHARCOAL_DARK = (34, 40, 49, 255)  # #222831
    TEAL = (118, 171, 174, 255)        # #76ABAE
    TEAL_LIGHT = (146, 191, 193, 255)  # #92BFC1
    CREAM = (239, 232, 221, 255)       # #EFE8DD
    CREAM_WHITE = (248, 245, 240, 255)
    ACCENT = (255, 87, 34, 255)        # #FF5722
    ACCENT_DARK = (230, 74, 25, 255)   # #E64A19
    TRANSPARENT = (0, 0, 0, 0)

    # Master image with alpha channel
    img = Image.new("RGBA", (size, size), TRANSPARENT)
    draw = ImageDraw.Draw(img)

    # 1. Base Squircle / App Container
    pad = int(size * 0.04)
    radius = int(size * 0.22)
    squircle_box = [pad, pad, size - pad, size - pad]

    # Gradient-like background container
    draw.rounded_rectangle(squircle_box, radius=radius, fill=CHARCOAL)

    # Subtle border ring around container
    border_width = int(size * 0.015)
    draw.rounded_rectangle(squircle_box, radius=radius, outline=TEAL, width=border_width)

    # 2. Concentric Radiant Aura Waves at the top (Zero-cable wireless emblem)
    center_x = size // 2
    aura_center_y = int(size * 0.38)

    # Outer wave
    r_outer = int(size * 0.32)
    draw.arc(
        [center_x - r_outer, aura_center_y - r_outer, center_x + r_outer, aura_center_y + r_outer],
        start=205, end=335, fill=TEAL, width=int(size * 0.022)
    )

    # Middle wave
    r_mid = int(size * 0.24)
    draw.arc(
        [center_x - r_mid, aura_center_y - r_mid, center_x + r_mid, aura_center_y + r_mid],
        start=200, end=340, fill=TEAL_LIGHT, width=int(size * 0.024)
    )

    # Inner wave
    r_inn = int(size * 0.16)
    draw.arc(
        [center_x - r_inn, aura_center_y - r_inn, center_x + r_inn, aura_center_y + r_inn],
        start=195, end=345, fill=CREAM, width=int(size * 0.026)
    )

    # 3. Paper Sheet passing through feeder (top paper)
    paper_w = int(size * 0.44)
    paper_h = int(size * 0.32)
    paper_left = center_x - paper_w // 2
    paper_top = int(size * 0.26)
    paper_box = [paper_left, paper_top, paper_left + paper_w, paper_top + paper_h]
    draw.rounded_rectangle(paper_box, radius=int(size * 0.035), fill=CREAM_WHITE)

    # Document text lines on paper
    line_x1 = paper_left + int(paper_w * 0.15)
    line_x2_full = paper_left + int(paper_w * 0.85)
    line_x2_short = paper_left + int(paper_w * 0.55)

    y_line1 = paper_top + int(paper_h * 0.22)
    y_line2 = paper_top + int(paper_h * 0.42)
    y_line3 = paper_top + int(paper_h * 0.62)
    lw = int(size * 0.016)

    draw.line([line_x1, y_line1, line_x2_full, y_line1], fill=TEAL, width=lw)
    draw.line([line_x1, y_line2, line_x2_short, y_line2], fill=TEAL, width=lw)
    draw.line([line_x1, y_line3, line_x2_full, y_line3], fill=TEAL, width=lw)

    # 4. Printer Body (Chassis) - Bold Flame Orange #FF5722
    body_w = int(size * 0.68)
    body_h = int(size * 0.32)
    body_left = center_x - body_w // 2
    body_top = int(size * 0.45)
    body_box = [body_left, body_top, body_left + body_w, body_top + body_h]
    draw.rounded_rectangle(body_box, radius=int(size * 0.05), fill=ACCENT)

    # Feeder slot (dark recess)
    slot_w = int(body_w * 0.72)
    slot_h = int(size * 0.035)
    slot_left = center_x - slot_w // 2
    slot_top = body_top + int(size * 0.03)
    draw.rounded_rectangle([slot_left, slot_top, slot_left + slot_w, slot_top + slot_h],
                           radius=int(size * 0.012), fill=CHARCOAL_DARK)

    # Output Paper Tray (Emerging from bottom of printer)
    out_w = int(size * 0.50)
    out_h = int(size * 0.16)
    out_left = center_x - out_w // 2
    out_top = body_top + body_h - int(size * 0.04)
    out_box = [out_left, out_top, out_left + out_w, out_top + out_h]
    draw.rounded_rectangle(out_box, radius=int(size * 0.035), fill=CREAM_WHITE)

    # Document printed text preview on emerging sheet
    out_y1 = out_top + int(out_h * 0.32)
    out_y2 = out_top + int(out_h * 0.60)
    draw.line([out_left + int(out_w * 0.15), out_y1, out_left + int(out_w * 0.85), out_y1], fill=ACCENT_DARK, width=lw)
    draw.line([out_left + int(out_w * 0.15), out_y2, out_left + int(out_w * 0.60), out_y2], fill=TEAL, width=lw)

    # Status LED on printer face
    led_radius = int(size * 0.02)
    led_x = body_left + int(body_w * 0.86)
    led_y = body_top + int(body_h * 0.45)
    draw.ellipse([led_x - led_radius, led_y - led_radius, led_x + led_radius, led_y + led_radius], fill=CREAM)

    led_glow = int(size * 0.012)
    draw.ellipse([led_x - led_glow, led_y - led_glow, led_x + led_glow, led_y + led_glow], fill=TEAL)

    return img

def export_all():
    base_dir = r"C:\Users\user\Desktop\print\nearbyprint-web"
    master = create_auraprint_icon(1024)

    # 1. Save public logo.png
    public_logo_path = os.path.join(base_dir, "public", "logo.png")
    master.resize((512, 512), Image.Resampling.LANCZOS).save(public_logo_path, format="PNG")
    print(f"Exported: {public_logo_path}")

    # 2. Save src-tauri icons
    icons_dir = os.path.join(base_dir, "src-tauri", "icons")
    os.makedirs(icons_dir, exist_ok=True)

    tauri_sizes = [
        ("32x32.png", 32),
        ("64x64.png", 64),
        ("128x128.png", 128),
        ("128x128@2x.png", 256),
        ("icon.png", 512),
        ("Square30x30Logo.png", 30),
        ("Square44x44Logo.png", 44),
        ("Square71x71Logo.png", 71),
        ("Square89x89Logo.png", 89),
        ("Square107x107Logo.png", 107),
        ("Square142x142Logo.png", 142),
        ("Square150x150Logo.png", 150),
        ("Square310x310Logo.png", 310),
        ("StoreLogo.png", 50),
    ]

    for filename, px in tauri_sizes:
        p = os.path.join(icons_dir, filename)
        master.resize((px, px), Image.Resampling.LANCZOS).save(p, format="PNG")
        print(f"Exported: {filename} ({px}x{px})")

    # 3. Save multi-resolution Windows .ico
    ico_path = os.path.join(icons_dir, "icon.ico")
    ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    master.save(ico_path, format="ICO", sizes=ico_sizes)
    print(f"Exported multi-size ICO: {ico_path}")

if __name__ == "__main__":
    export_all()
