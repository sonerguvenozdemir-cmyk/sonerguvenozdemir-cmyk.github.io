// Odadaki eşyayı tanıma: gözün (oda.js) etiketlediği kareden koltuk, masa, dolap, televizyon, insan ayrılır ve odadaki yerine oturtulur.
// kamera3.js'in ürettiği `goru`yu okur; goru.kutu (ikinci gözün kutuları) varsa onları da kullanır. esyaBul (etiket -> eşya), yerBul (eşya -> oda), Nesneler (bellek), Bekci (bağlantı)
import { Yonler } from "./harita.js";
const { min, max, abs, hypot, sin, cos, atan2, PI, round, floor } = Math;
/* ---- eşya türleri: tipik ölçüler (metre). en: genişlik, der: derinlik, boy: yükseklik aralığı; grup: birbirine karışabilen türler ----
   r: yuvarlak ayak izi (genişliğe göre), ust: üstü masa gibi, oynar: canlı, yerini çabuk değiştirir */
export const TUR = {
  couch: { en: [0.7, 3.2], der: 0.88, boy: [0.6, 1.1], tip: 0.85, grup: 1 },
  bed: { en: [0.9, 2.3], der: 1.9, boy: [0.35, 1.1], tip: 0.6, grup: 1 },
  chair: { en: [0.4, 0.95], der: 0.5, boy: [0.7, 1.15], tip: 0.9, grup: 1, kucuk: 1, ayak: 1 },
  "dining table": { en: [0.4, 2.4], der: 0.6, boy: [0.35, 0.85], tip: 0.6, grup: 2, ayak: 1 },
  cabinet: { en: [0.4, 3], der: 0.45, boy: [0.4, 2.3], tip: 0.9, grup: 2 },
  "potted plant": { en: [0.2, 0.8], der: 0.3, boy: [0.25, 1.9], grup: 5, kucuk: 1, yuv: 0.32 },
  person: { en: [0.25, 0.8], der: 0.4, boy: [0.55, 2], grup: 7, kucuk: 1, yuv: 0.5, oynar: 1 },
  dog: { en: [0.25, 1], der: 0.4, boy: [0.2, 0.9], grup: 8, kucuk: 1, yuv: 0.4, oynar: 1 },
  tv: { en: [0.42, 2], der: 0.1, boy: [0.3, 1.2], grup: 9, esik: 0.6 },
};
const sik = (v, a, b) => max(a, min(b, v)),
  orta = (L) => [...L].sort((a, b) => a - b)[L.length >> 1],
  sar = (a) => atan2(sin(a), cos(a));
// noktaların alttan zarfı (v aşağı doğru büyür): zemine değen kenarın dışbükey hâli
const zarf = (L) => {
  const Z = [];
  for (const p of L) {
    while (Z.length > 1) {
      const a = Z.at(-2),
        b = Z.at(-1);
      if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) break;
      Z.pop();
    }
    Z.push(p);
  }
  return Z;
};
/* ---- gözün etiket haritasından eşyalar ----
   goru: {S, G, w, h} (oda.js); dönüş: [{ad, p, k: [u0, v0, u1, v1], dip: [[u, v]...] zemine değen alt kenar, ust: [[u, v]...] üst kenar, alan,
   ort: alt kenarının başka eşyayla örtülü payı, alt: alt kenarının ekrandan taşan payı, alk: bütün alt kenar, ustunde: altındaki eşyanın sırası}] */
export const KUTU_AD = { couch: 3, bed: 4, chair: 5, "dining table": 6, tv: 8, person: 9, cat: 10, dog: 10, "potted plant": 11 };
const AD = [, , , "couch", "bed", "chair", "dining table", "cabinet", "tv", "person", "dog", "potted plant"],
  otur = (s) => s > 2 && s < 6,
  kAlan = ({ k }) => max(0, k[2] - k[0]) * max(0, k[3] - k[1]),
  // b'nin ne kadarı a'nın içinde
  kOrt = ({ k: a }, b) => kAlan({ k: [max(a[0], b.k[0]), max(a[1], b.k[1]), min(a[2], b.k[2]), min(a[3], b.k[3])] }) / kAlan(b);
