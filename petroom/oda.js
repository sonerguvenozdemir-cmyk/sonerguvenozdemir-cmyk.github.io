// Odayı gören göz: kameranın küçük karesindeki her noktanın ne olduğunu söyler (zemin, duvar, koltuk, masa, televizyon ...).
// Bütün hesap telefonda, ayrı bir işçide yapılır; görüntü hiçbir yere gönderilmez.
// Çalıştırıcı: ONNX Runtime Web (MIT). Model: TensorFlow DeepLab MobileNetV2, ADE20K (Apache-2.0), 151 sınıf 12 öbeğe toplandı (olasılıkları toplanarak), girişi her boyda, m/oda.onnx
export const SINIF = ["diger", "zemin", "duvar", "koltuk", "yatak", "sandalye", "masa", "dolap", "tv", "insan", "hayvan", "bitki"];
export const ZEMIN = 1,
  DUVAR = 2,
  TV = 8;
/* modelin girişi karenin kendi biçimindedir (dik karede 257x337; yan ya da kırpılmış karede başka): kare ne ezilir ne boş pay konur.
   alan sabittir, süre değişmez; boylar 16'nın katı + 1. aynı boydaki kareye yine aynı boyu verir */
export const boyut = (w, h) => {
  const r = Math.min(1.8, Math.max(0.5, w / h)),
    f = (v) => Math.round((v - 1) / 16) * 16 + 1;
  return [f(Math.sqrt(86609 * r)), f(Math.sqrt(86609 / r))];
};
// modelin gördüğü resimden her etiket noktasının rengi (3x3 ortalama), nesne.js supheli buna bakar
export const renk = `(d, W, H, w, h) => {
  const R = new Uint8Array(w * h * 3);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 3) {
    const X = Math.round((x * (W - 1)) / (w - 1)), Y = Math.round((y * (H - 1)) / (h - 1)), t = [0, 0, 0];
    let k = 0;
    for (let b = Math.max(0, Y - 1); b <= Math.min(H - 1, Y + 1); b++) for (let a = Math.max(0, X - 1); a <= Math.min(W - 1, X + 1); a++, k++)
      for (let c = 0; c < 3; c++) t[c] += d[(b * W + a) * 4 + c];
    for (let c = 0; c < 3; c++) R[i + c] = t[c] / k;
  }
  return R;
}`;
const TABAN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
// büyük dosyalar (kitaplık 11 MB, model 3 MB) bir kez iner, telefonda kalır. Model ya da kitaplık değişirse adı da değişmeli
const DEPO = "petroom-goz-4";
// (adres, ne kadar indi, öncelik) -> ArrayBuffer; önce telefonda saklanana bakılır
export const al = `async (u, ilerle, oncelik) => {
  let D = null;
  try { D = await caches.open("${DEPO}"); const c = await D.match(u); if (c) { const b = await c.arrayBuffer(); if (b.byteLength > 1e5) { ilerle?.(b.byteLength); return b; } } } catch {}
  const r = await fetch(u, { priority: oncelik || "high", cache: /onnx$/.test(u) ? "no-cache" : "default" });
  if (!r.ok) throw Error("indirme " + r.status);
  const L = [];
  let n = 0, b;
  if (r.body?.getReader) {
    const k = r.body.getReader();
    for (;;) { const { done, value } = await k.read(); if (done) break; L.push(value); n += value.length; ilerle?.(n); }
    b = await new Blob(L).arrayBuffer();
  } else b = await r.arrayBuffer();
  D?.put(u, new Response(b)).catch(() => {}); // saklama beklenmez: telefonda yazmak indirmekten uzun sürebilir
  return b;
}`;
// rgba (W x H) -> modelin girişi
// loş ya da sarı ışıklı kare önce gündüz gibi aydınlatılır (model gündüz fotoğraflarıyla eğitildi); aydınlık kareye dokunulmaz. Yanlardaki tam gri boşluk sayılmaz
export const giris = `(d, W, H) => {
  const n = W * H, x = new Float32Array(n * 3), o = [0, 0, 0], bos = (j) => d[j] === 128 && d[j + 1] === 128 && d[j + 2] === 128;
  let s = 1;
  for (let i = 0; i < n; i += 5) if (!bos(i * 4)) { s++; for (let k = 0; k < 3; k++) o[k] += d[i * 4 + k]; }
  const l = (o[0] + o[1] + o[2]) / 3 / s + 1, q = Math.min(1, Math.max(0, (92 - l) / 30)), g = 1 + q * (Math.min(3, 112 / l) - 1), T = [];
  for (let k = 0; k < 3; k++) {
    const e = g * (1 + q * (Math.min(1.7, Math.max(0.75, l / (o[k] / s + 1))) - 1) * 0.8), t = new Float32Array(256);
    for (let v = 0; v < 256; v++) { const c = (v * e) / 255; t[v] = 2 * (c > 0.8 ? 0.8 + (0.2 * (c - 0.8)) / (c - 0.6) : c) - 1; }
    T.push(q ? t : null);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const j = i * 4 + k, X = i % W;
    if (!q || bos(i * 4)) { x[k * n + i] = d[j] / 127.5 - 1; continue; }
    // karanlığın gürültüsü komşularla yumuşar
    let t = 0, w = 0;
    for (let c = -1; c < 2; c++) for (let a = -1; a < 2; a++) {
      const z = i + c * W + a;
      if (z < 0 || z >= n || X + a < 0 || X + a >= W || bos(z * 4)) continue;
      const g = (c ? 1 : 2) * (a ? 1 : 2);
      t += d[z * 4 + k] * g;
      w += g;
    }
    x[k * n + i] = T[k][Math.round(t / w)];
  }
  return x;
}`;
// modelin çıkışı (C x h x w) -> {S: sınıf, G: güven 0..255}
export const cikis = `(y, C, w, h) => {
  const n = w * h, S = new Uint8Array(n), G = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let a = 0, m = -1e9, t = 0;
    for (let c = 0; c < C; c++) { const v = y[c * n + i]; if (v > m) (m = v), (a = c); }
    for (let c = 0; c < C; c++) t += Math.exp(y[c * n + i] - m);
    S[i] = a;
    G[i] = Math.round(255 / t);
  }
  return { S, G, w, h };
}`;
export const ISCI = `const renk = ${renk}, giris = ${giris}, cikis = ${cikis}, boyut = ${boyut}, al = ${al};
let O, s, C;
const de = (o, t) => postMessage(o, t || []);
onmessage = async ({ data: m }) => {
  try {
    if (m.kur) {
      O = await import(m.kur + "ort.wasm.min.mjs");
      O.env.wasm.wasmPaths = m.kur;
      O.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(3, (navigator.hardwareConcurrency || 4) >> 1) : 1;
      // ikisi birlikte iner, ne kadarının indiği söylenir
      const I = [0, 0], yol = (i) => (n) => { I[i] = n; de({ yol: Math.min(1, (I[0] + I[1]) / m.boy) }); },
        [k, r] = await Promise.all([al(m.kur + m.wasm, yol(0)), al(m.model, yol(1))]);
      O.env.wasm.wasmBinary = k;
      s = await O.InferenceSession.create(new Uint8Array(r), { executionProviders: ["wasm"] });
      de({ hazir: 1 });
      return;
    }
    const t = performance.now();
    const [W, H] = boyut(m.kare.width, m.kare.height);
    if (!C || C.width !== W || C.height !== H) C = new OffscreenCanvas(W, H);
    const c = C.getContext("2d", { willReadFrequently: true });
    let k = m.kare;
    if (k.data) {
      const q = new OffscreenCanvas(k.width, k.height);
      q.getContext("2d").putImageData(k, 0, 0);
      k = q;
    }
    c.drawImage(k, 0, 0, W, H);
    k.close?.();
    const d = c.getImageData(0, 0, W, H).data, x = new O.Tensor("float32", giris(d, W, H), [1, 3, H, W]),
      y = (await s.run({ [s.inputNames[0]]: x }))[s.outputNames[0]],
      R = { ...cikis(y.data, y.dims[1], y.dims[3], y.dims[2]), R: renk(d, W, H, y.dims[3], y.dims[2]) };
    de({ R, ms: performance.now() - t }, [R.S.buffer, R.G.buffer, R.R.buffer]);
  } catch (e) {
    de({ yok: String((e && e.message) || e) });
  }
};`;
const KITAP = "ort-wasm-simd-threaded.wasm",
  TOPLAM = 14e6, // ikisinin aşağı yukarı boyu (bayt)
  modelAd = () => new URL("./m/oda.onnx", import.meta.url).href;
