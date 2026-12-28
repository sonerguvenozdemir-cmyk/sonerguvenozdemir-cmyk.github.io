// Büyük hayvanların işleri: fil hortumuyla su çekip saksıdaki çiçekleri sular; zürafa ağaçtan elma, geyik çalıdan böğürtlen koparıp sepete bırakır; deve sırtında hurma getirir
import * as T from "three";
import { yum } from "./hayvan.js";
import { lokma, yemKabi } from "./esya.js";
import { sur, koy, kaldir, sepete, zip } from "./ciftlik.js";
import { KENDI, HEVES } from "./kucuk.js";
const { sin, cos, min, max, PI, hypot, sqrt } = Math,
  TAU = 2 * PI,
  uret = (t) => () => (t = (t * 16807) % 2147483647) / 2147483647;
const mal = (renk, ek) => new T.MeshStandardMaterial({ color: renk, roughness: 0.75, metalness: 0, ...ek });
const RENK = ["#f2b134", "#e8586f", "#f7f1e3", "#a66bd4", "#f0813c", "#e8586f", "#f2b134"];
function yaprak(en, boy, kiv = 0.25) {
  // dipten uca hafif kıvrılan yassı yaprak; dibi 0'da, ucu +y'de
  const g = new T.PlaneGeometry(1, 1, 4, 8).translate(0, 0.5, 0),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      w = sin(PI * min(1, 0.08 + y * 0.92)) ** 0.7;
    P.setXYZ(i, x * w * en, y * boy, boy * (kiv * y * y - 0.35 * x * x * w));
  }
  g.computeVertexNormals();
  return g;
}
const golge = (o) => {
  o.traverse((x) => x.isMesh && ((x.castShadow = x.receiveShadow = true), (x.frustumCulled = false)));
  return o;
};
// saksı: ac(0) boynu bükük tomurcuklar, ac(1) dik ve açmış çiçekler
export function saksi(r) {
  const kok = new T.Group(),
    z = uret(77),
    h = r * 1.25,
    toprakR = r * 0.86;
  const pr = [
      [0.62, 0],
      [0.68, 0.02],
      [0.92, 0.98],
      [1.03, 1],
      [1.05, 1.18],
      [0.95, 1.2],
      [0.88, 1.02],
      [0.0, 1.0],
    ].map(([a, b]) => new T.Vector2(a * r, b * h * 0.8)),
    kap = new T.Mesh(new T.LatheGeometry(pr, 40), mal("#c06a43", { side: T.DoubleSide })),
    toprak = new T.Mesh(new T.CircleGeometry(toprakR, 32).rotateX(-PI / 2), mal("#4a3323", { roughness: 1 })),
    ty = h * 0.83;
  toprak.position.y = ty;
  kok.add(kap, toprak);
  const ys = mal("#4f8f3a", { side: T.DoubleSide }),
    yg = yaprak(r * 0.26, r * 0.85, 0.45);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + z() * 0.4,
      m = new T.Mesh(yg, ys),
      k = new T.Group();
    m.rotation.x = 0.5 + z() * 0.6;
    m.scale.setScalar(0.75 + z() * 0.45);
    k.position.set(sin(a) * r * 0.25, ty, cos(a) * r * 0.25);
    k.rotation.y = a;
    k.add(m);
    kok.add(k);
  }
  const L = RENK.map((renk, i) => {
    const a = i ? ((i - 1) / 6) * TAU + 0.3 : 0,
      u = i ? r * 0.55 : 0,
      boy = r * (i ? 1.5 + z() * 0.45 : 2.25),
      k = new T.Group(),
      bas = new T.Group(),
      sap = new T.Mesh(new T.CylinderGeometry(r * 0.028, r * 0.036, 1, 8).translate(0, 0.5, 0), mal("#5b9a42")),
      goz = new T.Mesh(new T.SphereGeometry(r * 0.13, 16, 10).scale(1, 0.6, 1), mal(renk === "#f2b134" ? "#7a4a1e" : "#e9b63a")),
      canak = new T.Mesh(new T.SphereGeometry(r * 0.12, 12, 8), mal("#5b9a42")),
      pg = yaprak(r * 0.2, r * 0.38, -0.12),
      pm = mal(renk, { side: T.DoubleSide, roughness: 0.6 }),
      tac = [];
    canak.position.y = -r * 0.04;
    for (let j = 0; j < 11; j++) {
      const t = new T.Group(),
        p = new T.Mesh(pg, pm);
      t.rotation.y = (j / 11) * TAU;
      p.position.z = r * 0.07;
      t.add(p);
      bas.add(t);
      tac.push(p);
    }
    bas.add(goz, canak);
    k.position.set(sin(a) * u, ty, cos(a) * u);
    k.rotation.y = a;
    k.add(sap, bas);
    kok.add(k);
    return { k, sap, bas, tac, boy, e: i ? 0.22 + z() * 0.12 : 0.05, g: i * 0.07, s: z() * TAU };
  });
  const S = { kok: golge(kok), ad: "cicek", r: r * 1.05, h, ustY: ty, acik: -1, t: 0 };
  S.ac = (q) => {
    if (abs(q - S.acik) < 0.004) return;
    S.acik = q;
    ys.color.set("#8a9a4a").lerp(new T.Color("#4f8f3a"), yum(0, 0.5, q));
    for (const c of L) {
      const u = yum(c.g, c.g + 0.55, q),
        f = yum(c.g + 0.2, c.g + 0.6, q),
        b = c.boy * (0.72 + 0.28 * u);
      c.sap.scale.y = b;
      c.k.rotation.x = c.e + 0.42 * (1 - u); // susuzken yana yatar
      c.bas.position.y = b;
      c.bas.rotation.x = 0.35 + 0.9 * (1 - u);
      c.bas.scale.setScalar(0.62 + 0.38 * f);
      for (const p of c.tac) p.rotation.x = 0.12 + 1.2 * f; // tomurcukta dik, açınca yana
    }
  };
  // hafif salınım
  S.tik = (s, dt) => {
    S.t += dt;
    S.goster += (S.hedef - S.goster) * min(1, dt * 0.9);
    S.ac(S.goster);
    for (const c of L) c.k.rotation.z = 0.025 * sin(S.t * 1.1 + c.s);
  };
  S.goster = S.hedef = 0;
  S.ac(0);
  return S;
}
const { abs, floor } = Math,
  OL = new T.Vector3(),
  V = (x, y, z) => new T.Vector3(x, y, z);
