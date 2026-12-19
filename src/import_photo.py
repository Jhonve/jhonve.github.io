"""Prepare one named inbox photo for the map and gallery. See README.md."""

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
INBOX = ROOT / "photo-inbox"
RECORDS = ROOT / "src/photos"


def parse_filename(stem):
    """Split an optional trailing year from the location."""
    match = re.search(r"[\s,，_-]+((?:19|20)\d{2})$", stem)
    if match:
        return stem[:match.start()], int(match.group(1))
    return stem, None


def read_photo(source):
    if source.suffix.lower() in {".heic", ".heif"} and sys.platform == "darwin":
        # macOS can decode iPhone photos without a Pillow plugin. Keep the
        # lossless intermediate outside the site and retain its color profile.
        with tempfile.TemporaryDirectory() as folder:
            decoded = Path(folder) / "photo.png"
            subprocess.run(["/usr/bin/sips", "-s", "format", "png", str(source),
                            "--out", str(decoded)], check=True, stdout=subprocess.DEVNULL)
            with Image.open(decoded) as image:
                return ImageOps.exif_transpose(image)
    with Image.open(source) as image:
        return ImageOps.exif_transpose(image)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("filename", help="Filename inside photo-inbox")
    parser.add_argument("--slug", required=True, help="Stable city ID, e.g. santa-barbara")
    parser.add_argument("--alt", required=True, help="Description of the photograph")
    parser.add_argument("--city", help="Override the city name from the filename")
    parser.add_argument("--region", help="Override the state and country from the filename")
    parser.add_argument("--coords", nargs=2, type=float, metavar=("LAT", "LON"),
                        help="City center in decimal degrees, required for a new city")
    parser.add_argument("--ratio", choices=["16:9", "4:3"], help="Map thumbnail aspect ratio")
    args = parser.parse_args()

    source = (INBOX / args.filename).resolve()
    if source.parent != INBOX or not source.is_file():
        parser.error("Choose a file in photo-inbox by its filename.")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", args.slug):
        parser.error("Use lowercase letters, numbers and hyphens for the city ID.")

    location, year = parse_filename(source.stem)
    records = sorted(RECORDS.glob("[0-9]*_*.json"))
    record = next((path for path in records if path.stem.split("_", 1)[1] == args.slug), None)
    if record:
        photo = json.loads(record.read_text(encoding="utf-8"))
    else:
        number = 1 + max((int(p.stem.split("_", 1)[0]) for p in records), default=0)
        record = RECORDS / f"{number:02d}_{args.slug}.json"
        city, _, region = location.replace("，", ",").partition(",")
        photo = {"slug": args.slug, "city": city.strip(), "region": region.strip()}
        if not args.coords:
            parser.error("Supply --coords LAT LON for a new city.")

    photo["city"] = args.city or photo["city"]
    photo["region"] = args.region or photo["region"]
    if year:
        photo["year"] = year
    if not photo["city"] or not photo["region"]:
        parser.error("Include a city and country in the filename or provide --city and --region.")
    if args.coords:
        lat, lon = args.coords
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            parser.error("Invalid latitude or longitude.")
        photo.update(latitude=lat, longitude=lon)

    photo.update(original=f"img/photography/{args.slug}.full.webp",
                 preview=f"img/photography/{args.slug}.webp", alt=args.alt)
    with read_photo(source) as image:
        # Keep color information only. The browser crops the preview, never the full image.
        profile = image.info.get("icc_profile", b"")
        image.info.clear()
        ratio = args.ratio or ("16:9" if image.width / image.height >= 1.55 else "4:3")
        photo["ratio"] = ratio.replace(":", " / ")
        for key, size, quality in [("original", 3200, 92), ("preview", 960, 85)]:
            image.thumbnail((size, size), Image.Resampling.LANCZOS)
            image.save(ROOT / photo[key], quality=quality, icc_profile=profile)

    record.write_text(json.dumps(photo, ensure_ascii=False, indent=4) + "\n", encoding="utf-8")
    print(f"Prepared {photo['city']} at photography.html#{args.slug}")


if __name__ == "__main__":
    main()
