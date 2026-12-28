// Odayı gören göz: kameranın küçük karesindeki her noktanın ne olduğunu söyler (zemin, duvar, koltuk, masa, televizyon ...).
// Bütün hesap telefonda, ayrı bir işçide yapılır; görüntü hiçbir yere gönderilmez.
// Çalıştırıcı: ONNX Runtime Web (MIT). Model: TensorFlow DeepLab MobileNetV2, ADE20K (Apache-2.0), 151 sınıf 12 öbeğe toplandı, m/oda.onnx
export const SINIF = ["diger", "zemin", "duvar", "koltuk", "yatak", "sandalye", "masa", "dolap", "tv", "insan", "hayvan", "bitki"];
export const ZEMIN = 1,
  DUVAR = 2,
  TV = 8;
export const BOY = 321; // modelin girişi (kare)
// dik karenin girişte kapladığı en (0..1): eğilmeden konur, yanları gri kalır (eğilince koltuk yakalama %75'ten %56'ya düşüyordu); çok uzun kare biraz genişler
export const PAY = "(w, h) => Math.min(1, Math.max(0.68, w / h))";
// çıkışın gri yanları atılır
export const kirp = `(R, p) => {
  if (p >= 1) return R;
  const w = Math.round(R.w * p), o = (R.w - w) >> 1, f = (A, k = 1) => {
    const B = new Uint8Array(w * R.h * k);
    for (let y = 0; y < R.h; y++) B.set(A.subarray((y * R.w + o) * k, (y * R.w + o + w) * k), y * w * k);
    return B;
  };
  return { S: f(R.S), G: f(R.G), w, h: R.h, ...(R.R && { R: f(R.R, 3) }) };
}`;
// modelin gördüğü resimden her etiket noktasının rengi (3x3 ortalama), nesne.js supheli buna bakar
export const renk = `(d, N, w, h) => {
  const R = new Uint8Array(w * h * 3);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 3) {
    const X = Math.round((x * (N - 1)) / (w - 1)), Y = Math.round((y * (N - 1)) / (h - 1)), t = [0, 0, 0];
    let k = 0;
    for (let b = Math.max(0, Y - 1); b <= Math.min(N - 1, Y + 1); b++) for (let a = Math.max(0, X - 1); a <= Math.min(N - 1, X + 1); a++, k++)
      for (let c = 0; c < 3; c++) t[c] += d[(b * N + a) * 4 + c];
    for (let c = 0; c < 3; c++) R[i + c] = t[c] / k;
  }
  return R;
}`;
const TABAN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
// rgba (BOY x BOY) -> modelin girişi
export const giris = `(d, N) => {
  const n = N * N, x = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = d[i * 4 + k] / 127.5 - 1;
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
export const ISCI = `const renk = ${renk}, giris = ${giris}, cikis = ${cikis}, pay = ${PAY}, kirp = ${kirp};
let O, s, C;
const N = ${BOY}, de = (o, t) => postMessage(o, t || []);
onmessage = async ({ data: m }) => {
  try {
    if (m.kur) {
      O = await import(m.kur + "ort.wasm.min.mjs");
      O.env.wasm.wasmPaths = m.kur;
      O.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(3, (navigator.hardwareConcurrency || 4) >> 1) : 1;
      const r = await fetch(m.model);
      if (!r.ok) throw Error("model " + r.status);
      s = await O.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ["wasm"] });
      de({ hazir: 1 });
      return;
    }
    const t = performance.now();
    C ||= new OffscreenCanvas(N, N);
    const c = C.getContext("2d", { willReadFrequently: true });
    let k = m.kare;
    if (k.data) {
      const q = new OffscreenCanvas(k.width, k.height);
      q.getContext("2d").putImageData(k, 0, 0);
      k = q;
    }
    const p = pay(k.width, k.height), W = Math.round(N * p);
    c.fillStyle = "#808080";
    c.fillRect(0, 0, N, N);
    c.drawImage(k, (N - W) >> 1, 0, W, N);
    k.close?.();
    const d = c.getImageData(0, 0, N, N).data, x = new O.Tensor("float32", giris(d, N), [1, 3, N, N]),
      y = (await s.run({ [s.inputNames[0]]: x }))[s.outputNames[0]],
      R = kirp({ ...cikis(y.data, y.dims[1], y.dims[3], y.dims[2]), R: renk(d, N, y.dims[3], y.dims[2]) }, p);
    de({ R, ms: performance.now() - t }, [R.S.buffer, R.G.buffer, R.R.buffer]);
  } catch (e) {
    de({ yok: String((e && e.message) || e) });
  }
};`;
/* ---- {bak(kare) -> Promise<{S, G, w, h} | null>, ms, kapat()}; açılamazsa {yok: "neden"} döner ----
   kare: ImageBitmap ya da ImageData, her boyda olabilir; S ve G karenin bütününü kaplar (satır satır, üstten) */
export async function odaciAc({ sure = 90000 } = {}) {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof WebAssembly === "undefined") return { yok: "destek" };
  let adres, w;
  try {
    adres = URL.createObjectURL(new Blob([ISCI], { type: "text/javascript" }));
    w = new Worker(adres);
  } catch (e) {
    if (adres) URL.revokeObjectURL(adres);
    return { yok: String(e?.message || e) };
  }
  let cevap = null;
  const sor = (m, ek, t) =>
      new Promise((r) => {
        const z = setTimeout(() => cevap?.({ yok: "süre" }), t);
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
  w.onmessage = (e) => cevap?.(e.data);
  w.onerror = (e) => {
    e.preventDefault?.();
    cevap?.({ yok: String(e.message || "işçi") });
  };
  const s = await sor({ kur: TABAN, model: new URL("./m/oda.onnx", import.meta.url).href }, [], sure);
  if (!s?.hazir) {
    kapat();
    return { yok: s?.yok || "açılmadı" };
  }
  const o = {
    ms: 0,
    kapat,
    async bak(kare) {
      const s = await sor({ kare }, kare.data ? [kare.data.buffer] : [kare], 9000);
      if (!s?.R) {
        o.hata = s?.yok;
        return null;
      }
      o.ms = o.ms ? o.ms * 0.7 + s.ms * 0.3 : s.ms;
      return s.R;
    },
  };
  return o;
}
