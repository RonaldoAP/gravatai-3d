/* Efeitos da batida: faíscas, cacos de vidro e de plástico. Tudo em dois desenhos (um de riscos, um de cacos) com filas circulares; não custa nada quando não há batida. */
window.CriarBatidas = function (T, cena, celular, chao) {
  'use strict';
  var CL = window.CLIMA, R = Math.random, NF = celular ? 40 : 90, NC = celular ? 36 : 90, i;
  // ---- faíscas: riscos que caem e quicam
  var F = [], gf = new T.BufferGeometry(), pf = new T.BufferAttribute(new Float32Array(NF * 6), 3), cf = new T.BufferAttribute(new Float32Array(NF * 6), 3); pf.setUsage(T.DynamicDrawUsage); cf.setUsage(T.DynamicDrawUsage); gf.setAttribute('position', pf); gf.setAttribute('color', cf);
  var fa = new T.LineSegments(gf, new T.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); fa.frustumCulled = false; fa.visible = false; fa.renderOrder = 9; cena.add(fa);
  for (i = 0; i < NF; i++) F.push({ v: 0 });
  // ---- cacos: triângulos pequenos que giram, quicam e ficam no chão por alguns segundos
  var gc = new T.BufferGeometry(); gc.setAttribute('position', new T.BufferAttribute(new Float32Array([-.6, 0, -.4, .7, 0, -.3, -.1, 0, .7]), 3)); gc.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); var ti = new T.InstancedBufferAttribute(new Float32Array(NC * 3), 3); gc.setAttribute('tinta', ti);
  var mc = new T.ShaderMaterial({ uniforms: CL.uni(), side: T.DoubleSide, vertexShader: 'attribute vec3 tinta;varying vec3 vW,vN,vC;void main(){vC=tinta;vN=normalize(mat3(instanceMatrix)*normal);vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: CL.GLSL + 'varying vec3 vW,vN,vC;void main(){vec3 n=normalize(vN),v=normalize(olho-vW);if(dot(n,v)<0.)n=-n;vec3 r=vC*luz(n,1.,1.)+ceuCor(reflect(-v,n))*(vC.g>.3?.45:.06)+solC*pow(max(0.,dot(reflect(-v,n),solD)),40.)*1.5;gl_FragColor=fim(nevoa(r,vW));}' });
  var ca = new T.InstancedMesh(gc, mc, NC); ca.frustumCulled = false; ca.visible = false; cena.add(ca); var C = [], O = new T.Object3D(); for (i = 0; i < NC; i++) C.push({ v: 0 });
  var jf = 0, jc = 0, ativo = 0;
  // n = lado para onde o tranco joga; J = força (m/s tirados do carro)
  function bate(x, y, z, n, J, tinta, vx, vz) {
    var k = Math.min(1, (J - 2) / 10), q; if (k <= 0) return; ativo = 14; vx = vx || 0; vz = vz || 0;
    for (var a = 0, m = Math.round((celular ? 9 : 20) * (.4 + k)); a < m; a++) { q = F[jf = (jf + 1) % NF]; q.x = x; q.y = y + (R() - .5) * .3; q.z = z; q.vx = n[0] * (1 + R() * 3) + (R() - .5) * 5 + vx * .4; q.vy = .8 + R() * 3.6; q.vz = n[1] * (1 + R() * 3) + (R() - .5) * 5 + vz * .4; q.v = q.t = .25 + R() * .5; q.c = chao(x, z, y); }
    if (k > .18) for (a = 0, m = Math.round((celular ? 9 : 22) * k + 3); a < m; a++) { q = C[jc = (jc + 1) % NC]; var vi = R() < .55; q.x = x + (R() - .5) * .8; q.y = y + R() * .45; q.z = z + (R() - .5) * .8; q.vx = n[0] * R() * 2.4 + (R() - .5) * 3 + vx * .3; q.vy = .6 + R() * 2.4; q.vz = n[1] * R() * 2.4 + (R() - .5) * 3 + vz * .3; q.rx = R() * 6; q.ry = R() * 6; q.g = 6 + R() * 12; q.s = (vi ? .018 : .035) + R() * (vi ? .03 : .06); q.v = 9 + R() * 5; q.c = chao(x, z, y) + .015; q.p = 0; var c = vi ? [.34, .46, .43] : R() < .5 ? [.02, .021, .022] : tinta || [.3, .3, .3]; ti.setXYZ(jc, c[0], c[1], c[2]); ti.needsUpdate = true; }
  }
  function quadro(dt) {
    if (ativo <= 0) { if (fa.visible) fa.visible = ca.visible = false; return; } ativo -= dt; dt = Math.min(dt, .05); fa.visible = ca.visible = true; var A = pf.array, B = cf.array, i, q, k;
    for (i = 0; i < NF; i++) { q = F[i]; k = i * 6; if (q.v <= 0) { B[k] = B[k + 1] = B[k + 2] = B[k + 3] = B[k + 4] = B[k + 5] = 0; continue; } q.v -= dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.c + .02) { q.y = q.c + .02; q.vy = Math.abs(q.vy) * .4; } var l = Math.max(0, q.v / q.t); A[k] = q.x; A[k + 1] = q.y; A[k + 2] = q.z; A[k + 3] = q.x - q.vx * .035; A[k + 4] = q.y - q.vy * .035; A[k + 5] = q.z - q.vz * .035; B[k] = 2.2 * l; B[k + 1] = 1.35 * l * l + .3 * l; B[k + 2] = .5 * l * l * l; B[k + 3] = l * .8; B[k + 4] = l * .25; B[k + 5] = 0; }
    pf.needsUpdate = cf.needsUpdate = true;
    for (i = 0; i < NC; i++) { q = C[i]; if (q.v <= 0) { O.scale.setScalar(0); O.position.set(0, -99, 0); } else { q.v -= dt; if (!q.p) { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.g * dt; if (q.y < q.c) { q.y = q.c; if (Math.abs(q.vy) < .9) { q.p = 1; q.rx = (i % 5 - 2) * .06; } else { q.vy = -q.vy * .32; q.vx *= .55; q.vz *= .55; } } } O.position.set(q.x, q.y, q.z); O.rotation.set(q.rx, q.ry, 0); O.scale.setScalar(q.s * Math.min(1, q.v)); } O.updateMatrix(); ca.setMatrixAt(i, O.matrix); }
    ca.instanceMatrix.needsUpdate = true;
  }
  return { bate: bate, quadro: quadro };
};