export function esyaBul({ S: S0, G, w, h, kutu }) {
  const n = w * h,
    S = new Uint8Array(n),
    P = new Int16Array(n).fill(-1),
    oy = new Float32Array(12);
  // çevresine uymayan tek noktalar düzelir
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      oy.fill(0);
      let m = 0,
        b0 = S0[i],
        say = 0;
      for (let b = max(0, y - 1); b <= min(h - 1, y + 1); b++)
        for (let a = max(0, x - 1); a <= min(w - 1, x + 1); a++) {
          const j = b * w + a,
            v = (oy[S0[j]] += G[j] + 40);
          if (j !== i && S0[j] === b0) say++;
          if (v > m) ((m = v), (S[i] = S0[j]));
        }
      if (say > 1) S[i] = b0; // ince masa ayağı silinmez
    }
  let L = [];
  // ikinci göz (varsa, taniyiciAc): kutusu eşyayı bütün tutar ve yan yana duranları ayırır, etiketler biçimini verir
  for (const b of [...(kutu || [])].filter((b) => KUTU_AD[b.ad] && b.p >= 0.4).sort((a, c) => kAlan(a) - kAlan(c))) {
    const s = KUTU_AD[b.ad],
      x0 = max(0, round(b.k[0] * w)),
      x1 = min(w, round(b.k[2] * w)),
      y0 = max(0, round(b.k[1] * h)),
      y1 = min(h, round(b.k[3] * h)),
      // daha büyük bir akrabasının içindeki küçük (koltuğun önündeki sandalye) yalnız kendi adını taşıyan noktaları alır
      ic = kutu.some((o) => o !== b && otur(KUTU_AD[o.ad]) && otur(s) && o.p >= 0.4 && kAlan(o) > kAlan(b) * 1.5 && kOrt(o, b) > 0.6),
      N = [];
    let hep = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const j = y * w + x,
          t = S[j];
        hep++;
        if (P[j] >= 0) continue;
        if (
          t === s ||
          (!ic && otur(s) && otur(t)) ||
          (s === 6 && t === 7) ||
          (s === 8 && t !== 1 && t !== 9) ||
          (s > 8 && (!t || t > 8 || (s === 10 && t > 2)))
        )
          N.push(j);
      }
    if (N.length < max(5, hep * (s === 11 || s === 5 || s === 6 ? 0.12 : 0.25))) continue;
    for (const j of N) P[j] = L.length;
    L.push({ N, s, oy: { [s]: N.length * 255 * (0.5 + b.p / 2) }, kutu: b.p, k: b.k });
  }
  // bağlı parçalar
  const yigin = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (S[i] < 3 || P[i] >= 0) continue;
    const s = S[i],
      N = [];
    let t = 0;
    yigin[t++] = i;
    P[i] = L.length;
    while (t) {
      const j = yigin[--t],
        x = j % w;
      N.push(j);
      for (const q of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w < n ? j + w : -1])
        if (q >= 0 && P[q] < 0 && S[q] === s) ((P[q] = L.length), (yigin[t++] = q));
    }
    L.push({ N, s, oy: { [s]: N.reduce((a, j) => a + G[j] + 1, 0) } });
  }
  const kat = (a, b) => {
      // b parçası a'ya katılır
      for (const j of b.N) ((P[j] = L.indexOf(a)), a.N.push(j));
      for (const s in b.oy) a.oy[s] = (a.oy[s] || 0) + b.oy[s];
      b.N = [];
      if (!a.kutu) a.s = +Object.keys(a.oy).reduce((m, s) => (a.oy[s] > a.oy[m] ? s : m));
      olc(a);
    },
    olc = (a) => {
      const A = (a.alk = new Int16Array(w).fill(-1)),
        U = (a.ustk = new Int16Array(w).fill(h));
      a.x0 = w;
      a.x1 = a.y1 = 0;
      a.y0 = h;
      for (const j of a.N) {
        const x = j % w,
          y = (j / w) | 0;
        if (y > A[x]) A[x] = y;
        if (y < U[x]) U[x] = y;
        a.x0 = min(a.x0, x);
        a.x1 = max(a.x1, x);
        a.y0 = min(a.y0, y);
        a.y1 = max(a.y1, y);
      }
    },
    // komşu parçalara değen kenar sayısı; alt: altında kalan
    komsu = (a) => {
      const K = new Map();
      for (const j of a.N) {
        const x = j % w;
        for (const [q, alt] of [[x ? j - 1 : -1], [x < w - 1 ? j + 1 : -1], [j - w], [j + w < n ? j + w : -1, 1]]) {
          if (q < 0 || P[q] === P[j]) continue;
          const k = P[q] >= 0 ? P[q] : -1 - S[q],
            e = K.get(k) || [0, 0];
          e[0]++;
          if (alt) e[1]++;
          K.set(k, e);
        }
      }
      return K;
    };
  L.forEach(olc);
  const az = max(6, n * 0.0011);
  for (let tur = 0; tur < 3; tur++) {
    for (const a of [...L].sort((p, q) => p.N.length - q.N.length)) {
      if (!a.N.length || a.kutu) continue;
      const K = komsu(a),
        cev = [...K.values()].reduce((t, e) => t + e[0], 0),
        F = [...K].filter(([k]) => k >= 0).sort((p, q) => q[1][0] - p[1][0]);
      // kırıntı en çok değdiği parçaya katılır
      if (a.N.length < az) {
        if (F.length && F[0][1][0] > cev * 0.3) kat(L[F[0][0]], a);
        continue;
      }
      // koltuğun, dolabın, masanın ortasında başka ad almış yama (kişi, çiçek, televizyon değilse) ona katılır
      if (F.length && a.s < 8 && F[0][1][0] > cev * 0.6 && a.N.length < L[F[0][0]].N.length * 0.2 && a.N.length < n * 0.02) {
        kat(L[F[0][0]], a);
        continue;
      }
      for (const [k, [c, alt]] of F) {
        const b = L[k];
        if (!b.N.length || b.N.length < a.N.length) continue;
        const ayni = otur(a.s) && otur(b.s),
          // dolap ile masa: alçak konsol, şifonyer, sehpa birbirine karışır
          yakin = ayni || (a.s > 5 && a.s < 8 && b.s > 5 && b.s < 8);
        if (!yakin) continue;
        const en = a.x1 - a.x0 + 1;
        let bit = 0,
          kom = 0;
        for (let x = max(0, a.x0 - 1); x < min(w - 1, a.x1 + 1); x++)
          for (const [p, q] of [
            [a, b],
            [b, a],
          ])
            if (p.alk[x] >= 0 && q.alk[x + 1] >= 0) (kom++, abs(p.alk[x] - q.alk[x + 1]) < 4 && bit++);
        // üstünde ya da içinde kalan (yastık, örtü), çoğu kenarı ona değen ya da yan yana aynı dipli parça
        if (alt > en * 0.55 || c > cev * 0.5 || (ayni && c > min(a.y1 - a.y0, b.y1 - b.y0) * 0.4 && (!kom || bit > 0))) {
          kat(b, a);
          break;
        }
      }
    }
  }
  // önünde duran kişi, sehpa ya da çiçek koltuğu ikiye bölmüşse parçalar birleşir
  for (const a of L)
    for (const b of L) {
      if (
        a === b ||
        !a.N.length ||
        !b.N.length ||
        (a.kutu && b.kutu) ||
        !(a.s === b.s || (otur(a.s) && otur(b.s))) ||
        a.s === 5 ||
        a.s > 7 ||
        b.x0 <= a.x1
      )
        continue;
      const u = min(a.x1, w - 1),
        o = b.x0,
        ya = (a.ustk[u] + a.alk[u]) >> 1,
        yb = (b.ustk[o] + b.alk[o]) >> 1;
      let bos = 0;
      for (let x = u + 1; x < o; x++) {
        const s = S[round(ya + ((yb - ya) * (x - u)) / (o - u)) * w + x];
        if (s < 9 && s !== 6) bos++;
      }
      // aradaki şey gerçekten önde olmalı: dibi iki parçanınkinden de aşağıda (iki yatağın arasındaki komodin değil)
      let on = 0;
      for (let x = u + 1; x < o; x++) for (let y = h - 1; y > on; y--) if (S[y * w + x] > 5) on = y;
      if (on <= max(a.alk[u], b.alk[o]) + 1) continue;
      if (bos <= (o - u) * 0.15 && o - u < w * 0.35 && abs(ya - yb) < h * 0.09) kat(a, b);
    }
  // alt kenar dışbükey olmalı: ortasında yukarı giren derin bir çentik varsa orada iki eşya (iki yatak) ya da köşe koltuğun iki kolu vardır
  for (let i = 0; i < L.length && L.length < 60; i++) {
    const a = L[i];
    if (a.kutu || a.N.length < n * 0.03 || a.s === 5 || a.s === 6 || a.s > 7) continue;
    const A = [];
    for (let x = a.x0; x <= a.x1; x++) A.push(orta([-2, -1, 0, 1, 2].map((q) => a.alk[sik(x + q, a.x0, a.x1)])));
    const Z = zarf(A.map((y, x) => [x, y]));
    let iyi = null;
    for (let j = 3, k = 0; j < A.length - 3; j++) {
      while (Z[k + 1][0] < j) k++;
      const [p, q] = [Z[k], Z[k + 1]],
        d = p[1] + ((q[1] - p[1]) * (j - p[0])) / (q[0] - p[0]) - A[j];
      let z = 0;
      for (let y = A[j] + 1; y < min(h, A[j] + 4); y++) if (S[y * w + a.x0 + j] === 1) z = 1;
      if (z && (!iyi || d > iyi[1])) iyi = [j, d];
    }
    if (!iyi || iyi[1] < max(4, (a.y1 - a.y0) * 0.11)) continue;
    const X = a.x0 + iyi[0],
      N = a.N.filter((j) => j % w >= X);
    if (min(N.length, a.N.length - N.length) < a.N.length * 0.12) continue;
    const b = { N, s: a.s, oy: {} },
      g = N.length / a.N.length;
    a.N = a.N.filter((j) => j % w < X);
    for (const s in a.oy) ((b.oy[s] = a.oy[s] * g), (a.oy[s] *= 1 - g));
    olc(a);
    olc(b);
    L.push(b);
    i--;
  }
  L = L.filter((a) => a.N.length >= az * (a.kutu ? 0.7 : a.s === 8 || a.s === 11 ? 1.5 : 3));
  P.fill(-1);
  L.forEach((a, i) => a.N.forEach((j) => (P[j] = i)));
  // yan kenarı ekrandan taşıyor ya da önündeki eşyanın arkasında mı: orada bitmiyor olabilir
  const yanda = (a, x, y) => {
    if (y < 0 ? x < 1 : x > w - 2) return true;
    let o = 0,
      t = 0;
    for (let q = a.ustk[x]; q <= a.alk[x]; q++, t++) {
      const k = P[q * w + x + y * min(2, y < 0 ? x : w - 1 - x)];
      if (k >= 0 && L[k] !== a && max(L[k].alk[x + y], L[k].alk[x]) > a.alk[x] + 1) o++;
    }
    return o > t * 0.5;
  };
  return L.map((a) => {
    const top = Object.values(a.oy).reduce((t, v) => t + v, 0),
      dip = [],
      alk = [],
      ust = [];
    let ort = 0,
      kes = 0,
      say = 0,
      asi = 0;
    const altta = {};
    for (let x = a.x0; x <= a.x1; x++) {
      const y = a.alk[x];
      if (y < 0) continue;
      say++;
      ust.push([(x + 0.5) / w, a.ustk[x] / h]);
      alk.push([(x + 0.5) / w, (y + 1) / h]);
      if (y >= h - 2) {
        kes++;
        continue;
      }
      // hemen altında zemin var mı (eşikte bir iki nokta kararsız olabilir)
      let z = 0;
      for (let q = y + 1; q < min(h, y + 4) && !z; q++)
        z = S[q * w + x] === 1 ? 1 : P[q * w + x] >= 0 && P[q * w + x] !== P[y * w + x] ? -1 - P[q * w + x] : 0;
      if (z > 0) dip.push([(x + 0.5) / w, (y + 1) / h]);
      else {
        ort++;
        if (!z && y + 2 < h && (S[(y + 2) * w + x] === 2 || S[(y + 2) * w + x] === 0)) asi++;
        if (z < 0) altta[-1 - z] = (altta[-1 - z] || 0) + 1;
      }
    }
    const [q, m] = Object.entries(altta).sort((p, q) => q[1] - p[1])[0] || [];
    return {
      ad: AD[a.s],
      // ikinci göz bakıp televizyon görmediyse yalnız etikete az güvenilir
      p: a.kutu
        ? 0.5 + a.kutu / 2
        : (kutu && (a.s === 8 || otur(a.s)) ? (a.s === 8 ? 0.7 : 0.85) : 1) *
          (a.oy[a.s] / top) ** 0.5 *
          (a.N.reduce((t, j) => t + G[j], 0) / a.N.length / 255),
      k: a.k || [a.x0 / w, a.y0 / h, (a.x1 + 1) / w, (a.y1 + 1) / h],
      dip,
      ust,
      alk,
      alan: a.N.length / n,
      ort: ort / say,
      asili: asi / say,
      yan: [yanda(a, a.x0, -1), yanda(a, a.x1, 1)],
      alt: kes / say,
      // üstü boş sütunlar: hemen üstünde duvar ya da zemin görünüyor (lamba, saksı, televizyon yok)
      bos: ust.map((_, i) => {
        const x = a.x0 + i,
          y = a.ustk[x];
        return y > 1 && [y - 2, y - 1].every((q) => S[q * w + x] === 1 || S[q * w + x] === 2);
      }),
      ustunde: m > say * 0.5 ? +q : null,
    };
  });
}
/* ---- zemin sanılan masa, sehpa, yorgan ----
   goru: {S, G, w, h, R (renk, 3 x w x h)}; asıl zeminden belirgin başka renkte olan, üstünde duvar ya da eşya dibi görülmeyen
   (arkası yine zemin) ve ekranın altından taşan ya da altında başka şey duran "zemin" parçası şüphelidir: S 0, G 190 yazılır (hafızada zemin oyunu dengelesin), oraya konmaz.
   güneş vuran yer (daha açık, rengi aynı) ve asıl zeminin ortasındaki kilim şüpheli sayılmaz; dönüş: şüpheli nokta sayısı */
