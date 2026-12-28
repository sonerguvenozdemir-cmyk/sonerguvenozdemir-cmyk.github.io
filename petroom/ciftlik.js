// İnek ve keçiden süt, koyundan yün. Hepsi hayvanın duruş ölçüsünde (tam boy, metre) kurulur, yavruda onunla küçülür.
import * as T from "three";
import { yum, ara } from "./hayvan.js";
import { arabaCek, arabaResim } from "./araba.js";
const { sin, cos, abs, min, max, PI, hypot, atan2, sign, exp } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  sar = (a) => atan2(sin(a), cos(a)),
  zar = (a, b) => a + Math.random() * (b - a);
const mal = (renk, r = 0.7, ek) => new T.MeshStandardMaterial({ color: renk, roughness: r, metalness: 0, ...ek }),
  ag = (g, m, x = 0, y = 0, z = 0) => {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.castShadow = a.receiveShadow = true;
    return a;
  },
  dondur = (P, n = 36) =>
    new T.LatheGeometry(
      P.map(([x, y]) => new T.Vector2(x, y)),
      n,
    ),
  topla = (...L) => {
    const g = new T.Group();
    if (L.length) g.add(...L);
    return g;
  };

/* ---- eşyalar ---- */
// cam süt şişesi: r taban yarıçapının iki katı kadar enli
function sise(r) {
  const a = r * 0.62,
    b = r * 2.5,
    cam = dondur([
      [0, 0],
      [a * 0.92, 0],
      [a, a * 0.12],
      [a, b * 0.52],
      [a * 0.93, b * 0.6],
      [a * 0.5, b * 0.77],
      [a * 0.46, b * 0.88],
      [a * 0.56, b * 0.9],
      [a * 0.56, b * 0.95],
      [a * 0.5, b * 0.96],
    ]),
    s = ag(
      dondur([
        [0, a * 0.1],
        [a * 0.88, a * 0.1],
        [a * 0.93, a * 0.2],
        [a * 0.93, b * 0.51],
        [a * 0.86, b * 0.59],
        [a * 0.45, b * 0.75],
        [a * 0.42, b * 0.82],
        [0, b * 0.82],
      ]),
      mal("#fffdf6", 0.35, { emissive: "#5a564c", emissiveIntensity: 0.35 }),
    ),
    c = ag(cam, mal("#dff0f5", 0.06, { transparent: true, opacity: 0.3, depthWrite: false })),
    k = ag(
      dondur([
        [0, b * 1.0],
        [a * 0.5, b * 1.0],
        [a * 0.6, b * 0.985],
        [a * 0.63, b * 0.93],
        [a * 0.6, b * 0.92],
      ]),
      mal("#3f8fd0", 0.4, { side: T.DoubleSide }),
    ),
    p = ag(new T.CylinderGeometry(a * 1.012, a * 1.012, b * 0.2, 36, 1, true), mal("#8ccbea", 0.6), 0, b * 0.29, 0);
  c.renderOrder = 2;
  c.castShadow = false;
  const L = [];
  for (let i = 0; i < 9; i++) {
    const u = (i * TAU) / 9,
      q = ag(
        new T.CircleGeometry(a * (i % 2 ? 0.15 : 0.21), 14),
        mal("#fffdf6", 0.6),
        sin(u) * a * 1.02,
        b * (0.29 + (i % 3) * 0.045 - 0.045),
        cos(u) * a * 1.02,
      );
    q.rotation.y = u;
    q.castShadow = false;
    L.push(q);
  }
  const Y = s.geometry.attributes.position,
    y0 = Array.from({ length: Y.count }, (_, i) => Y.getY(i)),
    ky = k.position.y;
  return {
    kok: topla(s, c, k, p, ...L),
    b,
    a,
    // u: sütün yüksekliği (0..1), üstü düz; dönüş şişedeki yeri
    doldur(u) {
      const y = a * 0.1 + u * (b * 0.82 - a * 0.1);
      for (let i = 0; i < Y.count; i++) Y.setY(i, min(y0[i], y));
      Y.needsUpdate = true;
      s.geometry.computeVertexNormals();
      s.visible = u > 0.01;
      return y;
    },
    // kapak u=0'da yok, 1'de yerinde
    kapat(u) {
      k.visible = u > 0;
      k.position.y = ky + b * 0.45 * (1 - u);
    },
  };
}
// yün yumağı: sarılmış kalın iplikler
function yumak(r) {
  const m = mal("#f3ead6", 0.95),
    m2 = mal("#e6d9bd", 0.95),
    k = topla(ag(new T.SphereGeometry(r * 0.93, 24, 18), m2, 0, r, 0));
  for (let d = 0; d < 6; d++) {
    const g = topla();
    g.position.y = r;
    g.rotation.set(d * 1.13 + 0.3, d * 2.1, d * 0.7);
    for (let i = -3; i <= 3; i++) {
      const y = i * r * 0.115,
        q = Math.sqrt(max(0, (r * (0.94 + 0.012 * d)) ** 2 - y * y)),
        t = ag(new T.TorusGeometry(q, r * 0.062, 6, 40), (i + d) % 2 ? m : m2, 0, y, 0);
      t.rotation.x = PI / 2;
      g.add(t);
    }
    k.add(g);
  }
  const uc = new T.CatmullRomCurve3([
    V(r * 0.7, r * 0.3, r * 0.6),
    V(r * 1.15, r * 0.07, r * 0.75),
    V(r * 1.45, r * 0.06, r * 0.3),
    V(r * 1.75, r * 0.06, r * 0.55),
  ]);
  k.add(ag(new T.TubeGeometry(uc, 20, r * 0.062, 6), m));
  return { kok: k };
}
// metal kova: ağız yarıçapı r, boyu h; kalan(k) içindeki sütü gösterir
function kova(r, h = r * 1.55) {
  const me = mal("#d3dade", 0.34, { metalness: 0.12, side: T.DoubleSide }),
    a = r * 0.74,
    k = topla(
      ag(
        dondur([
          [0, h * 0.03],
          [a, h * 0.03],
          [a, 0],
          [a * 1.04, 0],
          [r, h * 0.98],
          [r * 1.05, h * 0.985],
          [r * 1.05, h],
          [r * 0.98, h],
          [a * 0.98, h * 0.05],
        ]),
        me,
      ),
      ...[0.3, 0.66].map((y) => {
        const t = ag(new T.TorusGeometry(a * 1.03 + (r - a) * y, r * 0.022, 6, 40), me, 0, h * y, 0);
        t.rotation.x = PI / 2;
        return t;
      }),
    ),
    kulp = ag(new T.TorusGeometry(r * 1.02, r * 0.03, 6, 30, PI), mal("#a3adb4", 0.4, { metalness: 0.1 }), 0, h * 0.94, 0);
  kulp.rotation.x = PI / 2 + 0.12; // kulp ağzın kenarına yatık
  const sut = topla(ag(new T.CylinderGeometry(1, 1, 0.004, 32), mal("#fffdf7", 0.35, { emissive: "#55524a", emissiveIntensity: 0.3 }))),
    kopuk = mal("#ffffff", 0.95, { emissive: "#55524a", emissiveIntensity: 0.3 });
  for (let i = 0; i < 26; i++) {
    const u = i * 2.4,
      q = 0.28 + 0.62 * ((i * 0.618) % 1),
      b = ag(new T.SphereGeometry(0.07 + 0.05 * ((i * 0.37) % 1), 8, 6), kopuk, cos(u) * q, 0.002, sin(u) * q);
    b.scale.y = 0.42;
    sut.add(b);
  }
  k.add(kulp, sut);
  const a0 = a,
    e = {
      kok: k,
      r,
      h,
      kalan(o) {
        const y = h * (0.05 + 0.78 * o),
          q = (a + (r - a) * (y / h)) * 0.965;
        sut.visible = o > 0.01;
        sut.position.set(0, y, 0);
        sut.rotation.x = 0;
        sut.scale.set(q, q, q);
        e.y = y;
        return y;
      },
      // kova +z yanına a açısıyla eğilince süt yatay kalır; ağza gelince dökülür (dönüş: dökülüyor mu)
      egik(o, a) {
        const y = h * (0.05 + 0.78 * o);
        let q = (a0 + (r - a0) * (y / h)) * 0.96;
        const dol = y + q * Math.tan(min(a, 1.4)) > h * 0.985;
        let l = (2 * q) / cos(a),
          m = 0,
          n = y;
        if (dol) {
          // ağızdan karşı duvara ya da dibe kadar
          const e = (r - a0) / h,
            z = r * 0.96,
            Y = h * 0.985;
          l = min((z + a0 * 0.95 + e * Y) / (cos(a) + e * sin(a)), (Y - h * 0.05) / max(0.01, sin(a)));
          m = z - (cos(a) * l) / 2;
          n = Y - (sin(a) * l) / 2;
          q = Math.sqrt(max(1e-6, ((a0 + e * n) * 0.95) ** 2 - m * m));
        }
        sut.position.set(0, n, m);
        sut.rotation.x = -a;
        sut.scale.set(q, q, l / 2);
        return dol;
      },
    };
  e.kalan(0.8);
  return e;
}
function tabure(r, h = r * 0.95) {
  const t = mal("#a8743f", 0.7),
    k = topla(
      ag(new T.CylinderGeometry(r, r * 0.95, h * 0.2, 28), t, 0, h * 0.9, 0),
      ag(new T.CylinderGeometry(r * 0.72, r * 0.72, h * 0.012, 28), mal("#b9854f", 0.75), 0, h * 1.004, 0),
    );
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3 + 0.5,
      b = ag(new T.CylinderGeometry(r * 0.1, r * 0.075, h * 0.86, 8), mal("#8c5c33", 0.75), sin(a) * r * 0.64, h * 0.42, cos(a) * r * 0.64);
    b.rotation.set(cos(a) * -0.2, 0, sin(a) * 0.2);
    k.add(b);
  }
  return { kok: k, r, h };
}
// kırkma makinesi: ucu +z yönünde, tabanı y=0
function makine(b) {
  const g = topla(),
    s = ag(new T.CapsuleGeometry(0.19, 0.62, 6, 16), mal("#3f8fd0", 0.45), 0, 0.4, -0.52),
    u = ag(new T.BoxGeometry(0.4, 0.13, 0.34), mal("#5aa6e0", 0.45), 0, 0.14, 0.02),
    d = ag(new T.BoxGeometry(0.46, 0.05, 0.22), mal("#dfe4e8", 0.3, { metalness: 0.1 }), 0, 0.06, 0.24);
  s.rotation.x = PI / 2 + 0.42;
  g.add(s, u, d);
  for (let i = 0; i < 9; i++) g.add(ag(new T.BoxGeometry(0.024, 0.03, 0.12), mal("#cfd6db", 0.3, { metalness: 0.1 }), -0.2 + i * 0.05, 0.05, 0.4));
  g.add(ag(new T.SphereGeometry(0.045, 10, 8), mal("#ffd35c", 0.4), 0, 0.52, -0.33));
  g.scale.setScalar(b);
  return g;
}
let tutamG = null;
const tutam = (r, m) => {
  // bir tutam yün
  tutamG ||= [0, 1, 2].map((n) => {
    const g = new T.SphereGeometry(1, 18, 13),
      p = g.attributes.position,
      v = V();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 0.78 + 0.2 * abs(sin(v.x * 3.1 + n) * sin(v.y * 3.6 + n * 2)) + 0.16 * abs(sin(v.z * 3.8 + v.x * 1.7 + n));
      p.setXYZ(i, v.x * k * 1.25, v.y * k * 0.72, v.z * k);
    }
    g.computeVertexNormals();
    return g;
  });
  const a = ag(tutamG[(Math.random() * 3) | 0], m);
  a.scale.setScalar(r);
  return a;
};
export const ESYA = {
  sut: (r) => sise(r),
  yun: (r) => yumak(r),
  araba: (r) => arabaResim(r),
};

