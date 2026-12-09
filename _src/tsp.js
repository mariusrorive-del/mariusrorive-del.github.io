// Recuit simulé pour le voyageur de commerce, comme dans le bureau d'études :
// voisin par 2-opt, critère de Metropolis, beta_n = 1 + ln(n) / h*(n),
// h*(n) = -(4/pi) arctan(n - 1200) + 3, qui passe de 5 à 1 autour de n = 1200.
(function () {
  var root = document.getElementById('tsp');
  if (!root) return;
  var NV = 20, N = 2000, DUREE = 5000, SIZE = 10;
  var svg = root.querySelector('svg'), poly = svg.querySelector('polygon'), g = svg.querySelector('g');
  var read = root.querySelector('.tsp-read');
  var NS = 'http://www.w3.org/2000/svg';
  var V = [], tour = [], L = 0, n = 0, raf = 0, t0 = 0;

  function d(a, b) { var dx = V[a][0] - V[b][0], dy = V[a][1] - V[b][1]; return Math.sqrt(dx * dx + dy * dy); }
  function longueur() { var s = 0; for (var i = 0; i < NV; i++) s += d(tour[i], tour[(i + 1) % NV]); return s; }
  function hstar(k) { return -4 / Math.PI * Math.atan(k - 1200) + 3; }
  function px(c) { return (15 + c * 21).toFixed(1); }
  function fmt(x) { var s = x.toFixed(1); return document.documentElement.getAttribute('data-lang') === 'en' ? s : s.replace('.', ','); }

  function melanger() {
    tour = V.map(function (_, i) { return i; });
    for (var i = NV - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = tour[i]; tour[i] = tour[j]; tour[j] = t; }
  }

  function villes() {
    V = [];
    while (V.length < NV) {
      var p = [Math.random() * SIZE, Math.random() * SIZE], ok = true;
      for (var i = 0; i < V.length; i++) if (Math.hypot(p[0] - V[i][0], p[1] - V[i][1]) < 1.1) { ok = false; break; }
      if (ok) V.push(p);
    }
    melanger();
    g.textContent = '';
    V.forEach(function (p) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', px(p[0])); c.setAttribute('cy', px(p[1])); c.setAttribute('r', '4');
      g.appendChild(c);
    });
    n = 0; L = longueur(); dessin();
  }

  function dessin() {
    poly.setAttribute('points', tour.map(function (i) { return px(V[i][0]) + ',' + px(V[i][1]); }).join(' '));
    read.textContent = 'n = ' + n + ' · L = ' + fmt(L) + (n > 0 ? ' · h* = ' + fmt(hstar(n)) : '');
  }

  function pas() {
    n++;
    var i = Math.floor(Math.random() * NV), j = Math.floor(Math.random() * NV);
    if (i > j) { var t = i; i = j; j = t; }
    if (i === j || (i === 0 && j === NV - 1)) return;
    var a = tour[(i - 1 + NV) % NV], b = tour[(j + 1) % NV];
    var dL = d(a, tour[j]) + d(tour[i], b) - d(a, tour[i]) - d(tour[j], b);
    var beta = 1 + Math.log(n) / hstar(n);
    if (dL <= 0 || Math.random() <= Math.exp(-beta * dL)) {
      while (i < j) { var s = tour[i]; tour[i] = tour[j]; tour[j] = s; i++; j--; }
      L += dL;
    }
  }

  function boucle(t) {
    var cible = Math.min(N, Math.floor((t - t0) / DUREE * N));
    while (n < cible) pas();
    dessin();
    raf = n < N ? requestAnimationFrame(boucle) : 0;
  }

  function lancer() {
    cancelAnimationFrame(raf);
    if (n > 0) { melanger(); n = 0; L = longueur(); }
    t0 = performance.now();
    raf = requestAnimationFrame(boucle);
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'run') lancer();
    else { cancelAnimationFrame(raf); villes(); }
  });
  villes();
})();