export function supheli(goru) {
  const { S, G, R, w, h } = goru;
  if (!R) return 0;
  const n = w * h,
    P = new Int16Array(n).fill(-1),
    F = new Float32Array(n * 3),
    L = [],
    az = n * 0.012,
    yan = (j) => [j % w ? j - 1 : -1, j % w < w - 1 ? j + 1 : -1, j - w, j + w < n ? j + w : -1],
    parlak = (A, i) => (A[i] + A[i + 1] + A[i + 2]) / 3,
    // renk farkı, parlaklık (gölge) az sayılır
    fark = (A, i, B, j) => {
      const a = parlak(A, i),
        b = parlak(B, j);
      let t = 0;
      for (let c = 0; c < 3; c++) t += (A[i + c] - a - B[j + c] + b) ** 2;
      return [hypot((a - b) * 0.7, t ** 0.5), t ** 0.5, a - b];
    };
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (S[i] !== 1) continue;
      let k = 0;
      for (let b = max(0, y - 1); b <= min(h - 1, y + 1); b++)
        for (let a = max(0, x - 1); a <= min(w - 1, x + 1); a++) {
          const j = b * w + a;
          if (S[j] !== 1) continue;
          for (let c = 0; c < 3; c++) F[i * 3 + c] += R[j * 3 + c];
          k++;
        }
      for (let c = 0; c < 3; c++) F[i * 3 + c] /= k;
    }
  for (let i = 0; i < n; i++) {
    if (S[i] !== 1 || P[i] >= 0) continue;
    const N = [i],
      m = [0, 0, 0];
    P[i] = L.length;
    for (let q = 0; q < N.length; q++) for (const k of yan(N[q])) if (k >= 0 && P[k] < 0 && S[k] === 1 && fark(F, N[q] * 3, F, k * 3)[0] < 9) ((P[k] = L.length), N.push(k));
    for (const j of N) for (let c = 0; c < 3; c++) m[c] += F[j * 3 + c] / N.length;
    L.push({ N, m, k: L.length });
  }
  const B = L.filter((a) => a.N.length >= az);
  if (!B.length) return 0;
  for (const a of B) {
    const en = new Set(),
      alt = new Set();
    a.ust = a.altS = a.yer = 0;
    for (const j of a.N) {
      const x = j % w,
        y = (j / w) | 0,
        // üstündeki ya da altındaki ilk başka şey (bir iki göz kararsız olabilir)
        bak = (s, f) => {
          for (let q = 1; q < 4; q++) {
            const i = j + q * s * w;
            if (i < 0 || i >= n || P[i] === a.k) return 0;
            if (f(S[i])) return 1;
          }
          return 0;
        };
      en.add(x);
      if (y > h - 6) alt.add(x);
      if (y && P[j - w] !== a.k) {
        a.ust += bak(-1, (s) => s > 1 && s < 9);
        a.yer += bak(-1, (s) => s === 1);
      }
      if (y < h - 1 && P[j + w] !== a.k) a.altS += bak(1, (s) => s !== 1);
    }
    a.en = en.size;
    a.alt = alt.size;
  }
  const puan = (a) => a.ust * a.N.length ** 0.5,
    asil = B.reduce((m, a) => (puan(a) > puan(m) ? a : m)),
    Q = new Uint8Array(n);
  goru.yerR = asil.m; // asıl zeminin rengi
  for (const a of B) {
    if (a === asil) continue;
    const [d, r, f] = fark(a.m, 0, asil.m, 0);
    a.ayri = d > 22 && a.N.length > n * 0.025 && f < 60 && (f < 0 || r > 16);
    a.s = a.ayri && a.ust < a.en * 0.25 && (a.alt > a.en * 0.3 || a.altS > a.en * 0.15);
    // çok daha koyu, önde duran, arkası çoğunlukla asıl zemin: üstünde çiçek ya da önünde sandalye de olsa masadır
    if (a.ayri && !a.s && d > 60 && f < -40 && a.ust < a.en * 0.4 && a.yer > a.en * 0.5 && a.alt > a.en * 0.5) a.s = true;
  }
  // aynı renkteki öbür parçası (önünde çiçek duran masa)
  for (const a of B) if (a.ayri && !a.s && a.alt > a.en * 0.3 && B.some((b) => b.s && fark(a.m, 0, b.m, 0)[0] < 16)) a.s = true;
  let say = 0;
  for (const a of B) if (a.s) for (const j of a.N) ((Q[j] = 1), say++);
  say += desenli(S, P, L, asil, Q, w, h, az);
  if (!say) return 0;
  // desenin küçük parçaları komşusuna katılır
  for (let t = 0; t < 8; t++) {
    const E = [];
    for (let i = 0; i < n; i++) if (S[i] === 1 && !Q[i] && L[P[i]].N.length < az && yan(i).filter((j) => j >= 0 && Q[j]).length > 1) E.push(i);
    for (const i of E) ((Q[i] = 1), say++);
  }
  for (let i = 0; i < n; i++) if (Q[i]) ((S[i] = 0), (G[i] = 190));
  return say;
}
/* cam ya da parlak masa: göz yalnız kenarını, ayağını, örtüsünü masa görür, camından görünen halıyı zemin sanır.
   Birbirine yakın masa parçaları (ve onlara değen küçük örtü, belirsiz yama) bir gövdedir; dış çevresinin içinde kalan "zemin" masanın üstü ya da altıdır, oraya konmaz.
   Çevresi çoğunlukla boş çıkan (dağınık iki üç yama) gövdeye güvenilmez; dönüş: ayıklanan nokta sayısı.
   goru.A: ayıklanan noktalar 1 (harita bunları uzun hatırlar: göz bir sonraki bakışta masayı görmeyebilir) */
