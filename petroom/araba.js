// At küçük bir araba çeker: koşumu takılır, sepet dolusu havucu çocuğun önüne getirir. Ölçüler tam boy atta metre; tayda onunla küçülür.
// Araba iki tekerlekli: kolları (oklar) atın iki yanında durur, dingil yalnız tekerleklerin döndüğü yöne gider, at da onun önünde kavis çizer.
import * as T from "three";
import { yum } from "./hayvan.js";
const { sin, cos, abs, min, max, PI, hypot, atan2, sign, exp } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const mal = (renk, r = 0.7, ek) => new T.MeshStandardMaterial({ color: renk, roughness: r, metalness: 0, ...ek }),
  ag = (g, m, x = 0, y = 0, z = 0) => {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.castShadow = a.receiveShadow = true;
    return a;
  },
  topla = (...L) => {
    const g = new T.Group();
    if (L.length) g.add(...L);
    return g;
  },
  boru = (P, r, m, n = 40) => ag(new T.TubeGeometry(new T.CatmullRomCurve3(P), n, r, 10), m);
const AR = {
  r: 0.17, // tekerlek
  iz: 0.235, // tekerleğin ortadan uzaklığı
  L: 1.13, // atın ortasından dingile
  ok: [0.215, 0.6, 0.2], // okun koşuma bağlandığı yer
};

// durağan parçaları malzemesine göre tek ağda toplar: telefonda az çizim çağrısı
function birlestir(k) {
  const B = new Map();
  k.updateMatrixWorld(true);
  const I = k.matrixWorld.clone().invert(),
    M = new T.Matrix4();
  k.traverse((x) => {
    if (!x.isMesh) return;
    const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone();
    g.applyMatrix4(M.multiplyMatrices(I, x.matrixWorld));
    if (!B.has(x.material)) B.set(x.material, []);
    B.get(x.material).push(g);
    x.geometry.dispose();
  });
  k.clear();
  for (const [m, L] of B) {
    const g = new T.BufferGeometry();
    for (const ad of ["position", "normal"]) {
      const d = new Float32Array(L.reduce((n, q) => n + q.attributes[ad].array.length, 0));
      let i = 0;
      for (const q of L) {
        d.set(q.attributes[ad].array, i);
        i += q.attributes[ad].array.length;
      }
      g.setAttribute(ad, new T.BufferAttribute(d, 3));
    }
    k.add(ag(g, m));
  }
  return k;
}