/* -- sayfa boşken büyük dosyalar sessizce indirilir: oda ilk açıldığında göz hemen hazır olsun. Veri tasarrufunda, yavaş ya da ücretli ağda yapılmaz -- */
let isinan = null,
  isiYol = null;
export function odaIsit() {
  const n = navigator,
    b = n.connection || {};
  if (isinan || typeof caches === "undefined" || typeof OffscreenCanvas === "undefined" || typeof WebAssembly === "undefined") return isinan;
  if (n.onLine === false || b.saveData || b.type === "cellular" || /2g|3g/.test(b.effectiveType || "")) return null;
  const f = (0, eval)(al),
    I = [0, 0],
    yol = (i) => (n) => {
      I[i] = n;
      isiYol?.(min1((I[0] + I[1]) / TOPLAM));
    };
  return (isinan = (async () => {
    await f(modelAd(), yol(1), "low");
    await f(TABAN + KITAP, yol(0), "low");
    for (const a of ["ort.wasm.min.mjs", KITAP.replace(/wasm$/, "mjs")]) await fetch(TABAN + a, { priority: "low" }).then((r) => r.arrayBuffer());
  })()
    .catch(() => {})
    .finally(() => (isinan = null)));
}
const min1 = (v) => Math.min(1, v);
/* ---- {bak(kare) -> Promise<{S, G, w, h} | null>, ms, kapat()}; açılamazsa {yok: "neden"} döner ----
   kare: ImageBitmap ya da ImageData, her boyda olabilir; S ve G karenin bütününü kaplar (satır satır, üstten) */
