/* Placas de trânsito: PARE e "dê a preferência" onde a rua menor chega na principal, velocidade máxima onde o OpenStreetMap anota,
   advertência de pedestres antes das faixas sem semáforo. Desenho próprio, no padrão do Código de Trânsito; posição pelo mapa (ODbL), lado da calçada achado no asfalto. */
window.CriarPlacas = function (T, MU, VI, PD, cena, celular) {
  'use strict';
  var L = ((window.RUA || {}).pl) || [], CL = window.CLIMA, alt = MU.alt; if (!L.length) return { total: 0 };
  // ---- folha com os desenhos: 8 colunas x 2 linhas de 128 px
  var VEL = [10, 20, 30, 40, 50, 60, 80, 110], cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; var x = cv.getContext('2d');
  function cel(i) { return [(i % 8) * 128, Math.floor(i / 8) * 128]; }
  (function () {
    var c = cel(0), cx = c[0] + 64, cy = c[1] + 64, i, a;            // 0: PARE, octógono vermelho
    x.beginPath(); for (i = 0; i < 8; i++) { a = Math.PI / 8 + i * Math.PI / 4; x.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); } x.closePath(); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); for (i = 0; i < 8; i++) { a = Math.PI / 8 + i * Math.PI / 4; x.lineTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54); } x.closePath(); x.fillStyle = '#c4161c'; x.fill();
    x.fillStyle = '#fff'; x.font = '800 38px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PARE', cx, cy + 2);
    c = cel(1); cx = c[0] + 64; cy = c[1] + 64;                     // 1: dê a preferência, triângulo de ponta para baixo
    x.beginPath(); x.moveTo(cx - 60, cy - 50); x.lineTo(cx + 60, cy - 50); x.lineTo(cx, cy + 58); x.closePath(); x.fillStyle = '#c4161c'; x.fill();
    x.beginPath(); x.moveTo(cx - 40, cy - 38); x.lineTo(cx + 40, cy - 38); x.lineTo(cx, cy + 34); x.closePath(); x.fillStyle = '#fff'; x.fill();
    VEL.forEach(function (v, k) { var c = cel(2 + k), cx = c[0] + 64, cy = c[1] + 64; x.beginPath(); x.arc(cx, cy, 60, 0, 7); x.fillStyle = '#c4161c'; x.fill(); x.beginPath(); x.arc(cx, cy, 48, 0, 7); x.fillStyle = '#fff'; x.fill(); x.fillStyle = '#111'; x.font = '800 ' + (v > 99 ? 34 : 42) + 'px Arial'; x.fillText(v, cx, cy + 3); x.font = '700 15px Arial'; x.fillText('km/h', cx, cy + 32); });
    c = cel(10); cx = c[0] + 64; cy = c[1] + 64;                    // 10: pedestres, losango amarelo
    x.beginPath(); x.moveTo(cx, cy - 62); x.lineTo(cx + 62, cy); x.lineTo(cx, cy + 62); x.lineTo(cx - 62, cy); x.closePath(); x.fillStyle = '#111'; x.fill();
    x.beginPath(); x.moveTo(cx, cy - 56); x.lineTo(cx + 56, cy); x.lineTo(cx, cy + 56); x.lineTo(cx - 56, cy); x.closePath(); x.fillStyle = '#f4c20d'; x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(cx + 2, cy - 30, 7, 0, 7); x.fill(); x.lineWidth = 8; x.lineCap = 'round'; x.strokeStyle = '#111';
    x.beginPath(); x.moveTo(cx, cy - 20); x.lineTo(cx - 4, cy + 6); x.lineTo(cx - 16, cy + 28); x.moveTo(cx - 4, cy + 6); x.lineTo(cx + 12, cy + 28); x.moveTo(cx - 14, cy - 6); x.lineTo(cx, cy - 16); x.lineTo(cx + 14, cy - 2); x.stroke();
  })();
  var tx = new T.CanvasTexture(cv); tx.anisotropy = celular ? 2 : 8;
  // ---- onde fica cada placa: no lado direito de quem dirige, logo depois do asfalto
  var P = [];
  L.forEach(function (q) { var x0 = q[0], z0 = q[1], dx = q[2], dz = q[3], rx = -dz, rz = dx, o, ok = false; for (o = 1; o < 14; o += .4) if (!VI.asfalto(x0 + rx * o, z0 + rz * o)) { ok = true; break; } if (!ok) return; o += .7; var X = x0 + rx * o, Z = z0 + rz * o; if (PD && PD.bate(X, Z, .3)) return; if (P.some(function (p) { return Math.abs(p.x - X) < 2.5 && Math.abs(p.z - Z) < 2.5 && p.c === q[4]; })) return; var c = q[4] === 2 ? 2 + Math.max(0, VEL.indexOf(q[5])) : q[4] === 3 ? 10 : q[4]; if (q[4] === 2 && VEL.indexOf(q[5]) < 0) return; P.push({ x: X, z: Z, a: Math.atan2(-dx, -dz), c: c }); });
  var n = P.length, M4 = new T.Matrix4(), Qt = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), V = new T.Vector3();
  var VS = 'attribute float cel;varying vec3 vW,vN;varying vec2 vU;varying float vC;void main(){vU=uv;vC=cel;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
  var FS = CL.GLSL + 'uniform sampler2D tx;varying vec3 vW,vN;varying vec2 vU;varying float vC;void main(){float d=length(olho-vW);if(d>420.)discard;vec3 n=normalize(vN);vec3 c;' +
    'if(vC<-.5){c=vec3(.42,.43,.44);}else{vec2 u=vec2((mod(vC,8.)+vU.x)/8.,1.-(floor(vC/8.)+1.-vU.y)/2.);vec4 t=texture2D(tx,u);if(t.a<.5)discard;c=gl_FrontFacing?pow(t.rgb,vec3(2.2))*1.15:vec3(.36,.37,.38);if(!gl_FrontFacing)n=-n;}' +
    'vec3 r=c*luz(n,1.,1.)+c*vec3(1.,.9,.7)*acesa*(1.-dia)*.25;gl_FragColor=fim(nevoa(r,vW));}';
  var mat = new T.ShaderMaterial({ uniforms: CL.uni({ tx: { value: tx } }), vertexShader: VS, fragmentShader: FS, side: T.DoubleSide });
  var gPl = new T.PlaneGeometry(.72, .72), gPo = new T.CylinderGeometry(.032, .032, 2.55, 6).translate(0, 1.275, 0);
  var cel1 = new Float32Array(n), cel2 = new Float32Array(n).fill(-1); P.forEach(function (p, i) { cel1[i] = p.c; });
  gPl.setAttribute('cel', new T.InstancedBufferAttribute(cel1, 1)); gPo.setAttribute('cel', new T.InstancedBufferAttribute(cel2, 1));
  var mPl = new T.InstancedMesh(gPl, mat, n), mPo = new T.InstancedMesh(gPo, mat, n);
  P.forEach(function (p, i) { var y = alt(p.x, p.z); E.set(0, p.a, 0); Qt.setFromEuler(E); M4.compose(V.set(p.x, y + 2.18, p.z), Qt, S); mPl.setMatrixAt(i, M4); M4.compose(V.set(p.x, y - .05, p.z), Qt, S); mPo.setMatrixAt(i, M4); });
  [mPl, mPo].forEach(function (m) { m.frustumCulled = false; m.matrixAutoUpdate = false; cena.add(m); });
  // poste galvanizado do kit de rua (Blender), quando carregar
  if (window.KITRUA) window.KITRUA.then(function (K) { if (!K || !K.geo.placa_poste) return; var gq = K.geo.placa_poste.clone(); gq.setAttribute('cel', new T.InstancedBufferAttribute(cel2, 1)); if (!gq.attributes.uv) gq.setAttribute('uv', new T.BufferAttribute(new Float32Array(gq.attributes.position.count * 2), 2)); mPo.geometry = gq; });
  return { total: n, onde: P };
};
