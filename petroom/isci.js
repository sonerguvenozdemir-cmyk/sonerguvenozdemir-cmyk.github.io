// Büyük hayvanların işleri: fil hortumuyla su çekip saksıdaki çiçekleri sular, çiçekler açar
import * as T from "three";
import { yum } from "./hayvan.js";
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
const abs = Math.abs;
export function saksiKur(s, yeni = false) {
  const e = saksi(max(0.1, s.asil.S * 0.17));
  e.goster = e.hedef = s.can.cicek || 0;
  s.koyEsya("cicek", e, 0);
  if (yeni) s.esyaCik?.();
  return e;
}
export const ISCI = {
  *sula(s) {
    const c = s.can;
    let e = s.esyalar.cicek;
    if (!e) {
      e = saksiKur(s, true);
      yield* s.bekle(0.7);
    }
    if (c.sukap < 0.15) {
      c.suKoy();
      s.koySu();
      yield* s.bekle(0.6);
    }
    const z = sqrt(s.olc),
      su = s.esyalar.su;
    // su kabından hortumuna su çeker
    yield* s.yanas(su, s.agizZ, "su");
    yield* s.oyna("cek", 3 * z);
    c.sukap = max(0, c.sukap - 0.15);
    su.kalan(c.sukap);
    // saksının başına gelir, üstüne serper
    yield* s.yanas(e, s.agizZ + e.r * 1.75, "cicek");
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
};
