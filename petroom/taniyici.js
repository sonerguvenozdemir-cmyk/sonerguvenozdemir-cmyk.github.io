// Odayı tanıma: her bakışın köşe noktaları 256 bitlik imzalara çevrilir, saklı bakışlarla eşlenir, eşler tek bir kaymaya uyuyorsa aynı yerdir.
// Bütün hesap telefonda yapılır; hiçbir görüntü dışarı gitmez.
const { min, max, abs, floor, round, hypot, sqrt, log, cos, sin, PI } = Math;
export const EN = 320,
  UST = 460; // imzada kullanılan uzun kenar, bakış başına en çok nokta
let td = 77;
const zar = () => (td = (td * 16807) % 2147483647) / 2147483647,
  nor = () => sqrt(-2 * log(zar() + 1e-9)) * cos(2 * PI * zar());
const DES = Array.from({ length: 256 }, () => Array.from({ length: 4 }, () => max(-14, min(14, round(nor() * 5.8))))); // karşılaştırılacak nokta çiftleri
const DAIRE = [
  [0, -3],
  [1, -3],
  [2, -2],
  [3, -1],
  [3, 0],
  [3, 1],
  [2, 2],
  [1, 3],
  [0, 3],
  [-1, 3],
  [-2, 2],
  [-3, 1],
  [-3, 0],
  [-3, -1],
  [-2, -2],
  [-1, -3],
];
const SAY = new Uint8Array(65536);
for (let i = 1; i < 65536; i++) SAY[i] = SAY[i >> 1] + (i & 1);