export async function odaciAc({ sure = 45000, ilerle } = {}) {
  // sure: bu kadar hiç ilerleme olmazsa vazgeçilir (yavaş ağda indirme uzun sürebilir)
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof WebAssembly === "undefined") return { yok: "destek" };
  let adres, w;
  if (isinan) {
    // sayfa boşken başlayan indirme sürüyorsa ikinci kez indirilmez, bitmesi beklenir
    isiYol = ilerle;
    await Promise.race([isinan, new Promise((r) => setTimeout(r, sure))]);
    isiYol = null;
  }
  try {
    adres = URL.createObjectURL(new Blob([ISCI], { type: "text/javascript" }));
    w = new Worker(adres);
  } catch (e) {
    if (adres) URL.revokeObjectURL(adres);
    return { yok: String(e?.message || e) };
  }
  let cevap = null,
    uzat = null,
    gec = 0; // süresi dolmuş ama işçide hâlâ süren sorular: sırayla gelen geç cevapları atılır, yoksa bir önceki karenin etiketi yeni karenin sanılır
  const sor = (m, ek, t) =>
      new Promise((r) => {
        let z = 0;
        (uzat = () => {
          clearTimeout(z);
          z = setTimeout(() => (gec++, cevap?.({ yok: "süre" })), t);
        })();
        cevap = (o) => {
          clearTimeout(z);
          cevap = null;
          r(o);
        };
        w.postMessage(m, ek);
      }),
    kapat = () => {
      cevap?.({ yok: "kapandı" });
      w.terminate();
      URL.revokeObjectURL(adres);
    };
  w.onmessage = (e) => {
    if (e.data.yol == null) return gec ? void gec-- : cevap?.(e.data);
    uzat?.();
    ilerle?.(e.data.yol);
  };
  w.onerror = (e) => {
    e.preventDefault?.();
    cevap?.({ yok: String(e.message || "işçi") });
  };
  const s = await sor({ kur: TABAN, wasm: KITAP, boy: TOPLAM, model: modelAd() }, [], sure);
  if (!s?.hazir) {
    kapat();
    return { yok: s?.yok || "açılmadı" };
  }
  const o = {
    ms: 0,
    kapat,
    async bak(kare) {
      const s = await sor({ kare }, kare.data ? [kare.data.buffer] : [kare], 20000); // ilk kare (wasm derlenirken) yavaş telefonda 10 saniyeyi geçebilir
      if (!s?.R) {
        o.hata = s?.yok;
        return null;
      }
      o.hata = null;
      o.ms = o.ms ? o.ms * 0.7 + s.ms * 0.3 : s.ms;
      return s.R;
    },
  };
  return o;
}