/* ---- koyunun yünü: kırpılınca her nokta kendi içine çekilir, kırpılan yer düz ve açık renk görünür; sonra yeniden uzar ---- */
const KALIN = 0.044;
export function yunKur(h) {
  const g = h.ag[0],
    G = g.geometry,
    n = G.attributes.position.count,
    s = g.skeleton,
    J = G.attributes.skinIndex,
    W = G.attributes.skinWeight,
    p0 = new Float32Array(n * 3),
    n0 = new Float32Array(n * 3),
    v = V(),
    al = (a, i, j) => a.array[i * (a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize) + (a.offset || 0) + j] ?? 0,
    disi = new Set([h.bas, ...h.kulak]),
    kuy = new Set(h.kuyruk),
    hb = V().setFromMatrixPosition(h.M[h.P[h.bas].kem]),
    m = new T.Matrix4(),
    ayni = {},
    Y = (h.yun = { g, n, p0, n0, w: new Float32Array(n), d: new Float32Array(n), a: new Float32Array(n), son: -1, k: h.nok.map((q) => q[0]) });
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(G.attributes.position, i).toArray(p0, i * 3);
    const e = v.toArray().map((x) => x.toFixed(4)) + "";
    (ayni[e] ||= []).push(i);
    v.fromBufferAttribute(G.attributes.normal, i).toArray(n0, i * 3);
    let bas = 0,
      ku = 0,
      en = 0,
      eb = 0;
    for (let j = 0; j < 4; j++) {
      const q = W.getComponent ? W.getComponent(i, j) : al(W, i, j),
        b = J.getComponent ? J.getComponent(i, j) : al(J, i, j);
      if (disi.has(h.par[s.kn[b]])) bas += q;
      if (kuy.has(h.par[s.kn[b]])) ku += q;
      if (q > en) ((en = q), (eb = b));
    }
    // yüz ve başın tepesi yünlü kalır; kuyruk ince olduğundan az çekilir
    const { y, z } = Y.k[i];
    Y.w[i] = yum(0.14, 0.25, y) * max(yum(0.7, 0.2, bas), yum(0.0, -0.05, (z - hb.z) * 0.75 + (y - hb.y) * 0.66));
    Y.d[i] = Y.w[i] * (1 - 0.8 * min(1, ku * 1.6)) * (1 - yum(0.1, 0.2, abs(z)) * (1 - yum(0.19, 0.35, y)));
    Y.olcek ??= 1 / m.multiplyMatrices(h.M[s.kn[eb]], s.boneInverses[eb]).getMaxScaleOnAxis();
  }
  // dikiş yerleri açılmasın: aynı yerdeki noktalar aynı yöne çekilir
  for (const e in ayni) {
    const q = V();
    let w = 1;
    let d = 1;
    for (const i of ayni[e]) (q.add(v.fromArray(n0, i * 3)), (w = min(w, Y.w[i])), (d = min(d, Y.d[i])));
    q.normalize();
    for (const i of ayni[e]) (q.toArray(n0, i * 3), (Y.w[i] = w), (Y.d[i] = d));
  }
  G.setAttribute("position", new T.BufferAttribute(p0.slice(), 3));
  G.setAttribute("kirp", new T.BufferAttribute(new Float32Array(n), 1));
  const M = g.material,
    once = M.onBeforeCompile,
    ad = M.customProgramCacheKey;
  M.onBeforeCompile = function (q, r) {
    once?.call(this, q, r);
    q.vertexShader =
      "attribute float kirp;varying float vKirp;\n" + q.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvKirp=kirp;");
    q.fragmentShader =
      "varying float vKirp;\n" +
      q.fragmentShader
        .replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.72,.60)*(.62+.75*l),vKirp*.82);}",
        )
        .replace(
          "#include <normal_fragment_maps>",
          "vec3 duzN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,duzN,vKirp*.6));",
        );
  };
  M.defines = { ...M.defines, KIRPIK: 1 };
  M.customProgramCacheKey = () => (ad ? ad.call(M) : "") + "yun";
  M.needsUpdate = true;
}
function yunYaz(h) {
  const Y = h.yun,
    P = Y.g.geometry.attributes.position,
    K = Y.g.geometry.attributes.kirp,
    d = KALIN * Y.olcek;
  for (let i = 0; i < Y.n; i++) {
    const q = Y.a[i] * Y.d[i] * d;
    K.array[i] = Y.a[i] * Y.w[i];
    for (let j = 0; j < 3; j++) P.array[i * 3 + j] = Y.p0[i * 3 + j] - Y.n0[i * 3 + j] * q;
  }
  P.needsUpdate = K.needsUpdate = true;
}
// 0 kırpılmış, 1 tam yün
export function yunBoy(h, dolu) {
  const Y = h.yun;
  if (!Y || Y.elle || abs(Y.son - dolu) < 0.01) return;
  Y.son = dolu;
  Y.a.fill(1 - dolu);
  yunYaz(h);
}
/* ---- keçinin memesi: modelde yok, karnın arkasına küçük bir meme eklenir ---- */
export function memeTak(h, hazirla) {
  const m = mal("#e3c6b8", 0.8),
    g = dondur(
      [
        [0, -0.04],
        [0.018, -0.037],
        [0.031, -0.025],
        [0.039, -0.005],
        [0.043, 0.02],
        [0.046, 0.05],
      ],
      20,
    ),
    kem = h.M.findIndex((_, i) => h.par[i] === 0 && h.K[i].name && /Spine|Pelvis|Hip|Body|Root/i.test(h.K[i].name)),
    ke = kem < 0 ? h.par.indexOf(0) : kem;
  m.userData.hayvan = 1;
  hazirla(m);
  const ekle = (geo, x, y, z) => {
    const a = new T.Mesh(geo, m);
    a.castShadow = true;
    a.frustumCulled = false;
    a.matrixAutoUpdate = false;
    a.ustKemik = a.kb = ke;
    a.ters = h.M[ke].clone().invert();
    a.yer = V(x, y, z);
    a.yerel = new T.Matrix4();
    h.govde.add(a);
    h.ag.push(a);
    h.kati.push(a);
    return a;
  };
  g.scale(1, 1, 1.35);
  const UST = MEME.keci.y + 0.095, // karna yapıştığı yer: küçülürken buraya çekilir
    yaz = (a, u = 0) => {
      const k = h.memeK;
      a.yerel
        .copy(a.ters)
        .multiply(m4.makeTranslation(a.yer.x * k, UST + (a.yer.y - UST) * k, MEME.keci.z + (a.yer.z - MEME.keci.z) * k))
        .multiply(m4.makeScale(k * (1 - 0.12 * u), k * (1 + 0.55 * u), k * (1 - 0.12 * u)));
    },
    m4 = new T.Matrix4(),
    L = [ekle(g, 0, MEME.keci.y + 0.052, MEME.keci.z)];
  h.memeK = 1;
  // meme uçları: sağılırken aşağı uzar (uzat 0..1)
  h.memeUc = [1, -1].map((x) => {
    const a = ekle(
      dondur(
        [
          [0, -0.012],
          [0.005, -0.01],
          [0.0075, 0.004],
          [0.013, 0.03],
        ],
        12,
      ),
      x * MEME.keci.x,
      MEME.keci.y + 0.01,
      MEME.keci.z,
    );
    L.push(a);
    return (u) => yaz(a, u);
  });
  h.memeBoy = (b) => {
    h.memeK = memeOl(b);
    for (const a of L) (yaz(a), (a.visible = h.memeK > 0.2));
  };
  h.memeBoy(1);
}
// yavruda meme yok denecek kadar küçüktür, büyüdükçe dolar (b: büyüme 0..1)
const memeOl = (b) => 0.08 + 0.92 * yum(0.05, 0.45, b),
  karin = (z) => 0.405 - (z + 0.12) * 0.17; // ineğin memesiz karın çizgisi