export function masaAlti(goru) {
  const { S, G, R, yerR, w, h } = goru,
    n = w * h,
    Y = [],
    A = (goru.A = new Uint8Array(n)),
    K = new Uint8Array(n);
  let say = 0;
  // masaya katılabilecek küçük yamalar: örtü (yatak, koltuk sanılır), belirsiz yer
  const T = new Uint8Array(n); // 1 masa, 2 küçük yama
  for (let i = 0; i < n; i++) {
    if (S[i] === 6) T[i] = 1;
    if (K[i] || (S[i] !== 0 && S[i] !== 4)) continue;
    const N = [i];
    K[i] = 1;
    for (let q = 0; q < N.length; q++) {
      const j = N[q],
        x = j % w;
      for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w < n ? j + w : -1]) if (k >= 0 && !K[k] && S[k] === S[i]) ((K[k] = 1), N.push(k));
    }
    if (N.length < n * 0.05) for (const j of N) T[j] = 2;
    if (N.length < n * 0.05 && N.length > n * 0.004) Y.push(N);
  }
  // zemin sanılan ama rengi (parlaklığı değil) asıl zeminden ayrı parçalar
  const O = [],
    Q = new Uint8Array(n),
    deger = (L, B) => L.some((j) => { // iki nokta ötesine kadar değiyor mu
      const x = j % w;
      return (x > 1 && B[j - 2]) || (x < w - 2 && B[j + 2]) || (x && B[j - 1]) || (x < w - 1 && B[j + 1]) || B[j - w] || B[j + w] || B[j - 2 * w] || B[j + 2 * w];
    }),
    yakin = (L, y) => {
      const B = new Uint8Array(n);
      for (const j of y) B[j] = 1;
      return deger(L, B);
    };
  if (R && yerR) {
    for (let i = 0; i < n; i++) {
      if (S[i] !== 1) continue;
      const c = [0, 1, 2].map((q) => R[i * 3 + q] - yerR[q]),
        o = (c[0] + c[1] + c[2]) / 3;
      Q[i] = +(hypot(c[0] - o, c[1] - o, c[2] - o) > 16);
    }
    for (let i = 0; i < n; i++) {
      if (Q[i] !== 1) continue;
      const N = [i];
      Q[i] = 2;
      for (let q = 0; q < N.length; q++) {
        const j = N[q],
          x = j % w;
        for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w < n ? j + w : -1]) if (k >= 0 && Q[k] === 1) ((Q[k] = 2), N.push(k));
      }
      if (N.length > n * 0.004 && N.length < n * 0.06) O.push(N);
    }
  }
  K.fill(0);
  for (let i = 0; i < n; i++) {
    if (T[i] !== 1 || K[i]) continue;
    // en çok üç nokta ötedeki masa parçası, bitişik (bir nokta boşluk) küçük yama aynı gövdedendir
    const N = [i],
      U = [];
    K[i] = 1;
    let masa = 0;
    for (let q = 0; q < N.length; q++) {
      const j = N[q],
        x = j % w,
        y = (j / w) | 0,
        r = T[j] === 1 ? 3 : 1;
      if (T[j] === 1) masa++;
      for (let b = max(0, y - r); b <= min(h - 1, y + r); b++)
        for (let a = max(0, x - r); a <= min(w - 1, x + r); a++) {
          const k = b * w + a;
          if (T[k] && !K[k] && (T[k] === 1 || hypot(a - x, b - y) < 2.3)) ((K[k] = 1), N.push(k));
        }
    }
    if (masa < n * 0.006) continue;
    // masanın üstündeki uzun örtünün ortası zemin sanılabilir: asıl zeminden başka renkteki dar şerit öbür uçtaki yamaya varıyorsa ikisi de bu masanındır
    for (const L of O) {
      if (!deger(L, K)) continue;
      const M = Y.filter((y) => !K[y[0]] && yakin(L, y));
      if (M.length) for (const y of [L, ...M]) for (const j of y) ((K[j] = 1), N.push(j));
    }
    // dış çevre: satır satır en sol ve en sağ noktalardan
    for (const j of N) U.push([j % w, (j / w) | 0]);
    U.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const D = [];
    for (const L of [U, U.slice().reverse()]) {
      const d = [];
      for (const p of L) {
        while (d.length > 1 && (d.at(-1)[0] - d.at(-2)[0]) * (p[1] - d.at(-2)[1]) - (d.at(-1)[1] - d.at(-2)[1]) * (p[0] - d.at(-2)[0]) <= 0) d.pop();
        d.push(p);
      }
      D.push(...d.slice(0, -1));
    }
    if (D.length < 3) continue;
    const doldur = () => {
      let t = 0;
      const B = [];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!D.every((p, a) => ((q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= 0)(D[(a + 1) % D.length]))) continue;
          t++;
          if (S[y * w + x] === 1) B.push(y * w + x);
        }
      return [B, t];
    };
    let [B, t] = doldur();
    if (B.length > t * 0.75) continue;
    // büyük bölümü zemin sanılan masa camdır, görülmeyen arka köşesi de vardır: çevresinin üst yarısı dışa biraz genişler (ayaklarının önü açık kalır)
    if (B.length > t * 0.4 && t > n * 0.05) {
      const m = [0, 1].map((q) => D.reduce((a, p) => a + p[q], 0) / D.length);
      for (const [a, p] of D.entries()) if (p[1] < m[1]) D[a] = p.map((v, q) => m[q] + (v - m[q]) * 1.25);
      [B] = doldur();
    }
    for (const j of B) ((S[j] = 0), (G[j] = 190), (A[j] = 1), say++);
  }
  return say;
}
// düz asıl zeminin önünde, ekranın altından taşan karışık desenli öbek (desenli yatak örtüsü): kilim de olabilir ama emin olunamaz, oraya konmaz
function desenli(S, P, L, asil, Q, w, h, az) {
  const n = w * h,
    G = new Uint8Array(n);
  let say = 0;
  if (asil.N.length < n * 0.05) return 0;
  for (let i = 0; i < n; i++) {
    if (G[i] || Q[i] || S[i] !== 1 || L[P[i]] === asil || L[P[i]].N.length > az * 2) continue;
    const N = [i],
      en = new Set(),
      alt = new Set(),
      ren = new Set();
    G[i] = 1;
    let yer = 0;
    for (let q = 0; q < N.length; q++) {
      const j = N[q],
        x = j % w;
      en.add(x);
      ren.add(P[j]);
      if (j >= n - 4 * w) alt.add(x);
      for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w < n ? j + w : -1]) {
        if (k < 0 || S[k] !== 1) continue;
        if (L[P[k]] === asil) yer++;
        else if (!G[k] && !Q[k] && L[P[k]].N.length <= az * 2) ((G[k] = 1), N.push(k));
      }
    }
    if (N.length > n * 0.05 && N.length < asil.N.length * 1.6 && ren.size > 12 && alt.size > en.size * 0.6) for (const j of N) ((Q[j] = 1), say++);
  }
  return say;
}
/* ---- görüntüden odaya: eşyanın dibinin zemine değdiği çizgi ayak izinin ön (ve yan) kenarıdır ----
   d: esyaBul'un verdiği eşya; K: goru ({goz, isin, ekran, zemin, der}); D: aynı karenin bütün eşyaları
   dönüş: {ad, x, z, yon (odaya bakan yön), en, der, boy, uc: [sol, sağ, sol sürüyor mu, sağ sürüyor mu], on, tahmin} ya da null
   tahmin: dibi görünmüyor, yeri kestirildi; televizyonda y: üst kenarın yerden yüksekliği */