// bir geometriden n tane: f(i) => { p, r, s, c }
function cogalt(g, m, n, f) {
  const a = new T.InstancedMesh(g, m, n),
    o = new T.Object3D(),
    c = new T.Color();
  for (let i = 0; i < n; i++) {
    const q = f(i);
    o.position.set(...q.p);
    o.rotation.set(...(q.r || [0, 0, 0]));
    [q.s].flat().length > 1 ? o.scale.set(...q.s) : o.scale.setScalar(q.s);
    o.updateMatrix();
    a.setMatrixAt(i, o.matrix);
    a.setColorAt(i, c.set(q.c || "#fff"));
  }
  return a;
}
/* -- meyveler: her biri r yarıçaplı, ortası 0'da -- */
function bogurtlenler(L, r, kok) {
  // salkım salkım küçük kürecikler
  const z = uret(31),
    n = 15,
    g = new T.SphereGeometry(1, 8, 6);
  kok.add(
    cogalt(g, mal("#fff", { roughness: 0.28 }), L.length * n, (i) => {
      const [x, y, w] = L[floor(i / n)],
        j = i % n,
        h = 1 - (2 * (j + 0.5)) / n,
        q = sqrt(1 - h * h),
        a = j * 2.4;
      return {
        p: [x + q * cos(a) * r * 0.66, y + h * r * 0.86, w + q * sin(a) * r * 0.66],
        s: r * 0.4,
        c: ["#3a1238", "#4b1747", "#2c0f2e", "#571b4a"][floor(z() * 4)],
      };
    }),
  );
}
const hurmaG = (r) => new T.SphereGeometry(r, 12, 9).scale(0.62, 0.62, 1.15);
function meyve(ad, r) {
  // ağızda taşınan
  const kok = new T.Group();
  if (ad === "elma") kok.add(lokma("elma", r * 2.9));
  else {
    bogurtlenler(
      [
        [0, -r * 0.9, 0],
        [r * 0.95, -r * 0.5, r * 0.2],
        [-r * 0.85, -r * 0.45, -r * 0.3],
      ],
      r * 0.62,
      kok,
    );
    const g = yaprak(r * 1.1, r * 1.9, 0.3),
      m = mal("#4f8f3a", { side: T.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const a = new T.Mesh(g, m);
      a.rotation.set(0.9, i * 2.1, 0, "YXZ");
      kok.add(a);
    }
  }
  return golge(kok);
}
// hasır sepet; ad verilirse içi dolu
export function sepet(r, ad = null) {
  const kok = new T.Group(),
    h = r * 0.95,
    z = uret(53),
    A = mal("#c99a5b", { roughness: 0.9 }),
    B = mal("#a87840", { roughness: 0.9 }),
    n = 7,
    cap = (y) => r * (0.74 + 0.26 * (y / h) ** 0.7);
  for (let i = 0; i < n; i++) {
    const y = (h * (i + 0.5)) / n,
      a = new T.Mesh(new T.TorusGeometry(cap(y) - r * 0.06, h * 0.085, 8, 36).rotateX(PI / 2), i % 2 ? A : B);
    a.position.y = y;
    kok.add(a);
  }
  kok.add(
    cogalt(new T.CylinderGeometry(r * 0.045, r * 0.045, h, 6), mal("#fff", { roughness: 0.9 }), 22, (i) => {
      const a = (i / 22) * TAU,
        q = cap(h * 0.5) - r * 0.015;
      return { p: [sin(a) * q, h * 0.5, cos(a) * q], r: [0.2 * cos(a), 0, -0.2 * sin(a)], s: 1, c: "#d9b071" };
    }),
  );
  const ic = new T.Mesh(
      new T.CylinderGeometry(cap(h) - r * 0.09, cap(0) - r * 0.09, h * 0.96, 28, 1, true).translate(0, h * 0.5, 0),
      mal("#7d5a32", { side: T.DoubleSide, roughness: 1 }),
    ),
    dip = new T.Mesh(new T.CircleGeometry(cap(0) - r * 0.05, 28).rotateX(-PI / 2), mal("#7d5a32", { roughness: 1 })),
    kulp = new T.Mesh(new T.TorusGeometry(r * 0.86, r * 0.055, 8, 30, PI), B);
  dip.position.y = h * 0.05;
  kulp.position.y = h * 0.92;
  kulp.scale.y = 0.85;
  kok.add(ic, dip, kulp);
  if (ad) doldur(kok, ad, r, h, z);
  return { kok: golge(kok), ad: "sepet", r: r * 1.02, h, kulp };
}
function doldur(kok, ad, r, h, z) {
  if (ad === "hurma")
    kok.add(
      cogalt(hurmaG(r * 0.2), mal("#fff", { roughness: 0.32 }), 46, (i) => {
        const a = i * 2.4,
          u = sqrt((i + 0.5) / 46);
        return {
          p: [sin(a) * u * r * 0.68, h * (0.82 + 0.3 * (1 - u * u)) + z() * r * 0.05, cos(a) * u * r * 0.68],
          r: [z() * 0.9 - 0.45, z() * TAU, 0],
          s: 0.9 + z() * 0.25,
          c: ["#7b3a18", "#8f4a1f", "#65300f", "#9c5a28"][i % 4],
        };
      }),
    );
  else if (ad === "elma")
    for (const [x, y, w, d] of [
      [-0.36, 0.72, 0.2, 0],
      [0.36, 0.74, 0.24, 2],
      [0, 0.72, -0.38, 4],
      [0.03, 1.12, 0.05, 1],
    ]) {
      const m = lokma("elma", r * 1.02);
      m.position.set(x * r, y * h + r * 0.35, w * r);
      m.rotation.y = d;
      kok.add(m);
    }
  else {
    const L = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        u = sqrt((i + 0.5) / 26);
      L.push([sin(a) * u * r * 0.64, h * (0.84 + 0.26 * (1 - u * u)), cos(a) * u * r * 0.64]);
    }
    bogurtlenler(L, r * 0.17, kok);
  }
}
/* -- meyveli bitkiler: ağız yüksekliğinde (yk) bir meyvesi +z yanında durur, sallan(0..1) dalları titretir -- */
export function elmaAgaci(yk) {
  const e = yemKabi("agac", 0.1, yk),
    R = e.r / 1.1,
    a = R * 0.34,
    L = [];
  for (let i = 0; i < 11; i++) {
    const b = i ? i * 2.4 : 0,
      y = i ? (((i * 7) % 11) / 11 - 0.42) * R * 1.7 : 0,
      q = R * 1.72 * sqrt(max(0.1, 1 - (y / (R * 1.45)) ** 2)),
      m = lokma("elma", a);
    m.position.set(sin(b) * (i ? q : R * 2), yk + y, cos(b) * (i ? q : R * 2));
    m.rotation.y = i;
    e.kok.add(m);
    L.push(m);
  }
  golge(e.kok);
  return { kok: e.kok, ad: "bitki", r: e.r, uz: R * 2, dal: L[0], boy: a * 0.34, tac: [e.kok.children[2], ...L], yk };
}
export function cali(yk) {
  // topraktan çatallanan böğürtlen çalısı
  const z = uret(19),
    w = yk * 0.36,
    y0 = yk * 0.72,
    b = yk * 0.42,
    kok = new T.Group(),
    dal = new T.Group(),
    YES = ["#4a8a38", "#5c9c42", "#3c7631", "#6aa84c"],
    yuz = (a, y) => w * sqrt(max(0, 1 - ((y - y0) / b) ** 2)),
    m = mal("#fff", { side: T.DoubleSide });
  kok.add(
    cogalt(new T.CylinderGeometry(yk * 0.008, yk * 0.016, 1, 6).translate(0, 0.5, 0), mal("#fff", { roughness: 0.95 }), 11, (i) => {
      const a = i * 2.4,
        e = 0.12 + 0.3 * (i / 11);
      return { p: [sin(a) * yk * 0.03, 0, cos(a) * yk * 0.03], r: [cos(a) * e, 0, -sin(a) * e], s: [1, y0 * (1.05 + 0.2 * z()), 1], c: "#7a5236" };
    }),
    new T.Mesh(new T.SphereGeometry(yk * 0.15, 24, 8, 0, TAU, 0, PI / 2).scale(1, 0.22, 1), mal("#5a4029", { roughness: 1 })),
  );
  dal.add(
    cogalt(yaprak(yk * 0.052, yk * 0.12, 0.4), m, 420, (i) => {
      const a = z() * TAU,
        y = y0 + (z() * 2 - 1) * b * 0.97,
        q = yuz(a, y) * (0.55 + 0.45 * z() ** 0.5);
      return { p: [sin(a) * q, y, cos(a) * q], r: [z() * 2.4, z() * TAU, z() * 1.6 - 0.8], s: 0.75 + z() * 0.5, c: YES[i % 4] };
    }),
  );
  const L = [];
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      y = y0 + (((i * 11) % 30) / 30 - 0.5) * b * 1.7;
    L.push([sin(a) * yuz(a, y) * 1.02, y, cos(a) * yuz(a, y) * 1.02]);
  }
  bogurtlenler(L, yk * 0.026, dal);
  const u = yuz(0, yk) * 0.98,
    f = meyve("bogurtlen", yk * 0.042);
  f.position.set(0, yk, u);
  dal.add(f);
  kok.add(dal);
  golge(kok);
  return { kok, ad: "bitki", r: w * 0.7, uz: u, dal: f, boy: yk * 0.042, tac: [dal], yk };
}
// üreteç çalışırken her karede f(dt) de çağrılır
function* esle(g, f) {
  for (let r = g.next(); !r.done; r = g.next()) {
    const k = r.value;
    yield (dt) => (f(dt), k(dt));
  }
}
function* durulsun(s, ...L) {
  // eşyalar yerlerini bulana kadar bekler
  s.esyaCik?.();
  const t1 = s.t + 2.5;
  yield* s.bekle(0.7);
  yield () => L.every((e) => !e.git) || s.t > t1;
}
// daldan meyve koparır, ağzında sepete götürür, eğilip bırakır
function* daldan(s, e, ad) {
  const o = s.olc,
    z = sqrt(o),
    b = sepet(s.asil.S * 0.085 * o ** 0.75);
  b.kulp.rotation.x = 1.42; // kulpu yana yatık: ağzı içine rahat girer
  s.koyEsya("bitki", e);
  s.koyEsya("sepet", b);
  // ağaç ya da sepet görülen boş zemine sığmadıysa hüner kibarca bırakılır
  if (![["bitki", e], ["sepet", b]].every(([a, q]) => s.esyalar[a] === q && q.gordu !== 0 && (!s.sade() || (s.duvarUygun(q, q.p.x, q.p.z) && s.gorulen(q, q.p.x, q.p.z))))) {
    for (const a of ["bitki", "sepet"]) {
      (s.esyalar[a] || s.bek?.[a])?.kok.removeFromParent();
      delete s.esyalar[a];
      delete s.bek?.[a];
    }
    s.olay("zeminAz");
    return;
  }
  const uz = s.dalUz(e.uz);
  e.kok.rotation.y = s.yanSec(e, uz, "bitki").d + PI;
  yield* durulsun(s, e, b);
  yield* s.yanas(e, uz, "bitki");
  yield* s.yetis(e, uz, "bitki");
  // meyve ağzının önüne gelsin diye dallar az döner; uzanır, kavrar, çeker
  const m = meyve(ad, e.boy),
    r0 = e.kok.rotation.y,
    dr = sar(s.yon + PI - r0),
    t0 = s.t,
    KOP = s.h3.dil ? 1.2 : 1.9, // dilini dolayan önce tutar, sonra ağzına çeker
    dy = V(0, 0, 0);
  let elde = false,
    sal = 0,
    ts = 0,
    tk = 0;
  s.oynat("yaprak", 3.3 * z);
  const tut = () => {
      if (!elde) return;
      m.position.lerpVectors(dy, s.agizDunya(), yum(0, s.h3.dil ? 0.45 : 0.15, (s.t - tk) / z));
      m.rotation.y = s.yon;
    },
    titre = (dt) => {
      sal = max(0, sal - dt * 0.7);
      ts += dt;
      for (const x of e.tac) x.rotation.z = 0.045 * sal * sal * sin(ts * 13);
      tut();
    };
  yield (dt) => {
    const t = (s.t - t0) / z;
    e.kok.rotation.y = r0 + dr * yum(0, 1.1, t);
    if (t > KOP - 0.7 && !elde) sal = max(sal, 0.55 * yum(KOP - 0.7, KOP, t));
    if (t > KOP && !elde) {
      elde = true;
      sal = 1;
      tk = s.t;
      e.dal.getWorldPosition(dy);
      e.dal.visible = false;
      s.hazirMal(m);
      s.esyaKok.add(m);
      s.tutulan = m;
      for (let i = 0; i < 4; i++)
        s.isr.at("ot", s.agizDunya(), {
          v: V((Math.random() - 0.5) * 0.4, 0.15 * Math.random(), (Math.random() - 0.5) * 0.4),
          boy: 0.014 + 0.008 * s.S,
          omur: 1.1,
          g: 1.2,
        });
    }
    titre(dt);
    return t >= 3.3;
  };
  // sepete götürür, başını eğip bırakır
  yield* esle(s.yanas(b, s.agizZ, "sepet"), titre);
  yield* esle(s.yetis(b, s.agizZ, "sepet"), titre);
  const T1 = s.h3.a.yeP?.sure ?? 1.5,
    t1 = s.t;
  // ağzı sepetin kenarının hemen üstünde kalacak kadar eğilir
  s.h3.yeKat = max(0.7, min(0.96, 1 - (b.h + e.boy * 2 - s.agizY) / (s.yapY - s.agizY)));
  s.oynat("ye", (T1 * 2 + 0.9) * z);
  let v = 0,
    y = null;
  yield (dt) => {
    const t = (s.t - t1) / z;
    titre(dt);
    if (elde && t > T1 + 0.2) {
      elde = false;
      y = m.position.y;
    }
    if (y != null) {
      // sepetin içine düşer, bir kez hafifçe seker
      const alt = s.ev.y + b.h * 0.45 + e.boy;
      v -= 9.8 * dt;
      y += v * dt;
      if (y < alt) {
        y = alt;
        v = v < -0.6 ? -v * 0.25 : 0;
      }
      const k = min(1, dt * 14);
      m.position.set(m.position.x + (b.p.x - m.position.x) * k, y, m.position.z + (b.p.z - m.position.z) * k);
    }
    return t > T1 * 2 + 0.9;
  };
  s.h3.yeKat = 1;
  s.tutulan = null;
  // sepet dolu gider, bitki küçülüp kaybolur
  const d = sepet(b.r / 1.02, ad);
  d.kok.position.copy(b.kok.position);
  d.kok.rotation.y = b.kok.rotation.y;
  m.removeFromParent();
  b.kok.removeFromParent();
  delete s.esyalar.sepet;
  koy(s, d.kok);
  s.bak3();
  yield* sepete(s, d.kok, s.hunerAdi, 1);
  delete s.esyalar.bitki;
  yield* sur(0.45, (t, dt, u) => e.kok.scale.setScalar(max(0.001, 1 - u * u)));
  e.kok.removeFromParent();
  s.h3.bakY = 0;
  yield* s.sevin();
}
const sar = (a) => Math.atan2(sin(a), cos(a));
// çökeceği yer: çocuğa yakın, ona yan duran; boynu da gövdesi de hiçbir eşyanın üstüne inmez
function cokYeri(s, g, u) {
  const k = s.cevre.goz();
  let iyi = null;
  for (let i = 0; i < 40; i++) {
    const r = i ? u * (0.25 + 0.2 * (i % 5)) : u * 0.6,
      a = i ? g + (floor(i / 5) - 3.5) * 0.8 : g,
      x = s.ev.x + sin(a) * r,
      z = s.ev.z + cos(a) * r;
    for (const y of [1.2, -1.2]) {
      const d = Math.atan2(k.x - x, k.z - z) + y;
      let c = s.degme(x, z, d, null) * 14 + s.duvarda(x, z, d) * 3 + (1 - cos(a - g)) * 0.12 + abs(r - u * 0.6) * 0.1;
      for (const ad in s.esyalar) {
        const e = s.esyalar[ad];
        if (ad === "yatak") continue;
        for (const q of [0.55, 0.75, 0.95, -0.35])
          c += 6 * max(0, e.r + 0.14 * s.olc - hypot(x + sin(d) * q * s.olc - e.p.x, z + cos(d) * q * s.olc - e.p.z));
      }
      if (!iyi || c < iyi.c) iyi = { c, x, z, d };
    }
  }
  return iyi;
}
/* -- devenin yükü: hörgücün üstünden sarkan örtü, iki yanında birer hurma sepeti. ölçüler devenin kendi (büyük) boyunda -- */
export function heybe(nok) {
  const N = nok.map(([p]) => p).filter((p) => p.z > -0.2 && p.z < 0.32 && p.y > 0.65),
    YE = 0.93,
    [Z0, Z1] = [-0.1, 0.22],
    F = 1.72, // örtü sırttan iki yana bu açıya iner
    nz = 10,
    nf = 28,
    kok = new T.Group(),
    R = [];
  for (let i = 0; i <= nz; i++)
    for (let j = 0; j <= nf; j++) {
      const z = Z0 + ((Z1 - Z0) * i) / nz,
        f = -F + (2 * F * j) / nf;
      let r = 0;
      for (const p of N) if (abs(p.z - z) < 0.045 && abs(Math.atan2(p.x, p.y - YE) - f) < 0.14) r = max(r, hypot(p.x, p.y - YE));
      R.push(r);
    }
  const g = new T.PlaneGeometry(1, 1, nf, nz),
    P = g.attributes.position,
    C = new Float32Array(P.count * 3),
    c = new T.Color();
  for (let i = 0; i <= nz; i++)
    for (let j = 0; j <= nf; j++) {
      let r = 0,
        n = 0;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const u = min(nz, max(0, i + a)) * (nf + 1) + min(nf, max(0, j + b));
          if (R[u]) ((r += R[u]), n++);
        }
      const k = i * (nf + 1) + j,
        z = Z0 + ((Z1 - Z0) * i) / nz,
        f = -F + (2 * F * j) / nf;
      r = max(r / (n || 1), R[k]) + 0.011;
      P.setXYZ(k, r * sin(f), YE + r * cos(f), z);
      c.set(i < 1 || i > nz - 1 || j < 2 || j > nf - 2 ? "#e9c56a" : i === 3 || i === 7 ? "#f1e4c4" : "#b5382f").toArray(C, k * 3);
    }
  g.setAttribute("color", new T.BufferAttribute(C, 3));
  g.computeVertexNormals();
  kok.add(new T.Mesh(g, mal("#fff", { vertexColors: true, side: T.DoubleSide, roughness: 0.95 })));
  const r = 0.125,
    S = [1, -1].map((y) => {
      const e = sepet(r, "hurma");
      e.kulp.visible = false;
      e.kok.position.set(y * (0.195 + r * 0.86), 0.8, (Z0 + Z1) / 2);
      kok.add(e.kok);
      return e;
    });
  // sepetleri örtüye bağlayan ipler: sepet inince onunkiler de kalkar
  const ip = [1, -1].map((y) =>
    cogalt(new T.CylinderGeometry(0.006, 0.006, 1, 6), mal("#fff", { roughness: 1 }), 2, (i) => {
      const z = (Z0 + Z1) / 2 + (i % 2 ? 0.07 : -0.07),
        a = V(y * 0.15, 1.08, z),
        b = V(y * (0.2 + r * 1.2), 0.8 + r * 0.9, z),
        d = b.clone().sub(a);
      return {
        p: a.clone().add(b).multiplyScalar(0.5).toArray(),
        r: [0, 0, Math.atan2(-d.x, d.y)],
        s: [1, d.length(), 1],
        c: "#d9b071",
      };
    }),
  );
  kok.add(...ip);
  return { kok: golge(kok), S, r, ip };
}
export function saksiKur(s, yeni = false) {
  const e = saksi(max(0.055, s.asil.S * 0.17 * (0.25 + 0.75 * s.ek())));
  e.goster = e.hedef = s.can.cicek || 0;
  s.koyEsya("cicek", e, 0);
  if (yeni) s.esyaCik?.();
  return e;
}
export const ISCI = {
  // zürafa yüksekteki elmayı koparır
  *kopar(s) {
    s.hunerAdi = "kopar";
    yield* daldan(s, elmaAgaci(s.yapY), "elma");
  },
  // geyik böğürtlen çalısını koklar, bir dal koparır
  *bogurtlen(s) {
    s.hunerAdi = "bogurtlen";
    yield* daldan(s, cali(s.yapY), "bogurtlen");
  },
  // deve geriden yüküyle gelir, çöker, hurma sepeti verir
  *hurma(s) {
    const g = s.bakis(),
      u = s.alan() * 0.5;
    yield* s.yol(s.ev.x - sin(g) * u, s.ev.z - cos(g) * u, 1.1);
    const y = heybe(s.h3.nok),
      k = y.kok,
      // hörgücün tepesinden büyür, yukarıdan yerine oturur
      yer = () =>
        k.matrix
          .makeTranslation(0, 1.15 * (1 - ol), 0.06 * (1 - ol))
          .scale(OL.setScalar(ol))
          .premultiply(s.h3.Dl[0]);
    let ol = 0.001;
    k.matrixAutoUpdate = false;
    s.hazirMal(k);
    s.h3.govde.add(k);
    (s.takimlar ||= []).push(k);
    s.kalp(4, "yildiz");
    yield* esle(
      sur(0.8, (t, dt, q) => (ol = zip(q))),
      yer,
    );
    ol = 1;
    const c = cokYeri(s, g, u);
    yield* esle(s.yol(c.x, c.z, 0.95), yer);
    yield* esle(s.don(c.d), yer);
    s.h3.yatis = 1;
    yield* esle(s.bekle(3.2), yer);
    // çocuğun yanındaki sepet iner
    const yan = sin(s.bakis() - s.yon) > 0 ? 0 : 1,
      e = y.S[yan],
      d = sepet(y.r, "hurma");
    e.kok.getWorldPosition(d.kok.position);
    d.kok.rotation.y = s.yon;
    d.kok.scale.setScalar(s.olc);
    e.kok.visible = y.ip[yan].visible = false;
    koy(s, d.kok);
    s.bak3();
    yield* esle(sepete(s, d.kok, "hurma", s.olc), yer);
    s.h3.bakY = 0;
    yield* esle(s.oyna(s.h3.a.diz ? "gevis" : "cigne", 2.6), yer);
    for (const i of y.ip) i.visible = false;
    yield* esle(
      sur(0.35, (t, dt, q) => (ol = max(0.001, 1 - q * q))),
      yer,
    );
    kaldir(s, k);
    yield* s.kalk();
    yield* s.sevin();
  },
  *sula(s) {
    const c = s.can;
    let e = s.esyalar.cicek;
    if (!e) {
      e = saksiKur(s, true);
      yield* s.bekle(0.7);
    }
    if (!s.esyalar.cicek) {
      s.olay("zeminAz"); // saksıya görülen boş yer yok
      return;
    }
    if (c.sukap < 0.15) {
      c.suKoy();
      s.koySu();
      yield* s.bekle(0.6);
    }
    const z = sqrt(s.olc),
      su = s.esyalar.su;
    if (!su) {
      s.olay("zeminAz");
      return;
    }
    // su kabından hortumuna su çeker
    yield* s.yanas(su, s.agizZ, "su");
    yield* s.oyna("cek", 3 * z);
    c.sukap = max(0, c.sukap - 0.15);
    su.kalan(c.sukap);
    // saksının başına gelir, üstüne serper
    yield* s.yanas(e, s.agizZ + e.r * 2.3, "cicek");
    const sure = 5.2;
    s.oynat("serp", sure);
    const t0 = s.t;
    let d = 0;
    yield (dt) => {
      const t = s.t - t0;
      if (t > sure * 0.24 && t < sure * 0.84 && (d -= dt) < 0) {
        d = 0.018;
        const p = s.agizDunya(),
          a = Math.random() * TAU,
          u = sqrt(Math.random()) * e.r * 0.75,
          x = e.p.x + sin(a) * u - p.x,
          y = s.ev.y + e.ustY + e.r * (0.4 + Math.random()) - p.y,
          w = e.p.z + cos(a) * u - p.z,
          g = 2.6,
          T1 = 0.55,
          v = new T.Vector3(x / T1, y / T1 + (g * T1) / 2, w / T1);
        s.isr.at("damla", p, { v, boy: 0.008 + 0.012 * s.S * Math.random(), omur: T1, g });
      }
      if (t > sure * 0.4) e.hedef = 1;
      return t >= sure;
    };
    c.cicek = 1;
    s.kalp(5, "yildiz");
    s.olay("cicek");
    yield* s.bekle(1.6); // çiçekler açılırken bakar
    yield* s.sevin();
  },
};
export const ESYA = {
  sula: (r) => {
    const e = saksi(r);
    e.ac(1);
    return { kok: e.kok };
  },
  kopar: (r) => sepet(r, "elma"),
  bogurtlen: (r) => sepet(r, "bogurtlen"),
  hurma: (r) => sepet(r, "hurma"),
};

