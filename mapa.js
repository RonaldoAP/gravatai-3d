/* Gestos da vista de cima, como num mapa de celular: um dedo arrasta a cidade e ela desliza ao soltar; dois dedos dão zoom onde estão, giram e, subindo juntos, inclinam; toque duplo aproxima. No mouse: arrasta, roda dá zoom no cursor, botão direito gira e inclina. */
window.CriarMapa = function (T, canvas, pinos, cam, ctl, A) {
  'use strict';
  var P = {}, n = 0, um = null, dois = null, vel = null, sobe = null, zz = null, tap = [0, 0, -1e9], dup = -1e9, dz = null, moveu = false, solto = false, v = new T.Vector3();
  function lim(x, a, b) { return Math.max(a, Math.min(b, x)); } function agora() { return performance.now(); }
  // ponto do chão embaixo do dedo, no plano do lugar olhado
  function chao(x, y) { v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); if (v.y > -.03) return null; var t = (ctl.target.y - cam.position.y) / v.y; return t < 0 || t > cam.position.distanceTo(ctl.target) * 5 ? null : [cam.position.x + v.x * t, cam.position.z + v.z * t]; }
  function poe(o) { A.poe(o); cam.updateMatrixWorld(); }
  function larga() { if (solto) return; solto = true; if (A.solta()) { var o = A.onde(); sobe = { e: Math.max(o.e, .62), d: Math.max(o.d, 170) }; } }
  function arrasta(x0, y0, x1, y1) {
    var o = A.onde(), a = chao(x0, y0), b = chao(x1, y1), dx, dz_; if (a && b) { dx = a[0] - b[0]; dz_ = a[1] - b[1]; } else { var k = 2 * o.d * Math.tan(cam.fov * Math.PI / 360) / innerHeight, mx = (x1 - x0) * k, my = (y1 - y0) * k / Math.max(.4, Math.sin(o.e)), s = Math.sin(o.a), c = Math.cos(o.a); dx = -mx * c - my * s; dz_ = mx * s - my * c; }
    var l = Math.hypot(dx, dz_), m = o.d * .6; if (l > m) { dx *= m / l; dz_ *= m / l; } o.p.x += dx; o.p.z += dz_; poe(o); return [dx, dz_]; }
  function zoom(f, x, y, gira, inc) { var o = A.onde(), a = chao(x, y); o.d = lim(o.d * f, ctl.minDistance, ctl.maxDistance); o.a += gira || 0; o.e = lim(o.e + (inc || 0), .16, 1.48); poe(o); var b = chao(x, y); if (a && b) { var dx = a[0] - b[0], dz_ = a[1] - b[1], l = Math.hypot(dx, dz_), m = o.d; if (l > m) { dx *= m / l; dz_ *= m / l; } o.p.x += dx; o.p.z += dz_; poe(o); } }
  function par() { var k = Object.keys(P), a = P[k[0]], b = P[k[1]]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, g: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
  function desce(e) {
    if (e.pointerType === 'mouse' && e.button === 1) return; P[e.pointerId] = [e.clientX, e.clientY]; n = Object.keys(P).length; vel = zz = null; if (n === 1) moveu = false; if (!A.ativo()) return;
    if (n === 1) { um = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: agora(), gira: e.pointerType === 'mouse' && (e.button === 2 || e.ctrlKey || e.shiftKey) }; dz = agora() - tap[2] < 320 && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 34 ? { x: e.clientX, y: e.clientY } : null; if (dz) { dup = agora(); A.dupla(); } }
    else if (n === 2) { um = dz = null; moveu = true; dois = par(); dois.i = par(); dois.m = ''; dois.r = false; } }
  function mexe(e) {
    var p = P[e.pointerId]; if (!p) return; var ox = p[0], oy = p[1]; p[0] = e.clientX; p[1] = e.clientY; if (!A.ativo()) return;
    if (n === 1 && um) {
      if (!moveu) { if (Math.hypot(p[0] - um.x0, p[1] - um.y0) < (e.pointerType === 'mouse' ? 4 : 8)) return; moveu = true; um.x = ox = p[0]; um.y = oy = p[1]; um.t = agora(); if (e.target !== canvas || pinos.contains(e.target)) try { canvas.setPointerCapture(e.pointerId); } catch (x) { } larga(); return; }
      if (dz) { zoom(Math.exp(-(p[1] - oy) * .009), dz.x, dz.y); return; } if (um.gira) { var o = A.onde(); o.a -= (p[0] - ox) * .005; o.e = lim(o.e + (p[1] - oy) * .004, .16, 1.48); poe(o); return; }
      var d = arrasta(ox, oy, p[0], p[1]), t = agora(), dt = Math.max(.004, (t - um.t) / 1000); um.t = t; var q = Math.min(1, dt * 14); um.v = um.v ? [um.v[0] + (d[0] / dt - um.v[0]) * q, um.v[1] + (d[1] / dt - um.v[1]) * q] : [d[0] / dt, d[1] / dt]; }
    else if (n === 2 && dois) {
      var w = par(), i = dois.i; if (!dois.m) { var dd = Math.abs(w.d - i.d), da = Math.abs(Math.atan2(Math.sin(w.g - i.g), Math.cos(w.g - i.g))) * i.d / 2, cy = Math.abs(w.y - i.y), cx = Math.abs(w.x - i.x); if (cy > 16 && cy > cx * 1.6 && dd < cy * .6 && da < cy * .6) dois.m = 'inclina'; else if (dd > 12 || da > 16 || Math.hypot(cx, cy) > 22) dois.m = 'zoom'; else return; larga(); sobe = null; dois.x = w.x; dois.y = w.y; dois.d = w.d; dois.g = w.g; return; }
      if (dois.m === 'inclina') { var o2 = A.onde(); o2.e = lim(o2.e + (w.y - dois.y) * .0055, .16, 1.48); poe(o2); }
      else { var gi = Math.atan2(Math.sin(w.g - dois.g), Math.cos(w.g - dois.g)); if (!dois.r && Math.abs(Math.atan2(Math.sin(w.g - i.g), Math.cos(w.g - i.g))) > .16) dois.r = true; arrasta(dois.x, dois.y, w.x, w.y); zoom(dois.d / w.d, w.x, w.y, dois.r ? gi : 0); }
      dois.x = w.x; dois.y = w.y; dois.d = w.d; dois.g = w.g; } }
  function solta_(e) {
    if (!P[e.pointerId]) return; delete P[e.pointerId]; var era = n; n = Object.keys(P).length; if (!A.ativo()) { um = dois = dz = null; return; }
    if (era === 1 && um) { if (!moveu && e.type === 'pointerup') { if (dz) { zz = { d: lim(A.onde().d * .5, ctl.minDistance, ctl.maxDistance), x: dz.x, y: dz.y }; larga(); tap[2] = -1e9; } else tap = [e.clientX, e.clientY, agora()]; } else if (moveu && um.v && !dz && agora() - um.t < 90) vel = um.v; um = dz = null; }
    else if (era === 2 && n === 1) { var k = P[Object.keys(P)[0]]; dois = null; um = { x: k[0], y: k[1], x0: k[0], y0: k[1], t: agora() }; } else if (!n) um = dois = dz = null; }
  [canvas, pinos].forEach(function (el) { el.addEventListener('pointerdown', desce); }); addEventListener('pointermove', mexe); addEventListener('pointerup', solta_); addEventListener('pointercancel', solta_);
  addEventListener('blur', function () { P = {}; n = 0; um = dois = dz = null; }); pinos.addEventListener('click', function (e) { if (moveu) { e.stopPropagation(); e.preventDefault(); } }, true); canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function roda(e) { if (!A.ativo()) return; e.preventDefault(); larga(); sobe = null; vel = null; var k = e.deltaY * (e.deltaMode === 1 ? 18 : 1), d = zz ? zz.d : A.onde().d; zz = { d: lim(d * Math.exp(lim(k * (e.ctrlKey ? .012 : .0016), -.6, .6)), ctl.minDistance, ctl.maxDistance), x: e.clientX, y: e.clientY }; } [canvas, pinos].forEach(function (el) { el.addEventListener('wheel', roda, { passive: false }); });
  return {
    novo: function () { solto = false; vel = sobe = zz = null; }, duplo: function () { return agora() - dup < 600; }, mexendo: function () { return n > 0 && moveu || !!vel; },
    quadro: function (dt) {
      var o, k = 1 - Math.exp(-dt * 6); if (sobe) { o = A.onde(); o.e += (sobe.e - o.e) * k; o.d *= Math.pow(sobe.d / o.d, k); if (Math.abs(sobe.e - o.e) < .01 && Math.abs(sobe.d / o.d - 1) < .01) sobe = null; poe(o); }
      if (zz) { var d = A.onde().d, f = Math.pow(zz.d / d, 1 - Math.exp(-dt * 11)); if (Math.abs(zz.d / d - 1) < .004) zz = null; else zoom(f, zz.x, zz.y); }
      if (vel && !n) { o = A.onde(); var l = Math.hypot(vel[0], vel[1]), m = o.d * 3.2; if (l > m) { vel[0] *= m / l; vel[1] *= m / l; } o.p.x += vel[0] * dt; o.p.z += vel[1] * dt; var q = Math.exp(-dt * 3.6); vel[0] *= q; vel[1] *= q; if (l < o.d * .012) vel = null; poe(o); }
      if (solto) { o = A.onde(); var y = A.alt(o.p.x, o.p.z) + 1.5; if (Math.abs(y - o.p.y) > .04) { o.p.y += (y - o.p.y) * (1 - Math.exp(-dt * 5)); poe(o); } } } };
};