export function yerBul(d, K, D = []) {
  const T = TUR[d.ad],
    { goz, isin, zemin, der } = K;
  if (!T || d.k[2] - d.k[0] < 0.04 || d.k[3] - d.k[1] < 0.03) return null;
  const yatay = (u, v) => {
      const q = isin(u, v),
        t = hypot(q.x, q.z) || 1e-6;
      return { x: q.x / t, z: q.z / t, eg: q.y / t };
    },
    Y0 = zemin - goz.y,
    yere = (u, v) => {
      const q = yatay(u, v);
      if (q.eg > -0.12) return null;
      const t = Y0 / q.eg;
      return t < 7 ? [goz.x + q.x * t, goz.z + q.z * t, t] : null;
    },
    uz = (p) => hypot(p[0] - goz.x, p[1] - goz.z),
    // u, v'den geçen düşey düzlem, p'den geçen ve yönü a olan yüzü nerede keser (yüz boyunca, sağa doğru artı)
    kes = (u, v, p, a) => {
      const q = yatay(u, v),
        n = q.x * sin(a) + q.z * cos(a);
      if (abs(n) < 0.1) return null;
      const t = ((p[0] - goz.x) * sin(a) + (p[1] - goz.z) * cos(a)) / n;
      return t > 0.1 && t < 9 ? (goz.x + q.x * t - p[0]) * cos(a) - (goz.z + q.z * t - p[1]) * sin(a) : null;
    };
  if (d.ad === "tv") return tvBul(d, K, D, yatay, yere);
  const N = d.alk.length,
    uo = (d.k[0] + d.k[2]) / 2,
    alt = d.alk.reduce((m, p) => max(m, p[1]), 0),
    ustu = D[d.ustunde];
  // duvarda asılı dolap, masanın üstündeki çiçek, koltuktaki kişi: yerde değil
  if (d.dip.length < (T.ayak ? 2 : N * 0.2) && d.alt < 0.2 && d.asili > 0.5) return null;
  if (T.kucuk && d.ad !== "chair" && ustu && d.dip.length < N * 0.4) return null;
  /* ön yüzün noktaları */
  let P = [],
    tahmin = 0;
  if (der) {
    // ölçen telefon: eşyanın kendi noktaları, her sütunda en yakını
    const ad = max(1, floor(N / 16));
    for (let i = ad >> 1; i < N; i += ad) {
      const [u, v1] = d.alk[i],
        v0 = d.ust[i][1];
      let e = null;
      for (const q of [0.35, 0.55, 0.75, 0.9, 0.97]) {
        const p = der(u, v0 + (v1 - v0) * q);
        if (!p || p[1] - zemin < 0.07 + 0.02 * uz([p[0], p[2]])) continue;
        const r = [p[0], p[2]];
        if (!e || uz(r) < uz(e)) e = r;
      }
      if (e) P.push(e);
    }
    if (P.length > 2) {
      const m = orta(P.map(uz));
      P = P.filter((p) => abs(uz(p) - m) < (T.kucuk ? 0.45 : 1.6));
    }
  }
  if (P.length < 3 && d.dip.length > 2) {
    // alttan zarf: masa ayaklarının ve koltuk ayaklarının bastığı yer; dolu eşyada zarftan uzak girinti sayılmaz
    const Q = d.dip.map((p, i, L) => (T.ayak ? p : [p[0], orta([L[max(0, i - 1)][1], p[1], L[min(L.length - 1, i + 1)][1]])])),
      Z = zarf(Q);
    for (let i = 0, k = 0; i < Q.length; i++) {
      while (k < Z.length - 2 && Z[k + 1][0] < Q[i][0]) k++;
      const [a, b] = [Z[k], Z[k + 1] || Z[k]],
        v = b[0] > a[0] ? a[1] + ((b[1] - a[1]) * (Q[i][0] - a[0])) / (b[0] - a[0]) : a[1];
      if (!T.ayak && v - Q[i][1] > 0.05) continue;
      const p = yere(Q[i][0], v);
      if (p) P.push(p);
    }
  }
  const O = yatay(uo, (d.k[1] + alt) / 2),
    bak = atan2(-O.x, -O.z),
    // odanın duvarları biliniyorsa eşya onlara koşut durur
    hiz = (a) => {
      if (K.duvarYon == null) return a;
      const f = a - K.duvarYon;
      return K.duvarYon + (round(f / (PI / 2)) * PI) / 2;
    };
  if (P.length < 3) {
    // dibi görünmüyor: ekrandan taşıyorsa en geç ekranın alt kenarında başlar; örtülüyse yüksekliğinden kestirilir
    tahmin = 1;
    let r = null;
    if (d.alt > 0.4) r = yere(uo, 0.995)?.[2];
    else {
      const e = yatay(uo, orta(d.ust.map((p) => p[1]))).eg,
        b = T.tip ?? (T.boy[0] + T.boy[1]) / 2,
        en = yere(uo, orta(d.alk.map((p) => p[1])))?.[2] ?? 5; // dibinin görünen yerinden daha uzakta olamaz
      if (e < -0.09) r = (b - goz.y + zemin) / e - T.der * 0.8;
      const on = ustu && ustu.dip.length > 2 ? orta(ustu.dip.map((p) => yere(...p)?.[2] ?? 9)) : 0.5;
      r = r == null ? (en < 5 ? max(on, en - 0.5) : null) : sik(r, on, en);
    }
    if (!r || r < 0.3 || r > 4.5) return null;
    P = [[goz.x + O.x * r, goz.z + O.z * r]];
  }
  let yon = bak,
    p0 = P.length > 1 ? [orta(P.map((p) => p[0])), orta(P.map((p) => p[1]))] : P[0],
    kose = [null, null],
    yan = 0;
  if (T.yuv || (T.kucuk && d.ad !== "chair")) {
    const m = max(0.35, orta(P.map(uz)));
    p0 = [goz.x + O.x * m, goz.z + O.z * m];
  } else if (P.length > 2) {
    // dik köşeli ayak izi: her yön denenir, noktalar iki dik kenardan birine oturmalı
    let iyi = null;
    const dene = (a) => {
      const c = cos(a),
        s = sin(a),
        // f: yüzün normali boyunca (odaya artı), e: yüz boyunca
        F = P.map((p) => p[0] * s + p[1] * c),
        E = P.map((p) => p[0] * c - p[1] * s),
        gf = goz.x * s + goz.z * c,
        ge = goz.x * c - goz.z * s,
        sF = [...F].sort((x, y) => x - y),
        sE = [...E].sort((x, y) => x - y),
        q = P.length > 8 ? 1 : 0,
        f = sF.at(-1 - q),
        e0 = sE[q],
        e1 = sE.at(-1 - q),
        // yan yüz yalnız kamera eşyanın eninin dışındaysa görünür
        y = ge < e0 - 0.05 ? -1 : ge > e1 + 0.05 ? 1 : 0,
        ek = y < 0 ? e0 : e1;
      if (gf < f) return;
      let t = 0;
      const yz = P.map((p, i) => {
        const tol = 0.03 + 0.014 * uz(p),
          m = abs(F[i] - f),
          k = y ? abs(E[i] - ek) : 9;
        t += 1 / max(1, min(m, k) / tol);
        return m <= k * 1.01 ? (m < tol * 2.5 ? 1 : 0) : k < tol * 2.5 ? 2 : 0;
      });
      if (K.duvarYon != null && abs(sar(a - hiz(a))) < 0.12) t *= 1.12;
      t *= 1 - 0.1 * abs(sar(a - bak));
      if (!iyi || t > iyi.t) iyi = { t, a, f, y, ek, yz, F, E, c, s };
    };
    for (let i = -28; i <= 28; i++) dene(bak + i * 0.05);
    for (let i = -4, a = iyi?.a; i <= 4 && iyi; i++) dene(a + i * 0.012);
    if (iyi) {
      const { a, y, yz, F, E, c, s } = iyi,
        A = F.filter((_, i) => yz[i] === 1),
        B = E.filter((_, i) => yz[i] === 2),
        boyu = (L) => (L.length > 1 ? max(...L) - min(...L) : 0),
        EA = E.filter((_, i) => yz[i] === 1),
        FB = F.filter((_, i) => yz[i] === 2),
        f = A.length ? orta(A) : iyi.f,
        ek = B.length > 1 ? orta(B) : iyi.ek;
      yon = a;
      if (y && B.length > 1 && boyu(FB) > 0.12) {
        // köşe görünüyor: ön yüz orada biter
        const kf = [ek * c + f * s, -ek * s + f * c];
        if (boyu(FB) > boyu(EA) * 1.4 && (T.der < 1 || boyu(FB) > 1.7)) {
          // uzun olan yüz yandaki: ön yüz odur
          yon = sar(a + (y * PI) / 2);
          p0 = kf;
          kose[y > 0 ? 0 : 1] = 0;
          yan = boyu(EA);
        } else {
          p0 = kf;
          kose[y > 0 ? 1 : 0] = 0;
          yan = boyu(FB);
        }
      } else {
        const m = orta(EA.length ? EA : E);
        p0 = [m * c + f * s, -m * s + f * c];
      }
    }
  }
  if (tahmin && !T.yuv && !T.kucuk) yon = hiz(bak);
  /* genişlik: iki yandan geçen bakışlar ön yüzü nerede keser */
  let s0 = kes(...d.alk[0], p0, yon),
    s1 = kes(...d.alk[N - 1], p0, yon);
  // yüz yandan görünüyorsa uzak ucu ufukta kesilir: tipik boyda bırakılır
  s0 ??= -T.en[0];
  s1 ??= T.en[0];
  let a = min(s0, s1),
    b = max(s0, s1);
  const ters = s0 > s1;
  let kA = d.yan[ters ? 1 : 0],
    kB = d.yan[ters ? 0 : 1];
  if (kose[0] != null) ((a = kose[0]), (kA = false));
  if (kose[1] != null) ((b = kose[1]), (kB = false));
  const ham = b - a;
  if (ham < 0.12 || (ham < T.en[0] * 0.45 && !kA && !kB)) return null; // oyuncak ya da resim
  if (ham > T.en[1] * 1.8 && !tahmin && !kA && !kB) return null;
  let en = sik(ham, T.en[0], T.en[1]),
    m = kose[0] != null ? a + en / 2 : kose[1] != null ? b - en / 2 : (a + b) / 2;
  if (kA !== kB && en > ham) m = kB ? a + en / 2 : b - en / 2; // görünmeyen yana doğru uzar
  let dr = T.yuv ? en * T.yuv * 2 : T.kucuk ? max(T.der, en * 0.8) : T.der;
  if (d.ad === "bed") dr = en > 1.75 ? 1.5 : T.der;
  else if (d.ad === "dining table") dr = sik(en * 0.6, 0.45, 1);
  if (yan > 0.15 && !T.yuv) dr = sik(max(yan, dr * 0.7), T.der * 0.6, max(T.der * 1.8, d.ad === "dining table" ? 1.6 : 0));
  if (T.yuv) dr = en = sik(dr, 0.22, d.ad === "person" ? 0.6 : 0.8);
  const x = p0[0] + cos(yon) * m - sin(yon) * dr * 0.5,
    z = p0[1] - sin(yon) * m - cos(yon) * dr * 0.5,
    r = hypot(x - goz.x, z - goz.z);
  /* yükseklik: göz eşyanın üstündeyse görünen üst çizgi arka kenarıdır, altındaysa ön kenarı */
  const H = [],
    ek = d.ust.filter((p, i) => p[1] > 0.02 && i >= N * 0.2 && i < N * 0.8);
  for (const [u, v] of ek) {
    const q = yatay(u, v),
      n = q.x * sin(yon) + q.z * cos(yon);
    if (abs(n) < 0.15 || T.yuv || T.kucuk) {
      H.push(goz.y + q.eg * r - zemin);
      continue;
    }
    const t = ((p0[0] - goz.x) * sin(yon) + (p0[1] - goz.z) * cos(yon)) / n,
      g = t - ((d.ad === "couch" ? 0.8 : 1) * dr) / n;
    H.push(goz.y + q.eg * (q.eg > 0 ? t : g) - zemin);
  }
  let boy = H.length ? orta(H) : (T.tip ?? T.boy[1]);
  // üst kenar görüntüde gerçekten ölçüldü mü (kırpılmadı, tipik boya zorlanmadı)
  const olcu = H.length > 2 && !tahmin && boy > T.boy[0] * 0.9 && boy < T.boy[1] * 1.1;
  if (H.length && !tahmin && boy < 0.1 && d.alan < 0.03) return null; // kilim, yere düşen gölge
  boy = sik(boy, T.boy[0], T.boy[1]);
  // üstündeki en uzun boş aralık, eşyanın ortasına göre
  let bos = null;
  for (let i = 0, k = -1; i <= N; i++) {
    if (d.bos?.[i]) k = k < 0 ? i : k;
    else if (k >= 0) {
      const q = [kes(...d.ust[k], p0, yon), kes(...d.ust[i - 1], p0, yon)];
      k = -1;
      if (q[0] == null || q[1] == null) continue;
      const A = [sik(min(...q) - m, -en / 2, en / 2), sik(max(...q) - m, -en / 2, en / 2)];
      if (!bos || A[1] - A[0] > bos[1] - bos[0]) bos = A;
    }
  }
  if (!tahmin && (uz(p0) < 0.3 || uz(p0) > 5.5)) return null;
  return { ad: d.ad, x, z, yon, en, der: dr, boy, kesik: kA || kB, r, uc: [m - en / 2, m + en / 2, kA, kB], on: p0, tahmin, bos, olcu };
}
/* televizyon yerde durmaz: altındaki dolap, o da yoksa arkasındaki duvarın dibi, o da yoksa yaygın bir en uzaklığını verir */
function tvBul(d, K, D, yatay, yere) {
  const { goz, zemin, der } = K,
    T = TUR.tv,
    [u0, v0, u1, v1] = d.k,
    uo = (u0 + u1) / 2,
    vo = (v0 + v1) / 2;
  const kesik = u0 < 0.015 || u1 > 0.985;
  if (v0 < 0.015 || (u0 < 0.015 && u1 > 0.985)) return null;
  const M = yatay(uo, vo),
    A = yatay(u0, vo),
    B = yatay(u1, vo),
    bak = atan2(-M.x, -M.z),
    // önünden geçen yüze göre iki kenarı
    olc = (p, a) => {
      const f = (q) => ((p[0] - goz.x) * sin(a) + (p[1] - goz.z) * cos(a)) / (q.x * sin(a) + q.z * cos(a)),
        t = f(M),
        [x, y] = [f(A), f(B)];
      if (!(t > 0.4 && t < 6.5 && x > 0 && y > 0 && x < 9 && y < 9)) return null;
      return { r: t, yon: a, en: hypot(A.x * x - B.x * y, A.z * x - B.z * y) };
    },
    uyar = (o) => o && o.en > 0.42 && o.en < 2 && o;
  let o = null,
    p = 1;
  if (der) {
    const L = [];
    for (const u of [0.15, 0.35, 0.65, 0.85]) {
      const q = der(u0 + (u1 - u0) * u, vo);
      if (q) L.push([q[0], q[2]]);
    }
    if (L.length > 1) {
      const f = L[0],
        s = L.at(-1),
        c = atan2(-(s[1] - f[1]), s[0] - f[0]),
        b = abs(sar(c - bak)) < PI / 2 ? c : sar(c + PI);
      o = olc([orta(L.map((q) => q[0])), orta(L.map((q) => q[1]))], abs(sar(b - bak)) < 1.1 ? b : bak);
    }
  }
  if (!uyar(o)) {
    // hemen altındaki dolap ya da masa
    let iyi = null;
    for (const q of D) {
      if (q === d || (q.ad !== "cabinet" && q.ad !== "dining table")) continue;
      const or = min(u1, q.k[2]) - max(u0, q.k[0]);
      if (or < (u1 - u0) * 0.4 || q.k[3] < v1 || q.k[1] > v1 + 0.25) continue;
      if (!iyi || or > iyi[1]) iyi = [q, or];
    }
    const e = iyi && yerBul(iyi[0], K, D);
    if (e && !e.tahmin) o = olc([e.x - sin(e.yon) * e.der * 0.1, e.z - cos(e.yon) * e.der * 0.1], abs(sar(e.yon - bak)) < 1.1 ? e.yon : bak);
    // arkasındaki duvar: dibi o sütunlarda görünüyorsa
    if (!uyar(o) && K.duvar) {
      const L = K.duvar.filter((q) => q[2] > u0 - 0.12 && q[2] < u1 + 0.12);
      if (L.length > 3) {
        const a = L[0],
          b = L.at(-1),
          c = atan2(-(b[1] - a[1]), b[0] - a[0]),
          y = abs(sar(c - bak)) < PI / 2 ? c : sar(c + PI);
        o = olc([orta(L.map((q) => q[0])) + sin(y) * 0.08, orta(L.map((q) => q[1])) + cos(y) * 0.08], abs(sar(y - bak)) < 1.2 ? y : bak);
      }
    }
    if (!uyar(o)) {
      if (kesik) return null; // eni bilinmiyor
      p = 0.7;
      o =
        olc([goz.x + M.x, goz.z + M.z], K.duvarYon != null ? K.duvarYon + (round((bak - K.duvarYon) / (PI / 2)) * PI) / 2 : bak) ||
        olc([goz.x + M.x, goz.z + M.z], bak);
      if (!o) return null;
      const q = 1.05 / o.en;
      o.r *= q;
      o.en *= q;
    }
  }
  if (!o || o.en < T.en[0] || o.en > T.en[1] || o.r < 0.6 || o.r > 6) return null;
  const y = goz.y + yatay(uo, v0).eg * o.r - zemin,
    boy = y - (goz.y + yatay(uo, v1).eg * o.r - zemin),
    or = o.en / max(0.05, boy);
  // televizyon enine uzundur; pencere, ayna, çerçeve çoğu kez boyuna ya da çok uzundur
  if (y < 0.4 || y > 2.4 || or < 0.8 || or > 2.6) return null;
  return { ad: "tv", x: goz.x + M.x * o.r, z: goz.z + M.z * o.r, yon: sar(o.yon), en: o.en, der: 0.1, boy: y, y, r: o.r, guven: p, kesik, tahmin: 0, olcu: true };
}
/* duvar dibi: zeminin duvara değdiği noktalar ve odanın ana yönü (duvarlar dik açılıdır) -> goru'ya {duvar: [[x, z, u]], duvarYon} */
export function duvarBul(K) {
  const { S, w, h, goz, zemin, isin } = K,
    L = [];
  if (!S) return K;
  for (let x = 0; x < w; x++) {
    // zeminin en üst sınırı
    let e = -1;
    for (let q = 1; q < h - 1; q++)
      if (S[q * w + x] === 1 && S[(q + 1) * w + x] === 1 && S[(q - 1) * w + x] === 2 && (q < 2 || S[(q - 2) * w + x] === 2)) {
        e = q;
        break;
      }
    if (e < 0) continue;
    const u = (x + 0.5) / w,
      q = isin(u, e / h),
      t = hypot(q.x, q.z);
    if (q.y / t > -0.13) continue;
    const r = (zemin - goz.y) / (q.y / t);
    if (r < 7) L.push([goz.x + (q.x / t) * r, goz.z + (q.z / t) * r, u]);
  }
  K.duvar = L;
  K.duvarYon = null;
  if (L.length < 9) return K;
  // yönler dört katına açılınca dik duvarlar aynı yere düşer
  let c = 0,
    s = 0,
    n = 0;
  for (let i = 0; i + 6 < L.length; i++) {
    const [a, m, b] = [L[i], L[i + 3], L[i + 6]],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = hypot(dx, dz);
    if (b[2] - a[2] > 8 / w || l < 0.15 || abs((m[0] - a[0]) * dz - (m[1] - a[1]) * dx) / l > 0.06 + l * 0.03) continue;
    const y = atan2(-dz, dx);
    c += cos(4 * y) * min(l, 1);
    s += sin(4 * y) * min(l, 1);
    n += min(l, 1);
  }
  if (n > 1.2 && hypot(c, s) > n * 0.6) K.duvarYon = atan2(s, c) / 4;
  return K;
}
/* ---- görülenlerin belleği: birkaç karede doğrulanan eşya haritaya girer, görünmesi gerekirken görünmeyen yavaşça silinir ---- */
const EN = 5,
  // q'nun ortası n'nin ayak izinin içinde mi
  icinde = (q, n, pay = 0) =>
    abs((q.x - n.x) * cos(n.yon) - (q.z - n.z) * sin(n.yon)) < n.en / 2 + pay &&
    abs((q.x - n.x) * sin(n.yon) + (q.z - n.z) * cos(n.yon)) < n.der / 2 + pay,
  // a'nın ayak izinin ne kadarı b'ninkinin içinde
  ustuste = (a, b) => {
    let n = 0;
    for (let i = -2; i < 3; i++)
      for (let j = -2; j < 3; j++) {
        const e = (i * a.en) / 5,
          f = (j * a.der) / 5;
        n += icinde({ x: a.x + cos(a.yon) * e + sin(a.yon) * f, z: a.z - sin(a.yon) * e + cos(a.yon) * f }, b);
      }
    return n / 25;
  },
  // iki karede doğrulanır; televizyon (kuş üstüne konar) çok emin değilse üçte
  yeter = (n) => n.n >= 2 && n.guv >= (n.ad === "tv" ? 1.65 : n.tahmin ? 1 : TUR[n.ad].oynar ? 0.9 : 1.05);