/* ---- ineğin memesi modelin kendi gövdesinde: yavruda karın çizgisine çekilir ---- */
export function memeKur(h) {
  const g = h.ag[0],
    G = g.geometry,
    s = g.skeleton,
    J = G.attributes.skinIndex,
    W = G.attributes.skinWeight,
    al = (a, i, j) => a.array[i * (a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize) + (a.offset || 0) + j] ?? 0,
    A = new T.Matrix4(),
    v = V(),
    asa = V(),
    L = [];
  for (let i = 0; i < G.attributes.position.count; i++) {
    const p = h.nok[i][0],
      u = karin(p.z) - p.y;
    if (u <= 0 || p.y < 0.27 || p.z > -0.1 || p.z < -0.46 || abs(p.x) > 0.15) continue;
    let ic = 0,
      en = 0,
      eb = 0;
    for (let j = 0; j < 4; j++) {
      const q = al(W, i, j),
        b = al(J, i, j);
      if (h.par[s.kn[b]] === 0) ic += q;
      if (q > en) ((en = q), (eb = b));
    }
    const w = yum(0.3, 0.8, ic) * yum(0.15, 0.1, abs(p.x)) * yum(-0.46, -0.4, p.z);
    if (w < 0.01) continue;
    A.multiplyMatrices(h.M[s.kn[eb]], s.boneInverses[eb]).invert();
    const a0 = v.set(0, 0, 0).applyMatrix4(A).clone();
    L.push({
      i,
      w,
      p0: V().fromBufferAttribute(G.attributes.position, i),
      n0: V().fromBufferAttribute(G.attributes.normal, i),
      d: v
        .set(0, u * w, 0)
        .applyMatrix4(A)
        .sub(a0)
        .clone(),
      asa: asa.set(0, -1, 0).applyMatrix4(A).sub(a0).normalize().clone(),
    });
  }
  const P = G.attributes.position,
    N = G.attributes.normal,
    pz = new T.BufferAttribute(new Float32Array(P.count * 3), 3),
    nz = new T.BufferAttribute(new Float32Array(P.count * 3), 3);
  for (let i = 0; i < P.count; i++) (v.fromBufferAttribute(P, i).toArray(pz.array, i * 3), v.fromBufferAttribute(N, i).toArray(nz.array, i * 3));
  G.setAttribute("position", pz);
  G.setAttribute("normal", nz);
  h.memeK = 1;
  h.memeBoy = (b) => {
    const k = 1 - (h.memeK = memeOl(b));
    for (const q of L) {
      v.copy(q.p0)
        .addScaledVector(q.d, k)
        .toArray(pz.array, q.i * 3);
      v.copy(q.n0)
        .lerp(q.asa, k * q.w)
        .normalize()
        .toArray(nz.array, q.i * 3);
    }
    pz.needsUpdate = nz.needsUpdate = true;
  };
}
// i. meme ucunun yeri (gövde ölçüsünde), memenin büyüklüğüne göre
function memeUcu(s, i) {
  const [y, z] = MEME[s.id].uc[i],
    k = s.h3.memeK ?? 1,
    u = s.id === "inek" ? karin(z) : MEME.keci.y + 0.095;
  return [u + (y - u) * k, z, s.id === "inek" ? 1 : k];
}
// meme uçlarının yeri ve altına giren takımın ölçüsü (tam boy hayvanda metre)
const MEME = {
  // uc: arka ve ön meme ucu (y, z)
  inek: {
    x: 0.037,
    z: -0.27,
    uc: [
      [0.297, -0.313],
      [0.307, -0.225],
    ],
    r: 0.098,
    h: 0.145,
    tz: 0.03,
    tr: 0.13,
  },
  keci: {
    x: 0.02,
    y: 0.247,
    z: -0.08,
    uc: [
      [0.246, -0.08],
      [0.246, -0.08],
    ],
    r: 0.066,
    h: 0.1,
    tz: 0.12,
    tr: 0.105,
  },
};

