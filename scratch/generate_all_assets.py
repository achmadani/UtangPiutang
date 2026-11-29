import os
import sys
import subprocess
from PIL import Image

sys.path.insert(0, os.path.abspath("scratch"))
from asset_templates import (
    get_icon_svg,
    get_splash_svg,
    get_favicon_svg,
    get_notification_vector_xml
)

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SCRATCH = os.path.abspath("scratch")
ASSETS_DIR = os.path.abspath("assets")
ANDROID_RES = os.path.abspath("android/app/src/main/res")
IOS_XCASSETS = os.path.abspath("ios/App/App/Assets.xcassets")
PUBLIC_DIR = os.path.abspath("public")

def render_chrome(html_content, output_png, width, height, transparent=False):
    html_path = os.path.join(SCRATCH, "_temp_render.html")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write(html_content)

    os.makedirs(os.path.dirname(output_png), exist_ok=True)
    cmd = [
        CHROME,
        "--headless",
        "--no-sandbox",
        "--disable-gpu",
        f"--user-data-dir=/tmp/chrome-run-{width}x{height}",
        "--force-device-scale-factor=1",
        f"--window-size={width},{height}",
        "--hide-scrollbars",
        f"--screenshot={output_png}",
    ]
    if transparent:
        cmd.append("--default-background-color=00000000")
    cmd.append(f"file://{html_path}")

    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if res.returncode != 0:
        raise RuntimeError(f"Chrome render failed with code {res.returncode}")

def make_html_wrapper(svg_str, width, height, transparent=False):
    bg_style = "background: transparent;" if transparent else "background: #011b1a;"
    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  html, body {{ width: {width}px; height: {height}px; {bg_style} overflow: hidden; }}
  svg {{ width: {width}px; height: {height}px; display: block; }}
