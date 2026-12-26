/* Pênaltis no Vieirão: a pessoa bate pelo Cerâmica e defende as cobranças de um time genérico. Cinco para cada lado e, se empatar, alternadas.
   Vem do jogo de pênaltis da Arena. Tudo roda num grupo (g) posto no gol do Estádio do Cerâmica: +x aponta para o gol, y = 0 é o gramado, a linha do gol fica em x = 52,5 (50 m do centro do campo)
   e a marca do pênalti em x = 41,5. Quem decide é a física (penalti-fisica.js): a bola entra, bate na trave ou no corpo do goleiro. A cidade continua a desenhar e a aplicar os efeitos;
   este módulo só muda a câmera, os bonecos, a bola, a rede e a interface. Os bonecos vêm do motor da Arena, isolado em window.PENJ (penalti-motor.js), sem tocar no gente.js da cidade. */
window.CriarPenalti = function (C) {
  'use strict';
  var T = C.T, $ = function (s) { return document.querySelector(s); }, V = function (x, y, z) { return new T.Vector3(x, y, z); }, lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, sv = function (v) { v = lim(v, 0, 1); return v * v * (3 - 2 * v); }, R = Math.random;
  var celular = C.celular, calmo = C.calmo, ren = C.ren, cena = C.cena, cam = C.cam, CLC = C.CL, toque = matchMedia('(pointer:coarse)').matches;
  var GE, g, MV, FI = window.CriarFisicaPen(), G = 52.5, PX = 41.5, RB = .11, retrato = function () { return innerHeight > innerWidth; }, aberto = false, pronto = false, hit = { value: new T.Vector4(0, 0, 0, -1) }, escP = { value: 900 }, LUZ = { value: 1 }, tU = { value: 0 }, gInv = new T.Matrix4(), canvas = C.canvas;
  // ---- atores
  var sombraM, W = new T.Matrix4(), p3 = V(0, 0, 0), um = V(1, 1, 1), QY = new T.Quaternion(), EY = V(0, 1, 0);
  // id: jogador realista de modelos/real.js (scripts/real.py), quando existe; senão a figura esculpida de gente.js
  function ator(r, cab, id) { var M = GE.ossos(), re = GE.real && GE.real(id), sx = re ? id : 'h', ge = re ? re.at : GE.montar('h', ['cabeca', 'olho', 'sobr', 'bracos', 'camisa', 'pernas', 'calcao', 'meias', 'pes', cab].concat(r.bb ? ['barba'] : []), 0);
    if (re) { var tx = new T.TextureLoader().load('modelos/real-pen-' + id + (celular ? '-m' : '') + '.webp'); tx.anisotropy = 4; r = Object.assign({}, r, { pel: tx, escala: re.esc, luva: /^gol/.test(id) ? re.pulso - .02 : 0, manga: /^gol/.test(id) ? re.pulso - .05 : r.manga }); }
    var m = new T.Mesh(GE.geometria(ge), GE.material(Object.assign({ s: sx, alto: 0, luz: LUZ, ossos: M }, r))); m.frustumCulled = false; g.add(m); var s = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sombraM); s.renderOrder = -6; g.add(s); return { m: m, M: M, s: s, sx: sx, p: MV.nova(), boca: 0, ver: function (v) { m.visible = s.visible = v; } }; }
  function mundo(x, z, yaw) { return W.compose(p3.set(x, .018, z), QY.setFromAxisAngle(EY, yaw), um); }
  function sombra(a, larg) { MV.ponto(a.M, a.sx, 0, p3); a.s.position.set(p3.x, .026, p3.z); a.s.scale.set(larg || 1.1, 1, larg || 1.1); }
  var P = null;
  var A1, A2, A3, rel = 0;

  // ---- batedor: captura de um chute de verdade. t = tempo em relação ao toque na bola
  var CHU = ['chute1', 'chute2', 'chute3'], ANTES = 1.18;
  function batedor(a, t, c) {
    var n = CHU[c ? c.clipe : 0], C = MV.C[n], yA = Math.atan2(G - PX, c && c.alvo ? c.alvo.z : 0), yaw = Math.PI / 2 + (yA - Math.PI / 2) * (.25 + .75 * sv((t + .34) / .24)), p = a.p, fim = c && c.r, tt = t - .85, vx = 0; a.boca = 0;
    MV.pega(A1, n, C.c + t); if (t < -ANTES + .42) { /* espera: de frente para o gol, ereto, pernas afastadas e braços soltos */ MV.pega(A3, n, C.c - ANTES); MV.junta(A2, P.firme, P.neutro, .06 + .06 * Math.sin(rel * 1.9)); MV.olha(A2, .05 * Math.sin(rel * .7)); A2.x = A3.x; A2.z = A3.z; MV.junta(p, A2, A1, t < -ANTES ? 0 : sv((t + ANTES) / .42)); } else MV.junta(p, A1, A1, 0);
    p.x *= 1 - .62 * (1 - sv((t + ANTES) / .85));      // sai quase atrás da bola e abre a corrida aos poucos
    if (!fim || tt <= 0) { a.fase = 0; a.v = 0; a.px = undefined; MV.aplica(a.M, a.sx, p, mundo(PX, 0, yaw)); sombra(a); return; }
    // reação: corre para o abraço ou lamenta
    var k = sv(tt / .55); if (a.px === undefined) { MV.ponto(a.M, a.sx, 0, p3); a.px = p3.x; a.pz = p3.z; a.yaw = yaw; a.ult = t; } var dt = Math.min(.05, Math.max(0, t - a.ult)); a.ult = t;
    if (fim === 'gol') { a.v += (4.3 - a.v) * Math.min(1, dt * 2.6); var al = (a.lado || 1) * 2.25 + Math.PI / 2; a.yaw += Math.atan2(Math.sin(al - a.yaw), Math.cos(al - a.yaw)) * Math.min(1, dt * 3.2); a.px += Math.sin(a.yaw) * a.v * dt; a.pz += Math.cos(a.yaw) * a.v * dt; a.fase += a.v * dt / MV.passada(a.v); MV.locomove(A2, a.fase, Math.max(1, a.v)); MV.junta(A2, A2, tt > 1.5 ? P.viva : P.abre, .88 * sv((tt - .25) / .5), MV.BRACOS); a.boca = 1; }
    else { MV.pega(A2, 'triste', tt * 1.2, true); A2.x *= .3; A2.z *= .3; MV.junta(A2, A2, P.cabeca, .9 * sv((tt - .1) / .4) * (1 - sv((tt - 2.2) / .6)), MV.TRONCO); }
    p.x = p.z = 0; MV.junta(p, p, A2, k); MV.aplica(a.M, a.sx, p, mundo(a.px, a.pz, a.yaw)); sombra(a);
  }

  // ---- goleiro. Espaço próprio: +x = esquerda dele = +z do campo; +z = para a frente
  var GX = G - .30, H0 = V(0, 0, 0), H1 = V(0, 0, 0), tM;
  function novoGol(a) { a.g = { z: 0, vz: 0, alt: 0, va: 0, s: null, hz: 0 }; a.cap = null; }
  // manda saltar: alvo (z, y) e daqui a quanto tempo a bola chega
  function salta(a, z, y, em) {
    var q = a.g, dz = z - q.z, lado = dz < 0 ? -1 : 1, meio = Math.abs(dz) < .62, s = q.s = { z: z, y: y, lado: lado, meio: meio, t: 0, carga: lim(em * .34, .06, .15), em: Math.max(.16, em), no: false, pousou: 0 };
    if (!meio) { tM = tM || GE.ossos(); var v = MV.nova(); if (lado < 0) MV.espelha(v, P.voo); else MV.junta(v, P.voo, P.voo, 0); MV.aplica(tM, a.sx, v, null, 1); MV.ponto(tM, a.sx, 13, H0); MV.ponto(tM, a.sx, 14, H1); s.hx = (H0.x + H1.x) / 2 * 1.04; s.hy = (H0.y + H1.y) / 2 - 1; }
    else s.tipo = y < .62 ? 'joelho' : y > 1.72 ? 'cima' : 'peito';
  }
  function goleiro(a, dt, bola_, c) {
    var q = a.g, s = q.s, p = a.p, alt, fim = c && c.r, com = fim && fim !== 'gol'; a.boca = 0;
    var perto_ = c && !c.r ? sv((tf + .75) / .5) : 0, b = .5 + .5 * Math.sin(rel * 6.4), pulo_ = 0; MV.junta(A1, P.base, P.alto, (b * .8) * (1 - perto_ * .8)); if (perto_ < 1) MV.junta(A1, P.guarda, A1, perto_);
    if (!s) { q.z += (q.hz - q.z) * Math.min(1, dt * 5); MV.junta(p, A1, A1, 0); p.x = Math.sin(rel * 3.2) * .09 * (1 - perto_ * .6); p.z = 0; p.h = pulo_; MV.aplica(a.M, a.sx, p, mundo(GX, q.z, -Math.PI / 2)); sombra(a); return capsulas(a, dt); }
    s.t += dt; var u = s.t, k1 = sv(u / s.carga), e = function (n) { return s.lado < 0 ? MV.espelha(A3, P[n]) : P[n]; };
    if (s.meio) { var kk = sv(u / Math.max(.12, s.em * .75)), volta = sv((u - s.em - .9) / .5); MV.junta(p, A1, P[s.tipo], kk * (1 - volta)); p.x = (s.z - q.z) * kk; p.z = 0; MV.aplica(a.M, a.sx, p, mundo(GX, q.z, -Math.PI / 2)); if (s.tipo === 'cima') { var ya = Math.max(0, s.y - 2.12) * 1.0 + .10, f = lim((u - s.em * .25) / (s.em * 1.5), 0, 1); MV.aplica(a.M, a.sx, p, mundo(GX, q.z, -Math.PI / 2), p.alt + 4 * ya * f * (1 - f)); } }
    else {
      if (u < s.carga) { MV.junta(p, A1, e('carga'), k1); p.x = .16 * s.lado * k1; p.z = 0; MV.aplica(a.M, a.sx, p, mundo(GX, q.z, -Math.PI / 2)); q.alt = p.alt; q.x = p.x; }
      else {
        if (!s.no) { s.no = true; var tv = Math.max(.10, s.em - s.carga), nx = (s.z - q.z) - s.hx - q.x, ny = Math.max(.20, s.y - s.hy) - q.alt; q.vz = lim(nx / tv, -5.4, 5.4); if (Math.sign(q.vz) !== s.lado) q.vz = s.lado * .6; q.va = lim(ny / tv + 4.9 * tv, -2.2, 3.5); s.p0 = MV.nova(); MV.junta(s.p0, p, p, 0); }
        var w = u - s.carga, kv; if (!s.pousou) { q.va -= 9.81 * dt; q.alt += q.va * dt; if (u > s.em) q.vz *= Math.exp(-dt * 2.6); q.x += q.vz * dt; if (Math.abs(q.z + q.x) > 2.15) { q.vz *= Math.exp(-dt * 30); } if (q.alt < .235 && q.va < 0) { q.alt = .235; s.pousou = u; s.baque = Math.min(1, -q.va / 3.5); } } else { q.vz *= Math.exp(-dt * 5.5); q.x += q.vz * dt; q.alt = .235 - .05 * sv((u - s.pousou) / .2) + .05 * s.baque * Math.sin(Math.min(1, (u - s.pousou) / .22) * Math.PI); }
        if (w < .10) MV.junta(p, s.p0, e('impulso'), sv(w / .10)); else { MV.junta(p, P.base, e('impulso'), 1); kv = sv((w - .10) / Math.max(.10, s.em - s.carga - .06)); MV.junta(p, p, e('voo'), kv); } if (s.pousou) MV.junta(p, p, e('chao'), sv((u - s.pousou) / .30));
        var lev = s.pousou ? sv((u - s.pousou - (com ? .75 : 2.6)) / .75) : 0; p.x = q.x; p.z = 0; alt = q.alt; if (lev > 0) { MV.junta(A2, P.joelho, com ? P.viva : P.alto, sv((lev - .35) / .65)); A2.x = q.x; MV.junta(p, p, A2, sv(lev / .45)); p.x = q.x; if (lev > .42) alt = undefined; else { MV.aplica(a.M, a.sx, A2, null); alt = q.alt + (A2.alt - q.alt) * sv(lev / .42); } if (com && lev > .7) a.boca = 1; }
        p.alt = alt === undefined ? .9 : alt; if (lev === 0) maos(a, p, s, bola_, u); MV.aplica(a.M, a.sx, p, mundo(GX, q.z, -Math.PI / 2), alt); sombra(a, 1.5); return capsulas(a, dt);
      }
    }
    if (s.meio) { p.alt = p.alt || .8; maos(a, p, s, bola_, u); MV.aplica(a.M, a.sx, p, mundo(GX, q.z, -Math.PI / 2), p.alt); }
    sombra(a, 1.3); return capsulas(a, dt);
  }
  // as mãos procuram a bola nos últimos instantes
  var alvoM = V(0, 0, 0); function maos(a, p, s, b, u) { var f = sv((u - s.em + .26) / .16) * (1 - sv((u - s.em - .10) / .25)); if (b && b.preso) f = 1; if (f <= 0) return; var bz, by, bx; if (b && b.t > 0 && b.x > G - 3.5 && b.x < G + .2) { bz = b.z; by = b.y; bx = b.x; } else { bz = s.z; by = s.y; bx = GX - .25; } for (var k = 0; k < 2; k++) { alvoM.set(bz - a.g.z + (k ? .07 : -.07) * (s.meio ? 1 : .3), by + (s.meio ? 0 : (k ? -.05 : .05)), Math.max(.05, GX - bx)); MV.alcanca(p, a.sx, k, alvoM, f * .92); } }
  // cápsulas do corpo para a física, com a velocidade de cada parte
  var SEG = [[9, 13, .07, .18, 0, 11], [10, 14, .07, .18, 0, 12], [0, 2, .185, .14, 0], [3, 5, .095, .22, 0], [4, 6, .095, .22, 0], [5, 7, .072, .28, 0], [6, 8, .072, .28, 0]], cA = V(0, 0, 0), cB = V(0, 0, 0);
  function capsulas(a, dt) {
    var L = [], an = a.cap, i; function poe(x, y, r, e, mao) { var c = { ax: x.x, ay: x.y, az: x.z, bx: y.x, by: y.y, bz: y.z, r: r, e: e, mao: mao, vx: 0, vy: 0, vz: 0 }, o = an && an[L.length]; if (o && dt > 1e-4) { c.vx = lim((c.ax + c.bx - o.ax - o.bx) / 2 / dt, -12, 12); c.vy = lim((c.ay + c.by - o.ay - o.by) / 2 / dt, -12, 12); c.vz = lim((c.az + c.bz - o.az - o.bz) / 2 / dt, -12, 12); } L.push(c); }
    for (i = 0; i < 2; i++) { MV.ponto(a.M, a.sx, 13 + i, cA); var j = MV.J[a.sx][13 + i], cot = MV.J[a.sx][11 + i]; MV.ponto(a.M, a.sx, 13 + i, cB, (j.x - cot.x) * .42, (j.y - cot.y) * .42, (j.z - cot.z) * .42); poe(cA, cB, .085, .20, true); }
    SEG.forEach(function (s) { if (s[5]) { MV.ponto(a.M, a.sx, s[0], cA); MV.ponto(a.M, a.sx, s[5], cB); poe(cA, cB, .075, s[3]); MV.ponto(a.M, a.sx, s[5], cA); MV.ponto(a.M, a.sx, s[1], cB); poe(cA, cB, s[2], s[3]); } else { MV.ponto(a.M, a.sx, s[0], cA); MV.ponto(a.M, a.sx, s[1], cB); poe(cA, cB, s[2], s[3]); } }); MV.ponto(a.M, a.sx, 2, cA, 0, .13, .01); poe(cA, cA, .125, .3); for (i = 7; i < 9; i++) { MV.ponto(a.M, a.sx, i, cA); MV.ponto(a.M, a.sx, i, cB, 0, -.04, .15); poe(cA, cB, .055, .3); }
    a.cap = L; return L;
  }

  // ---- bola: malha, rastro e previsão
  var bola, bsom, B = FI.nova(PX, 0), giro = new T.Quaternion(), ga = V(0, 0, 0), gq = new T.Quaternion(), rastro, RN = 18, rp = [], linha, LN = 26;
  function criaBola() {
    bola = new T.Mesh(new T.SphereGeometry(.112, 32, 22), new T.ShaderMaterial({ uniforms: CLC.uni({}), vertexShader: 'varying vec3 o,n;void main(){o=normalize(position);n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float dia;varying vec3 o,n;void main(){float p=1.618034;vec3 q=abs(normalize(o)),v=normalize(vec3(0.,1.,p));float a=dot(q,v.xyz),b=dot(q,v.yzx),c=dot(q,v.zxy),m=max(a,max(b,c)),s=a+b+c-m-min(a,min(b,c)),w=fwidth(m),pt=smoothstep(.925-w,.925+w,m),co=(1.-smoothstep(.004,.012,m-s))*(1.-pt);vec3 k=mix(vec3(.95),vec3(.06,.08,.12),pt);k=mix(k,vec3(.55),co*.8);float l=.46+.42*max(0.,dot(n,normalize(vec3(-.4,.85,.3))))+.16*n.y;gl_FragColor=vec4(k*l*mix(1.08,1.18,dia),1.);}', extensions: { derivatives: true } })); g.add(bola); bsom = new T.Mesh(new T.PlaneGeometry(.42, .42).rotateX(-Math.PI / 2), sombraM); bsom.renderOrder = -6; g.add(bsom);
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(RN * 6), 3)); ge.setAttribute('a', new T.BufferAttribute(new Float32Array(RN * 2), 1)); var ix = []; for (var i = 1; i < RN; i++) { var k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); ge.attributes.a.array[k] = ge.attributes.a.array[k + 1] = 1 - i / (RN - 1); } ge.attributes.a.array[0] = ge.attributes.a.array[1] = 1; ge.setIndex(ix);
    rastro = new T.Mesh(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'attribute float a;varying float k;void main(){k=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;void main(){gl_FragColor=vec4(1.,1.,1.,k*k*.34);}' })); rastro.frustumCulled = false; rastro.renderOrder = 8; g.add(rastro);
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(LN * 3), 3)); linha = new T.Points(lg, new T.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { e: escP, c: { value: new T.Color('#ffd23c') } }, vertexShader: 'uniform float e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(.075*e/-v.z,3.,16.);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(c,.85*smoothstep(1.,.7,r));}' })); linha.frustumCulled = false; linha.renderOrder = 12; linha.visible = false; g.add(linha);
  }
  function mostraBola(dt) {
    bola.position.set(B.x, B.y, B.z); ga.set(B.wx, B.wy, B.wz); var l = ga.length(); if (l > .01 && dt) { gq.setFromAxisAngle(ga.divideScalar(l), l * dt); giro.premultiply(gq); bola.quaternion.copy(giro); } bsom.position.set(B.x, .028, B.z); var s = 1 + B.y * .6; bsom.scale.set(s, 1, s);
    rp.unshift([B.x, B.y, B.z]); if (rp.length > RN) rp.length = RN; var v = Math.hypot(B.vx, B.vy, B.vz), a = rastro.geometry.attributes.position; rastro.visible = v > 9 && B.t > 0 && rp.length > 3; if (rastro.visible) { for (var i = 0; i < RN; i++) { var q = rp[Math.min(i, rp.length - 1)], w = .075 * (1 - i / RN); a.setXYZ(i * 2, q[0], q[1] + w, q[2]); a.setXYZ(i * 2 + 1, q[0], q[1] - w, q[2]); } a.needsUpdate = true; }
  }
  function tracaLinha() { var b = FI.nova(PX, 0), a = linha.geometry.attributes.position, i = 0, n = 0; FI.mira(b, mira.z, mira.y, 26, 0, 0); while (n < 400 && b.x < G - .05) { if (n % 5 === 0 && i < LN) a.setXYZ(i++, b.x, b.y, b.z); FI.passo(b); n++; } for (; i < LN; i++) a.setXYZ(i, b.x, b.y, b.z); a.needsUpdate = true; }

  // ---- som: torcida, apito, chute e trave, feitos na hora
  var S = null, mudo = false; function liga() { if (S) { S.C.resume(); return; } var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; var C = new AC(), b = C.createBuffer(2, C.sampleRate * 6, C.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch), l = 0; for (var i = 0; i < d.length; i++) { l = l * .97 + (R() * 2 - 1) * .03; d[i] = l * 9 * (.75 + .25 * Math.sin(i / C.sampleRate * 2.1 + ch)); } } var s = C.createBufferSource(), f = C.createBiquadFilter(), gg = C.createGain(), m = C.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; gg.gain.value = .12; m.gain.value = mudo ? 0 : 1; s.connect(f); f.connect(gg); gg.connect(m); m.connect(C.destination); s.start(); S = { C: C, g: gg, m: m }; }
  function povo(v, r) { if (S) S.g.gain.setTargetAtTime(v, S.C.currentTime, r || .12); }
  function bate(f0, f1, dur, vol, tipo) { if (!S) return; var C = S.C, t = C.currentTime, o = C.createOscillator(), a = C.createGain(); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(a); a.connect(S.m); o.start(t); o.stop(t + dur); }
  function apito() { bate(2350, 2250, .38, .10, 'square'); } $('#pn-som').onclick = function () { mudo = !mudo; liga(); if (S) S.m.gain.setTargetAtTime(mudo ? 0 : 1, S.C.currentTime, .05); this.textContent = mudo ? 'Som desligado' : 'Som ligado'; this.setAttribute('aria-pressed', String(!mudo)); };

  // ---- disputa
  var fase = 'inativo', tf = 0, D, batG, batF, golG, golF, mira = { z: 0, y: 1.1, ok: false }, segura = false, anel = 0, cob = null, ritmo = 1, tremor = 0, alegria = 0, toque = matchMedia('(pointer:coarse)').matches, sujo = 0;
  function novo() { D = { g: [], f: [], vez: 'g' }; liga(); $('#pn-caixa').hidden = true; $('#pn-placar').hidden = false; povo(.14); prepara(true); }
  function conta(l) { return l.filter(Boolean).length; }
  function placar() { var n = Math.max(5, D.g.length, D.f.length); [['#pn-bg', D.g, 'g'], ['#pn-bf', D.f, 'f']].forEach(function (k) { var h = ''; for (var i = Math.max(0, n - 5); i < n; i++) h += '<i class="' + (i < k[1].length ? k[1][i] ? 'g' : 'e' : i === k[1].length && D.vez === k[2] && (fase === 'mira' || fase === 'defende') ? 'v' : '') + '"></i>'; $(k[0]).innerHTML = h; }); $('#pn-pt').textContent = conta(D.g) + ' × ' + conta(D.f); }
  function dica(t) { var e = $('#pn-dica'); e.textContent = t; e.hidden = !t; }
  function eu() { return D.vez === 'g'; } function bat() { return eu() ? batG : batF; } function gol() { return eu() ? golF : golG; }
  function rodada() { return Math.min(8, D.g.length); }
  function prepara(corta) {
    B = FI.nova(PX, 0); rp = []; ritmo = 1; cob = { clipe: Math.floor(R() * 3), r: '' }; segura = false; anel = 0; mira.ok = false; mira.z = 0; mira.y = 1.1; alegria = 0; hit.value.w = -1; linha.visible = false;
    var m = eu(); fase = m ? 'mira' : 'defende'; tf = m ? -9 : -ANTES - .95; batG.ver(m); golF.ver(m); batF.ver(!m); golG.ver(!m); novoGol(gol()); gol().ult = 0; placar(); bat().lado = R() < .5 ? 1 : -1;
    if (m) dica(D.g.length ? toque ? 'Segure, mire e solte com o anel na bolinha' : 'Segure o clique, mire e solte com o anel na bolinha' : toque ? 'Segure o dedo no gol, mire e solte quando o anel encostar na bolinha' : 'Segure o clique no gol, mire e solte quando o anel encostar na bolinha');
    else { dica(D.f.length ? 'Toque onde a bola vai' : 'Depois do chute, toque onde a bola vai'); var f = R(), z = (R() < .5 ? -1 : 1) * (f < .12 ? R() * .6 : 1.5 + R() * 1.75), y = R() < .6 ? .16 + R() * .75 : .95 + R() * 1.05; if (R() < .07) z = Math.sign(z) * 3.95; cob.alvo = { z: z, y: y }; cob.vel = 22.5 + R() * 3 + rodada() * .35; }
    camera(0, corta !== false);
  }
  // tempo do anel: 2,3 vezes o alvo até sumir; o ponto certo é quando vale 1
  function volta() { return Math.max(.78, 1.16 - rodada() * .045); } function raio() { return 2.3 - 2.0 * (anel % 1); }
  function solta() {
    if (fase !== 'mira' || !segura) return; segura = false; linha.visible = false; var r = raio(), e = Math.abs(r - 1), n = function () { return R() + R() + R() - 1.5; }, nota = e < .17 ? 2 : e < .48 ? 1 : 0, cedo = r > 1, d = nota === 2 ? .07 : nota ? .26 : .55, z = mira.z + n() * d * 2, y = mira.y + n() * d * 1.5 + (nota === 0 && !cedo ? .35 + R() * .7 : 0); cob.alvo = { z: z, y: Math.max(RB + .01, y) }; cob.vel = nota === 2 ? 27.5 : nota ? 24.5 : cedo ? 18.5 : 27; cob.nota = nota;
    var t = $('#pn-nota'); t.textContent = nota === 2 ? 'No ponto' : nota ? 'Bom' : cedo ? 'Cedo demais' : 'Tarde demais'; t.className = 'n' + nota; void t.offsetWidth; t.classList.add('on');
    planeja(); fase = 'corre'; tf = -ANTES - .02; dica(''); apito(); povo(.24, .4);
  }
  // goleiro do outro time: lê o corpo do batedor e aposta num lado pouco antes do chute
  function planeja() { var c = cob, acerta = R() < (c.nota === 0 ? .80 : c.nota === 1 ? .52 : .46) + rodada() * .012, z = c.alvo.z, lado = Math.abs(z) < .7 ? 0 : Math.sign(z); c.aposta = { certo: acerta, z: acerta ? z + (R() - .5) * .30 : lado ? -lado * (1.4 + R() * 1.5) : (R() < .5 ? -1 : 1) * (1.6 + R()), y: acerta ? c.alvo.y + (R() - .5) * .25 : .4 + R() * 1.0, em: -.10 + R() * .10 }; }
  function chuta() { B = FI.nova(PX, 0); var z = cob.alvo.z, w = -Math.sign(z) * Math.min(1, Math.abs(z) / 2) * (6 + R() * 14); FI.mira(B, z, cob.alvo.y, cob.vel, w, -cob.vel / .11 * (cob.alvo.y > .8 ? -.10 : .12)); cob.prev = FI.preve(B); cob.foi = true; bate(150, 52, .13, .95); if (navigator.vibrate && toque) try { navigator.vibrate(12); } catch (e) { /* sem vibração */ } if (!eu()) ritmo = Math.min(.66, .40 + rodada() * .035); }
  function defende(z, y) {
    if (fase !== 'defende' || !golG.g || golG.g.s) return; z = lim(z, -3.5, 3.5); y = lim(y, .12, 2.4); var em; if (cob.foi) { if (!cob.prev || B.x > G - .6) return; em = cob.prev.t - B.t; var d = Math.hypot(z - cob.prev.z, (y - cob.prev.y) * .8); if (d < 1.05) { var k = d < .6 ? .95 : .75; z += (cob.prev.z - z) * k; y += (cob.prev.y - y) * k; } } else if (tf > -.45) em = -tf + .46; else return; salta(golG, z, y, Math.max(.14, em)); dica('');
  }
  function eventos() {
    while (B.ev.length) { var e = B.ev.shift(); if (e.n === 'trave') { bate(760, 250, .55, .40, 'triangle'); bate(1510, 900, .3, .12, 'sine'); tremor = .5; cob.trave = true; } else if (e.n === 'rede') { if (!cob.rede) { cob.rede = 1; hit.value.set(G + 1.1, e.y, e.z, 0); bate(420, 120, .16, .16, 'triangle'); } } else if (e.n === 'mao' || e.n === 'corpo') { if (!cob.mao) { cob.mao = 1; bate(190, 62, .15, .6); tremor = .35; ritmo = Math.min(ritmo, .45); cob.lento = .30; var s = gol().g.s; if (s && s.meio && e.f > 5 && B.y > .25 && e.n === 'mao') { B.preso = true; } } } else if (e.n === 'gol') decide('gol'); else if (e.n === 'quique' && e.f > 2) bate(120, 60, .08, .10); else if (e.n === 'placa') bate(140, 70, .12, .22); }
  }
  function decide(r) {
    if (cob.r) return; cob.r = r; var g_ = r === 'gol', m = eu(); D[D.vez].push(g_); fase = 'depois'; cob.fim = tf; var t = $('#pn-grito'); t.textContent = { gol: 'GOL!', defesa: m ? 'PEGOU!' : 'DEFENDEU!', trave: 'NA TRAVE!', fora: 'PRA FORA!' }[r]; t.className = g_ === m ? 'bom' : 'ruim'; void t.offsetWidth; t.classList.add('on'); dica(''); placar();
    if (g_) { ritmo = Math.min(ritmo, .5); cob.lento = .26; tremor = .3; } if (g_ === m) { povo(.8); alegria = 1; if (g_) confete(1); if (navigator.vibrate && toque) try { navigator.vibrate([30, 40, 60]); } catch (e) { /* sem vibração */ } } else povo(.06, .3);
  }
  function acabou() { var a = D.g.length, b = D.f.length, x = conta(D.g), y = conta(D.f); if (a <= 5 && b <= 5) { if (x > y + (5 - b) || y > x + (5 - a)) return true; return a === 5 && b === 5 && x !== y; } return a === b && x !== y; }
  function segue() { $('#pn-grito').classList.remove('on'); $('#pn-nota').classList.remove('on'); povo(.14, .5); if (acabou()) return fim(); D.vez = eu() ? 'f' : 'g'; prepara(); }
  function fim() { fase = 'fim'; dica(''); var x = conta(D.g), y = conta(D.f), v = x > y, rec = 0; try { rec = +localStorage.getItem('penalti-seq-cer') || 0; rec = v ? rec + 1 : 0; localStorage.setItem('penalti-seq-cer', rec); } catch (e) { /* sem armazenamento */ } if (v) { confete(2); alegria = 1; povo(.7); } else alegria = 0;
    var c = $('#pn-caixa'); c.innerHTML = '<h1>' + (v ? 'Deu Cerâmica!' : 'Não foi hoje') + '</h1><p>' + x + ' a ' + y + ' nos pênaltis.' + (v && rec > 1 ? ' São ' + rec + ' vitórias seguidas.' : '') + '</p><div class="bt"><button data-a="de-novo">Jogar de novo</button><button class="l" data-a="sair">Sair</button></div>'; c.hidden = false; c.querySelector('button').focus({ preventScroll: true }); }
  function inicio() { fase = 'inicio'; var c = $('#pn-caixa'); c.innerHTML = '<h1>Pênaltis<br>no Vieirão</h1><p><b>Para bater:</b> segure no canto que você quer e solte quando o anel encostar na bolinha.</p><p><b>Para defender:</b> depois do chute, toque onde a bola vai.</p><div class="bt"><button data-a="de-novo">Começar</button><button class="l" data-a="sair">Sair</button></div><small>Você joga pelo Cerâmica. O time de fora é inventado.</small>'; c.hidden = false; c.querySelector('button').focus({ preventScroll: true }); }
  $('#pn-caixa').onclick = function (e) { var b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'sair') return sair(); novo(); };

  // ---- entrada
  var ray = new T.Raycaster(), p2 = new T.Vector2(), alvo = V(0, 0, 0), plano = new T.Plane(V(1, 0, 0), -G), rayL = new T.Ray();
  function aponta(e) { var y = e.clientY - (e.pointerType === 'touch' && eu() ? 54 : 0); p2.set(e.clientX / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(p2, cam); rayL.copy(ray.ray).applyMatrix4(gInv); if (!rayL.intersectPlane(plano, alvo)) return; mira.z = lim(alvo.z, -4.4, 4.4); mira.y = lim(alvo.y, RB + .01, 3.1); mira.ok = true; sujo = 1; }
  function pega_() { segura = true; anel = 0; mira.ok = true; linha.visible = true; sujo = 1; $('#pn-nota').classList.remove('on'); }
  canvas.addEventListener('pointermove', function (e) { if (aberto && D && (fase === 'mira' || fase === 'defende')) aponta(e); });
  canvas.addEventListener('pointerdown', function (e) { if (!aberto || !D) return; if (fase === 'depois') { if (tf > cob.fim + .9) segue(); return; } if (fase === 'mira') { aponta(e); pega_(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } } else if (fase === 'defende') { aponta(e); defende(mira.z, mira.y); } });
  canvas.addEventListener('pointerup', function () { if (aberto) solta(); }); canvas.addEventListener('pointercancel', function () { segura = false; linha.visible = false; }); canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  var tec = {}; addEventListener('keydown', function (e) { if (!aberto) return; if (e.key === 'Escape') { sair(); return; } if (!$('#pn-caixa').hidden) return; if (/^Arrow/.test(e.key)) { tec[e.key] = 1; e.preventDefault(); } if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; if (fase === 'mira') pega_(); else if (fase === 'defende') defende(mira.z, mira.y); else if (fase === 'depois' && tf > cob.fim + .9) segue(); } }); addEventListener('keyup', function (e) { if (!aberto) return; delete tec[e.key]; if (e.code === 'Space') solta(); });

  // ---- câmera
  var cp = V(0, 9, 0), ca = V(0, 8, 0), de = V(0, 0, 0), da = V(0, 0, 0), bp = V(0, 0, 0);
  function camera(dt, ja) {
    var f, larg, dist, vel = 4.2, r = retrato(); de.set(PX - (r ? 11 : 15), r ? 4 : 4.4, 0); da.set(G, r ? .2 : -.45, 0); dist = G - de.x; larg = r ? 9.3 : 10.4 * cam.aspect;
    if (cob && cob.foi) { var k_ = sv(B.t / .55); de.x += (r ? 4 : 5) * k_; de.y -= .35 * k_; da.y += .4 * k_; da.z += lim(B.z, -3.5, 3.5) * .30 * k_; larg -= .6 * k_; vel = 3; }
    if (fase === 'inicio' || fase === 'inativo') { var a = rel * .12; de.set(PX - 9 + Math.sin(a) * 5, 4.6, Math.cos(a) * 8); da.set(G, 1.3, 0); larg = 26; dist = 24; }
    f = 2 * Math.atan(larg / 2 / dist / cam.aspect) * 180 / Math.PI; f = lim(f, 19, 72); var k = ja || calmo ? 1 : 1 - Math.exp(-dt * vel); cp.lerp(de, k); ca.lerp(da, k); cam.position.copy(cp); if (tremor > .01 && !calmo) { cam.position.y += Math.sin(rel * 71) * .035 * tremor; cam.position.z += Math.sin(rel * 57) * .03 * tremor; tremor *= Math.exp(-dt * 6); } cam.fov += (f - cam.fov) * k;
    var ol = window.PEN && window.PEN.olho; if (ol) { cam.position.set(ol[0], ol[1], ol[2]); ca.set(ol[3], ol[4], ol[5]); cam.fov = ol[6]; }   // gancho de teste: câmera livre no espaço do gol
    g.localToWorld(cam.position); g.localToWorld(bp.copy(ca)); cam.lookAt(bp); cam.updateMatrixWorld(); g.localToWorld(C.ctl.target.set(G, 1, 0));
  }

  // ---- laço
  var resto = 0, mEl = $('#pn-mira'), aEl = $('#pn-anel');
  function noEcra(el, y, z, esc) { bp.set(G, y, z); g.localToWorld(bp).project(cam); el.style.transform = 'translate(' + ((bp.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - bp.y) / 2 * innerHeight).toFixed(1) + 'px) scale(' + (esc || 1).toFixed(3) + ')'; }
  function simula(dt) {
    var a = tf, gk = gol(); tf += dt; if (fase === 'corre' || fase === 'defende') { if (!eu() && a < -ANTES - .5 && tf >= -ANTES - .5) apito(); if (a < 0 && tf >= 0 && !cob.foi) chuta(); if (eu() && cob.aposta && !gk.g.s && tf >= cob.aposta.em) { var ch = cob.foi && cob.prev ? cob.prev.t - B.t : 11 / cob.vel - tf; salta(gk, cob.aposta.z, cob.aposta.y, ch); } }
    batedor(bat(), tf, cob); var an = gk.cap, cp_ = goleiro(gk, dt, B, cob); if (!cob.foi) { mostraBola(0); return; }
    if (B.preso) { MV.ponto(gk.M, gk.sx, 13, cA); MV.ponto(gk.M, gk.sx, 14, cB); B.x = (cA.x + cB.x) / 2 - .10; B.y = (cA.y + cB.y) / 2 + .02; B.z = (cA.z + cB.z) / 2; B.vx = B.vy = B.vz = 0; }
    resto += dt; var n = Math.floor(resto / FI.DT), L = B.x > G - 4 ? cp_ : null, i, j, M_ = []; resto -= n * FI.DT; for (i = 0; i < n; i++) { if (L && an) { var k = (i + 1) / n; for (j = 0; j < L.length; j++) { var p = an[j], q_ = L[j], m = M_[j] || (M_[j] = { r: q_.r, e: q_.e, mao: q_.mao, vx: q_.vx, vy: q_.vy, vz: q_.vz }); m.ax = p.ax + (q_.ax - p.ax) * k; m.ay = p.ay + (q_.ay - p.ay) * k; m.az = p.az + (q_.az - p.az) * k; m.bx = p.bx + (q_.bx - p.bx) * k; m.by = p.by + (q_.by - p.by) * k; m.bz = p.bz + (q_.bz - p.bz) * k; } } FI.passo(B, L && an ? M_ : L); }
    eventos(); mostraBola(dt);
    if (!cob.r) { var par = Math.hypot(B.vx, B.vz), pas = cob.prev ? B.t > cob.prev.t + .12 : B.t > 1.2; if (B.preso) decide('defesa'); else if (B.x > G + .25 && !B.boca) decide(cob.trave ? 'trave' : cob.mao ? 'defesa' : 'fora'); else if (pas && (B.vx < -.2 || par < .6)) decide(cob.mao ? 'defesa' : cob.trave ? 'trave' : 'fora'); else if (B.t > 4) decide('fora'); }
  }
  function quadro(dt) {
    if (!aberto || !pronto) return; dt = Math.min(.05, dt); rel += dt; tU.value += dt; confeteQ(dt); trave.color.setScalar(.5 + .5 * CLC.U.dia.value); escP.value = innerHeight * ren.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
    if (fase === 'inicio' || fase === 'mira') { var sx = (tec.ArrowRight ? 1 : 0) - (tec.ArrowLeft ? 1 : 0), sy = (tec.ArrowUp ? 1 : 0) - (tec.ArrowDown ? 1 : 0); if (fase === 'mira' && (sx || sy)) { mira.z = lim(mira.z + sx * dt * 4.5, -4.4, 4.4); mira.y = lim(mira.y + sy * dt * 2.8, RB + .01, 3.1); mira.ok = true; sujo = 1; } if (segura) anel += dt / volta(); batedor(batG, -9, cob); if (!golF.g) novoGol(golF); goleiro(golF, dt, null, null); mostraBola(0); if (segura && sujo) { sujo = 0; tracaLinha(); } }
    else if (fase !== 'fim') {
      if (fase === 'defende' && !cob.foi && golG.g) { var iv = 1; if (tec.ArrowLeft || tec.ArrowRight || tec.ArrowUp || tec.ArrowDown) { mira.ok = true; mira.z = lim(mira.z + iv * ((tec.ArrowRight ? 1 : 0) - (tec.ArrowLeft ? 1 : 0)) * dt * 6, -3.4, 3.4); mira.y = lim(mira.y + ((tec.ArrowUp ? 1 : 0) - (tec.ArrowDown ? 1 : 0)) * dt * 3.4, .2, 2.3); } golG.g.hz = mira.ok ? lim(mira.z * .22, -.6, .6) : 0; }
      if (cob.lento > 0) cob.lento -= dt; else if (!(fase === 'defende' && cob.foi && cob.prev && B.t < cob.prev.t)) ritmo += (1 - ritmo) * Math.min(1, dt * 7); simula(dt * ritmo); if (fase === 'depois') { hit.value.w = cob.rede ? hit.value.w + dt : -1; if (tf > cob.fim + 2.5) segue(); } }
    else { tf += dt; batedor(bat(), tf, cob); goleiro(gol(), dt, B, cob); for (var i = 0; i < 4; i++) FI.passo(B); B.ev.length = 0; mostraBola(dt); }
    [batG, batF, golG, golF].forEach(function (a) { if (a.m.visible) a.m.material.uniforms.boca.value = a.boca; }); camera(dt);
    // mira e anel (para bater) ou ponto de chegada da bola (para defender)
    var m1 = fase === 'mira' && mira.ok, m2 = fase === 'defende' && cob.foi && cob.prev && !golG.g.s && B.t > cob.prev.t * .10 && B.t < cob.prev.t; mEl.classList.toggle('on', m1 || m2); mEl.classList.toggle('def', !!m2); aEl.classList.toggle('on', m1 && segura); if (m1) { noEcra(mEl, mira.y, mira.z); var r = raio(); noEcra(aEl, mira.y, mira.z, r); aEl.classList.toggle('ok', Math.abs(r - 1) < .17); } else if (m2) { noEcra(mEl, cob.prev.y, cob.prev.z, 2.1 - 1.1 * B.t / cob.prev.t); mEl.style.opacity = Math.min(1, B.t / cob.prev.t * 4); } if (!m2) mEl.style.opacity = '';
  }

  // ---- gol: traves, travessão e rede que balança (a rede é a do jogo da Arena; "hit" = ponto e tempo desde que a bola entrou)
  var trave = new T.MeshBasicMaterial({ color: 0xf2f5f7 });
  function criaGol() {
    function tubo(a, b, r) { var d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 8), trave); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(o); }
    var x = G, m = G + 1, f = G + 2, H = 2.44, Z = 3.66;
    [-Z, Z].forEach(function (z) { tubo(V(x, 0, z), V(x, H, z), .06); tubo(V(x, H, z), V(m, H, z), .03); tubo(V(f, 0, z), V(m, H, z), .025); }); tubo(V(x, H, -Z), V(x, H, Z), .06);
    var l = [], seg = function (a, b, k) { for (var i = 0; i < k; i++) { var p = i / k, q = (i + 1) / k; l.push(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q); } }, i, z, k;
    for (i = 0; i <= 56; i++) { z = -Z + 7.32 * i / 56; seg([x, H, z], [m, H, z], 3); seg([m, H, z], [f, 0, z], 14); } for (i = 0; i <= 20; i++) { k = i / 20; seg([m + k, H * (1 - k), -Z], [m + k, H * (1 - k), Z], 40); } for (i = 1; i < 8; i++) seg([x + i / 8, H, -Z], [x + i / 8, H, Z], 24);
    [-Z, Z].forEach(function (z) { for (i = 0; i <= 18; i++) { k = i / 18; seg([x, H * (1 - k), z], [m + k, H * (1 - k), z], 6); } for (i = 1; i < 13; i++) { k = i / 13; seg([x + k, H, z], [x + k * 2, 0, z], 8); } });
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(l), 3));
    var rede = new T.LineSegments(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hit: hit, t: tU, dia: CLC.U.dia }, vertexShader: 'uniform vec4 hit;uniform float t;varying float a;void main(){vec3 p=position;float fx=p.x;float solto=smoothstep(52.5,53.3,fx)*smoothstep(0.,.35,p.y)*(1.-smoothstep(3.3,3.66,abs(p.z))*.8);p.x+=(.10*sin(p.z*1.1+1.)*sin(p.y*1.5)+.018*sin(t*1.6+p.z*2.+p.y*3.))*solto;p.y-=.10*smoothstep(52.5,53.,fx)*(1.-smoothstep(53.,53.5,fx));' +
      'if(hit.w>=0.){float d=length(vec2(p.z-hit.z,(p.y-hit.y)*1.1)),w=hit.w;float b=smoothstep(0.,.09,w)*exp(-w*1.5)*(.72+.28*cos(w*13.));float on=exp(-d*d/.9)*.75+.22*exp(-d*.55)*sin(w*15.-d*4.)*exp(-w*1.1);p.x+=b*on*(.35+.65*solto);p.y+=b*on*.18*solto;}a=.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float dia;varying float a;void main(){gl_FragColor=vec4(mix(vec3(.80,.85,.90),vec3(1.),dia),a);}' })); rede.renderOrder = 4; rede.frustumCulled = false; g.add(rede);
  }

  // ---- confete: um jorro de papel verde, amarelo e branco no gol e na vitória
  var CN = 140, cfP, cfV = new Float32Array(CN * 3), cfL = 0;
  function criaConfete() {
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(CN * 3), 3)); ge.setAttribute('cor', new T.BufferAttribute(new Float32Array(CN * 3), 3));
    cfP = new T.Points(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { e: escP }, vertexShader: 'uniform float e;attribute vec3 cor;varying vec3 c;void main(){c=cor;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(.13*e/-v.z,2.,16.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}' })); cfP.frustumCulled = false; cfP.visible = false; cfP.renderOrder = 13; g.add(cfP);
  }
  function confete(n) {
    var P_ = cfP.geometry.attributes.position, K = cfP.geometry.attributes.cor, pal = [[.12, .75, .32], [1, .82, .12], [1, 1, 1]], i, c; for (i = 0; i < CN; i++) { P_.setXYZ(i, G - .5 + R(), 1.2 + R() * 1.2, (R() - .5) * 5); cfV[i * 3] = -(1 + R() * (n > 1 ? 9 : 5)); cfV[i * 3 + 1] = 3 + R() * (n > 1 ? 8 : 5); cfV[i * 3 + 2] = (R() - .5) * 9; c = pal[i % 3]; K.setXYZ(i, c[0], c[1], c[2]); }
    P_.needsUpdate = K.needsUpdate = true; cfL = 2.6; cfP.visible = true;
  }
  function confeteQ(dt) { if (cfL <= 0) return; cfL -= dt; var P_ = cfP.geometry.attributes.position; for (var i = 0; i < CN; i++) { cfV[i * 3 + 1] -= 6 * dt; cfV[i * 3] *= 1 - dt * .8; cfV[i * 3 + 2] *= 1 - dt * .8; var y = Math.max(.02, P_.getY(i) + cfV[i * 3 + 1] * dt); if (y <= .02) { cfV[i * 3] = cfV[i * 3 + 1] = cfV[i * 3 + 2] = 0; } P_.setXYZ(i, P_.getX(i) + cfV[i * 3] * dt, y, P_.getZ(i) + cfV[i * 3 + 2] * dt); } P_.needsUpdate = true; if (cfL <= 0) cfP.visible = false; }

  // ---- entrada e saída (a cidade chama abre, quadro e fecha; sair volta para onde a pessoa estava)
  var novoJogo = 0;
  function sair() { if (aberto) C.sair(); }
  $('#pn-sair').onclick = sair;
  // clima do boneco: o motor da Arena pede CL.GLSL e CL.uni; aqui vêm dos uniformes da cidade (hora do dia e sol), então os bonecos seguem a hora da cidade
  function climaArena() { var U = CLC.U; return { GLSL: 'uniform float dia,acesa;uniform vec3 solD,solC,ambC,alto,olho;\nvec3 luzDia(vec3 n,float s){return ambC*(.80+.20*n.y)+solC*max(0.,dot(n,solD))*s;}\nfloat solNaBoca(vec3 p){return 1.;}\nfloat solNaEsplanada(vec3 p){return 1.;}\n', U: U, nome: function () { return CLC.nome(); }, ouvir: function () { }, uni: function (o) { return Object.assign(o || {}, { dia: U.dia, acesa: U.acesa, solD: U.solD, solC: U.solC, ambC: U.ambC, alto: U.alto, olho: U.olho }); } }; }
  async function construir() {
    var PJ = window.PENJ; PJ.GENTE_MOV = window.GENTE_MOV; PJ.ARENA_CLIMA = climaArena(); g = new T.Group(); g.visible = false; cena.add(g);
    GE = PJ.GENTE = PJ.CriarGente(T, ren, celular, true); MV = GE.MV; A1 = MV.nova(); A2 = MV.nova(); A3 = MV.nova(); P = MV.P;
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(2,16,8,.75)'); gr.addColorStop(1, 'rgba(2,16,8,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); sombraM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false });
    criaBola(); criaGol(); criaConfete();
    // Cerâmica de verde e amarelo; o time de fora, de azul e branco (inventado); goleiros de amarelo e laranja
    batG = ator({ padrao: 4, c1: '#1f9d4f', c2: '#ffd23a', calca: '#f4f6f4', meia: '#1f9d4f', meia2: '#ffd23a', pele: '#b97c53', cabelo: '#17100d', num: 9, sapato: '#f2f4f6' }, 'topete', 'batG');
    golG = ator({ padrao: 4, c1: '#f2c514', c2: '#1b1e26', calca: '#1b1e26', meia: '#f2c514', meia2: '#1b1e26', pele: '#e0aa80', cabelo: '#2b1b12', num: 1 }, 'curto', 'golG');
    batF = ator({ padrao: 4, c1: '#1f4fb8', c2: '#f4f4f4', gola: 1, calca: '#f1f2f4', meia: '#1f4fb8', meia2: '#f4f4f4', pele: '#8a5636', cabelo: '#0e0b0a', num: 9, sapato: '#15181e', bb: 1 }, 'crespo', 'batF');
    golF = ator({ padrao: 4, c1: '#e07a1c', c2: '#1b1e26', calca: '#e07a1c', meia: '#e07a1c', meia2: '#1b1e26', pele: '#c98c62', cabelo: '#17100d', num: 1 }, 'risca', 'golF'); batF.ver(false); golG.ver(false);
    pronto = true;
  }
  // põe o grupo no gol do Vieirão: +x aponta para o gol, y = 0 é o gramado. L = { x, z, f: [tx, tz] } do campo, meio = metade do comprimento do campo
  function posiciona(L, meio, y) { var yaw = Math.atan2(-L.f[1], L.f[0]), d = meio - G; g.position.set(L.x + L.f[0] * d, y, L.z + L.f[1] * d); g.rotation.set(0, yaw, 0); g.updateMatrixWorld(true); gInv.copy(g.matrixWorld).invert(); }
  async function abre(L, meio, y) {
    if (!pronto) await construir(); posiciona(L, meio, y); g.visible = true; aberto = true; mudo = C.mudo(); var sb = $('#pn-som'); sb.textContent = mudo ? 'Som desligado' : 'Som ligado'; sb.setAttribute('aria-pressed', String(!mudo));
    $('#pn').hidden = false; D = null; ritmo = 1; tremor = 0; alegria = 0; segura = false; hit.value.w = -1; cfL = 0; cfP.visible = false; $('#pn-placar').hidden = true; dica(''); $('#pn-grito').className = ''; $('#pn-nota').className = '';
    batG.ver(true); golF.ver(true); batF.ver(false); golG.ver(false); B = FI.nova(PX, 0); cob = { clipe: 0, r: '' }; rp = []; linha.visible = false; novoGol(golF); golF.ult = 0; fase = 'inicio'; tf = -9; camera(0, true); cp.copy(de); ca.copy(da); inicio();
  }
  function fecha() { aberto = false; fase = 'inativo'; segura = false; if (g) g.visible = false; $('#pn').hidden = true; mEl.classList.remove('on'); aEl.classList.remove('on'); if (S) { try { S.C.suspend(); } catch (e) { /* sem áudio */ } } }
  // ganchos de teste (como window.PEN na Arena)
  return { abre: abre, fecha: fecha, quadro: quadro, ativo: function () { return aberto; }, pronto: function () { return pronto; }, hooks: { grupo: function () { return g; }, bola: function () { return B; }, novo: novo, mira: mira, chuta: function (z, y, r) { mira.z = z; mira.y = y; segura = true; anel = (2.3 - (r || 1)) / 2; solta(); }, defende: defende, passa: function (dt) { simula(dt * ritmo); }, zera: function (v, g_, f_) { D = { g: g_ || [], f: f_ || [], vez: v }; novoJogo = 0; $('#pn-caixa').hidden = true; $('#pn-placar').hidden = false; prepara(true); }, segue: function () { segue(); }, estado: function () { return { fase: fase, t: tf, cob: cob, D: D, B: B, gol: D && gol() }; } } };
};


