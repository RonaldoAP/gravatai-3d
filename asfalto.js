/* Texturas do asfalto geradas na hora, sem baixar nada: "grao" (pedrinhas da massa, 1,6 m) e "gasto" (trincas, remendos e manchas, 24 m). Repetem sem emenda. Os pixels saem de um Worker (a textura nasce neutra e enche depois); sem Worker, calcula na hora. */
window.CriarAsfalto = function (T, leve, aniso, so) {
  'use strict';
  // Pixels: funcao pura sem dependencia fora dela, roda igual no Worker (via toString) e no fallback
  function calc(q, leve) {
    'use strict';
  function h(x, y, s) { var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function ru(x, y, p, s) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = mod(i, p), b = mod(j, p), c = (a + 1) % p, d = (b + 1) % p; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h(a, b, s) * (1 - u) + h(c, b, s) * u) * (1 - v) + (h(a, d, s) * (1 - u) + h(c, d, s) * u) * v; }
  function grao(leve) {
    var n = leve ? 256 : 512, C = leve ? 44 : 72, A = new Float32Array(n * n), B = new Float32Array(n * n), o = new Uint8Array(n * n * 4), x, y;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var u = x / n * C, v = y / n * C, i = Math.floor(u), j = Math.floor(v), m = 9, k = 0, t = 1; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { var p = mod(i + a, C), q = mod(j + b, C), r = .55 + .75 * h(p, q, 5), dx = i + a + h(p, q, 1) - u, dy = j + b + h(p, q, 2) - v, d = (dx * dx + dy * dy) / (r * r); if (d < m) { m = d; k = h(p, q, 3); t = r; } } var g = Math.max(0, 1 - m * 2.6); A[y * n + x] = Math.sqrt(g) * t; B[y * n + x] = g > .08 ? .34 + .50 * k * k + .12 * k : .20; }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var e = y * n + x, gx = A[y * n + (x + 1) % n] - A[y * n + mod(x - 1, n)], gy = A[(y + 1) % n * n + x] - A[mod(y - 1, n) * n + x], f = ru(x / n * 18, y / n * 18, 18, 9); o[e * 4] = 255 * Math.min(1, B[e] * (.82 + .36 * f)); o[e * 4 + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, -gx * .9)); o[e * 4 + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, -gy * .9)); o[e * 4 + 3] = 255 * Math.min(1, A[e] * .8); }
    return o;
  }
  function gasto(leve) {
    var n = leve ? 512 : 1024, C = 18, o = new Uint8Array(n * n * 4), px = 24 / n, rem = []; for (var i = 0; i < 0; i++) rem.push([h(i, 1, 7) * 24, h(i, 2, 7) * 24, .5 + h(i, 3, 7) * 1.9, .35 + h(i, 4, 7) * .75]);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var X = x * px, Y = y * px, wx = (ru(X * 2, Y * 2, 48, 11) - .5) * .42 + (ru(X * 6, Y * 6, 144, 12) - .5) * .12, wy = (ru(X * 2, Y * 2, 48, 13) - .5) * .42 + (ru(X * 6, Y * 6, 144, 14) - .5) * .12, u = (X + wx) / 24 * C, v = (Y + wy) / 24 * C, I = Math.floor(u), J = Math.floor(v), d1 = 9, d2 = 9;
      for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { var p = mod(I + a, C), q = mod(J + b, C), dx = I + a + h(p, q, 21) - u, dy = J + b + h(p, q, 22) - v, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      var onde = ru(X / 3, Y / 3, 8, 31) * .65 + ru(X / 1.2, Y / 1.2, 20, 32) * .35, tr = Math.max(0, 1 - (d2 - d1) * 24 / C / (.030 + .02 * onde)) * Math.max(0, Math.min(1, (onde - .50) * 7)), re = 0, bo = 0; rem.forEach(function (r) { var ex = Math.abs(mod(X - r[0] + 12, 24) - 12) - r[2], ey = Math.abs(mod(Y - r[1] + 12, 24) - 12) - r[3], e = Math.max(ex, ey) + (ru(X * 5, Y * 5, 120, 41) - .5) * .05; if (e < 0) re = 1; bo = Math.max(bo, 1 - Math.abs(e) / .05); });
      var ol = Math.max(0, ru(X / 1.5, Y / 1.5, 16, 51) - .70) * 3.2, f = y * n + x; o[f * 4] = 255 * Math.min(1, tr * (1 - re)); o[f * 4 + 1] = 255 * re; o[f * 4 + 2] = 255 * Math.min(1, Math.max(0, bo) * .8 + ol * .6); o[f * 4 + 3] = 255 * (ru(X / 2, Y / 2, 12, 61) * .6 + ru(X * 1.5, Y * 1.5, 36, 62) * .4);
    } return o;
  }
  function chao(leve) { // R capim, G terra com pedrinha, B e A manchas
    var n = leve ? 256 : 512, g = new Float32Array(n * n), o = new Uint8Array(n * n * 4), i, k; for (i = 0; i < n * n; i++) g[i] = .22; var F = leve ? 5200 : 17000; for (i = 0; i < F; i++) { var x = h(i, 1, 71) * n, y = h(i, 2, 71) * n, a = h(i, 3, 71) * 6.283, l = (9 + 17 * h(i, 4, 71)) * n / 512, b = .30 + .62 * h(i, 5, 71) * (i / F * .6 + .4), c = Math.cos(a), s = Math.sin(a); for (k = 0; k < l; k++) { var X = mod(Math.round(x + c * k + s * k * k * .012), n), Y = mod(Math.round(y + s * k - c * k * k * .012), n); g[Y * n + X] = b * (.55 + .55 * k / l); } }
    for (var Y2 = 0; Y2 < n; Y2++) for (var X2 = 0; X2 < n; X2++) { var u = X2 / n, v = Y2 / n, C = 40, U = u * C, V = v * C, I = Math.floor(U), J = Math.floor(V), m = 9, q = 0; for (var bb = -1; bb < 2; bb++) for (var aa = -1; aa < 2; aa++) { var p = mod(I + aa, C), r = mod(J + bb, C), R = .12 + .40 * Math.pow(h(p, r, 83), 3), dx = I + aa + h(p, r, 81) - U, dy = J + bb + h(p, r, 82) - V, d = (dx * dx + dy * dy) / (R * R); if (d < m) { m = d; q = h(p, r, 84); } } var f = ru(u * 9, v * 9, 9, 85) * .4 + ru(u * 33, v * 33, 33, 86) * .3 + ru(u * 120, v * 120, 120, 87) * .3, e = (Y2 * n + X2) * 4; o[e] = 255 * Math.min(1, g[Y2 * n + X2]); o[e + 1] = 255 * Math.min(1, m < 1 ? .45 + .4 * q + .15 * (1 - m) : .18 + .62 * f); o[e + 2] = 255 * (ru(u * 5, v * 5, 5, 88) * .6 + ru(u * 17, v * 17, 17, 89) * .4); o[e + 3] = 255 * (ru(u * 6, v * 6, 6, 90) * .5 + ru(u * 21, v * 21, 21, 91) * .5); }
    return o; }
    return q == 0 ? grao(leve) : q == 1 ? gasto(leve) : chao(leve);
  }
  function tex(d, n) { var t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }
  function neutro(n, z) { var o = new Uint8Array(n * n * 4), i; for (i = 0; i < o.length; i += 4) { o[i] = z[0]; o[i + 1] = z[1]; o[i + 2] = z[2]; o[i + 3] = z[3]; } return o; }
  var N = [leve ? 256 : 512, leve ? 512 : 1024, leve ? 256 : 512], Z = [[140, 128, 128, 150], [0, 0, 0, 128], [56, 90, 128, 128]]; // tamanho e cor neutra de cada textura
  function nova(q) { return { value: tex(neutro(N[q], Z[q]), N[q]) }; }
  function pronto(U, arr) { U.value.image.data.set(arr); U.value.needsUpdate = true; }
  function gerar(lista) { // lista: [[uniform, q], ...]
    var W = null, url = null, feito = 0, fim = function () { if (W) { W.terminate(); W = null; } if (url) { URL.revokeObjectURL(url); url = null; } };
    function sync(k) { for (; k < lista.length; k++) pronto(lista[k][0], calc(lista[k][1], leve)); }
    try {
      if (typeof Worker == 'undefined' || typeof Blob == 'undefined' || !window.URL || !URL.createObjectURL) throw 0;
      url = URL.createObjectURL(new Blob(['var calc=' + calc.toString() + ';onmessage=function(e){var o=calc(e.data[0],e.data[1]);postMessage([e.data[0],o],[o.buffer]);};'], { type: 'text/javascript' }));
      W = new Worker(url);
      W.onmessage = function (e) { pronto(lista[e.data[0] == lista[0][1] ? 0 : 1][0], e.data[1]); if (++feito == lista.length) fim(); };
      W.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); fim(); sync(feito); }; // se o Worker falhar, calcula o que faltou aqui mesmo
      lista.forEach(function (l) { W.postMessage([l[1], leve]); });
    } catch (e) { fim(); sync(feito); }
  }
  if (so) { var C = nova(2); gerar([[C, 2]]); return C; }
  var G = nova(0), S = nova(1); gerar([[G, 0], [S, 1]]); return { grao: G, gasto: S };
};
window.CriarChao = function (T, leve, aniso) { return window.CriarAsfalto(T, leve, aniso, true); };
