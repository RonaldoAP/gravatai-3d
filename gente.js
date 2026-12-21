/* Pessoas: jogadores e torcida. Figuras próprias (scripts/gente.py), com ossos, roupas pintadas no shader e sprites tirados dos próprios modelos para quem está longe. */
window.CriarGente = function (T, ren, celular) {
  'use strict';
  var D = window.ARENA_GENTE, CL = window.ARENA_CLIMA, ESC = window.ESCUDOS_IMG || {}, bin = atob(D.b), by = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i); D.b = null;
  var pecas = {}; D.p.forEach(function (p) { pecas[p.s + p.n + p.l] = p; });
  // moradores realistas (scripts/gente_real.py): corpo MakeHuman com textura própria, mesmos 15 ossos e juntas padrão
  var RE = window.GRV_REAL, rb = null; if (RE) { rb = RE.b; if (typeof rb === 'string') { var bn = atob(rb); rb = new Uint8Array(bn.length); for (i = 0; i < bn.length; i++) rb[i] = bn.charCodeAt(i); } RE.b = null; }
  var C = function (h) { return new T.Color(h).convertSRGBToLinear(); }, V = function (x, y, z) { return new T.Vector3(x, y, z); }, lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // ---- geometria: junta as peças de uma pessoa
  function montarReal(id, l) {
    var ps = RE.p.filter(function (p) { return p.a === id && p.l === l; }), nv = 0, ni = 0; ps.forEach(function (p) { nv += p.v; ni += p.i; });
    var P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), Q = new Uint8Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), U = new Uint16Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = 0, k = 0;
    ps.forEach(function (p) { var o = p.o, i; P.set(new Int16Array(rb.buffer.slice(o, o += p.v * 6)), v * 3); N.set(new Int8Array(rb.buffer.slice(o, o += p.v * 3)), v * 3); for (i = 0; i < p.v; i++) { Q[(v + i) * 2] = rb[o + i]; Q[(v + i) * 2 + 1] = p.r; } o += p.v; B.set(rb.subarray(o, o += p.v * 4), v * 4); W.set(rb.subarray(o, o += p.v * 4), v * 4); U.set(new Uint16Array(rb.buffer.slice(o, o += p.v * 4)), v * 2); var ix = new Uint16Array(rb.buffer.slice(o, o + p.i * 2)); for (i = 0; i < p.i; i++) I[k + i] = ix[i] + v; v += p.v; k += p.i; });
    return { position: new T.BufferAttribute(P, 3), normal: new T.BufferAttribute(N, 3, true), q: new T.BufferAttribute(Q, 2), bi: new T.BufferAttribute(B, 4), bw: new T.BufferAttribute(W, 4, true), uv: new T.BufferAttribute(U, 2, true), index: new T.BufferAttribute(I, 1) };
  }
  function montar(sexo, nomes, l) {
    if (typeof nomes === 'string' && nomes.slice(0, 2) === 'R:') return montarReal(nomes.slice(2), l);
    var ps = nomes.map(function (n) { var p = pecas[sexo + n + l]; if (!p) throw Error('peça ' + sexo + n); return p; }), nv = 0, ni = 0; ps.forEach(function (p) { nv += p.v; ni += p.i; });
    var P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), Q = new Uint8Array(nv * 2), B = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = 0, k = 0;
    ps.forEach(function (p) { var o = p.o; P.set(new Int16Array(by.buffer.slice(o, o += p.v * 6)), v * 3); N.set(new Int8Array(by.buffer.slice(o, o += p.v * 3)), v * 3); for (var i = 0; i < p.v; i++) { Q[(v + i) * 2] = by[o + i]; Q[(v + i) * 2 + 1] = p.r; } o += p.v; B.set(by.subarray(o, o += p.v * 4), v * 4); W.set(by.subarray(o, o += p.v * 4), v * 4); var ix = new Uint16Array(by.buffer.slice(o, o + p.i * 2)); for (i = 0; i < p.i; i++) I[k + i] = ix[i] + v; v += p.v; k += p.i; });
    return { position: new T.BufferAttribute(P, 3), normal: new T.BufferAttribute(N, 3, true), q: new T.BufferAttribute(Q, 2), bi: new T.BufferAttribute(B, 4), bw: new T.BufferAttribute(W, 4, true), index: new T.BufferAttribute(I, 1) };
  }
  function geometria(at, inst) { var ge = inst ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); for (var n in at) if (n === 'index') ge.setIndex(at[n]); else ge.setAttribute(n, at[n]); return ge; }

  // ---- números e escudos da camisa: 11 números claros, 11 com contorno escuro, dois escudos
  var cv = document.createElement('canvas'); cv.width = 1408; cv.height = 256; (function () { var x = cv.getContext('2d'); x.font = '800 124px "Roboto Condensed",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (var i = 0; i < 11; i++) { x.strokeStyle = '#0a0f16'; x.lineWidth = 12; x.strokeText(i + 1, i * 128 + 64, 68); x.fillStyle = '#fff'; x.fillText(i + 1, i * 128 + 64, 68); } [ESC.gre, ESC.fla].forEach(function (e, i) { if (!e) return; var k = Math.min(116 / e.width, 120 / e.height); x.drawImage(e, i * 128 + 64 - e.width * k / 2, 192 - e.height * k / 2, e.width * k, e.height * k); }); })();
  var tx = new T.CanvasTexture(cv); tx.anisotropy = 8;
  // sobrenomes comuns, inventados para a simulação: não são os jogadores reais
  var NOMES = ['MARTINS', 'TEIXEIRA', 'BARBOSA', 'CARDOSO', 'MOREIRA', 'FREITAS', 'AZEVEDO', 'PACHECO', 'DUARTE', 'VARGAS', 'FONTES', 'MENDES', 'BATISTA', 'CORREIA', 'NOGUEIRA', 'PEIXOTO', 'MACEDO', 'TAVARES', 'QUEIROZ', 'ROCHA', 'FARIAS', 'BRITO'], cn = document.createElement('canvas'); cn.width = 512; cn.height = 22 * 64; (function () { var x = cn.getContext('2d'); x.font = '800 56px "Roboto Condensed",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; NOMES.forEach(function (n, i) { if (x.letterSpacing !== undefined) x.letterSpacing = '3px'; x.strokeStyle = '#0a0f16'; x.lineWidth = 7; x.strokeText(n, 256, i * 64 + 35, 480); x.fillStyle = '#fff'; x.fillText(n, 256, i * 64 + 35, 480); }); })(); var txN = new T.CanvasTexture(cn); txN.anisotropy = 8;

  // ---- material
  var GL_OSSO = 'uniform mat4 ossos[15];attribute vec4 bi,bw;mat4 osso(){return ossos[int(bi.x)]*bw.x+ossos[int(bi.y)]*bw.y+ossos[int(bi.z)]*bw.z+ossos[int(bi.w)]*bw.w;}\n';
  var VS = function (inst) {
    return CL.GLSL_G + GL_OSSO + 'attribute vec2 q;uniform float real;varying vec2 vU;' + (inst ? 'attribute vec4 ip;attribute vec4 ir;' : '') + 'varying vec3 vB,vN,vP,vBN;varying vec2 vQ;varying float vT;void main(){vB=position*' + (1 / 8192).toFixed(10) + ';vU=uv;vBN=normal;vQ=vec2(q.x/255.,q.y);vT=0.;float s_=smoothstep(1.50,1.585,vB.y)*(1.-real);vec3 h_=vB;h_.x*=mix(1.,.915,s_);h_.z=mix(h_.z,(h_.z+.006)*.955-.006,s_);h_.y-=s_*(vB.y-1.54)*.045;mat4 M=osso();vec3 p=(M*vec4(h_,1.)).xyz,n=mat3(M)*normal;' +
      (inst ? 'p*=ir.z;p=vec3(p.x*ir.y+p.z*ir.x,p.y,-p.x*ir.x+p.z*ir.y)+ip.xyz;n=vec3(n.x*ir.y+n.z*ir.x,n.y,-n.x*ir.x+n.z*ir.y);vT=ir.w;' : '') + 'vec4 w=modelMatrix*vec4(p,1.);vP=p;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;vP=w.xyz;}';
  };
  var FS = CL.GLSL_G + 'uniform vec3 pele,cabelo,c1,c2,c3,calca,meia,meia2,sapato,sola,ace,iris;uniform vec4 tipo;uniform vec4 num;uniform vec3 OM;uniform float boca,barba,fem,neutro,luz,alto7,fora;uniform sampler2D tx,txN;uniform float nome,mov,fase,suor,real,clube,bermuda;uniform sampler2D pel;varying vec2 vU;varying vec3 vB,vN,vP,vBN;varying vec2 vQ;varying float vT;\n' +
    'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n' +
    'float LP;float faixa(float x,float a,float b){float w=LP*.7+.0002;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}\n' +
    'vec4 selo(vec2 u,vec2 c){if(u.x<.03||u.y<.03||u.x>.97||u.y>.97)return vec4(0.);return texture2D(tx,vec2((c.x+u.x)/11.,(c.y+u.y)/2.));}\n' +
    'void main(){vec3 B=vB,n=normalize(vN),ol=normalize(cameraPosition-vP);float lado=abs(B.x),R=vQ.y,ao=vQ.x,esp=.04,bri=14.,sss=0.,emi=0.;LP=length(fwidth(B));vec3 a=pele;float d7=length(cameraPosition-vP),fino=1.-smoothstep(5.,14.,d7);\n' +
    // realistas: a cor vem da textura (acervo CC0 do MakeHuman); cabelo, sobrancelha e cílios recortados pelo alfa
    'if(real>.5){vec4 tp=texture2D(pel,vU);if(!gl_FrontFacing)n=-n;if((R>4.5&&R<5.5)||R>6.5){if(tp.a<.5)discard;}a=pow(tp.rgb,vec3(2.2));' +
    // camisa de torcedor (só as cores, sem escudo, número ou patrocínio): vT 1 = tricolor de listras verticais, vT 2 = vermelha com gola branca
    'if(bermuda>.5&&R>.5&&R<1.5&&B.y<.49)discard;float vt=max(vT,clube);'+
    // camisa de clube (só as cores, sem escudo, número ou patrocínio): 1 tricolor de listras verticais, 2 vermelha com gola branca,
    // 3 verde com faixa diagonal preta debruada de amarelo (preto, verde e amarelo; desenho estimado), 4 amarela com gola e punhos verdes
    'if(vt>.5&&R>.5&&R<1.5&&B.y>.97){float lo=dot(a,vec3(.3,.59,.11)),sh=clamp(.80+lo*1.1,.80,1.08);vec3 tc;if(vt<1.5){float sx=fract(B.x/.12+.25);tc=sx<.40?vec3(.004,.20,.62):(sx<.47||sx>.93)?vec3(.80):vec3(.012);if(lado>.21)tc=vec3(.012);}'+
    'else if(vt<2.5){tc=vec3(.56,.006,.014);if(B.y>1.405&&lado<.095)tc=vec3(.80);}'+
    'else if(vt<3.5){tc=vec3(.012,.20,.045);float dg=abs(B.x*.85+(B.y-1.22)*.75);if(dg<.045)tc=vec3(.010);else if(dg<.062)tc=vec3(.86,.60,.012);if(B.y>1.405&&lado<.095)tc=vec3(.010);}'+
    'else{tc=vec3(.88,.58,.012);if(B.y>1.405&&lado<.095)tc=vec3(.010,.26,.06);}a=tc*sh*(.97+.06*ru(vec2(B.x*90.,B.y*90.))*fino);}' +
    'if(R<.5){sss=1.;esp=.06;bri=20.;}else if(R<1.5){esp=.03;a*=.92+.10*ru(vec2(B.x*60.+B.z*40.,B.y*50.))*fino;}else if(R<4.5){esp=.14;bri=34.;}else if(R<5.5){esp=0.;vec3 h=normalize(ol+normalize(vec3(.2,1.,.25)));emi=pow(max(0.,dot(n,h)),20.)*.08;a*=1.15;}else if(R<6.5){float lo=dot(a,vec3(.3,.59,.11));a=mix(vec3(lo),a,.5+.5*smoothstep(.35,.15,lo))*1.2;esp=.45;bri=90.;ao=max(ao,.7);}else{a*=.7;ao=1.;}}\n' +
    'else if(R<.5){sss=1.;esp=.07+.16*suor*(.4+.6*ru(B.xy*70.));bri=18.+22.*suor;a*=.96+.08*ru(B.xy*30.);if(B.y>1.5){float f=smoothstep(.02,.06,B.z);' +
    'vec2 ch=vec2((lado-.050)/.026,(B.y-1.625)/.022);a=mix(a,a*vec3(1.10,.78,.72),.50*f*exp(-dot(ch,ch)));vec2 nr=vec2(B.x/.018,(B.y-1.632)/.016);a=mix(a,a*vec3(1.08,.82,.77),.40*f*exp(-dot(nr,nr)));' +
    'vec2 or=vec2((lado-.1)/.016,(B.y-1.65)/.034);a=mix(a,a*vec3(1.06,.78,.72),.5*exp(-dot(or,or))*(1.-f));' +
    'float my=1.5905+5.*B.x*B.x,l1=length(vec2(B.x/.0270,(B.y-my)/.0125)),fr=step(.075,B.z);vec3 lb=mix(pele*vec3(.86,.55,.52),vec3(.62,.10,.10),fem*.45);a=mix(a,lb,fr*(1.-smoothstep(.80,1.02,l1))*(.65+.25*fem));' +
    'float ln=1.-smoothstep(.0009,.0022,abs(B.y-my+.0004));a=mix(a,pele*vec3(.22,.10,.09),fr*ln*(1.-smoothstep(.024,.031,lado))*(1.-boca));' +
    'float ab=length(vec2(B.x/.0215,(B.y-my+.0035)/.0135));float dn=step(my+.0015,B.y)*step(lado,.0165);vec3 bc=mix(vec3(.16,.025,.03),vec3(.90,.88,.83),dn);bc=mix(bc,vec3(.62,.19,.19),(1.-smoothstep(.5,.8,length(vec2(B.x/.015,(B.y-my+.0125)/.006)))));a=mix(a,bc,fr*boca*(1.-smoothstep(.88,1.,ab)));' +
    'float bz=(1.-smoothstep(1.606,1.640,B.y-.30*max(0.,.05-B.z)))*smoothstep(-.03,.0,B.z)*smoothstep(1.53,1.552,B.y)*smoothstep(1.,1.25,l1);a=mix(a,mix(a,cabelo,.62),bz*barba*(.75+.25*h1(floor(B.xy*900.))*fino));' +
    // rosto pintado, como nos jogos de PS2: olheira, sulco, narina, face funda, dobra da pálpebra, cílios e barba por fazer
    'vec2 oe=vec2(lado-.0325,B.y-1.6615);float ol1=length(oe/vec2(.0185,.0100));a=mix(a,a*vec3(.70,.55,.52),f*(1.-smoothstep(.7,1.5,ol1))*.55);' +
    'float dz=oe.y-(.0098-13.*oe.x*oe.x);a=mix(a,a*vec3(.52,.40,.38),f*exp(-dz*dz*1.6e6)*step(abs(oe.x),.019)*.75);float bo_=oe.y+.0108-9.*oe.x*oe.x;a=mix(a,a*vec3(.74,.62,.62),f*exp(-bo_*bo_*3.5e5)*step(abs(oe.x),.018)*.6);' +
    'float ci=smoothstep(.62,.72,ol1)*(1.-smoothstep(.90,1.05,ol1))*smoothstep(-.001,.004,oe.y);a=mix(a,vec3(.018,.012,.010),f*ci*(.45+.5*fem));' +
    'vec2 s0=vec2(.0165,1.6300),s1=vec2(.0300,1.5980),pd=vec2(lado,B.y)-s0,sd=s1-s0;float hs=clamp(dot(pd,sd)/dot(sd,sd),0.,1.),ds=length(pd-sd*hs);a=mix(a,a*vec3(.70,.58,.56),f*exp(-ds*ds*1.4e5)*(.62-.42*fem));' +
    'a=mix(a,vec3(.035,.014,.012),f*(1.-smoothstep(.0020,.0036,length(vec2((lado-.0078),(B.y-1.6262)*1.5)))));float ln_=lado-.0125;a=mix(a,a*vec3(.78,.68,.66),f*exp(-ln_*ln_*9e4)*smoothstep(1.632,1.645,B.y)*(1.-smoothstep(1.672,1.686,B.y))*.8);' +
    'vec2 fu=vec2((lado-.060)/.018,(B.y-1.598)/.030);a=mix(a,a*vec3(.74,.64,.62),exp(-dot(fu,fu))*(.62-.46*fem));vec2 tp=vec2((lado-.072)/.016,(B.y-1.690)/.03);a=mix(a,a*vec3(.80,.72,.70),exp(-dot(tp,tp))*.6);' +
    'float ql=B.y-1.5775;a=mix(a,a*vec3(.72,.62,.60),f*exp(-ql*ql*9e4)*step(lado,.020)*.6);' +
    'float bz2=(1.-smoothstep(1.612,1.634,B.y-.30*max(0.,.05-B.z)))*smoothstep(-.03,.01,B.z)*smoothstep(1.53,1.55,B.y)*smoothstep(1.,1.25,l1);a=mix(a,a*vec3(.66,.64,.68),bz2*(1.-fem)*(.45+.20*ru(B.xy*420.)));' +
    'a*=mix(.82,1.08,smoothstep(1.535,1.745,B.y))*(.93+.14*ru(B.xy*46.+B.z*30.));a*=mix(vec3(1.),vec3(1.05,.93,.90),ru(B.xy*19.+7.)*.5);}else a*=.86+.18*ru(vec2(B.x*40.+B.z*20.,B.y*24.));}\n' +
    'else if(R<1.5){float t=dot(vec2(lado,B.y)-OM.xy,vec2(.6428,-.7660)),mg=smoothstep(.012,.016,lado-OM.x-.012+max(0.,1.36-B.y)*-.2)*step(-.03,t);mg=max(mg,smoothstep(OM.x-.030,OM.x-.029,lado));mg*=step(-.088,dot(vec2(lado,B.y)-OM.xy,vec2(.7660,.6428)));esp=.025;a=c1;float P=tipo.x;' +
    'if(P<1.5){float s=fract((B.x+.029)/.124)*.124;vec3 k=c1;k=mix(k,c2,faixa(s,.050,.062));k=mix(k,c3,faixa(s,.0575,.1165));k=mix(k,c2,faixa(s,.1165,.1245));k=mix(k,c2,faixa(s,-.01,.0005));a=mix(k,c1,mg);a=mix(a,c3,mg*faixa(t,tipo.y-.030,tipo.y-.012));}' +
    'else if(P<2.5){float s=fract((B.y-.02)/.118)*.118;vec3 k=mix(c1,c3,faixa(s,.059,.119));float s2=fract((t+.01)/.082)*.082;a=mix(k,mix(c1,c3,faixa(s2,.041,.083)),mg);}' +
    'else if(P<3.5){a=mix(c1,c2,faixa(B.y,1.255,1.30)*(1.-mg));a=mix(a,c3,faixa(B.y,1.232,1.248)*(1.-mg));}' +
    'else if(P<4.5){a=c1;}' +
    'else {a=mix(c1,c2,step(lado,.0042)*step(0.,B.z));a=mix(a,c3,faixa(t,.0,.50)*step(abs(vBN.z),.18)*mg);a=mix(a,c1*.62,faixa(B.y,.865,.912));a*=mix(1.,.82+.3*step(.5,fract((lado+B.z)*110.)),fino*max(faixa(B.y,.865,.912),faixa(t,.455,.53)*mg));}' +
    'if(P<4.5){a=mix(a,c2,faixa(t,tipo.y-.012,tipo.y+.02)*mg);}if(B.y>1.462&&lado<.085&&length(vec2(B.x,B.z+.006))<.088)a=mix(a,tipo.w>.5?c3:c2,smoothstep(1.464,1.468,B.y+B.z*.30));' +
    'if(vBN.z<-.2&&num.x>-.5){vec4 k=selo(vec2(.5-B.x/.215,(B.y-1.122)/.215),vec2(num.x,1.));a=mix(a,k.rgb/max(k.a,.01),k.a);}if(nome>-.5&&vBN.z<-.2){vec2 q=vec2(.5-B.x/.34,(B.y-1.350)/.0480);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 k=texture2D(txN,vec2(q.x,1.-(nome+1.-q.y)/22.));a=mix(a,k.rgb/max(k.a,.01),k.a);}}if(vBN.z>.1&&num.y>-.5){vec4 k=selo(vec2((B.x-.044)/.062,(B.y-1.318)/.062),vec2(num.y,0.));a=mix(a,pow(k.rgb/max(k.a,.01),vec3(2.2)),k.a);}' +
    'float tr=sin(B.y*2600.)*sin((B.x+B.z)*2600.);a*=1.+(1.-smoothstep(1.5,5.,d7))*.10*tr+fino*.08*(ru(B.xy*400.)-.5);float mo=suor*smoothstep(.35,.75,ru(B.xy*vec2(16.,11.)+3.)*.55+.75*exp(-dot(vec2(B.x/.085,(B.y-1.30)/.15),vec2(B.x/.085,(B.y-1.30)/.15)))+.6*exp(-dot(vec2((lado-.17)/.045,(B.y-1.31)/.07),vec2((lado-.17)/.045,(B.y-1.31)/.07))));a*=1.-.34*mo;esp+=.05*mo;vec3 g3=vec3(0.);float ab=smoothstep(1.16,.92,B.y)*.7+mov*.6*smoothstep(1.42,1.1,B.y)+.35*exp(-pow((lado-.15)/.05,2.))*smoothstep(1.2,1.35,B.y);float w1=B.y*70.+B.x*38.*sin(fase)+sin(B.x*23.+fase)*1.3,w2=B.y*41.-lado*62.+sin(B.z*30.)*1.2;g3.y=cos(w1)*.30*ab+cos(w2)*.20*(.4+mov);g3.x=cos(w2)*.16*(.4+mov)*sign(B.x);n=normalize(n+g3*fino*.8);float pr_=ru(vec2(B.x*13.+fase,B.y*9.))*.6+ru(vec2(B.x*30.,B.y*17.+fase))*.4;a*=.74+.42*pr_;a*=1.-(.10+.16*ab)*(.5-.5*sin(w1));a*=mix(.74,1.,smoothstep(.05,.65,abs(vBN.z)))*mix(.80,1.04,smoothstep(.88,1.38,B.y));}\n' +
    'else if(R<2.5){a=calca;{float w3=B.y*52.+B.x*30.*sin(fase+1.)+sin(B.z*26.+fase)*1.4;n=normalize(n+vec3(0.,cos(w3)*.22*(.35+mov)*fino,0.));}esp=.03;a*=.72+.46*(ru(vec2(B.x*24.+B.z*14.,B.y*7.))*.6+ru(vec2(B.x*60.,B.y*15.))*.4);a*=1.-.20*(.5-.5*sin(B.y*64.+B.x*26.))*(smoothstep(.22,.10,B.y)+exp(-pow((B.y-.48)/.05,2.))+.5*exp(-pow((B.y-.84)/.04,2.)));a*=mix(.76,1.,smoothstep(.05,.7,abs(vBN.z)));if(tipo.z>.5){a=mix(a,a*1.30+.012,.55*exp(-pow((lado-.10)/.030,2.))*step(0.,vBN.z)*smoothstep(.20,.55,B.y));float bx=length(vec2((lado-.135)/.055,(B.y-.872)/.060));a=mix(a,a*.50,(1.-smoothstep(.02,.07,abs(bx-1.)))*step(0.,vBN.z)*step(B.y,.872)*.8);a*=.95+.10*ru(vec2(B.x*300.+B.z*300.,B.y*90.));a*=1.+.28*smoothstep(.10,.0,abs(B.y-.66))*step(.02,B.z);float cs=abs(B.z+.004);a=mix(a,a*.55,(1.-smoothstep(.0012,.0028,cs))*step(.14,lado)*fino);a=mix(a,a*.6,faixa(B.y,.945,.952));}else{float cs=abs(B.z);a=mix(a,c1,(1.-smoothstep(.010,.013,cs))*step(.13,lado));a=mix(a,c1,faixa(B.y,.61,.625));}}\n' +
    'else if(R<3.5){a=mix(meia,meia2,max(faixa(B.y,.405,.420),faixa(B.y,.380,.392)));a*=.90+.16*sin(B.y*900.)*fino*.5;}\n' +
    'else if(R<4.5){esp=.16;bri=40.;a=sapato;a=mix(a,sola,step(B.y,.024));a=mix(a,sola,faixa(B.z+B.y*.55,.052,.062)*step(.03,B.y)*step(B.y,.10)*.85);a=mix(a,sola,faixa(B.z+B.y*.55,.074,.083)*step(.03,B.y)*.85);a=mix(a,sapato*.55,step(.108,B.y));}\n' +
    'else if(R<5.5){float an=atan(B.x,B.z+.02);float m=ru(vec2(an*46.+sin(B.y*40.)*1.2,B.y*22.))*.6+ru(vec2(an*120.,B.y*30.))*.4*fino+.2*(1.-fino);a=cabelo*(.62+.75*m);esp=.0;vec3 h=normalize(ol+normalize(vec3(.2,1.,.25)));float s=dot(normalize(n+vec3(0.,(m-.5)*.35,0.)),h);emi=pow(max(0.,s),26.)*.22;}\n' +
    'else if(R<6.5){vec3 c=vec3(sign(B.x)*.0325,1.6615,.083),u=normalize(B-c);float r=length(u.xy-vec2(-sign(B.x)*.02,.0));a=mix(vec3(.60,.565,.53),vec3(.50,.36,.33),smoothstep(.55,.95,abs(u.x)));a=mix(a,iris,1.-smoothstep(.50,.54,r));a=mix(a,iris*.35,smoothstep(.42,.47,r)*(1.-smoothstep(.52,.55,r)));a=mix(a,vec3(.008),1.-smoothstep(.24,.28,r));a*=mix(.30,1.,smoothstep(.46,.05,u.y));float g=1.-smoothstep(.07,.11,length(u.xy-vec2(.16,.22)));emi=g*.45;esp=.10;bri=60.;ao=max(ao,.75);}\n' +
    'else if(R<7.5){a=cabelo*.75*(.7+.5*ru(vec2(B.x*700.,B.y*90.)));ao=1.;}\n' +
    'else{a=ace;if(B.y<1.56){float k=B.y<1.40?B.y:1.4+atan(B.x,B.z)*.075;float s=fract(k/.135)*.135;a=mix(c1,c2,faixa(s,.045,.055));a=mix(a,c3,faixa(s,.055,.100));a=mix(a,c2,faixa(s,.100,.110));a*=.88+.2*step(.5,fract(B.x*150.+B.y*20.))*fino+.1*(1.-fino);a=mix(a,c2,step(B.y,1.135)*step(.5,fract(B.x*90.)));}else{a=mix(a,ace*.55,step(abs(fract(atan(B.x,B.z)/1.0472)-.5),.012)*step(1.735,B.y)*fino);a=mix(a,c2,step(length(vec2(B.x/.021,(B.y-1.762)/.016)),1.)*step(.05,B.z));}}\n' +
    // luz: refletores em volta do estádio à noite, sol e céu de dia
    'float wr=.22+.25*sss;vec3 k1=normalize(vec3(-.45,.80,.42)),k2=normalize(vec3(.62,.62,-.45)),k3=normalize(vec3(.1,.5,.9));float n1=max(0.,(dot(n,k1)+wr)/(1.+wr)),n2=max(0.,(dot(n,k2)+wr)/(1.+wr));' +
    'if(neutro>.5){k1=normalize(ol+vec3(0.,.9,0.)+cross(vec3(0.,1.,0.),ol)*.5);n1=max(0.,(dot(n,k1)+wr)/(1.+wr));n2=.25;}' +
    'vec3 am=mix(vec3(.17,.19,.17),vec3(.40,.44,.52),n.y*.5+.5);vec3 L=am*.82*ao+(vec3(1.0,.97,.90)*n1*.80+vec3(.80,.88,1.)*n2*.34)*mix(ao,1.,.45);' +
    'float so=max(fora,solNaBoca(vP-vec3(0.,alto7,0.))),ns=max(0.,(dot(n,solD)+wr*.6)/(1.+wr*.6));vec3 Ld=(ambC*mix(.48,.92,n.y*.5+.5))*ao+solC*ns*1.15*so*mix(ao,1.,.6)+vec3(.22)*acesa*(1.-so)*ao;L=mix(L*vec3(.62,.50,.38),Ld*.42,dia);' +
    'L+=sss*vec3(.10,.025,.012)*(1.-ao)*1.2+sss*vec3(.09,.02,.01)*pow(1.-abs(dot(n,ol)),2.);vec3 c=a*L;vec3 kk=mix(k1,solD,dia*(1.-neutro));float sp=pow(max(0.,dot(n,normalize(kk+ol))),bri)*esp;c+=sp*ao+emi*mix(a+.12,vec3(1.),step(5.5,R))*ao;float bo=pow(1.-max(0.,dot(n,ol)),3.5);c+=bo*.10*(a+.15)*ao*(.4+.6*max(0.,n.y+.4));' +
    'c*=luz;c=c*(1.+c*.12)/(1.+c*.32);c=pow(max(c,0.),vec3(.4545));gl_FragColor=vec4(c*1.06,1.);}';
  var id = []; for (i = 0; i < 15; i++) id.push(new T.Matrix4());
  var branco = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); branco.needsUpdate = true; var TXR = {};
  function texReal(k) { if (!TXR[k]) { var t = TXR[k] = new T.TextureLoader().load('modelos/real-' + k + (celular ? '-m' : '') + '.webp'); t.anisotropy = 4; } return TXR[k]; }
  function material(r, inst) {
    var u = { real: { value: r.real ? 1 : 0 }, pel: { value: r.real ? texReal(r.real) : branco }, ossos: { value: r.ossos || id }, tx: { value: tx }, txN: { value: txN }, nome: { value: r.nome === undefined ? -1 : r.nome }, mov: { value: 0 }, fase: { value: 0 }, suor: { value: 0 }, fora: { value: r.fora || 0 }, neutro: { value: 0 }, luz: r.luz || { value: 1 }, alto7: { value: r.alto || 0 }, boca: { value: r.boca || 0 }, barba: { value: r.barba || 0 }, fem: { value: r.s === 'f' ? 1 : 0 }, clube: { value: r.clube || 0 }, bermuda: { value: r.bermuda || 0 }, OM: { value: V.apply(null, D.j[r.s][0]) },
      tipo: { value: new T.Vector4(r.padrao, r.manga || (r.s === 'f' ? .125 : .165), r.jeans ? 1 : 0, r.gola || 0) }, num: { value: new T.Vector4(r.num === undefined ? -1 : r.num, r.esc === undefined || !(r.esc ? ESC.fla : ESC.gre) ? -1 : r.esc, 0, 0) } };
    var K = { pele: '#d9a179', cabelo: '#17100d', c1: '#1184d6', c2: '#f4f7fa', c3: '#0b0f15', calca: '#22324e', meia: '#f4f7fa', meia2: '#0b0f15', sapato: '#f2f4f6', sola: '#e9ecef', ace: '#1184d6', iris: '#3b2212' }; for (var k in K) u[k] = { value: C(r[k] || K[k]) };
    return new T.ShaderMaterial({ uniforms: CL.uni(u), vertexShader: VS(inst), fragmentShader: FS, side: r.real ? T.DoubleSide : T.FrontSide });
  }

  // ---- pose: ângulos -> 15 matrizes. Frente +z; braço e coxa negativos vão para a frente
  var J = {}; ['h', 'f'].forEach(function (s) { var j = D.j[s], hx = j[3]; J[s] = { q: V(0, .93, 0), t: V(0, 1.02, 0), c: V(0, 1.525, -.012), x: V(hx, .90, 0), jo: V(hx + .004, .495, .004), p: V(hx + .006, .085, -.012), o: V.apply(null, j[0]), e: V.apply(null, j[1]), u: V.apply(null, j[2]) }; });
  var E = new T.Euler(), R1 = new T.Matrix4(), R2 = new T.Matrix4(), T1 = new T.Matrix4(), T2 = new T.Matrix4();
  function gira(o, pai, j, sx, rot) { T1.makeTranslation(sx * j.x, j.y, j.z); T2.makeTranslation(-sx * j.x, -j.y, -j.z); o.copy(pai).multiply(T1).multiply(rot).multiply(T2); return o; }
  function eul(x, y, z, o) { return R1.makeRotationFromEuler(E.set(x || 0, y || 0, z || 0, o || 'YXZ')); }
  function ossos() { var o = []; for (var i = 0; i < 15; i++) o.push(new T.Matrix4()); return o; }
  // a: {raiz: Matrix4, quad:[x,y,z], tro:[x,y,z], cab:[x,y,z], coxa:[[x,abre],[..]], jo:[,], pe:[,], bra:[[x,abre,torce],..], cot:[,], mao:[,]}
  function pose(M, s, a) {
    var j = J[s], Z = D.a, k; gira(M[0], a.raiz, j.q, 1, eul(a.quad[0], a.quad[1], a.quad[2])); gira(M[1], M[0], j.t, 1, eul(a.tro[0], a.tro[1], a.tro[2])); gira(M[2], M[1], j.c, 1, eul(a.cab[0], a.cab[1], a.cab[2]));
    for (k = 0; k < 2; k++) {
      var n = k ? 1 : -1, b = a.bra[k]; gira(M[3 + k], M[0], j.x, n, eul(a.coxa[k][0], 0, n * a.coxa[k][1], 'XYZ')); gira(M[5 + k], M[3 + k], j.jo, n, eul(a.jo[k])); gira(M[7 + k], M[5 + k], j.p, n, eul(a.pe[k]));
      R2.makeRotationFromEuler(E.set(b[0], 0, n * b[1], 'XYZ')); R1.makeRotationY(-n * (b[2] || 0)); R2.multiply(R1); R1.makeRotationZ(-n * Z); R2.multiply(R1); gira(M[9 + k], M[1], j.o, n, R2);
      R2.makeRotationZ(n * Z); R2.multiply(eul(a.cot[k])); R1.makeRotationZ(-n * Z); R2.multiply(R1); gira(M[11 + k], M[9 + k], j.e, n, R2); gira(M[13 + k], M[11 + k], j.u, n, R2.makeRotationZ(n * ((a.mao && a.mao[k]) || 0)));
    } return M;
  }
  var raiz = new T.Matrix4();
  // quem está em pé usa movimento captado de pessoas reais (movimento.js), quando ele foi carregado; os braços da torcida vêm das poses abaixo
  var MV = null, mA, mB, CALMA = ['conversa1', 'parado1', 'conversa2', 'parado2', 'parado3', 'conversa1', 'parado3', 'conversa2'];
  // poses da torcida: 0 sentado, 1 em pé cantando, 2 comemorando, 3 sentado batendo palma
  function poseTorcida(M, s, qual, t, v, pulo, calmo) {
    if (MV && calmo) { MV.pega(mA, CALMA[(v * 5 + (v >> 2)) % 8], t * (.92 + v % 5 * .03) + v * 2.3, true); MV.junta(mA, mA, MV.P.neutro, 1, MV.APRUMO); mA.x *= .5; mA.z *= .5; mA.h = 0; return MV.aplica(M, s, mA); }
    var f = t + v * 1.7, a = { raiz: raiz, quad: [0, 0, 0], tro: [.04, .05 * Math.sin(f * .6), .02 * Math.sin(f * .9)], cab: [.02 + .04 * Math.sin(f * .7), .22 * Math.sin(f * .33 + v), .05 * Math.sin(f * .5)], coxa: [[0, .06], [0, .06]], jo: [.04, .04], pe: [0, 0], bra: [], cot: [], mao: [0, 0] };
    if (qual === 0 || qual === 3) { raiz.makeTranslation(0, -.385, -.02); a.quad = [-.06, 0, 0]; a.coxa = [[-1.46, .10 + v % 3 * .06], [-1.46, .10 + v % 2 * .09]]; a.jo = [1.44 + v % 2 * .16, 1.40]; a.pe = [.05, .05]; var m = v % 3; a.tro[0] = [.02, .30, .10][m]; a.cab[0] -= [.02, .28, .08][m]; a.bra = m === 1 ? [[-.62, .18, .25], [-.62, .18, .25]] : m ? [[-.50, .14, .75], [-.50, .14, .75]] : [[-.52, .10, .10], [-.52, .10, .10]]; a.cot = m === 1 ? [-1.02, -1.02] : m ? [-1.25, -1.12] : [-.80, -.80];
      if (qual === 3) { var p = Math.abs(Math.sin(t * 6.5 + v)); a.bra = [[-.95, .30 - p * .05, .42 + .22 * p], [-.95, .30 - p * .05, .42 + .22 * p]]; a.cot = [-1.35, -1.35]; a.tro[0] += .04 * p; } }
    else { raiz.makeTranslation(0, pulo ? Math.abs(Math.sin(t * 6.6)) * .20 : qual === 2 ? Math.abs(Math.sin(t * 5.2 + v)) * .09 : 0, 0); var w = Math.sin(t * 5.2 + v * 1.3), g = v % 4; if (qual === 1) { a.bra = g === 0 ? [[-.25, .16, .3], [-.25, .16, .3]] : g === 1 ? [[-.95, .28 - .06 * w, .60], [-.95, .28 - .06 * w, .60]] : g === 2 ? [[-.1, .12, 0], [-2.55 + .22 * w, .25, 0]] : [[-.55, .22, 1.05], [-.55, .22, 1.05]]; a.cot = g === 0 ? [-.35, -.35] : g === 1 ? [-1.35, -1.35] : g === 2 ? [-.25, -.35] : [-1.75, -1.60]; }
      else { a.bra = g === 3 ? [[-2.75 + .15 * w, .30, 0], [-.9, .5, .5]] : g === 1 ? [[-2.5 + .2 * w, .62, 0], [-2.5 - .2 * w, .62, 0]] : [[-2.85 + .12 * w, .42, 0], [-2.85 + .12 * w, .42, 0]]; a.cot = g === 3 ? [-.35, -1.7] : g === 1 ? [-.85, -.85] : [-.25, -.35]; a.cab[0] = -.16; a.tro[0] = -.06; a.jo = [.10 + .1 * Math.abs(w), .10 + .1 * Math.abs(w)]; a.coxa = [[-.06, .10], [-.06, .10]]; } }
    pose(M, s, a); if (!MV || qual === 0 || qual === 3) return M;
    MV.deMatriz(mB, M); if (pulo) MV.pega(mA, 'pula', t * 6.6 / Math.PI * MV.C.pula.D, true); else MV.pega(mA, qual === 2 ? 'feliz' : 'parado' + (1 + v % 3), t * (qual === 2 ? 1.1 : 1) + v * 1.9, true);
    MV.junta(mA, mA, MV.P.neutro, .8, MV.APRUMO); mB.h = mA.h; mB.x = mA.x; mB.z = mA.z; MV.junta(mA, mA, mB, .82, MV.BRACOS); if (pulo) mA.h = Math.abs(Math.sin(t * 6.6)) * .20; mA.x *= .5; mA.z *= .5; return MV.aplica(M, s, mA);
  }

  if (window.GENTE_MOV && window.CriarMovimento) { MV = window.CriarMovimento(T, { J: J, ossos: ossos, pose: pose }); mA = MV.nova(); mB = MV.nova(); }

  // ---- moradores: 20 pessoas com roupa comum, sem escudo
  var PELE = ['#e8b792', '#d9a179', '#c98c62', '#a86c45', '#7d4c30', '#593725', '#efc4a4', '#b97c53'], CAB = ['#17100d', '#2b1b12', '#4a2e1a', '#0e0b0a', '#8a5a2c', '#6b4526', '#c49a5c', '#a9abaf'], elenco = [];
  (function () {
    var hc = ['curto', 'topete', 'risca', 'crespo', 'raspado', 'bone', 'risca', 'curto'], fc = ['longo', 'chanel', 'rabo', 'coque', 'crespo'], CM = [['#f1efe9', '#c9c4b8'], ['#b5473a', '#8d352b'], ['#2f5d7c', '#244a63'], ['#3c6b4f', '#2c523b'], ['#d8a33a', '#b5852a'], ['#8b8f98', '#6d7179'], ['#23262d', '#3a3f49'], ['#e2b9b0', '#c9988d'], ['#6b4c7d', '#533a62'], ['#dfe6ea', '#9fb2c0']], CA = ['#22324e', '#1b1e26', '#3b5578', '#8b8372', '#2a3a58', '#4b4f58', '#6d5b48'];
    for (var v = 0; v < 20; v++) { var f = v % 2 === 1, n = f ? fc[(v >> 1) % 5] : hc[(v >> 1) % 8], c = CM[(v * 7 + 2) % 10], r = { s: f ? 'f' : 'h', padrao: v % 5 === 3 ? 5 : 4, c1: c[0], c2: c[1], c3: c[1] };
      r.pele = PELE[(v * 3 + (v >> 3)) % 8]; r.cabelo = n === 'crespo' || /^#(7d|59)/.test(r.pele) ? CAB[v % 2 * 3] : CAB[(v * 5 + 1) % 8]; r.calca = CA[(v * 5 + 2) % 7]; r.jeans = 1; r.sapato = ['#f2f4f6', '#1b1e26', '#8a5d3c', '#39424f'][v % 4]; r.sola = '#f3f3f0'; r.ace = c[1]; r.iris = ['#3b2212', '#2a170d', '#4e6b46'][v % 3]; r.barba = !f && v % 3 === 0 ? .8 : 0; r.fora = 1;
      r.p = ['cabeca', 'olho', 'sobr', 'bracos', r.padrao === 5 ? 'jaqueta' : 'camisa', 'calca', 'pes']; if (n === 'bone') r.p.push('bone', 'raspado'); else r.p.push(n); if (!f && v % 8 === 2) r.p.push('barba'); elenco.push(r); }
    // torcedores: só as cores e as listras da camisa, sem escudo, número ou patrocínio
    [['h', 'curto', 1, '#0a7fd0', '#f4f7fa', '#0b0f15', '#14181f'], ['f', 'rabo', 1, '#0a7fd0', '#f4f7fa', '#0b0f15', '#22324e'], ['h', 'bone', 4, '#c8101c', '#f6f4f0', '#f6f4f0', '#f0eeea'], ['f', 'longo', 4, '#c8101c', '#f6f4f0', '#f6f4f0', '#1b1e26'], ['h', 'risca', 4, '#f2c200', '#0c7a35', '#0c7a35', '#0c5a2a'], ['f', 'chanel', 4, '#f2c200', '#0c7a35', '#0c7a35', '#22324e']].forEach(function (e, v) { var r = { s: e[0], padrao: e[2], c1: e[3], c2: e[4], c3: e[5], calca: e[6], jeans: 1, gola: 0, pele: PELE[(v * 5 + 1) % 8], cabelo: CAB[(v * 3) % 5], sapato: v % 2 ? '#f2f4f6' : '#1b1e26', sola: '#f3f3f0', ace: e[3], iris: '#3b2212', barba: e[0] === 'h' ? .5 : 0, fora: 1, p: ['cabeca', 'olho', 'sobr', 'bracos', 'camisa', 'calca', 'pes'], time: 1 }; if (e[1] === 'bone') r.p.push('bone', 'raspado'); else r.p.push(e[1]); elenco.push(r); });
  })();
  if (RE) { elenco = RE.ids.map(function (k) { var x = (RE.x || {})[k] || {}; return { s: RE.sexo[k], real: k, p: 'R:' + k, rotulo: x.n, clube: x.c || 0, bermuda: x.b || 0, padrao: 4, fora: 1, pele: '#c98c62', cabelo: '#2b1b12', c1: '#888888', c2: '#666666', c3: '#666666', calca: '#22324e', sapato: '#1b1e26', sola: '#f3f3f0', iris: '#3b2212' }; }); }
  return { montar: montar, geometria: geometria, material: material, ossos: ossos, pose: pose, elenco: elenco, J: J, MV: MV, osso: GL_OSSO };
};
