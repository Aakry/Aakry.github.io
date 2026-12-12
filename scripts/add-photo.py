#!/usr/bin/env python3
"""
Prepare a photo for the site and print the JSON entry to paste into data/pictures.json
(or data/foods.json with --food).

What it does:
  - reads HEIC/JPEG/PNG (HEIC needs: pip install pillow pillow-heif)
  - rotates it upright, removes ALL metadata (EXIF, GPS location, camera), keeps the colour profile
  - writes <name>.webp (max 1400 px) and <name>-thumb.webp (400x400 square, or 400x220 for food)
  - prints the date and the GPS position it found, so you can fill in the place
    (the position is only printed here; it is never written to the site)

Usage:
  python3 scripts/add-photo.py IMG_1234.HEIC oberalpsee
  python3 scripts/add-photo.py IMG_5678.HEIC haidilao-xian-bbq --food
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageOps, ExifTags

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def gps(exif):
    g = exif.get_ifd(0x8825)
    if not g:
        return None
    g = {ExifTags.GPSTAGS.get(k, k): v for k, v in g.items()}

    def dec(v, ref):
        x = float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
        return -x if ref in ("S", "W") else x

    try:
        return round(dec(g["GPSLatitude"], g["GPSLatitudeRef"]), 5), round(dec(g["GPSLongitude"], g["GPSLongitudeRef"]), 5)
    except KeyError:
        return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("source")
    ap.add_argument("name", help="file name without extension, e.g. oberalpsee")
    ap.add_argument("--food", action="store_true", help="save into images/foodiko with a 400x220 card image")
    args = ap.parse_args()

    src = Image.open(args.source)
    exif = src.getexif()
    taken = exif.get_ifd(0x8769).get(36867) or exif.get(306)
    where = gps(exif)
    icc = src.info.get("icc_profile")

    im = ImageOps.exif_transpose(src).convert("RGB")
    folder = os.path.join(ROOT, "images", "foodiko" if args.food else "pictures")
    os.makedirs(folder, exist_ok=True)

    full = im.copy()
    full.thumbnail((1400, 1400), Image.LANCZOS)
    thumb_size = (400, 220) if args.food else (400, 400)
    thumb = ImageOps.fit(im, thumb_size, Image.LANCZOS)

    # Passing no exif/xmp to save() is what strips the metadata
    opts = {"quality": 74, "method": 6}
    if icc:
        opts["icc_profile"] = icc
    full.save(os.path.join(folder, args.name + ".webp"), "WEBP", **opts)
    thumb.save(os.path.join(folder, args.name + "-thumb.webp"), "WEBP", **opts)

    print("Saved images/%s/%s.webp and -thumb.webp" % (os.path.basename(folder), args.name), file=sys.stderr)
    print("Taken: %s" % (taken or "unknown"), file=sys.stderr)
    print("GPS:   %s" % (", ".join(map(str, where)) if where else "none"), file=sys.stderr)
    print("", file=sys.stderr)

    if args.food:
        entry = {
            "id": args.name, "image": args.name, "width": full.width, "height": full.height,
            "cookedBy": "others", "place": "Restaurant, City",
            "country": {"en": "", "tr": ""},
            "dish": {"en": "", "tr": ""},
            "note": {"en": "", "tr": ""},
            "alt": ""
        }
    else:
        entry = {
            "id": args.name, "image": args.name, "width": full.width, "height": full.height,
            "title": {"en": "", "tr": ""},
            "location": {"en": "", "tr": ""},
            "city": {"en": "", "tr": ""},
            "country": {"en": "", "tr": ""},
            "theme": "landscape",
            "date": {"en": "", "tr": ""},
            "note": {"en": "", "tr": ""},
            "alt": ""
        }
    print(json.dumps(entry, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