export class Nesneler {
  constructor({ kayar = false } = {}) {
    this.L = [];
    this.kayar = kayar; // ölçemeyen telefonda yerler zamanla kayar: uzun süre görülmeyen eşya unutulur
    this.surum = 0;
  }
  // G: esyaBul'un bulduğu eşyalar; K: goru; an: saniye
  ekle(G, K, an) {
    const Y = [],
      Z = [];
    for (const d of G) {
      if (!TUR[d.ad] || d.p < (TUR[d.ad].esik || 0.45)) continue;
      const q = yerBul(d, K, G);
      q ? Y.push({ ...q, p: d.p * (q.tahmin ? 0.6 : 1) * (q.guven || 1), k: d.k }) : Z.push(d);
    }
    // aynı yerde iki ad (koltuk ve yatak): güçlü olan kalır
    Y.sort((a, b) => b.p - a.p);
    const S = [];
    for (const q of Y)
      if (
        !S.some((s) =>
          TUR[s.ad].grup === TUR[q.ad].grup
            ? hypot(s.x - q.x, s.z - q.z) < (s.en + q.en) * 0.25 || icinde(q, s)
            : // yeri kestirilen ya da küçük şey, yeri belli eşyanın içindeyse o eşyanın parçasıdır
              s.ad !== "tv" && q.ad !== "tv" && !TUR[q.ad].oynar && (q.tahmin || TUR[q.ad].kucuk) && icinde(q, s),
        )
      )
        S.push(q);
    for (const n of this.L) n.gor = 0;
    for (const q of S) {
      const T = TUR[q.ad];
      let iyi = null,
        iu = T.oynar ? 0.9 : max(0.45, q.en * 0.45);
      for (const n of this.L) {
        let u = hypot(n.x - q.x, n.z - q.z);
        if (!T.kucuk && q.uc) {
          // uzun eşyanın yalnız bir parçası görünüyor olabilir: ön yüzünün doğrusuna uzaklığı
          const a = abs((q.x - n.x) * cos(n.yon) - (q.z - n.z) * sin(n.yon)) - n.en / 2,
            b = (q.on[0] - n.x) * sin(n.yon) + (q.on[1] - n.z) * cos(n.yon) - n.der / 2;
          if (abs(sar(q.yon - n.yon)) < 0.7) u = min(u, hypot(max(0, a), b) + 0.1);
        }
        if (!T.oynar && u > iu && TUR[n.ad].grup === T.grup && q.ad !== "tv" && max(ustuste(q, n), ustuste(n, q)) > 0.4) u = iu * 0.95;
        if (!n.gor && TUR[n.ad].grup === T.grup && u < max(iu, n.en * 0.45) && (!iyi || u < iyi[1])) iyi = [n, u];
      }
      if (!iyi) {
        this.L.push({ ...q, guv: q.p, n: 1, gor: 1, an, oy: { [q.ad]: q.p }, var: false, ustN: q.olcu ? 1 : 0 });
        continue;
      }
      const n = iyi[0],
        dn = round(sar(q.yon - n.yon) / (PI / 2));
      if (dn && !T.yuv && q.uc && q.ad !== "tv") {
        // komşu yüzü ön sayılmış: aynı dikdörtgen eski yönüyle yazılır, yön iki yüzün arasında gezmez
        q.yon = sar(q.yon - (dn * PI) / 2);
        if (dn % 2) [q.en, q.der] = [q.der, q.en];
        q.uc = [-q.en / 2, q.en / 2, false, false];
        q.on = [q.x + (sin(q.yon) * q.der) / 2, q.z + (cos(q.yon) * q.der) / 2];
        q.bos = null;
      }
      const // ölçemeyen telefonun kendi yeri kayar: yeni kareye daha çok uyulur; dibi görünmeyen kare bilinen yeri bozmaz
        s = T.oynar ? 0.6 : q.tahmin && !n.tahmin ? 0 : n.tahmin && !q.tahmin ? 1 : max(this.kayar ? 0.25 : 0.12, 1 / (n.n + 1));
      n.tahmin = s === 1 ? 0 : n.tahmin && q.tahmin;
      n.gor = 1;
      n.n++;
      n.an = an;
      n.guv = min(EN, n.guv + q.p);
      n.oy[q.ad] = (n.oy[q.ad] || 0) + q.p;
      // adı ancak belirgin çoğunlukla değişir: dolaba benzeyen masa iki ad arasında gidip gelmez
      for (const a in n.oy) if (n.oy[a] > (n.oy[n.ad] || 0) * 1.25 + 0.25) n.ad = a;
      n.yon = sar(n.yon + sar(q.yon - n.yon) * s);
      // aynı üst kenar arka arkaya kaç bakışta ölçüldü
      if (q.olcu) n.ustN = abs((q.y ?? q.boy) - (n.y ?? n.boy)) < 0.15 ? min(6, (n.ustN || 0) + 1) : 1;
      if (!s) continue;
      n.bos = q.bos || n.bos;
      if (T.kucuk || !q.uc || !n.uc) {
        n.x += (q.x - n.x) * s;
        n.z += (q.z - n.z) * s;
        n.en += (q.en - n.en) * s;
      } else {
        // ön yüz doğrusu ve iki ucu ayrı ayrı izlenir: ekrandan taşan uç yalnız "en az buraya kadar" der
        const S = sin(n.yon),
          C = cos(n.yon),
          o = (q.on[0] - n.x) * S + (q.on[1] - n.z) * C - n.der / 2,
          m = (q.on[0] - n.x) * C - (q.on[1] - n.z) * S;
        let a = -n.en / 2,
          b = n.en / 2;
        a = q.uc[2] ? min(a, m + q.uc[0]) : a + (m + q.uc[0] - a) * max(s, n.uc[2] ? 0.7 : 0);
        b = q.uc[3] ? max(b, m + q.uc[1]) : b + (m + q.uc[1] - b) * max(s, n.uc[3] ? 0.7 : 0);
        n.uc = [0, 0, n.uc[2] && q.uc[2], n.uc[3] && q.uc[3]];
        const en = sik(b - a, T.en[0], T.en[1]),
          k = (a + b) / 2;
        n.x += C * k + S * o * s;
        n.z += -S * k + C * o * s;
        n.en = en;
      }
      n.boy += (q.boy - n.boy) * s;
      if (q.y != null) n.y = (n.y ?? q.y) + (q.y - (n.y ?? q.y)) * s;
      const der = TUR[n.ad].yuv ? n.en : n.ad === q.ad ? n.der + (q.der - n.der) * s : TUR[n.ad].der;
      if (!T.kucuk) {
        // derinlik değişirse ön yüz yerinde kalır
        n.x -= (sin(n.yon) * (der - n.der)) / 2;
        n.z -= (cos(n.yon) * (der - n.der)) / 2;
      }
      n.der = der;
    }
    this.L = this.L.filter((n) => {
      if (n.gor) return true;
      const T = TUR[n.ad],
        e = K.ekran?.(n.x - K.goz.x, K.zemin + (n.y != null ? n.y - 0.25 : n.boy * 0.5) - K.goz.y, n.z - K.goz.z);
      // görüldü ama yeri bulunamadı (yarısı ekranın dışında): yerinde kalır
      if (e && Z.some((d) => TUR[d.ad].grup === T.grup && e[0] > d.k[0] && e[0] < d.k[2] && e[1] > d.k[1] - 0.05 && e[1] < d.k[3] + 0.05)) {
        n.an = an;
        n.guv = min(EN, n.guv + 0.4);
        return true;
      }
      // ekranın içinde, yakında ve bulunmadı: yerinde zemin ya da duvar görünüyorsa güveni azalır, önünde başka eşya varsa beklenir
      if (e && e[0] > 0.12 && e[0] < 0.88 && e[1] > 0.08 && e[1] < 0.92 && hypot(n.x - K.goz.x, n.z - K.goz.z) < 5) {
        const c = K.S ? K.S[floor(e[1] * K.h) * K.w + floor(e[0] * K.w)] : 1;
        n.guv -= T.oynar ? 1.3 : c === 1 || c === 2 ? 0.8 : c ? 0.1 : 0.35;
      }
      if (T.oynar && an - n.an > 6) return false;
      if (this.kayar && an - n.an > 75) return false;
      return n.guv > 0.3;
    });
    // aynı eşya iki kez yazıldıysa (koltuk ve yatak sanılan) güçlüsü kalır
    this.L = this.L.filter(
      (n) =>
        !this.L.some(
          (o) =>
            o !== n &&
            TUR[o.ad].grup === TUR[n.ad].grup &&
            !TUR[n.ad].oynar &&
            (o.guv > n.guv || (o.guv === n.guv && o.n > n.n)) &&
            (icinde(n, o, 0.15) || (n.ad !== "tv" && max(ustuste(n, o), ustuste(o, n)) > 0.4)),
        ),
    );
    for (const n of this.L) {
      const v = n.var ? n.guv > 0.6 : yeter(n);
      if (v !== n.var) this.surum++;
      n.var = v;
    }
    return this.L;
  }
  // haritaya işlenecek engeller ve televizyonlar
  engeller() {
    return this.L.filter((n) => n.var && n.ad !== "tv").map((n) => ({ ...n, yuv: !!TUR[n.ad].yuv, oynar: !!TUR[n.ad].oynar }));
  }
  tv() {
    return this.L.filter((n) => n.var && n.ad === "tv").sort((a, b) => b.guv - a.guv);
  }
  /* üstüne konulabilecek yerler, iyiden kötüye: {tur: "tv" | "dolap" | "sirt" | "kol" | "masa", x, z (ortası), y (yerden), yon, en, der, p 0..1}
     gor: üst kenarın kaç bakışta aynı yerde ölçüldüğü (2: kenarı görüntüde bellidir, yeniden beklenmez)
     yalnız ayak izi gerçekten görülmüş eşya; üstünde televizyon ya da çiçek duran dolabın boş kalan yanı verilir */
  ustler() {
    const U = [];
    for (const n of this.L) {
      if (!n.var || n.tahmin) continue;
      const p = min(1, n.guv / 3.5),
        s = sin(n.yon),
        c = cos(n.yon),
        koy = (tur, m, o, y, en, der, k) =>
          en > 0.12 && U.push({ tur, x: n.x + c * m + s * o, z: n.z - s * m + c * o, y, yon: n.yon, en, der, p: p * k, gor: tur === "kol" ? 0 : n.ustN || 0 });
      if (n.ad === "tv") koy("tv", 0, 0, n.y, n.en, 0.06, 1);
      else if (n.ad === "couch") {
        koy("sirt", 0, 0.12 - n.der / 2, n.boy, n.en * 0.9, 0.2, 0.85);
        if (n.en > 1.2 && !n.uc?.[2]) koy("kol", 0.1 - n.en / 2, 0, n.boy * 0.72, 0.18, n.der * 0.7, 0.5);
        if (n.en > 1.2 && !n.uc?.[3]) koy("kol", n.en / 2 - 0.1, 0, n.boy * 0.72, 0.18, n.der * 0.7, 0.5);
      } else if ((n.ad === "cabinet" && n.boy < 2) || n.ad === "dining table") {
        // görülen boş aralık, ondan da üstündeki televizyonun yüzü boyunca kapladığı aralık çıkar
        if (!n.bos) continue;
        let A = [[max(n.bos[0], -n.en / 2), min(n.bos[1], n.en / 2)]];
        for (const o of this.L) {
          if (o.ad !== "tv") continue;
          const m = (o.x - n.x) * c - (o.z - n.z) * s,
            d = (o.x - n.x) * s + (o.z - n.z) * c;
          if (abs(d) > n.der / 2 + 0.15 || (o.y ?? 9) < n.boy) continue;
          A = A.flatMap(([a, b]) => [
            [a, min(b, m - o.en / 2 - 0.05)],
            [max(a, m + o.en / 2 + 0.05), b],
          ]);
        }
        const [a, b] = A.sort((p, q) => q[1] - q[0] - p[1] + p[0])[0];
        n.ad === "cabinet" ? koy("dolap", (a + b) / 2, 0, n.boy, b - a, n.der, 0.8) : koy("masa", (a + b) / 2, 0, n.boy, b - a, n.der, 0.45);
      }
    }
    return U.sort((a, b) => b.p - a.p);
  }
}
/* ---- bekçi: kameranın her yeni `goru`sunu belleğe işler, değişince haritaya yazdırır; yaz(nesneler) ---- */
export class Bekci {
  constructor({ yaz, kayar }) {
    this.yaz = yaz;
    this.N = new Nesneler({ kayar });
  }
  isle(goru) {
    if (!goru?.S || goru === this.son || goru.zemin == null) return;
    this.son = goru;
    // aynı yöne düşen önceki bakışlarla birleşir: masa bir karede görünüp öbüründe kaybolmaz
    const g = goru.G && goru.isin ? { ...goru, ...(this.Y ||= new Yonler()).isle(goru) } : goru;
    this.N.ekle(esyaBul(g), duvarBul(g), goru.an);
    this.yaz(this.N);
  }
}
const TABAN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/";
/* ==== ikinci göz (isteğe bağlı): MediaPipe Tasks Vision (Apache-2.0) + EfficientDet-Lite0 (Apache-2.0, m/nesne.tflite) ====
   kutuları goru.kutu olarak verilir; televizyon, yatak, koltuk yakalamayı belirgin artırır (ölçü KILAVUZ'da). Verilmezse esyaBul yalnız etiketle çalışır */
