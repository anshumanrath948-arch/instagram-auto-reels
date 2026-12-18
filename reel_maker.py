#!/usr/bin/env python3
"""Create a simple 8-second vertical product reel from one image using FFmpeg."""

import argparse
import shutil
import subprocess
import tempfile
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


def load_font(size: int):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/Library/Fonts/Arial Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--image-url", required=True)
    parser.add_argument("--headline", default="NEW DROP")
    parser.add_argument("--output", default="reel.mp4")
    args = parser.parse_args()

    if not shutil.which("ffmpeg"):
        raise SystemExit("FFmpeg is required but was not found.")

    with tempfile.TemporaryDirectory() as temp_dir:
        temp = Path(temp_dir)
        source = temp / "product-image"
        request = urllib.request.Request(
            args.image_url,
            headers={"User-Agent": "Mozilla/5.0"}
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            source.write_bytes(response.read())

        with Image.open(source) as original:
            image = ImageOps.fit(original.convert("RGB"), (1080, 1920))
        draw = ImageDraw.Draw(image)
        font = load_font(76)
        headline = args.headline[:34].upper()
        box = draw.textbbox((0, 0), headline, font=font, stroke_width=2)
        text_width = box[2] - box[0]
        x = max(36, (1080 - text_width) // 2)
        draw.rounded_rectangle((36, 110, 1044, 250), radius=28, fill=(0, 0, 0))
        draw.text((x, 145), headline, font=font, fill=(255, 255, 255),
                  stroke_width=1, stroke_fill=(0, 0, 0))
        prepared = temp / "prepared.jpg"
        image.save(prepared, quality=94)

        output = Path(args.output)
        output.parent.mkdir(parents=True, exist_ok=True)
        command = [
            "ffmpeg", "-y", "-loop", "1", "-i", str(prepared),
            "-vf",
            "zoompan=z='min(zoom+0.0007,1.10)':d=240:"
            "s=1080x1920:fps=30,format=yuv420p",
            "-t", "8", "-r", "30", "-an",
            "-c:v", "libx264", "-pix_fmt", "yuv420p",
            str(output),
        ]
        subprocess.run(command, check=True)
        print(f"Created {output.resolve()}")


if __name__ == "__main__":
    main()
