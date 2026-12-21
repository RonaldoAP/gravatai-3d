'use strict';
/* Aquece os shaders antes do primeiro quadro. O three r147 lia o registro de cada shader logo depois de montá-lo, esperando um por um (eram ~4 s com o cache do navegador frio).
   Aqui todos são montados sem essa leitura; no fim confere quem falhou e mostra o erro. Com a extensão de compilação paralela, espera sem travar a tela. */
(function () {
  window.AquecerShaders = function (ren, lista, cam, progresso) {
    return new Promise(function (fim) {
      var gl, ext, ger = [], cenas = [], mats = [], antes = ren.debug.checkShaderErrors;
      try {
        gl = ren.getContext(); ext = gl.getExtension('KHR_parallel_shader_compile');
        ren.debug.checkShaderErrors = false;
        (lista || []).forEach(function (x) { if (Array.isArray(x)) x.forEach(function (m) { if (m) mats.push(m); }); else if (x) cenas.push(x); });
        cenas.forEach(function (c) { ren.compile(c, cam); });
        if (mats.length) {
          var TH = window.THREE, g = new TH.BufferGeometry(), sc = new TH.Scene(); ger.push(g);
          g.setAttribute('position', new TH.BufferAttribute(new Float32Array(9), 3));
          mats.forEach(function (m) { sc.add(new TH.Mesh(g, m)); });
          ren.compile(sc, cam); sc.clear();
        }
      } catch (e) { console.warn('aquece:', e); return acaba(); }
      var t0 = performance.now();
      function prog() { return (ren.info.programs || []).map(function (p) { return p.program; }); }
      function pronto() { var l = prog(), k = 0; for (var i = 0; i < l.length; i++) if (gl.getProgramParameter(l[i], ext.COMPLETION_STATUS_KHR)) k++; return [k, l.length]; }
      function passo() {
        try {
          if (gl.isContextLost()) return acaba();
          if (!ext) return texturas();
          var r = pronto(); if (progresso) progresso(r[1] ? r[0] / r[1] : 1);
          if (r[0] >= r[1] || performance.now() - t0 > 20000) return texturas();
        } catch (e) { return acaba(); }
        setTimeout(passo, 16);
      }
      // depois dos shaders, manda as texturas à placa uma por vez, ainda na tela de carga (eram ~0,5 s presos no primeiro quadro)
      function texturas() {
        var tx = [], vis = new Set();
        function poe(t) { if (t && t.isTexture && !t.isRenderTargetTexture && t.image && t.version > 0 && !vis.has(t)) { vis.add(t); tx.push(t); } }
        function mat(m) { if (!m || vis.has(m)) return; vis.add(m); try { for (var k in m) poe(m[k]); if (m.uniforms) for (var u in m.uniforms) { var v = m.uniforms[u] && m.uniforms[u].value; if (Array.isArray(v)) v.forEach(poe); else poe(v); } } catch (e) { } }
        try {
          cenas.forEach(function (c) { c.traverse(function (o) { if (Array.isArray(o.material)) o.material.forEach(mat); else mat(o.material); }); });
          mats.forEach(mat);
        } catch (e) { return acaba(); }
        var i = 0, t1 = performance.now();
        (function um() {
          if (performance.now() - t1 > 8000) return acaba(); // aba em segundo plano: o que sobrar sobe no primeiro quadro, como antes
          try { if (gl.isContextLost()) return acaba(); if (i < tx.length) ren.initTexture(tx[i++]); } catch (e) { }
          if (i >= tx.length) return acaba();
          setTimeout(um, 0);
        })();
      }
      // quem não ligou: mostra o registro do programa e dos dois shaders (o ANGLE costuma deixar o do programa vazio)
      function acaba() {
        try {
          if (gl && !gl.isContextLost()) prog().forEach(function (p) {
            if (gl.getProgramParameter(p, gl.LINK_STATUS)) return;
            var sh = (gl.getAttachedShaders(p) || []).map(function (s) { return gl.getShaderInfoLog(s); }).join('\n');
            console.error('Shader não ligou:', gl.getProgramInfoLog(p), '\n' + sh);
          });
        } catch (e) { }
        try { ren.debug.checkShaderErrors = antes; ger.forEach(function (g) { g.dispose(); }); } catch (e) { }
        if (progresso) try { progresso(1); } catch (e) { }
        fim();
      }
      passo();
    });
  };
})();