// RGBA görüntüyü (uzun kenarı EN) griye çevirir
export function gri(px, w, h) {
  const g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
  return { g, w, h };
}
function kucult(a, o) {
  const w = floor(a.w / o),
    h = floor(a.h / o),
    g = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const fx = min(a.w - 1.001, (x + 0.5) * o - 0.5),
        fy = min(a.h - 1.001, (y + 0.5) * o - 0.5),
        X = max(0, floor(fx)),
        Y = max(0, floor(fy)),
        u = max(0, fx - X),
        v = max(0, fy - Y),
        p = Y * a.w + X;
      g[y * w + x] = (a.g[p] * (1 - u) + a.g[p + 1] * u) * (1 - v) + (a.g[p + a.w] * (1 - u) + a.g[p + a.w + 1] * u) * v;
    }
  return { g, w, h };
}
function bulanik(a, r = 2) {
  const { w, h } = a,
    t = new Float32Array(w * h),
    o = new Float32Array(w * h),
    n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += a.g[y * w + min(w - 1, max(0, x))];
    for (let x = 0; x < w; x++) {
      t[y * w + x] = s / n;
      s += a.g[y * w + min(w - 1, x + r + 1)] - a.g[y * w + max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[min(h - 1, max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      o[y * w + x] = s / n;
      s += t[min(h - 1, y + r + 1) * w + x] - t[max(0, y - r) * w + x];
    }
  }
  return { g: o, w, h };
}
function koseler(a, es) {
  // çevresindeki 16 noktadan 9'u ardışık olarak daha açık ya da daha koyu
  const { g, w, h } = a,
    L = [],
    of = DAIRE.map(([x, y]) => y * w + x),
    puan = new Float32Array(w * h),
    K = 17;
  for (let y = K; y < h - K; y++)
    for (let x = K; x < w - K; x++) {
      const p = y * w + x,
        c = g[p],
        u = c + es,
        d = c - es,
        a0 = g[p + of[0]],
        a8 = g[p + of[8]],
        a4 = g[p + of[4]],
        a12 = g[p + of[12]];
      let nu = (a0 > u) + (a8 > u) + (a4 > u) + (a12 > u),
        nd = (a0 < d) + (a8 < d) + (a4 < d) + (a12 < d);
      if (nu < 2 && nd < 2) continue;
      let r = 0,
        en = 0,
        s = 0,
        tp = 0;
      for (let i = 0; i < 25; i++) {
        const q = g[p + of[i & 15]],
          k = q > u ? 1 : q < d ? -1 : 0;
        if (k && k === s) r++;
        else r = k ? 1 : 0;
        s = k;
        if (r > en) en = r;
        if (i < 16) tp += max(0, abs(q - c) - es);
      }
      if (en >= 9) {
        puan[p] = tp;
        L.push(p);
      }
    }
  return L.filter((p) => {
    const s = puan[p];
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if ((x || y) && puan[p + y * w + x] > s) return false;
    return true;
  }).map((p) => [p % w, floor(p / w), puan[p]]);
}
// bir bakışın imzası: { n, d: Uint32Array(n*8), x, y, s (ölçek) } konumlar 0..1000 (uzun kenar)
export function imza(a) {
  const u = 1000 / max(a.w, a.h),
    N = [];
  let o = 1;
  for (let k = 0; k < 4; k++) {
    const b = k ? kucult(a, o) : a;
    if (min(b.w, b.h) < 60) break;
    const f = bulanik(b, 2);
    let es = 16,
      L = koseler(b, es);
    while (L.length < 170 && es > 5) L = koseler(b, (es -= 3.5));
    // ekrana yayılsın: her karede en güçlüler
    const H = {},
      C = b.w / 8;
    for (const q of L) (H[floor(q[0] / C) + "," + floor(q[1] / C)] ||= []).push(q);
    const sec = Object.values(H).flatMap((q) => q.sort((x, y) => y[2] - x[2]).slice(0, k ? 4 : 6));
    for (const [x, y, p] of sec) N.push([x, y, p, o, f]);
    o *= 1.42;
  }
  N.sort((x, y) => y[2] - x[2]);
  N.length = min(N.length, UST);
  const n = N.length,
    d = new Uint32Array(n * 8),
    X = new Uint16Array(n),
    Y = new Uint16Array(n),
    S = new Uint8Array(n);
  N.forEach(([x, y, , o, f], i) => {
    for (let q = 0; q < 256; q++) {
      const e = DES[q];
      if (f.g[(y + e[1]) * f.w + x + e[0]] < f.g[(y + e[3]) * f.w + x + e[2]]) d[i * 8 + (q >> 5)] |= 1 << (q & 31);
    }
    X[i] = round(x * o * u);
    Y[i] = round(y * o * u);
    S[i] = round(log(o) / log(1.42));
  });
  let ort = 0;
  for (const q of a.g) ort += q;
  return { n, d, x: X, y: Y, s: S, isik: ort / a.g.length };
}
const uzak = (A, i, B, j, son) => {
  let t = 0;
  for (let k = 0; k < 8; k++) {
    const v = A[i + k] ^ B[j + k];
    t += SAY[v & 65535] + SAY[v >>> 16];
    if (t >= son) return t;
  }
  return t;
};
// iki bakışın uyuşma puanı: aynı kayma ve büyütmeye uyan eş sayısı
export function puan(A, B, dt = null) {
  const E = [],
    enB = new Int32Array(B.n).fill(-1),
    enU = new Uint16Array(B.n).fill(999),
    L = [];
  for (let i = 0; i < A.n; i++) {
    let a = 999,
      b = 999,
      j0 = -1;
    for (let j = 0; j < B.n; j++) {
      const u = uzak(A.d, i * 8, B.d, j * 8, b);
      if (u < a) {
        b = a;
        a = u;
        j0 = j;
      } else if (u < b) b = u;
    }
    if (a < 74 && a < 0.84 * b) {
      L.push([i, j0, a]);
      if (a < enU[j0]) ((enU[j0] = a), (enB[j0] = i));
    }
  }
  for (const [i, j, a] of L) if (enB[j] === i) E.push([A.x[i], A.y[i], B.x[j], B.y[j], a, B.s[j] - A.s[i]]);
  if (E.length < 5) return { p: 0, es: E.length };
  let en = 0,
    eT = null;
  const n = E.length,
    dene = (i, j) => {
      const [ax, ay, bx, by] = E[i],
        [cx, cy, dx, dy] = E[j],
        ux = cx - ax,
        uy = cy - ay,
        vx = dx - bx,
        vy = dy - by,
        q = ux * ux + uy * uy;
      if (q < 2500) return;
      const c = (ux * vx + uy * vy) / q,
        s = (ux * vy - uy * vx) / q,
        o = hypot(c, s);
      if (o < 0.45 || o > 2.2 || abs(s) > 0.42 * o) return;
      let k = 0;
      const H = new Set();
      for (const e of E) {
        const X = bx + c * (e[0] - ax) - s * (e[1] - ay),
          Y = by + s * (e[0] - ax) + c * (e[1] - ay);
        if (abs(X - e[2]) < 34 && abs(Y - e[3]) < 34) {
          k++;
          H.add(floor(e[0] / 70) + "," + floor(e[1] / 70));
        }
      }
      const t = min(k, H.size * 2.2);
      if (t > en) ((en = t), (eT = [c, s, bx - c * ax + s * ay, by - s * ax - c * ay]));
    };
  if (n < 26) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) dene(i, j);
  } else
    for (let k = 0; k < 340; k++) {
      const i = floor(zar() * n),
        j = floor(zar() * n);
      if (i !== j) dene(i, j);
    }
  return { p: en, es: n, T: eT };
}
// odaları puanlar: odalar = [{ id, bakis: [imza…] }]
export function tani(im, odalar) {
  const S = odalar
    .map((o) => {
      const P = o.bakis.map((b) => puan(im, b).p).sort((a, b) => b - a);
      return { id: o.id, p: (P[0] || 0) + 0.5 * max(0, (P[1] || 0) - 5) };
    })
    .sort((a, b) => b.p - a.p);
  return S;
}
// art arda gelen bakışları toplar; emin olunca odayı söyler
export class Taniyici {
  constructor(odalar) {
    this.odalar = odalar;
    this.sifirla();
  }
  sifirla() {
    this.top = {};
    this.sayi = 0;
    this.son = null;
  }
  bak(im) {
    this.sayi++;
    const S = tani(im, this.odalar);
    this.son = S;
    for (const k in this.top) this.top[k] *= 0.8;
    for (const { id, p } of S) this.top[id] = (this.top[id] || 0) + max(0, p - 5.5);
    const L = Object.entries(this.top).sort((a, b) => b[1] - a[1]),
      [id, t] = L[0] || [null, 0],
      iki = L[1]?.[1] || 0;
    this.oran = min(1, t / ESIK);
    return t >= ESIK && t > 2 * iki + 2 ? id : null;
  }
}
export const ESIK = 11;
/* saklama: imzalar küçük metne çevrilir */
const m64 = (b) => {
    let s = "";
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  },
  b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export const yaz = (m) => ({
  n: m.n,
  i: round(m.isik),
  d: m64(new Uint8Array(m.d.buffer)),
  x: m64(new Uint8Array(m.x.buffer)),
  y: m64(new Uint8Array(m.y.buffer)),
  s: m64(m.s),
});
export const ac = (o) => ({
  n: o.n,
  isik: o.i,
  d: new Uint32Array(b64(o.d).buffer),
  x: new Uint16Array(b64(o.x).buffer),
  y: new Uint16Array(b64(o.y).buffer),
  s: b64(o.s),
});
