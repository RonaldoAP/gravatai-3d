/* A cidade em quadrados de 256 m (celular). DADOS.quadrado(i, j) devolve uma promessa com { i, j, x0, z0, D, m }: D tem as mesmas colunas de MU.D, só com o que é daquele quadrado, e m troca a origem (x0, z0, bl 256, nb 1).
   DADOS.solta(i, j) devolve o que foi pedido; na última devolução a memória é liberada. Dados: scripts/quadrados.py */
window.DADOS = (function () {
  'use strict';
  var TP = { i4: Int32Array, u2: Uint16Array, u1: Uint8Array }, NULO = -2147483648, Q = null, N = null, pac = {}, ab = {}, uso = 0, SOBRA = 4, LCG = 2147483647;
  function carrega(src) { return new Promise(function (ok, er) { var s = document.createElement('script'); s.src = src + (window.VERSAO ? '?v=' + window.VERSAO : ''); s.onload = function () { s.remove(); ok(); }; s.onerror = function () { s.remove(); er(Error(src)); }; document.head.appendChild(s); }); }
  function pronto() { if (Q) return Q; Q = (window.DADOS_Q ? Promise.resolve() : carrega('dados/q/indice.js')).then(function () { var q = window.DADOS_Q; N = new Map(); for (var k = 0; k < q.q.length; k += 7) N.set(q.q[k] + '_' + q.q[k + 1], q.q.slice(k + 2, k + 7)); q.q = null; }); Q.catch(function () { Q = null; }); return Q; }
  // pacote de 4 x 4 quadrados: fica guardado comprimido enquanto um deles está aberto, e mais alguns de folga
  function pacote(K) { var p = pac[K]; if (!p) { p = pac[K] = { n: 0, t: 0 }; p.p = carrega('dados/q/' + K + '.js').then(function () { if (!p.u) throw Error('pacote ' + K); }); p.p.catch(function () { if (pac[K] === p) delete pac[K]; }); } p.t = ++uso; return p; }
  function chega(K, ind, b64) { var p = pac[K], b = atob(b64), n = b.length, u = new Uint8Array(n); for (var k = 0; k < n; k++) u[k] = b.charCodeAt(k); if (p) { p.i = ind; p.u = u; } }
  function limpa() { var l = Object.keys(pac).filter(function (k) { return !pac[k].n && pac[k].u; }).sort(function (a, b) { return pac[a].t - pac[b].t; }); while (l.length > SOBRA) delete pac[l.shift()]; }
  function mul(a, b) { return Number(BigInt(a) * BigInt(b) % 2147483647n); } function pot(e) { var r = 1, b = 16807; while (e) { if (e & 1) r = mul(r, b); b = mul(b, b); e = Math.floor(e / 2); } return r; }
  // os sorteios que o predios.js faz em ordem para a cidade inteira (semente 11), já no número certo: o prédio sai igual ao do computador
  function sorteios(ids, por, antes) { var r = new Float32Array(ids.length * por), s = 11, em = 0; for (var k = 0; k < ids.length; k++) { var alvo = antes + ids[k] * por; if (alvo !== em) { s = mul(s, pot(alvo - em)); em = alvo; } for (var q = 0; q < por; q++) { s = s * 16807 % LCG; r[k * por + q] = s / LCG; } em += por; } return r; }
  async function le(i, j, parte) {
    var C = window.DADOS_Q[parte], K = Math.floor(i / window.DADOS_Q.P) + '_' + Math.floor(j / window.DADOS_Q.P), D = {}, tem = N.has(i + '_' + j), e = null, P = null, buf = null, o = 0;
    if (tem) { P = pacote(K); P.n++; try { await P.p; e = P.i[i + '_' + j][parte === 'p' ? 0 : 1]; if (e[1]) buf = await new Response(new Blob([P.u.subarray(e[0], e[0] + e[1])]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } finally { P.n--; limpa(); } }
    C.forEach(function (c, k) { var A = TP[c[1]], n = buf ? e[k + 2] : 0; D[c[0]] = n ? new A(buf, o, n) : new A(0); o += n * A.BYTES_PER_ELEMENT; });
    ['pi', 'qi', 'yi', 'ci'].forEach(function (c) { var v = D[c]; if (v) for (var k = 1; k < v.length; k++) v[k] += v[k - 1]; });
    if (parte === 'p') { D.pb = new Int32Array([D.pi.length]); D.pr = sorteios(D.pi, 3, 0); D.qr = sorteios(D.qi, 2, window.DADOS_Q.np * 3); } return D;
  }
  // parte: 'p' (prédios e contornos), 'r' (ruas e carros) ou nada (tudo)
  function quadrado(i, j, parte) {
    return pronto().then(function () { return Promise.all((parte ? [parte] : ['p', 'r']).map(function (t) { var k = i + '_' + j + t, a = ab[k]; if (!a) { a = ab[k] = { n: 0 }; a.p = le(i, j, t); a.p.catch(function () { if (ab[k] === a) delete ab[k]; }); } a.n++; return a.p; })); })
      .then(function (l) { var T = window.DADOS_Q.T, m = Object.create((window.CIDADE || {}).m || {}); m.x0 = i * T; m.z0 = j * T; m.bl = T; m.nb = 1; return vista({ i: i, j: j, x0: i * T, z0: j * T, D: Object.assign({}, l[0], l[1]), m: m }); });
  }
  // o mesmo em metros no mundo e com nomes curtos, montado só se alguém pedir: q.p { i, x, z, w, d, h, a, y, m, u, r } e q.q { i, n, h, y, p, r }
  function vista(o) { var D = o.D, p = null; if (!D.pi) return o; Object.defineProperty(o, 'p', { get: function () { if (!p) { var n = D.pi.length, x = new Float32Array(n), z = new Float32Array(n); for (var k = 0; k < n; k++) { x[k] = o.x0 + D.px[k] / 64; z[k] = o.z0 + D.pz[k] / 64; } p = { i: D.pi, x: x, z: z, w: D.pw, d: D.pd, h: D.ph, a: D.pa, y: D.py, m: D.pm, u: D.pu, r: D.pr }; } return p; } }); o.q = { i: D.qi, n: D.qn, h: D.qh, y: D.qy, p: D.qp, r: D.qr }; return o; }
  function solta(i, j, parte) { (parte ? [parte] : ['p', 'r']).forEach(function (t) { var k = i + '_' + j + t, a = ab[k]; if (a && --a.n <= 0) delete ab[k]; }); }
  // quantos há no quadrado: [prédios, contornos, trechos de rua, carros do pátio, carros parados]; depois de pronto()
  function conta(i, j) { return N && N.get(i + '_' + j) || [0, 0, 0, 0, 0]; }
  return { T: 256, NULO: NULO, pronto: pronto, quadrado: quadrado, solta: solta, conta: conta, lista: function () { return N ? Array.from(N.keys()) : []; }, chega: chega, estado: function () { var b = 0; for (var k in pac) b += pac[k].u ? pac[k].u.length : 0; return { abertos: Object.keys(ab).length, pacotes: Object.keys(pac).length, bytes: b }; } };
})();
