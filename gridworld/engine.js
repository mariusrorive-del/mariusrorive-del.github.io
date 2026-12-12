// Gridworld on Marius Rorive's site. The course's web renderer (app.js) talks to a Python HTTP API at /api/...;
// there is no server here, so this script runs the team's engine and API in the page with Pyodide (Python compiled
// to WebAssembly) and answers those requests itself. It is loaded before app.js, which then works unchanged.
(function () {
  var PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
  var native = window.fetch.bind(window);
  var en = false;
  try { en = localStorage.getItem('lang') === 'en'; } catch (e) {}
  var T = en
    ? {back: '← Back to the site', loading: 'Starting the team’s Python engine in your browser…', ready: 'Python engine running in your browser', failed: 'The Python engine could not start: '}
    : {back: '← Retour au site', loading: 'Démarrage du moteur Python de l’équipe dans votre navigateur…', ready: 'Moteur Python en marche dans votre navigateur', failed: 'Le moteur Python n’a pas pu démarrer : '};
  function say(text, state) {
    var s = document.getElementById('engine-status');
    if (s) { s.textContent = text; s.dataset.state = state; }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('site-back');
    if (b) b.textContent = T.back;
    document.querySelectorAll('[data-lang]').forEach(function (el) { el.hidden = el.dataset.lang !== (en ? 'en' : 'fr'); });
    say(T.loading, 'loading');
  });

  var ready = (async function () {
    await new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = PYODIDE + 'pyodide.js';
      s.onload = resolve;
      s.onerror = function () { reject(new Error('pyodide.js')); };
      document.head.appendChild(s);
    });
    var py = await loadPyodide({indexURL: PYODIDE});
    await py.loadPackage('micropip');
    // the versions locked by the team's uv.lock
    await py.pyimport('micropip').install(['flask==3.1.3', 'werkzeug==3.1.9']);
    var zip = await (await native(new URL('py.zip', document.baseURI))).arrayBuffer();
    py.unpackArchive(zip, 'zip');
    var api = py.pyimport('browser_api');
    say(T.ready, 'ready');
    return api;
  })();
  ready.catch(function (error) { say(T.failed + error.message, 'failed'); });

  // The renderer reads the keys pressed inside the game. Keys pressed while nothing has the focus (on arrival, or after a
  // click elsewhere) would only scroll the page: they are handed to the game, which keeps the focus from then on.
  document.addEventListener('keydown', function (e) {
    if ((e.target !== document.body && e.target !== document.documentElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!/^(Arrow(Up|Down|Left|Right)|[zqsdZQSD ]|Escape)$/.test(e.key)) return;
    var game = document.querySelector('.gridworld .viewport');
    if (!game) return;
    e.preventDefault();
    game.focus({preventScroll: true});
    game.dispatchEvent(new KeyboardEvent('keydown', {key: e.key, code: e.code, repeat: e.repeat, bubbles: true, cancelable: true}));
  });

  window.fetch = async function (input, init) {
    var url = new URL(typeof input === 'string' ? input : input.url, location.href);
    var m = url.origin === location.origin && url.pathname.match(/\/api\/(state|actions|answer|cancel)$/);
    if (!m) return native(input, init);
    init = init || {};
    var api = await ready;
    var headers = init.headers || {};
    var out = JSON.parse(api.handle(init.method || 'GET', '/api/' + m[1], init.body || '', headers['Content-Type'] || headers['content-type'] || ''));
    return new Response(out[1], {status: out[0], headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
  };
})();
