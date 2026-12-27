// Hayvanın görünüşü: tüy dokusu ve ince tüy kabukları, ıslak burun, gözdeki parıltı, kamera görüntüsüne uyan ton ve gren.
// Hareketle ilgisi yoktur. hayvan.js kurulumun sonunda gorunum(h) çağırır; kamera3.js GOR değerlerini odanın ışığına göre yazar.
import * as T from "three";
const { min, max, floor } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  yum = (a, b, x) => {
    const t = min(1, max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
// bütün malzemelerin ortak değerleri
export const GOR = {
  isik: { value: new T.Color(1, 1, 1) }, // odanın ışığının rengi x gücü (gözdeki parıltı)
  yon: { value: V(0.26, 0.95, 0.18).normalize() }, // ışığın geldiği yan
  gren: { value: 0 }, // kamera greni
  an: { value: 0 },
  tuyA: { value: 1 }, // tüy dokusunun gücü, 0 iken hiç okunmaz
  kabuk: 0, // tüy kabuğu sayısı (kalite basamağı yazar)
};
export const kartIsigi = () => {
  GOR.isik.value.setRGB(1, 1, 1);
  GOR.yon.value.set(2.4, 5, 3.2).normalize();
  GOR.gren.value = GOR.kabuk = 0;
  GOR.tuyA.value = 1;
};
/* tüy: boy = kıl boyu (m), doku = desenin bir tekrarı (m), guc = desenin gücü, puru = pürüz, koyu = bundan koyu yer (burun, tırnak) tüysüz,
   kivir: yün; goz: iki gözün yeri ve baktığı yön, baş kemiğinin ölçüsünde [x,y,z, yön x,y,z] iki kez, r = gözün yarıçapı, par = parıltı */
const TUY = {
  kopek: {
    boy: 0.0055,
    doku: 0.15,
    guc: 0.62,
    puru: 0.93,
    koyu: 0.03,
    islak: 0.035,
    goz: [-0.172, 0.3022, 0.088, -0.42, 0.88, 0.25, 0.1664, 0.3022, 0.088, 0.42, 0.88, 0.25],
    r: 0.0085,
  },
  inek: {
    boy: 0.0032,
    doku: 0.15,
    guc: 0.42,
    puru: 0.9,
    koyu: 0,
    islak: 0.05,
    goz: [0.1099, 0.2892, 0.0498, 0.93, 0.3, 0.05, -0.1142, 0.2875, 0.0481, -0.93, 0.3, 0.05],
    r: 0.017,
  },
  at: {
    boy: 0.0026,
    doku: 0.15,
    guc: 0.42,
    puru: 0.8,
    koyu: 0,
    goz: [-0.3525, 0.507, 0.371, -0.94, 0.28, 0.18, 0.3914, 0.507, 0.371, 0.94, 0.28, 0.18],
    r: 0.0175,
    dolgu: [0.0215, -0.004, "#3a2010"],
  },
  koyun: {
    boy: 0.012,
    doku: 0.17,
    guc: 0.4,
    puru: 0.96,
    koyu: 0.02,
    kivir: 1,
    goz: [-0.4448, 0.8214, 0.1545, -0.9, 0.3, 0.1, 0.4426, 0.8214, 0.1545, 0.9, 0.3, 0.1],
    r: 0.008,
    par: 0.9,
    dolgu: [0.0098, 0.0016, "#6e4a22"],
  },
  keci: {
    boy: 0.011,
    doku: 0.2,
    guc: 0.42,
    puru: 0.95,
    koyu: 0.03,
    goz: [10.09, 13.95, -6.07, 0.92, 0.38, 0, -10, 13.95, -6.07, -0.92, 0.38, 0],
    r: 0.011,
  },
  tavsan: {
    boy: 0.0065,
    doku: 0.12,
    guc: 0.4,
    puru: 0.95,
    koyu: 0,
    goz: [3.676, 5.7, -2.09, 0.98, 0.13, 0, -3.656, 5.7, -2.09, -0.98, 0.13, 0],
    r: 0.0085,
  },
  geyik: {
    boy: 0.004,
    doku: 0.15,
    guc: 0.36,
    puru: 0.9,
    koyu: 0.02,
    islak: 0.035,
    goz: [-0.1822, 0.2968, 0.1302, -0.93, 0.37, 0.1, 0.2455, 0.3113, 0.1172, 0.89, 0.38, 0.2],
    r: 0.013,
    par: 0.45,
  },
  deve: {
    boy: 0.008,
    doku: 0.2,
    guc: 0.5,
    puru: 0.95,
    koyu: 0.012,
    goz: [-0.3044, 0.3429, 0.1872, -0.75, 0.25, 0.62, 0.2749, 0.3476, -0.1467, 0.9, 0.14, -0.4],
    r: 0.015,
  },
  zurafa: {
    boy: 0.0025,
    doku: 0.16,
    guc: 0.32,
    puru: 0.88,
    koyu: 0,
    goz: [0.2584, 0.553, 0.0593, 0.99, 0.05, 0.1, -0.2528, 0.553, 0.0593, -0.99, 0.05, 0.1],
    r: 0.014,
  },
  fil: { boy: 0, doku: 0, guc: 0, puru: 0.8, goz: [0.3606, 0.697, -0.113, 0.8, 0.34, 0.5, -0.3669, 0.697, -0.113, -0.8, 0.34, 0.5], r: 0.011 },
  penguen: {
    boy: 0,
    doku: 0,
    guc: 0,
    puru: 0.66,
    goz: [-0.3793, 0.545, -0.086, -0.9, 0.42, -0.1, 0.3925, 0.545, -0.086, 0.9, 0.42, -0.1],
    r: 0.0072,
  },
  kartal: { boy: 0, doku: 0, guc: 0, puru: 0.72, goz: [5.219, -0.93, 3.1, 0.21, -0.04, 0.98, 5.163, -0.93, -3.1, 0.22, -0.04, -0.97], r: 0.0062 },
  tavuk: {
    boy: 0,
    doku: 0,
    guc: 0,
    puru: 0.78,
    goz: [0.04018, 0.0281, 0.0565, 0.85, -0.1, 0.46, -0.0635, 0.0182, 0.0325, -0.92, 0.1, 0.3],
    r: 0.0056,
  },
  civciv: { boy: 0, doku: 0, guc: 0, puru: 0.9 },
};
/* kıl deseni: R kılın parlaklığı (ortalama yarım), G kılın boyu; uzunluğu x boyunca, dört yanı birleşir. Bir kez yapılır */
let KIL = null;
function kil() {
  if (KIL) return KIL;
  const N = 512,
    a = new Float32Array(N * N).fill(0.5),
    g = new Float32Array(N * N),
    b = new Uint8Array(N * N * 2);
  let s = 9241;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    const x0 = floor(r() * N),
      L = 26 + r() * 46,
      e = (r() - 0.5) * 0.34,
      p = 0.22 + 0.56 * r(),
      h = 0.25 + 0.75 * r();
    let y = r() * N;
    for (let j = 0; j < L; j++) {
      const u = j / L,
        q = Math.sin(Math.PI * min(1, u * 1.15 + 0.02)) ** 0.6 || 0,
        k = ((floor(y) + N) % N) * N + ((x0 + j) % N);
      y += e * (0.4 + u);
      a[k] += (p - a[k]) * 0.75 * q;
      g[k] = max(g[k] * 0.6, h * q);
      const k2 = ((floor(y) + 1 + N) % N) * N + ((x0 + j) % N);
      a[k2] += (p - a[k2]) * 0.3 * q;
    }
  }
  let t = 0;
  for (const x of a) t += x;
  t /= a.length;
  for (let i = 0; i < a.length; i++) ((b[i * 2] = 255 * min(1, max(0, a[i] - t + 0.5))), (b[i * 2 + 1] = 255 * min(1, g[i])));
  KIL = new T.DataTexture(b, N, N, T.RGFormat);
  KIL.wrapS = KIL.wrapT = T.RepeatWrapping;
  KIL.minFilter = T.LinearMipmapLinearFilter;
  KIL.magFilter = T.LinearFilter;
  KIL.generateMipmaps = true;
  KIL.anisotropy = 2;
  KIL.unpackAlignment = 1;
  KIL.needsUpdate = true;
  return KIL;
}
/* kameranın görüntüsüne uyum: parlak yerler fotoğraftaki gibi yumuşar, loş odada ince gren. odaya() her malzemeye ekler */
export const TON =
  "uniform float grenA,grenT;float grenS(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+grenT);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n" +
  "vec3 tonla(vec3 c){vec3 q=max(c-.72,0.);c=min(c,.72)+.28*q/(q+.28);if(grenA>0.){float n=grenS(floor(gl_FragCoord.xy*.7))+grenS(floor(gl_FragCoord.yx*.7)+71.)-1.;c+=n*grenA*(.35+.65*sqrt(max(0.,1.-c.g)));}return max(c,0.);}\n";
export const TON_U = { grenA: GOR.gren, grenT: GOR.an };

function kur(M, a, h, olcek) {
  const U = {
    kilD: { value: kil() },
    tuyA: GOR.tuyA,
    tuyP: { value: new T.Vector4(1 / (a.doku || 1), a.guc, a.koyu || 0, a.boy * olcek) },
    diz: { value: h.H * 1.05 },
    islakA: { value: a.islak ? 1 : 0 },
  };
  M.userData.tuy = U;
  M.defines = { ...M.defines, TUYLU: 1, ...(a.kivir ? { KIVIR: 1 } : {}) };
  M.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader =
      "attribute vec4 tp;attribute vec4 tn;varying vec4 vTp;varying vec4 vTn;flat varying float vKat;uniform vec4 tuyP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vTp=tp;vTn=tn;vKat=float(gl_InstanceID);
if(gl_InstanceID>0){float b=tp.w*tuyP.w;
#ifdef KIRPIK
b*=1.-.85*vKirp;
#endif
transformed+=normalize(normal)*b*vKat*.34;}`,
      );
    s.fragmentShader =
      `uniform sampler2D kilD;uniform float tuyA,diz,islakA;uniform vec4 tuyP;varying vec4 vTp;varying vec4 vTn;flat varying float vKat;float tuyM=0.,tuyV=.5;
vec2 kilOku(vec3 p,vec3 w){vec2 o=vec2(0.);
#ifdef KIVIR
vec2 e=vec2(.42,.8);
#else
vec2 e=vec2(1.,1.);
#endif
vec3 q=p*tuyP.x;q.z+=vKat*.012;q.y+=vKat*.006;
if(w.x>.02){vec2 a=vec2(-q.z*.93-q.y*.36,q.y*.93-q.z*.36),b=vec2(-q.y,q.z);o+=w.x*mix(texture2D(kilD,a*e).rg,texture2D(kilD,b*e).rg,smoothstep(diz*1.08,diz*.86,p.y));}
if(w.y>.02)o+=w.y*texture2D(kilD,vec2(-q.z,q.x)*e+.37).rg;
if(w.z>.02)o+=w.z*texture2D(kilD,vec2(-q.y,q.x)*e+.71).rg;
return o;}
` +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
if(vKat>.5&&!gl_FrontFacing)discard;
if(tuyA>0.){vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));
// pembe deri, burun, tırnak ve göz çevresi tüysüz
tuyM=vTp.w*(1.-smoothstep(.10,.2,(c.r-c.g)-1.5*(c.g-c.b)-.12*c.r))*smoothstep(tuyP.z*.5,tuyP.z*1.4+.0001,l);
if(tuyM>.02){vec3 w=pow(abs(vTn.xyz),vec3(7.));w/=w.x+w.y+w.z;vec2 k=kilOku(vTp.xyz,w);tuyV=k.x;
if(vKat>.5&&k.y*tuyM<.28+.2*vKat)discard;
diffuseColor.rgb*=1.+(k.x-.5)*2.*tuyP.y*tuyM*tuyA*(1.+.5*(1.-l))+vKat*.05;}
else if(vKat>.5)discard;}
else if(vKat>.5)discard;`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.34,vTn.w*islakA*(1.-smoothstep(.03,.12,dot(diffuseColor.rgb,vec3(.333)))));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `{float nv=saturate(dot(normal,normalize(vViewPosition)));float f=1.-nv;
outgoingLight*=1.+tuyM*(.42*f*f*f-.05+(tuyV-.5)*.25*f);}
#include <opaque_fragment>`,
        );
  };
  M.customProgramCacheKey = () => "tuy" + (a.kivir ? 1 : 0) + (M.defines.KIRPIK ? 1 : 0);
  M.needsUpdate = true;
}
/* doku dikişleri: parçaların kenarındaki köşeler dokuda biraz içeri alınır, yoksa kenardaki boş renk ince beyaz çizgi olarak sızar */
function dikis(G, px) {
  const I = G.index,
    U = G.attributes.uv,
    n = U.count,
    kenar = new Map(),
    k = px / 1024;
  if (!I) return;
  for (let t = 0; t < I.count; t += 3)
    for (let j = 0; j < 3; j++) {
      const a = I.getX(t + j),
        b = I.getX(t + ((j + 1) % 3)),
        q = a < b ? a * n + b : b * n + a;
      kenar.set(q, kenar.has(q) ? -1 : I.getX(t + ((j + 2) % 3)));
    }
  // sınır kenarının karşısındaki köşe parçanın içindedir
  const D = new Float32Array(n * 2);
  for (const [q, c] of kenar) {
    if (c < 0) continue;
    const a = floor(q / n),
      b = q % n,
      ex = U.getX(b) - U.getX(a),
      ey = U.getY(b) - U.getY(a),
      l = Math.hypot(ex, ey);
    if (l < 1e-7) continue;
    let x = -ey / l,
      y = ex / l;
    if (x * (U.getX(c) - U.getX(a)) + y * (U.getY(c) - U.getY(a)) < 0) ((x = -x), (y = -y));
    for (const v of [a, b]) ((D[v * 2] += x), (D[v * 2 + 1] += y));
  }
  const Y = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(D[i * 2], D[i * 2 + 1]) || 1;
    Y[i * 2] = U.getX(i) + (D[i * 2] / l) * k;
    Y[i * 2 + 1] = U.getY(i) + (D[i * 2 + 1] / l) * k;
  }
  G.setAttribute("uv", new T.BufferAttribute(Y, 2));
}
/* deri dikişleri: aynı yerdeki köşeler farklı kemiklere bağlıysa bacak oynayınca deri yarılır; ağırlıkları birleştirilir */
export function dikisBirles(g) {
  const G = g.geometry,
    P = G.attributes.position,
    J = G.attributes.skinIndex,
    W = G.attributes.skinWeight,
    ad = ["X", "Y", "Z", "W"],
    n = P.count,
    L = new Map();
  G.computeBoundingBox();
  const k = 1e4 / G.boundingBox.getSize(V()).length();
  for (let i = 0; i < n; i++) {
    const a = Math.round(P.getX(i) * k) + "," + Math.round(P.getY(i) * k) + "," + Math.round(P.getZ(i) * k),
      q = L.get(a);
    q ? q.push(i) : L.set(a, [i]);
  }
  let say = 0;
  const yaz = [];
  for (const q of L.values()) {
    if (q.length < 2) continue;
    const T_ = {},
      ilk = {};
    let fark = 0;
    q.forEach((i, s) => {
      const b = {};
      for (const c of ad) if (W["get" + c](i) > 0) b[J["get" + c](i)] = (b[J["get" + c](i)] || 0) + W["get" + c](i);
      for (const x in b) ((T_[x] = (T_[x] || 0) + b[x]), s ? (fark = max(fark, Math.abs(b[x] - (ilk[x] || 0)))) : (ilk[x] = b[x]));
    });
    if (fark < 0.02) continue;
    const D = Object.entries(T_)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4),
      t = D.reduce((a, x) => a + x[1], 0);
    say += q.length;
    for (const i of q) yaz.push([i, D, t]);
  }
  if (!say) return 0;
  // öbür ağlarla ortak olabilir: kopyası yazılır
  const j = new Uint16Array(n * 4),
    w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) ad.forEach((c, x) => ((j[i * 4 + x] = J["get" + c](i)), (w[i * 4 + x] = W["get" + c](i))));
  for (const [i, D, t] of yaz) for (let x = 0; x < 4; x++) ((j[i * 4 + x] = D[x] ? +D[x][0] : 0), (w[i * 4 + x] = D[x] ? D[x][1] / t : 0));
  G.setAttribute("skinIndex", new T.BufferAttribute(j, 4));
  G.setAttribute("skinWeight", new T.BufferAttribute(w, 4));
  return say;
}
/* her köşenin duruş ölçüsündeki yeri ve yönü: desen hayvanla birlikte gider, kaymaz */
function yerYaz(h, g, a, gz) {
  const G = g.geometry,
    P = G.attributes.position,
    N = G.attributes.normal,
    n = P.count,
    tp = new Float32Array(n * 4),
    tn = new Int8Array(n * 4),
    s = g.skeleton,
    J = G.attributes.skinIndex,
    W = G.attributes.skinWeight,
    X = s.bones.map((_, i) => new T.Matrix4().multiplyMatrices(h.M[s.kn[i]], s.boneInverses[i])),
    m = new T.Matrix4(),
    e = m.elements,
    v = V(),
    y = V(),
    bu = V().copy(h.burun).applyMatrix4(h.M[h.P[h.bas].kem]),
    ku = new Set(h.kulak),
    ad = ["getX", "getY", "getZ", "getW"],
    r = a.r || 0.01;
  let olcek = 0;
  for (let i = 0; i < n; i++) {
    e.fill(0);
    let en = 0,
      eb = 0;
    for (let j = 0; j < 4; j++) {
      const w = W[ad[j]](i);
      if (!w) continue;
      const b = J[ad[j]](i),
        x = X[b].elements;
      for (let k = 0; k < 16; k++) e[k] += x[k] * w;
      if (w > en) ((en = w), (eb = b));
    }
    if (!olcek) olcek = 1 / X[eb].getMaxScaleOnAxis();
    v.fromBufferAttribute(P, i).applyMatrix4(m);
    y.fromBufferAttribute(N, i).transformDirection(m);
    const p = h.par[s.kn[eb]],
      bas = p === h.bas || p === h.cene;
    let w = 1;
    // göz ve burun ucu tüysüz, tabanda ve kulakta kısa
    for (const q of gz) w = min(w, yum(r * 1.15, r * 2.6, v.distanceTo(q)));
    const ub = v.distanceTo(bu);
    w = min(w, yum(0.25, 1, ub / (h.boy * 0.09)) * 0.9 + 0.1);
    if (bas) w *= 0.62;
    if (ku.has(p)) w *= 0.6;
    w *= yum(0, 0.05 * h.boy, v.y) * 0.9 + 0.1;
    if (gz[0] && bas && v.y > gz[0].y + h.boy * 0.07) w = 0; // boynuz
    tp.set([v.x, v.y, v.z, w], i * 4);
    tn.set([y.x * 127, y.y * 127, y.z * 127, a.islak ? 127 * yum(a.islak * 1.5, a.islak * 0.7, ub) : 0], i * 4);
  }
  G.setAttribute("tp", new T.BufferAttribute(tp, 4));
  G.setAttribute("tn", new T.BufferAttribute(tn, 4, true));
  return olcek;
}
/* tek çizimde üst üste tüy kabukları: 0. kopya hayvanın kendisi, ötekiler derinin biraz üstünde seyrelen kıllar */
function kabukla(g, h, a) {
  const G = g.geometry,
    K = new T.InstancedBufferGeometry();
  K.index = G.index;
  K.attributes = G.attributes;
  K.morphAttributes = G.morphAttributes;
  K.morphTargetsRelative = G.morphTargetsRelative;
  K.groups = G.groups;
  K.instanceCount = 1;
  g.geometry = K;
  const c = V();
  g.onBeforeRender = (r, s, kam) => {
    // kıl ekranda bir noktadan ince kalıyorsa kabuk çizilmez
    let n = 0;
    if (GOR.kabuk && a.boy) {
      const u = max(0.1, c.setFromMatrixPosition(h.kok.matrixWorld).distanceTo(V().setFromMatrixPosition(kam.matrixWorld)) - h.boy * 0.5),
        o = h.kok.matrixWorld.getMaxScaleOnAxis(),
        px = (a.boy * o * (kam.projectionMatrix.elements[5] || 1.5) * 0.5 * (r.domElement.height || 1200)) / u;
      n = px > 5 ? GOR.kabuk : px > 1.6 ? min(1, GOR.kabuk) : 0;
    }
    K.instanceCount = 1 + n;
  };
  g.onBeforeShadow = () => {
    K.instanceCount = 1;
  };
}
/* gözün ıslaklığı: gözün üstünde yalnızca parıltısı görünen ince bir kabuk; pencere yansıması ışığın geldiği yanda durur */
function gozTak(h, a, gz) {
  const b = h.P[h.bas].kem,
    ters = h.M[b].clone().invert(),
    ek = (geo, mal) => {
      const m = new T.Mesh(geo, mal);
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.castShadow = false;
      m.kb = m.ustKemik = b;
      m.yerel = ters.clone();
      m.matrix.copy(m.yerel).premultiply(h.M[b]);
      h.govde.add(m);
      h.ag.push(m);
      h.kati.push(m);
      return m;
    },
    p = [],
    n = [],
    I = [];
  if (a.dolgu) {
    // atın göz yuvası boştu, koyunun gözü hep yarı kapalıydı: göz küresi takılır, göz kapanınca çizilmez
    const [R, cik, renk] = a.dolgu,
      p = [],
      n = [],
      c = [],
      I = [],
      d = V(),
      o = new T.Color();
    for (const q of gz) {
      const S = new T.SphereGeometry(R, 20, 14),
        N = S.attributes.normal,
        i0 = p.length / 3;
      for (let i = 0; i < N.count; i++) {
        d.fromBufferAttribute(N, i);
        n.push(d.x, d.y, d.z);
        const u = Math.acos(max(-1, min(1, d.dot(q.yon))));
        o.set(renk).lerp(new T.Color("#070403"), max(1 - yum(0.26, 0.42, u), yum(0.62, 0.85, u)));
        c.push(o.r, o.g, o.b);
        d.multiplyScalar(R)
          .add(q)
          .addScaledVector(q.yon, cik - R);
        p.push(d.x, d.y, d.z);
      }
      for (const i of S.index.array) I.push(i + i0);
    }
    const G = new T.BufferGeometry();
    G.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    G.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    G.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    G.setIndex(I);
    const g = ek(G, new T.MeshStandardMaterial({ color: "#fff", vertexColors: true, roughness: 0.3, metalness: 0 }));
    g.onBeforeRender = () => G.setDrawRange(0, (h.goz || 0) > 0.55 ? 0 : Infinity);
  }
  for (const q of gz) {
    const y = q.yon,
      x = V(0, 1, 0).cross(y).normalize(),
      z = V().crossVectors(y, x),
      R = a.r,
      i0 = p.length / 3;
    for (let k = 0; k <= 4; k++)
      for (let j = 0; j < 14; j++) {
        const t = (j / 14) * Math.PI * 2,
          e = (k / 4) * 1.05, // kabuğun açısı
          s = Math.sin(e),
          c = Math.cos(e),
          d = V()
            .addScaledVector(y, c)
            .addScaledVector(x, s * Math.cos(t))
            .addScaledVector(z, s * Math.sin(t));
        // yassı kabuk, yönü küre gibi
        const o = V()
          .copy(q)
          .addScaledVector(y, R * (0.16 + (c - 1) * 0.55))
          .addScaledVector(x, (s * Math.cos(t) * R) / 0.87)
          .addScaledVector(z, (s * Math.sin(t) * R) / 0.87);
        p.push(o.x, o.y, o.z);
        n.push(d.x, d.y, d.z);
        if (k < 4) {
          const A = i0 + k * 14 + j,
            B = i0 + k * 14 + ((j + 1) % 14);
          I.push(A, A + 14, B, B, A + 14, B + 14);
        }
      }
  }
  const G = new T.BufferGeometry();
  G.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  G.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
  G.setIndex(I);
  const M = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
    uniforms: { isik: GOR.isik, yon: GOR.yon, ac: { value: a.par ?? 1 } },
    vertexShader: `varying vec3 nn,vv;
void main() {vec3 transformed=position;
#include <project_vertex>
nn=normalize(mat3(modelMatrix)*normal);vv=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position.z-=.0004*gl_Position.w;}`,
    fragmentShader: `#include <common>
uniform vec3 isik,yon;uniform float ac;varying vec3 nn,vv;
void main() {vec3 n=normalize(nn),v=normalize(vv),r=reflect(v,n),x=normalize(cross(vec3(0.,1.,0.),yon)+1e-4),y=cross(yon,x);
// pencere: ışığın biraz altında dört köşe bir parıltı; üstte tavanın soluk aydınlığı
vec3 L=normalize(yon+vec3(0.,-.45,0.)-v*.9);float a=dot(r,normalize(cross(vec3(0.,1.,0.),L)+1e-4)),b=dot(r,L),c=r.y-L.y;
float w=smoothstep(.2,.08,abs(a))*smoothstep(.25,.1,abs(c))*step(0.,b);
float f=pow(1.-saturate(dot(-v,n)),4.);
vec3 k=isik*(w*.85+smoothstep(.1,.95,r.y)*.035+f*.10*smoothstep(-.4,.6,r.y))*ac;
gl_FragColor=vec4(k,0.);
#include <colorspace_fragment>
}`,
  });
  h.kornea = ek(G, M);
  h.kornea.onBeforeRender = () => {
    M.uniforms.ac.value = (a.par ?? 1) * max(0, 1 - 1.6 * (h.gozK ?? h.goz ?? 0));
  };
}
export function gorunum(h, id = h.id) {
  const a = TUY[id] || TUY.civciv,
    B = h.M[h.P[h.bas].kem],
    gz = a.goz ? [0, 6].map((i) => V(...a.goz.slice(i, i + 3)).applyMatrix4(B)) : [];
  gz.forEach((q, i) => (q.yon = V(...a.goz.slice(i * 6 + 3, i * 6 + 6)).transformDirection(B)));
  for (const g of h.ag) {
    const M = g.material;
    if (!M.isMeshStandardMaterial || M.name === "goz") continue;
    if (id === "geyik") dikis(g.geometry, 4);
    if (g.isSkinnedMesh) g.userData.dikis = dikisBirles(g);
    if (M.name === "yele" || M.name === "hav") M.roughness = M.name === "hav" ? 0.95 : 0.7;
    else M.roughness = a.puru;
    if (/eye/i.test(M.name) || (id === "zurafa" && !M.map)) M.roughness = 0.3;
    else if (g.isSkinnedMesh && M.map && a.boy) {
      const o = yerYaz(h, g, a, gz);
      if (!M.userData.tuy) kur(M, a, h, o);
      kabukla(g, h, a);
    }
  }
  if (gz[0]) gozTak(h, a, gz);
}
