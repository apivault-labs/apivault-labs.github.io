"""Version actor social images while keeping all previously shared URLs alive."""
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def update(page):
    source = page.with_name("preview.png")
    if not source.exists():
        return
    image = source.read_bytes()
    if not image.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError(f"Invalid PNG: {source}")
    version = sha256(image).hexdigest()[:16]
    target = source.with_name(f"preview-{version}.png")
    prefix = "https://apivault-labs.com/" + page.parent.relative_to(ROOT).as_posix() + "/"
    html = page.read_bytes().decode("utf-8")
    pattern = re.escape(prefix) + r'preview(?:-[0-9a-f]{16})?\.png(?:\?v=[\w.-]+)?(?=")'
    updated, count = re.subn(pattern, prefix + target.name, html)
    if not count:
        raise ValueError(f"Missing social image in {page}")
    if target.exists() and target.read_bytes() != image:
        raise ValueError(f"Unexpected image at {target}")
    if not target.exists():
        target.write_bytes(image)
    if updated != html:
        page.write_bytes(updated.encode("utf-8"))
    print(page.parent.name, target.name)


if __name__ == "__main__":
    for page in (ROOT / "actors").glob("*/index.html"):
        update(page)
