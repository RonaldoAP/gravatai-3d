/* Texturas do asfalto geradas na hora, sem baixar nada: "grao" (pedrinhas da massa, 1,6 m) e "gasto" (trincas, remendos e manchas, 24 m). Repetem sem emenda. */
window.CriarAsfalto = function (T, leve, aniso) {
  'use strict';
  function h(x, y, s) { var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function ru(x, y, p, s) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = mod(i, p), b = mod(j, p), c = (a + 1) % p, d = (b + 1) % p; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h(a, b, s) * (1 - u) + h(c, b, s) * u) * (1 - v) + (h(a, d, s) * (1 - u) + h(c, d, s) * u) * v; }
  function tex(d, n) { var t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }
  function grao() {
    var n = leve ? 256 : 512, C = leve ? 44 : 72, A = new Float32Array(n * n), B = new Float32Array(n * n), o = new Uint8Array(n * n * 4), x, y;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var u = x / n * C, v = y / n * C, i = Math.floor(u), j = Math.floor(v), m = 9, k = 0, t = 1; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { var p = mod(i + a, C), q = mod(j + b, C), r = .55 + .75 * h(p, q, 5), dx = i + a + h(p, q, 1) - u, dy = j + b + h(p, q, 2) - v, d = (dx * dx + dy * dy) / (r * r); if (d < m) { m = d; k = h(p, q, 3); t = r; } } var g = Math.max(0, 1 - m * 2.6); A[y * n + x] = Math.sqrt(g) * t; B[y * n + x] = g > .08 ? .34 + .50 * k * k + .12 * k : .20; }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var e = y * n + x, gx = A[y * n + (x + 1) % n] - A[y * n + mod(x - 1, n)], gy = A[(y + 1) % n * n + x] - A[mod(y - 1, n) * n + x], f = ru(x / n * 18, y / n * 18, 18, 9); o[e * 4] = 255 * Math.min(1, B[e] * (.82 + .36 * f)); o[e * 4 + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, -gx * .9)); o[e * 4 + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, -gy * .9)); o[e * 4 + 3] = 255 * Math.min(1, A[e] * .8); }
    return tex(o, n);
  }
  function gasto() {
    var n = leve ? 512 : 1024, C = 18, o = new Uint8Array(n * n * 4), px = 24 / n, rem = []; for (var i = 0; i < 9; i++) rem.push([h(i, 1, 7) * 24, h(i, 2, 7) * 24, .5 + h(i, 3, 7) * 1.9, .35 + h(i, 4, 7) * .75]);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var X = x * px, Y = y * px, wx = (ru(X * 2, Y * 2, 48, 11) - .5) * .42 + (ru(X * 6, Y * 6, 144, 12) - .5) * .12, wy = (ru(X * 2, Y * 2, 48, 13) - .5) * .42 + (ru(X * 6, Y * 6, 144, 14) - .5) * .12, u = (X + wx) / 24 * C, v = (Y + wy) / 24 * C, I = Math.floor(u), J = Math.floor(v), d1 = 9, d2 = 9;
      for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { var p = mod(I + a, C), q = mod(J + b, C), dx = I + a + h(p, q, 21) - u, dy = J + b + h(p, q, 22) - v, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      var onde = ru(X / 3, Y / 3, 8, 31) * .65 + ru(X / 1.2, Y / 1.2, 20, 32) * .35, tr = Math.max(0, 1 - (d2 - d1) * 24 / C / (.030 + .02 * onde)) * Math.max(0, Math.min(1, (onde - .50) * 7)), re = 0, bo = 0; rem.forEach(function (r) { var ex = Math.abs(mod(X - r[0] + 12, 24) - 12) - r[2], ey = Math.abs(mod(Y - r[1] + 12, 24) - 12) - r[3], e = Math.max(ex, ey) + (ru(X * 5, Y * 5, 120, 41) - .5) * .05; if (e < 0) re = 1; bo = Math.max(bo, 1 - Math.abs(e) / .05); });
      var ol = Math.max(0, ru(X / 1.5, Y / 1.5, 16, 51) - .70) * 3.2, f = y * n + x; o[f * 4] = 255 * Math.min(1, tr * (1 - re)); o[f * 4 + 1] = 255 * re; o[f * 4 + 2] = 255 * Math.min(1, Math.max(0, bo) * .8 + ol * .6); o[f * 4 + 3] = 255 * (ru(X / 2, Y / 2, 12, 61) * .6 + ru(X * 1.5, Y * 1.5, 36, 62) * .4);
    } return tex(o, n);
  }
  return { grao: { value: grao() }, gasto: { value: gasto() } };
};
