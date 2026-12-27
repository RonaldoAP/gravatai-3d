/* Mundo: abre o arquivo compacto da cidade, monta o céu, o relevo em blocos com níveis de detalhe e o mapa de sombra do sol. */
window.CriarMundo = async function (T, cena, ren, celular, aviso) {
  'use strict';
  var C = window.CIDADE, CL = window.CLIMA, m = C.m, bin = atob(C.b), u8 = new Uint8Array(bin.length), i, j; for (i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); C.b = bin = null;
  var TP = { uint8: Uint8Array, uint16: Uint16Array, int16: Int16Array, int32: Int32Array }, D = {};
  await Promise.all(Object.keys(C.i).map(async function (k) { var q = C.i[k], s = new Blob([u8.subarray(q[0], q[0] + q[1])]).stream().pipeThrough(new DecompressionStream('gzip')); D[k] = new TP[q[2]](await new Response(s).arrayBuffer()); })); u8 = null; aviso(.35);

  // ---- alturas
  var NH = m.nh, PS = m.lado / (NH - 1), H = new Float32Array(NH * NH), r = D.relevo, lin = new Int32Array(NH); for (j = 0; j < NH; j++) { var ac = 0; for (i = 0; i < NH; i++) { ac += r[j * NH + i]; lin[i] += ac; H[j * NH + i] = lin[i] / 10; } } D.relevo = r = null;
  function alt(x, z) { var u = (x - m.x0) / PS, v = (z - m.z0) / PS; u = u < 0 ? 0 : u > NH - 1.001 ? NH - 1.001 : u; v = v < 0 ? 0 : v > NH - 1.001 ? NH - 1.001 : v; var a = u | 0, b = v | 0, o = b * NH + a; u -= a; v -= b; var A = H[o], B = H[o + 1], E = H[o + NH], F = H[o + NH + 1]; return u + v < 1 ? A + (B - A) * u + (E - A) * v : F + (E - F) * (1 - u) + (B - F) * (1 - v); }
  function nor(a, b) { var l = H[b * NH + Math.max(0, a - 1)], d = H[b * NH + Math.min(NH - 1, a + 1)], c = H[Math.max(0, b - 1) * NH + a], e = H[Math.min(NH - 1, b + 1) * NH + a], x = (l - d) / (2 * PS), z = (c - e) / (2 * PS), q = 1 / Math.hypot(x, 1, z); return [x * q, q, z * q]; }

  // ---- solo em textura: canais separados para as bordas ficarem macias
  var NC = m.nc, N2 = celular && !m.leve ? NC / 2 : NC /* a cidade leve já vem na metade */, pas = NC / N2, S = D.solo, tA = new Uint8Array(N2 * N2 * 4), tB = new Uint8Array(N2 * N2), o;
  for (j = 0; j < N2; j++) for (i = 0; i < N2; i++) { o = (j * pas * NC + i * pas); var c = S[o], k = (j * N2 + i); tA[k * 4] = c === 1 ? 255 : 0; tA[k * 4 + 1] = c === 2 || c === 3 ? 255 : 0; tA[k * 4 + 2] = c === 3 ? 255 : 0; tA[k * 4 + 3] = D.agua[o] * 17; tB[k] = c === 5 ? 1 : c === 6 ? 2 : c === 7 ? 3 : c === 8 ? 4 : 0; }
  var N3 = N2 / 2, tC = new Uint8Array(N3 * N3 * 4); for (j = 0; j < N2; j++) for (i = 0; i < N2; i++) { c = tB[j * N2 + i]; if (c) tC[((j >> 1) * N3 + (i >> 1)) * 4 + c - 1] += 63; } tB = null;
  function tex(d, n) { var x = new T.DataTexture(d, n, n, T.RGBAFormat); x.magFilter = T.LinearFilter; x.minFilter = T.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = celular ? 2 : 8; x.needsUpdate = true; return x; }
  var nd = m.nd, tD = new Uint8Array(nd * nd * 4); for (i = 0; i < nd * nd; i++) { tD[i * 4] = D.cpar[i]; tD[i * 4 + 1] = D.cqua[i]; tD[i * 4 + 2] = D.cagu[i]; tD[i * 4 + 3] = D.cest[i]; }
  var UT = { sA: { value: tex(tA, N2) }, sB: { value: tex(tC, N3) }, sC: { value: tex(tD, nd) }, org: { value: new T.Vector4(m.x0, m.z0, 1 / m.lado, 0) }, orc: { value: new T.Vector4(m.cx0, m.cz0, 1 / m.clado, 0) }, limite: { value: 0 } };
  var SOLO = 'uniform sampler2D sA,sB,sC;uniform vec4 org,orc;';
  function solo(x, z) { var a = Math.floor((x - m.x0) / m.lado * NC), b = Math.floor((z - m.z0) / m.lado * NC); return a < 0 || b < 0 || a >= NC || b >= NC ? 0 : S[b * NC + a]; }
  function agua(x, z) { var a = Math.floor((x - m.x0) / m.lado * NC), b = Math.floor((z - m.z0) / m.lado * NC); return centro('cagu', x, z) > 128 || (a >= 0 && b >= 0 && a < NC && b < NC && D.agua[b * NC + a] > 8); }
  function centro(canal, x, z) { var a = Math.floor((x - m.cx0) / m.clado * nd), b = Math.floor((z - m.cz0) / m.clado * nd); return a < 0 || b < 0 || a >= nd || b >= nd ? 0 : D[canal][b * nd + a]; }
  aviso(.5);

  // ---- céu
  var ceu = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: CL.uni(), vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
    fragmentShader: CL.GLSL + 'varying vec3 v;float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.26+ns(p*4.3+9.)*.15+ns(p*9.1+5.)*.09;}' +
      'void main(){vec3 d=normalize(v);vec3 c=ceuCor(vec3(d.x,max(d.y,.015),d.z));float m=max(0.,dot(d,solD)),y=max(d.y,0.);c+=solC*smoothstep(.99945,.9998,m)*6.*dia;' +
      'float noite=(1.-dia)*(1.-min(1.,molha*4.));vec3 q=d*230.,i=floor(q);c+=noite*step(.9972,h3(i))*smoothstep(.5,.08,length(fract(q)-.5))*smoothstep(.05,.3,y)*vec3(.5,.6,.85)*(.4+h3(i+3.));' +
      'vec2 w=d.xz/(y+.12)*1.25+vec2(t*.0045,t*.001);float f=fb(w),f2=fb(w+solD.xz*.10);float nu=smoothstep(.50,.74,f)*smoothstep(.02,.16,y);float som=clamp(.62+(f-f2)*3.2,.25,1.15);vec3 cn=ambC*1.05+solC*(.40*som+.5*pow(m,6.));cn=mix(cn,ceuCor(vec3(d.x,.03,d.z)),.45*(1.-smoothstep(.02,.25,y)));c=mix(c,cn,nu*mix(.35,.88,dia));gl_FragColor=fim(c);}' }));
  ceu.renderOrder = -100; ceu.frustumCulled = false; cena.add(ceu);

  // ---- terreno
  var TER = window.CriarChao(T, celular, celular ? 2 : 8), NBc = (NH - 1) / 64, mt = new T.ShaderMaterial({ uniforms: CL.uni(Object.assign({ ter: TER }, UT)), defines: celular ? { LEVE: 1 } : {}, vertexShader: 'varying vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: CL.GLSL + SOLO + 'uniform sampler2D ter;varying vec3 vW,vN;\n' +
      'vec3 cel(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 k=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h1(i+g),h1(i+g+17.3));float d=length(g+o-f);if(d<a){b=a;a=d;k=i+g;}else if(d<b)b=d;}return vec3(h1(k+3.1),h1(k+9.7),b-a);}\n' +
      'void main(){vec2 p=vW.xz;float d=length(vW-olho);vec3 n=normalize(vN);float per=1.-smoothstep(250.,900.,d),med=1.-smoothstep(1800.,6000.,d);' +
      'vec2 wp=(vec2(ns(p*.045),ns(p*.045+31.))-.5)*15.+(vec2(ns(p*.21),ns(p*.21+11.))-.5)*5.;vec4 A=texture2D(sA,(p+wp-org.xy)*org.z),B=texture2D(sB,(p+wp-org.xy)*org.z);' +
      'float g1=ns(p*.011),g2=ns(p*.07),g3=ns(p*.6),g4=ns(p*3.7)*per+.5*(1.-per);vec3 ce=cel(p*.0052+vec2(g1,ns(p*.011+5.))*.35);' +
      'vec3 campo=mix(vec3(.080,.122,.036),vec3(.162,.180,.070),ce.x*.75+.25*g2);campo=mix(campo,vec3(.205,.185,.095),smoothstep(.72,.95,ce.y)*.6);campo*=.80+.22*g2+.20*g3*(.3+.7*med)+.16*(g4-.5);campo*=mix(1.,.72,(1.-smoothstep(.02,.07,ce.z))*.7*med);' +
      'float lin=.5+.5*sin(dot(p,normalize(vec2(ce.x-.5,ce.y-.5)+.01))*.9);vec3 lav=mix(mix(vec3(.155,.180,.062),vec3(.225,.170,.098),step(.55,ce.y)),vec3(.100,.150,.042),step(.72,ce.x))*(.88+.16*lin*per+.14*g2);' +
      'float cp=ns(p*.085)*.55+ns(p*.21+7.)*.45;vec3 mata=mix(vec3(.020,.052,.016),vec3(.066,.112,.030),cp*.8+.25*g1);vec2 e=vec2(2.5,0.);float k1=ns((p+e.xy)*.085)*.55+ns((p+e.xy)*.21+7.)*.45,k2=ns((p+e.yx)*.085)*.55+ns((p+e.yx)*.21+7.)*.45;' +
      'vec3 ban=mix(vec3(.085,.125,.045),vec3(.155,.170,.075),g2*.6+g3*.4);vec3 exp_=vec3(.33,.205,.125)*(.75+.35*g2);' +
      'float nuc=1.-smoothstep(420.,900.,length(p-vec2(-10.,-120.)));vec3 urb=mix(vec3(.205,.185,.158),vec3(.092,.122,.046),smoothstep(.42,.60,ns(p*.11+3.)*.7+g3*.3-nuc*.35));urb=mix(urb,vec3(.245,.238,.222),smoothstep(.62,.72,ns(p*.16+21.)));urb*=.82+.25*g3+.12*(g4-.5);vec3 par=mix(vec3(.060,.120,.028),vec3(.110,.168,.046),g2*.5+g3*.3+g4*.2);' +
      'float fM=smoothstep(.36,.62,A.r),fU=smoothstep(.34,.62,A.g),oc=A.b;vec3 c=campo;c=mix(c,lav,smoothstep(.4,.6,B.r));c=mix(c,ban,smoothstep(.4,.6,B.g));c=mix(c,exp_,smoothstep(.4,.6,B.b));c=mix(c,par,smoothstep(.4,.6,B.a));c=mix(c,urb,fU);c=mix(c,mix(mata,campo*.75,per*.55),fM);' +
      'float p2=1.-smoothstep(30.,170.,d);if(p2>0.){vec4 Z=texture2D(ter,p/2.6),Z2=texture2D(ter,p.yx/11.3+.37);float vd=smoothstep(-.004,.022,c.g-c.r);c*=mix(1.,mix(.50+.98*Z.g,.42+1.16*Z.r,vd)*(.74+.52*mix(Z2.g,Z2.r,vd)),p2);c=mix(c,vec3(.20,.165,.125)*(.5+.9*Z.g),p2*vd*smoothstep(.60,.78,Z2.b)*.75);n=normalize(n+vec3(Z.b-.5,0.,Z.a-.5)*p2*.35*(1.-smoothstep(10.,60.,d)));}' +
      'float incl=1.-n.y;c=mix(c,mix(vec3(.17,.115,.08),vec3(.10,.085,.07),g2)*(.7+.5*g3),smoothstep(.17,.30,incl+.05*(g2-.5))*.85);' +
      'float agua=smoothstep(.42,.58,A.a+.0*g2);vec2 q=(p-orc.xy)*orc.z;vec2 bd=step(vec2(0.),q)*step(q,vec2(1.));if(bd.x*bd.y>0.){vec4 D=texture2D(sC,q);c=mix(c,par,smoothstep(.35,.65,D.r));vec3 pis=vec3(.16,.16,.165)*(.85+.2*g3+.2*(g4-.5));c=mix(c,pis,smoothstep(.35,.65,D.a));c=mix(c,vec3(.09,.19,.06),smoothstep(.35,.65,D.g));agua=smoothstep(.40,.60,D.b);}' +
      'c*=1.-molha*.28;n=normalize(n+fM*(1.-per*.6)*(1.-smoothstep(5000.,14000.,d))*vec3(cp-k1,0.,cp-k2)*2.6);float ao=1.-.30*oc*smoothstep(.3,.9,oc)-.12*fM;float s=d<9000.?sombra(vW,n):1.;vec3 r=c*luz(n,ao,s);' +
      'r+=c*vec3(1.,.60,.27)*acesa*(1.-dia*.75)*fU*(.10+.75*oc);r+=vec3(1.,.55,.22)*acesa*(1.-dia*.85)*oc*fU*.11*smoothstep(2500.,9000.,d);' +
      'if(agua>0.){vec3 v=(olho-vW)/d;vec2 o=vec2(ns(p*.35+t*vec2(.5,.2))-ns(p*.35+vec2(.8,0.)+t*vec2(.5,.2)),ns(p*.35+t*vec2(.1,.6))-ns(p*.35+vec2(0.,.8)+t*vec2(.1,.6)))*.10*(1.-smoothstep(600.,3500.,d))+(vec2(ns(p*.03+t*.05),ns(p*.03+9.-t*.04))-.5)*.03;vec3 na=normalize(vec3(o.x,1.,o.y)),rf=reflect(-v,na);rf.y=abs(rf.y);float fr=.16+.84*pow(1.-max(0.,dot(na,v)),5.);vec3 w=vec3(.050,.066,.058)*(ambC*.9+solC*.45*s);w=mix(w,mix(ceuCor(rf),espelho(rf,vW,3.2),.50),fr*.85);w+=solC*pow(max(0.,dot(rf,solD)),220.)*3.*s;r=mix(r,w,agua);}' +
      'vec2 bo=(p-org.xy)*org.z;float borda=min(min(bo.x,bo.y),min(1.-bo.x,1.-bo.y));r=nevoa(r,vW);r=mix(ceuCor(vec3((vW-olho).x,.01,(vW-olho).z)),r,smoothstep(0.,.062,borda+.02*(g1-.5)));gl_FragColor=fim(r);}' });
  var blocos = [], gT = new T.Group(); cena.add(gT);
  function geo(bx, bz, p) {
    var n = 64 / p, P = [], N = [], I = [], a, b, v, q; function pto(a, b, baixa) { var ia = bx * 64 + a * p, ib = bz * 64 + b * p; v = nor(ia, ib); P.push(m.x0 + ia * PS, H[ib * NH + ia] - baixa, m.z0 + ib * PS); N.push(v[0] * 127, v[1] * 127, v[2] * 127); }
    for (b = 0; b <= n; b++) for (a = 0; a <= n; a++) pto(a, b, 0); for (b = 0; b < n; b++) for (a = 0; a < n; a++) { q = b * (n + 1) + a; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    [[0, 0, 1, 0], [n, 0, 0, 1], [n, n, -1, 0], [0, n, 0, -1]].forEach(function (l) { var s = P.length / 3; for (a = 0; a <= n; a++) pto(l[0] + l[2] * a, l[1] + l[3] * a, 10 * p + 6); for (a = 0; a < n; a++) { var t0 = (l[1] + l[3] * a) * (n + 1) + l[0] + l[2] * a, t1 = (l[1] + l[3] * (a + 1)) * (n + 1) + l[0] + l[2] * (a + 1); I.push(t0, t1, s + a, t1, s + a + 1, s + a); } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); g.setIndex(I); return g;
  }
  for (j = 0; j < NBc; j++) for (i = 0; i < NBc; i++) { var me = new T.Mesh(geo(i, j, 8), mt); me.matrixAutoUpdate = false; me.renderOrder = -60; me.geometry.computeBoundingSphere(); blocos.push({ i: i, j: j, m: me, l: 8, g: { 8: me.geometry }, x: m.x0 + (i + .5) * 64 * PS, z: m.z0 + (j + .5) * 64 * PS }); gT.add(me); }
  var DL = celular ? [1700, 3600, 8000] : [3400, 7000, 14000];
  function niveis(cam, todos) { var f = 0; blocos.forEach(function (b) { var d = Math.max(0, Math.hypot(b.x - cam.position.x, b.z - cam.position.z) - 1448) + Math.max(0, cam.position.y - 1200) * .6, l = d < DL[0] ? 1 : d < DL[1] ? 2 : d < DL[2] ? 4 : 8; if (l === b.l || (f > 2 && !todos)) return; if (!b.g[l]) { f++; b.g[l] = geo(b.i, b.j, l); b.g[l].computeBoundingSphere(); } b.m.geometry = b.g[l]; b.l = l; }); }

  // ---- sombra do sol: um mapa de profundidade em volta do ponto olhado, refeito só quando ele anda ou o sol muda
  var NS = celular ? 2048 : Math.min(4096, ren.capabilities.maxTextureSize), rs = new T.WebGLRenderTarget(NS, NS, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RedFormat }); /* a cor do mapa de sombra nunca é lida: 1 canal em vez de 4 */ rs.depthTexture = new T.DepthTexture(NS, NS, T.UnsignedIntType); rs.depthTexture.minFilter = rs.depthTexture.magFilter = T.NearestFilter;
  CL.U.sMap.value = rs.depthTexture; CL.U.sPx.value = 1 / NS; var cs = new T.OrthographicCamera(-1, 1, 1, -1, 1, 9000), fs = { x: 1e9, z: 0, r: 0, d: new T.Vector3() }, lanca = [], vz = new T.Scene(); vz.matrixAutoUpdate = false; var PROF = 'void main(){gl_FragColor=vec4(1.);}';
  // vivo = só entra na sombra de perto, refeita a todo quadro (carros andando e gente)
  function lancador(o, vs, un, fs, vivo, pronto) { var mm = pronto || new T.ShaderMaterial({ uniforms: CL.uni(un || {}), vertexShader: vs, fragmentShader: fs || PROF, side: T.DoubleSide }); lanca.push({ o: o, m: mm, v: !!vivo }); return mm; }
  // quem sai da cena (janela do celular) deixa de lançar sombra; o material fica para quem o passou pronto
  function solta(o) { for (var i = lanca.length - 1; i >= 0; i--) if (lanca[i].o === o) lanca.splice(i, 1); }
  function pinta(cs, alvo, n, x, z, raio, vivos) {
    var s = CL.U.solD.value, y = alt(x, z); cs.left = cs.bottom = -raio; cs.right = cs.top = raio; cs.near = 1; cs.far = 5000; cs.position.set(x + s.x * 2500, y + s.y * 2500, z + s.z * 2500); cs.up.set(0, 1, 0); cs.lookAt(x, y, z); if (vivos) { cs.near = 2300; cs.far = 2700; } cs.updateMatrixWorld(); cs.updateProjectionMatrix();
    var tx = 2 * raio / n, v = new T.Vector3(0, 0, 0).applyMatrix4(cs.matrixWorldInverse); cs.left -= v.x % tx; cs.right -= v.x % tx; cs.top -= v.y % tx; cs.bottom -= v.y % tx; cs.updateProjectionMatrix();
    var guarda = [], L = lanca.filter(function (l) { return vivos || !l.v; }), pais = []; L.forEach(function (l) { l.o.traverse(function (k) { if (k.isMesh) { guarda.push([k, k.material]); k.material = l.m; } }); }); L.forEach(function (l) { var p = l.o, ok = true; while (p) { if (!p.visible) ok = false; p = p.parent; } if (ok) vz.children.push(l.o); });
    var av = ren.autoClear; ren.autoClear = true; ren.setRenderTarget(alvo); ren.info.render.frame++; /* sem isto o three não reenvia árvores e carros que mudaram neste quadro */ ren.render(vz, cs); ren.setRenderTarget(null); ren.autoClear = av; vz.children.length = 0; guarda.forEach(function (g) { g[0].material = g[1]; }); return tx;
  }
  function sombreia(x, z, raio, forca) {
    var s = CL.U.solD.value; raio = Math.max(70, Math.min(celular ? 1100 : 2400, raio)); raio = Math.pow(1.35, Math.ceil(Math.log(raio) / Math.log(1.35)));
    if (!forca && Math.hypot(x - fs.x, z - fs.z) < raio * .16 && raio === fs.r && fs.d.distanceToSquared(s) < 1e-6) return; fs.x = x; fs.z = z; fs.r = raio; fs.d.copy(s);
    CL.U.sOn.value = 0; var tx = pinta(cs, rs, NS, x, z, raio, false); CL.U.sMat.value.multiplyMatrices(cs.projectionMatrix, cs.matrixWorldInverse); CL.U.sBi.value.set((.10 + tx * .55) / 4999, .06 + tx * 1.1); CL.U.sOn.value = 1;
  }
  // segunda camada: nítida, em volta de quem anda ou dirige
  var r2 = null, n2 = 0, c2 = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000); function detalhe(n) { n2 = celular ? 0 : n; CL.U.sCf2.value.w = 0; if (r2) { r2.dispose(); r2 = null; } if (!n2) return; r2 = new T.WebGLRenderTarget(n2, n2, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, format: T.RedFormat }); r2.depthTexture = new T.DepthTexture(n2, n2, T.UnsignedIntType); r2.depthTexture.minFilter = r2.depthTexture.magFilter = T.NearestFilter; CL.U.sMap2.value = r2.depthTexture; }
  function sombraPerto(x, z, raio) { if (!n2 || !raio) { CL.U.sCf2.value.w = 0; return; } CL.U.sCf2.value.w = 0; var g = CL.U.sMap2.value; CL.U.sMap2.value = null; var tx = pinta(c2, r2, n2, x, z, raio, true); CL.U.sMap2.value = g; CL.U.sMat2.value.multiplyMatrices(c2.projectionMatrix, c2.matrixWorldInverse); CL.U.sCf2.value.set(1 / n2, (.035 + tx * .9) / 400, .02 + tx * 1.1, 1); CL.U.sPn.value.set(CL.U.ultra.value, .6 / (2 * raio), 400 * .0125 / (2 * raio), 0); }
  return { D: D, m: m, alt: alt, solo: solo, agua: agua, centro: centro, UT: UT, TER: TER, SOLO: SOLO, niveis: niveis, lancador: lancador, solta: solta, sombreia: sombreia, sombraPerto: sombraPerto, detalhe: detalhe, ceu: ceu, leve: celular, terreno: gT };
};
