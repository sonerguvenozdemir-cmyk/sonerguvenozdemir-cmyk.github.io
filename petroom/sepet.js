// Sepetteki ürünlerden yapılanlar: yünden örülmüş yatak örtüsü, yumurta ve sütle kahvaltı sofrası
import * as T from "three";
const { sin, cos, abs, floor, max, PI } = Math,
  TAU = 2 * PI;
const mal = (renk, ek) => new T.MeshStandardMaterial({ color: renk, roughness: 0.8, metalness: 0, ...ek });
const kokle = (...L) => {
  const g = new T.Group();
  g.add(...L);
  g.traverse((x) => x.isMesh && ((x.castShadow = x.receiveShadow = true), (x.frustumCulled = false)));
  return g;
};
// her yeni örtü başka renk: çocuk hangisini istediğini seçer gibi olur
export const ORTU_RENK = [
  ["#c8553d", "#f3e3c3", "#e9a23b", "#f3e3c3"],
  ["#3f7cac", "#f4efe2", "#95c1dc", "#f4efe2"],
  ["#5c8d4e", "#f3ecd2", "#d9b44a", "#f3ecd2"],
  ["#b0578d", "#f8ead9", "#f0a6a0", "#f8ead9"],
];
const MINDER = [
    [0, 0.158],
    [0.4, 0.188],
    [0.72, 0.205],
    [0.86, 0.268],
    [0.98, 0.215],
    [1.05, 0.09],
    [1.09, 0.016],
  ],
  egri = (L, x) => {
    for (let i = 1; i < L.length; i++)
      if (x <= L[i][0]) {
        const q = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
        return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * q * q * (3 - 2 * q);
      }
    return L.at(-1)[1];
  };
// yatağın üstüne serilen örgü örtü. r: yatağın yarıçapı, minder: kenarı kalkık yatak (kenarından aşağı sarkar)
export function battaniye(r, renk = 0, minder = false) {
  const H = 44,
    A = 120,
    P = [],
    C = [],
    I = [],
    R = ORTU_RENK[renk % ORTU_RENK.length].map((x) => new T.Color(x)),
    son = minder ? 1.09 : 1.04;
  for (let i = 0; i <= H; i++)
    for (let j = 0; j <= A; j++) {
      const a = (j / A) * TAU,
        q = (i / H) * son,
        u = i / H,
        dis = q * (1 + 0.022 * sin(a * 20) * u ** 6) * r,
        dalga = abs((((a / TAU) * 20) % 1) - 0.5) * 2, // zikzak
        ilme = 0.0035 * r * (sin(u * H * PI) + sin(a * 60)) * (1 - u * 0.3); // örgünün kabartısı
      let y = minder ? egri(MINDER, q) * r : 0.036 - 0.03 * max(0, (u - 0.93) / 0.07) + 0.004 * sin(a * 5 + q * 4) * u;
      P.push(sin(a) * dis, max(0.004, y + ilme), cos(a) * dis);
      const c = R[floor(u * 9 + dalga * 0.9) % 4];
      C.push(c.r, c.g, c.b);
      if (i < H && j < A) {
        const k = i * (A + 1) + j;
        I.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return { kok: kokle(new T.Mesh(g, mal("#fff", { vertexColors: true, roughness: 0.98, side: T.DoubleSide }))), h: minder ? r * 0.185 : 0.036 };
}
/* -- kahvaltı -- */
const lathe = (L, r, m) =>
    new T.Mesh(
      new T.LatheGeometry(
        L.map(([x, y]) => new T.Vector2(x * r, y * r)),
        64,
      ),
      m,
    ),
  tabak = (r) =>
    lathe(
      [
        [0, 0.03],
        [0.62, 0.03],
        [0.72, 0.07],
        [1, 0.16],
        [1.01, 0.19],
        [0.74, 0.11],
        [0.62, 0.065],
        [0, 0.06],
      ],
      r,
      mal("#9cc7de", { roughness: 0.25, side: T.DoubleSide }),
    );
export const SOFRA = {
  // sahanda yumurta tabakta
  yumurta(r) {
    const s = new T.Shape(),
      N = 48;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU,
        q = r * (0.56 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 5));
      s[i ? "lineTo" : "moveTo"](cos(a) * q, sin(a) * q);
    }
    const ak = new T.Mesh(
      new T.ExtrudeGeometry(s, { depth: r * 0.012, bevelEnabled: true, bevelSize: r * 0.045, bevelThickness: r * 0.028, bevelSegments: 6 }).rotateX(
        -PI / 2,
      ),
      mal("#fffdf6", { roughness: 0.35 }),
    );
    ak.position.y = r * 0.1;
    const sari = new T.Mesh(new T.SphereGeometry(r * 0.24, 40, 24), mal("#f7a51c", { roughness: 0.22 }));
    sari.scale.y = 0.55;
    sari.position.set(r * 0.05, r * 0.14, -r * 0.03);
    return { kok: kokle(tabak(r), ak, sari) };
  },
  ekmek(r) {
    const s = new T.Shape();
    s.moveTo(-0.5 * r, -0.55 * r);
    s.lineTo(0.5 * r, -0.55 * r);
    s.lineTo(0.5 * r, 0.12 * r);
    s.bezierCurveTo(0.78 * r, 0.3 * r, 0.6 * r, 0.62 * r, 0.3 * r, 0.6 * r);
    s.lineTo(-0.3 * r, 0.6 * r);
    s.bezierCurveTo(-0.6 * r, 0.62 * r, -0.78 * r, 0.3 * r, -0.5 * r, 0.12 * r);
    const kat = (o, d, renk, y) => {
      const m = new T.Mesh(
        new T.ExtrudeGeometry(s, { depth: d * r, bevelEnabled: true, bevelSize: 0.03 * r, bevelThickness: 0.03 * r, bevelSegments: 5 })
          .rotateX(-PI / 2)
          .scale(o, 1, o),
        mal(renk, { roughness: 0.95 }),
      );
      m.position.y = y * r;
      return m;
    };
    return { kok: kokle(tabak(r), kat(0.98, 0.14, "#b9742f", 0.12), kat(0.86, 0.14, "#f2d9a6", 0.145)) };
  },
  sut(r) {
    const cam = lathe(
        [
          [0, 0.02],
          [0.4, 0.02],
          [0.44, 0.08],
          [0.52, 1.36],
          [0.49, 1.36],
          [0.41, 0.1],
          [0, 0.1],
        ],
        r,
        mal("#dcecf2", { roughness: 0.08, transparent: true, opacity: 0.45, side: T.DoubleSide }),
      ),
      sut = lathe(
        [
          [0, 0.1],
          [0.41, 0.1],
          [0.47, 1.08],
          [0, 1.08],
        ],
        r,
        mal("#fffdf7", { roughness: 0.3 }),
      );
    return { kok: kokle(sut, cam) };
  },
};
// düğme resimleri: node ikon.mjs battaniye kahvalti s_yumurta s_ekmek s_sut
export const SEPET_ESYA = {
  battaniye: (r) => battaniye(r, 0, true),
  kahvalti: (r) => {
    const y = SOFRA.yumurta(r).kok,
      s = SOFRA.sut(r * 0.72).kok;
    s.position.set(r * 1.12, 0, -r * 0.5);
    return { kok: kokle(y, s) };
  },
  s_yumurta: (r) => SOFRA.yumurta(r),
  s_ekmek: (r) => SOFRA.ekmek(r),
  s_sut: (r) => SOFRA.sut(r),
};
