# Builds gridworld/ at the root of the site: the team's game, playable in the browser.
#
# From the team's repository (git archive of HEAD), it takes the course's web renderer (web-renderer/: 2D plan and 3D
# diorama in Three.js, sphinx dialogue panel) and the Python game (gridworld/ and levels/). The renderer is published
# as it is, except index.html, which gets a bar with a way back to the site, a credit line and engine.js. engine.js runs
# the Python game and its Flask API in the page with Pyodide (see browser_api.py), packed in py.zip.
#
#   python _src/gridworld/build.py [path to the Gridworld repository]
import io, pathlib, shutil, subprocess, sys, tarfile, tempfile, zipfile

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent.parent
REPO = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path.home() / "Desktop" / "INSA_PROJECT_GRIDWORLD")
OUT = SITE / "gridworld"
RENDERER = ["index.html", "app.js", "style.css", "src", "assets", "vendor"]

BAR = """<nav class="site-bar"><a id="site-back" href="../projets.html#gridworld">← Retour au site</a><span id="engine-status" data-state="loading" role="status"></span></nav>
<style>
  .site-bar{max-width:1280px;margin:-14px auto 18px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font:500 12px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em}
  .site-bar a{color:var(--gold);text-decoration:none;text-transform:uppercase;letter-spacing:.08em}
  .site-bar a:hover{text-decoration:underline}
  #engine-status{color:var(--muted)}
  #engine-status[data-state=ready]{color:var(--mint)}
  #engine-status[data-state=failed]{color:#f08a7e}
  .credit{max-width:1280px;margin:14px auto 0;font-size:12px;color:var(--muted)}
</style>
"""
CREDIT = """<p class="credit"><span data-lang="fr">Rendu navigateur fourni par le cours. Le moteur, l’API Flask et les niveaux de l’équipe Gridworld tournent dans votre navigateur avec Pyodide&nbsp;; hors ligne, l’énigme du sphinx est tirée d’une liste au lieu d’être écrite par un LLM.</span><span data-lang="en" hidden>Browser renderer supplied by the course. The Gridworld team’s engine, Flask API and levels run in your browser with Pyodide; offline, the sphinx’s riddle comes from a list instead of being written by an LLM.</span></p>
"""

with tempfile.TemporaryDirectory() as tmp:
    tmp = pathlib.Path(tmp)
    archive = subprocess.run(["git", "-C", str(REPO), "archive", "--format=tar", "HEAD", "web-renderer", "gridworld", "levels"],
                             check=True, capture_output=True).stdout
    with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
        tar.extractall(tmp, filter="data")
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for name in RENDERER:
        source = tmp / "web-renderer" / name
        (shutil.copytree if source.is_dir() else shutil.copy)(source, OUT / name)

    page = (OUT / "index.html").read_text(encoding="utf-8")
    def put(old, new):
        global page
        assert page.count(old) == 1, old
        page = page.replace(old, new)
    put('<details class="connection-settings">', '<details class="connection-settings" hidden>')    # app.js still reads it
    put('<script type="importmap">', '<script src="engine.js"></script>\n  <script type="importmap">')
    put('<body>\n', '<body>\n' + BAR)
    put('<noscript>', CREDIT + '  <noscript>')
    (OUT / "index.html").write_text(page, encoding="utf-8")
    shutil.copy(HERE / "engine.js", OUT / "engine.js")

    with zipfile.ZipFile(OUT / "py.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for folder in ("gridworld", "levels"):
            for f in sorted((tmp / folder).rglob("*")):
                if f.is_file() and "__pycache__" not in f.parts:
                    z.write(f, f.relative_to(tmp).as_posix())
        z.write(HERE / "browser_api.py", "browser_api.py")

files = [f for f in OUT.rglob("*") if f.is_file()]
print(len(files), "files,", sum(f.stat().st_size for f in files) // 1024, "KB in gridworld/")
