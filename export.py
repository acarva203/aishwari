"""Build the offline portfolio and its linked case studies with the standard library."""
from base64 import b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STUDIES = ("downtown-davis", "digital-closet")
IMAGES = {
    **{f"{name}.svg": "image/svg+xml" for name in STUDIES},
    "aggie-room-finder.svg": "image/svg+xml",
    "california-laws-to-know.svg": "image/svg+xml",
    "aishwari-sirur.jpg": "image/jpeg",
    "previews/conference-thumb.jpg": "image/jpeg",
    "conference.jpg": "image/jpeg",
    "logos/stanford.png": "image/png",
    "logos/openai.svg": "image/svg+xml",
    "logos/openai-white.svg": "image/svg+xml",
    "logos/pairr.png": "image/png",
}


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def star_demo(page):
    page = page.replace(' data-api="/api/stars"', '')
    script = read("previews/stars-demo.js")
    return page.replace("</body>", f"<script>\n{script}</script>\n</body>")


def bundle(filename):
    page = read(filename).replace(' data-api="/api/stars"', '')
    page = page.replace('href="index.html', 'href="Aishwari-portfolio.html')
    icon = b64encode((ROOT / "favicon.svg").read_bytes()).decode("ascii")
    page = page.replace('href="favicon.svg"', f'href="data:image/svg+xml;base64,{icon}"')
    for name, mime in IMAGES.items():
        src = f'src="{name}"'
        if src in page:
            art = b64encode((ROOT / name).read_bytes()).decode("ascii")
            page = page.replace(src, f'src="data:{mime};base64,{art}"')
    font = b64encode((ROOT / "Philosopher-Bold.ttf").read_bytes()).decode("ascii")
    for name in ("intro.css", "portfolio.css", "studies.css"):
        if f'href="{name}"' not in page:
            continue
        styles = read(name)
        if name == "intro.css":
            styles = "/* " + read("OFL.txt") + " */\n" + styles.replace(
                "url(Philosopher-Bold.ttf)", f"url(data:font/ttf;base64,{font})"
            )
        page = page.replace(
            f'<link rel="stylesheet" href="{name}">', f"<style>\n{styles}\n</style>"
        )
    for name in ("figure.js", "pose.js", "intro.js", "portfolio.js", "stars.js", "studies.js"):
        if f'src="{name}"' not in page:
            continue
        page = page.replace(
            f'<script src="{name}"></script>', f"<script>\n{read(name)}\n</script>"
        )
    return page


def export():
    page = bundle("index.html")
    destination = ROOT / "build" / "Aishwari-portfolio.html"
    destination.parent.mkdir(exist_ok=True)
    destination.write_text(page, encoding="utf-8")
    for name in STUDIES:
        filename = f"{name}.html"
        destination.with_name(filename).write_text(bundle(filename), encoding="utf-8")
    destination.with_name("Aishwari-stars-preview.html").write_text(star_demo(page), encoding="utf-8")
    return destination


if __name__ == "__main__":
    print(export())
