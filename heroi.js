/* Herói da terceira pessoa: corpo MakeHuman com mais detalhe (heroi.py), textura de 2048 px com relevo (1024 no celular) e 21 ossos.
   Os 15 ossos de gente.js continuam vindo do movimento captado (movimento.js); clavícula e torção de braço e antebraço são derivadas aqui,
   para o ombro subir quando o braço sobe e o cotovelo e o ombro não torcerem (a torção vai para perto do pulso).
   Ossos: 0-14 como gente.js; 15/16 clavícula D/E; 17/18 braço perto do ombro; 19/20 antebraço perto do pulso. */
window.CriarHeroi = function (T, GE, celular) {
  'use strict';
  var CL = window.CLIMA || window.ARENA_CLIMA, NB = 21, H = null, espera = [], arq = celular ? 'modelos/heroi-m.js' : 'modelos/heroi.js';
  function carrega(cb) {
    if (H) return cb(H); espera.push(cb); if (espera.length > 1) return;
    var s = document.createElement('script'); s.src = arq; s.async = true;
    s.onload = function () { var R = window.GRV_HEROI; if (!R) return; var b = R.b, bn = atob(b), by = new Uint8Array(bn.length); for (var i = 0; i < bn.length; i++) by[i] = bn.charCodeAt(i); window.GRV_HEROI = null; H = { p: R.p, b: by }; espera.splice(0).forEach(function (f) { f(H); }); };
    s.onerror = function () { console.warn('heroi: não carregou ' + arq); }; document.head.appendChild(s);
  }
  function geometria() {
    var ps = H.p, rb = H.b, nv = 0, ni = 0; ps.forEach(function (p) { nv += p.v; ni += p.i; });
    var P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), Q = new Uint8Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), U = new Uint16Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = 0, k = 0;
    ps.forEach(function (p) { var o = p.o, i; P.set(new Int16Array(rb.buffer.slice(o, o += p.v * 6)), v * 3); N.set(new Int8Array(rb.buffer.slice(o, o += p.v * 3)), v * 3); for (i = 0; i < p.v; i++) { Q[(v + i) * 2] = rb[o + i]; Q[(v + i) * 2 + 1] = p.r; } o += p.v; B.set(rb.subarray(o, o += p.v * 4), v * 4); W.set(rb.subarray(o, o += p.v * 4), v * 4); U.set(new Uint16Array(rb.buffer.slice(o, o += p.v * 4)), v * 2); var ix = new Uint16Array(rb.buffer.slice(o, o + p.i * 2)); for (i = 0; i < p.i; i++) I[k + i] = ix[i] + v; v += p.v; k += p.i; });
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(P, 3)); ge.setAttribute('normal', new T.BufferAttribute(N, 3, true)); ge.setAttribute('q', new T.BufferAttribute(Q, 2)); ge.setAttribute('bi', new T.BufferAttribute(B, 4)); ge.setAttribute('bw', new T.BufferAttribute(W, 4, true)); ge.setAttribute('uv', new T.BufferAttribute(U, 2, true)); ge.setIndex(new T.BufferAttribute(I, 1));
    ge.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.4); return ge;
  }
  var VS = 'uniform mat4 ossos[' + NB + '];uniform float t;attribute vec4 bi,bw;attribute vec2 q;varying vec3 vN,vP;varying vec2 vU,vQ;varying float vY;' +
    'void main(){vec3 b=position*' + (1 / 8192).toFixed(10) + ';vY=b.y;' +
    // roupa que balança: barra e manga da camiseta se afastam do corpo e voltam, nunca para dentro
    'float rp=step(.5,q.y)*step(q.y,1.5),hb=rp*smoothstep(1.06,.92,b.y)*smoothstep(.78,.90,b.y),mg=rp*smoothstep(.17,.24,abs(b.x))*smoothstep(1.20,1.30,b.y)*smoothstep(1.48,1.36,b.y),fs_=t*6.3+b.x*9.;b+=normal*(hb*(.007+.005*sin(fs_)+.003*sin(fs_*2.3+b.x*21.))+mg*(.004+.003*sin(fs_*1.7+b.y*30.)));' +
    'mat4 M=ossos[int(bi.x)]*bw.x+ossos[int(bi.y)]*bw.y+ossos[int(bi.z)]*bw.z+ossos[int(bi.w)]*bw.w;vec4 w=modelMatrix*(M*vec4(b,1.));vN=mat3(modelMatrix)*(mat3(M)*normal);vP=w.xyz;vU=uv;vQ=vec2(q.x/255.,q.y);gl_Position=projectionMatrix*viewMatrix*w;}';
  // luz igual à dos moradores realistas (gente.js), mais relevo do mapa de normais, brilho do tecido, lente espelhada e armação
  var FS = CL.GLSL_G + (window.GENTE_SOMBRA || '') + 'uniform sampler2D pel,rel;uniform float luz,relevo;varying vec3 vN,vP;varying vec2 vU,vQ;varying float vY;\n' +
    'vec3 perturba(vec3 n,vec3 p,vec2 uv,vec3 t){vec3 d1=dFdx(p),d2=dFdy(p);vec2 u1=dFdx(uv),u2=dFdy(uv);vec3 a=cross(d2,n),b=cross(n,d1);vec3 T_=a*u1.x+b*u2.x,B_=a*u1.y+b*u2.y;float m=inversesqrt(max(max(dot(T_,T_),dot(B_,B_)),1e-20));return normalize(mat3(T_*m,B_*m,n)*t);}\n' +
    'void main(){vec4 tp=texture2D(pel,vU);float R=vQ.y,ao=vQ.x,esp=.04,bri=14.,sss=0.,emi=0.,lus=0.;' +
    'if((R>4.5&&R<5.5)||(R>6.5&&R<7.5)){if(tp.a<.5)discard;}vec3 a=pow(tp.rgb,vec3(2.2));vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 ol=normalize(cameraPosition-vP);float d7=length(cameraPosition-vP);' +
    'float fr=relevo*(1.-smoothstep(6.,18.,d7));if(fr>.01&&R<8.5){vec3 t=texture2D(rel,vU).xyz*2.-1.;t.xy*=fr*(R<.5?.55:1.);n=perturba(n,vP,vU,normalize(t));}' +
    'if(R<.5){sss=1.;esp=.06;bri=20.;}else if(R<1.5){esp=.025;bri=10.;}else if(R<4.5){esp=.14;bri=34.;}' +
    'else if(R<5.5){esp=0.;vec3 h=normalize(ol+normalize(vec3(.2,1.,.25)));emi=pow(max(0.,dot(n,h)),20.)*.08;a*=1.15;}' +
    'else if(R<6.5){float lo=dot(a,vec3(.3,.59,.11));a=mix(vec3(lo),a,.5+.5*smoothstep(.35,.15,lo))*1.2;esp=.45;bri=90.;ao=max(ao,.7);}' +
    'else if(R<7.5){a*=.7;ao=1.;}else if(R<8.5){esp=.035;bri=9.;}' +
    'else if(R<9.5){a=vec3(.006,.007,.008);esp=1.1;bri=140.;ao=1.;lus=1.;}else{a=vec3(.012);esp=.35;bri=50.;ao=1.;}\n' +
    'float pano=step(.5,R)*step(R,1.5)+step(7.5,R)*step(R,8.5);ao*=mix(.62,1.,smoothstep(.0,.32,vY));float wr=.22+.25*sss;vec3 k1=normalize(vec3(-.45,.80,.42)),k2=normalize(vec3(.62,.62,-.45));float n1=max(0.,(dot(n,k1)+wr)/(1.+wr)),n2=max(0.,(dot(n,k2)+wr)/(1.+wr));' +
    'vec3 am=mix(vec3(.17,.19,.17),vec3(.40,.44,.52),n.y*.5+.5);vec3 L=am*.82*ao+(vec3(1.0,.97,.90)*n1*.80+vec3(.80,.88,1.)*n2*.34)*mix(ao,1.,.45);' +
    'float so=' + (window.GENTE_SOMBRA ? 'sombraG(vP)' : '1.') + ',dS=dot(n,solD);vec3 wc=vec3(wr*.6)+sss*vec3(.30,.10,.02),ns=max(vec3(0.),(vec3(dS)+wc)/(1.+wc));vec3 Ld=(ambC*mix(.48,.92,n.y*.5+.5))*ao*mix(vec3(1.),vec3(1.10,.97,.90),sss)+solC*ns*1.15*so*mix(ao,1.,.6)+vec3(.22)*acesa*(1.-so)*ao;L=mix(L*vec3(.62,.50,.38),Ld*.42,dia);' +
    'L+=sss*vec3(.10,.025,.012)*(1.-ao)*1.2+sss*vec3(.09,.02,.01)*pow(1.-abs(dot(n,ol)),2.);vec3 c=a*L;float bk=max(0.,dot(-ol,solD)),fr2=pow(1.-abs(dot(n,ol)),3.),sd=dia*so;c+=solC*.42*sd*bk*fr2*(sss*(a*1.3+vec3(.07,.045,.03))+pano*.8*(a+.05));c+=pano*solC*.42*sd*ns.g*pow(1.-max(0.,dot(n,ol)),3.)*.16*(a+.06);c+=pano*solC*.42*sd*bk*max(0.,-dS)*.06*a;vec3 kk=mix(k1,solD,dia);float sp=pow(max(0.,dot(n,normalize(kk+ol))),bri)*esp;c+=sp*ao+emi*mix(a+.12,vec3(1.),step(5.5,R))*ao;' +
    'float bo=pow(1.-max(0.,dot(n,ol)),3.5);c+=bo*.10*(a+.15)*ao*(.4+.6*max(0.,n.y+.4));' +
    // lente: reflete o céu (claro em cima, chão escuro embaixo) com Fresnel
    'if(lus>.5){vec3 rf=reflect(-ol,n);float fz=.08+.92*pow(1.-max(0.,dot(n,ol)),4.);vec3 ce=mix(ambC*.5+vec3(.02),mix(ambC,solC*.35+ambC,.4)*1.1,smoothstep(-.15,.5,rf.y));c+=mix(vec3(.02,.018,.015),ce,dia*.8+.2)*fz;}' +
    'c*=luz;c=c*(1.+c*.12)/(1.+c*.32);c=pow(max(c,0.),vec3(.4545));gl_FragColor=vec4(c*1.06,1.);}';
  var TX = {};
  function tex(n) { if (!TX[n]) { var u = 'modelos/real-heroi' + n + (celular ? '-m' : '') + '.webp', t = TX[n] = celular ? new T.Texture() : new T.TextureLoader().load(u); t.anisotropy = celular ? 2 : 8; if (celular) { var im = new Image(); im.onload = function () { var k = Math.min(1, 512 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; }; im.src = u; } } return TX[n]; } /* celular: no máximo 512 px (o relevo era 1024) */
  function ossos() { var o = []; for (var i = 0; i < NB; i++) o.push(new T.Matrix4()); return o; }
  function material(M, luz) {
    var u = CL.uni({ ossos: { value: M }, pel: { value: tex('') }, rel: { value: tex('-n') }, luz: luz || { value: 1 }, relevo: { value: celular ? .7 : 1 } });
    return new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide });
  }
  function sombra(mat) { return new T.ShaderMaterial({ uniforms: mat.uniforms, vertexShader: VS, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: T.DoubleSide }); }

  // ---- ossos derivados (a partir das 15 matrizes de MV.aplica)
  var J = GE.J.h, Jo = [new T.Vector3(-J.o.x, J.o.y, J.o.z), J.o.clone()], Je = [new T.Vector3(-J.e.x, J.e.y, J.e.z), J.e.clone()], Ju = [new T.Vector3(-J.u.x, J.u.y, J.u.z), J.u.clone()];
  var EB = [Je[0].clone().sub(Jo[0]).normalize(), Je[1].clone().sub(Jo[1]).normalize()], EA = [Ju[0].clone().sub(Je[0]).normalize(), Ju[1].clone().sub(Je[1]).normalize()];
  var SC = [new T.Vector3(-.030, 1.405, .035), new T.Vector3(.030, 1.405, .035)];   // junta da clavícula com o esterno
  var q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), qt = new T.Quaternion(), qs = new T.Quaternion(), qI = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), m3 = new T.Matrix4(), Cm = new T.Matrix4(), pr = new T.Vector3(), sc = new T.Vector3();
  function rotDe(m, q) { m.decompose(pr, q, sc); return q; }
  function torcao(rel, eixo, tw) { var d = rel.x * eixo.x + rel.y * eixo.y + rel.z * eixo.z; tw.set(eixo.x * d, eixo.y * d, eixo.z * d, rel.w); var l = tw.length(); if (l < 1e-6) tw.identity(); else tw.normalize(); return tw; }
  function poe(o, q, jr, P) { o.makeRotationFromQuaternion(q); v1.copy(jr).applyQuaternion(q); o.setPosition(P.x - v1.x, P.y - v1.y, P.z - v1.z); }
  var Pj = new T.Vector3(), Pe = new T.Vector3(), CLV = [0, 0], PRO = [0, 0], EU = new T.Euler(), qT = new T.Quaternion(), qC = new T.Quaternion(), qB = new T.Quaternion(), qF = new T.Quaternion(), sw = new T.Quaternion();
  function deriva(M, O, dt) {
    for (var i = 0; i < 15; i++) O[i].copy(M[i]);
    rotDe(M[1], qT);
    for (var k = 0; k < 2; k++) {
      var sx = k ? 1 : -1, ib = 9 + k, ia = 11 + k, ih = 13 + k;
      // clavícula: sobe quando o braço passa de uns 30 graus acima do repouso, vai à frente quando o braço vai à frente
      var qA = rotDe(M[ib], q2); q3.copy(qT).invert().multiply(qA); v2.copy(EB[k]).applyQuaternion(q3);
      var el = Math.asin(Math.max(-1, Math.min(1, v2.y))) - Math.asin(EB[k].y), alvo = Math.max(0, Math.min(.42, (el - .45) * .38)), fr_ = Math.max(-.08, Math.min(.16, v2.z * .16));
      var s_ = Math.min(1, (dt || .016) * 14); CLV[k] += (alvo - CLV[k]) * s_; PRO[k] += (fr_ - PRO[k]) * s_;
      qs.setFromEuler(EU.set(0, -sx * PRO[k], sx * CLV[k], 'YXZ'));
      // C = M1 · (gira em volta da junta do esterno) · M1⁻¹, aplicado ao braço inteiro
      m1.makeTranslation(SC[k].x, SC[k].y, SC[k].z); m2.makeRotationFromQuaternion(qs); m3.makeTranslation(-SC[k].x, -SC[k].y, -SC[k].z); m1.multiply(m2).multiply(m3);
      Cm.copy(M[1]).multiply(m1); O[15 + k].copy(Cm); m2.copy(M[1]).invert(); Cm.multiply(m2);
      O[ib].premultiply(Cm); O[ia].premultiply(Cm); O[ih].premultiply(Cm);
      // braço perto do ombro: gira como o braço, com só 30% da torção em volta do próprio eixo
      rotDe(O[15 + k], qC); rotDe(O[ib], qB); q3.copy(qC).invert().multiply(qB); torcao(q3, EB[k], qt); qs.copy(qt).invert(); sw.copy(q3).multiply(qs);
      qI.identity().slerp(qt, .3); sw.multiply(qI); qs.copy(qC).multiply(sw); Pj.copy(Jo[k]).applyMatrix4(O[ib]); poe(O[17 + k], qs, Jo[k], Pj);
      // antebraço: perto do cotovelo leva só 25% da torção; perto do pulso, toda a torção do antebraço e metade da da mão
      rotDe(O[ia], qF); q3.copy(qB).invert().multiply(qF); torcao(q3, EA[k], qt); qs.copy(qt).invert(); sw.copy(q3).multiply(qs); qI.identity().slerp(qt, .25); sw.multiply(qI);
      Pe.copy(Je[k]).applyMatrix4(O[ia]); qs.copy(qB).multiply(sw); poe(O[ia], qs, Je[k], Pe);
      var qH = rotDe(O[ih], q2); q3.copy(qF).invert().multiply(qH); torcao(q3, EA[k], qt); qI.identity().slerp(qt, .5); qs.copy(qF).multiply(qI); poe(O[19 + k], qs, Je[k], Pe);
    }
    return O;
  }
  return { carrega: carrega, geometria: geometria, material: material, sombra: sombra, ossos: ossos, deriva: deriva, pronto: function () { return !!H; } };
};
