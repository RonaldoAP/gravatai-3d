/* Clima: dia, fim de tarde e noite num conjunto de uniformes usado por todos os materiais, com névoa, sombra do sol e acabamento de cor. x = leste, z = sul (sol ao norte). */
window.CLIMA = window.ARENA_CLIMA = (function (T) {
  'use strict';
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };
  var M = {
    dia: { dia: 1, acesa: 0, neb: 21000, solD: V(.50, .74, -.46), solC: V(2.75, 2.52, 2.10), ambC: V(.50, .64, .86), nev: V(.46, .65, .90), alto: V(.075, .225, .62) },
    tarde: { dia: 1, acesa: .8, neb: 17000, solD: V(-.78, .34, -.50), solC: V(4.6, 2.45, 1.10), ambC: V(.56, .55, .70), nev: V(.98, .60, .40), alto: V(.16, .24, .50) },
    noite: { dia: 0, acesa: 1, neb: 15000, solD: V(.42, .72, -.50), solC: V(.060, .078, .125), ambC: V(.040, .054, .092), nev: V(.026, .036, .068), alto: V(.0035, .0075, .022) }
  };
  Object.keys(M).forEach(function (k) { M[k].molha = M[k].chove = 0; }); var dur = 1.6, NUM = ['dia', 'acesa', 'neb', 'molha', 'chove'], VEC = ['solD', 'solC', 'ambC', 'nev', 'alto'], U = {}, a = M.dia, de = null, para = null, t = 1, nome = 'dia', tempo = 'limpo', ouve = [];
  // tempo escolhido nos ajustes: chuva fecha o céu e molha o chão; neblina encurta a vista
  function mistura(n, w, b) { b = b || M[n]; if (w === 'limpo') return b; var r = {}, z = w === 'neblina', cz = V(1, 1.03, 1.08).multiplyScalar(b.dia < .5 ? .020 : n === 'tarde' ? .40 : z ? .62 : .40), L = function (a, c, k) { return a.clone().lerp(c, k); }; NUM.forEach(function (c) { r[c] = b[c]; }); r.neb = z ? (b.dia < .5 ? 230 : 260) : 2600; r.molha = z ? .25 : 1; r.chove = z ? 0 : 1; if (b.dia > .5) r.acesa = Math.max(b.acesa, z ? .35 : .30); r.solD = b.solD.clone(); r.solC = b.solC.clone().multiplyScalar(z ? .22 : .10); r.ambC = b.dia < .5 ? b.ambC.clone().multiplyScalar(1.15) : L(b.ambC, V(.80, .84, .90), .75).multiplyScalar(z ? 1.25 : .86); r.nev = L(b.nev, cz, n === 'tarde' ? .75 : .95); r.alto = L(b.alto, cz.clone().multiplyScalar(z ? .97 : .62), .95); return r; }
  Object.keys(M).forEach(function (k) { M[k].solD.normalize(); });
  NUM.forEach(function (k) { U[k] = { value: a[k] }; }); VEC.forEach(function (k) { U[k] = { value: a[k].clone() }; });
  U.rente = { value: 0 }; U.cru = { value: 0 }; U.env = { value: null }; U.envC = { value: new T.Vector4(0, 0, 0, 0) }; U.olho = { value: V(0, 0, 0) }; U.t = { value: 0 }; U.sMap = { value: null }; U.sMat = { value: new T.Matrix4() }; U.sPx = { value: 1 / 2048 }; U.sOn = { value: 0 }; U.sBi = { value: new T.Vector2(.0001, .1) }; U.sMap2 = { value: null }; U.sMat2 = { value: new T.Matrix4() }; U.sCf2 = { value: new T.Vector4(1 / 2048, .0001, .02, 0) }; U.ultra = { value: 0 }; U.sPn = { value: new T.Vector4(0, 0, 0, 0) };
  var GLSL = 'uniform float dia,acesa,neb,t,sPx,sOn;uniform vec2 sBi;uniform vec3 solD,solC,ambC,nev,alto,olho;uniform sampler2D sMap,sMap2;uniform mat4 sMat,sMat2;uniform vec4 sCf2,sPn;uniform float molha,chove,rente,cru;uniform samplerCube env;uniform vec4 envC;\n' +
    'float grao_(){return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));}void surge(vec3 p,float a){if(rente>.5&&a>1.){float f=1.-smoothstep(a*.74,a,length(p.xz-olho.xz));if(grao_()>=f)discard;}}\n' +
    'float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n' +
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n' +
    'vec3 ceuCor(vec3 d){float y=max(d.y,0.),m=max(0.,dot(normalize(d),solD));vec3 c=mix(nev,mix(nev,alto,.78),smoothstep(0.,.20,y));c=mix(c,alto,smoothstep(.12,.70,y));c+=solC*(pow(m,6.)*.07+pow(m,48.)*.14)*dia+(1.-dia)*vec3(.060,.038,.018)*exp(-y*11.);return c;}\n' +
    'vec3 nevoa(vec3 c,vec3 p){vec3 v=p-olho;float d=length(v);float nb=neb*(1.+max(0.,olho.y-250.)/2600.);float f=1.-exp(-pow(d/nb,1.55)*(1.15-.35*clamp(p.y/300.,0.,1.)));vec3 dv=v/d;float sf=pow(max(0.,dot(dv,solD)),5.);vec3 fc=ceuCor(vec3(v.x,d*.015,v.z)/d)+solC*sf*.075*dia;f=clamp(f,0.,1.);c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),f*.45);return mix(c,fc,f);}\n' +
    'float sombraL(vec3 p,vec3 n){if(sOn<.5)return 1.;vec4 q=sMat*vec4(p+n*sBi.y,1.);vec3 s=q.xyz*.5+.5;vec2 b=abs(q.xy);float fora=smoothstep(.86,.98,max(b.x,b.y));if(fora>=1.||s.z>1.)return 1.;float r=0.,z=s.z-sBi.x;vec2 k=s.xy/sPx-.5,f=fract(k),o=(floor(k)+.5)*sPx;\n' +
    '#ifdef LEVE\nvec4 w=vec4(step(z,texture2D(sMap,o).r),step(z,texture2D(sMap,o+vec2(sPx,0.)).r),step(z,texture2D(sMap,o+vec2(0.,sPx)).r),step(z,texture2D(sMap,o+vec2(sPx)).r));r=mix(mix(w.x,w.y,f.x),mix(w.z,w.w,f.x),f.y);\n' +
    '#else\nfor(int j=-1;j<3;j++)for(int i=-1;i<3;i++){float a=step(z,texture2D(sMap,o+vec2(float(i),float(j))*sPx).r);float wx=i==-1?1.-f.x:i==2?f.x:1.,wy=j==-1?1.-f.y:j==2?f.y:1.;r+=a*wx*wy;}r/=9.;\n#endif\nreturn mix(r,1.,fora);}\n' +
    '#ifdef LEVE\nfloat sombra(vec3 p,vec3 n){return sombraL(p,n);}\n#else\nfloat sombra(vec3 p,vec3 n){if(sCf2.w<.5)return sombraL(p,n);vec4 q=sMat2*vec4(p+n*sCf2.z,1.);vec2 b=abs(q.xy);float m=max(b.x,b.y);if(m>=.98||abs(q.z)>=1.)return sombraL(p,n);float z=q.z*.5+.5-sCf2.y,px=sCf2.x,r=0.,g=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));mat2 R=mat2(cos(g),sin(g),-sin(g),cos(g));vec2 u=q.xy*.5+.5;if(sPn.x>.5){float zb=0.,nb=0.;for(int i=0;i<8;i++){float f=sqrt((float(i)+.5)/8.),a=float(i)*2.39996+1.3;float d=texture2D(sMap2,u+R*vec2(cos(a),sin(a))*f*sPn.y).r;if(d<z){zb+=d;nb+=1.;}}if(nb<.5)r=1.;else{zb/=nb;float pr=clamp((z-zb)*sPn.z,px*1.3,px*44.);for(int i=0;i<16;i++){float f=sqrt((float(i)+.5)/16.),a=float(i)*2.39996;r+=step(z,texture2D(sMap2,u+R*vec2(cos(a),sin(a))*f*pr).r);}r/=16.;}}else{for(int i=0;i<9;i++){float f=sqrt((float(i)+.5)/9.),a=float(i)*2.39996;r+=step(z,texture2D(sMap2,u+R*vec2(cos(a),sin(a))*f*px*1.9).r);}r/=9.;}return m>.88?mix(r,sombraL(p,n),smoothstep(.88,.98,m)):r;}\n#endif\n' +
    // luz rebatida: de cima vem o céu (mais claro do lado do sol), de baixo o chão iluminado, e a parede na sombra recebe um pouco da que está no sol em frente
    'vec3 luz(vec3 n,float ao,float s){float l=max(0.,dot(n,solD)),k=clamp(n.y*.5+.5,0.,1.);vec3 ch=ambC*.30+solC*max(solD.y,0.)*vec3(.120,.108,.086),cs=ambC*(.96+.26*dot(n.xz,solD.xz));return mix(ch,cs,k)*ao+solC*l*s+solC*vec3(.050,.046,.039)*max(0.,dot(n.xz,-solD.xz))*ao;}\n' +
    // curva de câmera: o claro chega ao branco aos poucos e a cor não vira outra
    'vec3 curva_(vec3 c){return (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);}vec3 tom(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-4;return mix(curva_(c),c*(curva_(vec3(m)).x/m),.42);}\n' +
    // cru: 0 = cor pronta para a tela; 1 = guarda a luz inteira para o acabamento; 2 = guarda para o reflexo, em 8 bits
    'vec4 fim(vec3 c){c=max(c,0.)*.70;if(cru>1.5)return vec4(pow(min(c*.25,1.),vec3(.4545)),1.);if(cru>.5)return vec4(pow(min(c,24.),vec3(.4545)),1.);return vec4(pow(clamp(tom(c),0.,1.),vec3(.4545)),1.);}\n' +
    // reflexo: a cidade em volta (cubo pequeno refeito aos poucos) e, onde não há nada, o céu
    'vec4 cidade_(vec3 r,vec3 p,float b){vec3 o=p-envC.xyz;float f=envC.w*(1.-smoothstep(45.,90.,length(o)));vec4 e=textureCube(env,normalize(r*24.+clamp(o,-18.,18.)),b);return vec4(pow(e.rgb/max(e.a,.02),vec3(2.2))*5.714,e.a*f);}vec3 espelho(vec3 r,vec3 p,float b){vec3 c=ceuCor(vec3(r.x,max(r.y,.01),r.z));vec4 e=cidade_(r,p,b);return mix(c,e.rgb,e.a);}\n' +
    '#ifdef LEVE\n#define REFLEXO_SECO(r,p) ceuCor(r)\n#else\n#define REFLEXO_SECO(r,p) espelho(r,p,2.5)\n#endif\n' +
    // relevo: inclina a normal conforme a altura h (em metros), sem textura de normal
    '#ifndef LEVE\nvec3 relevo(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)+n*1e-9);}\n#endif\n' +
    'float solNaBoca(vec3 p){return 1.;}float solNaEsplanada(vec3 p){return 1.;}\n';
  // relógio: a cor e o sol de qualquer hora saem da mistura de dia, fim de tarde e noite. O sol nasce a leste (x) às 6h12, passa ao norte (-z) e se põe às 18h48.
  var ss = function (a, b, x) { var k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, hr = 12, desde = 0, BASE = M.dia, DUR = 48 * 60;
  function base(h) {
    var th = (h - 6.2) / 12.6 * Math.PI, e = Math.sin(th), k = ss(.10, .55, e), nk = ss(.03, -.16, e), D = M.dia, A = M.tarde, N = M.noite, r = {};
    NUM.forEach(function (c) { var v = A[c] + (D[c] - A[c]) * k; r[c] = v + (N[c] - v) * nk; }); VEC.forEach(function (c) { r[c] = A[c].clone().lerp(D[c], k).lerp(N[c], nk); });
    r.solD = V(Math.cos(th) * .86, Math.max(e, .05) * .85, -.46).normalize().lerp(N.solD, nk).normalize(); r.acesa = Math.max(ss(.22, -.02, e), nk); r.molha = r.chove = 0;
    r.nome = nk > .5 ? 'noite' : k < .5 ? 'tarde' : 'dia'; return r;
  }
  function aplica(k) { NUM.forEach(function (c) { U[c].value = de[c] + (para[c] - de[c]) * k; }); VEC.forEach(function (c) { U[c].value.lerpVectors(de[c], para[c], k); }); U.solD.value.normalize(); }
  return {
    U: U, GLSL: GLSL, GLSL_G: 'uniform float dia,acesa;uniform vec3 solD,solC,ambC;float solNaBoca(vec3 p){return 1.;}\n', nome: function () { return nome; }, mudando: function () { return t < 1; }, ouvir: function (f) { ouve.push(f); f(nome); },
    uni: function (o) { return Object.assign(o || {}, U); },
    mudar: function (n, ja) { if (M[n]) this.horario(n === 'dia' ? 12 : n === 'tarde' ? 17.6 : 21, ja); },
    // h em horas (0 a 24). Passos pequenos do relógio entram devagar (3 s); trocar a hora ou o tempo leva 1,6 s
    horario: function (h, ja, rapido) { hr = ((h % 24) + 24) % 24; desde = 0; var b = base(hr), era = nome; de = {}; NUM.forEach(function (c) { de[c] = U[c].value; }); VEC.forEach(function (c) { de[c] = U[c].value.clone(); }); BASE = b; nome = b.nome; para = mistura(nome, tempo, b); dur = rapido ? 1.6 : 3; t = ja ? 1 : 0; if (ja) aplica(1); if (nome !== era || ja || rapido) ouve.forEach(function (f) { f(nome); }); },
    hora: function () { return hr; },
    tempo: function (w, ja) { if (w === undefined) return tempo; tempo = w; this.horario(hr, ja, true); },
    quadro: function (dt, cam) { U.olho.value.copy(cam.position); U.t.value += dt; desde += dt; hr = (hr + dt * 24 / DUR) % 24; if (desde > 20 && t >= 1) this.horario(hr); if (para && tempo !== 'limpo' && t >= 1) U.neb.value = Math.max(para.neb, Math.min(BASE.neb, (cam.position.y - 45) * (tempo === 'neblina' ? 2.4 : 6))); if (t >= 1 || !para) return; t = Math.min(1, t + dt / dur); aplica(t * t * (3 - 2 * t)); }
  };
})(THREE);
