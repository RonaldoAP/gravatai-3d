/* Árvores: 9 espécies modeladas no Blender (scripts/blender_arvores.py -> modelos/arvores.glb.js), cada uma em dois níveis (perto e meio),
   e o retrato delas em 24 ângulos, usado de longe. Enquanto o arquivo do Blender não chega (ou se falhar), valem as árvores geradas aqui.
   Unidade: a árvore tem ~2,2 de altura; a escala vem de fora.
   Espécies: 0 tipuana, 1 jacarandá, 2 ipê-amarelo, 3 ipê-roxo, 4 figueira, 5 cinamomo, 6 araucária, 7 jerivá, 8 árvore de rua.
   Atributos: uf (folha no atlas / casca), ka (x: 0 folha, .5 flor, 1 casca; y: sombra interna), cr (cor). */
window.CriarArvores = function (T, ren, celular) {
  'use strict';
  var NE = 9, AZ = 8, EL = 3, G = Math.PI / 180, ELV = [6 * G, 36 * G, 72 * G], Q = { l: 3.1, cy: 1.38 };
  // cor média de cada espécie para o retrato de longe: folha, flor, casca (lineares)
  var CORES = [[[.072, .118, .028], [.072, .118, .028], [.105, .080, .060]], [[.050, .100, .030], [.24, .13, .44], [.100, .085, .070]], [[.070, .120, .032], [.66, .46, .03], [.120, .100, .080]],
    [[.066, .114, .032], [.42, .11, .28], [.115, .095, .078]], [[.033, .074, .024], [.033, .074, .024], [.160, .150, .130]], [[.078, .132, .036], [.30, .25, .42], [.100, .072, .052]],
    [[.026, .062, .028], [.026, .062, .028], [.095, .060, .045]], [[.058, .108, .034], [.058, .108, .034], [.200, .190, .170]], [[.050, .100, .030], [.050, .100, .030], [.120, .100, .080]]];
  function sorte(s) { return function () { s = Math.imul(s ^ (s >>> 15), 2246822519) + 374761393 | 0; var t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }; }
  // ---- reserva: o desenho antigo de ramos numa folha de 512 (0 folha larga, 1 folha miúda, 2 agulha), trocado pelo atlas do Blender quando ele chega
  var cv = document.createElement('canvas'); var FT = celular ? 1 : 2; cv.width = cv.height = 512 * FT; (function () { var c = cv.getContext('2d'); c.scale(FT, FT); [[0, 0], [256, 0], [0, 256], [256, 256]].forEach(function (o, k) {
    var r = sorte(77 + k * 13); c.save(); c.beginPath(); c.rect(o[0] + 3, o[1] + 3, 250, 250); c.clip(); c.translate(o[0] + 128, o[1] + 250); var tipo = k === 2 ? 2 : k === 1 ? 1 : 0;
    function folha(x, y, a, l, w) { var t = 95 + 130 * r(); c.save(); c.translate(x, y); c.rotate(a); var g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgb(' + [t * .8 | 0, t * .8 | 0, t * .8 | 0] + ')'); g.addColorStop(.5, 'rgb(' + [t | 0, t | 0, t | 0] + ')'); g.addColorStop(1, 'rgb(' + [t * 1.12 | 0, t * 1.12 | 0, t * 1.12 | 0] + ')'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-w, -l * .3, -w * .9, -l * .75, 0, -l); c.bezierCurveTo(w * .9, -l * .75, w, -l * .3, 0, 0); c.fill(); c.restore(); }
    var N = tipo === 2 ? 9 : 11; for (var i = 0; i < N; i++) { var a = (i / (N - 1) - .5) * 2.1, L = (tipo === 2 ? 175 : 150) * (.75 + .4 * r()), n = tipo === 2 ? 40 : tipo === 1 ? 26 : 17; if (tipo < 2) L *= .62 + .42 * r(); c.strokeStyle = 'rgb(70,70,70)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.sin(a) * L * .4, -L * .62, Math.sin(a) * L * .95, -Math.cos(a * .8) * L); c.stroke();
      for (var j = 0; j < n; j++) { var f = .18 + .82 * (j + r() * .6) / n, x = Math.sin(a) * L * (.8 * f * (1 - f) + .95 * f * f), y = -(1.24 * f * (1 - f) + Math.cos(a * .8) * f * f) * L, s = j % 2 ? 1 : -1; if (tipo === 2) folha(x, y, a + s * (.55 + r() * .3), 26 + 12 * r(), 2.6); else if (tipo === 1) folha(x, y, a + s * (.8 + r() * .5), 17 + 9 * r(), 4.2 + 2 * r()); else folha(x, y, a + s * (.65 + r() * .7), 24 + 12 * r(), 7.5 + 3.5 * r()); } }
    c.restore(); }); })();
  var txf = new T.CanvasTexture(cv); txf.generateMipmaps = true; txf.minFilter = T.LinearMipmapLinearFilter; txf.anisotropy = 4;
  // ---- reserva: gerador antigo (copas em massas), agora com a cor por vértice
  function monta(e, det, cor) {
    var r = sorte(e.s), P = [], N = [], U = [], K = [], C = [], I = [], V = function (x, y, z) { return new T.Vector3(x, y, z); }, cb = [.15, .13, .10];
    function tubo(a, b, ra, rb, n, curva) { var m = a.clone().lerp(b, .5); m.y += curva || 0; var an = []; [a, m, b].forEach(function (p, i) { var d = (i < 1 ? m.clone().sub(a) : i > 1 ? b.clone().sub(m) : b.clone().sub(a)).normalize(), u = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0); u.cross(d).normalize(); var v = d.clone().cross(u), R = i < 1 ? ra : i > 1 ? rb : (ra + rb) * .5, l = []; for (var k = 0; k < n; k++) { var q = k / n * 6.2832, c = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(v, Math.sin(q)); l.push(P.length / 3); P.push(p.x + c.x * R, p.y + c.y * R, p.z + c.z * R); N.push(c.x, c.y, c.z); U.push(k / n, p.y / 3); K.push(1, .55 + .45 * Math.min(1, Math.hypot(p.x, p.z) * 1.4)); C.push(cb[0], cb[1], cb[2]); } an.push(l); }); for (var i = 0; i < 2; i++) for (var k = 0; k < n; k++) { var A = an[i][k], B = an[i][(k + 1) % n], Cc = an[i + 1][(k + 1) % n], D = an[i + 1][k]; I.push(A, B, Cc, A, Cc, D); } }
    function ramo(c, fora, s, q, ao) { var d = fora.clone().normalize(), g = r() * 6.283, up = V((r() - .5) * .9, .75 + r() * .5 - (e.pende || 0), (r() - .5) * .9).addScaledVector(d, .75).normalize(), side = V(Math.cos(g), (r() - .5) * .6, Math.sin(g)).cross(up).normalize(), o = P.length / 3, tx = q & 1, ty = q > 1 ? 0 : 1; [[-1, -.35], [1, -.35], [1, 1.65], [-1, 1.65]].forEach(function (v, i) { var p = c.clone().addScaledVector(side, v[0] * s).addScaledVector(up, v[1] * s); P.push(p.x, p.y, p.z); var n = d.clone().multiplyScalar(.75).addScaledVector(side, v[0] * .35).add(V(0, .28 + v[1] * .12, 0)).normalize(); N.push(n.x, n.y, n.z); U.push((tx + (v[0] * .5 + .5) * .98 + .01) * .5, (ty + (i < 2 ? .01 : .99)) * .5); K.push(0, ao); C.push(cor[0], cor[1], cor[2]); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    e.f({ r: r, V: V, tubo: tubo, ramo: ramo, det: det });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uf', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('ka', new T.BufferAttribute(new Float32Array(K), 2)); g.setAttribute('cr', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); return g;
  }
  function copa(o) { return function (k) { var r = k.r, V = k.V, top = V((r() - .5) * .12, o.t1, (r() - .5) * .12), d = k.det; k.tubo(V(0, -.14, 0), V(top.x * .16, top.y * .16, top.z * .16), o.rt * 1.45, o.rt * .98, 9); k.tubo(V(top.x * .11, top.y * .11, top.z * .11), top, o.rt * 1.0, o.rt * .42, 9);
    for (var i = 0; i < o.n; i++) { var y = 1 - 2 * (i + .6) / (o.n + .2), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + r() * .5, dir = V(Math.cos(a) * q, y, Math.sin(a) * q), m = .60 + .16 * r(), b = V(dir.x * o.rx * m, o.cy + dir.y * o.ry * m, dir.z * o.rx * m), sy = Math.max(o.t0, Math.min(o.t1, b.y - .18 - Math.hypot(b.x, b.z) * .55)), ini = V(top.x * sy / o.t1, sy, top.z * sy / o.t1); k.tubo(ini, b, o.rt * .42, o.rt * .16, 5, .05);
      for (var j = 0; j < o.m; j++) { var g = V(r() - .5, r() - .42, r() - .5).normalize().addScaledVector(dir, .85).normalize(), s = b.clone().add(V(g.x * o.rx, g.y * o.ry, g.z * o.rx).multiplyScalar(.30 + .16 * r())); if (d > .6) k.tubo(b, s, o.rt * .15, o.rt * .05, 3); var nf = Math.max(2, Math.round(o.l * d)); for (var h = 0; h < nf; h++) { var w = V(r() - .5, r() - .5, r() - .5).multiplyScalar(o.tu).add(s), fora = V(w.x / o.rx, (w.y - o.cy) / o.ry, w.z / o.rx), pr = fora.length(); k.ramo(w, fora, o.fo * (.8 + .45 * r()) * (d < .6 ? 1.45 : 1), o.q, Math.max(.22, Math.min(1, .30 + .75 * (pr - .35) + .18 * (w.y - o.cy) / o.ry))); } } }
    for (i = 0; i < 10 * d; i++) { a = r() * 6.28; y = .1 + r() * .8; k.ramo(V(Math.cos(a) * o.rx * .34, o.cy + y * o.ry * .4, Math.sin(a) * o.rx * .34), V(Math.cos(a), .5, Math.sin(a)), o.fo * 1.2, o.q, .30); } }; }
  var VELHA = [
    { s: 11, f: copa({ n: 10, m: 4, l: 8, rx: .98, ry: .74, cy: 1.36, t0: .55, t1: 1.45, rt: .062, tu: .30, fo: .120, q: 0 }) },
    { s: 29, f: copa({ n: 11, m: 4, l: 8, rx: .60, ry: .92, cy: 1.30, t0: .42, t1: 1.85, rt: .050, tu: .26, fo: .105, q: 1 }) },
    { s: 41, f: function (k) { var r = k.r, V = k.V; k.tubo(V(0, -.12, 0), V(0, 1.1, 0), .052, .040, 8); k.tubo(V(0, 1.1, 0), V(.01, 2.12, 0), .040, .016, 7); [[1.50, .70, 9, .10], [1.68, .80, 10, .14], [1.84, .72, 9, .17], [1.98, .50, 7, .18], [2.08, .26, 5, .14]].forEach(function (w, e) { for (var i = 0; i < w[2]; i++) { var a = (i + r() * .4) / w[2] * 6.283 + e, l = w[1] * (.85 + .3 * r()), p = V(Math.cos(a) * l, w[0] + w[3] * (.8 + .5 * r()), Math.sin(a) * l); k.tubo(V(0, w[0], 0), p, .014, .007, 4, -.07); var n = Math.round(13 * k.det); for (var j = 0; j < n; j++) k.ramo(V(p.x + (r() - .5) * .26, p.y + (r() - .35) * .16, p.z + (r() - .5) * .26), V(Math.cos(a), 1.1, Math.sin(a)), .070 * (k.det < .6 ? 1.5 : 1) * (.8 + .5 * r()), 2, .55 + .45 * r()); } }); } },
    { s: 53, f: copa({ n: 8, m: 4, l: 8, rx: .84, ry: .62, cy: .86, t0: .16, t1: .9, rt: .046, tu: .30, fo: .125, q: 0 }) }];
  var MAPA = [0, 0, 1, 1, 0, 3, 2, 1, 3];                 // espécie nova -> forma antiga, enquanto o Blender não chega
  var velhas = VELHA.map(function (e, i) { return [monta(e, celular ? .5 : 1, i === 2 ? [.03, .07, .03] : [.067, .117, .027]), null]; });
  var perto = MAPA.map(function (k) { return velhas[k][0]; }), meio = perto.slice();
  // ---- retratos: cor (luz da folha, sombra interna, casca/flor) e normal, 9 espécies x 8 rumos x 3 alturas
  var TL = celular ? 64 : 136, W = TL * AZ * EL, H = TL * NE, op = { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: true }, rc = new T.WebGLRenderTarget(W, H, op), rn = new T.WebGLRenderTarget(W, H, op); rc.texture.anisotropy = rn.texture.anisotropy = 2;
  function retratos(lista) {
    var un = { fo: { value: txf }, modo: { value: 0 } }, mt = new T.ShaderMaterial({ uniforms: un, side: T.DoubleSide, vertexShader: 'attribute vec2 uf,ka;varying vec2 vU,vK;varying vec3 vN;void main(){vU=uf;vK=ka;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D fo;uniform float modo;varying vec2 vU,vK;varying vec3 vN;void main(){float l=.5;if(vK.x<.75){vec4 f=texture2D(fo,vU);if(f.a<.35)discard;l=f.r;}gl_FragColor=modo<.5?vec4(l,vK.y,vK.x,1.):vec4(normalize(vN)*.5+.5,1.);}' });
    var ce = new T.Scene(), me = new T.Mesh(lista[0], mt), cam = new T.OrthographicCamera(-Q.l / 2, Q.l / 2, Q.l / 2, -Q.l / 2, .1, 20), ac = ren.autoClear, cc = new T.Color(); ren.getClearColor(cc); var ca = ren.getClearAlpha(), rt0 = ren.getRenderTarget(); me.frustumCulled = false; ce.add(me); ren.autoClear = false;
    [rc, rn].forEach(function (rt, m) { un.modo.value = m; rt.scissorTest = false; rt.viewport.set(0, 0, W, H); ren.setRenderTarget(rt); ren.setClearColor(m ? 0x80ff80 : 0x668000, 0); ren.clear(); for (var e = 0; e < NE; e++) { me.geometry = lista[e]; for (var b = 0; b < EL; b++) for (var a = 0; a < AZ; a++) { var az = a / AZ * 6.28318, el = ELV[b]; cam.position.set(Math.sin(az) * Math.cos(el) * 8, Q.cy + Math.sin(el) * 8, Math.cos(az) * Math.cos(el) * 8); cam.up.set(0, 1, 0); cam.lookAt(0, Q.cy, 0); cam.updateMatrixWorld(); rt.viewport.set((b * AZ + a) * TL, e * TL, TL, TL); rt.scissor.copy(rt.viewport); rt.scissorTest = true; ren.setRenderTarget(rt); ren.render(ce, cam); } } });
    [rc, rn].forEach(function (rt) { rt.viewport.set(0, 0, W, H); rt.scissorTest = false; }); ren.setRenderTarget(rt0); ren.setClearColor(cc, ca); ren.autoClear = ac; mt.dispose();
  }
  retratos(perto);
  var AR = { perto: perto, meio: meio, folha: txf, cor: rc.texture, nor: rn.texture, NE: NE, AZ: AZ, EL: EL, Q: Q, TL: TL, cores: CORES, novo: false, prontos: [], pronto: function (f) { if (AR.novo) f(); else AR.prontos.push(f); } };
  // ---- as árvores do Blender
  function usa() {
    try {
      var b = atob(window.ARVORES_GLB), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); delete window.ARVORES_GLB;
      var L = new T.GLTFLoader(); if (window.MeshoptDecoder) L.setMeshoptDecoder(window.MeshoptDecoder);
      L.parse(u.buffer, '', function (r) {
        var P = [], M = [], n = 0; r.scene.updateMatrixWorld(true);
        r.scene.traverse(function (o) { var m = /^e(\d)_(perto|meio)/.exec(o.name || ''); if (!o.isMesh || !m) return; var s = o.geometry, g = new T.BufferGeometry(), N = s.attributes.position.count;
          function copia(a, k, inv) { var f = new Float32Array(N * k); for (var j = 0; j < N; j++) { f[j * k] = a.getX(j); if (k > 1) f[j * k + 1] = inv ? 1 - a.getY(j) : a.getY(j); if (k > 2) f[j * k + 2] = a.getZ(j); } return new T.BufferAttribute(f, k); }
          g.setAttribute('position', copia(s.attributes.position, 3)); g.setAttribute('normal', copia(s.attributes.normal, 3)); g.setAttribute('uf', copia(s.attributes.uv, 2, true)); g.setAttribute('ka', copia(s.attributes.uv2, 2, true)); g.setAttribute('cr', copia(s.attributes.color, 3));
          var ix = s.index, I = new (N > 65535 ? Uint32Array : Uint16Array)(ix.count); for (var j = 0; j < ix.count; j++) I[j] = ix.getX(j); g.setIndex(new T.BufferAttribute(I, 1)); g.applyMatrix4(o.matrixWorld);
          (m[2] === 'perto' ? P : M)[+m[1]] = g; n++; s.dispose(); });
        if (n < 18) { console.warn('arvores: faltam malhas', n); return; }
        var im = new Image(); im.onload = function () {
          txf.image = celular ? (function () { var c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; })() : im; txf.needsUpdate = true; /* celular: folhas na metade do tamanho */ txf.flipY = true;
          AR.perto = celular ? M : P; AR.meio = M; retratos(P); AR.novo = true; AR.prontos.forEach(function (f) { try { f(); } catch (e) { console.warn('arvores', e); } }); AR.prontos = []; velhas.forEach(function (v) { v[0].dispose(); }); if (celular) P.forEach(function (g) { g.dispose(); });
        }; im.src = window.ARVORES_FOLHA; delete window.ARVORES_FOLHA;
      }, function (e) { console.warn('arvores: glb', e); });
    } catch (e) { console.warn('arvores', e); }
  }
  if (window.ARVORES_GLB) setTimeout(usa, 0);
  else { var sc_ = document.createElement('script'); sc_.src = 'modelos/arvores.glb.js' + (window.VERSAO ? '?v=' + window.VERSAO : ''); sc_.onload = usa; sc_.onerror = function () { console.warn('arvores: sem o arquivo do Blender'); }; document.head.appendChild(sc_); }
  return AR;
};