/* ---- yardımcılar ---- */
function* sur(sure, fn) {
  let t = 0;
  yield (dt) => {
    t = min(sure, t + dt);
    fn(t, dt, t / sure);
    return t >= sure;
  };
}
// gövdeye bağlı noktanın odadaki yeri; yerde: gövde sallansa da yerinde duran nokta
const govdede = (s, v) => v.applyMatrix4(s.h3.Dl[0]).applyMatrix4(s.h3.kok.matrixWorld);
const yerde = (s, x, z, y = 0) => {
  const o = s.olc,
    c = cos(s.yon),
    n = sin(s.yon);
  return V(s.pos.x + (x * c + z * n) * o, s.ev.y + s.kat + y * o, s.pos.z + (z * c - x * n) * o);
};
const zip = (u) => (u >= 1 ? 1 : max(0.001, 1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2)); // küçükten büyüyüp hafifçe taşar
function koy(s, kok) {
  s.hazirMal(kok);
  s.esyaKok.add(kok);
  (s.takimlar ||= []).push(kok);
  return kok;
}
const kaldir = (s, ...L) => {
  for (const k of L) (k.removeFromParent(), k.traverse((x) => x.geometry?.dispose()));
  s.takimlar = (s.takimlar || []).filter((k) => !L.includes(k));
};
// ortaya gelir, yan durur; altına girecek takımın yerindeki top kenara yuvarlanır
function* durus(s, aci) {
  yield* s.kalk();
  const uzak = hypot(s.pos.x - s.ev.x, s.pos.z - s.ev.z) > 0.12 + s.H * 0.2,
    git = function* (q) {
      if (q) ((s.ev.x = q.x), (s.ev.z = q.z));
      if (q || uzak) yield* s.yol(s.ev.x, s.ev.z, 1.1);
    };
  yield* git(s.cevre.acikYer?.(s, uzak ? s.ev.x : s.pos.x, uzak ? s.ev.z : s.pos.z));
  // evine varamayıp koltuğun ardında kaldıysa bir kez daha: görünen yere
  const q = s.cevre.acikYer?.(s, s.pos.x, s.pos.z);
  if (q) yield* git(q);
  yield* s.don(s.yandan(aci), 1.5);
  s.h3.bakY = 0;
  yield* s.bekle(0.35);
  const t = s.esyalar.top,
    y = sign(sar(s.bakis() - s.yon)) || 1;
  if (t && hypot(t.p.x - s.pos.x, t.p.z - s.pos.z) < s.en * 0.62 + t.r) {
    const a = s.yon + PI * 0.93;
    t.v.set(sin(a) * 1.1, 0, cos(a) * 1.1);
    t.serbest = true;
  }
  return y;
}
// takımın duracağı yerde mama ya da su kabı varsa önce o çekilir (evcil.js yerUygun); L: hayvana göre [x, z, yarıçap]
function* yerAc(s, L) {
  s.isYer = L.map(([x, z, r]) => {
    const p = yerde(s, x, z);
    return [p.x, p.z, r * s.olc];
  });
  const dolu = () => ["kap", "su"].some((ad) => {
    const e = s.esyalar[ad];
    return e && s.isYer?.some(([x, z, r]) => hypot(e.p.x - x, e.p.z - z) < r + e.r);
  });
  if (!dolu()) return;
  s.cikSay = 0;
  const t1 = s.t + 0.9;
  yield () => !dolu() || s.t > t1;
}
// ürün havada döner, sonra ekrana doğru uçar ve sepete girer
function* sepete(s, kok, ad, boy) {
  // ad: hünerin adı ya da alınınca yapılacak iş
  const a = kok.position.clone(),
    r0 = kok.rotation.y;
  yield* sur(0.95, (t, dt, u) => {
    kok.position.y = a.y + 0.05 * sin(PI * u);
    kok.rotation.y = r0 + TAU * yum(0, 1, u);
  });
  if (typeof ad === "function") ad();
  else s.urunVer(ad);
  const r1 = kok.rotation.y;
  yield* sur(0.85, (t, dt, u) => {
    const g = s.cevre.goz(),
      q = u * u * (1.6 - 0.6 * u),
      d = V(a.x - g.x, a.y - g.y, a.z - g.z),
      L = d.length() || 1;
    d.multiplyScalar(min(0.45, L * 0.5) / L);
    d.y -= 0.16;
    kok.position.set(a.x + (g.x + d.x - a.x) * q, a.y + (g.y + d.y - a.y) * q + 0.12 * sin(PI * u), a.z + (g.z + d.z - a.z) * q);
    kok.rotation.y = r1 + 3 * u;
    kok.scale.setScalar(max(0.001, boy * (1 - 0.35 * u) * yum(1, 0.82, u)));
  });
  kaldir(s, kok);
}

