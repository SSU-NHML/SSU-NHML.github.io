"""Generate responsive WebP derivatives and update Jekyll's image manifest."""

import argparse
import json
from pathlib import Path
from subprocess import check_output, run

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "_data/image_variants.json"


def variants(source, widths):
    source = source.resolve()
    relative = source.relative_to(ROOT)
    if relative.parts[0] != "images" or relative.parts[1] == "responsive":
        raise ValueError("Use an original file under images/")

    dimensions = check_output(
        ["magick", str(source), "-auto-orient", "-format", "%w %h", "info:"], text=True
    )
    width, height = map(int, dimensions.split())
    outputs = []
    for size in sorted({min(size, width) for size in widths}):
        if source.suffix.lower() == ".webp" and size == width:
            result = relative
        else:
            result = Path("images/responsive") / relative.relative_to("images").with_name(
                f"{relative.name}-{size}.webp"
            )
            destination = ROOT / result
            destination.parent.mkdir(parents=True, exist_ok=True)
            run(
                ["magick", str(source), "-auto-orient", "-colorspace", "sRGB",
                 "-resize", f"{size}x>", "-define", "webp:use-sharp-yuv=true",
                 "-quality", "88", str(destination)],
                check=True,
            )
        outputs.append({"url": "/" + result.as_posix(), "width": size})
    return relative.as_posix(), {"width": width, "height": height, "variants": outputs}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", nargs="+", type=Path)
    parser.add_argument("--widths", default="320,640,960,1280", help="Comma-separated pixel widths")
    args = parser.parse_args()
    try:
        widths = [int(item) for item in args.widths.split(",")]
        if not widths or min(widths) < 1:
            raise ValueError
    except ValueError:
        parser.error("--widths must contain positive pixel widths")

    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    manifest.update(variants(source, widths) for source in args.images)
    MANIFEST.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