/* ---- araba: başlangıcı dingilin altında, yerde; ileri +z ---- */
function tekerlek(r) {
  const s = mal("#f0b63a", 0.5),
    k = topla(),
    ce = ag(new T.TorusGeometry(r * 0.9, r * 0.085, 10, 44), s),
    la = ag(new T.CylinderGeometry(r, r, r * 0.17, 44, 1, true), mal("#4b4440", 0.6, { side: T.DoubleSide })),
    go = ag(new T.CylinderGeometry(r * 0.2, r * 0.2, r * 0.34, 20), mal("#d9483b", 0.5)),
    uc = ag(new T.SphereGeometry(r * 0.12, 14, 10), mal("#f0b63a", 0.45));
  ce.rotation.y = la.rotation.z = go.rotation.z = PI / 2;
  uc.position.x = r * 0.18;
  k.add(ce, la, go, uc);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU,
      c = ag(new T.CylinderGeometry(r * 0.045, r * 0.055, r * 0.78, 8), s, 0, cos(a) * r * 0.5, sin(a) * r * 0.5);
    c.rotation.x = a;
    k.add(c);
  }
  return birlestir(k);
}
function havuclar(r, n) {
  // sepetten taşan havuçlar: uçları içeride, yeşilleri dışarıda
  const P = [
      [0, -0.55],
      [0.05, -0.42],
      [0.1, -0.2],
      [0.14, 0.1],
      [0.15, 0.3],
      [0.12, 0.38],
      [0, 0.41],
    ],
    G = new T.LatheGeometry(
      P.map(([x, y]) => new T.Vector2(x, y)),
      16,
    ),
    Y = new T.ConeGeometry(0.035, 0.42, 6).translate(0, 0.21, 0),
    mt = [mal("#ee7a22", 0.6), mal("#e56a18", 0.6)],
    ye = [mal("#5d9a36", 0.8), mal("#77b046", 0.8)],
    k = topla();
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 3,
      u = Math.sqrt((i + 0.4) / n) * 0.62,
      h = topla(ag(G, mt[i % 2]));
    for (let j = 0; j < 5; j++) {
      const q = ag(Y, ye[j % 2], 0, 0.38, 0);
      q.rotation.set(0.38 * cos(j * 1.26), 0, 0.38 * sin(j * 1.26));
      h.add(q);
    }
    h.scale.setScalar(r * 0.92);
    h.position.set(cos(a) * u * r, r * (0.42 - 0.12 * u), sin(a) * u * r);
    h.rotation.set(sin(a) * u * 1.15, 0, -cos(a) * u * 1.15);
    k.add(h);
  }
  return k;
}
// hasır sepet: ağız yarıçapı r; başlangıcı tabanı
function sepet(r) {
  const k = topla(),
    m1 = mal("#c08a4e", 0.85),
    m2 = mal("#a8723a", 0.85),
    h = r * 0.95,
    N = 9;
  k.add(ag(new T.CylinderGeometry(r * 0.94, r * 0.74, h, 32, 1, true), mal("#8f5f30", 0.9, { side: T.DoubleSide }), 0, h / 2, 0));
  k.add(ag(new T.CylinderGeometry(r * 0.74, r * 0.74, 0.004, 28), m2, 0, 0.004, 0));
  for (let j = 0; j < N; j++) {
    // örgü: her sıra bir içeri bir dışarı
    const y = ((j + 0.5) / N) * h,
      R = r * (0.76 + 0.2 * (y / h)),
      P = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU,
        q = R + r * 0.022 * cos(a * 12 + (j % 2) * PI);
      P.push(V(cos(a) * q, y, sin(a) * q));
    }
    k.add(ag(new T.TubeGeometry(new T.CatmullRomCurve3(P, true), 96, r * 0.052, 6, true), j % 2 ? m1 : m2));
  }
  const d = ag(new T.TorusGeometry(r * 0.97, r * 0.07, 8, 40), m1, 0, h, 0);
  d.rotation.x = PI / 2;
  k.add(d);
  for (const s of [-1, 1]) {
    const q = ag(new T.TorusGeometry(r * 0.24, r * 0.05, 8, 20, PI), m2, s * r * 0.97, h, 0);
    q.rotation.y = PI / 2;
    k.add(q);
  }
  const hv = havuclar(r, 9);
  hv.position.y = h * 0.62;
  k.add(hv);
  return { kok: birlestir(k), h };
}
function araba() {
  const { r, iz, L } = AR,
    kir = mal("#d9483b", 0.55),
    kir2 = mal("#c33b30", 0.55),
    od = mal("#b67a43", 0.7),
    od2 = mal("#8c5c33", 0.7),
    k = topla(),
    en = 0.36,
    boy = 0.44,
    y0 = 0.24,
    yan = 0.13;
  k.add(ag(new T.BoxGeometry(en, 0.02, boy), od, 0, y0, 0));
  for (let i = 0; i < 2; i++) {
    const y = y0 + 0.012 + yan * (0.27 + i * 0.5),
      m = i ? kir : kir2,
      b = yan * 0.46;
    k.add(ag(new T.BoxGeometry(0.016, b, boy + 0.02), m, en / 2, y, 0), ag(new T.BoxGeometry(0.016, b, boy + 0.02), m, -en / 2, y, 0));
    k.add(ag(new T.BoxGeometry(en, b, 0.016), m, 0, y, boy / 2), ag(new T.BoxGeometry(en, b, 0.016), m, 0, y, -boy / 2));
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1]) k.add(ag(new T.BoxGeometry(0.03, yan + 0.05, 0.03), od2, (a * en) / 2, y0 + yan / 2, (b * boy) / 2));
  // dingil ve yatakları
  const di = ag(new T.CylinderGeometry(0.014, 0.014, iz * 2, 12), mal("#6f6a66", 0.45), 0, r, 0);
  di.rotation.z = PI / 2;
  k.add(di);
  for (const a of [-1, 1]) k.add(ag(new T.BoxGeometry(0.03, y0 - r + 0.02, 0.09), od2, a * 0.15, (y0 + r) / 2, 0));
  const te0 = topla(),
    te1 = topla();
  const te = [1, -1].map((s) => {
    const d = s > 0 ? te0 : te1,
      t = tekerlek(r);
    d.position.set(s * iz, r, 0);
    if (s < 0) d.rotation.y = PI;
    d.add(t);
    return t;
  });
  const oklar = topla();
  // oklar: kasanın altından çıkar, sağrının dışından dolanıp omuza varır
  const [ox, oy, oz] = AR.ok;
  for (const s of [-1, 1]) {
    oklar.add(
      boru(
        [
          V(s * 0.165, y0 - 0.02, -0.12),
          V(s * 0.17, y0 - 0.01, 0.2),
          V(s * 0.215, y0 + 0.08, 0.36),
          V(s * 0.255, oy - 0.12, 0.56),
          V(s * 0.262, oy - 0.02, 0.82),
          V(s * (ox + 0.03), oy, L + oz - 0.1),
          V(s * (ox + 0.022), oy + 0.004, L + oz + 0.1),
          V(s * (ox + 0.035), oy + 0.018, L + oz + 0.2),
        ],
        0.0135,
        od,
        56,
      ),
    );
    oklar.add(ag(new T.SphereGeometry(0.018, 12, 10), mal("#f0b63a", 0.45), s * (ox + 0.035), oy + 0.018, L + oz + 0.2));
  }
  const ar = ag(new T.CylinderGeometry(0.012, 0.012, 0.4, 10), od2, 0, y0 + 0.03, 0.31);
  ar.rotation.z = PI / 2;
  oklar.add(ar);
  const sp = sepet(0.15);
  sp.kok.position.set(0, y0 + 0.011, 0);
  birlestir(k).add(birlestir(oklar), te0, te1, sp.kok);
  k.userData.araba = 1;
  return { kok: k, te, sp, oklar };
}

