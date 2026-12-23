/* Pneus: marca de borracha no asfalto e fumaça quando o carro do jogador derrapa, freia forte ou puxa o freio de mão.
   Marcas: fila circular de segmentos (os mais velhos são sobrescritos) num InstancedMesh rente ao chão, com polygonOffset; cada roda deixa a sua trilha e ela segue o relevo.
   Fumaça: puffs claros que nascem nas rodas, sobem, crescem e somem; somem também suavemente onde encostam no chão. Tudo é calculado na placa de vídeo: a cada quadro só sobe o que nasceu.
   No celular (?leve): metade das marcas e da fumaça. */
window.CriarPneus = function (T, cena, celular, chao) {
  'use strict';
  var CL = window.CLIMA, NM = celular ? 500 : 1000, NF = celular ? 150 : 300, tp = 0, R = Math.random;
  var un = CL.uni({ tp: { value: 0 } });

  // ---- marcas: um quad por segmento; k = (força, hora em que nasceu, largura)
  var gm = new T.PlaneGeometry(1, 1); gm.rotateX(-Math.PI / 2);
  var mm = new T.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec2 k;uniform float tp;varying float a;varying float q;void main(){q=uv.y;a=k.x*(1.-smoothstep(70.,140.,tp-k.y));gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float molha,dia;varying float a;varying float q;void main(){float e=1.-pow(abs(q*2.-1.),4.);gl_FragColor=vec4(vec3(.020,.018,.017),a*e*.58*(1.-.45*molha));}' });
  var marcas = new T.InstancedMesh(gm, mm, NM), K = new Float32Array(NM * 2), ka = new T.InstancedBufferAttribute(K, 2), Z = new T.Matrix4().makeScale(0, 0, 0), M = new T.Matrix4();
  gm.setAttribute('k', ka); for (var i = 0; i < NM; i++) marcas.setMatrixAt(i, Z); marcas.instanceMatrix.setUsage(T.DynamicDrawUsage); ka.setUsage(T.DynamicDrawUsage);
  marcas.frustumCulled = false; marcas.renderOrder = 2; cena.add(marcas);
  var im = 0, m0 = -1, m1 = -1, cheio = false;
  function marca(ax, ay, az, bx, by, bz, f) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l, sh = Math.hypot(uz, ux) || 1, sx = -uz / sh, sz = ux / sh, w = .2, // s: lado, n = s x u
      nx = -sz * uy, ny = sz * ux - sx * uz, nz = sx * uy;
    l += .03; // um fio de sobra para não abrir fresta entre segmentos
    M.set(ux * l, nx, sx * w, (ax + bx) / 2, uy * l, ny, 0, (ay + by) / 2 + .004, uz * l, nz, sz * w, (az + bz) / 2, 0, 0, 0, 1);
    marcas.setMatrixAt(im, M); K[im * 2] = Math.min(1, f); K[im * 2 + 1] = tp;
    if (m0 < 0) m0 = im; else if (im < m0) cheio = true; m1 = im; im = (im + 1) % NM;
  }

  // ---- fumaça: p = (x, y, z, nasceu), v = (vx, vy, vz, sorte), g = (chão, força)
  var gf = new T.InstancedBufferGeometry(); gf.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); gf.setIndex([0, 1, 2, 0, 2, 3]);
  var P = new Float32Array(NF * 4), V = new Float32Array(NF * 4), G = new Float32Array(NF * 2); for (i = 0; i < NF; i++) P[i * 4 + 3] = -99;
  var pa = new T.InstancedBufferAttribute(P, 4), va = new T.InstancedBufferAttribute(V, 4), ga = new T.InstancedBufferAttribute(G, 2); [pa, va, ga].forEach(function (b) { b.setUsage(T.DynamicDrawUsage); });
  gf.setAttribute('p', pa); gf.setAttribute('v', va); gf.setAttribute('g', ga); gf.instanceCount = NF;
  var fm = new T.ShaderMaterial({ uniforms: un, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 p,v;attribute vec2 g;uniform float tp;uniform vec3 olho;varying vec2 q;varying float a,h,s;void main(){float age=tp-p.w,L=2.1+v.w*1.1,u=age/L;if(u<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);return;}' +
      'vec3 c=p.xyz+v.xyz*(1.-exp(-age*1.7))/1.7+vec3(0.,.28*age+.10*age*age,0.);float r=.4+2.0*sqrt(u)*(.8+.4*v.w),an=v.w*6.283+age*(v.w-.5)*.9;vec2 o=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy;' +
      'vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 w=c+(X*o.x+Y*o.y)*r;q=position.xy;s=v.w;h=w.y-g.x;' +
      'float d=distance(w,cameraPosition);a=g.y*smoothstep(0.,.07,u)*pow(1.-u,1.7)*.17*smoothstep(.8,3.5,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: 'uniform vec3 ambC,solC,solD;uniform float dia,acesa;varying vec2 q;varying float a,h,s;void main(){float r=length(q);if(r>1.)discard;' +
      'float n=.75+.25*sin(q.x*5.1+s*17.)*sin(q.y*4.3-s*11.);float al=a*smoothstep(1.,.15,r)*n*smoothstep(-.05,.55,h);' +
      'vec3 c=ambC*.85+solC*.13*max(solD.y,.15)+vec3(.05+.10*acesa*(1.-dia));gl_FragColor=vec4(min(c,vec3(1.1))*vec3(.97,.97,1.),al);}' });
  var fumaca = new T.Mesh(gf, fm); fumaca.frustumCulled = false; fumaca.renderOrder = 8; cena.add(fumaca);
  var jf = 0, f0 = -1, f1 = -1, fc = false;
  function puff(x, y, z, vx, vz, f, gy) {
    var j = jf * 4, s = R(); P[j] = x + (R() - .5) * .3; P[j + 1] = y; P[j + 2] = z + (R() - .5) * .3; P[j + 3] = tp;
    V[j] = vx * .22 + (R() - .5) * 1.1; V[j + 1] = .25 + R() * .45; V[j + 2] = vz * .22 + (R() - .5) * 1.1; V[j + 3] = s; G[jf * 2] = gy; G[jf * 2 + 1] = Math.min(1, f);
    if (f0 < 0) f0 = jf; else if (jf < f0) fc = true; f1 = jf; jf = (jf + 1) % NF;
  }

  // ---- rodas: frente/trás (+1,35 / -1,35 m) e lado (±0,78 m); cada uma guarda o último ponto da trilha
  var RODA = [[1.35, -.78, 1], [1.35, .78, 1], [-1.35, -.78, 0], [-1.35, .78, 0]].map(function (r) { return { f: r[0], s: r[1], dianteira: r[2], L: null, acc: 0 }; });
  function sobe(b, a0, a1, c, n, k) { if (a0 < 0) return; b.updateRange.offset = c ? 0 : a0 * k; b.updateRange.count = c ? n * k : (a1 - a0 + 1) * k; b.needsUpdate = true; }

  return window.__PNEUS = {
    // chamado no fim de cada passo de direção: freio 0..1, mao = freio de mão, fora = fora do asfalto
    carro: function (dt, ca, freio, mao, fora) {
      var v = Math.abs(ca.v), c = Math.cos(ca.a), s = Math.sin(ca.a), vx = c * ca.v - s * ca.vl, vz = s * ca.v + c * ca.vl, molha = CL.U.molha ? CL.U.molha.value : 0;
      var lado = Math.max(0, Math.abs(ca.vl) - .9) / 3.2, aperto = Math.abs(ca.d) * v > 7 ? Math.min(.35, (Math.abs(ca.d) * v - 7) * .06) : 0,
        fr = freio > .55 && ca.v > 3.5 ? (freio - .55) / .45 * Math.min(1, (ca.v - 3.5) / 9) : 0, fm_ = mao && v > 1.5 ? Math.min(1, v / 7) : 0;
      RODA.forEach(function (r) {
        var x = ca.x + c * r.f - s * r.s, z = ca.z + s * r.f + c * r.s, I = r.dianteira ? Math.max(lado * .55, fr, aperto * .6) : Math.max(lado, fr * .85, fm_, aperto);
        if (fora || I < .1) { r.L = null; r.acc = 0; return; }
        var y = chao(x, z, ca.y);
        if (!r.L || Math.hypot(x - r.L[0], z - r.L[2]) > 3) r.L = [x, y, z];
        else if (Math.hypot(x - r.L[0], z - r.L[2]) >= .32) { marca(r.L[0], r.L[1], r.L[2], x, y, z, I); r.L = [x, y, z]; }
        if (!r.dianteira || fr > .5) { r.acc += dt * I * (celular ? 16 : 32) * (1 - .6 * molha); while (r.acc >= 1) { r.acc--; puff(x, y + .22, z, vx, vz, I, y); } }
      });
    },
    quadro: function (dt) {
      tp += Math.min(dt, .1); un.tp.value = tp;
      if (m0 >= 0) { sobe(marcas.instanceMatrix, m0, m1, cheio, NM, 16); sobe(ka, m0, m1, cheio, NM, 2); m0 = m1 = -1; cheio = false; }
      if (f0 >= 0) { sobe(pa, f0, f1, fc, NF, 4); sobe(va, f0, f1, fc, NF, 4); sobe(ga, f0, f1, fc, NF, 2); f0 = f1 = -1; fc = false; }
    },
    estado: function () { return { marcas: NM, fumaca: NF, proxMarca: im, proxPuff: jf }; }
  };
};
