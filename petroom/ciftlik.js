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
  return { kok: topla(s, c, k, p, ...L) };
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
  const e = {
    kok: k,
    r,
    h,
    kalan(o) {
      const y = h * (0.05 + 0.78 * o),
        q = (a + (r - a) * (y / h)) * 0.965;
      sut.visible = o > 0.01;
      sut.position.y = y;
      sut.scale.set(q, q, q);
      e.y = y;
      return y;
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
    a.yerel = h.M[ke]
      .clone()
      .invert()
      .multiply(new T.Matrix4().makeTranslation(x, y, z));
    h.govde.add(a);
    h.ag.push(a);
    h.kati.push(a);
    return a;
  };
  g.scale(1, 1, 1.35);
  ekle(g, 0, MEME.keci.y + 0.052, MEME.keci.z);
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
    const y0 = a.yerel.clone(),
      m4 = new T.Matrix4();
    return (u) => a.yerel.copy(y0).multiply(m4.makeScale(1 - 0.12 * u, 1 + 0.55 * u, 1 - 0.12 * u));
  });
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
  for (const k of L) k.removeFromParent();
  s.takimlar = (s.takimlar || []).filter((k) => !L.includes(k));
};
// ortaya gelir, yan durur; altına girecek takımın yerindeki top kenara yuvarlanır
function* durus(s, aci) {
  yield* s.kalk();
  if (hypot(s.pos.x - s.ev.x, s.pos.z - s.ev.z) > 0.12 + s.H * 0.2) yield* s.yol(s.ev.x, s.ev.z, 1.1);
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

export const CIFTLIK = {
  araba: (s) => arabaCek(s, { koy, kaldir, sepete }),
  *sut(s) {
    const y = yield* durus(s, 1.28),
      m = MEME[s.id],
      o = s.olc,
      kv = kova(m.r, m.h),
      tb = tabure(m.tr),
      h = s.h3;
    kv.kalan(0);
    koy(s, kv.kok);
    koy(s, tb.kok);
    kv.kok.rotation.y = tb.kok.rotation.y = s.yon + (y > 0 ? 0 : PI);
    kv.kok.scale.setScalar(0.001);
    tb.kok.scale.setScalar(0.001);
    h.sagYan = y;
    const SURE = 7.4,
      dis = m.tr + (s.id === "inek" ? 0.27 : 0.17),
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
          [uy, uz] = m.uc[i],
          p = govdede(s, V(x, uy - (h.memeUc ? 0.005 * b : 0), uz)),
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
    // kova dışarı alınır, içinden dolu şişe çıkar
    yield* sur(0.9, (t, dt, u) => kY(y * dis * 0.94 * yum(0, 1, u), m.z));
    h.bakY = 26 * y;
    const boy = 0.7 + 0.3 * o,
      si = sise(0.062),
      a = kv.kok.position.clone();
    koy(s, si.kok);
    yield* sur(0.75, (t, dt, u) => {
      kv.kalan(0.88 * (1 - 0.8 * yum(0, 0.8, u)));
      si.kok.position.set(a.x, a.y + m.h * o * 0.35 + (m.h * o * 0.8 + 0.12) * yum(0, 1, u), a.z);
      si.kok.scale.setScalar(boy * zip(u));
      si.kok.rotation.y = s.yon + 2 * u;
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
    const y = yield* durus(s, 1.32),
      o = s.olc,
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
    yield* s.don(s.yandan(1.2));
    yield* s.oyna("durt", 2.2);
    yield* s.oyna("yanZip", 2.4);
  },
};
export { sur, koy, kaldir, sepete, zip };
