/* Terceira pessoa a pé: o herói (heroi.js: corpo com mais detalhe, boné e óculos, ombro e cotovelo com clavícula e torção) é o padrão;
   os moradores realistas (gente.js / GRV_REAL) continuam escolhíveis. Todos andam e correm com os movimentos captados; a câmera fica atrás do ombro (app.js).
   Camada leve por cima do movimento: troca de peso parado, cabeça virando para onde a câmera olha e corpo inclinando nas curvas da corrida. */
window.CriarTerceira = function (T, GE, cena, celular, MU) {
  'use strict';
  var MV = GE.MV, EL = GE.elenco.filter(function (r) { return r.real; }); if (!EL.length) EL = GE.elenco.slice(0, 12); if (!MV || !EL.length) return null;
  var CL = window.CLIMA, g = new T.Group(), m = null, M = GE.ossos(), ip, ir, sx = 'h', pA = MV.nova(), pP = MV.nova(), pF = MV.nova(), pT = MV.nova(), fase = 0, t = 0, mix = 0, luz = { value: 1 }, sombra = null;
  cena.add(g); g.visible = false;
  CL.ouvir(function (n) { luz.value = n === 'noite' ? .62 : n === 'tarde' ? .92 : 1; });
  // herói: índice 0 do menu; moradores de 1 em diante. Chave nova no armazenamento, para quem já tinha escolhido um morador começar no herói.
  var HE = window.CriarHeroi ? window.CriarHeroi(T, GE, celular) : null, gh = new T.Group(), mh = null, MH = HE ? HE.ossos() : null, sombraH = null;
  cena.add(gh); gh.visible = false;
  var NH = HE ? 1 : 0, TOT = EL.length + NH, idx = Math.max(0, Math.min(TOT - 1, parseInt(localStorage.getItem('grv_avatar3') || '0', 10) || 0));
  function eHeroi(i) { return NH && i === 0; }
  function morador(i) { return EL[Math.max(0, i - NH)]; }
  function monta(i) {
    if (eHeroi(i)) { sx = 'h'; HE.carrega(montaH); if (!mh) monta2(EL[0]); return; }
    monta2(morador(i));
  }
  function monta2(r) {
    if (m) { g.remove(m); m.geometry.dispose(); m.material.dispose(); }
    var ge = GE.geometria(GE.montar(r.s, r.p, celular ? 1 : 0), true); sx = r.s;
    ip = new T.InstancedBufferAttribute(new Float32Array(4), 4); ir = new T.InstancedBufferAttribute(new Float32Array(4), 4); ip.setUsage(T.DynamicDrawUsage); ir.setUsage(T.DynamicDrawUsage);
    ge.setAttribute('ip', ip); ge.setAttribute('ir', ir); ge.instanceCount = 1;
    m = new T.Mesh(ge, GE.material(Object.assign({}, r, { ossos: M, luz: luz }), true)); m.frustumCulled = false; g.add(m);
    if (!sombra) sombra = MU.lancador(g, '', null, null, true, new T.ShaderMaterial({ uniforms: m.material.uniforms, vertexShader: m.material.vertexShader, defines: m.material.defines, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide }));
    else sombra.uniforms = m.material.uniforms;
  }
  function montaH() {
    if (!mh) { mh = new T.Mesh(HE.geometria(), HE.material(MH, luz)); mh.frustumCulled = false; gh.add(mh); sombraH = MU.lancador(gh, '', null, null, true, HE.sombra(mh.material)); }
    if (eHeroi(idx)) { sx = 'h'; if (m) { g.remove(m); m.geometry.dispose(); m.material.dispose(); m = null; } }
  }
  function usaHeroi() { return eHeroi(idx) && mh; }
  var BR = [[0, 0, 0], [0, 0, 0]], CO = [0, 0], sb;
  function balanca(p) { var s_ = Math.max(-1, Math.min(1, MV.passo(p) / .62)); sb = sb === undefined ? s_ : sb + (s_ - sb) * .5; [-sb, sb].forEach(function (f, k) { var a_ = 1 + .45 * kRun; BR[k][0] = (f > 0 ? -.40 * f : -.24 * f) * a_ - .04 - .10 * kRun; BR[k][1] = .085 + .03 * kRun; BR[k][2] = .18; CO[k] = -.24 - .30 * Math.max(0, f) - 1.05 * kRun; }); MV.bracos(p, sx, BR, CO); }
  // postura reta, a mesma dos pedestres (pedestres.js)
  var qA = new T.Quaternion(), qB = new T.Quaternion(), eZ = new T.Vector3(0, 0, 1), eY = new T.Vector3(0, 1, 0), eX = new T.Vector3(1, 0, 0), RET = [[0, .45, .45], [1, .75, .6], [2, .85, .8]];
  function endireita(p) { RET.forEach(function (r) { var j = r[0] * 4; qA.set(p.q[j], p.q[j + 1], p.q[j + 2], p.q[j + 3]); var x = qA.x, y = qA.y, z = qA.z, w_ = qA.w, ux = 2 * (x * y - w_ * z), uy = 1 - 2 * (x * x + z * z), fx = 2 * (x * z + w_ * y), fz = 1 - 2 * (x * x + y * y); qB.setFromAxisAngle(eZ, Math.atan2(ux, uy) * r[1]); qA.premultiply(qB); qB.setFromAxisAngle(eY, -Math.atan2(fx, fz) * r[2]); qA.premultiply(qB); p.q[j] = qA.x; p.q[j + 1] = qA.y; p.q[j + 2] = qA.z; p.q[j + 3] = qA.w; }); }
  // parado: braços soltos ao lado do corpo, com um leve balanço de respiração (a pose captada torcia o ombro para trás)
  var BRp = [[0, 0, 0], [0, 0, 0]], COp = [0, 0];
  function bracosSoltos(p) { var r = Math.sin(t * 1.3) * .015; for (var k = 0; k < 2; k++) { BRp[k][0] = -.06 + r; BRp[k][1] = .09; BRp[k][2] = .2; COp[k] = -.22; } MV.bracos(p, sx, BRp, COp); }
  // ---- camada procedural: gira o osso i (quaternion global) em volta de um eixo do espaço do boneco
  function gira(p, i, eixo, a) { if (!a) return; var j = i * 4; qB.setFromAxisAngle(eixo, a); qA.set(p.q[j], p.q[j + 1], p.q[j + 2], p.q[j + 3]).premultiply(qB); p.q[j] = qA.x; p.q[j + 1] = qA.y; p.q[j + 2] = qA.z; p.q[j + 3] = qA.w; }
  // troca de peso parado: a cada 6 a 12 s o peso passa de uma perna para a outra (quadril desloca e inclina, a outra perna dobra um pouco)
  var peso = 0, pesoA = .8, pesoT = 4;
  function trocaPeso(p, dt) {
    pesoT -= dt; if (pesoT < 0) { pesoA = (pesoA > 0 ? -1 : 1) * (.55 + Math.random() * .45); pesoT = 6 + Math.random() * 6; }
    peso += (pesoA - peso) * Math.min(1, dt * 1.1); var w = peso, k = Math.abs(w), s = w > 0 ? 0 : 1;   // s: perna solta (0 direita, 1 esquerda)
    gira(p, 0, eZ, .045 * w); gira(p, 1, eZ, -.022 * w); gira(p, 2, eZ, -.012 * w); p.x += .028 * w;
    gira(p, 3 + s, eX, -.07 * k); gira(p, 5 + s, eX, .16 * k); gira(p, 7 + s, eX, -.09 * k);
  }
  // cabeça para onde a câmera vira (até ~35 graus); se a câmera está de frente para o boneco, a cabeça volta ao centro
  var olhaY = 0, dirC = new T.Vector3();
  function olhar(ya, dt) {
    var cam = window.__APP && window.__APP.cam, al = 0;
    if (cam) { cam.getWorldDirection(dirC); var r = Math.atan2(dirC.x, dirC.z) - ya; r = Math.atan2(Math.sin(r), Math.cos(r)); if (Math.abs(r) < 2.3) al = Math.max(-1.1, Math.min(1.1, r)) * .55 * (1 - .55 * mix); }
    olhaY += (al - olhaY) * Math.min(1, dt * 4); return olhaY;
  }
  // inclinação nas curvas da corrida: proporcional à velocidade e ao quanto o rumo gira; os pés ficam embaixo do corpo
  var incl = 0, yaAnt = null;
  function inclina(p, ya, vel, dt) {
    var r = yaAnt === null ? 0 : Math.atan2(Math.sin(ya - yaAnt), Math.cos(ya - yaAnt)) / Math.max(dt, 1e-3); yaAnt = ya;
    var al = vel > 1.6 ? Math.max(-.26, Math.min(.26, -r * vel * .045)) : 0; incl += (al - incl) * Math.min(1, dt * 6);
    if (Math.abs(incl) < 1e-4) return; for (var i = 0; i < 15; i++) gira(p, i, eZ, incl); gira(p, 2, eZ, -incl * .45); p.x -= .9 * Math.sin(incl);
  }
  // andar e correr do jogador: vai da captura de andar direto para a de corrida, sem o trote (o trote sobe e desce 16 cm por passo e parecia pulo).
  // A passada cresce com a velocidade, como numa pessoa (a cerca de 4,6 m/s, ~3,1 m por ciclo, ~170 passos por minuto), para as pernas não girarem rápido demais.
  var lA = MV.nova(), lB = MV.nova(), CA_ = MV.C.anda, CR_ = MV.C.corre, dA = CA_.v * CA_.T, dR = 3.1;
  function passada(v) { return v <= CA_.v ? dA * Math.max(.55, v / CA_.v) : v <= 4.6 ? dA + (dR - dA) * (v - CA_.v) / (4.6 - CA_.v) : dR * Math.sqrt(v / 4.6); }
  var kRun = 0; // 0 andando, 1 correndo: na corrida o cotovelo dobra (~80 graus) e o braço balança mais
  function locomove(p, f, v) { var k = Math.max(0, Math.min(1, (v - 1.5) / (3.4 - 1.5))); k = k * k * (3 - 2 * k); kRun = k; MV.pega(lA, 'anda', (f + (CA_.f0 || 0)) * CA_.D, true); if (k > 0) { MV.pega(lB, 'corre', (f + (CR_.f0 || 0)) * CR_.D, true); MV.junta(p, lA, lB, k); } else MV.junta(p, lA, lA, 0); p.x *= .5; p.z *= .5; return p; }
  monta(idx);
  // retrato de cada personagem para o menu de Ajustes: monta o boneco parado numa cena à parte e desenha num alvo pequeno
  var FOTO = {};
  function retrato(i, ren, w, h) {
    if (FOTO[i]) return FOTO[i];
    var p = MV.nova(), mat, ge, me, sc = new T.Scene(), s_ = sx, M2 = GE.ossos(), luzF = { value: 1.08 };
    if (eHeroi(i)) { if (!HE.pronto()) { HE.carrega(function () { }); return ''; } ge = HE.geometria(); var MH2 = HE.ossos(); mat = HE.material(MH2, luzF); me = new T.Mesh(ge, mat); sx = 'h'; }
    else { var r = morador(i), a = new T.InstancedBufferAttribute(new Float32Array([0, 0, 0, 0]), 4), b = new T.InstancedBufferAttribute(new Float32Array([0, 1, 1, 0]), 4); ge = GE.geometria(GE.montar(r.s, r.p, 0), true); ge.setAttribute('ip', a); ge.setAttribute('ir', b); ge.instanceCount = 1; mat = GE.material(Object.assign({}, r, { ossos: M2, luz: luzF }), true); me = new T.Mesh(ge, mat); sx = r.s; }
    me.frustumCulled = false; sc.add(me);
    MV.pega(p, 'parado1', 1.2, true); MV.junta(p, MV.P.neutro, p, .5, MV.BRACOS); p.x = p.z = 0; endireita(p); var t0 = t; t = 0; bracosSoltos(p); t = t0; MV.aplica(M2, sx, p); if (eHeroi(i)) HE.deriva(M2, MH2, 1);
    var cam = new T.PerspectiveCamera(22, w / h, .1, 30); cam.position.set(0, 1.42, 3.3); cam.lookAt(0, 1.18, 0);
    var rt = new T.WebGLRenderTarget(w, h), cor = new T.Color(), al = ren.getClearAlpha(); ren.getClearColor(cor);
    var ant = ren.getRenderTarget(); ren.setRenderTarget(rt); ren.setClearColor(0x000000, 0); ren.clear(); ren.render(sc, cam);
    var px = new Uint8Array(w * h * 4); ren.readRenderTargetPixels(rt, 0, 0, w, h, px); ren.setRenderTarget(ant); ren.setClearColor(cor, al);
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g2 = cv.getContext('2d'), im = g2.createImageData(w, h);
    for (var y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g2.putImageData(im, 0, 0); rt.dispose(); ge.dispose(); mat.dispose(); sx = s_;
    var lu = 0, nn = 0; for (var k = 0; k < px.length; k += 16) if (px[k + 3] > 200) { lu += px[k] + px[k + 1] + px[k + 2]; nn++; }
    var url = cv.toDataURL('image/png'); if (nn && lu / nn / 3 > 28) FOTO[i] = url;   // escuro demais: as texturas ainda não chegaram, tenta de novo depois
    return url;
  }
  var lista = EL.map(function (r, i) { if (r.rotulo) return r.rotulo; var n = (r.s === 'f' ? 'Mulher ' : 'Homem ') + (EL.slice(0, i + 1).filter(function (q) { return q.s === r.s; }).length); return n; });
  if (NH) lista.unshift('Protagonista');
  return {
    lista: lista,
    escolhido: function () { return idx; },
    retrato: retrato,
    escolhe: function (i) { idx = Math.max(0, Math.min(TOT - 1, i)); localStorage.setItem('grv_avatar3', idx); monta(idx); },
    // x, y (chão), z, ya (para onde o corpo olha), vel (m/s), vis
    quadro: function (dt, x, y, z, ya, vel, vis) {
      var H_ = usaHeroi(); g.visible = !!vis && !H_; gh.visible = !!vis && !!H_; if (!vis) { yaAnt = null; return; }
      mix += ((vel > .25 ? 1 : 0) - mix) * Math.min(1, dt * 7); t += dt;
      var v = Math.max(.9, vel); fase += v * dt / passada(v); locomove(pA, fase, v); endireita(pA); balanca(pA); inclina(pA, ya, vel, dt);
      MV.pega(pT, 'parado1', t, true); MV.junta(pP, MV.P.neutro, pT, .5, MV.BRACOS); pP.x = pP.z = 0; endireita(pP); bracosSoltos(pP); trocaPeso(pP, dt);
      MV.junta(pF, pP, pA, mix); MV.olha(pF, olhar(ya, dt)); MV.aplica(M, sx, pF);
      if (H_) { HE.deriva(M, MH, dt); mh.position.set(x, y + .03, z); mh.rotation.set(0, ya, 0); return; }
      if (!m) return;
      ip.setXYZW(0, x, y + .03, z, 0); ir.setXYZW(0, Math.sin(ya), Math.cos(ya), 1, 0); ip.needsUpdate = ir.needsUpdate = true;
    }
  };
};