/* ---- koşum: atın gövdesi ölçülür, kayışlar üstüne oturur ---- */
// noktalardan geçen yassı kayış; N dışarı yön, W en yönü
function kayis(P, N, W, en, kal, kapali, m) {
  const n = P.length,
    p = [],
    ix = [],
    K = kapali ? n : n - 1;
  for (let i = 0; i < n; i++)
    for (const [a, b] of [
      [-0.5, 0],
      [-0.42, 1],
      [0.42, 1],
      [0.5, 0],
    ]) {
      const q = P[i]
        .clone()
        .addScaledVector(W[i], a * en)
        .addScaledVector(N[i], b * kal);
      p.push(q.x, q.y, q.z);
    }
  for (let i = 0; i < K; i++) {
    const a = i * 4,
      b = ((i + 1) % n) * 4;
    for (let j = 0; j < 3; j++) ix.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return ag(g, m);
}
function kosum(h) {
  const nok = h.nok.map(([p]) => p),
    der = mal("#5a3420", 0.6, { side: T.DoubleSide }),
    pir = mal("#e3b64a", 0.35),
    kir = mal("#d9483b", 0.8, { side: T.DoubleSide }),
    k = topla(),
    // kesitteki açıya göre yarıçap: penceredeki en dıştaki nokta, sonra yumuşatılır
    kesit = (L, A) => {
      const r = A.map((a) => {
        let b = 0;
        for (const [q, u] of L) if (abs(atan2(sin(q - a), cos(q - a))) < 0.16 && u > b) b = u;
        return b;
      });
      return r.map((_, i) => {
        let t = 0,
          w = 0;
        for (let j = -3; j <= 3; j++) {
          const e = r[i + j];
          if (!e) continue;
          const g = exp((-j * j) / 4);
          t += g * e;
          w += g;
        }
        return max(t / (w || 1), r[i] * 0.985);
      });
    };
  // kolan: gövdenin çevresini dolanır
  const cy = 0.7,
    kolan = (z, en, kal, m, a0 = 0, a1 = TAU, pay = 0.004) => {
      const L = nok.filter((p) => abs(p.z - z) < 0.035 && p.y > 0.42 && abs(p.x) < 0.24).map((p) => [atan2(p.x, p.y - cy), hypot(p.x, p.y - cy)]),
        n = 56,
        kp = a1 - a0 > TAU - 0.01,
        A = Array.from({ length: n }, (_, i) => a0 + ((a1 - a0) * i) / (kp ? n : n - 1)),
        r = kesit(L, A),
        N = A.map((a) => V(sin(a), cos(a), 0));
      k.add(
        kayis(
          N.map((v, i) =>
            v
              .clone()
              .multiplyScalar(r[i] + pay)
              .add(V(0, cy, z)),
          ),
          N,
          A.map(() => V(0, 0, 1)),
          en,
          kal,
          kp,
          m,
        ),
      );
    };
  const [ox, oy, oz] = AR.ok;
  kolan(oz, 0.15, 0.012, kir, -0.95, 0.95, 0.002); // eyer altı keçe
  kolan(oz, 0.045, 0.012, der, 0, TAU, 0.012);
  // göğüs kayışı: bir yandan öbür yana göğsün önünden geçer
  const gy = 0.73,
    zc = 0.3,
    L = nok.filter((p) => abs(p.y - gy) < 0.035 && p.z > 0.12).map((p) => [atan2(p.x, p.z - zc), hypot(p.x, p.z - zc)]),
    n = 48,
    A = Array.from({ length: n }, (_, i) => -2.05 + (4.1 * i) / (n - 1)),
    r = kesit(L, A),
    N = A.map((a) => V(sin(a), 0, cos(a))),
    yy = A.map((a) => gy - 0.1 * yum(1.1, 2.05, abs(a)));
  k.add(
    kayis(
      N.map((v, i) =>
        v
          .clone()
          .multiplyScalar(r[i] + 0.008)
          .add(V(0, yy[i], zc)),
      ),
      N,
      A.map(() => V(0, 1, 0)),
      0.05,
      0.013,
      false,
      der,
    ),
  );
  // okların geçtiği halkalar
  for (const s of [-1, 1]) {
    const t = ag(new T.TorusGeometry(0.03, 0.0065, 8, 20), pir, s * (ox + 0.026), oy + 0.002, oz);
    k.add(t);
    k.add(ag(new T.BoxGeometry(0.012, 0.1, 0.034), der, s * (ox - 0.008), oy + 0.075, oz));
  }
  // boyuna küçük çan
  const c = ag(new T.SphereGeometry(0.026, 16, 12), pir);
  c.position.copy(N[n >> 1]).multiplyScalar(r[n >> 1] + 0.03);
  c.position.add(V(0, gy - 0.04, zc));
  k.add(c);
  return birlestir(k);
}

const zip = (u) => (u >= 1 ? 1 : max(0.001, 1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2));
function* sur(sure, fn) {
  let t = 0;
  yield (dt) => {
    t = min(sure, t + dt);
    fn(t, dt, t / sure);
    return t >= sure;
  };
}
const G = [
  // atın ortasından uzaklık, yarıçap
  [0.75, 0.13],
  [0.4, 0.2],
  [0, 0.22],
  [-0.4, 0.22],
  [-0.95, 0.27],
  [-1.2, 0.27],
];
// at ve araba bu yerde dururken eşyaya, duvara ne kadar değer (0: hiç)
function engel(s, px, pz, yon) {
  const o = s.olc,
    H = s.cevre.harita?.();
  let c = 0;
  for (const [q, r0] of G) {
    const x = px + sin(yon) * q * o,
      z = pz + cos(yon) * q * o,
      r = r0 * o + 0.03;
    for (const ad of ["kap", "su", "havuz", "basamak", "tunel", "cicek"]) {
      const e = s.esyalar[ad];
      if (e) c += max(0, s.icinde(e, x, z, r)[0]) * 9;
    }
    if (H?.kapali(x, z, r)) c += 0.8;
  }
  return c;
}
// parmakla gösterilen yere: önce kavis, sonra düz; hiçbir yere değmeden en yakına varan yol (yoksa null)
function hedefSec(s, ax, az, yon0, p) {
  const o = s.olc,
    L = AR.L * o,
    A = 0.12 * o,
    d0 = hypot(p.x - ax - sin(yon0) * L, p.z - az - cos(yon0) * L),
    m = max(s.menzil() + 0.25, hypot(p.x - s.ev.x, p.z - s.ev.z) + 0.7);
  let iyi = null;
  // bir adım ilerler; değerse ya da odadan uzaklaşırsa null
  const adim = (S, w) => {
      const yon = S.yon + w * A,
        x = S.x + sin((S.yon + yon) / 2) * A,
        z = S.z + cos((S.yon + yon) / 2) * A,
        px = x + sin(yon) * L,
        pz = z + cos(yon) * L;
      if (hypot(px - s.ev.x, pz - s.ev.z) > m || engel(s, px, pz, yon) > max(0.001, S.e)) return null;
      return { x, z, yon, u: S.u + A, e: 0, q: hypot(p.x - px, p.z - pz) };
    },
    say = (S, P) => {
      const c = S.q + P.reduce((n, [u, w]) => n + u * (0.05 + 0.05 * abs(w * o)), 0) / o;
      if (!iyi || c < iyi.c) iyi = { c, q: S.q, P };
    },
    duz = (S, P) => {
      // kavisten sonra düz: hedefe yaklaştıkça sürer
      const u0 = S.u;
      for (let q = 99, n = 0; S && S.q < q && n < 26; n++) {
        q = S.q;
        S = adim(S, 0);
        if (S) say(S, [...P, [S.u - u0, 0]]);
      }
    },
    B = { x: ax, z: az, yon: yon0, u: 0, q: d0, e: engel(s, ax + sin(yon0) * L, az + cos(yon0) * L, yon0) + 0.02 };
  duz(B, []);
  for (const w of [0.3, -0.3, 0.6, -0.6, 1, -1, 1.35, -1.35]) {
    let S = B;
    for (let n = 1; n <= 20 && S; n++) {
      S = adim(S, w / o);
      if (!S) break;
      const P = [[S.u, w / o]];
      say(S, P);
      if (n % 3 === 0) duz(S, P);
    }
  }
  return iyi && iyi.q < max(0.4 * o, d0 * 0.55) ? iyi.P : null;
}
// arabayla birlikte sığacağı yol: eşyaya ve duvara değmeyen, çocuğa yandan görünen
function yolSec(s) {
  const o = s.olc,
    L = AR.L * o,
    k = s.cevre.goz(),
    b = atan2(k.x - s.ev.x, k.z - s.ev.z);
  let iyi = null;
  // önce çocuğa yandan görünen yollar; oda dar gelirse öbür yönler de denenir
  const dene = (A) => {
    for (const y of [1, -1])
      for (const a of A)
        for (const D of [1.35, 1, 0.65, 0.3])
          for (const kv of [0.45, -0.45, 0])
            for (const w of [0, -0.2, 0.2]) {
              const u = D * (0.45 + 0.55 * o),
                F = { x: s.ev.x + sin(b) * w, z: s.ev.z + cos(b) * w, yon: b + y * a };
              // bitişten geriye: dingil izini takip eder
              let c = abs(a - 1.35) * 0.4 + (1.35 - D) * 0.7 + (kv ? 0 : 0.12) + abs(w) * 0.3,
                yon = F.yon,
                ax = F.x + sin(yon) * (0.35 * o - L),
                az = F.z + cos(yon) * (0.35 * o - L);
              const n = 7,
                P = [];
              for (let i = 0; i <= n; i++) {
                const px = ax + sin(yon) * L,
                  pz = az + cos(yon) * L;
                c += engel(s, px, pz, yon);
                c += max(0, hypot(px - s.ev.x, pz - s.ev.z) - s.menzil()) * 2;
                P.push({ x: px, z: pz, yon });
                ax -= (sin(yon) * u) / n;
                az -= (cos(yon) * u) / n;
                yon -= (kv * y) / n;
              }
              c += hypot(P[n].x - s.pos.x, P[n].z - s.pos.z) * 0.12;
              if (!iyi || c < iyi.c) iyi = { c, u, w: (kv * y) / u, S: P[n] };
            }
  };
  dene([1.35, 1.15, 1.6, 0.9, 1.9]);
  if (iyi.c > 1.6) dene([0.6, 0.3, 2.2, 2.6]);
  return iyi;
}
export function* arabaCek(s, { koy, kaldir, sepete }) {
  const h = s.h3,
    o = s.olc,
    L = AR.L * o;
  yield* s.kalk();
  const q = yolSec(s);
  yield* s.yol(q.S.x, q.S.z, 1.1);
  yield* s.don(q.S.yon, 1.5);
  yield* s.kay(q.S.x, q.S.z, q.S.yon, 0.6);
  s.haric = s.kul = null;
  const A = araba(),
    kk = kosum(h),
    zar = V(0, 0.72, 0.25),
    M = new T.Matrix4(),
    MK = new T.Matrix4();
  koy(s, A.kok);
  koy(s, kk);
  s.arabada = true;
  s.arabaHedef = null;
  kk.matrixAutoUpdate = false;
  let yon = s.yon,
    ax = s.pos.x - sin(yon) * L,
    az = s.pos.z - cos(yon) * L,
    ya = null,
    kZip = 0.001,
    aZip = 0.001;
  const top = s.esyalar.top,
    v0 = V();
  // her karede, at yerini aldıktan sonra: koşum gövdeye, araba oklarının ucundan koşuma bağlı durur
  kk.userData.tik = (dt) => {
    MK.multiplyMatrices(h.kok.matrixWorld, h.Dl[0]);
    kk.matrix
      .copy(MK)
      .multiply(M.makeTranslation(zar.x, zar.y, zar.z))
      .multiply(M.makeScale(kZip, kZip, kZip))
      .multiply(M.makeTranslation(-zar.x, -zar.y, -zar.z));
    kk.matrixWorldNeedsUpdate = true;
    const [ox, oy, oz] = AR.ok,
      p = v0.set(0, oy, oz).applyMatrix4(MK),
      c = cos(yon),
      n = sin(yon),
      e = (x) => s.destek(ax + x * AR.iz * o * c, az - x * AR.iz * o * n),
      y = s.ev.y + (e(1) + e(-1)) / 2;
    ya = ya == null ? y : ya + (y - ya) * (1 - exp(-9 * dt));
    A.kok.position.set(ax, ya, az);
    A.kok.rotation.set(-atan2(p.y - ya - oy * o, (AR.L + oz) * o), yon, 0, "YXZ");
    A.kok.scale.setScalar(o * aZip);
  };
  h.oyna("kulak", 1.6);
  yield* sur(0.55, (t, dt, u) => (kZip = zip(u)));
  yield* s.bekle(0.25);
  yield* sur(0.6, (t, dt, u) => (aZip = zip(u)));
  yield* s.bekle(0.4);
  // çeker: önce boynunu indirip yüklenir, araba ağır ağır hızlanır; P: [uzunluk, kavis] parçaları
  const hiz = s.hiz0 * 0.95;
  let sap = 0;
  function* cek(P) {
    const U = P.reduce((n, q) => n + q[0], 0);
    s.oynat("arabaCek", U / hiz + 2.6);
    let yol = 0,
      v = 0;
    yield* s.bekle(0.35);
    yield (dt) => {
      let i = 0,
        n = P[0][0];
      while (yol >= n - 1e-6 && i < P.length - 1) n += P[++i][0];
      const kav = P[i][1],
        kal = U - yol,
        hh = hiz / (1 + 0.8 * abs(kav * L)), // dar kavisi ağır alır
        hd = min(hh, 0.05 + 1.5 * kal) * (kal > 0.004 ? 1 : 0);
      v += (hd - v) * (1 - exp(-dt * (hd > v ? 2.2 : 9)));
      const d = min(kal, v * dt),
        w = d * kav;
      yol += d;
      yon += w / 2;
      ax += sin(yon) * d;
      az += cos(yon) * d;
      yon += w / 2;
      A.te.forEach((t, i) => {
        const y = i ? -1 : 1; // dıştaki tekerlek daha çok döner
        t.rotation.x += (y * (d - y * w * AR.iz * o)) / (AR.r * o);
      });
      s.pos.x = ax + sin(yon) * L;
      s.pos.z = az + cos(yon) * L;
      sap += (max(-0.09, min(0.09, kav * L * 0.4)) * min(1, v / (hiz * 0.6)) - sap) * (1 - exp(-dt * 6));
      s.yon = yon + sap;
      if (top && !top.tutuk) {
        // yoldaki top yana itilir
        const x = top.p.x - ax,
          z = top.p.z - az,
          r = 0.3 * o + top.r;
        if (hypot(x, z) < r) {
          const y = sign(x * cos(yon) - z * sin(yon)) || 1;
          top.v.x += (cos(yon) * y * 0.8 - top.v.x) * min(1, dt * 10);
          top.v.z += (-sin(yon) * y * 0.8 - top.v.z) * min(1, dt * 10);
        }
      }
      return yol >= U - 0.004;
    };
  }
  yield* cek([[q.u, q.w]]);
  yield* s.bekle(0.5);
  // geldi: çocuğa bakar, kişner; sepet arabadan kalkıp ekrana gelir
  s.bak3();
  yield* s.ot();
  const sp = A.sp.kok;
  A.kok.updateMatrixWorld(true);
  const wp = sp.getWorldPosition(V()),
    wq = sp.getWorldQuaternion(new T.Quaternion()),
    boy = o;
  sp.removeFromParent();
  koy(s, sp);
  sp.position.copy(wp);
  sp.quaternion.copy(wq);
  sp.rotation.set(0, yon, 0);
  sp.scale.setScalar(boy);
  s.isr.at("yildiz", wp.clone().add(V(0.05, 0.25 * o, 0)), { v: V(0.05, 0.16, 0), boy: 0.05, omur: 1.1 });
  yield* sur(0.8, (t, dt, u) => (sp.position.y = wp.y + 0.3 * o * yum(0, 1, u)));
  yield* sepete(
    s,
    sp,
    () => {
      s.can.not("u_havuc");
      s.can.oyna(0.12);
      s.kalp(3, "yildiz");
      s.olay("urun:havuc");
      s.olay("durum");
    },
    boy,
  );
  // koşumlu bekler: çocuk yerde bir yer gösterirse arabayı oraya çeker
  let yaya = null;
  for (let n = 0; n < 6; n++) {
    let t = 0;
    s.oynat("kulak", 2);
    yield (dt) => s.arabaHedef || (t += dt) > (n ? 4 : 5.5);
    const p = s.arabaHedef;
    s.arabaHedef = null;
    if (!p) break;
    h.bakY = 0;
    s.isr.at("yildiz", V(p.x, s.ev.y + 0.06, p.z), { v: V(0, 0.12, 0), boy: 0.07, omur: 1.4 });
    if (hypot(p.x - s.pos.x, p.z - s.pos.z) > 0.3 * o) {
      const P = hedefSec(s, ax, az, yon, p);
      if (!P) {
        yaya = p; // arabayla sığmaz: araba çözülür, at oraya kendi yürür
        break;
      }
      yield* cek(P);
      s.can.oyna(0.05);
      yield* s.bekle(0.4);
    }
    s.kalp(2);
    s.bak3();
  }
  s.arabada = false;
  yield* sur(0.5, (t, dt, u) => (aZip = max(0.001, yum(1, 0, u))));
  yield* sur(0.35, (t, dt, u) => (kZip = max(0.001, yum(1, 0.7, u))));
  kaldir(s, A.kok, kk);
  h.bakY = 0;
  if (yaya) {
    yield* s.yol(yaya.x, yaya.z, 1.1);
    yield* s.don(s.yandan(0.7));
  }
  yield* s.sevin();
}
// düğmenin resmi: havuç sepetli araba, oksuz
export function arabaResim(r) {
  const A = araba();
  A.oklar.visible = false;
  A.kok.scale.setScalar(r * 2.6);
  A.kok.rotation.y = 0.75;
  return { kok: topla(A.kok) };
}
