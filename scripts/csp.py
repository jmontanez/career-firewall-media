"""Write or check the Content-Security-Policy <meta> tag on every page in docs/.

Inline <script> blocks are allowed by their SHA-256 hash, so editing one means
re-running this script.

  python3 scripts/csp.py           # update the tags
  python3 scripts/csp.py --check   # exit 1 if any tag is missing or stale
"""
import base64, hashlib, pathlib, re, sys

DOCS = pathlib.Path(__file__).resolve().parent.parent / "docs"
SB = "https://hixdlykszbcerlccvhkq.supabase.co"
# shortcut: ai-plan uses inline onclick/onsubmit handlers (also in generated HTML), so it keeps
# 'unsafe-inline' for scripts; move its handlers to addEventListener to drop it.
INLINE_HANDLER_PAGES = {"ai-plan/index.html"}
TAG = re.compile(r'\n?[ \t]*<meta http-equiv="Content-Security-Policy"[^>]*>')
INLINE = re.compile(r"<script>(.*?)</script>", re.S)


def policy(page: pathlib.Path, html: str) -> str:
    if str(page.relative_to(DOCS)) in INLINE_HANDLER_PAGES:
        scripts = "'self' 'unsafe-inline'"
    else:
        hashes = [
            "'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
            for s in INLINE.findall(html)
        ]
        scripts = " ".join(["'self'", *hashes])
    return "; ".join([
        "default-src 'self'",
        f"script-src {scripts}",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src https://fonts.gstatic.com",
        "img-src 'self' data: blob:",
        f"connect-src {SB}",
        "form-action 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "upgrade-insecure-requests",
    ])


def render(page: pathlib.Path) -> tuple[str, str]:
    html = page.read_text()
    bare = TAG.sub("", html)
    tag = f'<meta http-equiv="Content-Security-Policy" content="{policy(page, bare)}">'
    assert '<meta charset="utf-8">' in bare, f"{page}: no charset meta to anchor the CSP tag"
    return html, bare.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n{tag}', 1)


if __name__ == "__main__":
    check = "--check" in sys.argv
    stale = []
    for page in sorted(DOCS.rglob("*.html")):
        old, new = render(page)
        if old != new:
            stale.append(str(page.relative_to(DOCS)))
            if not check:
                page.write_text(new)
    print(("stale: " if check else "updated: ") + (", ".join(stale) or "none"))
    sys.exit(1 if check and stale else 0)
