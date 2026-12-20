/* Reflexo da cidade: um cubo pequeno em volta de quem olha, refeito uma face por vez só quando se anda. Desenha prédios, chão, marcos e ruas (e as árvores no PC) e é lido pelo espelho() do clima.js. Dois cubos: um aparece enquanto o outro é feito. */
window.CriarEspelhos = function (T, ren, cena, celular) {
  'use strict';
  var U = window.CLIMA.U, N = celular ? 96 : 256, PASSO = celular ? 20 : 5, LONGE = celular ? 160 : 800, cubos = [0, 1].map(function () { var r = new T.WebGLCubeRenderTarget(N, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }), c = new T.CubeCamera(.4, LONGE, r); c.layers.set(1); return { r: r, c: c }; });
  var tras = 0, face = -1, espera = 0, p = new T.Vector3(1e9, 0, 0), sol = new T.Vector3(), amb = new T.Vector3(), w = 0, ligado = true, olho = new T.Vector3(), forca = true;
  function marca(o, v) { if (o.userData.espelha !== undefined) v = o.userData.espelha; if (v) o.layers.enable(1); else o.layers.disable(1); for (var i = 0; i < o.children.length; i++) marca(o.children[i], v); }
  return {
    ligar: function (v) { ligado = v; if (!v) { U.envC.value.w = w = 0; face = -1; forca = true; } }, refaz: function () { forca = true; },
    quadro: function (x, y, z, perto) {
      if (!ligado || !perto) { if (w) { w = Math.max(0, w - .08); U.envC.value.w = w; } if (!w) { forca = true; face = -1; } return; }
      if (face < 0) { var mudou = forca || Math.hypot(x - p.x, z - p.z) > PASSO || sol.distanceToSquared(U.ambC.value) > 2e-4 * (1 + U.ambC.value.lengthSq()) || amb.distanceToSquared(U.solC.value) > 1e-3 * (1 + U.solC.value.lengthSq()); if (mudou) { face = 0; p.set(x, y, z); sol.copy(U.ambC.value); amb.copy(U.solC.value); cubos[tras].c.position.copy(p); cubos[tras].c.updateMatrixWorld(); cena.children.forEach(function (o) { marca(o, 0); }); } }
      if (face >= 0 && (!celular || forca || ++espera % 3 === 0)) {
        var k = cubos[tras], cc = ren.getClearColor(new T.Color()), ca = ren.getClearAlpha(), ru = U.rente.value, cr = U.cru.value, ac = ren.autoClear; olho.copy(U.olho.value); U.olho.value.copy(p); U.rente.value = 0; U.cru.value = 2; ren.autoClear = true; ren.setClearColor(0, 0);
        var ate = forca ? 6 : face + 1; for (; face < ate; face++) { ren.setRenderTarget(k.r, face); ren.render(cena, k.c.children[face]); } ren.setRenderTarget(null); ren.setClearColor(cc, ca); ren.autoClear = ac; U.olho.value.copy(olho); U.rente.value = ru; U.cru.value = cr;
        if (face > 5) { U.env.value = k.r.texture; U.envC.value.set(p.x, p.y, p.z, w); tras = 1 - tras; face = -1; forca = false; if (!w) w = .02; }
      }
      if (w && w < 1) { w = Math.min(1, w + .06); U.envC.value.w = w; }
    }
  };
};
