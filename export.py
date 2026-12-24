"""Build the standalone portfolio with just the Python standard library."""
from base64 import b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def star_demo(page):
    page = page.replace(' data-api="/api/stars"', '')
    script = read("previews/stars-demo.js")
    return page.replace("</body>", f"<script>\n{script}</script>\n</body>")


def export():
    page = read("index.html").replace(' data-api="/api/stars"', '')
    icon = b64encode((ROOT / "favicon.svg").read_bytes()).decode("ascii")
    page = page.replace('href="favicon.svg"', f'href="data:image/svg+xml;base64,{icon}"')
    font = b64encode((ROOT / "Philosopher-Bold.ttf").read_bytes()).decode("ascii")
    for name in ("intro.css", "portfolio.css"):
        styles = read(name)
        if name == "intro.css":
            styles = "/* " + read("OFL.txt") + " */\n" + styles.replace(
                "url(Philosopher-Bold.ttf)", f"url(data:font/ttf;base64,{font})"
            )
        page = page.replace(
            f'<link rel="stylesheet" href="{name}">', f"<style>\n{styles}\n</style>"
        )
    for name in ("figure.js", "pose.js", "intro.js", "portfolio.js", "stars.js"):
        page = page.replace(
            f'<script src="{name}"></script>', f"<script>\n{read(name)}\n</script>"
        )
    destination = ROOT / "build" / "Aishwari-portfolio.html"
    destination.parent.mkdir(exist_ok=True)
    destination.write_text(page, encoding="utf-8")
    destination.with_name("Aishwari-stars-preview.html").write_text(star_demo(page), encoding="utf-8")
    return destination


if __name__ == "__main__":
    print(export())