/* ---- buzağı ve oğlak daha süt vermez, süt içer: güğümden dolan biberonu emer, kalan süt şişeyle çocuğun olur ---- */
function gugum(r) {
  const me = mal("#cfd6db", 0.34, { metalness: 0.12, side: T.DoubleSide }),
    h = r * 3.3,
    k = topla(
      ag(
        dondur([
          [0, 0.01 * h],
          [r * 0.94, 0.01 * h],
          [r, 0.03 * h],
          [r, h * 0.56],
          [r * 0.93, h * 0.64],
          [r * 0.6, h * 0.78],
          [r * 0.56, h * 0.88],
          [r * 0.68, h * 0.92],
          [r * 0.68, h * 0.95],
          [r * 0.6, h * 0.95],
          [r * 0.52, h * 0.88],
        ]),
        me,
      ),
      ...[0.1, 0.52].map((y) => {
        const t = ag(new T.TorusGeometry(r * 1.005, r * 0.03, 6, 36), me, 0, h * y, 0);
        t.rotation.x = PI / 2;
        return t;
      }),
      ...[1, -1].map((x) => {
        const t = ag(new T.TorusGeometry(r * 0.24, r * 0.045, 8, 20, PI), me, x * r * 0.74, h * 0.68, 0);
        t.rotation.z = -x * (PI / 2 - 0.55);
        return t;
      }),
      ag(new T.CylinderGeometry(r * 0.55, r * 0.55, 0.003, 28), mal("#fffdf7", 0.35, { emissive: "#55524a", emissiveIntensity: 0.3 }), 0, h * 0.9, 0),
    ),
    kapak = topla(
      ag(
        dondur([
          [0, h * 0.075],
          [r * 0.5, h * 0.065],
          [r * 0.72, h * 0.03],
          [r * 0.74, 0],
          [r * 0.7, 0],
        ]),
        me,
      ),
      ag(new T.SphereGeometry(r * 0.13, 14, 10), me, 0, h * 0.09, 0),
    );
  kapak.position.y = h * 0.945;
  k.add(kapak);
  return { kok: k, kapak, h };
}
// biberon: emziğin ucu başlangıçta, şişe +y yönünde; boy uzunluğu
function biberon(b) {
  const r = b * 0.2,
    cam = ag(
      dondur([
        [r * 0.62, b * 0.24],
        [r * 0.95, b * 0.34],
        [r, b * 0.42],
        [r, b * 0.95],
        [r * 0.9, b],
        [0, b],
      ]),
      mal("#dff0f5", 0.08, { transparent: true, opacity: 0.3, depthWrite: false }),
    ),
    sut = ag(
      dondur([
        [0, 0],
        [r * 0.58, 0],
        [r * 0.89, b * 0.1],
        [r * 0.94, b * 0.18],
        [r * 0.94, b * 0.7],
        [0, b * 0.7],
      ]),
      mal("#fffdf6", 0.35, { emissive: "#5a564c", emissiveIntensity: 0.35 }),
      0,
      b * 0.24,
      0,
    ),
    k = topla(
      cam,
      sut,
      ag(new T.CylinderGeometry(r * 0.74, r * 0.74, b * 0.07, 28), mal("#3f8fd0", 0.45), 0, b * 0.215, 0),
      ag(
        dondur(
          [
            [0, 0],
            [r * 0.16, b * 0.008],
            [r * 0.22, b * 0.04],
            [r * 0.2, b * 0.09],
            [r * 0.34, b * 0.14],
            [r * 0.6, b * 0.185],
          ],
          20,
        ),
        mal("#d99a6c", 0.55),
      ),
    );
  cam.renderOrder = 2;
  cam.castShadow = false;
  return { kok: k, kalan: (u) => ((sut.visible = u > 0.02), (sut.scale.y = max(0.02, u))) };
}
function* yavruSut(s) {
  const y = yield* durus(s, 1.2),
    h = s.h3,
    o = s.olc,
    r = s.id === "inek" ? 0.1 : 0.075,
    gu = gugum(r),
    bi = biberon((s.id === "inek" ? 0.36 : 0.27) * o),
    yer = yerde(s, y * (s.id === "inek" ? 0.42 : 0.3), 0.12),
    agz = V(0, gu.h * o * 0.8, 0).add(yer),
    Q0 = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), PI), // güğümün üstünde emziği aşağı değil yukarı bakar
    UST = V(0, 1, 0),
    d = V(),
    q = new T.Quaternion(),
    // ağızda: emzik dudakların arasında, şişe önden ve yukarıdan gelir
    agizda = (e) => {
      const p = s.bogazDunya(0.012, 0.006);
      d.set(0, 0, 1).transformDirection(h.Dl[h.bas]).transformDirection(h.kok.matrixWorld);
      d.y = max(d.y, -0.1) + 0.62;
      q.setFromUnitVectors(UST, d.normalize());
      return e ? p.addScaledVector(d, e) : p;
    };
  yield* yerAc(s, [[y * (s.id === "inek" ? 0.42 : 0.3), 0.12, r]]);
  koy(s, gu.kok);
  gu.kok.position.copy(yer);
  gu.kok.rotation.y = s.yon;
  h.bakY = 22 * y;
  yield* sur(0.6, (t, dt, u) => gu.kok.scale.setScalar(o * zip(u)));
  const k0 = gu.kapak.position.y;
  yield* sur(0.55, (t, dt, u) => {
    // kapak kalkar, güğümün kenarına dayanır
    const e = yum(0, 1, u);
    gu.kapak.position.set(0, k0 + 0.12 * sin(PI * e) - (k0 - r * 0.74) * e, r * 1.12 * e);
    gu.kapak.rotation.x = (PI / 2 - 0.14) * e;
  });
  koy(s, bi.kok);
  bi.kok.quaternion.copy(Q0);
  const yk = V(0, (s.id === "inek" ? 0.42 : 0.32) * o, 0).add(agz);
  yield* sur(0.8, (t, dt, u) => {
    bi.kok.position.lerpVectors(agz, yk, yum(0, 1, u));
    bi.kok.scale.setScalar(zip(min(1, u * 1.3)));
  });
  h.bakY = 0;
  const SURE = 6.2;
  s.oynat("emzir", SURE);
  yield* sur(1.1, (t, dt, u) => {
    const e = yum(0, 1, u),
      p = agizda((1 - e) * 0.05 * o);
    bi.kok.position.lerpVectors(yk, p, e);
    // başın önünden dolanır, yüze değmez
    bi.kok.position.add(
      V(sin(s.yon) * 0.16 + cos(s.yon) * y * 0.16, 0.05, cos(s.yon) * 0.16 - sin(s.yon) * y * 0.16).multiplyScalar(o * sin(PI * e)),
    );
    bi.kok.quaternion.slerpQuaternions(Q0, q, e);
  });
  let dm = 0.5;
  yield* sur(SURE - 2, (t, dt, u) => {
    bi.kalan(1 - 0.93 * yum(0.04, 0.97, u));
    bi.kok.position.copy(agizda());
    bi.kok.quaternion.copy(q);
    if ((dm -= dt) < 0) {
      dm = zar(0.7, 1.2);
      s.isr.at("damla", bi.kok.position, {
        v: V(zar(-0.05, 0.05), 0.02, zar(-0.05, 0.05)),
        boy: 0.008 * o + 0.002,
        omur: 0.6,
        g: 2.4,
        renk: "#fffdf6",
      });
    }
  });
  const p1 = bi.kok.position.clone(),
    q1 = q.clone();
  yield* sur(0.7, (t, dt, u) => {
    bi.kok.position.copy(p1).addScaledVector(d, 0.16 * o * yum(0, 1, u));
    bi.kok.quaternion.copy(q1);
    bi.kok.scale.setScalar(max(0.001, 1 - yum(0.35, 1, u)));
  });
  kaldir(s, bi.kok);
  // kalan süt çocuğun
  h.bakY = 22 * y;
  const boy = 0.7 + 0.3 * o,
    si = sise(0.062);
  koy(s, si.kok);
  yield* sur(0.8, (t, dt, u) => {
    si.kok.position.copy(agz);
    si.kok.position.y += (gu.h * 0.3 * o + 0.08) * yum(0, 1, u);
    si.kok.scale.setScalar(boy * zip(u));
    si.kok.rotation.y = s.yon + 2 * u;
  });
  s.isr.at("yildiz", si.kok.position.clone().add(V(0.05, 0.12, 0)), { v: V(0.05, 0.16, 0), boy: 0.05, omur: 1.1 });
  yield* sepete(s, si.kok, "sut", boy);
  yield* sur(0.4, (t, dt, u) => gu.kok.scale.setScalar(max(0.001, o * yum(1, 0, u))));
  kaldir(s, gu.kok);
  h.bakY = 0;
  yield* s.sevin();
}

