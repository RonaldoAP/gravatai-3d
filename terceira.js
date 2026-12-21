/* Terceira pessoa a pé: um dos moradores realistas (gente.js / GRV_REAL) anda e corre com os movimentos captados; a câmera fica atrás do ombro (app.js). */
window.CriarTerceira = function (T, GE, cena, celular, MU) {
  'use strict';
  var MV = GE.MV, EL = GE.elenco.filter(function (r) { return r.real; }); if (!EL.length) EL = GE.elenco.slice(0, 12); if (!MV || !EL.length) return null;
  var CL = window.CLIMA, g = new T.Group(), m = null, M = GE.ossos(), ip, ir, sx = 'h', pA = MV.nova(), pP = MV.nova(), pF = MV.nova(), pT = MV.nova(), fase = 0, t = 0, mix = 0, luz = { value: 1 }, sombra = null;
  cena.add(g); g.visible = false;
  CL.ouvir(function (n) { luz.value = n === 'noite' ? .62 : n === 'tarde' ? .92 : 1; });
  var idx = Math.max(0, Math.min(EL.length - 1, parseInt(localStorage.getItem('grv_avatar') || '0', 10) || 0));
  function monta(i) {
    if (m) { g.remove(m); m.geometry.dispose(); m.material.dispose(); }
    var r = EL[i], ge = GE.geometria(GE.montar(r.s, r.p, celular ? 1 : 0), true); sx = r.s;
    ip = new T.InstancedBufferAttribute(new Float32Array(4), 4); ir = new T.InstancedBufferAttribute(new Float32Array(4), 4); ip.setUsage(T.DynamicDrawUsage); ir.setUsage(T.DynamicDrawUsage);
    ge.setAttribute('ip', ip); ge.setAttribute('ir', ir); ge.instanceCount = 1;
    m = new T.Mesh(ge, GE.material(Object.assign({}, r, { ossos: M, luz: luz }), true)); m.frustumCulled = false; g.add(m);
    if (!sombra) sombra = MU.lancador(g, '', null, null, true, new T.ShaderMaterial({ uniforms: m.material.uniforms, vertexShader: m.material.vertexShader, defines: m.material.defines, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide }));
    else sombra.uniforms = m.material.uniforms;
  }
  var BR = [[0, 0, 0], [0, 0, 0]], CO = [0, 0], sb;
  function balanca(p) { var s_ = Math.max(-1, Math.min(1, MV.passo(p) / .62)); sb = sb === undefined ? s_ : sb + (s_ - sb) * .5; [-sb, sb].forEach(function (f, k) { BR[k][0] = f > 0 ? -.40 * f - .04 : -.24 * f - .04; BR[k][1] = .085; BR[k][2] = .18; CO[k] = -.24 - .30 * Math.max(0, f); }); MV.bracos(p, sx, BR, CO); }
  // postura reta, a mesma dos pedestres (pedestres.js)
  var qA = new T.Quaternion(), qB = new T.Quaternion(), eZ = new T.Vector3(0, 0, 1), eY = new T.Vector3(0, 1, 0), RET = [[0, .45, .45], [1, .75, .6], [2, .85, .8]];
  function endireita(p) { RET.forEach(function (r) { var j = r[0] * 4; qA.set(p.q[j], p.q[j + 1], p.q[j + 2], p.q[j + 3]); var x = qA.x, y = qA.y, z = qA.z, w_ = qA.w, ux = 2 * (x * y - w_ * z), uy = 1 - 2 * (x * x + z * z), fx = 2 * (x * z + w_ * y), fz = 1 - 2 * (x * x + y * y); qB.setFromAxisAngle(eZ, Math.atan2(ux, uy) * r[1]); qA.premultiply(qB); qB.setFromAxisAngle(eY, -Math.atan2(fx, fz) * r[2]); qA.premultiply(qB); p.q[j] = qA.x; p.q[j + 1] = qA.y; p.q[j + 2] = qA.z; p.q[j + 3] = qA.w; }); }
  // parado: braços soltos ao lado do corpo, com um leve balanço de respiração (a pose captada torcia o ombro para trás)
  var BRp = [[0, 0, 0], [0, 0, 0]], COp = [0, 0];
  function bracosSoltos(p) { var r = Math.sin(t * 1.3) * .015; for (var k = 0; k < 2; k++) { BRp[k][0] = -.06 + r; BRp[k][1] = .09; BRp[k][2] = .2; COp[k] = -.22; } MV.bracos(p, sx, BRp, COp); }
  monta(idx);
  // retrato de cada personagem para o menu de Ajustes: monta o boneco parado numa cena à parte e desenha num alvo pequeno
  var FOTO = {};
  function retrato(i, ren, w, h) {
    if (FOTO[i]) return FOTO[i];
    var r = EL[i], ge = GE.geometria(GE.montar(r.s, r.p, 0), true), a = new T.InstancedBufferAttribute(new Float32Array([0, 0, 0, 0]), 4), b = new T.InstancedBufferAttribute(new Float32Array([0, 1, 1, 0]), 4);
    ge.setAttribute('ip', a); ge.setAttribute('ir', b); ge.instanceCount = 1;
    var mat = GE.material(Object.assign({}, r, { ossos: M, luz: { value: 1.08 } }), true), me = new T.Mesh(ge, mat), sc = new T.Scene(); me.frustumCulled = false; sc.add(me);
    var p = MV.nova(); MV.pega(p, 'parado1', 1.2, true); MV.junta(p, MV.P.neutro, p, .5, MV.BRACOS); p.x = p.z = 0; endireita(p); sx = r.s; t = 0; bracosSoltos(p); MV.aplica(M, r.s, p);
    var cam = new T.PerspectiveCamera(22, w / h, .1, 30); cam.position.set(0, 1.42, 3.3); cam.lookAt(0, 1.18, 0);
    var rt = new T.WebGLRenderTarget(w, h), cor = new T.Color(), al = ren.getClearAlpha(); ren.getClearColor(cor);
    var ant = ren.getRenderTarget(); ren.setRenderTarget(rt); ren.setClearColor(0x000000, 0); ren.clear(); ren.render(sc, cam);
    var px = new Uint8Array(w * h * 4); ren.readRenderTargetPixels(rt, 0, 0, w, h, px); ren.setRenderTarget(ant); ren.setClearColor(cor, al);
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d'), im = g.createImageData(w, h);
    for (var y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(im, 0, 0); rt.dispose(); ge.dispose(); mat.dispose(); sx = EL[idx].s;
    var lu = 0, nn = 0; for (var k = 0; k < px.length; k += 16) if (px[k + 3] > 200) { lu += px[k] + px[k + 1] + px[k + 2]; nn++; }
    var url = cv.toDataURL('image/png'); if (nn && lu / nn / 3 > 28) FOTO[i] = url;   // escuro demais: as texturas ainda não chegaram, tenta de novo depois
    return url;
  }
  return {
    lista: EL.map(function (r, i) { if (r.rotulo) return r.rotulo; var n = (r.s === 'f' ? 'Mulher ' : 'Homem ') + (EL.slice(0, i + 1).filter(function (q) { return q.s === r.s; }).length); return n; }),
    escolhido: function () { return idx; },
    retrato: retrato,
    escolhe: function (i) { idx = Math.max(0, Math.min(EL.length - 1, i)); localStorage.setItem('grv_avatar', idx); monta(idx); },
    // x, y (chão), z, ya (para onde o corpo olha), vel (m/s), vis
    quadro: function (dt, x, y, z, ya, vel, vis) {
      g.visible = !!vis; if (!vis) return;
      mix += ((vel > .25 ? 1 : 0) - mix) * Math.min(1, dt * 7); t += dt;
      var v = Math.max(.9, vel); fase += v * dt / MV.passada(v); MV.locomove(pA, fase, v); endireita(pA); balanca(pA);
      MV.pega(pT, 'parado1', t, true); MV.junta(pP, MV.P.neutro, pT, .5, MV.BRACOS); pP.x = pP.z = 0; endireita(pP); bracosSoltos(pP);
      MV.junta(pF, pP, pA, mix); MV.aplica(M, sx, pF);
      ip.setXYZW(0, x, y + .03, z, 0); ir.setXYZW(0, Math.sin(ya), Math.cos(ya), 1, 0); ip.needsUpdate = ir.needsUpdate = true;
    }
  };
};