/* ---- işçi: kitaplık ve model burada açılır, sayfa takılmaz ---- */
export const ISCI = `let D, C;
const de = (o) => postMessage(o);
onmessage = async ({ data: m }) => {
  try {
    if (m.kur) {
      const v = await import(m.kur + "vision_bundle.mjs"),
        f = await v.FilesetResolver.forVisionTasks(m.kur + "wasm"),
        r = await fetch(m.model);
      if (!r.ok) throw Error("model " + r.status);
      D = await v.ObjectDetector.createFromOptions(f, {
        baseOptions: { modelAssetBuffer: new Uint8Array(await r.arrayBuffer()), delegate: "CPU" },
        runningMode: "IMAGE", scoreThreshold: 0.35, maxResults: 14, categoryAllowlist: m.tur,
      });
      de({ hazir: 1 });
      return;
    }
    const k = m.kare, w = k.width, h = k.height, W = Math.max(w, Math.round(h / 1.5)), x = (W - w) >> 1, t = performance.now();
    C ||= new OffscreenCanvas(W, h);
    if (C.width !== W || C.height !== h) { C.width = W; C.height = h; }
    const c = C.getContext("2d");
    c.fillStyle = "#808080";
    c.fillRect(0, 0, W, h);
    k.data ? c.putImageData(k, x, 0) : c.drawImage(k, x, 0);
    k.close?.();
    const L = D.detect(C).detections.map((d) => {
      const b = d.boundingBox, q = d.categories[0];
      return { ad: q.categoryName, p: q.score, k: [(b.originX - x) / w, b.originY / h, (b.originX + b.width - x) / w, (b.originY + b.height) / h] };
    });
    de({ L, ms: performance.now() - t });
  } catch (e) {
    de({ yok: String((e && e.message) || e) });
  }
};`;
/* ---- tanıyıcı arayüzü: {bak(kare) -> Promise<[{ad, p, k: [x0, y0, x1, y1] 0..1}] | null>, ms, kapat()}; sınamada yerine sahtesi konur ---- */
export async function taniyiciAc({ sure = 60000 } = {}) {
  const n = navigator,
    b = n.connection;
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof WebAssembly === "undefined") return null;
  if (n.onLine === false || b?.saveData || /2g|3g/.test(b?.effectiveType || "") || (n.deviceMemory || 8) < 3 || (n.hardwareConcurrency || 8) < 4)
    return null;
  let adres, w;
  try {
    adres = URL.createObjectURL(new Blob([ISCI], { type: "text/javascript" }));
    w = new Worker(adres);
  } catch {
    if (adres) URL.revokeObjectURL(adres);
    return null;
  }
  let cevap = null,
    gec = 0; // geç kalan cevap bir sonraki karenin sanılmaz
  const sor = (m, ek, t) =>
      new Promise((r) => {
        const z = setTimeout(() => (gec++, (cevap = null), r(null)), t);
        cevap = (o) => {
          clearTimeout(z);
          cevap = null;
          r(o);
        };
        w.postMessage(m, ek);
      }),
    kapat = () => {
      cevap?.(null);
      w.terminate();
      URL.revokeObjectURL(adres);
    };
  w.onmessage = (e) => (gec ? void gec-- : cevap?.(e.data));
  w.onerror = (e) => {
    e.preventDefault?.();
    cevap?.(null);
  };
  const s = await sor({ kur: TABAN, model: new URL("./m/nesne.tflite", import.meta.url).href, tur: Object.keys(KUTU_AD) }, [], sure);
  if (!s?.hazir) {
    kapat();
    return null;
  }
  const o = {
    ms: 0,
    kapat,
    async bak(kare) {
      const s = await sor({ kare }, kare.data ? [kare.data.buffer] : [kare], 6000);
      if (!s?.L) return null;
      o.ms = o.ms ? o.ms * 0.7 + s.ms * 0.3 : s.ms;
      return s.L;
    },
  };
  return o;
}
/* iki göz bir arada: oda.js'in odaciAc'ı yerine konur, aynı arayüzü verir; sonuca kutu: [...] eklenir.
   ikinci göz birinciden sonra, arkada açılır; açılamazsa, takılırsa ya da yavaşsa sessizce bırakılır ve etiketle sürer */
