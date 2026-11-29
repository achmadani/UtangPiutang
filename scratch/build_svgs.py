import os
import sys
import subprocess
from PIL import Image

sys.path.insert(0, os.path.abspath("scratch"))
from asset_templates import get_icon_svg, get_splash_svg, get_notification_vector_xml

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def render_svg_to_png(svg_path, png_path, width, height):
    os.makedirs(os.path.dirname(os.path.abspath(png_path)), exist_ok=True)
    cmd = [
        CHROME,
        "--headless",
        "--no-sandbox",
        "--disable-gpu",
        "--user-data-dir=/tmp/chrome-render",
        f"--screenshot={png_path}",
        f"--window-size={width},{height}",
        "--hide-scrollbars",
        f"file://{os.path.abspath(svg_path)}"
    ]
    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if res.returncode != 0:
        raise RuntimeError(f"Chrome render failed on {svg_path} (code {res.returncode})")

# 1. Write SVGs to scratch
scratch_dir = "scratch"
os.makedirs(scratch_dir, exist_ok=True)

# Master Icon (solid background)
icon_svg_path = os.path.join(scratch_dir, "icon-master.svg")
with open(icon_svg_path, "w") as f:
    f.write(get_icon_svg(transparent_bg=False, scale_factor=1.0))

# Android Adaptive Foreground (transparent background, scale 0.70 for safe-zone)
icon_fg_svg_path = os.path.join(scratch_dir, "icon-foreground.svg")
with open(icon_fg_svg_path, "w") as f:
    f.write(get_icon_svg(transparent_bg=True, scale_factor=0.68))

# Android Round Icon (circle clipped)
icon_round_svg_path = os.path.join(scratch_dir, "icon-round.svg")
with open(icon_round_svg_path, "w") as f:
    f.write(get_icon_svg(transparent_bg=False, scale_factor=0.92, is_circle_clip=True))

# Splash Portrait Master (2732x2732 universal square/portrait)
splash_ios_svg_path = os.path.join(scratch_dir, "splash-ios.svg")
with open(splash_ios_svg_path, "w") as f:
    f.write(get_splash_svg(2732, 2732, is_landscape=False))

# Splash Portrait Android Master (1280x1920)
splash_port_svg_path = os.path.join(scratch_dir, "splash-portrait.svg")
with open(splash_port_svg_path, "w") as f:
    f.write(get_splash_svg(1280, 1920, is_landscape=False))

# Splash Landscape Android Master (1920x1280)
splash_land_svg_path = os.path.join(scratch_dir, "splash-landscape.svg")
with open(splash_land_svg_path, "w") as f:
    f.write(get_splash_svg(1920, 1280, is_landscape=True))

print("SVGs generated in scratch/")
