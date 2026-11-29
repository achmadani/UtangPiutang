import os
import subprocess
from PIL import Image

def render_svg_to_png(svg_path, png_path, width, height):
    chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    cmd = [
        chrome,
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
        raise RuntimeError(f"Chrome render failed with code {res.returncode}")

print("Testing render setup...")
