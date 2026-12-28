// Odadaki eşyayı tanıma: kameranın küçük karesinde koltuk, masa, televizyon, insan bulunur ve odadaki yerine çevrilir.
// Bütün hesap telefonda, ayrı bir işçide yapılır; görüntü hiçbir yere gönderilmez. Yüklenemezse ya da telefon yavaşsa sessizce kapanır.
// Tanıyıcı: MediaPipe Tasks Vision (Apache-2.0), model: EfficientDet-Lite0 (Apache-2.0, m/nesne.tflite)
const { min, max, abs, hypot, sin, cos, atan2, sqrt, PI, round } = Math;
const TABAN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/";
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
  let cevap = null;
  const sor = (m, ek, t) =>
      new Promise((r) => {
        const z = setTimeout(() => r(null), t);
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
  w.onmessage = (e) => cevap?.(e.data);
  w.onerror = (e) => {
    e.preventDefault?.();
    cevap?.(null);
  };
  const s = await sor({ kur: TABAN, model: new URL("./m/nesne.tflite", import.meta.url).href, tur: Object.keys(TUR) }, [], sure);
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
/* ---- eşya türleri: tipik ölçüler (metre). en: genişlik, der: derinlik, boy: yükseklik aralığı; grup: birbirine karışabilen türler ----
   r: yuvarlak ayak izi (genişliğe göre), ust: üstü masa gibi, oynar: canlı, yerini çabuk değiştirir */
export const TUR = {
  couch: { en: [0.8, 3], der: 0.88, boy: [0.6, 1.1], grup: 1 },
  bed: { en: [0.9, 2.2], der: 1.9, boy: [0.35, 1.1], grup: 1 },
  chair: { en: [0.4, 0.95], der: 0.5, boy: [0.7, 1.15], grup: 1, kucuk: 1 },
  bench: { en: [0.6, 1.8], der: 0.4, boy: [0.35, 0.9], grup: 1 },
  "dining table": { en: [0.6, 2.4], der: 0.85, boy: [0.35, 0.85], grup: 2 },
  refrigerator: { en: [0.5, 1], der: 0.68, boy: [0.8, 2], grup: 3 },
  oven: { en: [0.5, 0.8], der: 0.6, boy: [0.7, 1.2], grup: 3 },
  toilet: { en: [0.35, 0.5], der: 0.65, boy: [0.4, 0.9], grup: 4, kucuk: 1 },
  "potted plant": { en: [0.2, 0.8], der: 0.3, boy: [0.25, 1.9], grup: 5, kucuk: 1, yuv: 0.32 },
  suitcase: { en: [0.3, 0.6], der: 0.28, boy: [0.4, 0.8], grup: 6, kucuk: 1 },
  backpack: { en: [0.25, 0.45], der: 0.25, boy: [0.3, 0.55], grup: 6, kucuk: 1 },
  person: { en: [0.25, 0.8], der: 0.4, boy: [0.55, 2], grup: 7, kucuk: 1, yuv: 0.5, oynar: 1 },
  cat: { en: [0.2, 0.6], der: 0.3, boy: [0.15, 0.5], grup: 8, kucuk: 1, yuv: 0.5, oynar: 1 },
  dog: { en: [0.25, 1], der: 0.4, boy: [0.2, 0.9], grup: 8, kucuk: 1, yuv: 0.4, oynar: 1 },
  tv: { en: [0.45, 2], der: 0.1, boy: [0.3, 1.2], grup: 9 },
};
const sik = (v, a, b) => max(a, min(b, v)),
  orta = (L) => [...L].sort((a, b) => a - b)[L.length >> 1],
  sar = (a) => atan2(sin(a), cos(a));
/* ---- kutudan odaya: kutunun altı zemine değer; varsa derinlik ya da görülen zeminin bittiği yer ön yüzü verir ----
   K: {goz: {x,y,z}, isin(u, v) -> birim yön, zemin, der(u, v) -> [x,y,z] | null, maske: {K,w,h} | null}
   dönüş: {ad, x, z, yon (odaya bakan yön), en, der, boy, kesik} ya da null; televizyonda y: üst kenarın yerden yüksekliği */
export function yerBul(d, K) {
  const T = TUR[d.ad],
    { goz, isin, zemin, der, maske } = K;
  if (!T) return null;
  const [u0, v0, u1, v1] = d.k.map((v) => sik(v, 0, 1)),
    uo = (u0 + u1) / 2,
    solK = u0 < 0.015,
    sagK = u1 > 0.985,
    ustK = v0 < 0.015,
    altK = v1 > 0.985,
    kesik = solK || sagK;
  if (u1 - u0 < 0.05 || v1 - v0 < 0.03) return null;
  const yatay = (u, v) => {
      const q = isin(u, v),
        t = hypot(q.x, q.z) || 1e-6;
      return { x: q.x / t, z: q.z / t, eg: q.y / t };
    },
    yere = (u, v) => {
      const q = yatay(u, v);
      if (q.eg > -0.09) return null;
      const t = (zemin - goz.y) / q.eg;
      return t < 6 ? [goz.x + q.x * t, goz.z + q.z * t, t] : null;
    },
    uz = (p) => hypot(p[0] - goz.x, p[1] - goz.z),
    // kutunun sol ve sağ kenarından geçen bakış, ön yüzün doğrusunu nerede keser
    kes = (u, v, p, a) => {
      const q = yatay(u, v),
        n = q.x * sin(a) + q.z * cos(a);
      if (abs(n) < 0.15) return null;
      const t = ((p[0] - goz.x) * sin(a) + (p[1] - goz.z) * cos(a)) / n;
      return t > 0.2 && t < 7 ? (goz.x + q.x * t - p[0]) * cos(a) - (goz.z + q.z * t - p[1]) * sin(a) : null;
    };
  /* televizyon: yerde durmaz */
  if (d.ad === "tv") {
    if (ustK || kesik) return null;
    const M = yatay(uo, v0),
      ac = Math.acos(sik(yatay(u0, (v0 + v1) / 2).x * yatay(u1, (v0 + v1) / 2).x + yatay(u0, (v0 + v1) / 2).z * yatay(u1, (v0 + v1) / 2).z, -1, 1)),
      a = atan2(-M.x, -M.z);
    let r = null,
      yon = a;
    if (der) {
      const L = [];
      for (const u of [0.15, 0.35, 0.65, 0.85]) {
        const p = der(u0 + (u1 - u0) * u, (v0 + v1) / 2);
        if (p) L.push([p[0], p[2]]);
      }
      if (L.length < 2) return null;
      const f = L[0],
        s = L.at(-1),
        c = atan2(-(s[1] - f[1]), s[0] - f[0]),
        b = abs(sar(c - a)) < PI / 2 ? c : c + PI;
      if (abs(sar(b - a)) < 1.1) yon = sar(b);
      r = orta(L.map(uz));
    } else {
      // eni bilinmez: yaygın boydaki bir televizyon sayılır; altındaki dolabın dibi görünüyorsa uzaklık ondan bulunur
      r = 1.05 / 2 / Math.tan(ac / 2);
      if (maske) {
        const L = [];
        for (let i = 1; i < 8; i++) {
          const v = dip(maske, u0 + ((u1 - u0) * i) / 8, 1, v1),
            p = v != null && yere(uo, v);
          if (p) L.push(p[2] + 0.2);
        }
        if (L.length > 3) {
          const q = orta(L),
            e = 2 * q * Math.tan(ac / 2);
          if (e > 0.6 && e < 1.75) r = q;
        }
      }
    }
    const en = 2 * r * Math.tan(ac / 2),
      y = goz.y + M.eg * r - zemin;
    if (r < 0.8 || r > 5 || en < T.en[0] || en > T.en[1] || y < 0.4 || y > 2.3) return null;
    return { ad: d.ad, x: goz.x + M.x * r, z: goz.z + M.z * r, yon, en, der: 0.1, boy: y, y, r };
  }
  /* ön yüzün noktaları */
  let P = [];
  const N = T.kucuk ? 7 : 12;
  if (der) {
    for (let i = 0; i < N; i++) {
      const u = u0 + ((u1 - u0) * (i + 0.5)) / N;
      let e = null;
      for (const v of [0.5, 0.65, 0.8, 0.92]) {
        const p = der(u, v0 + (v1 - v0) * v);
        if (!p || p[1] - zemin < 0.07 + 0.02 * uz([p[0], p[2]])) continue;
        const q = [p[0], p[2]];
        if (!e || uz(q) < uz(e)) e = q;
      }
      if (e) P.push(e);
    }
    if (P.length < N * 0.4) return null;
    const m = orta(P.map(uz));
    if (T.kucuk) {
      // öndekine değil kendisine ait noktalar: ortadakiler
      P = P.filter((p) => abs(uz(p) - m) < 0.45);
    }
    // bir şeyin üstünde duran küçük eşya engel değildir (altındaki ölçülür)
    if (T.kucuk && !altK) {
      const L = [0.04, 0.1, 0.16].map((q) => der(uo, v1 - (v1 - v0) * q)).filter((p) => p && uz([p[0], p[2]]) < m + 0.4);
      if (L.length && min(...L.map((p) => p[1])) - zemin > 0.28) return null;
    }
  } else {
    if (maske) {
      let bos = 0;
      for (let i = 0; i < N; i++) {
        const u = u0 + ((u1 - u0) * (i + 0.5)) / N,
          v = dip(maske, u, min(0.995, v1 + 0.05), v0 + (v1 - v0) * 0.45),
          p = v != null && yere(u, v);
        if (!p) continue;
        bos++;
        if (p[2] > 0.5) P.push(p);
      }
      // altında zemin görünmüyorsa: masadaki çiçek, koltukta oturan kişi
      if (T.kucuk && (altK || bos < N * 0.3)) return null;
    }
    if (P.length < max(3, N * 0.4)) {
      if (altK) return null;
      P = [];
      for (let i = 0; i <= 6; i++) {
        const p = yere(u0 + ((u1 - u0) * i) / 6, v1);
        if (p) P.push(p);
      }
      if (P.length < 4) return null;
    }
  }
  const O = yatay(uo, v1 - (v1 - v0) * 0.3),
    bak = atan2(-O.x, -O.z);
  let yon = bak,
    kose = [null, null], // köşesi görünen uçlar
    yan = 0, // yan yüzün görünen boyu
    p0 = [orta(P.map((p) => p[0])), orta(P.map((p) => p[1]))];
  if (T.kucuk) {
    const m = max(0.4, der ? orta(P.map(uz)) : min(orta(P.map(uz)), min(...P.map(uz)) + 0.2));
    p0 = [goz.x + O.x * m, goz.z + O.z * m];
  } else {
    // en çok noktanın üstünde durduğu doğru: eşyanın odaya bakan yüzü
    let iyi = null;
    const tol = 0.04 + 0.012 * uz(p0);
    for (let i = 0; i < P.length; i++)
      for (let j = i + 2; j < P.length; j++) {
        const dx = P[j][0] - P[i][0],
          dz = P[j][1] - P[i][1],
          L = hypot(dx, dz);
        if (L < 0.2) continue;
        const nx = -dz / L,
          nz = dx / L,
          s = P.filter((p) => abs((p[0] - P[i][0]) * nx + (p[1] - P[i][1]) * nz) < tol);
        if (!iyi || s.length > iyi.s.length + 0.5 || (s.length === iyi.s.length && L > iyi.L)) iyi = { s, L, nx, nz, p: P[i] };
      }
    if (iyi && iyi.s.length >= max(3, P.length * 0.45)) {
      let a = atan2(iyi.nx, iyi.nz);
      if (abs(sar(a - bak)) > PI / 2) a = sar(a + PI);
      if (abs(sar(a - bak)) < 1.15) {
        yon = a;
        p0 = [orta(iyi.s.map((p) => p[0])), orta(iyi.s.map((p) => p[1]))];
        const s = orta(iyi.s.map((p) => (p[0] - p0[0]) * sin(a) + (p[1] - p0[1]) * cos(a)));
        p0 = [p0[0] + sin(a) * s, p0[1] + cos(a) * s];
        // yan yüzü de görünüyorsa ön yüz köşede biter: oradan ötedeki noktalar doğrunun arkasına kaçar
        const E = (p) => (p[0] - p0[0]) * cos(a) - (p[1] - p0[1]) * sin(a),
          A = (p) => -(p[0] - p0[0]) * sin(a) - (p[1] - p0[1]) * cos(a),
          t = iyi.s.map(E),
          ar = (max(...t) - min(...t)) / max(1, t.length - 1);
        for (const [i, u, y] of [
          [0, min(...t), -1],
          [1, max(...t), 1],
        ]) {
          const D = P.filter((p) => (E(p) - u) * y > -0.02 && A(p) > tol);
          if (D.length < 2) continue;
          kose[i] = u + (y * ar) / 2;
          yan = max(yan, ...D.map(A));
        }
      }
    }
  }
  /* genişlik: kutunun yanlarından */
  const vy = v1 - (v1 - v0) * 0.25,
    s0 = kes(u0, vy, p0, yon),
    s1 = kes(u1, vy, p0, yon);
  if (s0 == null || s1 == null) return null;
  let a = min(s0, s1),
    b = max(s0, s1);
  if (kose[0] != null) a = max(a, kose[0]);
  if (kose[1] != null) b = min(b, kose[1]);
  if (b - a < 0.15) return null;
  const ham = b - a,
    kA = kose[0] == null && (s0 < s1 ? solK : sagK),
    kB = kose[1] == null && (s0 < s1 ? sagK : solK);
  if (ham < T.en[0] * 0.45 && !kesik) return null; // oyuncak ya da resim
  if (ham > T.en[1] * 1.7) return null;
  let en = sik(ham, T.en[0], T.en[1]),
    m = (a + b) / 2;
  if (kA !== kB && en > ham) m += (kB ? 1 : -1) * (en - ham) * 0.5; // görünmeyen yana doğru uzar
  let dr = T.yuv ? en * T.yuv * 2 : T.kucuk ? max(T.der, en * 0.8) : sik(yan, T.der, T.der * 1.7);
  if (T.yuv) dr = en = sik(dr, 0.22, d.ad === "person" ? 0.6 : 0.8);
  const x = p0[0] + cos(yon) * m - sin(yon) * dr * 0.5,
    z = p0[1] - sin(yon) * m - cos(yon) * dr * 0.5,
    r = hypot(x - goz.x, z - goz.z),
    ust = goz.y + yatay(uo, v0).eg * (r - dr * 0.1) - zemin;
  if (!ustK && (ust < T.boy[0] * 0.4 || ust > T.boy[1] * 2)) return null;
  if (uz(p0) < 0.45 || uz(p0) > 5) return null;
  return {
    ad: d.ad,
    x,
    z,
    yon,
    en,
    der: dr,
    boy: ustK ? T.boy[1] : sik(ust, T.boy[0], T.boy[1]),
    kesik,
    r,
    uc: [a, b, kA, kB],
    on: p0,
  };
}
// u sütununda alttan yukarı zeminin bittiği yer (0..1); a: başlangıç, b: en yukarı
function dip(M, u, a, b) {
  const x = min(M.w - 1, max(0, Math.floor(u * M.w)));
  let y = min(M.h - 1, Math.floor(a * M.h)),
    son = null;
  const y1 = Math.floor(b * M.h);
  for (let bos = 0; y >= y1 && (bos < 3 || son == null); y--) {
    if (M.K[y * M.w + x]) ((son = y), (bos = 0));
    else if (++bos > M.h * 0.12 && son == null) return null;
  }
  return son == null || son <= y1 + 1 ? null : son / M.h;
}
/* ---- görülenlerin belleği: birkaç karede doğrulanan eşya haritaya girer, görünmesi gerekirken görünmeyen yavaşça silinir ---- */
const ESIK = 2.6,
  EN = 7;
export class Nesneler {
  constructor({ kayar = false } = {}) {
    this.L = [];
    this.kayar = kayar; // ölçemeyen telefonda yerler zamanla kayar: uzun süre görülmeyen eşya unutulur
    this.surum = 0;
  }
  // G: görülen kutular; K: yerBul'daki kare (ayrıca ekran(x, y, z) -> [u, v] | null); an: saniye
  ekle(G, K, an) {
    const Y = [],
      Z = [];
    for (const d of G) {
      if (d.p < 0.4) continue;
      const q = yerBul(d, K);
      q ? Y.push({ ...q, p: d.p, k: d.k }) : TUR[d.ad] && Z.push(d);
    }
    // aynı yerde iki ad (koltuk ve yatak): güçlü olan kalır
    Y.sort((a, b) => b.p - a.p);
    const S = [];
    for (const q of Y) if (!S.some((s) => TUR[s.ad].grup === TUR[q.ad].grup && hypot(s.x - q.x, s.z - q.z) < (s.en + q.en) * 0.3)) S.push(q);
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
        if (!n.gor && TUR[n.ad].grup === T.grup && u < max(iu, n.en * 0.45) && (!iyi || u < iyi[1])) iyi = [n, u];
      }
      if (!iyi) {
        this.L.push({ ...q, guv: q.p * 1.4, n: 1, gor: 1, an, oy: { [q.ad]: q.p }, var: false });
        continue;
      }
      const n = iyi[0],
        s = T.oynar ? 0.6 : max(0.12, 1 / (n.n + 1));
      n.gor = 1;
      n.n++;
      n.an = an;
      n.guv = min(EN, n.guv + q.p * 1.4);
      n.oy[q.ad] = (n.oy[q.ad] || 0) + q.p;
      for (const a in n.oy) if (n.oy[a] > (n.oy[n.ad] || 0)) n.ad = a;
      n.yon = sar(n.yon + sar(q.yon - n.yon) * s);
      if (T.kucuk || !q.uc) {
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
      // ekranın içinde, yakında ve bulunmadı: güveni azalır
      if (e && e[0] > 0.18 && e[0] < 0.82 && e[1] > 0.12 && e[1] < 0.88 && hypot(n.x - K.goz.x, n.z - K.goz.z) < 4) n.guv -= T.oynar ? 1.8 : 0.75;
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
            hypot(
              max(0, abs((n.x - o.x) * cos(o.yon) - (n.z - o.z) * sin(o.yon)) - o.en / 2),
              max(0, abs((n.x - o.x) * sin(o.yon) + (n.z - o.z) * cos(o.yon)) - o.der / 2),
            ) < 0.2,
        ),
    );
    for (const n of this.L) {
      const v = n.var ? n.guv > 1 : n.guv >= (TUR[n.ad].oynar ? 1.7 : ESIK) && n.n >= (TUR[n.ad].oynar ? 2 : 3);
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
}
/* ---- bekçi: tanıyıcıyı oda açıkken yavaşça çalıştırır ----
   kare(): {goruntu, K} ya da null (o an uygun değil); isle(nesneler): sonuç haritaya yazılır */
export class Bekci {
  constructor({ ac = taniyiciAc, kare, isle, kayar }) {
    Object.assign(this, { ac, kare, isle });
    this.N = new Nesneler({ kayar });
    this.t = 3; // önce hayvan yerleşsin
    this.ara = 1.3;
    this.durum = "bekle";
  }
  guncelle(dt, an) {
    if (this.durum === "kapali" || (this.t -= dt) > 0 || this.mesgul) return;
    this.mesgul = true;
    this.adim(an)
      .catch(() => this.kapat())
      .finally(() => {
        this.mesgul = false;
      });
  }
  async adim(an) {
    if (this.durum === "bekle") {
      const m = await this.ac();
      if (this.durum === "kapali") return m?.kapat();
      if (!m) return this.kapat();
      this.m = m;
      this.durum = "acik";
      this.t = 0.2;
      return;
    }
    const f = await this.kare();
    if (!f || this.durum !== "acik") {
      this.t = 0.3;
      return;
    }
    const N = this.N,
      L = await this.m.bak(f.goruntu);
    if (this.durum !== "acik" || N !== this.N) return;
    if (!L) {
      if (++this.hata > 2) this.kapat();
      this.t = 3;
      return;
    }
    this.hata = 0;
    // yavaş telefon daha seyrek bakar; çok yavaşsa bırakır
    const ms = this.m.ms || 0;
    this.ara = sik(ms / 220, 1.3, 5);
    this.agir = ms > 1800 ? (this.agir || 0) + 1 : 0;
    if (this.agir > 2) return this.kapat();
    this.t = this.ara;
    this.N.ekle(L, f.K, an);
    this.isle(this.N);
  }
  hata = 0;
  kapat() {
    this.durum = "kapali";
    this.m?.kapat();
    this.m = null;
  }
}