export const CIFTLIK = {
  araba: (s) => arabaCek(s, { koy, kaldir, sepete }),
  *sut(s) {
    if (s.can.evre() < 1) return yield* yavruSut(s);
    const y = yield* durus(s, 1.28),
      m = MEME[s.id],
      o = s.olc,
      kv = kova(m.r, m.h),
      tb = tabure(m.tr),
      h = s.h3;
    const kn = m.tr + (s.id === "inek" ? 0.27 : 0.17);
    yield* yerAc(s, [
      [y * kn, m.tz, m.tr],
      [y * kn * 0.94, m.z, m.r],
    ]);
    kv.kalan(0);
    koy(s, kv.kok);
    koy(s, tb.kok);
    kv.kok.rotation.set(0, s.yon, 0, "YXZ");
    tb.kok.rotation.y = s.yon;
    kv.kok.scale.setScalar(0.001);
    tb.kok.scale.setScalar(0.001);
    h.sagYan = y;
    const SURE = 7.4,
      dis = kn,
      kY = (x, z) => kv.kok.position.copy(yerde(s, x, z));
    h.oyna("sagil", SURE + 2.6);
    // önce tabure gelir, kova yandan memenin altına kayar
    yield* sur(1.25, (t) => {
      tb.kok.position.copy(yerde(s, y * dis, m.tz));
      tb.kok.scale.setScalar(o * zip(t / 0.45));
      kv.kok.scale.setScalar(o * zip((t - 0.2) / 0.4));
      kY(y * dis * 0.94 * yum(1.2, 0.6, t), m.z - 0.0);
    });
    // iki memeden sırayla süt
    const sm = mal("#fffefb", 0.35, { emissive: "#fffaf0", emissiveIntensity: 0.32 }),
      ip = [0, 1].map(() => {
        const a = ag(new T.CylinderGeometry(0.0042, 0.0058, 1, 8).translate(0, -0.5, 0), sm);
        a.visible = false;
        return koy(s, a);
      }),
      UST = V(0, 1, 0);
    let son = -1;
    yield* sur(SURE - 1.5, (t, dt, u) => {
      kv.kalan(yum(0, 1, u) * 0.85 + 0.03);
      kY(0, m.z);
      const f = t * 1.55;
      ip.forEach((a, i) => {
        const q = (((f + i * 0.5) % 1) + 1) % 1,
          b = yum(0, 0.12, q) * yum(0.62, 0.44, q) * yum(0, 0.3, t) * yum(1, 0.96, u);
        h.memeUc?.[i](b);
        a.visible = b > 0.03;
        if (!a.visible) return;
        // çapraz iki meme; yarısında öteki çapraza geçilir
        const x = (i ? -1 : 1) * (u < 0.5 || h.memeUc ? 1 : -1) * m.x,
          [uy, uz, kx] = memeUcu(s, i),
          p = govdede(s, V(x * kx, uy - (h.memeUc ? 0.005 * b : 0), uz)),
          e = yerde(s, x * 0.5, m.z + (uz - m.z) * 0.6, kv.y),
          d = p.clone().sub(e),
          L = d.length(),
          ilk = yum(0, 0.12, q);
        a.position.copy(p);
        a.quaternion.setFromUnitVectors(UST, d.multiplyScalar(1 / L));
        a.scale.set(o * (0.55 + 0.5 * b), L * ilk, o * (0.55 + 0.5 * b));
        const n = Math.floor(f + i * 0.5) * 2 + i;
        if (q > 0.14 && n > son) {
          son = n;
          for (let j = 0; j < 2; j++)
            s.isr.at("damla", e, {
              v: V(zar(-0.12, 0.12) * o, 0.32 * Math.sqrt(o), zar(-0.12, 0.12) * o),
              boy: 0.011 * o + 0.002,
              omur: 0.32,
              g: 2.6,
              renk: "#fffdf6",
            });
        }
      });
    });
    kaldir(s, ...ip);
    h.memeUc?.forEach((f) => f(0));
    kv.kalan(0.88);
    // kova dışarı alınır; süt taburedeki şişeye dökülür, kapağı kapanır
    const boy = 0.7 + 0.3 * o,
      si = sise(0.062),
      sy = yerde(s, y * dis, m.tz, tb.h),
      agz = sy.clone().add(V(0, si.b * boy * 0.96, 0)),
      ileri = V(sin(s.yon), 0, cos(s.yon)),
      ust = V(),
      on = V(),
      // eğik kova: ağzının kenarı e noktasında durur
      dok = (e, a) => {
        ust.set(0, cos(a), 0).addScaledVector(ileri, sin(a));
        on.set(0, -sin(a), 0).addScaledVector(ileri, cos(a));
        kv.kok.position
          .copy(e)
          .addScaledVector(ust, -m.h * o)
          .addScaledVector(on, -m.r * o);
        kv.kok.rotation.x = a;
      },
      dudak = agz
        .clone()
        .add(V(0, 0.045, 0))
        .addScaledVector(ileri, -0.004),
      E = V(),
      D = V();
    si.doldur(0);
    si.kapat(0);
    koy(s, si.kok);
    si.kok.position.copy(sy);
    si.kok.rotation.y = s.yon;
    yield* sur(0.9, (t, dt, u) => {
      kY(y * dis * 0.94 * yum(0, 1, u), m.z);
      si.kok.scale.setScalar(boy * zip(max(0, u * 2 - 1)));
    });
    h.bakY = 26 * y;
    D.copy(kv.kok.position)
      .addScaledVector(V(0, 1, 0), m.h * o)
      .addScaledVector(ileri, m.r * o); // kovanın kenarı yerdeyken
    yield* sur(0.95, (t, dt, u) => {
      const e = yum(0, 1, u),
        a = 0.3 * yum(0.45, 1, u);
      dok(E.lerpVectors(D, dudak, e).add(V(0, 0.05 * o * sin(PI * e), 0)), a);
      kv.egik(0.88, a);
    });
    const dk = koy(s, ag(new T.CylinderGeometry(0.0052, 0.0044, 1, 10).translate(0, -0.5, 0), sm));
    dk.visible = false;
    yield* sur(2.3, (t, dt, u) => {
      const a = 0.3 + 0.62 * yum(0, 0.85, u);
      dok(dudak, a);
      const ak = kv.egik(0.88, a),
        dolu = yum(0.08, 0.97, u) * 0.96,
        dip = sy.y + si.doldur(dolu) * boy;
      dk.visible = ak;
      const L = dudak.y - dip;
      dk.position.copy(dudak).addScaledVector(ileri, 0.004);
      dk.scale.set(yum(1, 0.9, u) * (0.9 + 0.1 * sin(t * 31)), L * yum(0.04, 0.12, u), yum(1, 0.9, u));
    });
    kaldir(s, dk);
    yield* sur(0.8, (t, dt, u) => {
      const e = yum(0, 1, u),
        a = 0.92 * (1 - yum(0, 0.7, u));
      dok(E.lerpVectors(dudak, D, e).add(V(0, 0.05 * o * sin(PI * e), 0)), a);
      kv.egik(0.42, a);
      si.kapat(yum(0.35, 0.8, u));
    });
    s.isr.at("yildiz", si.kok.position.clone().add(V(0.05, 0.12, 0)), { v: V(0.05, 0.16, 0), boy: 0.05, omur: 1.1 });
    yield* sepete(s, si.kok, "sut", boy);
    yield* sur(0.4, (t, dt, u) => {
      tb.kok.scale.setScalar(max(0.001, o * yum(1, 0, u)));
      kv.kok.scale.setScalar(max(0.001, o * yum(1, 0, u)));
    });
    kaldir(s, tb.kok, kv.kok);
    h.bakY = 0;
    yield* s.sevin();
  },
  *yun(s) {
    const h = s.h3,
      Y = h.yun;
    if (!Y) return;
    const y = yield* durus(s, 1.32);
    yield* yerAc(s, [
      [y * 0.36, 0.05, 0.2],
      [y * 0.4, -0.25, 0.16],
    ]);
    const o = s.olc,
      mk = koy(s, makine(0.17)),
      M = new T.Matrix4(),
      q0 = new T.Quaternion(),
      ym = mal("#efe6d0", 0.98),
      ym2 = mal("#ddd0b4", 0.98),
      yer = [],
      // son geçiş göğsün yünü: omuzdan öne, sonra geriye
      T0 = [0.42, 0.95, 1.45, 1.92, 1.3],
      Z0 = [0.16, 0.24, 0.3, 0.27, 0.4],
      Z1 = [-0.33, -0.34, -0.34, -0.3, -0.33],
      YE = 0.44,
      mkO = 0.55 + 0.45 * o;
    Y.elle = true;
    s.hazirMal(topla(new T.Mesh(undefined, ym), new T.Mesh(undefined, ym2)));
    h.sagYan = y;
    h.oyna("kirkil", 12.3);
    // yün yüzeyi: gövde ekseninin çevresinde açıya ve boya göre yarıçap
    const yuzey = (z, f) => {
      let a = 0,
        b = 0;
      for (let i = 0; i < Y.n; i++) {
        if (Y.w[i] < 0.35) continue;
        const p = Y.k[i],
          dz = p.z - z,
          x = abs(p.x),
          g = atan2(x, p.y - YE) - f;
        if (abs(dz) > 0.16 || abs(g) > 0.6) continue;
        const k = exp(-(dz * dz) / 0.0025 - (g * g) / 0.045);
        a += k * hypot(x, p.y - YE);
        b += k;
      }
      return b > 1e-6 ? a / b : 0.15;
    };
    // makinenin z,f noktasındaki yeri ve yönü (kaldirma: yüzeyden uzaklık)
    const A = V(),
      B = V(),
      C = V(),
      E = V();
    const koyMk = (z, f, kal, dt) => {
      const r = yuzey(z, f) - KALIN * 0.72 + kal,
        r2 = yuzey(z - 0.08, f) - KALIN * 0.72 + kal;
      A.set(y * r * sin(f), YE + r * cos(f), z);
      B.set(y * r2 * sin(f), YE + r2 * cos(f), z - 0.08)
        .sub(A)
        .normalize(); // gidiş: göğüsten kuyruğa
      C.set(y * sin(f), cos(f), 0);
      E.crossVectors(C, B).normalize();
      C.crossVectors(B, E).normalize();
      M.makeBasis(E, C, B);
      q0.setFromRotationMatrix(M);
      const W = new T.Quaternion().setFromRotationMatrix(M.extractRotation(M.multiplyMatrices(h.kok.matrixWorld, h.Dl[0])));
      mk.quaternion.copy(W.multiply(q0));
      mk.position.copy(govdede(s, A));
      mk.scale.setScalar(0.17 * mkO);
    };
    const dus = (p) => {
      const r = zar(0.03, 0.05) * mkO,
        a = koy(s, tutam(r, Math.random() < 0.6 ? ym : ym2)),
        d = s.yon + (PI / 2) * y;
      a.position.copy(p);
      a.rotation.set(zar(0, 3), zar(0, 3), zar(0, 3));
      yer.push({
        a,
        r,
        v: V(sin(d) * zar(0.25, 0.55) + zar(-0.1, 0.1), zar(0.1, 0.4), cos(d) * zar(0.25, 0.55) + zar(-0.1, 0.1)),
        w: zar(-3, 3),
        yer: s.ev.y + r * zar(0.5, 0.8),
      });
    };
    const dussun = (dt) => {
      for (const e of yer) {
        if (e.dur) continue;
        e.v.y -= 3.2 * dt;
        e.v.multiplyScalar(exp(-dt * 1.8));
        e.a.position.addScaledVector(e.v, dt);
        e.a.rotation.x += e.w * dt;
        if (e.a.position.y < e.yer) ((e.a.position.y = e.yer), (e.dur = 1), e.a.rotation.set(zar(-0.2, 0.2), zar(0, 6), zar(-0.2, 0.2)));
      }
    };
    const N = T0.length,
      GEC = 1.45,
      DON = 0.5;
    let say = 0;
    yield* sur(0.5, (t, dt, u) => koyMk(Z0[0], T0[0], 0.22 * (1 - yum(0, 1, u)), dt));
    for (let i = 0; i < N; i++) {
      let dir = false;
      yield* sur(GEC, (t, dt, u) => {
        const z = Z0[i] + (Z1[i] - Z0[i]) * u;
        koyMk(z, T0[i] + (i === N - 1 ? 0.7 * u : 0) + 0.012 * sin(t * 60), 0, dt);
        for (let j = 0; j < Y.n; j++) {
          const p = Y.k[j];
          if (Y.a[j] >= 1 || p.z < z - 0.05) continue;
          const f = atan2(abs(p.x), p.y - YE);
          if (f < T0[i] + 0.3 || i === N - 1) Y.a[j] = min(1, Y.a[j] + dt * 7 * yum(-0.05, 0.03, p.z - z));
        }
        yunYaz(h);
        if ((say -= dt) < 0) {
          say = 0.2;
          dus(mk.position);
        }
        dussun(dt);
      });
      const son = i === N - 1;
      yield* sur(DON, (t, dt, u) => {
        const q = yum(0, 1, u);
        if (son) koyMk(Z1[i], T0[i] + 0.7, 0.3 * q, dt);
        else koyMk(Z1[i] + (Z0[i + 1] - Z1[i]) * q, T0[i] + (T0[i + 1] - T0[i]) * q, 0.1 * sin(PI * q), dt);
        if (son) {
          mk.scale.setScalar(max(0.001, 0.17 * mkO * (1 - q)));
          for (let j = 0; j < Y.n; j++) Y.a[j] = max(Y.a[j], q);
          yunYaz(h);
        }
        dussun(dt);
      });
    }
    kaldir(s, mk);
    // yerdeki tutamlar toplanıp yumak olur
    const hd = yerde(s, y * 0.36, 0.05);
    hd.y += 0.02;
    const yk = koy(s, yumak(0.075).kok),
      boy = 0.7 + 0.3 * o;
    yk.position.copy(hd);
    yk.scale.setScalar(0.001);
    h.bakY = 24 * y;
    const bas = yer.map((e) => e.a.position.clone());
    yield* sur(1.25, (t, dt, u) => {
      dussun(0);
      yer.forEach((e, i) => {
        const q = yum(0, 1, u * 1.5 - (i / yer.length) * 0.5);
        e.a.position.lerpVectors(bas[i], hd, q);
        e.a.position.y += 0.14 * sin(PI * q) + 0.05 * q;
        e.a.scale.setScalar(max(0.001, e.r * (1 - yum(0.75, 1, q))));
      });
      yk.scale.setScalar(max(0.001, boy * zip(yum(0.25, 1, u))));
      yk.rotation.y = 5 * u;
    });
    kaldir(s, ...yer.map((e) => e.a));
    yield* sur(0.35, (t, dt, u) => (yk.position.y = hd.y + 0.16 * yum(0, 1, u)));
    yield* sepete(s, yk, "yun", boy);
    Y.elle = false;
    h.bakY = 0;
    yield* s.oyna("silkin", 2);
    yield* s.sevin();
  },
};
// kendiliğinden yaptıkları (evcil.js KENDI ve HEVES'e katar)
const genc = (s) => s.olc < 0.8;
export const HAL = {
  *yalan(s) {
    yield* s.don(s.yandan(zar(0.9, 1.3)));
    yield* s.oyna("yalan", zar(3.6, 4.6));
    yield* s.oyna(Math.random() < 0.5 ? "silkin" : "kulak", 2);
  },
  *sinekKov(s) {
    for (const a of ["kulak", "sinek", "kuyruk"]) yield* s.oyna(a, a === "sinek" ? 3 : 2);
  },
  // yeri eşeler, başını savurup kişner
  *eseleAt(s) {
    yield* s.don(s.yandan(zar(0.7, 1.2)));
    yield* s.oyna("esele", 3);
    yield* s.oyna("basAt", 2);
    s.bak3();
    if (Math.random() < 0.4) yield* s.ot();
    else yield* s.bekle(0.8);
    s.h3.bakY = 0;
  },
  // kuzu, buzağı, oğlak: koşar, durup zıplar, yine koşar; büyükler ağır ağır gezip silkinir
  *kosZip(s) {
    if (!genc(s) && s.id !== "keci") {
      yield* s.gez();
      yield* s.oyna("silkin", 2);
      return;
    }
    for (let i = 0; i < 2; i++) {
      yield* s.gez(genc(s) ? 1.9 : 1.5);
      yield* s.oyna(s.id === "keci" ? "yanZip" : "zipla", s.id === "keci" ? 2.4 : 1.5);
    }
    yield* s.oyna("silkin", 1.8);
  },
  *tosla(s) {
    // top yakınsa boşluğa değil topa toslar
    const t = s.esyalar.top;
    if (t && !t.tutuk && hypot(t.p.x - s.ev.x, t.p.z - s.ev.z) < s.menzil() * 0.8) return yield* s.topOyna(2);
    yield* s.don(s.yandan(1.2));
    yield* s.oyna("durt", 2.2);
    yield* s.oyna("yanZip", 2.4);
  },
};
export { sur, koy, kaldir, sepete, zip };