/* -- canları isteyince kendiliğinden yaptıkları -- */
const zar = (a, b) => a + Math.random() * (b - a);
// filin hortumundan sırtına püskürttüğü: su damlası ya da tozu
function* sirtina(s, ad, sure, tur) {
  const z = sqrt(s.olc),
    t0 = s.t;
  let d = 0;
  sure *= z;
  s.oynat(ad, sure);
  yield (dt) => {
    const t = (s.t - t0) / sure;
    if (t > 0.3 && t < 0.78 && (d -= dt) < 0) {
      const su = tur === "su",
        y = zar(-0.3, 0.3) * s.S,
        w = zar(0.3, 1) * s.S,
        c = 0.75;
      d = su ? 0.02 : 0.03;
      s.isr.at(su ? "damla" : "kirinti", s.agizDunya(), {
        v: new T.Vector3((cos(s.yon) * y - sin(s.yon) * w) / c, zar(0.2, 0.55) * sqrt(s.S), (-sin(s.yon) * y - cos(s.yon) * w) / c),
        boy: su ? 0.012 + 0.016 * s.S * Math.random() : zar(0.18, 0.36) * s.S,
        omur: su ? 0.85 : 1.5,
        g: su ? 2.4 : 0.7,
        ...(su ? {} : { renk: "#cdbfa8", sis: 0.5 }),
      });
    }
    return t >= 1;
  };
}
Object.assign(KENDI, {
  *hortumKokla(s) {
    yield* s.gez();
    yield* s.oyna("hortumKokla", zar(7, 8.5));
  },
  *kulakCirp(s) {
    s.bak3();
    yield* s.oyna("kulakCirp", 6.5);
    s.h3.bakY = 0;
  },
  // yerden hortumuyla toz çeker, sırtına serper
  *tozlan(s) {
    yield* s.gez();
    yield* s.oyna("cek", 2.6 * sqrt(s.olc));
    yield* sirtina(s, "puskurt", 3, "toz");
    yield* s.oyna("kulakCirp", 3.2);
  },
  // su kabından çeker, kendini serinletir
  *dus(s) {
    const su = s.esyalar.su;
    if (!su || s.can.sukap < 0.2) return yield* KENDI.tozlan(s);
    yield* s.yanas(su, s.agizZ, "su");
    yield* s.oyna("cek", 3 * sqrt(s.olc));
    s.can.sukap = max(0, s.can.sukap - 0.1);
    su.kalan(s.can.sukap);
    yield* sirtina(s, "puskurt", 3.2, "su");
    yield* s.oyna("kulakCirp", 3.2);
  },
  *yalan(s) {
    s.bak3();
    yield* s.oyna("yalan", 3.6);
    s.h3.bakY = 0;
  },
  *uzan(s) {
    yield* s.oyna("uzan", zar(6.5, 8));
  },
  *gevisBak(s) {
    yield* s.oyna("gevisBak", zar(8, 10));
  },
  // ağır ağır yürür, durur, geviş getirerek seyreder
  *seyret(s) {
    yield* s.gez();
    yield* s.oyna("kaldir", 3.2);
    yield* s.oyna("gevisBak", zar(6, 8));
  },
  *dinle(s) {
    yield* s.oyna("dinle", zar(5, 6));
  },
  // dinler, hafifçe sıçrar, birkaç çevik adımla yer değiştirip yeniden kulak verir
  *sek(s) {
    yield* s.oyna("dinle", 4);
    yield* s.oyna("zipla", 1.7 * sqrt(s.olc));
    yield* s.gez();
    yield* s.oyna("kulak", 2.2);
  },
});
Object.assign(HEVES, {
  fil: ["hortumKokla", "kulakCirp", "tozlan", "dus"],
  zurafa: ["yalan", "uzan"],
  deve: ["gevisBak", "seyret"],
  geyik: ["dinle", "sek"],
});
