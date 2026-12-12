# Copies the style sheet and the scripts of _src/ into every page of the site.
#
# GitHub Pages serves every file with a ten-minute cache, which cannot be changed, and a separate style
# sheet holds back the first paint until it has arrived. Written into the page itself, the style and the
# scripts arrive with the HTML: no extra request, nothing to cache. The fonts stay on Google's servers,
# which cache them for a year; only their @font-face rules are written into the page (fonts.css).
#
# Edit the files in _src/, never the copies inside the pages, then run:   python _src/build.py
# Folders whose name starts with "_" are not published by GitHub Pages, so _src/ stays private.
import pathlib, re, sys

SITE = pathlib.Path(__file__).resolve().parent.parent
SRC = SITE / "_src"
PAGES = ["index.html", "accueil.html", "projets.html", "competences.html", "ia.html", "stage.html", "404.html"]
SCRIPTS = ["sim.js", "tsp.js", "crr.js", "smile.js", "ux.js", "cover.js"]
# the two fonts seen first (body text and headings, Latin letters) start downloading with the page
PRELOAD = [
    "https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
    "https://fonts.gstatic.com/s/spacegrotesk/v22/V8mDoQDjQSkFtoMM3T6r8E7mPbF4Cw.woff2",
]


def minify_css(css):
    keep = []
    def stash(m):
        keep.append(m.group(0))
        return "\0%d\0" % (len(keep) - 1)
    css = re.sub(r'"[^"\n]*"|\'[^\'\n]*\'', stash, css)       # strings stay as they are
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{};,])\s*", r"\1", css)
    css = css.replace(";}", "}")
    return re.sub(r"\0(\d+)\0", lambda m: keep[int(m.group(1))], css).strip()


def build():
    css = minify_css((SRC / "fonts.css").read_text(encoding="utf-8") + (SRC / "style.css").read_text(encoding="utf-8"))
    assert "</style" not in css
    js = {}
    for name in SCRIPTS:
        code = (SRC / name).read_text(encoding="utf-8").strip()
        assert "</script" not in code, name
        js[name] = code
    preload = "".join('<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>\n' % u for u in PRELOAD)

    for page in PAGES:
        p = SITE / page
        raw = p.read_bytes().decode("utf-8")
        crlf = "\r\n" in raw
        s = raw.replace("\r\n", "\n")

        # fonts: no render-blocking style sheet from Google, the @font-face rules are in the page
        s = s.replace('<link rel="preconnect" href="https://fonts.googleapis.com">\n', "")
        s = re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet">\n', "", s)
        s = re.sub(r'<link rel="preload" href="https://fonts\.gstatic\.com/[^"]*" as="font"[^>]*>\n', "", s)
        anchor = '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        assert s.count(anchor) == 1, (page, "preconnect")
        s = s.replace(anchor, anchor + preload)

        # style sheet
        tag = '<style data-src="style.css">' + css + "</style>"
        s, n = re.subn(r'<link rel="stylesheet" href="/?style\.css(\?v=\d+)?">|<style data-src="style\.css">.*?</style>',
                       lambda m: tag, s, flags=re.S)
        assert n == 1, (page, "style", n)

        # scripts: a module script runs once the page is parsed, exactly like the old "defer"
        for name in SCRIPTS:
            tag = '<script type="module" data-src="%s">\n%s\n</script>' % (name, js[name])
            pat = (r'<script src="/?%s(\?v=\d+)?" defer></script>|<script type="module" data-src="%s">.*?</script>'
                   % (re.escape(name), re.escape(name)))
            s, n = re.subn(pat, lambda m: tag, s, flags=re.S)
            assert n <= 1, (page, name, n)

        assert "style.css" not in s.replace('data-src="style.css"', ""), page
        p.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))
        print("%-17s %6.1f KB" % (page, len(s.encode("utf-8")) / 1024))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    build()