</style>
</head>
<body>
{svg_str}
</body>
</html>"""

def generate_all():
    os.makedirs(SCRATCH, exist_ok=True)
    os.makedirs(ASSETS_DIR, exist_ok=True)

    print("--- 1. Generating Master Images ---")

    # A. Master Icon 1024x1024 RGB (no alpha)
    print("Rendering Master Icon...")
    icon_svg = get_icon_svg(transparent_bg=False, scale_factor=1.0)
    icon_html = make_html_wrapper(icon_svg, 1024, 1024, transparent=False)
    master_icon_path = os.path.join(SCRATCH, "master_icon.png")
    render_chrome(icon_html, master_icon_path, 1024, 1024, transparent=False)
    with Image.open(master_icon_path) as img:
        img_rgb = img.convert("RGB")
        img_rgb.save(master_icon_path)
        img_rgb.save(os.path.join(ASSETS_DIR, "icon.png"))
        img_rgb.save(os.path.join(ASSETS_DIR, "icon-only.png"))
        print(f"Master Icon saved: {img_rgb.size}, {img_rgb.mode}")

    # B. Android Adaptive Foreground 1024x1024 RGBA (transparent)
    print("Rendering Android Adaptive Foreground...")
    fg_svg = get_icon_svg(transparent_bg=True, scale_factor=0.68)
    fg_html = make_html_wrapper(fg_svg, 1024, 1024, transparent=True)
    master_fg_path = os.path.join(SCRATCH, "master_fg.png")
    render_chrome(fg_html, master_fg_path, 1024, 1024, transparent=True)
    with Image.open(master_fg_path) as img:
        img_rgba = img.convert("RGBA")
        img_rgba.save(master_fg_path)
        img_rgba.save(os.path.join(ASSETS_DIR, "icon-foreground.png"))
        print(f"Master Foreground saved: {img_rgba.size}, {img_rgba.mode}")

    # C. Android Adaptive Background 1024x1024 RGB
    print("Rendering Android Adaptive Background...")
    bg_svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#022422" />
      <stop offset="40%" stop-color="#064e48" />
      <stop offset="80%" stop-color="#0f766e" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>
    <radialGradient id="bgRadial" cx="50%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.35" />
      <stop offset="55%" stop-color="#0f766e" stop-opacity="0.10" />
      <stop offset="100%" stop-color="#011615" stop-opacity="0.55" />
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bgGrad)" />
  <rect width="1024" height="1024" fill="url(#bgRadial)" />
</svg>"""
    bg_html = make_html_wrapper(bg_svg, 1024, 1024, transparent=False)
    master_bg_path = os.path.join(SCRATCH, "master_bg.png")
    render_chrome(bg_html, master_bg_path, 1024, 1024, transparent=False)
    with Image.open(master_bg_path) as img:
        img_rgb = img.convert("RGB")
        img_rgb.save(master_bg_path)
        img_rgb.save(os.path.join(ASSETS_DIR, "icon-background.png"))
        print(f"Master Background saved: {img_rgb.size}, {img_rgb.mode}")

    # D. Android Round Icon 1024x1024 RGBA (circle mask)
    print("Rendering Android Round Icon...")
    round_svg = get_icon_svg(transparent_bg=False, scale_factor=0.90, is_circle_clip=True)
    round_html = make_html_wrapper(round_svg, 1024, 1024, transparent=True)
    master_round_path = os.path.join(SCRATCH, "master_round.png")
    render_chrome(round_html, master_round_path, 1024, 1024, transparent=True)
    with Image.open(master_round_path) as img:
        img_rgba = img.convert("RGBA")
        img_rgba.save(master_round_path)
        print(f"Master Round Icon saved: {img_rgba.size}, {img_rgba.mode}")

    # E. iOS Universal Splash 2732x2732 RGB
    print("Rendering iOS Universal Splash (2732x2732)...")
    splash_ios_svg = get_splash_svg(2732, 2732, is_landscape=False)
    splash_ios_html = make_html_wrapper(splash_ios_svg, 2732, 2732, transparent=False)
    master_splash_ios_path = os.path.join(SCRATCH, "master_splash_ios.png")
    render_chrome(splash_ios_html, master_splash_ios_path, 2732, 2732, transparent=False)
    with Image.open(master_splash_ios_path) as img:
        img_rgb = img.convert("RGB")
        img_rgb.save(master_splash_ios_path)
        img_rgb.save(os.path.join(ASSETS_DIR, "splash.png"))
        img_rgb.save(os.path.join(ASSETS_DIR, "splash-dark.png"))
        print(f"Master iOS Splash saved: {img_rgb.size}, {img_rgb.mode}")

    # F. Android Portrait Splash Master 1280x1920 RGB
    print("Rendering Android Portrait Splash (1280x1920)...")
    splash_port_svg = get_splash_svg(1280, 1920, is_landscape=False)
    splash_port_html = make_html_wrapper(splash_port_svg, 1280, 1920, transparent=False)
    master_splash_port_path = os.path.join(SCRATCH, "master_splash_port.png")
    render_chrome(splash_port_html, master_splash_port_path, 1280, 1920, transparent=False)
    with Image.open(master_splash_port_path) as img:
        img_rgb = img.convert("RGB")
        img_rgb.save(master_splash_port_path)
        print(f"Master Android Portrait Splash saved: {img_rgb.size}, {img_rgb.mode}")

    # G. Android Landscape Splash Master 1920x1280 RGB
    print("Rendering Android Landscape Splash (1920x1280)...")
    splash_land_svg = get_splash_svg(1920, 1280, is_landscape=True)
    splash_land_html = make_html_wrapper(splash_land_svg, 1920, 1280, transparent=False)
    master_splash_land_path = os.path.join(SCRATCH, "master_splash_land.png")
    render_chrome(splash_land_html, master_splash_land_path, 1920, 1280, transparent=False)
    with Image.open(master_splash_land_path) as img:
        img_rgb = img.convert("RGB")
        img_rgb.save(master_splash_land_path)
        print(f"Master Android Landscape Splash saved: {img_rgb.size}, {img_rgb.mode}")

    print("\n--- 2. Exporting to iOS Target Files ---")
    # iOS AppIcon 1024x1024 (NO ALPHA)
    ios_icon_dest = os.path.join(IOS_XCASSETS, "AppIcon.appiconset", "AppIcon-512@2x.png")
    with Image.open(master_icon_path) as img:
        img.convert("RGB").save(ios_icon_dest)
        print(f"Exported iOS icon: {ios_icon_dest}")

    # iOS Splash Universal 2732x2732
    ios_splash_dir = os.path.join(IOS_XCASSETS, "Splash.imageset")
    for name in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
        dest = os.path.join(ios_splash_dir, name)
        with Image.open(master_splash_ios_path) as img:
            img.convert("RGB").save(dest)
            print(f"Exported iOS splash: {dest}")

    print("\n--- 3. Exporting to Android Target Files ---")
    # Android Launcher Icons (Square, Round, Foreground)
    densities = [
        ("mdpi", 48, 108),
        ("hdpi", 72, 162),
        ("xhdpi", 96, 216),
        ("xxhdpi", 144, 324),
        ("xxxhdpi", 192, 432),
    ]

    master_icon_img = Image.open(master_icon_path)
    master_round_img = Image.open(master_round_path)
    master_fg_img = Image.open(master_fg_path)

    for density, icon_sz, fg_sz in densities:
        d_dir = os.path.join(ANDROID_RES, f"mipmap-{density}")
        os.makedirs(d_dir, exist_ok=True)

        # ic_launcher.png
        icon_out = os.path.join(d_dir, "ic_launcher.png")
        resized_icon = master_icon_img.resize((icon_sz, icon_sz), Image.Resampling.LANCZOS)
        resized_icon.save(icon_out)

        # ic_launcher_round.png
        round_out = os.path.join(d_dir, "ic_launcher_round.png")
        resized_round = master_round_img.resize((icon_sz, icon_sz), Image.Resampling.LANCZOS)
        resized_round.save(round_out)

        # ic_launcher_foreground.png
        fg_out = os.path.join(d_dir, "ic_launcher_foreground.png")
        resized_fg = master_fg_img.resize((fg_sz, fg_sz), Image.Resampling.LANCZOS)
        resized_fg.save(fg_out)

        print(f"Exported Android mipmap-{density}: icon={icon_sz}x{icon_sz}, fg={fg_sz}x{fg_sz}")

    # Android Splash Screens
    port_targets = [
        ("drawable-port-xxxhdpi", 1280, 1920),
        ("drawable-port-xxhdpi", 960, 1600),
        ("drawable-port-xhdpi", 720, 1280),
        ("drawable-port-hdpi", 480, 800),
        ("drawable-port-mdpi", 320, 480),
    ]
    master_port_img = Image.open(master_splash_port_path)
    for folder, w, h in port_targets:
        out_dir = os.path.join(ANDROID_RES, folder)
        os.makedirs(out_dir, exist_ok=True)
        dest = os.path.join(out_dir, "splash.png")
        resized = master_port_img.resize((w, h), Image.Resampling.LANCZOS).convert("RGB")
        resized.save(dest)
        print(f"Exported Android portrait splash ({w}x{h}): {dest}")

    land_targets = [
        ("drawable-land-xxxhdpi", 1920, 1280),
        ("drawable-land-xxhdpi", 1600, 960),
        ("drawable-land-xhdpi", 1280, 720),
        ("drawable-land-hdpi", 800, 480),
        ("drawable-land-mdpi", 480, 320),
    ]
    master_land_img = Image.open(master_splash_land_path)
    for folder, w, h in land_targets:
        out_dir = os.path.join(ANDROID_RES, folder)
        os.makedirs(out_dir, exist_ok=True)
        dest = os.path.join(out_dir, "splash.png")
        resized = master_land_img.resize((w, h), Image.Resampling.LANCZOS).convert("RGB")
        resized.save(dest)
        print(f"Exported Android landscape splash ({w}x{h}): {dest}")

    # Default fallback splash
    default_splash = os.path.join(ANDROID_RES, "drawable", "splash.png")
    master_land_img.resize((480, 320), Image.Resampling.LANCZOS).convert("RGB").save(default_splash)
    print(f"Exported Android default splash: {default_splash}")

    # Android ic_launcher_background color
    bg_xml_path = os.path.join(ANDROID_RES, "values", "ic_launcher_background.xml")
    with open(bg_xml_path, "w", encoding="utf-8") as f:
        f.write("""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#042F2E</color>
</resources>
""")
    print(f"Updated Android ic_launcher_background: {bg_xml_path}")

    # Android ic_stat_notify.xml
    notify_xml_path = os.path.join(ANDROID_RES, "drawable", "ic_stat_notify.xml")
    with open(notify_xml_path, "w", encoding="utf-8") as f:
        f.write(get_notification_vector_xml())
    print(f"Updated Android notification icon vector: {notify_xml_path}")

    print("\n--- 4. Exporting Web Favicon & PWA Icons ---")
    # public/favicon.svg
    fav_svg_path = os.path.join(PUBLIC_DIR, "favicon.svg")
    with open(fav_svg_path, "w", encoding="utf-8") as f:
        f.write(get_favicon_svg())
    print(f"Updated web favicon SVG: {fav_svg_path}")

    # public/favicon.png (64x64)
    fav_png_path = os.path.join(PUBLIC_DIR, "favicon.png")
    master_icon_img.resize((64, 64), Image.Resampling.LANCZOS).save(fav_png_path)
    print(f"Created web favicon PNG: {fav_png_path}")

    # public/apple-touch-icon.png (180x180)
    touch_icon_path = os.path.join(PUBLIC_DIR, "apple-touch-icon.png")
    master_icon_img.resize((180, 180), Image.Resampling.LANCZOS).save(touch_icon_path)
    print(f"Created apple-touch-icon PNG: {touch_icon_path}")

    print("\nAll assets successfully generated!")

if __name__ == "__main__":
    generate_all()
