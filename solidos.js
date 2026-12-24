/* Coisas pequenas que seguram quem anda e quem dirige: túmulos, muros, grades, postes, semáforos, placas, bancos, abrigos, bombas,
   colunas de cobertura e troncos. Os prédios continuam em predios.js; aqui cada sólido é uma caixa girada, guardada em células de 6 m.
   Não desenha nada. Caixa: [x, z, meio comprimento, meia largura, cos, sen, altura do topo]. */
window.CriarSolidos = function (MU, VI, CE, VD, D, celular) {
  'use strict';
  var C = window.CENTRO || {}, CEL = 6, G = new Map(), n = 0, alt = MU.alt;
  function chave(a, b) { return a * 100003 + b; }
  function poe(x, z, hw, hd, c, s, topo) { var q = [x, z, hw, hd, c, s, topo], ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd; n++; for (var a = Math.floor((x - ex - .5) / CEL); a <= Math.floor((x + ex + .5) / CEL); a++) for (var b = Math.floor((z - ez - .5) / CEL); b <= Math.floor((z + ez + .5) / CEL); b++) { var k = chave(a, b), l = G.get(k); if (l) l.push(q); else G.set(k, [q]); } return q; }
  function pino(x, z, r, topo) { if (VI.asfalto(x, z)) return null; return poe(x, z, r, r, 1, 0, topo || 3); }
  // ---- peças das fichas. p(u, v) = ponto na peça girada. O que é rente ao chão (menos de 35 cm) ou fica acima da cabeça não segura ninguém
  (C.parque || []).forEach(function (o) {
    if (!o.c) return; var x = o.c[0], z = o.c[1], g = (o.rumo || 0) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), y0 = o.y || 0, h = o.h || 1, t = o.t, i;
    var p = function (u, v, r, topo) { pino(x + c * u - s * v, z + s * u + c * v, r, topo); };
    if (t === 'caixa' || t === 'cilindro') { if (y0 + h < .35 || y0 > 1.6 || VI.asfalto(x, z)) return; if (t === 'caixa') { var W = (o.w || 1) / 2, E = (o.d || 1) / 2, q_ = poe(x, z, W, E, c, s, y0 + h); /* ponta de peça dentro da rua não segura carro, só quem anda */ q_.rua = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]].some(function (e) { return VI.asfalto(x + c * W * e[0] - s * E * e[1], z + s * W * e[0] + c * E * e[1]); }); } else pino(x, z, (o.r || .5) * .9, y0 + h); }
    else if (t === 'banco') poe(x, z, .85, .21, c, s, .48); else if (t === 'lixeira') poe(x, z, .23, .21, c, s, 1.1); else if (t === 'poste') pino(x, z, .09, 7); else if (t === 'pedra') pino(x, z, (o.r || .9) * .85, 1);
    else if (t === 'cobertura' && o.postes !== false) { var w = (o.w || 6) / 2 - .15, d = (o.d || 4) / 2 - .15, m = Math.max(1, Math.round((o.w || 6) / (o.vao || 5))); for (i = 0; i <= m; i++) { p(-w + 2 * w * i / m, -d, .1); p(-w + 2 * w * i / m, d, .1); } }
    else if (t === 'tenda') { var a = (o.w || 4) / 2, b = (o.d || o.w || 4) / 2; [[-a, -b], [a, -b], [a, b], [-a, b]].forEach(function (q) { p(q[0], q[1], .06); }); }
    else if (t === 'placa' && o.postes !== false) { a = (o.w || 3) / 2; if ((o.y || 1.2) < 1.5) poe(x, z, a, .07, c, s, (o.y || 1.2) + h); else { p(-a, 0, .06); p(a, 0, .06); } }
    else if (t === 'trave') { a = (o.l || 7.32) / 2; p(-a, 0, .07); p(a, 0, .07); }
    else if (t === 'balanco') { a = (o.n || 3) * .85 / 2 * 2; [-a, a].forEach(function (u) { poe(x + c * u * 1.04, z + s * u * 1.04, .08, 1, c, s, 2.2); }); }
    else if (t === 'trepa' || t === 'torre') poe(x, z, 1, 1, c, s, 2); else if (t === 'gangorra') poe(x, z, 1.5, .12, c, s, .7); else if (t === 'ginastica') poe(x, z, .5, .4, c, s, 1.9); else if (t === 'sombrinha') pino(x, z, .5, .8);
  });
  // ---- muros e grades das fichas, em pedaços de até 3 m; pedaço que cai no asfalto não conta. Portão estreito (até 6 m) deixa passar quem está a pé
  function muros() { var l = CE.muros; if (!l || !l.length) return; l.splice(0).forEach(function (m) { var a = m[0], b = m[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 3)), c = (b[0] - a[0]) / L, s = (b[1] - a[1]) / L; if (m[2] < .3) return; for (var i = 0; i < k; i++) { var t = (i + .5) / k, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (VI.asfalto(x, z)) continue; var q_ = poe(x, z, L / k / 2, .09, c, s, m[2]); if (m[3]) q_.pe = 1; } }); }
  // ---- mobília da rua: postes, semáforos, placas, abrigos, bancos e lixeiras das paradas; carros novos do pátio da fábrica
  for (var i = 0; i < VI.px.length; i += 6) pino(VI.px[i], VI.px[i + 2], .14, 8);
  VI.sinais_.forEach(function (q) { pino(q.x, q.z, .13, 5); }); (window.__PLACAS && window.__PLACAS.onde || []).forEach(function (q) { var b = pino(q.x, q.z, .05, 2.5); if (b) { b.placa = q; q.box = b; } });
  VI.paradas.forEach(function (q) { if (!q.ok) return; var p = function (u, f) { return [q.x + q.dx * u + q.nx * f, q.z + q.dz * u + q.nz * f]; }, e = p(2.3, .3); poe(e[0], e[1], .22, .22, 1, 0, 1); if (q.abrigo) { var f = q.of; e = p(0, f - 1.45); poe(e[0], e[1], 1.9, .06, q.dx, q.dz, 2.6); e = p(-.1, f - 1.19); poe(e[0], e[1], 1.3, .19, q.dx, q.dz, .5); [-1.85, 1.85].forEach(function (u) { e = p(u, f); pino(e[0], e[1], .06, 2.6); }); } else if (q.banco) { e = p(0, -.5); poe(e[0], e[1], .95, .22, q.dx, q.dz, .5); } });
  var st = celular ? 2 : 1; for (i = 0; i * st < D.yx.length * (celular ? 1 : 1); i++) { var j = i * st, an = D.ya[j] / 1000; poe(D.yx[j] / 10, D.yz[j] / 10, 2, .85, Math.cos(an), Math.sin(an), 1.4); }
  (VI.viaturas || []).forEach(function (p) { var r = p[2] * Math.PI / 180, an = Math.atan2(-Math.cos(r), Math.sin(r)); poe(p[0], p[1], 2.2, .9, Math.cos(an), Math.sin(an), 1.5); });
  // ---- troncos: a lista de árvores em volta é refeita quando a pessoa anda 20 m
  var tr = [], tx = 1e9, tz = 0, tq = 0;
  function troncos(x, z) { var t = performance.now(); if (Math.hypot(x - tx, z - tz) > 20 || t - tq > 3000) { tr = VD.troncos ? VD.troncos(x, z, 45) : []; tx = x; tz = z; tq = t; } return tr; }
  // ---- perguntas do jogo
  function bate(x, z, f, aPe) { muros(); var l = G.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))), k, q; if (l) for (k = 0; k < l.length; k++) { q = l[k]; if (q.fora || aPe && q.pe) continue; var dx = x - q[0], dz = z - q[1]; if (Math.abs(dx * q[4] + dz * q[5]) < q[2] + f && Math.abs(-dx * q[5] + dz * q[4]) < q[3] + f) return true; } l = troncos(x, z); for (k = 0; k < l.length; k++) { q = l[k]; if (Math.hypot(x - q[0], z - q[1]) < q[2] + f) return true; } return false; }
  // carro (caixa de 4,3 x 1,8 m) contra cada sólido por perto: devolve o encosto mais fundo [ponto x, ponto z, normal x, normal z, quanto entrou]
  var HC = 2.15, LC = .88;
  function carro(x, z, a) {
    muros(); var c = Math.cos(a), s = Math.sin(a), m = null, vi = new Set();
    function testa(q) {
      if (q.rua || q.fora) return;
      var dx = x - q[0], dz = z - q[1], hw = q[2], hd = q[3], ax = [[c, s], [-s, c], [q[4], q[5]], [-q[5], q[4]]], mi = 1e9, nx = 0, nz = 0;
      for (var i = 0; i < 4; i++) { var e = ax[i], d = dx * e[0] + dz * e[1], r = HC * Math.abs(c * e[0] + s * e[1]) + LC * Math.abs(-s * e[0] + c * e[1]) + hw * Math.abs(q[4] * e[0] + q[5] * e[1]) + hd * Math.abs(-q[5] * e[0] + q[4] * e[1]), p = r - Math.abs(d); if (p <= 0) return; if (p < mi) { mi = p; var g = d < 0 ? -1 : 1; nx = e[0] * g; nz = e[1] * g; } }
      if (m && m[4] >= mi) return; var u = Math.max(-HC, Math.min(HC, -dx * c - dz * s)), w = Math.max(-LC, Math.min(LC, dx * s - dz * c)); m = [x + c * u - s * w, z + s * u + c * w, nx, nz, mi, q];
    }
    for (var A = Math.floor((x - 2.4) / CEL); A <= Math.floor((x + 2.4) / CEL); A++) for (var B = Math.floor((z - 2.4) / CEL); B <= Math.floor((z + 2.4) / CEL); B++) { var l = G.get(chave(A, B)); if (l) for (var k = 0; k < l.length; k++) if (!vi.has(l[k])) { vi.add(l[k]); testa(l[k]); } }
    troncos(x, z).forEach(function (t) { if (Math.abs(t[0] - x) < 4 && Math.abs(t[1] - z) < 4) testa([t[0], t[1], t[2] * .88, t[2] * .88, 1, 0]); }); return m;
  }
  return { bate: bate, carro: carro, total: function () { return n; } };
};