export async function ikiGozAc(ac, ac2 = taniyiciAc) {
  const a = await ac();
  if (!a?.bak) return a;
  let b = null,
    kapali = false,
    kotu = 0,
    say = 0;
  const birak = () => {
      b?.kapat();
      b = null;
    },
    bak = a.bak.bind(a),
    kapat = a.kapat.bind(a);
  a.kapat = () => {
    kapali = true;
    birak();
    kapat();
  };
  a.bak = async (kare) => {
    // kare birinci gözün işçisine verilince elden gider: önce eşi alınır
    let es = null;
    if (b)
      try {
        es = kare.data ? new ImageData(new Uint8ClampedArray(kare.data), kare.width, kare.height) : await createImageBitmap(kare);
      } catch {}
    const R = await bak(kare);
    // ikinci göz ancak birincisi bu telefonda rahat çalışıyorsa ve oda bir süre izlendiyse yüklenir
    if (R && ++say === 8 && (a.ms || 0) < 1100)
      Promise.resolve()
        .then(ac2)
        .then(
          (m) => (kapali ? m?.kapat() : (b = m)),
          () => {},
        );
    if (!R || !es || !b) {
      es?.close?.();
      return R;
    }
    const L = await b.bak(es);
    if (L) R.kutu = L;
    kotu = !L || b?.ms > 700 ? kotu + 1 : 0;
    if (kotu > 2) birak();
    return R;
  };
  return a;
}
