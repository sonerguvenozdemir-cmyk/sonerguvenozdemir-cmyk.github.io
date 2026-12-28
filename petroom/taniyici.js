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
/* ışığa ve bakış açısına dayanıklı ikinci imza: noktanın çevresindeki 4 x 4 bölgede kenar yönlerinin dağılımı (128 sayı), rastgele 256 karşılaştırmanın işareti.
   her karşılaştırma aynı yönün iki bölgesi arasındaki 16 farkın toplamıdır (tek başına yön, imzaya girmez) */
const IZ = new Uint8Array(256 * 32);
for (let i = 0; i < IZ.length; i += 2) {
  const y = floor(zar() * 8),
    a = floor(zar() * 16),
    b = (a + 1 + floor(zar() * 15)) % 16;
  IZ[i] = a * 8 + y;
  IZ[i + 1] = b * 8 + y;
}
const YR = 11; // bakılan karenin yarısı
const YN = (2 * YR + 1) ** 2,
  PB = new Uint8Array(YN * 4),
  PW = new Float32Array(YN * 4); // karenin her noktası en yakın dört bölgeye paylaşılır
for (let i = 0; i < YN; i++) {
  const n = 2 * YR + 1,
    x = i % n,
    y = floor(i / n),
    fx = ((x + 0.5) * 4) / n - 0.5,
    fy = ((y + 0.5) * 4) / n - 0.5,
    X = floor(fx),
    Y = floor(fy),
    g = Math.exp(-((x - YR) ** 2 + (y - YR) ** 2) / 128);
  for (let k = 0; k < 4; k++) {
    const a = X + (k & 1),
      b = Y + (k >> 1);
    if (a < 0 || b < 0 || a > 3 || b > 3) continue;
    PB[i * 4 + k] = (b * 4 + a) * 8;
    PW[i * 4 + k] = g * (k & 1 ? fx - X : 1 - fx + X) * (k & 2 ? fy - Y : 1 - fy + Y);
  }
}
function yonler(f) {
  // her noktada kenarın gücü ve yönü (0..8)
  const { g, w, h } = f,
    M = new Float32Array(w * h),
    A = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x,
        a = g[p + 1] - g[p - 1],
        b = g[p + w] - g[p - w];
      M[p] = sqrt(a * a + b * b);
      if (M[p] >= 0.8) A[p] = ((Math.atan2(b, a) / (2 * PI) + 1) * 8) % 8;
    }
  return { M, A };
}
const V = new Float32Array(128);
function tarif(f, q, x, y, d, i) {
  V.fill(0);
  const n = 2 * YR + 1;
  for (let j = 0, k = 0; j < n; j++) {
    let p = (y + j - YR) * f.w + x - YR;
    for (let l = 0; l < n; l++, k += 4, p++) {
      const m = q.M[p];
      if (m < 0.8) continue;
      const a = q.A[p],
        a0 = a | 0,
        u = (a - a0) * m,
        t = m - u,
        a1 = a0 & 7,
        a2 = (a0 + 1) & 7;
      for (let c = k; c < k + 4; c++) {
        V[PB[c] + a1] += t * PW[c];
        V[PB[c] + a2] += u * PW[c];
      }
    }
  }
  let t = 1e-6;
  for (let k = 0; k < 128; k++) t += V[k];
  for (let k = 0; k < 128; k++) V[k] = sqrt(V[k] / t);
  for (let r = 0, k = 0; r < 256; r++) {
    let s = 0;
    for (const o = k + 32; k < o; k += 2) s += V[IZ[k]] - V[IZ[k + 1]];
    if (s > 0) d[i * 8 + (r >> 5)] |= 1 << (r & 31);
  }
}
// bir bakışın imzası: { n, d: Uint32Array(n*8), x, y, s (ölçek) } konumlar 0..1000 (uzun kenar)
export function imza(a) {
  const u = 1000 / max(a.w, a.h),
    N = [];
  let o = 1;
  for (let k = 0; k < 4; k++) {
    const b = k ? kucult(a, o) : a;
    if (min(b.w, b.h) < 60) break;
    const f = bulanik(b, 2),
      yn = yonler(bulanik(b, 1));
    let es = 16,
      L = koseler(b, es);
    while (L.length < 170 && es > 5) L = koseler(b, (es -= 3.5));
    // ekrana yayılsın: her karede en güçlüler
    const H = {},
      C = b.w / 8;
    for (const q of L) (H[floor(q[0] / C) + "," + floor(q[1] / C)] ||= []).push(q);
    const sec = Object.values(H).flatMap((q) => q.sort((x, y) => y[2] - x[2]).slice(0, k ? 4 : 6));
    for (const [x, y, p] of sec) N.push([x, y, p, o, f, yn]);
    o *= 1.42;
  }
  N.sort((x, y) => y[2] - x[2]);
  N.length = min(N.length, UST);
  const n = N.length,
    d = new Uint32Array(n * 8),
    e = new Uint32Array(n * 8),
    X = new Uint16Array(n),
    Y = new Uint16Array(n),
    S = new Uint8Array(n);
  N.forEach(([x, y, , o, f, yn], i) => {
    tarif(f, yn, x, y, e, i);
    for (let q = 0; q < 256; q++) {
      const c = DES[q];
      if (f.g[(y + c[1]) * f.w + x + c[0]] < f.g[(y + c[3]) * f.w + x + c[2]]) d[i * 8 + (q >> 5)] |= 1 << (q & 31);
    }
    X[i] = round(x * o * u);
    Y[i] = round(y * o * u);
    S[i] = round(log(o) / log(1.42));
  });
  let ort = 0;
  for (const q of a.g) ort += q;
  return { n, d, e, x: X, y: Y, s: S, isik: ort / a.g.length };
}
const bit = (v) => {
  v -= (v >>> 1) & 0x55555555;
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};
const uzak = (A, i, B, j, son) => {
  let t = bit(A[i] ^ B[j]) + bit(A[i + 1] ^ B[j + 1]) + bit(A[i + 2] ^ B[j + 2]);
  if (t >= son) return t;
  t += bit(A[i + 3] ^ B[j + 3]) + bit(A[i + 4] ^ B[j + 4]);
  if (t >= son) return t;
  return t + bit(A[i + 5] ^ B[j + 5]) + bit(A[i + 6] ^ B[j + 6]) + bit(A[i + 7] ^ B[j + 7]);
};
const HU = new Int32Array(300); // uyan eşlerin yayıldığı kareler
let damga = 0;
// iki bakışın uyuşma puanı: aynı kayma ve büyütmeye uyan eş sayısı
export function puan(A, B, dt = null) {
  const E = [],
    enB = new Int32Array(B.n).fill(-1),
    enU = new Uint16Array(B.n).fill(999),
    L = [],
    yeni = A.e && B.e, // eski kayıtta ikinci imza yoktur, birincisiyle eşlenir
    dA = yeni ? A.e : A.d,
    dB = yeni ? B.e : B.d;
  for (let i = 0; i < A.n; i++) {
    let a = 999,
      b = 999,
      j0 = -1;
    for (let j = 0; j < B.n; j++) {
      const u = uzak(dA, i * 8, dB, j * 8, b);
      if (u < a) {
        b = a;
        a = u;
        j0 = j;
      } else if (u < b) b = u;
    }
    if (a < (yeni ? 80 : 74) && a < 0.84 * b) {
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
      let k = 0,
        hs = 0;
      damga++;
      for (const e of E) {
        const X = bx + c * (e[0] - ax) - s * (e[1] - ay),
          Y = by + s * (e[0] - ax) + c * (e[1] - ay);
        if (abs(X - e[2]) < 34 && abs(Y - e[3]) < 34) {
          k++;
          const h = ((e[0] / 70) | 0) * 16 + ((e[1] / 70) | 0);
          if (HU[h] !== damga) {
            HU[h] = damga;
            hs++;
          }
        }
      }
      const t = min(k, hs * 2.2);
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
// kaba eleme: yeni bakışın her üç noktasından biri, saklı bakışta açık farkla en yakınını buluyor mu
function kaba(A, B) {
  const yeni = A.e && B.e,
    dA = yeni ? A.e : A.d,
    dB = yeni ? B.e : B.d,
    n = min(B.n, 260);
  let t = 0;
  for (let i = 0; i < A.n; i += 3) {
    let a = 90,
      b = 90;
    for (let j = 0; j < n; j++) {
      const u = uzak(dA, i * 8, dB, j * 8, b);
      if (u < a) {
        b = a;
        a = u;
      } else if (u < b) b = u;
    }
    if (a < 0.86 * b) t += 1 + (90 - a) / 60;
  }
  return t;
}
// bir odanın puanı: en umutlu iki saklı bakış ince eşlenir
export function odaPuan(im, o) {
  const L = o.bakis.map((b) => [b, o.bakis.length > 3 ? kaba(im, b) : 1]).sort((a, b) => b[1] - a[1]).slice(0, 2),
    P = L.map(([b]) => ({ ...puan(im, b), b })).sort((a, b) => b.p - a.p);
  return { id: o.id, p: (P[0]?.p || 0) + 0.5 * max(0, (P[1]?.p || 0) - 5) - (P[0]?.b.e && im.e ? 0 : 1), P }; // eski imza yabancı odayla daha çok karışır
}
// odaları puanlar: odalar = [{ id, bakis: [imza…] }]
export const tani = (im, odalar) => odalar.map((o) => odaPuan(im, o)).sort((a, b) => b.p - a.p);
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
    return this.isle(tani(im, this.odalar));
  }
  isle(S) {
    this.sayi++;
    this.son = S;
    for (const k in this.top) this.top[k] *= 0.8;
    for (const { id, p } of S) this.top[id] = (this.top[id] || 0) + max(0, p - TABAN);
    const L = Object.entries(this.top).sort((a, b) => b[1] - a[1]),
      [id, t] = L[0] || [null, 0],
      iki = L[1]?.[1] || 0;
    this.oran = min(1, t / ESIK);
    return t >= ESIK && t > 2 * iki + 2 ? id : null;
  }
}
export const ESIK = 11,
  TABAN = 7.5; // gerçek oda fotoğraflarında yabancı odanın puanı en çok 11, kendi odasınınki ortanca 100'ün üstünde (tanifoto.mjs)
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
  ...(m.e && { e: m64(new Uint8Array(m.e.buffer)) }),
});
export const ac = (o) => ({
  n: o.n,
  isik: o.i,
  d: new Uint32Array(b64(o.d).buffer),
  x: new Uint16Array(b64(o.x).buffer),
  y: new Uint16Array(b64(o.y).buffer),
  s: b64(o.s),
  ...(o.e && { e: new Uint32Array(b64(o.e).buffer) }),
});
