// Gerçek üç boyutlu hayvan: her yanı modellenmiş iskeletli gövde. Ayaklar yere basınca orada kalır,
// bacaklar eklemlerinden bükülür; boyun, kulak, kuyruk, çene ayrı oynar. Tarayıcıda da Node'da da çalışır.
import * as T from "three";
import { Kus, KUS_HAREKET } from "./kus.js";
import { gorunum, kartIsigi } from "./gorunum.js";
import { DINAMIK, sinirla } from "./dinamik.js";
const { sin, cos, abs, min, max, PI, hypot, sqrt, sign, floor } = Math,
  D = PI / 180,
  TAU = 2 * PI;
export const yum = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const dal = (x) => sin(TAU * x),
  kes = (x) => x - floor(x),
  sar = (a) => Math.atan2(sin(a), cos(a));
export const yakla = (x, y, hiz, dt) => x + (y - x) * (1 - Math.exp(-hiz * dt));
// zaman çizelgesi: ara(u, 0,0, .3,1, 1,0) — noktalar arasında yumuşak geçer
export const ara = (u, ...q) => {
  if (u <= q[0]) return q[1];
  for (let i = 2; i < q.length; i += 2) if (u <= q[i]) return q[i - 1] + (q[i + 1] - q[i - 1]) * yum(q[i - 2], q[i], u);
  return q.at(-1);
};
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1);

/* ---- hayvanlar: boy metre (odaya sığsın diye büyükler küçük), on: modelin baktığı yön, bacak: kalçadan ayağa eklemler ----
   bacak sırası: sol ön, sağ ön, sol arka, sağ arka; k: ara eklemlerin bükülme yönü (+ ayak geri, - ayak ileri) */
const LR = (f) => [f("L"), f("R")],
  ken = (o, a, ko = [1], ka = [1, -1]) => [...LR((s) => ({ e: o(s), k: ko })), ...LR((s) => ({ e: a(s), k: ka }))];
const bx = (n) => `Bone0${n}_`;
export const AYAR = {
  kopek: {
    on3: 0,
    arka3: 0,
    oturur: 1,
    sakin: 1,
    arkaYon: [1, 1, -1],
    uykuBoy: [56, -54, 0],
    kasi: [0.16, 0.35, 0.15, 0.2],
    goz: { morf: 1, nefes: 0 },
    yeP: { b: [70, 10, 0], bas: -50, ei: 12, y: -0.14, sure: 1.2 },
    boy: 0.64,
    on: 0,
    bacak: ken(
      (s) => [`FrontUpperLeg${s}`, `FrontLowerLeg${s}`, `IKFrontLeg${s}`, `FF${s}_`],
      (s) => [`BackLeg${s}`, `BackUpperLeg${s}`, `BackLowerLeg${s}`, `IKBackLeg${s}`, `FFB${s}_`],
      [-1],
    ),
    boyun: ["Neck1", "Neck2", "Neck3"],
    bas: "Head",
    cene: "Neck3001",
    ceneEk: ["Neck3002"],
    ceneDur: -12,
    kulak: ["Ear1L", "Ear1R"],
    kuyruk: ["Tail1", "Tail2", "Tail3", "Tail4", "Tail5"],
    egil: 70,
    bo: 0.8,
  },
  koyun: {
    donAdim: 0.85, // yerinde dönerken ağır döner, kısa kısa basar
    diz: 1,
    onYon: [1, -1],
    arkaYon: [1, -1, 1],
    on3: 1.35,
    kk0: -66,
    goz: { morf: 1, nefes: 0, agiz: 4 },
    yatY: 0.92,
    yeE: 88,
    yeEi: 2.5,
    yeBas: -8,
    boy: 0.72,
    on: 0,
    bacak: ken(
      (s) => [`FrontUpperLeg${s}`, `FrontLowerLeg${s}`, `IKFrontLeg${s}`, `FF${s}_`],
      (s) => [`BackLeg${s}`, `BackUpperLeg${s}`, `BackLowerLeg${s}`, `IKBackLeg${s}`, `FFB${s}_`],
    ),
    boyun: ["Neck1", "Neck2", "Neck3"],
    bas: "Head",
    kuyruk: ["Tail1", "Tail2"],
    egil: 104,
  },
  geyik: {
    donK: 0.8,
    sakin: 1,
    once: 1,
    soluk: 0.014,
    tik: 26,
    onYon: [0.8, -1],
    on3: 1.5,
    yeP: {
      b: [63, 42, 18],
      bas: -76,
      ei: 7,
      y: -0.035,
      a: [
        [0.02, 0.32],
        [-0.02, -0.22],
      ],
    },
    yeEi: 5,
    arkaYon: [0.9, -0.5, 1],
    uykuBoy: [34, 6, 34],
    yatYum: 0.2,
    boy: 1.15,
    on: 0,
    bacak: ken(
      (s) => [`FrontUpperLeg${s}`, `FrontLowerLeg${s}`, `IKFrontLeg${s}`, `FF${s}_`],
      (s) => [`BackLeg${s}`, `BackUpperLeg${s}`, `BackLowerLeg${s}`, `IKBackLeg${s}`, `FFB${s}_`],
    ),
    boyun: ["Neck1", "Neck2", "Neck3"],
    bas: "Head",
    kuyruk: ["Tail1", "Tail2", "Tail3"],
    egil: 95,
  },
  inek: {
    donAdim: 0.8, // yerinde dönerken ağır döner, kısa kısa basar
    diz: 1,
    onYon: [1, -1],
    on3: 1.35,
    goz: { sag: "Dummy_Eye_R", sol: "Dummy_Eye_L", ekle: "#1b1816", r: 0.021 },
    yatY: 1.03,
    uykuBoy: [33, 4, 20],
    yatEi: 2.6,
    ceneKlip: 1, // modelin kendi geviş hareketi: yalnız geviş getirirken oynar
    yeE: 66,
    yeEi: 2.5,
    yeBas: -14,
    boy: 0.98,
    on: 0,
    bacak: ken(
      (s) => [`${s}FBXASC032UpperArm`, `${s}FBXASC032Forearm`, `${s}FBXASC032Hand`],
      (s) => [`${s}FBXASC032Thigh`, `${s}FBXASC032Calf`, `${s}FBXASC032HorseLink`, `${s}FBXASC032Foot`],
    ),
    boyun: ["FBXASC032Neck"],
    bas: "FBXASC032Head",
    cene: "Bone_jaw",
    kulak: ["Bone_earL", "Bone_earR"],
    kuyruk: ["Bone_tail_01", "Bone_tail_02", "Bone_tail_03", "Bone_tail_04", "Bone_tail_05"],
    egil: 80,
  },
  deve: {
    donK: 0.62,
    sakin: 1,
    once: 1,
    soluk: 0.014,
    tik: 22,
    kuKat: 0.6,
    onYon: [0.4, -0.8],
    on3: 1.5,
    arkaYon: [-1, 1],
    arkaAc: 0.32,
    onAc: 0.05,
    yatY: 1.07,
    arka3: 0.2,
    yatYum: 0.25,
    faz: [0.13, 0.63, 0, 0.5],
    kosFaz: [0.06, 0.56, 0, 0.5],
    yalpa: 2.6,
    yeP: { b: [64, 42, 15, 0], bas: -63 },
    yeEi: 6,
    boy: 1.3,
    on: 0,
    bacak: ken(
      (s) => [`FrontUpLeg${s}`, `FrontLowLeg${s}`, `FrontFoot${s}`],
      (s) => [`BackUpLeg${s}`, `BackLowLeg${s}`, `BackFoot${s}`],
      [1],
      [-1],
    ),
    boyun: ["Neck_16"],
    bas: "Head_14",
    cene: "Neck001_15",
    ceneDur: -5,
    kuyruk: ["Back001", "Back002", "Back003", "Back004", "Back005"],
    egil: 50,
  },
  fil: {
    donK: 0.6,
    adim: 0.84,
    sakin: 1,
    soluk: 0.012,
    yeEi: 0,
    // hortumun kıvrımı (h0 h1 h2): kaptan alır, ağzına götürür, yukarı püskürtür, öne uzatır
    hor: { kap: [-0.3, -4.6, 6.8], agiz: [-1.9, 83, -72.7], yukari: [-26.9, 44.2, -6.3], saksi: [-5.6, -19.5, 13.5] },
    ayakta: [6, 6, 0],
    boy: 1.2,
    on: 0,
    bacak: ken(
      (s) => [`DEF-humerus${s}`, `DEF-forearm${s}`, `DEF-manus${s}`],
      (s) => [`DEF-femur${s}`, `DEF-tibia${s}`, `DEF-pes${s}`],
      [-1],
      [1],
    ),
    boyun: ["DEF-neck_01", "DEF-neck_02"],
    bas: "DEF-head",
    cene: "DEF-jaw",
    kulak: ["DEF-ear_rootL", "DEF-ear_rootR"],
    kulakUc: ["L", "R"].map((s) => ["top", "mid", "low"].map((p) => `DEF-ear_${p}_02${s}`)),
    kuyruk: ["DEF-tail_01", "DEF-tail_03", "DEF-tail_05"],
    hortum: Array.from({ length: 16 }, (_, i) => `DEF-trunk_${String(i + 1).padStart(2, "0")}`),
    egil: 16,
    agir: 1,
    bo: 0.6,
    ba: 0.6,
  },
  keci: {
    donAdim: 0.9, // yerinde dönerken ağır döner, kısa kısa basar
    diz: 1,
    onYon: [-1, 1, -1],
    dizIc: 0.32,
    dizYuk: 0.014,
    on3: 1.35,
    goz: { sag: "EyeR_", sol: "EyeL_", ust: ["EyelidRU_", "EyelidLU_"], alt: ["EyelidRD_", "EyelidLD_"], a: [46, -44] },
    yeE: 92,
    yeEi: 3,
    yeBas: -10,
    boy: 0.8,
    on: 90,
    bacak: [
      ...LR((s) => ({ e: [`LegF${s}1_`, `LegF${s}2_`, `LegF${s}3_`, `LegF${s}Ankle`], k: [-0.35, 1] })),
      ...LR((s) => ({ e: [`LegB${s}1_`, `LegB${s}2_`, `LegB${s}3_`, `LegB${s}Ankle`], k: [1, -1] })),
    ],
    boyun: ["Neck1", "Neck2", "Neck3"],
    bas: "Head",
    cene: "Jaw_",
    kulak: ["EarL1", "EarR1"],
    kuyruk: ["Tail1", "Tail2", "Tail3"],
    egil: 108,
  },
  tavsan: {
    yeEi: 0,
    yatBoy: -12,
    yatY: 1.4,
    uykuBoy: [-8, 0, 0],
    bdEn: 40,
    nefes: [1.1, 0.014],
    goz: { sag: "EyeR_", sol: "EyeL_", ust: ["EyelidRU_", "EyelidLU_"], alt: ["EyelidRD_", "EyelidLD_"], a: [46, -44] },
    burun: "Nose_",
    etk: 0.8,
    on3: 0,
    arka3: 0,
    boy: 0.3,
    on: 90,
    bacak: [
      ...LR((s) => ({ e: [`LegF${s}1_`, `LegF${s}2_`, `LegF${s}3_`, `LegF${s}Ankle`], k: [-0.6, 1] })),
      ...LR((s) => ({ e: [`LegB${s}1_`, `LegB${s}2_`, `LegB${s}3_`, `LegB${s}Ankle`], k: [1, -1] })),
    ],
    boyun: ["Neck1"],
    bas: "Head",
    cene: "Jaw_",
    kulak: ["EarL1", "EarR1"],
    kuyruk: ["Tail1"],
    egil: 25,
    sek: 1,
  },
  at: {
    donK: 0.72,
    adim: 0.9,
    soluk: 0.014,
    tik: 24,
    yeP: {
      b: [56, 24, 6, 0],
      bas: -40,
      ei: 2.5,
      y: -0.012,
      a: [
        [0.02, 0.22],
        [-0.02, -0.12],
      ],
    },
    yeEi: 4,
    ayakta: [30, 6, 0],
    boy: 1.25,
    on: 180,
    bacak: [
      ["44", "46", "48"],
      ["43", "45", "47"],
    ]
      .map((e) => ({ e: e.map(bx), k: [1] }))
      .concat(
        [
          ["34", "36", "38", "40"],
          ["33", "35", "37", "39"],
        ].map((e) => ({ e: e.map(bx), k: [1, -1] })),
      ),
    boyun: ["Bone001_", "Bone002_", "Bone003_", "Bone004_"],
    bas: "Bone014_", // Bone013 yalnız kulak ve perçemi taşır: başla birlikte döner
    basEk: ["Bone013_"],
    ceneDur: -6,
    cene: "Bone022_",
    ceneEk: ["Bone023_", "Bone024_", "Bone018_", "Bone019_", "Bone020_"],
    kulak: ["Bone052_", "Bone051_"],
    kuyruk: ["Bone027_", "Bone028_", "Bone029_", "Bone030_"],
    egil: 85,
  },
  zurafa: {
    donK: 0.6,
    sakin: 1,
    soluk: 0.012,
    tik: 24,
    faz: [0.14, 0.64, 0, 0.5],
    kosFaz: [0.08, 0.58, 0, 0.5],
    yalpa: 2.2,
    yeP: {
      b: [43, 28, 15, 6],
      bas: -37,
      ei: 11,
      y: -0.06,
      sure: 2.2,
      a: [
        [0.5, 0.1],
        [-0.5, 0.1],
      ],
    },
    yeEi: 8,
    ayakta: [12, 14, 0],
    boy: 1.7,
    on: 180,
    bacak: [
      ["20", "21", "22"],
      ["17", "18", "19"],
    ]
      .map((e) => ({ e: e.map(bx), k: [1] }))
      .concat(
        [
          ["26", "27", "28"],
          ["23", "24", "25"],
        ].map((e) => ({ e: e.map(bx), k: [-1] })),
      ),
    boyun: ["Bone030_", "Bone031_", "Bone032_", "Bone033_"],
    bas: "Bone034_",
    basEk: ["Bone041_"],
    cene: "Bone055_",
    ceneEk: ["Bone039_", "Bone040_"],
    kulak: ["Bone045_", "Bone044_"],
    kuyruk: ["Bone010_", "Bone011_", "Bone012_", "Bone013_", "Bone014_"],
    egil: 45,
  },
  penguen: {
    yeEi: 0,
    yeE: 58,
    yeBe: 58,
    ayakta: [26, 10, 22],
    yatik: [0, 0, 0],
    boy: 0.6,
    on: 0,
    klipli: 1,
    boyun: ["Penguin003", "Penguin004"],
    bas: "AnimalHead",
    bel: ["Penguin001_", "Penguin005_"],
    ayak: ["Leg_R_", "Leg_L_"],
    cene: "Penguin008_",
    nefes: [0.32, 0.01],
    goz: { sag: "Eye_R_", sol: "Eye_L_", ust: ["Eyelid_r_", "Eyelid_l_"], alt: ["Eyelid_r001_", "Eyelid_l001_"], a: [40, -48] },
    kanat: ["Pectoral_L_", "Pectoral_R_"],
    egil: 40,
  },
  kartal: { ayakta: [30, 16, 0], boy: 0.62, on: 0, ucan: 1, boyun: ["Bip01_Neck"], bas: "Bip01_Head", egil: 20 },
  // iki: iki ayaklı kuş; adımda başını yerinde tutar, kanadı ayrı kabuktur
  tavuk: {
    iki: 1,
    boy: 0.42,
    on: 0,
    bacak: LR((s) => ({ e: [`but${s}`, `incik${s}`, `ayak${s}`], k: [-1] })),
    boyun: ["boyun1", "boyun2", "boyun3"],
    bas: "bas",
    kuyruk: ["kuyruk1", "kuyruk2"],
    acilir: ["kanatL", "kanatR"],
    kapak: ["kapakL", "kapakR"],
    arkaYon: [-1, 1],
    arka3: 0,
    arkaAc: 0.05,
    yatBoy: -4,
    yatY: 0.9,
    egil: 92,
    yeE: 92,
    yeEi: 30,
  },
  // tavuğun yavrusu: ayrı model, aynı kemik adları (sayfada tavuk sayılır)
  civciv: {
    kim: "tavuk",
    basSabit: 1,
    kanatGor: 1,
    iki: 1,
    boy: 0.27,
    on: 0,
    bacak: LR((s) => ({ e: [`but${s}`, `incik${s}`, `ayak${s}`], k: [-1] })),
    boyun: ["boyun1", "boyun2", "boyun3"],
    bas: "bas",
    kuyruk: ["kuyruk1", "kuyruk2"],
    acilir: ["kanatL", "kanatR"],
    kapak: ["kapakL", "kapakR"],
    arkaYon: [-1, 1],
    arka3: 0,
    arkaAc: 0.05,
    yatBoy: -2,
    yatY: 0.92,
    egil: 74,
    yeE: 74,
    yeEi: 44,
  },
  kartal: { boy: 0.62, on: 0, ucan: 1, boyun: ["Bip01_Neck"], bas: "Bip01_Head", egil: 20 },
};

/* ---- GLB okuma ---- */
export async function coz(tampon, GLTFLoader, dokuYap) {
  const b = new Uint8Array(tampon),
    n = new DataView(tampon).getUint32(12, true),
    j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n)));
  for (const t of j.textures || [])
    if (t.extensions?.EXT_texture_webp) {
      t.source = t.extensions.EXT_texture_webp.source;
      delete t.extensions;
    }
  for (const k of ["extensionsRequired", "extensionsUsed"])
    if (j[k]) {
      j[k] = j[k].filter((x) => x !== "EXT_texture_webp");
      if (!j[k].length) delete j[k];
    }
  const m = new TextEncoder().encode(JSON.stringify(j)),
    p = (4 - (m.length % 4)) % 4,
    son = b.subarray(20 + n),
    y = new Uint8Array(20 + m.length + p + son.length).fill(32);
  y.set(b.subarray(0, 20));
  y.set(m, 20);
  y.set(son, 20 + m.length + p);
  const d = new DataView(y.buffer);
  d.setUint32(8, y.length, true);
  d.setUint32(12, m.length + p, true);
  const L = new GLTFLoader();
  L.register((q) => ({
    name: "doku",
    async loadTexture(i) {
      const im = q.json.images[q.json.textures[i].source];
      return dokuYap(await q.getDependency("bufferView", im.bufferView), im.mimeType);
    },
  }));
  return new Promise((r, h) => L.parse(y.buffer, "", r, h));
}

/* ---- hareketler: kanallara ekler. u 0..1 ilerleme, z yumuşak zarf, t saniye ----
   by: boyun aşağı(+)/yukarı(-), bd: boyun sağa sola, bas: baş aşağı, bx: baş yana yatık, bz: baş sağa sola, ku: kulak, kd/kk: kuyruk yana/kalkık,
   y: gövde yükselir, ei: gövde öne eğilir(+), yt: gövde yatar, c: çene, a[i]: ayak kaydırması (metre/bacak boyu) */
// ayakları kaydırmadan yeni yerine adım adım taşır: p 0..1 düz ilerler, iki ön ayak sırayla ikişer küçük adım atar
const ayakAc = (k, h, p) => {
  const L = h.a.yeP?.a;
  if (!L) return;
  L.forEach(([dx, dz], i) => {
    let q = 0;
    for (const n of [0, 1]) {
      const u = min(1, max(0, p * 4 - (n * 2 + i)));
      q += 0.5 * yum(0, 1, u);
      k.a[i][1] += 0.05 * sin(PI * u);
    }
    k.a[i][0] += dx * q;
    k.a[i][2] += dz * q;
  });
};
// ağzı yere indirir: boynu uzun hayvanda her eklemin payı ayrıdır (yeP), ötekilerde by yeter. a 0..1
// hoşnutken boyun, baş, kulak, çene
const HOS = { fil: [7, -4, 9, 5], zurafa: [44, -30, 13, 2], deve: [26, -22, 12, 7], geyik: [12, -13, 15, 2] };
const hortumla = (k, h, ad, a) => {
  const L = h.a.hor[ad];
  k.h0 += L[0] * a;
  k.h1 += L[1] * a;
  k.h2 += L[2] * a;
};
export const YAP_TUR = 4; // daldan bir lokma: uzanır, kavrar 1.2, çekip koparır 2.3, öğütür
export const FIL_TUR = 6.4; // filin bir lokması: uzanır 1.3, kavrar 2.5, ağzına götürür 4.0, bırakır 4.8, iner 6.2 s
const dinlendir = (k, y, a) => {
  const i = y > 0 ? 2 : 3;
  k.a[i][2] += 0.17 * a;
  k.a[i][3] += 0.62 * a;
  k.a[i][1] += 0.045 * sin(PI * a);
  k.yt += 1.7 * y * a;
  k.gx -= 0.025 * y * a;
};
const cenePati = (k, a) => {
  k.by += 49 * a;
  k.bas -= 54 * a;
  k.ei += 7 * a;
  k.y += 0.01 * a;
};
const indir = (k, h, a, p = a) => {
  const P = h.a.yeP;
  if (!P) return ((k.by += h.a.egil * a), false);
  P.b.forEach((x, i) => (k["b" + i] += x * a));
  k.bas += P.bas * a;
  k.ei += (P.ei || 0) * a;
  k.y += (P.y || 0) * a;
  k.sk = max(k.sk, min(1, a * 1.3));
  ayakAc(k, h, p);
  return true;
};
// sıçrama: çömelir, havada kalışı yüksekliğinden gelir (serbest düşüş), inince yaylanır. P: bir sekmenin süresi, t0: çömelme (sn)
// y: gövdenin yüksekliği (bacak boyu), v: havadaki payı 0..1 (yerdeyken 0 ya da 1), f: 0..1 yükseliş
const sekme = (h, u, n, s, t0, en = 1) => {
  const P = s / n,
    q = kes(min(u, 0.9999) * n) * P,
    A = min(h.dn.zip, 0.4) * en,
    Ta = sqrt((8 * A * h.H) / 9.8),
    v = min(1, max(0, (q - t0) / Ta)),
    f = 4 * v * (1 - v),
    ini = q - t0 - Ta;
  return { v, f, y: q < t0 ? -0.09 * sin((PI * q) / t0) : ini > 0 ? -0.08 * sin(PI * min(1, ini / min(0.3, P - t0 - Ta))) : A * f, A };
};
export const HAREKET = {
  bak: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.18, 1, 0.42, 1, 0.62, -1, 0.85, -1, 1, 0) * h.yan;
    k.bd += 26 * a;
    k.bz += 14 * a;
    k.by -= 5 * z;
    k.ku += 10 * dal(t * 0.9) * z;
  },
  kaldir: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.2, 1, 0.8, 1, 1, 0);
    k.by -= 14 * a;
    k.bas -= 8 * a;
    k.ku -= 8 * a;
    k.kd += 14 * dal(t * 1.1) * z;
  },
  seslen: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.16, 1, 0.86, 1, 1, 0);
    k.by -= (h.s.sek ? 6 : 12) * a;
    k.bas -= 12 * a * (0.4 + h.agiz);
    k.bd += 7 * dal(t * 0.35) * a;
    k.kd += 12 * dal(t * 1.3) * z;
  },
  otla: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.3, 1, 0.78, 1, 1, 0);
    const s = t / max(u, 1e-4);
    if (!indir(k, h, a, yum(0, 0.3, u) * min(1, (s - t) / (s * 0.22)))) {
      k.bas -= (10 - (h.a.yeBas ?? 0) * 0.5) * a;
      if (h.a.diz) k.ei += h.a.yeEi * a;
    }
    k.c += 5 * max(0, dal(t * 1.7)) * yum(0.7, 1, a);
    k.bz += 5 * dal(t * 0.5) * a;
    k.kd += 16 * dal(t * 0.8) * z;
    k.ku += 8 * dal(t * 1.3) * a;
  },
  yan: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.22, 1, 0.5, 1, 0.68, -0.8, 0.86, -0.8, 1, 0) * h.yan;
    k.bx += 20 * a;
    k.bd += 8 * a;
    k.ku += 12 * abs(a);
    k.kd += 22 * dal(t * 2.4) * z;
  },
  silkin: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.12, 0.5, 0.3, 1, 0.7, 0.9, 1, 0),
      s = dal(t * 5.2);
    if (h?.id === "kopek") {
      // köpek bacaklarını açıp baştan kuyruğa bütün gövdesiyle silkinir
      const c = yum(0.18, 0.42, u) * yum(1, 0.82, u);
      for (let i = 0; i < 4; i++) k.a[i][0] += (i % 2 ? -0.022 : 0.022) * yum(0, 0.15, u) * yum(1, 0.88, u);
      k.y -= 0.022 * a;
      k.sk = max(k.sk, a);
      k.yt += 5 * dal(t * 5.2 - 0.2) * c;
      k.go += 0.6 * a;
    }
    k.bx += 25 * s * a;
    k.yt += 5 * dal(t * 5.2 - 0.18) * a;
    k.bd += 7 * dal(t * 5.2 + 0.2) * a;
    k.ku += 26 * dal(t * 5.2 - 0.1) * a;
    k.kd += 26 * dal(t * 5.2 - 0.4) * a;
    k.by += 6 * a;
  },
  kuyruk: (k, u, z, t, h) => {
    k.kd += 38 * dal(t * 2.7) * z;
    k.kk += 10 * z;
    k.yt += 1.6 * dal(t * 2.7 + 0.25) * z;
    k.yw += 2.2 * dal(t * 2.7 + 0.5) * z;
    k.by -= 6 * z;
    k.bx += 8 * dal(t * 0.6) * z;
  },
  esele: (k, u, z, t, h) => {
    const i = h.yan > 0 ? 0 : 1,
      a = ara(u, 0, 0, 0.15, 1, 0.85, 1, 1, 0),
      q = kes(t * 0.95),
      v = q < 0.45 ? yum(0, 0.45, q) : 1 - yum(0.45, 1, q),
      y = q < 0.45 ? sin((PI * q) / 0.45) : 0;
    k.a[i][1] += (0.012 + 0.24 * y) * a; // geri çekerken toynak yeri sıyırır
    k.a[i][2] += (0.22 * v - 0.06) * a;
    k.y -= 0.012 * a;
    k.yt += (i ? -1 : 1) * -1.6 * a;
    k.by += 16 * a;
    k.bas += 6 * a;
    k.kd += 14 * dal(t * 0.9) * z;
  },
  gerin: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.3, 1, 0.7, 1, 1, 0);
    k.ei += 13 * a;
    k.y -= 0.1 * a;
    k.gz -= 0.16 * a;
    k.a[0][2] += 0.16 * a;
    k.a[1][2] += 0.16 * a;
    k.by -= 26 * a;
    k.kk += 16 * a;
    k.kd += 14 * dal(t * 2.2) * a;
  },
  zipla: (k, u, z, t, h) => {
    const { y, v, f, A } = sekme(h, u, 2, t / max(u, 1e-4), 0.24);
    k.y += y;
    // önce ön ayaklar kalkar, önce onlar iner
    k.a.forEach((e, j) => (e[1] += A * (j < 2 ? 0.95 : 0.8) * f));
    k.ei -= 5 * dal(v) * yum(0, 0.3, A);
    k.by -= 8 * z;
    k.ku += 14 * f;
    k.kd += 26 * dal(t * 2.6) * z;
    k.kk += 12 * z;
  },
  sevdir: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.18, 1, 0.85, 1, 1, 0);
    k.by -= 9 * a;
    k.bas -= 7 * a;
    k.bx += (9 + 7 * dal(t * 0.55)) * a * h.yan;
    k.bz += 7 * dal(t * 0.4) * a;
    k.ku += 14 * a;
    k.kd += 24 * dal(t * 2.1) * a;
    k.yt += 1.4 * dal(t * 0.55) * a;
  },
  surtun: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.15, 1, 0.88, 1, 1, 0),
      s = dal(t * 0.62);
    k.bd += 15 * s * a;
    k.bx += 15 * dal(t * 0.62 - 0.12) * a;
    k.by += 20 * a;
    k.yt += 2.2 * dal(t * 0.62 - 0.2) * a;
    k.yw += 2.5 * s * a;
    k.kd += 24 * dal(t * 1.6) * a;
    k.ku += 14 * a;
  },
  irkil: (k, u, z, t) => {
    const a = sin(PI * u);
    k.y += 0.05 * a;
    k.by -= 20 * a;
    k.ku -= 18 * a;
    k.ei -= 2 * a;
  },
  sin: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.3, 1, 0.8, 1, 1, 0);
    k.y -= 0.1 * a;
    k.by += 10 * a;
    k.bas -= 6 * a;
    k.ku += 20 * a;
  },
  kulak: (k, u, z, t) => {
    k.ku += 24 * max(0, dal(t * 1.9)) * z;
    k.kf += 20 * dal(t * 1.2) * z;
    k.bx += 6 * dal(t * 0.8) * z;
    k.by -= 4 * z;
  },
  hortum: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.28, 1, 0.74, 1, 1, 0);
    k.ho -= 28 * a;
    k.by -= 6 * a;
    k.bas -= 6 * a;
    k.ku += 26 * dal(t * 0.7) * z;
    k.kd += 14 * dal(t * 0.8) * z;
  },
  sallan: (k, u, z, t, h) => {
    const s = dal(t * 0.42);
    k.hy += 9 * dal(t * 0.42 - 0.1) * z;
    k.bd += 6 * s * z;
    k.yt += 1.5 * s * z;
    k.ku += 24 * dal(t * 0.6) * z;
    k.kd += 16 * dal(t * 0.7) * z;
  },
  dikil: (k, u, z, t, h) => {
    if (h.klip.dikil) {
      // ön patiler göğsünde toplanır
      const a = ara(u, 0, 0, 0.16, 0, 0.36, 1, 0.68, 1, 0.84, 0, 1, 0);
      if (!h.F) return;
      for (const i of [0, 1]) {
        const p = (h.w9 ||= V()).copy(h.B[i].q[0]),
          s = i ? -1 : 1;
        h.elY[i] = [p.x * 0.8 + s * 0.004, p.y - h.H * 0.42, p.z + h.H * 0.42, 1.1];
        k.el[i] += a;
      }
      k.bd += 14 * dal(t * 0.4) * a * h.yan;
      k.ku += 10 * dal(t * 0.9) * a;
      return;
    }
    const a = ara(u, 0, 0, 0.25, 1, 0.75, 1, 1, 0);
    k.ei -= 34 * a;
    k.y += 0.16 * a;
    k.gz -= 0.22 * a;
    for (const i of [0, 1]) {
      k.a[i][1] += 0.62 * a;
      k.a[i][2] -= 0.1 * a;
    }
    k.by += 24 * a;
    k.bd += 14 * dal(t * 0.5) * a * h.yan;
    k.ku += 14 * dal(t * 1.1) * a;
  },
  kokla: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.25, 1, 0.8, 1, 1, 0);
    indir(k, h, (h.id === "kopek" ? 0.95 : 0.45) * a, 0);
    k.bas += (4 + (h.id === "kopek" ? 2.5 : 5) * dal(t * 2.6)) * a;
    k.bd += 13 * dal(t * 0.5) * a * h.yan;
    k.ku += 8 * dal(t * 1.7) * z;
    k.kd += 20 * dal(t * 2) * z;
  },
  basSalla: (k, u, z, t) => {
    k.by += 15 * dal(t * 1.15) * z;
    k.bas += 9 * dal(t * 1.15 - 0.12) * z;
    k.bd += 5 * dal(t * 0.57) * z;
    k.kd += 24 * dal(t * 1.1) * z;
    k.ku += 12 * dal(t * 2.3) * z;
  },
  // odada yaşarken: yemek (sürdükçe başı aşağıda çiğner), burnuyla itmek, yüksekteki yaprağı koparmak
  ye: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      q = h.yeKat ?? 1;
    if (h.a.hor) {
      const a = yum(0, 1.3, t) * yum(0, 1.4, s - t),
        c = t % FIL_TUR,
        m = ara(c, 2.5, 0, 4, 1, 4.8, 1, 6.2, 0),
        kv = ara(c, 1.3, 0, 1.7, 1, 2.4, 1, 2.7, 0) * (t < s - 1.4 ? 1 : 0);
      hortumla(k, h, "kap", a * (1 - m) * q);
      hortumla(k, h, "agiz", a * m);
      k.h2 += (3 * dal(t * 0.9) + 2) * kv * a;
      k.hy += 7 * dal(t * 0.8) * kv * a;
      k.by += (6 * (1 - m) - 4 * m) * a;
      k.sk = max(k.sk, min(1, a * 1.4));
      k.c += (14 * m + (t > 4.8 ? 5 * (0.5 - 0.5 * cos(TAU * t * 1.1)) * (1 - m) : 0)) * a;
      k.cy += (t > 4.8 ? 2 * dal(t * 1.1) : 0) * (1 - m) * a;
      k.ku += 14 * dal(t * 0.33) * z;
      k.kd += 12 * dal(t * 0.6) * z;
      return;
    }
    if (h.a.yeP) {
      // koparır, çiğner: baş küçük küçük gider gelir, çene döne döne öğütür
      const T1 = h.a.yeP.sure || 1.5,
        a = yum(0, T1, t) * yum(0, T1, s - t),
        kp = max(0, dal(t * 0.55)) ** 3;
      indir(k, h, a * q, min(1, t / T1) * min(1, max(0, (s - t) / T1)));
      k.bas += (1.6 * dal(t * 1.3) - 5 * kp) * a;
      k.b0 += 1.2 * dal(t * 0.31) * a;
      k.bz += (3.5 * dal(t * 0.23) + 4 * kp) * a;
      k.bd += 2 * dal(t * 0.17) * a;
      // su içerken dudakları kapalıdır, çenesi ancak kıpırdar
      const ic = h.icer && h.id !== "kopek" ? 0.22 : 1;
      k.c += 8 * (0.5 - 0.5 * cos(TAU * t * 1.45)) * yum(0.8, 1, a) * ic;
      k.cy += 3 * dal(t * 1.45 + 0.2) * yum(0.8, 1, a) * ic;
      if (h.id === "kopek") k.c += 14 * max(0, dal(t * 1.45 + 0.25)) * yum(0.6, 1, a);
      k.kd += 15 * dal(t * 0.8) * z;
      return;
    }
    const a = yum(0, 1.3, t) * yum(0, 1.3, s - t);
    k.by += (h.a.yeE ?? h.a.egil) * q * a + 3.2 * dal(t * 0.42) * a;
    k.bas += (-10 * q + (h.a.yeBas ?? 0) + 4.5 * dal(t * 1.6)) * a;
    k.be += (h.a.yeBe ?? 0) * q * a;
    k.c += 9 * max(0, dal(t * 1.6 + 0.2)) * yum(0.7, 1, a);
    k.bz += 5 * dal(t * 0.27) * a;
    k.kd += 15 * dal(t * 0.8) * z;
    k.ku += 7 * dal(t * 1.1) * a;
    const e = h.a.yeEi ?? 4;
    k.ei += e * a;
    if (h.a.diz) k.cx += 5 * dal(t * 0.8) * a;
    else k.y -= e * 0.013 * a;
  },
  // fil: hortumuyla su çeker, sonra havaya püskürtür; öne uzatıp serper
  cek: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.35, 1, 0.8, 1, 1, 0);
    hortumla(k, h, "kap", a);
    k.h2 += (2 + 2 * dal(t * 1.2)) * a;
    k.by += 6 * a;
    k.sk = max(k.sk, a);
    k.ku += 16 * dal(t * 0.4) * z;
  },
  puskurt: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.3, 1, 0.8, 1, 1, 0);
    hortumla(k, h, "yukari", a);
    k.h1 += 5 * dal(t * 0.9) * a;
    k.hy += 8 * dal(t * 0.5) * a;
    k.by -= 9 * a;
    k.c += 6 * a;
    k.sk = max(k.sk, a);
    k.ku += 24 * dal(t * 0.8) * z;
    k.kd += 14 * dal(t * 1.1) * z;
  },
  serp: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.22, 1, 0.85, 1, 1, 0);
    hortumla(k, h, "saksi", a);
    k.hy += 9 * dal(t * 0.55) * a;
    k.h2 += 3 * dal(t * 0.8) * a;
    k.sk = max(k.sk, a);
    k.ku += 18 * dal(t * 0.5) * z;
  },
  // fil: hortumunu yere uzatıp koklar; ucu iki yana gezer, sonra kalkıp havayı koklar
  hortumKokla: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.16, 1, 0.56, 1, 0.7, 0),
      b = ara(u, 0.56, 0, 0.74, 1, 0.88, 1, 1, 0);
    hortumla(k, h, "kap", a * 0.93);
    hortumla(k, h, "yukari", b * 0.72);
    k.hy += (13 * dal(t * 0.23) + 2 * dal(t * 1.3)) * a + 9 * dal(t * 0.4) * b;
    k.h2 += (2.2 * dal(t * 1.9) + 1.5) * a + 5 * dal(t * 0.8) * b;
    k.by += 5 * a - 5 * b;
    k.bd += 7 * dal(t * 0.23 - 0.08) * a;
    k.sk = max(k.sk, a, b);
    k.ku += 12 * dal(t * 0.45) * z;
    k.kd += 12 * dal(t * 0.6) * z;
  },
  // serinlemek için iri kulaklarını ağır ağır öne arkaya sallar
  kulakCirp: (k, u, z, t) => {
    k.ku += 30 * dal(t * 0.62) * z;
    k.by += 2.5 * dal(t * 0.62 - 0.15) * z;
    k.hy += 5 * dal(t * 0.31) * z;
    k.h2 += 3 * dal(t * 0.42) * z;
    k.kd += 16 * dal(t * 0.5) * z;
  },
  // sevilince hoşnutluk: göz süzülür, baş çocuğa uzanır, kulak gevşer. fil hortumunu kaldırıp selam verir, zürafa ve deve başını çocuğun boyuna indirir
  hosnut: (k, u, z, t, h) => {
    const [by, bas, ku, c] = HOS[h.id],
      a = ara(u, 0, 0, 0.24, 1, 0.8, 1, 1, 0),
      s = dal(t * 0.36);
    k.sk = max(k.sk, a);
    k.by += (by + 2 * dal(t * 0.29)) * a;
    k.bas += bas * a;
    k.bx += (7 + 5 * s) * a * h.yan;
    k.bz += 4 * dal(t * 0.27) * a;
    k.ku += (ku + 3 * dal(t * 0.5)) * a;
    k.c += c * (0.5 + 0.5 * dal(t * 0.9)) * a;
    k.go = max(k.go || 0, 0.72 * ara(u, 0.1, 0, 0.3, 1, 0.78, 1, 0.92, 0));
    k.kd += 18 * dal(t * 0.9) * a;
    k.yt += 1.1 * s * a;
    if (h.id === "zurafa") {
      const e = ara(u, 0.42, 0, 0.52, 1, 0.58, 1, 0.68, 0);
      k.dl = max(k.dl, e);
      k.c += 7 * e;
    }
    // filin hortumunun ucu kıvrılıp iki yana salınır
    if (h.a.hor) {
      hortumla(k, h, "agiz", 0.3 * a);
      k.hy += 11 * dal(t * 0.45) * a;
      k.h2 += 6 * dal(t * 0.6) * a;
    }
  },
  selam: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.24, 1, 0.8, 1, 1, 0),
      b = ara(u, 0.2, 0, 0.32, 1, 0.7, 1, 0.8, 0);
    hortumla(k, h, "yukari", a);
    k.h2 += 14 * dal(t * 1.05) * b; // ucuyla el sallar
    k.hy += 7 * dal(t * 0.52) * b;
    k.by -= 7 * a;
    k.c += 7 * a;
    k.sk = max(k.sk, a);
    k.ku += (9 + 9 * dal(t * 0.6)) * a;
    k.go = max(k.go || 0, 0.5 * b);
    k.kd += 16 * dal(t * 0.9) * z;
  },
  // zürafa: uzun diliyle dudağını, burnunu yalar
  yalan: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      n = max(1, floor((s + 0.2) / 1.7)),
      q = (t / s) * n,
      i = floor(min(q, n - 0.001)),
      c = q - i,
      y = i % 2 ? -h.yan : h.yan,
      e = ara(c, 0.08, 0, 0.42, 1, 0.56, 1, 0.86, 0);
    k.c += 9 * ara(c, 0, 0, 0.14, 1, 0.8, 0.8, 0.96, 0) * z;
    k.dl = max(k.dl, e * z);
    k.dx += 0.021 * y * ara(c, 0.1, 1, 0.42, 1, 0.75, -1) * e;
    k.bas -= 5 * e * z;
    k.bz += 3 * y * e * z;
    k.go = max(k.go || 0, 0.35 * e);
    k.ku += 10 * dal(t * 0.5) * z;
    k.kd += 14 * dal(t * 0.6) * z;
  },
  // boynunu ağır ağır yukarı uzatır, tepeden iki yana bakar
  uzan: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.32, 1, 0.78, 1, 1, 0),
      b = ara(u, 0.28, 0, 0.46, 1, 0.56, 1, 0.74, -0.8, 0.8, -0.8, 1, 0) * h.yan;
    k.by -= 17 * a;
    k.bas += 5 * a;
    k.ei -= 1.2 * a;
    k.bd += 24 * b;
    k.bz += 5 * b;
    k.ku -= 8 * a;
    k.sk = max(k.sk, 0.7 * a);
    k.kd += 12 * dal(t * 0.45) * z;
  },
  // deve: geviş getirirken başını ağır ağır bir yandan öbürüne çevirip çevresine bakar
  gevisBak: (k, u, z, t, h) => {
    const b = ara(u, 0, 0, 0.2, 1, 0.42, 1, 0.62, -0.9, 0.84, -0.9, 1, 0) * h.yan;
    HAREKET.gevis(k, u, z, t, h);
    k.bd += 24 * b;
    k.bz += 5 * b;
    k.go = max(k.go || 0, 0.25 * z);
    k.kd += 14 * dal(t * 0.4) * z;
  },
  // geyik: başını kaldırıp donar, kulakları ayrı ayrı döner, sesin geldiği yana birden bakar, ön ayağını kaldırıp yere vurur
  dinle: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.09, 1, 0.9, 1, 1, 0),
      b = ara(u, 0.4, 0, 0.46, 1, 0.84, 1, 0.97, 0) * h.yan,
      i = h.yan > 0 ? 1 : 0;
    k.sk = max(k.sk, a);
    k.by -= 11 * a;
    k.bas += 5 * a;
    k.bd += 27 * b;
    k.ku -= 7 * a;
    k.a[i][1] += 0.2 * ara(u, 0.55, 0, 0.62, 1, 0.76, 1, 0.79, 0);
    k.a[i][2] += 0.04 * ara(u, 0.55, 0, 0.62, 1, 0.76, 1, 0.79, 0);
    if (h.kt)
      h.kt.forEach((e, j) => {
        e.n = 1;
        e.h = 24 * ara(u, 0.05, 0, 0.12, j ? 1 : -0.4, 0.26, j ? 1 : -0.4, 0.31, j ? -0.5 : 1, 0.5, j ? -0.5 : 1, 0.56, 0.7, 0.85, 0.7, 0.95, 0);
      });
  },
  // arabayı çekerken: kalkışta boynunu indirip göğsünü kayışa yaslar, sonra adımla başını sallayarak yürür
  arabaCek: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.6, t) * yum(0, 0.7, s - t),
      y = yum(0, 0.6, t) * yum(2.2, 1, t);
    k.by += (7 + 9 * y) * a;
    k.bas -= (2 + 5 * y) * a;
    k.ei += (0.4 + 0.9 * y) * a;
    k.gz += 0.03 * y * a;
    k.ku += 7 * a + 6 * max(0, dal(t * 0.6)) * a;
    k.kd += 9 * dal(t * 0.8) * a;
  },
  // sinek kovar: kuyruğunu böğrüne şaklatır, kulağını silker, arka ayağını yere vurur, başını o yana savurur
  sinek: (k, u, z, t, h) => {
    const y = h.yan,
      i = y > 0 ? 2 : 3,
      at = h.id === "at",
      vr = (t0, s) => {
        const q = (t - t0) / s;
        return q <= 0 || q >= 1 ? 0 : sin(PI * q ** 0.7) ** 1.5;
      },
      w = vr(0.15, 0.7) - 0.8 * vr(0.7, 0.7) + vr(1.25, 0.75),
      a = vr(1.0, 0.42),
      b = vr(1.45, 1.1);
    k.kd += (at ? 46 : 58) * y * w * z;
    k.kk += (at ? 20 : 26) * abs(w) * z;
    k.a[i][1] += (at ? 0.2 : 0.15) * a;
    k.a[i][2] += 0.1 * a;
    k.yt -= 1.3 * y * a;
    k.bd += 34 * y * b * z;
    k.by += 9 * b * z;
    k.bz += 14 * y * b * z;
    k.ku += (22 * vr(0.4, 0.35) + 22 * vr(0.8, 0.35) + 14 * b) * z;
  },
  // başını hızla yukarı atar, yelesini savurur
  basAt: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.3, t) * yum(0, 0.5, s - t),
      q = t * 1.5,
      d = dal(q);
    k.by += (d > 0 ? 7 : 16) * d * a;
    k.bas += 11 * dal(q - 0.1) * a;
    k.bd += 7 * dal(q * 0.5) * a * h.yan;
    k.bx += 8 * dal(q * 0.5 + 0.2) * a;
    k.ei += 0.5 * d * a;
    k.ku += 9 * max(0, dal(q - 0.2)) * a;
    k.kd += 16 * dal(t * 1.1) * a;
  },
  // ön ayağını kaldırıp iki kez yere vurur
  ayakVur: (k, u, z, t, h) => {
    const i = h.yan > 0 ? 0 : 1,
      v = (t0) => {
        const q = (t - t0) / 0.55;
        return q <= 0 || q >= 1 ? 0 : q < 0.72 ? yum(0, 0.6, q) : 1 - ((q - 0.72) / 0.28) ** 2;
      },
      a = v(0.35) + v(1.05);
    k.a[i][1] += 0.26 * a;
    k.a[i][2] += 0.1 * a;
    k.yt += (i ? -1 : 1) * -1.3 * a;
    k.by -= 7 * z;
    k.bas += 5 * z;
    k.ku -= 6 * z;
    k.kd += 20 * dal(t * 1.6) * z;
  },
  // at bir arka ayağını dinlendirir: toynağının ucuna basar, kalçası o yana düşer, başı gevşer
  ayakDinle: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.9, t) * yum(0, 0.8, s - t);
    dinlendir(k, h.yan, a);
    k.by += 9 * a;
    k.ku += 9 * a;
    k.kd += 12 * dal(t * 0.5) * a;
  },
  // topa ön ayağıyla vurur: ayağını geri çeker, öne savurur, indirir
  tekme: (k, u, z, t, h) => {
    const i = h.yan > 0 ? 0 : 1,
      y = ara(u, 0, 0, 0.3, 1, 0.46, 0.62, 0.62, 0.7, 1, 0),
      f = ara(u, 0, 0, 0.3, -0.55, 0.46, 1, 0.6, 0.85, 1, 0),
      a = ara(u, 0, 0, 0.25, 1, 0.7, 1, 1, 0);
    k.a[i][1] += 0.17 * y;
    k.a[i][2] += 0.3 * f;
    k.yt += (i ? -1 : 1) * -1.8 * a;
    k.gz -= 0.04 * a;
    k.b0 += 16 * a;
    k.bas += 14 * a;
    k.ku -= 10 * a;
    k.kd += 20 * dal(t * 1.8) * z;
  },
  // baş kalkık, ağzındakini öğütür
  cigne: (k, u, z, t, h) => {
    k.c += 8 * (0.5 - 0.5 * cos(TAU * t * 1.45)) * z;
    k.cy += 3.5 * dal(t * 1.45 + 0.2) * z;
    k.bas += 2 * dal(t * 0.4) * z;
    k.bd += 6 * dal(t * 0.21) * z * h.yan;
    k.kd += 14 * dal(t * 0.9) * z;
  },
  durt: (k, u, z, t, h) => {
    if (h.id === "keci") {
      // tos: geri çekilir, alnını indirir, öne atılır
      const g = ara(u, 0, 0, 0.34, -1, 0.5, 1, 0.66, 0.8, 1, 0),
        a = ara(u, 0, 0, 0.3, 1, 0.62, 1, 1, 0);
      k.gz += (g < 0 ? 0.2 : 0.3) * g;
      k.ei += 4 * a + 3 * max(0, g);
      k.by += 34 * a;
      k.bas += 30 * a - 34 * ara(u, 0, 0, 0.5, 0, 0.6, 1, 1, 0);
      k.ku -= 20 * a;
      k.kk += 34 * z;
      k.kd += 24 * dal(t * 3) * z;
      return;
    }
    const a = ara(u, 0, 0, 0.42, 1, 0.6, 0.92, 1, 0),
      i = ara(u, 0, 0, 0.42, -0.5, 0.58, 1, 1, 0);
    indir(k, h, 0.8 * a, 0);
    k.by -= 12 * max(0, i);
    if (h.a.hor) k.h0 -= 3.2 * i; // fil topu hortumuyla iter
    k.bas -= 14 * max(0, i);
    k.gz += 0.16 * i;
    if (!h.a.yeP) k.ei += 3 * a;
    k.ku -= 8 * a;
    k.kd += 28 * dal(t * 2.4) * z;
    k.kk += 12 * z;
  },
  // geviş: çene yana kayarak öğütür, arada yutkunur
  gevis: (k, u, z, t, h) => {
    const f = t * 1.15,
      y = yum(0.78, 0.9, kes(t * 0.13)) * yum(1, 0.94, kes(t * 0.13)),
      a = z * (1 - y);
    if (h.ceneQ) k.cl = max(k.cl, a);
    else {
      k.c += (h.cene ? 2 + 5 * max(0, dal(f)) : 3 + 6 * max(0, dal(f))) * a;
      k.cx += 7 * dal(f - 0.22) * a;
    }
    if (!h.cene) {
      k.bas += 2.2 * dal(f) * a;
      k.bz += 1.6 * dal(f - 0.22) * a;
    }
    k.by -= 3 * z + 5 * y * z;
    k.bas -= 3 * y * z;
    k.ku += 7 * max(0, dal(t * 0.6)) * z;
  },
  // başını böğrüne çevirip tüylerini yalar: kısa, yukarı çeken baş vuruşları
  yalan: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.9, t) * yum(0, 0.8, s - t),
      y = h.yan,
      v = kes(t * 1.25),
      q = (v < 0.35 ? yum(0, 0.35, v) : 1 - yum(0.35, 1, v)) * yum(0.7, 1, a);
    k.bd += (78 + 4 * dal(t * 0.21)) * y * a;
    k.bz += (34 + 6 * q) * y * a;
    k.by += (24 - 9 * q) * a;
    k.bas += (9 - 8 * q) * a;
    k.yt += 1.2 * y * a;
    k.c += 4 * q * a;
    k.ku += (8 + 6 * q) * a;
    k.kd += 14 * dal(t * 0.6) * a;
  },
  // sağılırken: yana açık durur, geviş getirir, arada dönüp bakar, kuyruğunu sallar
  sagil: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 1, t) * yum(0, 1, s - t),
      y = h.sagYan || 1,
      i = y > 0 ? 2 : 3,
      ad = yum(0.35, 0.95, t) * yum(0.05, 0.6, s - t),
      kal = (yum(0.3, 0.6, t) * yum(1, 0.7, t) + yum(0.65, 0.4, s - t) * yum(0, 0.25, s - t)) * 0.09,
      q = kes((t - 1.6) * 0.21),
      b = t > 1.6 ? yum(0, 0.16, q) * yum(0.62, 0.44, q) : 0;
    HAREKET.gevis(k, u, a, t, h);
    k.a[i][2] -= 0.16 * ad;
    k.a[i][1] += kal;
    k.a[i][0] += 0.05 * y * ad;
    k.yt -= 1.2 * y * ad;
    k.bd += 30 * y * b * a;
    k.bz += 20 * y * b * a;
    k.by += 5 * a;
    k.kd += (20 * dal(t * 0.75) + 14 * dal(t * 1.5)) * a * yum(0.2, 0.7, 0.5 + 0.5 * dal(t * 0.16));
    k.ku += 12 * max(0, dal(t * 0.8)) * a;
  },
  // biberon emerken: boynunu uzatıp başını kaldırır, emdikçe başı oynar, kuyruğu hızlı hızlı sallanır
  emzir: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.9, t) * yum(0, 0.7, s - t),
      e = a * yum(1, 1.5, t) * yum(0.7, 1.1, s - t),
      f = 0.5 - 0.5 * cos(TAU * t * 1.6);
    k.by -= 6 * a - 2.4 * f * e;
    k.bas -= 15 * a - 3 * f * e;
    k.c += (3 + 4 * f) * e;
    k.kd += 24 * dal(t * 2.3) * e;
    k.ku += 10 * e;
    k.go += 0.3 * a;
  },
  // kırkılırken: gevşer, kaşınan yanına hafifçe yaslanır
  kirkil: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 1, t) * yum(0, 1, s - t),
      y = h.sagYan || 1,
      q = kes((t - 1) * 0.17),
      b = t > 1 ? yum(0, 0.16, q) * yum(0.6, 0.42, q) : 0;
    HAREKET.gevis(k, u, a, t, h);
    k.yt += (-1.6 + 0.8 * dal(t * 0.5)) * y * a;
    k.by += (6 + 4 * dal(t * 0.21)) * a * (1 - b);
    k.bx += 5 * dal(t * 0.33) * a;
    k.bd += 34 * y * b * a;
    k.bz += 18 * y * b * a;
    k.go += 0.75 * a * (1 - b) * yum(0.35, 0.6, 0.5 + 0.5 * dal(t * 0.12));
    k.ku += 16 * a + 8 * max(0, dal(t * 0.9)) * a;
    k.kd += 16 * dal(t * 1.8) * a * yum(0.4, 0.8, 0.5 + 0.5 * dal(t * 0.23));
  },
  // oğlak oyunu: yana yana sekerek zıplar, havada döner
  yanZip: (k, u, z, t, h) => {
    const n = 3,
      i = min(n - 1, floor(u * n)),
      X = [0, 0.34, -0.3, 0],
      { y, v, f } = sekme(h, u, n, t / max(u, 1e-4), 0.2),
      x = (X[i] + (X[i + 1] - X[i]) * v) * h.yan,
      d = sign(X[i + 1] - X[i]) * h.yan;
    k.y += y;
    k.gx += x;
    k.a.forEach((e, j) => {
      e[0] += x;
      e[1] += max(0, y) * (j > 1 ? 1.05 : 0.86);
      if (j > 1) e[2] -= 0.2 * f;
    });
    k.yt -= 5 * d * f;
    k.yw += 9 * d * f;
    k.ei -= 7 * dal(v) * f;
    k.by -= 10 * z;
    k.bd += 12 * d * f;
    k.bx += 10 * d * f;
    k.ku += 16 * f;
    k.kk += 36 * z;
    k.kd += 26 * dal(t * 3) * z;
  },
  yaprak: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 1.1, t) * yum(0, 1.1, s - t),
      c = t % YAP_TUR,
      n = floor(t / YAP_TUR),
      g = h.olcum ? 0 : ara(c, 0, 0.75, 0.9, 0, 1.5, 0, 2.3, 1, 3, 0.85, YAP_TUR, 0.75), // 0 dala uzanmış, 1 geri çekilmiş
      kp = ara(c, 0.5, 0, 0.9, 1, 1.2, 0), // ağzını açar, dili ve dudağıyla kavrar
      cg = ara(c, 0, 1, 0.5, 0, 1.9, 0, 2.3, 1);
    k.sk = max(k.sk, a);
    k.by += ((h.yapKat ?? 0) - 13 * g + 5 * dal(n * 0.37) * (1 - g)) * a;
    k.bd += 7 * dal(n * 0.23 + 0.1) * (1 - g) * a;
    k.gz -= 0.05 * g * a;
    k.bas += (-9 + 14 * g + 2 * dal(t * 1.3) * cg) * a;
    k.bx += 8 * ara(c, 1.4, 0, 1.8, 1, 2.3, 0) * (n % 2 ? 1 : -1) * a;
    if (h.dil && !h.olcum) {
      // uzun dilini dala uzatır, yaprağın çevresine dolar, ağzına çeker
      const e = ara(c, 0.35, 0, 0.95, 1, 1.25, 0.85, 1.65, 0);
      k.dl = max(k.dl, e * a);
      k.du = max(k.du, yum(0, 0.3, e) * a);
      k.dx += 0.006 * dal(t * 0.7) * e;
    }
    k.c += (13 * kp + 8 * (0.5 - 0.5 * cos(TAU * t * 1.45)) * cg) * a;
    k.cy += 3.5 * dal(t * 1.45 + 0.2) * cg * a;
    k.ku += 9 * dal(t * 0.9) * a;
    k.kd += 14 * dal(t * 0.7) * z;
  },
  // penguen
  kanatCirp: (k, u, z, t) => {
    k.kn += (14 + 46 * (0.5 - 0.5 * cos(TAU * t * 2.6))) * z;
    k.by -= 8 * z;
    k.yt += 2.5 * dal(t * 1.3) * z;
  },
  // bütün gövdesiyle iki yana sallanıp kanat açar
  bagir: (k, u, z, t) => {
    // gagası havada bağırırken kanatlarını açıp ağır ağır çırpar, göğsü iner kalkar
    const a = yum(0.04, 0.14, u) * yum(0.86, 0.74, u);
    k.kn += (30 + 13 * dal(t * 1.5)) * a;
    k.be -= 3 * dal(t * 1.5 + 0.2) * a;
    k.kd += 12 * dal(t * 1.5) * z;
  },
  // esner: kanatlarını iki yana açıp geriye gerer, boynunu uzatır, gagasını yavaşça açıp kapar
  esne: (k, u, z, t) => {
    const a = yum(0, 0.3, u) * yum(1, 0.74, u),
      g = yum(0.24, 0.42, u) * yum(0.74, 0.6, u);
    k.kn += (64 + 3 * dal(t * 1.6)) * a;
    k.be -= 6 * a;
    k.by -= 16 * a;
    k.bas -= 8 * g;
    k.c += 24 * g;
    k.go += 0.85 * g;
    k.kd += 16 * dal(t * 2.6) * yum(0.72, 0.8, u) * yum(1, 0.92, u);
  },
  // başını hızlı hızlı iki yana sallar (gagasındaki damlayı atar gibi)
  basSilk: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.15, 1, 0.45, 0.8, 0.8, 0);
    k.bd += 17 * dal(t * 4.4) * a;
    k.bx += 15 * dal(t * 4.4 - 0.12) * a;
    k.by += 7 * a;
    k.go += 0.5 * a;
    k.kn += 5 * a;
  },
  dans: (k, u, z, t) => {
    const s = dal(t * 1.05);
    k.rz += 10 * s * z;
    k.ry += 12 * dal(t * 1.05 + 0.22) * z;
    k.bx -= 9 * s * z;
    k.by -= 7 * z;
    k.bas -= 5 * max(0, dal(t * 2.1)) * z;
    k.kn += (30 + 16 * dal(t * 2.1 + 0.1)) * z;
  },
  // başını kaldırıp gagasını açar: atılan balığı yakalar, sonra yutar
  yakala: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.24, 1, 0.62, 1, 0.86, 0.35, 1, 0),
      y = yum(0.5, 0.56, u) * yum(0.9, 0.8, u);
    k.by -= 34 * a;
    k.bas -= 20 * a;
    k.be -= 7 * a;
    k.c += 24 * ara(u, 0, 0, 0.2, 0, 0.36, 1, 0.45, 1, 0.5, 0, 1, 0) + 5 * max(0, dal(t * 3)) * y;
    k.kn += 24 * a * (0.7 + 0.3 * dal(t * 2.2));
    k.by += 5 * dal(t * 1.9) * y;
  },
  // köpek
  yerdenAl: (k, u, z, t, h) => {
    // yerdeki topa uzanır, ağzını açıp dişlerinin arasına alır; bırakırken de aynı yoldan
    const a = ara(u, 0, 0, 0.4, 1, 0.55, 1, 1, 0) * (h.alK ?? 1);
    indir(k, h, a, 0);
    k.b0 += 8 * a;
    k.bas -= 28 * a; // burnu yere sürtmesin: çenesi topa düz gelir
    k.ei += 6 * a;
    k.y -= 0.07 * a;
    k.c += (h.tasi ? 0 : 34) * yum(0.12, 0.36, u) * yum(0.62, 0.5, u);
    k.kd += 26 * dal(t * 2.2) * z;
    k.kk += 14 * z;
  },
  pati: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.2, 1, 0.82, 1, 1, 0),
      i = h.yan > 0 ? 0 : 1,
      b = h.B[i],
      s = i ? -1 : 1;
    h.elY[i] = [b.n.x * 0.85, h.boy * (0.5 + 0.035 * dal(t * 1.1)), b.n.z + h.boy * 0.36, 0.25];
    k.el[i] += a;
    k.yt -= 4 * s * a;
    k.bx += 7 * s * a;
    k.by -= 5 * a;
    k.kd += 26 * dal(t * 2.3) * z;
    k.ku += 6 * a;
  },
  // oyuna çağırır: göğsünü birden yere indirir, kıçı havada kuyruk sallar, iki yana kıpırdanır
  reverans: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.32, t) * yum(0, 0.38, s - t),
      f = yum(0.35, 0.6, t) * yum(0.3, 0.5, s - t),
      v = dal(t * 1.25);
    k.sk = max(k.sk, a);
    k.ei += 15 * a;
    k.y -= (0.115 - 0.01 * abs(dal(t * 1.25 + 0.25)) * f) * a;
    k.gz -= 0.13 * a;
    for (const i of [0, 1]) k.a[i][2] += 0.17 * a;
    k.by -= 24 * a;
    k.bd += 13 * v * f;
    k.bx += 9 * dal(t * 1.25 + 0.2) * f;
    k.yt += 2.5 * v * f;
    k.ku -= 8 * a;
    k.kk += 22 * a;
    k.kd += 34 * dal(t * 3.1) * a;
  },
  // yatarken çenesini ön patilerinin üstüne koyar, gözleriyle çevreyi izler
  cenePati: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 1.4, t) * yum(0, 1.1, s - t);
    cenePati(k, a);
    k.go += (0.35 + 0.2 * dal(t * 0.13)) * a;
    k.ku += 8 * max(0, dal(t * 0.31)) * a;
    k.kd += 10 * dal(t * 0.9) * max(0, dal(t * 0.12)) * z;
  },
  // kulak kesilir: başı yükselir, donar, kulakları öne gelir
  dinle: (k, u, z, t, h) => {
    const a = yum(0, 0.08, u) * yum(1, 0.88, u);
    k.by -= 12 * a;
    k.bas += 5 * a;
    k.ku -= 22 * a;
    k.kk += 16 * a;
    k.kd *= 1 - a;
    k.y += 0.02 * a;
  },
  // oturup arka ayağıyla kulağının arkasını kaşır
  kasin: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0.1, 0.7, t) * yum(0.05, 0.6, s - t),
      f = a * yum(0.6, 0.9, t) * yum(0.5, 0.8, s - t) * (dal(t * 0.42 - 0.1) > -0.75 ? 1 : 0.25),
      i = h.yan > 0 ? 2 : 3,
      y = i === 2 ? 1 : -1,
      v = dal(t * 5.2);
    // başını o yana eğip patisine getirir; pati kulağın dibine, erişmezse boynun yanına değer
    const e = (h.kulKem ??= h.kulak.map((q) => h.P[q].kem))[(h.M[h.P[h.kulak[0]].kem].elements[12] > 0) === (y > 0) ? 0 : 1],
      m = h.F[e].elements;
    h.elY[i] = [m[12] + y * 0.03, m[13] - 0.035 + 0.016 * v * f, m[14] - 0.05 + 0.014 * v * f, -0.75];
    k.el[i] += a;
    k.by += (30 + 1.2 * v * f) * a;
    k.bd += y * 50 * a;
    k.bx -= y * 30 * a;
    k.ei += 4 * a;
    k.yt += y * 5 * a;
    k.bas -= 6 * a;
    k.go += 0.7 * a;
    k.kd += 14 * dal(t * 1.1) * z;
  },
  gobek: (k, u, z, t, h) => {
    // yatarken sırtüstü döner, patiler havada, iki yana kıvrılır
    const a = ara(u, 0, 0, 0.2, 1, 0.8, 1, 1, 0) * h.yan,
      w = yum(0.2, 0.3, u) * yum(0.8, 0.7, u);
    k.rz += 158 * a + 13 * dal(t * 0.8) * w;
    k.by += 50 * abs(a); // başını kaldırır: sırtı boydan boya yere değer
    k.bas -= 10 * abs(a);
    k.ei += 3 * abs(a);
    k.bd += 16 * dal(t * 0.8 + 0.2) * w;
    k.bx += 12 * dal(t * 0.8) * w;
    k.kd += 34 * dal(t * 1.9) * w;
    k.kk += 14 * abs(a);
    k.go += 0.75 * w;
  },
  kuyrukKov: (k, u, z, t, h) => {
    const a = z * h.yan;
    k.bd += 46 * a;
    k.bz += 26 * a;
    k.by += 10 * z;
    k.yt -= 5 * a;
    k.kd += (50 + 12 * dal(t * 2.6)) * a;
  },
  sevincZip: (k, u, z, t, h) => {
    // ön patilerinin üstünde kısa sekmeler; havada kalış gerçek zamanla ölçülür
    const T = 0.62,
      s = t / max(u, 1e-4),
      n = floor((s - 0.25) / T),
      i = floor(t / T),
      q = t / T - i;
    k.kd += 34 * dal(t * 2.7) * z;
    k.kk += 14 * z;
    k.by -= 5 * z;
    if (i >= n) return;
    const e = q < 0.34 ? -sin((PI * q) / 0.34) : q > 0.86 ? -0.75 * sin((PI * (q - 0.86)) / 0.14) : 0,
      v = q > 0.34 && q < 0.86 ? (q - 0.34) / 0.52 : -1;
    k.y += 0.13 * e;
    k.ei += 2 * e;
    k.ku += 6 * e;
    if (v >= 0) {
      k.uc += 1.36 * v * (1 - v);
      k.ei -= 9 * dal(v * 0.5 + 0.25) * 0.8;
      k.ku += 14 * sin(PI * v);
      k.ry += (i % 2 ? -1 : 1) * 5 * sin(PI * v);
      for (const j of [0, 1]) ((k.a[j][1] += 0.2 * sin(PI * v)), (k.a[j][2] += 0.06 * sin(PI * v)));
      for (const j of [2, 3]) ((k.a[j][1] += 0.1 * sin(PI * v)), (k.a[j][2] -= 0.1 * sin(PI * v)));
    }
  },
  // çömelip atlar: 0,26 saniyede yaylanır, havada toplanır, inerken esner
  cokSicra: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      c = t < 0.26 ? sin((PI * t) / 0.3) : 0,
      v = max(0, min(1, (t - 0.26) / (s * 0.5))),
      i = sin(PI * v);
    k.y -= 0.12 * c;
    k.ei += 4 * c - 15 * dal(v * 0.5 + 0.25) * i;
    k.ku += 14 * i - 6 * c;
    k.by -= 6 * i;
    for (const j of [2, 3]) k.a[j][2] -= 0.6 * i * (1 - v);
    for (const j of [0, 1]) ((k.a[j][2] += 0.25 * i), (k.a[j][1] += 0.15 * i));
  },
  // tavşan
  binki: (k, u, z, t, h) => {
    // sevinç sıçrayışı: havada gövdesini burar, arka ayaklarını savurur
    const T = 1.05,
      q = kes(t / T),
      s = t / max(u, 1e-4),
      y = (floor(t / T) % 2 ? -1 : 1) * h.yan;
    if (floor(t / T) >= floor((s + 0.05) / T)) return;
    const c = q < 0.26 ? -sin((PI * q) / 0.26) : q > 0.7 && q < 0.88 ? -0.8 * sin((PI * (q - 0.7)) / 0.18) : 0,
      v = q >= 0.26 && q <= 0.7 ? (q - 0.26) / 0.44 : -1;
    k.y += 0.1 * c;
    k.ei += 5 * c;
    k.ku -= 10 * c;
    if (v < 0) return;
    const e = sin(PI * v);
    k.uc += 7.6 * v * (1 - v);
    k.ei -= 16 * dal(v * 0.5 + 0.25) * yum(0, 0.16, v) * yum(1, 0.84, v);
    k.rz += 26 * e * y;
    k.ry += 30 * dal(v) * y;
    k.bd -= 26 * e * y;
    k.bx -= 14 * e * y;
    k.ku += 22 * e;
    for (const j of [2, 3]) ((k.a[j][2] -= 0.75 * yum(0.08, 0.5, v) * yum(1, 0.58, v)), (k.a[j][1] += 0.2 * e), (k.a[j][0] -= 0.35 * e * y));
    for (const j of [0, 1]) ((k.a[j][1] += 0.12 * e), (k.a[j][2] -= 0.12 * e));
  },
  kaz: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.14, 1, 0.84, 1, 1, 0),
      d = a * (dal(t * 0.55) > -0.72 ? 1 : 0.15);
    h.kazS = yakla(h.kazS || 0, d, 1, 0.1);
    for (const i of [0, 1]) {
      const q = kes(t * 4.2 + i * 0.5),
        v = q < 0.4 ? yum(0, 0.4, q) : 1 - yum(0.4, 1, q);
      k.a[i][2] += (0.75 * v - 0.05) * h.kazS;
      k.a[i][1] += (q < 0.4 ? 0.55 * sin((PI * q) / 0.4) : 0.08) * h.kazS;
    }
    k.ei -= 3 * a;
    k.y += 0.36 * a + 0.04 * dal(t * 8.4) * h.kazS;
    k.yt += 1.5 * dal(t * 4.2) * h.kazS;
    k.by += 9 * a;
    k.ku += 9 * a;
  },
  devril: (k, u, z, t, h) => {
    // keyfi yerinde tavşan yattığı yerde birden yana devrilir, ayaklarını uzatır, bir süre öyle kalır
    const s = t / max(u, 1e-4),
      a = yum(0.1, 0.55, t) * yum(0, 0.6, s - t),
      g = max(0, 1 - abs(t - 0.62) / 0.3); // yere değince hafif yaylanır
    k.rz += (76 - 6 * g) * a * h.yan;
    k.by += 10 * a;
    k.bx -= 16 * a * h.yan;
    k.go += 0.62 * a * yum(1, 2, t) * yum(0.6, 1.2, s - t);
    k.ku += 14 * a;
  },
  yuzYika: (k, u, z, t, h) => {
    // arka ayakları üstünde oturup ön patileriyle yüzünü siler
    const a = ara(u, 0, 0, 0.16, 0, 0.27, 1, 0.76, 1, 0.86, 0, 1, 0);
    if (!h.F || a <= 0) return;
    const p = h.agizYer((h.yzP ||= V())),
      o = h.H;
    for (const i of [0, 1]) {
      const s = i ? -1 : 1,
        q = t * 1.7 + i * 0.12,
        y = 0.5 + 0.5 * cos(TAU * q);
      h.elY[i] = [p.x + s * o * (0.2 + 0.05 * y), p.y + o * (-0.12 + 0.42 * y), p.z - o * (0.02 + 0.3 * y), -0.9];
      k.el[i] += a;
    }
    k.by += (13 + 6 * dal(t * 1.7 + 0.2)) * a;
    k.bas += 8 * a;
    k.bx += 5 * dal(t * 0.5) * a;
    k.go += 0.9 * a;
    k.ku += 10 * a;
  },
  // kartal
  suzul: (k, u, z, t, h) => {
    k.yt += 13 * dal(t * 0.28) * z * h.yan;
    k.bd += 9 * dal(t * 0.3) * z;
  },
  daire: (k, u, z, t, h) => {
    k.yt += 24 * z * h.yan;
    k.ei += 4 * z;
    k.bd -= 8 * z * h.yan;
  },
  dalis: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.28, 1, 0.62, -0.8, 1, 0);
    k.ei += 22 * a;
    k.y -= 0.12 * a;
  },
};
// kuşun kendi hareketleri: hayvan.a.iki ise üsttekilerin yerine geçer
const vur = (x) => ara(x, 0, 0, 0.38, 1, 0.5, 1, 1, 0); // gaga vuruşu: hızlı iner, kalkar
export const KUS = {
  ye: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.7, t) * yum(0, 0.7, s - t),
      q = kes(t * 2.1);
    k.ei += h.a.yeEi * a;
    k.by += (h.a.yeE - 9 + 13 * vur(q)) * a;
    k.bas += (-34 + 7 * vur(q)) * a;
    k.bz += 9 * dal(floor(t * 0.7) * 0.37) * a;
    k.kk += 14 * a;
    k.oku = max(k.oku, a);
  },
  // yudum alır, başını kaldırıp yutar
  yudum: (k, u, z, t, h) => {
    const s = t / max(u, 1e-4),
      a = yum(0, 0.7, t) * yum(0, 0.6, s - t),
      q = kes(t / 2.1),
      i = ara(q, 0, 0, 0.12, 1, 0.42, 1, 0.58, 0, 1, 0),
      y = ara(q, 0.45, 0, 0.62, 1, 0.88, 1, 1, 0);
    k.ei += (12 + 18 * i) * a;
    k.by += (10 + (h.a.yeE - 12) * i - 6 * y) * a;
    k.bas += (-32 * i - 46 * y + 3 * dal(t * 3) * i) * a;
    k.kk += 8 * a;
    k.oku = max(k.oku, a);
  },
  otla: (k, u, z, t, h) => {
    // birkaç gaga, sonra başını kaldırıp bakar
    const s = t / max(u, 1e-4),
      a = yum(0, 0.6, t) * yum(0, 0.6, s - t) * (1 - 0.94 * ara(kes(t / 3.4), 0, 0, 0.66, 0, 0.76, 1, 0.93, 1, 1, 0)),
      q = kes(t * 2.3);
    k.ei += h.a.yeEi * a;
    k.by += (h.a.yeE - 14 + 22 * vur(q)) * a;
    k.bas += (-34 + 9 * vur(q)) * a;
    k.bz += 14 * dal(floor(t * 1.15) * 0.37) * a;
    k.kk += 14 * a;
    k.oku = max(k.oku, a);
  },
  // eşelenme: bir ayak iki kez, sonra öteki; ayak öne uzanır, yeri çekerek geriye savurur; arada yere bakar
  esele: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.12, 1, 0.9, 1, 1, 0),
      w = u * 4.6 - 0.35,
      i = (floor(max(0, w) / 1.1) + (h.yan > 0 ? 0 : 1)) % 2,
      e = kes(max(0, w) / 1.1),
      c = yum(0, 0.08, e) * yum(0.86, 0.76, e) * (w > 0 && u < 0.88 ? 1 : 0),
      q = kes(e * 2.6),
      f = ara(q, 0, 0, 0.3, 1, 0.62, -1, 1, 0);
    k.a[i][2] += (0.3 * f - 0.1) * c * a;
    k.a[i][1] += (0.1 + 0.26 * ara(q, 0, 0.4, 0.22, 0.9, 0.36, 0, 0.55, 0, 0.7, 1, 1, 0.4)) * c * a;
    k.yt += (i ? 1 : -1) * 6 * c * a;
    k.gx += (i ? 1 : -1) * 0.22 * c * a;
    k.ei += (16 + 4 * dal(q)) * a;
    k.y -= 0.04 * a;
    k.by += 34 * a + 30 * yum(0.86, 0.95, e) * a;
    k.bas += 14 * a;
    k.kk += 12 * a;
    k.oku = max(k.oku, a);
  },
  // tüy düzeltme: başını arkaya çevirip göğsünü, kanadını gagalar
  temizle: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.16, 1, 0.44, 1, 0.52, 0.55, 0.6, 1, 0.86, 1, 1, 0),
      y = h.yan * (u < 0.52 ? 1 : 0.6);
    k.bd += (u < 0.52 ? 128 : 60) * h.yan * a;
    k.by += (u < 0.52 ? 26 : 62) * a + 5 * dal(t * 3.1) * a;
    k.bz += 26 * y * a;
    k.bas += (18 + 6 * dal(t * 4.3)) * a;
    k.bx += 8 * y * a;
    k.kab += 0.55 * a;
    k.yt -= 4 * y * a;
    k.oku = max(k.oku, a);
  },
  // kabarıp silkinme
  silkin: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.3, 1, 0.8, 1, 1, 0),
      b = yum(0.24, 0.36, u) * yum(0.82, 0.66, u);
    k.kab += 1.15 * a;
    k.ei += 6 * a;
    k.by += 10 * a;
    k.yt += 5 * dal(t * 6.2) * b;
    k.yw += 6 * dal(t * 6.2 + 0.2) * b;
    k.bx += 17 * dal(t * 6.2 - 0.15) * b;
    k.kd += 30 * dal(t * 6.2 - 0.3) * b;
    k.ac += 0.08 * b;
  },
  kanatCirp: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.2, 1, 0.78, 1, 1, 0);
    k.ac += a;
    k.kn += 44 * dal(t * 4.4) * a;
    k.ei -= 14 * a;
    k.y += (0.1 + 0.05 * dal(t * 4.4 + 0.4)) * a;
    k.by -= 16 * a;
    k.kk -= 10 * a;
    k.oku = max(k.oku, 0.7 * a);
  },
  zipla: (k, u, z, t, h) => {
    HAREKET.zipla(k, u, z, t, h);
    k.ac += 0.55 * z;
    k.kn += 34 * dal(t * 4.8) * z;
  },
  // gıdaklama: baş her seste ileri atılır
  seslen: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.12, 1, 0.9, 1, 1, 0);
    k.by -= 9 * a;
    k.bas -= (3 + 9 * h.agiz) * a;
    k.boz += 0.1 * h.agiz * a;
    k.boy += 0.06 * a;
    k.kk += 8 * h.agiz * a;
  },
  // yumurtlarken: kabarır, küçük küçük kıpırdar, sonunda bir an dikleşir
  kulucka: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.14, 1, 0.92, 1, 1, 0),
      w = yum(0.1, 0.2, u) * yum(0.62, 0.5, u),
      it = ara(u, 0.62, 0, 0.72, 1, 0.8, 1, 0.88, 0);
    k.kab += (0.75 + 0.35 * it) * a;
    k.yw += 7 * dal(t * 1.5) * w;
    k.yt += 4 * dal(t * 1.5 + 0.25) * w;
    k.kd += 16 * dal(t * 1.5 + 0.4) * w;
    k.y += 0.1 * it + 0.012 * dal(t * 5) * it;
    k.ei -= 9 * it;
    k.kk += 16 * it;
    k.by -= 6 * it;
  },
  // yumurtasına bakar: başını uzatır, bir o gözüyle bir bu gözüyle bakar
  yumurtaBak: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.16, 1, 0.86, 1, 1, 0),
      y = ara(u, 0.2, 0, 0.27, 1, 0.5, 1, 0.57, -1, 0.82, -1, 0.9, 0);
    k.by += 40 * a;
    k.ei += 8 * a;
    k.bas += 8 * a;
    k.bz += 32 * y * a;
    k.bx += 18 * y * a;
    k.oku = max(k.oku, a);
  },
  // toz banyosu (yatarken): yan yatar, kanadıyla ve ayağıyla tozu üstüne savurur
  tozban: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.1, 1, 0.9, 1, 1, 0),
      y = h.yan * ara(u, 0, 1, 0.46, 1, 0.56, -1, 1, -1),
      v = kes(t * 0.55),
      s = yum(0, 0.1, v) * yum(0.62, 0.5, v);
    k.kab += 0.95 * a;
    k.yt += (15 * y + 3 * dal(t * 4.6) * s) * a;
    k.yw += 5 * dal(t * 2.3) * s * a;
    k.ac += 0.2 * a * (0.5 + s);
    k.kn += 26 * dal(t * 4.6) * s * a;
    k.by += 34 * a;
    k.bd += 34 * y * a + 6 * dal(t * 2.3) * s;
    k.bx += 16 * y * a;
    k.kd += 14 * dal(t * 2.3) * s;
  },
  // tek ayak üstünde dinlenir: ötekini karnının tüylerine çeker, hafifçe kabarır, başını omzuna gömer
  tekAyak: (k, u, z, t, h) => {
    const i = h.yan > 0 ? 0 : 1,
      g = ara(u, 0, 0, 0.12, 1, 0.9, 1, 1, 0),
      a = ara(u, 0.05, 0, 0.2, 1, 0.86, 1, 0.97, 0);
    k.gx += (i ? 1 : -1) * 0.3 * g;
    k.yt += (i ? 1 : -1) * 3 * g;
    k.a[i][1] += 0.5 * a;
    k.a[i][2] += 0.06 * a;
    k.kab += 0.4 * a;
    k.boy -= 0.05 * a;
    k.y += 0.004 * dal(t * 0.4) * a;
    k.bz += 14 * dal(floor(t * 0.8) * 0.41) * a;
  },
  surtun: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.15, 1, 0.88, 1, 1, 0);
    k.kab += 0.5 * a;
    k.y -= 0.12 * a;
    k.by += 6 * a;
    k.bd += 12 * dal(t * 0.6) * a;
    k.bx += 12 * dal(t * 0.6 - 0.12) * a;
    k.kk += 8 * a;
  },
  sevdir: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.18, 1, 0.85, 1, 1, 0);
    k.kab += 0.45 * a;
    k.y -= 0.16 * a; // tavuk sevilince çömelir
    k.ac += 0.07 * a;
    k.bx += 14 * a * h.yan;
    k.boy -= 0.03 * a;
    k.kk += 8 * a;
  },
  gerin: (k, u, z, t, h) => {
    // bir kanadını ve bacağını arkaya uzatır
    const a = ara(u, 0, 0, 0.3, 1, 0.7, 1, 1, 0),
      i = h.yan > 0 ? 0 : 1;
    k.a[i][2] -= 0.42 * a;
    k.a[i][1] += 0.12 * a;
    k.yt += (i ? 1 : -1) * 5 * a;
    k.gx += (i ? 1 : -1) * 0.2 * a;
    k.tek = i;
    k.ac += 0.62 * a;
    k.kn -= 26 * a;
    k.ei += 7 * a;
    k.by += 8 * a;
  },
};
export const KART = {
  // dokunuşta sırayla: her dokunuş ikişer üçer hareket
  kopek: "kuyruk yuru yan sevincZip sevdir gerin silkin kokla",
  inek: "seslen kuyruk otla yuru bak basSalla",
  at: "basSalla yuru esele kuyruk bak silkin",
  koyun: "seslen yuru otla kulak bak silkin",
  keci: "yan yuru zipla otla esele silkin",
  tavsan: "kulak yuru dikil kokla binki yuzYika",
  geyik: "bak yuru kulak otla kaldir esele",
  fil: "hortum yuru sallan kulak ot basSalla",
  deve: "basSalla yuru otla bak yan kaldir",
  zurafa: "bak yuru otla kuyruk kaldir yan",
  penguen: "kanatCirp yuru silk bak temizle dans",
  kartal: "daire suzul dalis daire suzul",
  tavuk: "kanatCirp yuru otla esele temizle silkin",
};

const al = (a, i, j) => (j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i));
const POZ = new Set([
  "ye",
  "durt",
  "otla",
  "kaz",
  "binki",
  "kokla",
  "yerdenAl",
  "gobek",
  "devril",
  "cenePati",
  "kasin",
  "kanatCirp",
  "dans",
  "yakala",
]); // tavşan ve köpek bunlarda kendi bakınma klibini durdurur
const KLIP_ES = { yuzYika: "dikil" }; // bu hareket şu klibin üstünde oynar
const SON = 0.45; // yarıda kesilen hareketin sönme süresi
/* ---- hayvan ---- */
export class Hayvan {
  constructor(id, gltf) {
    const a = (this.a = AYAR[id]),
      sc = gltf.scene;
    this.id = a.kim || id;
    this.dn = DINAMIK[id];
    this.s = {};
    this.t = 0;
    this.yan = 1;
    this.agiz = 0;
    this.kok = new T.Group();
    this.govde = new T.Group();
    this.kok.add(this.govde);
    // klipler
    this.mx = new T.AnimationMixer(sc);
    this.klip = {};
    let KL = gltf.animations;
    if (id === "tavsan") {
      const c = KL[0],
        b = (ad, x, y) => T.AnimationUtils.subclip(c, ad, x * 30, y * 30, 30);
      KL = [b("dur", 0, 8.9), b("dikil", 9.1, 13.2), b("sekis", 3.8, 3.9), b("poz", 0, 0.05)];
    }
    // köpeğin bakınma klibi arada başını eğer: yerken, topu alırken ve yatarken durur ki ağzı yerini bulsun
    if (id === "kopek") KL = [...KL, T.AnimationUtils.subclip(KL[0], "poz", 105, 107, 30)];
    // penguenin boşta klibi arada kanadını kıvırır, başını çevirir: yerken ve kanat çırparken durur
    if (id === "penguen")
      KL = [
        ...KL,
        T.AnimationUtils.subclip(
          KL.find((c) => c.name === "dur"),
          "poz",
          120,
          122,
          30,
        ),
      ];
    for (const c of KL) {
      const q = (this.klip[c.name] = this.mx.clipAction(c));
      q.play();
      q.setEffectiveWeight(0);
    }
    this.ana = this.klip.dur || this.klip.uc || null;
    if (id === "tavsan") this.ana.setLoop(T.LoopPingPong, Infinity); // bakınma klibinin sonu başına uymaz: geri sarınca baş sıçramaz
    this.simdi = this.ana;
    if (this.ana) this.ana.setEffectiveWeight(1);
    this.mx.update(0);
    sc.updateMatrixWorld(true);
    // kemikler ve parçalar
    const K = (this.K = []),
      no = (this.no = new Map());
    sc.traverse((x) => {
      if (x.isBone) {
        no.set(x, K.length);
        K.push(x);
      }
    });
    const bul = (p) => {
      const q = K.find((x) => x.name.includes(p));
      if (!q) throw Error(id + " kemik yok: " + p);
      return no.get(q);
    };
    const P = (this.P = [{ ad: "govde", ust: -1, kem: -1 }]),
      par = (this.par = new Int16Array(K.length).fill(-1)),
      ac = (ad, ust, kem, baska = []) => {
        const i = P.push({ ad, ust, kem }) - 1;
        par[kem] = i;
        for (const b of baska) par[b] = i;
        return i;
      };
    const zin = (ad, L, ust = 0) => (L || []).map((n, i) => (ust = ac(ad + i, ust, bul(n))));
    this.bel = zin("bel", a.bel);
    this.boyun = zin("boyun", a.boyun, this.bel.at(-1) ?? 0);
    this.bas = ac("bas", this.boyun.at(-1), bul(a.bas), (a.basEk || []).map(bul));
    if (a.cene) this.cene = ac("cene", this.bas, bul(a.cene), (a.ceneEk || []).map(bul));
    this.kulak = (a.kulak || []).map((n) => ac("kulak", this.bas, bul(n)));
    this.kulakUc = (a.kulakUc || []).map((L, i) => L.map((n) => ac("kulakUc", this.kulak[i], bul(n))));
    this.kuyruk = zin("kuyruk", a.kuyruk);
    this.hortum = zin("hortum", a.hortum, this.bas);
    this.kanat = (a.kanat || []).map((n) => ac("kanat", this.bel[0] ?? 0, bul(n)));
    this.ayakP = (a.ayak || []).map((n) => ac("ayak", 0, bul(n)));
    this.acilir = (a.acilir || []).map((n) => ac("kanat", 0, bul(n)));
    this.kanatKapak = (a.kapak || []).map((n) => ac("kapak", this.bas, bul(n)));
    // göz kapakları ve tavşanın oynayan burnu başa bağlı küçük parçalardır
    this.kapak = [];
    if (a.goz?.ust)
      for (const [i, L] of [a.goz.ust, a.goz.alt].entries())
        L.forEach((n, j) => this.kapak.push({ p: ac("goz", this.bas, bul(n)), aci: a.goz.a[i], g: bul(j ? a.goz.sol : a.goz.sag) }));
    if (a.burun) this.burunP = ac("burun", this.bas, bul(a.burun));
    this.B = (a.bacak || []).map((b) => {
      const n = b.k.length + 2,
        e = b.e.map(bul),
        p = [];
      for (let i = 0; i < n; i++) p.push(ac("bacak", 0, e[i], i === n - 1 ? e.slice(n) : []));
      return { p, on: 0, fl: 0, e: e.slice(0, n), k: b.k, q: e.slice(0, n).map(() => V()), c: e.slice(0, n).map(() => V()) };
    });
    // atası parça olan kemik o parçaya uyar
    const isle = (x, u) => {
      const i = no.get(x);
      if (i !== undefined) {
        if (par[i] < 0) par[i] = u;
        u = par[i];
      }
      for (const c of x.children) isle(c, u);
    };
    isle(sc, 0);
    // ağlar: iskelet hesabı burada yapılır, çizici yalnız gösterir
    this.ag = [];
    sc.traverse((x) => {
      if (x.isMesh) this.ag.push(x);
    });
    this.IB = new Map();
    const ust = (x) => {
      while (x && !x.isBone) x = x.parent;
      return x;
    };
    const N0 = new T.Matrix4().makeRotationY(-a.on * D);
    this.N = N0;
    this.M = K.map(() => new T.Matrix4());
    this.kemikle();
    // ölçü: başlangıç duruşunun gerçek noktaları
    const nok = [];
    const v = V(),
      w = V(),
      m = new T.Matrix4();
    for (const g of this.ag) {
      const pz = g.geometry.attributes.position,
        J = g.geometry.attributes.skinIndex,
        W = g.geometry.attributes.skinWeight,
        st = max(1, floor(pz.count / 6000));
      for (let i = 0; i < pz.count; i += st) {
        v.fromBufferAttribute(pz, i);
        if (g.isSkinnedMesh) {
          w.set(0, 0, 0);
          let en = 0,
            eb = 0;
          for (let j = 0; j < 4; j++) {
            const q = al(W, i, j);
            if (!q) continue;
            const b = no.get(g.skeleton.bones[al(J, i, j)]);
            m.multiplyMatrices(this.M[b], g.skeleton.boneInverses[al(J, i, j)]);
            w.addScaledVector(v.clone().applyMatrix4(m), q);
            if (q > en) ((en = q), (eb = b));
          }
          nok.push([w.clone(), eb]);
        } else nok.push([v.clone().applyMatrix4(m.multiplyMatrices(N0, g.matrixWorld)), no.get(ust(g)) ?? -1]);
      }
    }
    const ky = nok.map((q) => q[0].y).sort((p, q) => p - q),
      alt = ky[0],
      boy = a.ucan
        ? (() => {
            const k = new T.Box3().setFromPoints(nok.map((q) => q[0]));
            return (k.max.x - k.min.x) / 2;
          })()
        : ky.at(-1) - alt,
      S = a.boy / boy;
    let ort = V();
    if (this.B.length) {
      for (const b of this.B) ort.add(v.setFromMatrixPosition(this.M[b.e.at(-1)]));
      ort.multiplyScalar(1 / this.B.length);
    } else {
      const k = new T.Box3().setFromPoints(nok.map((q) => q[0]));
      k.getCenter(ort);
      if (a.ucan) ort.setFromMatrixPosition(this.M[bul("Bip01_Spine")]);
      if (a.klipli) {
        ort.set(0, 0, 0);
        let n = 0;
        for (const [q] of nok)
          if (q.y < alt + boy * 0.06 && q.z > -1e9) {
            ort.add(q);
            n++;
          }
        ort.multiplyScalar(1 / n);
      }
    }
    const y0 = a.ucan ? ort.y : alt;
    this.N = new T.Matrix4()
      .makeScale(S, S, S)
      .multiply(new T.Matrix4().makeTranslation(-ort.x, -y0, -ort.z))
      .multiply(N0);
    this.kemikle();
    const q0 = new T.Matrix4().makeScale(S, S, S).multiply(new T.Matrix4().makeTranslation(-ort.x, -y0, -ort.z));
    for (const q of nok) q[0].applyMatrix4(q0);
    const kutu = (this.kutu = new T.Box3().setFromPoints(nok.map((q) => q[0])));
    this.boy = a.boy;
    this.nok = nok;
    // ayak bilgisi: bilek yüksekliği, tırnak ucu, doğal basma yeri
    for (const b of this.B) {
      const A = v.setFromMatrixPosition(this.M[b.e.at(-1)]).clone(),
        pa = b.p.at(-1);
      let yl = 1e9,
        zu = -1e9;
      const L = nok.filter((q) => par[q[1]] === pa);
      for (const [q] of L) yl = min(yl, q.y);
      for (const [q] of L) if (q.y < yl + max(0.004, (A.y - yl) * 0.35)) zu = max(zu, q.z);
      b.by = A.y - (L.length > 3 ? yl : 0);
      b.tz = L.length > 3 ? max(0.0, (zu - A.z) * 0.8) : 0;
      b.n = V(A.x, 0, A.z);
      b.say = L.length;
      b.kal = V().setFromMatrixPosition(this.M[b.e[0]]);
      b.uz = 0;
      for (let i = 1; i < b.e.length; i++)
        b.uz += V()
          .setFromMatrixPosition(this.M[b.e[i]])
          .distanceTo(V().setFromMatrixPosition(this.M[b.e[i - 1]]));
      b.x = 0;
      b.z = 0;
      b.yw = 0;
      b.fz = 0;
      b.hav = 0;
      b.k0 = [0, 0, 0];
      b.h = 0;
      b.pt = 0;
    }
    this.B.forEach((b, i) => {
      b.on = i < 2 && !a.iki;
    });
    if (this.B.length) {
      this.H = this.B.reduce((t, b) => t + b.kal.y, 0) / this.B.length;
      this.once = this.B.map((b) => b.n.clone());
      for (const [i, j] of [
        [0, 1],
        [2, 3],
      ]) {
        if (!this.B[j]) continue;
        const p = this.B[i].n,
          q = this.B[j].n,
          z = (p.z + q.z) / 2,
          x = (abs(p.x) + abs(q.x)) / 2;
        p.z = q.z = z;
        p.x = x * sign(p.x);
        q.x = x * sign(q.x);
      }
      this.govdeBoy = a.iki ? a.boy * 0.3 : this.B[0].n.z - this.B[2].n.z;
    } else {
      this.H = a.boy * 0.4;
      this.govdeBoy = a.boy * 0.4;
    }
    // yatınca yere değecek yer (karın) ve burnun ucu
    {
      const on_ = a.iki ? 0.5 * this.H : this.B[0]?.n.z,
        ar_ = a.iki ? -0.5 * this.H : this.B[2]?.n.z,
        G = nok
          .filter((q) => par[q[1]] <= 0 && (!this.B.length || (q[0].z < on_ + 0.1 * this.H && q[0].z > ar_ - 0.1 * this.H)))
          .map((q) => q[0].y)
          .sort((x, y) => x - y);
      this.karin = G[floor(G.length * 0.03)] || 0;
      const bi = P[this.bas].kem,
        L = nok
          .filter((q) => par[q[1]] === this.bas || par[q[1]] === this.cene || /goz|burun/.test(P[par[q[1]]]?.ad))
          .map((q) => q[0])
          .sort((x, y) => y.z - x.z),
        n = max(1, floor(L.length * 0.04));
      this.burun = V();
      for (let i = 0; i < n; i++) this.burun.add(L[i] || V());
      this.burun.multiplyScalar(1 / n).applyMatrix4(this.M[bi].clone().invert());
    }
    // yere oturtmak için seyrek noktalar, bağlı oldukları kemiğe göre
    {
      const I = this.M.map((m) => m.clone().invert()),
        st = max(1, floor(nok.length / 420));
      this.yerN = nok.filter((q, i) => i % st === 0 && q[1] >= 0).map(([p, b]) => [p.clone().applyMatrix4(I[b]), b]);
      // yana devrilen hayvanın bacağı minderde ezilir: gövdeyi yerden bacak değil sırt taşır
      this.yerPay = this.yerN.map(([, b]) => (["kopek", "tavsan"].includes(id) && this.B?.some((x) => x.p.includes(par[b])) ? a.boy * 0.07 : 0));
    }
    for (const q of this.kapak) {
      const c = V().setFromMatrixPosition(this.M[q.g]),
        d = V()
          .setFromMatrixPosition(this.M[no.get(K[q.g].children.find((x) => x.isBone))])
          .sub(c);
      q.ax = V(0, 1, 0).cross(d.normalize()).normalize();
    }
    this.goz = 0;
    this.kirp = 1;
    if (a.ceneKlip && this.cene) {
      // çenenin kapalı hâli: klibin en kapalı anı
      const m = (this.cm = new T.Matrix4()),
        e = new T.Euler();
      let en = 1e9;
      for (let i = 0; i < 110; i++) {
        this.ana.time = i / 10;
        this.mx.update(0);
        sc.updateMatrixWorld(true);
        this.kemikle();
        m.copy(this.M[P[this.bas].kem]).invert().multiply(this.M[P[this.cene].kem]);
        e.setFromRotationMatrix(m);
        const u = e.x + 0.4 * (abs(e.y) + abs(e.z));
        if (u < en) {
          en = u;
          m.decompose((this.ceneQ = [V(), new T.Quaternion(), V()])[0], this.ceneQ[1], this.ceneQ[2]);
        }
      }
      this.ana.time = 0;
      this.mx.update(0);
      sc.updateMatrixWorld(true);
      this.kemikle();
    }
    this.otur = this.oturS = 0; // köpek oturması
    this.kayis = this.kaySS = 0; // penguenin karnı üstünde kayması
    this.ucS = 0;
    this.elY = [];
    this.yatis = this.uyku = 0;
    this.yatS = this.uykuS = 0;
    this.basOl = 1;
    for (const g of this.ag)
      if (!g.isSkinnedMesh) {
        const u = ust(g) ?? K[P[this.bas].kem];
        g.ustKemik = no.get(u);
        g.yerel = u.matrixWorld.clone().invert().multiply(g.matrixWorld);
      }
    // çizim ağları kök altına alınır
    for (const g of this.ag) {
      g.removeFromParent();
      g.frustumCulled = false;
      g.castShadow = true;
      g.matrixAutoUpdate = true;
      g.position.set(0, 0, 0);
      g.quaternion.identity();
      g.scale.set(1, 1, 1);
      this.govde.add(g);
      const M = g.material;
      M.metalness = 0;
      if (id === "tavuk") M.side = T.DoubleSide; // kuyruğunun dibinde iç yüz görünür, yoksa delik olur
      M.roughness = M.name === "goz" ? 0.12 : M.name === "yele" ? 0.62 : 0.82;
      if (M.map) M.map.anisotropy = 8;
      if (M.normalMap) M.normalMap.anisotropy = 4;
    }
    // kapağı olmayan göze (inek) ince bir kapak takılır: arkada durur, kapanınca öne döner
    this.ekKapak = [];
    if (a.goz?.ekle) {
      const m = new T.MeshStandardMaterial({ color: a.goz.ekle, roughness: 0.85, side: T.DoubleSide });
      for (const n of [a.goz.sag, a.goz.sol]) {
        const b = bul(n),
          c = V().setFromMatrixPosition(this.M[b]),
          y = c.x > (this.B[0].n.x + this.B[1].n.x) / 2 ? 1 : -1,
          g = new T.Mesh(new T.SphereGeometry(a.goz.r, 18, 10, 0, TAU, 0, PI / 2), m);
        g.frustumCulled = false;
        g.ustKemik = no.get(K[P[this.bas].kem]);
        g.y0 = this.M[g.ustKemik]
          .clone()
          .invert()
          .multiply(new T.Matrix4().makeTranslation(c.x, c.y, c.z));
        g.yerel = g.y0.clone();
        g.yan = y;
        this.govde.add(g);
        this.ag.push(g);
        this.ekKapak.push(g);
      }
    }
    if (id === "zurafa") this.dilYap();
    this.kati = this.ag
      .filter((g) => !g.isSkinnedMesh)
      .map((g) => {
        g.matrixAutoUpdate = false;
        return g;
      });
    for (const g of this.ag)
      if (g.isSkinnedMesh) {
        g.bindMode = "detached";
        g.bindMatrix.identity();
        g.bindMatrixInverse.identity();
        const s = g.skeleton;
        s.kn = s.bones.map((b) => no.get(b));
        s.update = () => {
          if (s.boneTexture) s.boneTexture.needsUpdate = true;
        };
        if (!s.boneTexture) s.computeBoneTexture?.();
      }
    if (id === "geyik") this.boynuzBagla();
    if (id === "geyik" || id === "deve") this.deriDuzelt();
    this.Dl = P.map(() => new T.Matrix4());
    this.pos = V();
    this.yon = 0;
    this.saat = Math.random();
    this.vx = this.vz = this.wy = 0;
    this.sp = null;
    this.hz = 0;
    this.yw = 0;
    this.faz0 = a.faz || [0.25, 0.75, 0, 0.5];
    this.fark = 0;
    this.har = [];
    this.bakY = this.bakP = 0;
    this.don_ = 0;
    this.sek = 0;
    this.kos = 0;
    this.agizY = 0;
    this.yerles(true);
    this.aci0 = a.ucan ? 0.5 : 0.95;
    // kuş süzülürken kanadın açık olduğu an: ilk çırpışta uçların en uzak olduğu yer
    if (a.ucan) {
      const u = K.filter((x) => /Bone09_|Bone09_mirrored|Bone09\(/.test(x.name) || /Bone09/.test(x.name)),
        L = [];
      for (let i = 0; i < 100; i++) {
        this.ana.time = i / 60;
        this.mx.update(0);
        sc.updateMatrixWorld(true);
        const p = u.map((x) => V().setFromMatrixPosition(x.matrixWorld));
        L.push(p[0].distanceTo(p.at(-1)));
      }
      const en = max(...L.slice(0, 40)),
        t0 = L.indexOf(en);
      let t1 = t0 + 20;
      for (let i = t0 + 20; i < 100; i++) if (L[i] > L[t1]) t1 = i;
      this.suzT = t0 / 60;
      this.suzP = (t1 - t0) / 60;
      this.suzUc = L.map((x) => +x.toFixed(1));
      this.ana.time = 0;
      this.mx.update(0);
      this.kus = new Kus(this);
      this.guncelle(1e-4);
    }
    gorunum(this, id);
  }
  // klip ilerler; sk 1'e yaklaştıkça duruş başlangıç hâline yaklaşır, yerken yatarken baş kendi başına gezinmez
  sakinle(dt, sk) {
    const L = (this.sakL ||= this.K.filter((_, i) => !this.kuyruk.includes(this.par[i])).map((b) => ({
      b,
      q0: b.quaternion.clone(),
      p0: b.position.clone(),
      q: b.quaternion.clone(),
      p: b.position.clone(),
    })));
    if (this.sakV) for (const e of L) (e.b.quaternion.copy(e.q), e.b.position.copy(e.p));
    this.mx.update(dt);
    this.sakV = this.a.sakin && sk > 0.001;
    if (this.sakV)
      for (const e of L) {
        e.q.copy(e.b.quaternion);
        e.p.copy(e.b.position);
        e.b.quaternion.slerp(e.q0, sk);
        e.b.position.lerp(e.p0, sk);
      }
  }
  // kemiklerin gövde ölçüsündeki yeri (metre, ileri +z, yer y=0)
  kemikle() {
    for (let i = 0; i < this.K.length; i++) this.M[i].multiplyMatrices(this.N, this.K[i].matrixWorld);
  }
  // ayakları bulunduğu yere bastırır
  yerles(ilk = false) {
    const c = cos(this.yon),
      s = sin(this.yon);
    this.B.forEach((b, i) => {
      const n = ilk || !this.once ? (this.once?.[i] ?? b.n) : b.n;
      b.x = this.pos.x + n.x * c + n.z * s;
      b.z = this.pos.z - n.x * s + n.z * c;
      b.yw = this.yon;
      b.hav = 0;
      b.h = 0;
      b.pt = 0;
    });
    this.sp = null;
    this.vx = this.vz = this.wy = 0;
  }
  oyna(ad, sure = 1.8) {
    this.yon2 = -(this.yon2 || -1);
    const q = { ad, bas: this.t, sure, yan: this.yon2 };
    const es = KLIP_ES[ad] ?? ad;
    if (this.klip[es]) {
      const c = this.klip[es];
      c.reset();
      c.play();
      if (this.a.klipli) c.timeScale = min(1, c.getClip().duration / sure);
      q.klip = c;
    }
    this.har = this.har.filter((x) => {
      x.bit ??= this.t;
      return this.t - x.bit < SON;
    });
    this.har.push(q);
    return q;
  }
  dur() {
    for (const q of this.har) q.bit ??= this.t;
  }
  /* -- her karede: dt saniye. pos, yon dışarıdan değişir; ayaklar buna uyar -- */
  guncelle(dt) {
    this.t += dt;
    this.f1hiz = max(0.02, dt * (this.a.sek ? 13 : this.a.donK ? 24 : 15));
    const { a, B, H, P, Dl } = this,
      t = this.t,
      n = B.length || 4;
    // havadayken ve karnı üstünde kayarken ayaklar gövdeyle gider
    if (this.sp && (this.ucS > 0.004 || this.hava || this.kaySS > 0.02)) {
      const dx = this.pos.x - this.sp[0],
        dz = this.pos.z - this.sp[1],
        dy = sar(this.yon - this.sp[2]),
        c = cos(dy),
        s = sin(dy);
      for (const b of B) {
        const x = b.x - this.sp[0],
          z = b.z - this.sp[1];
        b.x = this.sp[0] + dx + x * c + z * s;
        b.z = this.sp[1] + dz - x * s + z * c;
        b.yw += dy;
        b.hav = 0;
      }
    }
    // hız
    if (!this.sp) this.sp = [this.pos.x, this.pos.z, this.yon];
    if (dt > 0) {
      const q = [(this.pos.x - this.sp[0]) / dt, (this.pos.z - this.sp[1]) / dt, sar(this.yon - this.sp[2]) / dt];
      // atlayıştan inince uçuşun hızı kalmaz: kalan hız ayağı bir karede savuruyordu
      const indi = this.havaO && !this.hava;
      this.havaO = this.hava;
      this.vx = indi ? 0 : yakla(this.vx, q[0], 14, dt);
      this.vz = indi ? 0 : yakla(this.vz, q[1], 14, dt);
      this.wy = yakla(this.wy, q[2], 14, dt);
      this.sp = [this.pos.x, this.pos.z, this.yon];
    }
    const v = hypot(this.vx, this.vz),
      hiz = v + abs(this.wy) * max(0.12, this.govdeBoy * 0.95),
      Fr = (hiz * sqrt(this.oran || 1)) / sqrt(9.8 * H), // gerçek boydaki Froude sayısı
      gez = yum(0.02, 0.12, Fr) * (this.ucS > 0.004 || this.hava ? 0 : 1) * (1 - yum(0, 0.3, this.kaySS));
    this.yw = yakla(this.yw, gez, 7, dt);
    const yw = this.yw;
    this.kos = yakla(this.kos, a.agir ? 0 : yum(0.62, 0.8, Fr), 5, dt);
    // kanallar
    const k = {
      by: 0,
      bd: 0,
      bas: 0,
      bx: 0,
      bz: 0,
      ku: 0,
      kf: 0,
      kd: 0,
      kk: 0,
      go: 0, // göz kısma 0..1
      dl: 0, // zürafanın dili: 0 içeride, 1 burnuna uzanır; dx yana kayması; du: 1 öne, dala uzanır
      du: 0,
      dx: 0,
      y: 0,
      ei: 0,
      yt: 0,
      yw: 0,
      gz: 0,
      gx: 0,
      ek: 0,
      c: 0,
      cx: 0,
      cl: 0,
      ho: 0,
      hy: 0,
      kn: 0,
      // kuş
      pi: 0,
      yat: 0,
      hx: 0,
      hy2: 0,
      hz2: 0,
      kr: 0,
      kl: 0,
      kab: 0,
      kuy: 0,
      yay: 0,
      al: 0,
      ar: 0,
      alz: 0,
      arz: 0,
      // kuş: kanat açıklığı, kabarma, başın ileri ve yukarı kayması (boy), yana kayma, baş meşgul, tek kanat
      ac: 0,
      kab: 0,
      boz: 0,
      boy: 0,
      gx: 0,
      oku: 0,
      be: 0, // bel bükülür (penguen)
      rx: 0, // bütün gövde ayaklarıyla devrilir: öne, kendi ekseninde, yana; en alt noktası yere oturur
      ry: 0,
      rz: 0,
      uc: 0, // ayaklarıyla havalanır (bacak boyu)
      go: 0, // göz kısma 0..1
      el: [0, 0, 0, 0], // ayağı bir yere uzatma ağırlığı; yeri this.elY (gövdeye göre metre)
      cy: 0,
      sk: 0,
      h0: 0,
      h1: 0,
      h2: 0,
      b0: 0,
      b1: 0,
      b2: 0,
      b3: 0,
      b4: 0,
      // ayak başına: yana, yukarı, ileri (bacak boyu), topuğu kaldırma (radyan)
      a: [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
    };
    let kl = [];
    const SON_ = SON;
    this.har = this.har.filter((q) => {
      const u = (t - q.bas) / q.sure,
        son = q.bit != null ? yum(1, 0, (t - q.bit) / SON_) : 1;
      if (u >= 1 || son <= 0) return false;
      const z = yum(0, 0.16, u) * yum(1, 0.84, u);
      if (q.klip) {
        q.z = z * son;
        if (this.id === "tavsan") q.klip.time = KLIP_ES[q.ad] ? ara(u, 0, 0.1, 0.2, 1.6, 0.8, 2.5, 1, 3.9) : 3.95 * u;
        kl.push(q);
      }
      this.yan = q.yan;
      const f = (this.kus?.kon > 0 && KUS_HAREKET[q.ad]) || (a.iki && KUS[q.ad]) || HAREKET[q.ad];
      if (f) {
        if (son >= 1) f(k, u, z, t - q.bas, this);
        else {
          const o = structuredClone(k);
          f(k, u, z, t - q.bas, this);
          for (const e in o) if (typeof o[e] === "number") k[e] = o[e] + (k[e] - o[e]) * son;
          k.el = k.el.map((e, i) => o.el[i] + (e - o.el[i]) * son);
          k.a = k.a.map((e, i) => e.map((x, j) => o.a[i][j] + (x - o.a[i][j]) * son));
        }
      }
      return true;
    });
    // boşta küçük canlılık
    const L = this.id === "at" ? 1 : a.iki ? 0.12 : 0.45;
    if (a.iki) this.kusBasi(k, dt);
    k.by += L * (1.6 * dal(t * 0.19) + 0.8 * dal(t * 0.43));
    k.bd += L * 3 * dal(t * 0.11 + 0.2);
    k.ku += 5 * max(0, dal(t * 0.37) - 0.8) * 5;
    k.kd += 7 * dal(t * 0.33) + 4 * dal(t * 0.71);
    k.kk += a.kk0 || 0;
    if (this.id === "at") k.y += 0.003 * dal(t * 0.28);
    if (a.diz) {
      // boştayken geviş getirir, tek kulağını oynatır, sinek kovar gibi kuyruk sallar, ağırlığını bacaktan bacağa verir
      const q = kes(t * 0.13),
        n = floor(t * 0.13) % 2 ? 1 : -1,
        w = kes(t * 0.083 + 0.3),
        bos = !this.har.length && this.yw < 0.1 && this.uyku < 0.5 && this.agiz < 0.1 && kes(t * 0.045) < 0.62;
      this.gv = yakla(this.gv || 0, bos ? 1 : 0, 2.2, dt);
      if (this.gv > 0.02) HAREKET.gevis(k, 0, this.gv, t, this);
      k.ek = n * 26 * (yum(0.02, 0.05, q) * yum(0.12, 0.07, q) + yum(0.13, 0.16, q) * yum(0.24, 0.17, q)) * (1 - this.uykuS * 0.6);
      k.kd += 30 * dal(t * 1.15) * yum(0, 0.05, w) * yum(0.26, 0.2, w);
      k.yt += 0.9 * dal(t * 0.06) * (1 - this.yw);
    }
    this.bakYs = yakla(this.bakYs || 0, this.bakY, 4, dt);
    k.bd += this.bakYs;
    const dn = max(-1, min(1, this.wy / 1.4));
    this.don_ = yakla(this.don_, dn, 6, dt);
    const dn_ = this.dn;
    if (dn_.on) {
      // baş dönüşten önce gideceği yana bakar, gövde arkasından gelir, kuyruk en son
      this.hedBd = yakla(this.hedBd || 0, max(-dn_.on, min(dn_.on, (this.hedefY || 0) * 30)), dn_.onH, dt);
      this.hedefY = 0; // her karede yeniden söylenir
      k.bd += this.hedBd * (1 - this.oturS);
    } else k.bd += 20 * this.don_ * (1 - this.oturS);
    this.kdG = yakla(this.kdG || 0, this.don_, 3, dt);
    k.kd -= 14 * this.kdG;
    if (B.length && !a.ucan) {
      // gövdenin ağırlığı: dönerken içe yatar, hızlanırken geride kalır, dururken öne yüklenir, dikilirken bir bacaktan ötekine geçer
      const u = this.vx * sin(this.yon) + this.vz * cos(this.yon),
        iv = max(-3, min(3, (u - (this.uOn ?? u)) / max(dt, 1e-4)));
      this.uOn = u;
      this.ivS = yakla(this.ivS || 0, iv, 5, dt);
      this.yatD = yakla(this.yatD || 0, (Math.atan((u * this.wy) / 9.8) / D) * dn_.yat, 5, dt);
      k.yt -= this.yatD;
      if (!a.sek) {
        k.ei -= 1.3 * this.ivS;
        k.gz -= 0.012 * this.ivS;
      }
      this.agS = yakla(this.agS || 0, this.yw < 0.1 && !this.har.length && !this.yatis && !this.otur && this.uyku < 0.5 ? 1 : 0, 1.6, dt);
      if (dn_.agr && this.agS > 0.01) {
        const f = 0.055 / sqrt(max(0.3, H)),
          q = Math.tanh(2.2 * dal(t * f)) * this.agS;
        k.gx += dn_.agr * q;
        k.yt -= 0.9 * q;
        k.y -= 0.006 * abs(q);
      }
    }
    this.agizY = yakla(this.agizY, this.agiz, 18, dt);
    k.c += (this.id === "fil" ? 10 : this.id === "kopek" ? 28 : 15) * this.agizY;
    if (this.id === "kopek") {
      this.izS = yakla(this.izS || 0, this.iz ? 1 : 0, 3.5, dt); // burnu yerde koku sürerek yürür
      if (this.izS > 0.01) {
        indir(k, this, 0.92 * this.izS, 0);
        k.y += 0.05 * this.izS;
        k.bas += 2.5 * dal(t * 2.7) * this.izS;
        k.bd += 11 * dal(t * 0.45) * this.izS;
        k.kd += 16 * dal(t * 1.6) * this.izS;
      }
      this.tasiS = yakla(this.tasiS || 0, this.tasi ? 1 : 0, 14, dt); // ağzında top
      this.tasiK = yakla(this.tasiK || 0, this.tasi ? 1 : 0, 4, dt);
      k.sk = max(k.sk, this.tasiK);
      this.isS = yakla(this.isS || 0, this.har.length || abs(this.bakY) > 1 ? 1 : 0, 3, dt);
      k.c += this.soluma(dt) * (1 - this.agizY) * (1 - this.tasiS) + (this.tasiC || 27) * this.tasiS;
    }
    if (!this.cene) {
      k.bas -= 7 * this.agizY;
      k.by -= 2 * this.agizY;
    } else k.bas -= 4 * this.agizY;
    k.ho -= 5 * this.agizY;
    // yatma: gövde karnına iner; uykuda baş yere yaklaşır, soluk yavaş ve derindir
    if (this.yatS !== this.yatis) this.yatS += max(-dt / 1.9, min(dt / 2.3, this.yatis - this.yatS));
    this.uykuS = yakla(this.uykuS, this.uyku, 1.1, dt);
    const yy0 = yum(0, 1, this.yatS),
      us = this.uykuS;
    this.yy0 = yy0;
    // geviş getirenler önce ön dizlerine çöker, sonra arkasını indirir; kalkarken önce arkası kalkar
    this.yyO = a.diz ? yum(0, 0.68, this.yatS) : yy0;
    this.yyA = a.diz ? yum(0.3, 1, this.yatS) : yy0;
    if (a.diz && yy0 > 0) {
      const q = this.karin * (a.yatY ?? 0.96);
      k.y -= (((this.yyO + this.yyA) / 2) * q) / H;
      k.ei += Math.atan(((this.yyO - this.yyA) * q) / this.govdeBoy) / D + (a.yatEi ?? 0) * this.yyO;
      k.by += (a.yatBoy ?? 8) * yy0 - 10 * (this.yyO - this.yyA);
      k.kd *= 1 - 0.6 * yy0;
    } else if (yy0 > 0) {
      if (a.once) {
        // önce dizlerinin üstüne çöker, sonra arkası iner; kalkarken önce arkası kalkar
        const on = yum(0, 0.72, yy0),
          ar = yum(0.26, 1, yy0),
          d = this.karin * (a.yatY ?? 0.96);
        k.y -= (((on + ar) / 2) * d) / H;
        k.ei += Math.atan2((on - ar) * d, this.govdeBoy) / D;
        k.by -= 10 * sin(PI * yy0) + (0.75 * Math.atan2((on - ar) * d, this.govdeBoy)) / D; // öne eğilirken başını yerden kaldırır
      } else {
        k.y -= ((yy0 * this.karin) / H) * (a.yatY ?? 0.96);
        k.ei += (a.oturur ? -9 : 8) * sin(PI * yy0);
      }
      k.sk = max(k.sk, yy0);
      k.by += (a.yatBoy ?? 8) * yy0;
      k.kd *= 1 - 0.6 * yy0;
      if (this.id === "kopek") k.kk -= 12 * yy0;
    }
    if (us > 0.01) {
      const u2 = this.kaySS > 0.5 && a.yatik ? a.yatik : yy0 > 0.5 ? (a.uykuBoy ?? [40, 0, 0]) : (a.ayakta ?? [22, 4, 0]);
      k.by = k.by * (1 - 0.8 * us) + u2[0] * us;
      k.bas += u2[1] * us;
      if (this.id === "kopek" && yy0 > 0.5) ((k.ei += 7 * us), (k.y += 0.01 * us));
      k.bd = k.bd * (1 - 0.85 * us) + u2[2] * us;
      k.ku = k.ku * (1 - 0.8 * us) + 8 * us;
      k.kd *= 1 - 0.85 * us;
      k.y += us * 0.009 * dal(t * 0.2);
      if (this.id === "at") dinlendir(k, 1, yum(0.2, 0.9, us) * (1 - this.yw)); // ayakta uyurken bir arka ayağını dinlendirir
      k.by += us * 1.3 * dal(t * 0.2 - 0.1);
    } else k.y += 0.003 * dal(t * 0.42);
    if (a.iki) {
      // otururken tüyler kabarır; uykuda baş omuzların arasına gömülür
      k.kab += 0.45 * yy0 + 0.35 * us + 0.05 * dal(t * 0.2) * us;
      k.boy -= (0.02 * yy0 + 0.11 * us) * (1 + 0.04 * dal(t * 0.2));
      k.boz -= 0.02 * yy0 + 0.06 * us;
      k.kk += 6 * yy0;
    }
    // oturma: sağrı yere iner, ön bacaklar dik kalır, baş dengeler
    if (this.oturS !== this.otur) this.oturS += max(-dt / 0.9, min(dt / 1.1, this.otur - this.oturS));
    const ot = yum(0, 1, this.oturS);
    if (ot > 0) {
      const w = sin(PI * ot);
      k.ei -= 38 * ot;
      k.y -= 0.41 * ot;
      k.gz += 0.12 * ot - 0.06 * w;
      k.by += 31 * ot + 8 * w;
      k.bas += 3 * ot;
      k.kk += 24 * ot;
      k.kd *= 1 + 0.25 * ot;
    }
    // penguen: karnına yatar, başı ileri bakar
    this.kaySS += max(-dt / 0.9, min(dt / 0.55, this.kayis - this.kaySS));
    const ky = yum(0, 1, this.kaySS);
    if (ky > 0) {
      k.rx += 60 * ky;
      // uyurken başı yere iner, kanatları gövdesine yaslanır
      k.by -= 38 * ky * (1 - 0.78 * us);
      k.bas -= 24 * ky * (1 - 0.5 * us);
      k.be -= 8 * ky * (1 - us);
      k.bd *= 1 - 0.6 * us * ky;
      k.kn += (26 + 7 * dal(t * 1.6) * min(1, yum(0, 0.3, hypot(this.vx, this.vz)))) * ky * (1 - 0.6 * us);
      k.rz += 2.5 * dal(t * 0.9) * ky * yum(0, 0.3, v);
    }
    // soluk: göğüs hafifçe kabarır
    if (a.nefes) {
      const f = a.nefes[0] * (1 - 0.45 * us);
      this.nfT = (this.nfT || 0) + dt * f;
      this.nf = a.nefes[1] * (1 + 0.6 * us) * dal(this.nfT);
    }
    if (a.bdEn) k.bd = a.bdEn * Math.tanh(k.bd / a.bdEn);
    if (!this.olcum && dn_.by) {
      // eklem sınırı: hangi işler üst üste binerse binsin boyun, baş ve kuyruk doğal açısını aşmaz
      k.by = sinirla(k.by, ...dn_.by);
      k.bas = sinirla(k.bas, ...dn_.bas);
      k.bd = sinirla(k.bd, -dn_.bd, dn_.bd);
      k.kd = sinirla(k.kd, -dn_.kd, dn_.kd);
    }
    k.uc = min(k.uc, dn_.zip ?? 9);
    this.ucS = k.uc;
    // adım saati
    let dt2 = dt,
      calis = false;
    const sekiyor = !!a.sek,
      hata = (b) => {
        const c = cos(this.yon),
          s = sin(this.yon),
          dx = this.pos.x + b.n.x * c + b.n.z * s - b.x,
          dz = this.pos.z - b.n.x * s + b.n.z * c - b.z;
        return hypot(dx, dz) + abs(sar(this.yon - b.yw)) * H * 0.25;
      };
    // yerinde dönerken adımlar kısalır: bacak gerilmez, ayak uzağa atılmaz
    const donPay = a.donK || a.donAdim ? min(1, (abs(this.wy) * this.govdeBoy * 0.95) / max(0.05, hiz)) : 0,
      L0 = H * (sekiyor ? 2.5 : (0.85 + 1.15 * min(1, Fr)) * (1 - 0.42 * donPay) * (a.adim ?? 1)),
      f = max(sekiyor ? 1.7 : (a.agir ? 0.5 : 0.62) / sqrt(max(0.12, H * (this.oran || 1))), hiz / L0),
      duty = sekiyor ? 0.3 : (a.agir ? 0.7 : 0.64) - 0.2 * this.kos;
    const FZ = sekiyor ? [0.5, 0.455, 0, 0.025] : this.faz0.map((x, i) => x + ((a.kosFaz || [0.5, 1, 0, 0.5])[i] - x) * this.kos);
    if (B.length) {
      if (Fr > 0.02 || B.some((b) => b.hav || hata(b) > H * 0.13)) calis = true;
      if (this.ucS > 0.004 || this.hava) calis = false;
      if (calis) this.saat += f * dt;
      if (sekiyor)
        B.forEach((b) => {
          b.n0 ??= b.n.z;
          b.n.z = b.n0 + (b.on ? 0.1 : -0.8) * H * yw;
        });
      const c = cos(this.yon),
        s = sin(this.yon);
      B.forEach((b, i) => {
        const ph = kes(this.saat + FZ[i]);
        if (ph < duty) {
          b.hav = 0;
          b.fl = 0;
          b.kap = 0;
          b.pt = yw * (a.agir ? 14 : 24) * D * yum(0.7, 1, ph / duty) * min(1, Fr * 3);
        } else {
          let sw = (ph - duty) / (1 - duty);
          if (!b.hav) {
            if (sekiyor && sw > 0.7) return; // adımın sonunda kalkmaz
            b.s0 = sekiyor && sw > 0.15 ? sw : 0; // yarıda başlayan adım yerinden başlar, ayak ışınlanmaz
            if (!calis || (Fr <= 0.02 && hata(b) < H * 0.05)) {
              b.pt = yakla(b.pt, 0, 12, dt);
              return;
            }
            b.hav = 1;
            b.k0 = [b.x, b.z, b.yw];
            b.p0 = b.pt;
          }
          sw = (sw - b.s0) / (1 - b.s0);
          const T1 = (((1 - sw) * (1 - duty)) / f + (0.5 * duty) / f) * yum(0.004, 0.05, Fr),
            yy = this.yon + this.wy * T1,
            o = (this.wy * T1) / 2,
            vx = this.vx * cos(o) + this.vz * sin(o),
            vz = this.vz * cos(o) - this.vx * sin(o),
            px = this.pos.x + vx * T1,
            pz = this.pos.z + vz * T1,
            cc = cos(yy),
            ss = sin(yy),
            lx = px + b.n.x * cc + b.n.z * ss,
            lz = pz - b.n.x * ss + b.n.z * cc,
            e = yum(0.04, 0.96, sw);
          b.x = b.k0[0] + (lx - b.k0[0]) * e;
          b.z = b.k0[1] + (lz - b.k0[1]) * e;
          b.yw = b.k0[2] + sar(yy - b.k0[2]) * e;
          const ad = min(1, hypot(lx - b.k0[0], lz - b.k0[1]) / (H * 0.4) + 0.15);
          b.fl = (b.on ? (a.bo ?? 0.95) : (a.ba ?? 0.62)) * (1 + 0.35 * this.kos) * ad * sin(PI * sw ** 0.8) ** 1.15;
          b.kap = sekiyor
            ? yum(0, 0.22, sw) * yum(1, 0.7, sw)
            : yum(0, 0.2 + 0.16 * yw * min(1, Fr * 2.2), sw) * yum(1, 0.78 - 0.14 * yw * min(1, Fr * 2.2), sw);
          b.pt = ara(sw, 0, b.p0, 0.28, (a.agir ? 24 : 46) * D * ad, 0.8, 0, 0.92, -4 * D * ad, 1, 0); // filin tabanı az döner
        }
      });
    }
    // yürüyüşte gövde: iner kalkar, yana salınır; baş dengeler
    const g = this.saat;
    if (sekiyor) {
      const q = kes(g);
      k.y += yw * (0.12 + ara(q, 0, 0.06, 0.1, 0.0, 0.27, 0.44, 0.37, 0.5, 0.5, 0.2, 0.62, 0.0, 0.84, 0.2, 1, 0.06));
      const e = yw * ara(q, 0, 4, 0.12, 1, 0.27, -8, 0.37, -6, 0.5, 4, 0.6, 7, 0.78, 11, 1, 4);
      k.ei += e;
      k.by -= e * 0.55; // gövde yaylanır, başı düz kalır
      k.gz += yw * 0.16 * ara(q, 0, 0, 0.12, -1, 0.4, 1, 0.6, 0.6, 1, 0);
      k.ku += 12 * yw;
      k.by -= yw * 10 * ara(q, 0, 0, 0.38, -0.6, 0.72, 1, 1, 0);
    } else if (B.length) {
      const kk = this.kos;
      k.y += yw * (-0.022 + (0.012 + 0.03 * kk) * cos(TAU * 2 * (g + 0.06))) - 0.015 * yum(0.3, 0.8, Fr);
      k.yt += yw * (a.yalpa ?? 1.5) * dal(g + 0.1) * (1 - kk * 0.5);
      k.yw += yw * 1.6 * dal(g + 0.3);
      k.ei += yw * 0.7 * dal(2 * g + 0.2);
      if (a.iki) {
        // baş bir adım boyunca odada olduğu yerde durur, sonra öne atılır
        const ad = (v / f) * 0.5,
          q = kes(2 * g + 0.1),
          A = 0.5 * 0.68 * ad * yw * (1 - k.oku) * min(1, v / 0.04),
          o = q < 0.68 ? 1 - (2 * q) / 0.68 : -1 + 2 * yum(0.68, 1, q);
        k.boz += (A * o) / a.boy;
        k.boy -= (((0.012 + 0.03 * kk) * cos(TAU * 2 * (g + 0.06)) * yw * H) / a.boy) * (1 - k.oku);
        k.ei += 3 * yw;
      } else k.by += yw * (a.agir ? 2.2 : 3.4) * dal(2 * g + 0.32) * (1 - kk * 0.6);
      k.bd -= yw * 1.6 * dal(g + 0.3);
      k.kd += yw * 9 * dal(g + 0.15);
      k.ku += yw * 3 * dal(2 * g);
    }
    if (a.klipli && this.klip.yuru) {
      // paytak yürüyüş: ağırlık basan ayağın üstüne geçer
      const c = this.klip.yuru,
        q = c.time / c.getClip().duration + (a.paytak ?? 0);
      k.rz += yw * 5 * dal(q);
      k.ry += yw * 5 * dal(q + 0.25);
      k.bx -= yw * 4 * dal(q);
      k.kn += yw * (7 + 3 * dal(q * 2));
      // her adımda boynu ileri geri gider, bakışı düz kalır
      k.by += yw * 8 * dal(q * 2 + 0.1);
      k.bas -= yw * 8 * dal(q * 2 + 0.1);
    }
    // klipler: ana duruş, yürüyüş (penguen), özel hareket
    if (this.ana) {
      const yr = a.klipli || sekiyor ? yw : 0,
        kt = kl.reduce((x, q) => x + q.z, 0),
        ks = min(1, kt);
      const pz = (this.pz = yakla(
        this.pz || 0,
        this.klip.poz && (this.yatis || this.uyku || this.iz || this.har.some((q) => POZ.has(q.ad) && q.bit == null)) ? 1 : 0,
        5,
        dt,
      ));
      for (const [ad, q] of Object.entries(this.klip)) {
        let w =
          q === this.ana
            ? (1 - yr) * (1 - ks) * (1 - pz)
            : ad === "poz"
              ? (1 - yr) * (1 - ks) * pz
              : (a.klipli && ad === "yuru") || ad === "sekis"
                ? yr * (1 - ks)
                : kl.reduce((x, e) => x + (e.klip === q ? e.z : 0), 0) / max(1, kt);
        q.setEffectiveWeight(w);
        q.enabled = true;
      }
      if (a.klipli && this.klip.yuru) this.klip.yuru.timeScale = max(0.6, min(2, hiz / (this.a.boy * 0.55)));
      if (a.ucan) {
        const d = (((this.suzT - this.ana.time) % this.suzP) + this.suzP) % this.suzP;
        if (this.kus?.konH && !this.har.some((q) => q.ad === "kanatCirp")) {
          // konmuşken klip durur: gerinirken kanatlar yukarıda, yoksa açık durur
          const t0 = this.har.some((q) => q.ad === "gerin" || q.ad === "comel")
            ? this.kus.yukT
            : this.kus.f?.every((x) => x > 0.995)
              ? this.suzT
              : this.ana.time;
          this.ana.time = t0;
          this.ana.timeScale = 0;
        } else
          this.ana.timeScale =
            this.suz || this.har.some((q) => q.ad === "suzul" || q.ad === "dalis") ? min(1, d < 0.004 ? 0 : d * 7) : (this.kanatHiz ?? 1);
      }
      // köpeğin oturuşu ve yatışı klipten gelir; ayaktayken iş yaparken klipteki baş eğme karışmaz
      this.sakinle(dt, this.id === "kopek" ? max(k.sk, this.isS) * (1 - this.yatS) * (1 - this.oturS) : max(k.sk, us));
    }
    for (const c of this.K[0].parent.children) c.updateMatrixWorld(true);
    this.kemikle();
    this.kus?.uygula(dt, k);
    if (this.ceneQ) {
      const M = this.M,
        b = P[this.bas].kem,
        c = P[this.cene].kem,
        [p0, q0, s0] = this.ceneQ,
        q = (this.cq ||= new T.Quaternion()),
        p = (this.cp ||= V()),
        s = (this.cs ||= V());
      this.cm.copy(M[b]).invert().multiply(M[c]).decompose(p, q, s);
      M[c].copy(M[b]).multiply(this.cm.compose(p.lerp(p0, 1 - min(1, k.cl)), q.slerp(q0, 1 - min(1, k.cl)), s0));
    }
    // parçaların dönüşümü
    const q1 = (this.q1 ||= new T.Quaternion()),
      q2 = (this.q2 ||= new T.Quaternion()),
      v1 = (this.v1 ||= V()),
      v2 = (this.v2 ||= V()),
      m1 = (this.m1 ||= new T.Matrix4()),
      m2 = (this.m2 ||= new T.Matrix4()),
      e1 = (this.e1 ||= new T.Euler());
    const nb1 = this.boyun.length + 1;
    const don = (i, rx, ry, rz, kay = false) => {
      const p = v1.setFromMatrixPosition(this.M[P[i].kem]);
      m1.makeRotationFromEuler(e1.set(rx * D, ry * D, rz * D, "YXZ"));
      v2.copy(p).applyMatrix4(m1).negate().add(p);
      if (kay) {
        v2.y += (k.boy * a.boy) / nb1;
        v2.z += (k.boz * a.boy) / nb1;
      }
      m1.setPosition(v2);
      Dl[i].multiplyMatrices(Dl[P[i].ust], m1);
    };
    const cy = a.ucan ? 0 : H * 0.95;
    m1.makeRotationFromEuler(e1.set(k.ei * D, k.yw * D, k.yt * D, "YXZ"));
    v2.set(0, cy, 0).applyMatrix4(m1).negate();
    v2.y += cy + k.y * H;
    v2.z += k.gz * H;
    v2.x += k.gx * H;
    m1.setPosition(v2);
    Dl[0].copy(m1);
    for (const i of this.ayakP) don(i, 62 * ky, 0, 0);
    if (this.nf) Dl[0].multiply(m2.makeScale(1 + this.nf * 0.7, 1 + this.nf, 1));
    this.bel.forEach((i, j) => don(i, k.be * (j ? 0.45 : 0.55), k.bd * 0.12, 0));
    const nb = this.boyun.length;
    const fz = max(0, k.by - 20),
      bt = (this.byT ||= this.boyun.reduce((x, _, i) => x + (nb - i) ** 1.6, 0));
    this.boyun.forEach((i, j) => don(i, (k.by - fz) / nb + (fz * (nb - j) ** 1.6) / bt + (k["b" + j] || 0), k.bd / nb, 0, a.iki));
    don(this.bas, k.bas, k.bz, k.bx, a.iki);
    if (this.basOl !== 1) {
      const p = v1.setFromMatrixPosition(this.M[P[this.bas].kem]),
        o = this.basOl;
      m1.makeScale(o, o, o).setPosition(p.x * (1 - o), p.y * (1 - o), p.z * (1 - o));
      Dl[this.bas].multiply(m1);
    }
    if (this.cene) don(this.cene, k.c + (a.ceneDur || 0), k.cx + k.cy, 0);
    // göz: arada kırpılır, uyurken kapanır
    if ((this.kirp -= dt) < -0.17) this.kirp = Math.random() < 0.15 ? 0.12 : 2 + 4 * Math.random();
    const gz = (this.goz = max(this.kirp < 0 ? sin((PI * -this.kirp) / 0.17) ** 0.7 : 0, min(1, k.go), yum(0.45, 0.9, us)));
    this.gozKapat?.(gz);
    for (const q of this.kapak) {
      const p = v1.setFromMatrixPosition(this.M[q.g]);
      m1.makeRotationAxis(q.ax, q.aci * D * gz);
      v2.copy(p).applyMatrix4(m1).negate().add(p);
      m1.setPosition(v2);
      Dl[q.p].multiplyMatrices(Dl[this.bas], m1);
    }
    if (this.dil) this.dilKur(k.dl, k.dx, k.du);
    for (const g of this.ekKapak) {
      g.visible = gz > 0.02;
      g.yerel.copy(g.y0).multiply(m1.makeRotationZ(-g.yan * (0.35 + 1.0 * gz)));
    }
    if (this.burunP) don(this.burunP, 7 * dal(t * 4.3) * max(0, dal(t * 0.21) + 0.35) * (1 - us), 0, 0);
    if (a.goz?.morf)
      for (const g of this.ag)
        if (g.morphTargetInfluences) {
          const L = g.morphTargetInfluences;
          L[a.goz.morf] = max(us > 0.3 ? 0 : min(1, L[a.goz.morf]), gz);
          L[a.goz.nefes] = 0.5 + 0.5 * dal(t * (0.42 - 0.2 * us) + 0.1);
          if (a.goz.agiz) L[a.goz.agiz] = 1 - 0.24 * max(0, k.c);
        }
    // kulaklar birbirinden bağımsız döner, arada sinek kovar gibi seğirir
    const kt = (this.kt ||= this.kulak.map(() => ({ y: 0, h: 0, n: 1 + 4 * Math.random(), s: -1 })));
    if (a.tik)
      for (const e of kt) {
        if ((e.n -= dt) < 0) {
          e.n = 1.2 + 4.5 * Math.random();
          if (Math.random() < 0.55) e.s = 0;
          else e.h = 34 * Math.random() - 17;
        }
        e.y = yakla(e.y, e.h * (1 - 0.7 * us), 7, dt);
        if (e.s >= 0 && (e.s += dt) > 0.42) e.s = -1;
        e.f = e.s >= 0 ? a.tik * sin((PI * e.s) / 0.42) * abs(sin((TAU * e.s) / 0.42)) * (1 - 0.6 * us) : 0;
      }
    if (this.id === "fil") k.ku = k.ku > 0 ? 17 * Math.tanh(k.ku / 17) : 26 * Math.tanh(k.ku / 26);
    this.kuG = yakla(this.kuG ?? k.ku, k.ku, 5, dt);
    this.kulak.forEach((i, j) => {
      const e = kt[j],
        y = e.y + (e.f || 0),
        f = a.kuKat ?? 1;
      if (a.tik) don(i, k.kf * (j ? -1 : 1) * 0.5 + (e.f || 0) * 0.3, (j ? 1 : -1) * (k.ku * 0.35 * f + y), (j ? 1 : -1) * k.ku * 0.8 * f);
      else {
        const ku = k.ku + (j === (k.ek > 0 ? 1 : 0) ? abs(k.ek) : 0); // ek: tek kulak seğirir
        don(i, k.kf * (j ? -1 : 1) * 0.5, (j ? 1 : -1) * ku * (this.id === "fil" ? 1 : 0.35), (j ? 1 : -1) * ku * (this.id === "fil" ? 0 : 0.8));
      }
      // iri kulağın kenarı geriden gelir, bez gibi dalgalanır
      this.kulakUc[j]?.forEach((q) => don(q, 0, (j ? 1 : -1) * (this.kuG - k.ku) * 1.3, 0));
    });
    this.kuyruk.forEach((i, j) =>
      don(i, (k.kk / (j + 1)) * (j < 2 ? 1 : 0.4), (k.kd / this.kuyruk.length) * (1 + j * 0.5) * 1.1 * cos(j * 0.5 - 0.1), 0),
    );
    // hortum: her boğum az az kıvrılır, h0 h1 h2 kökten uca kıvrımın biçimi
    const hn = this.hortum.length - 1;
    this.hortum.forEach((i, j) => {
      const q = j / hn;
      don(i, k.ho * 0.44 * (0.5 + q * 0.78) + k.h0 + k.h1 * q + k.h2 * q * q, 0, k.hy * 0.175);
    });
    this.kanat.forEach((i, j) => don(i, 0, 0, (j ? -1 : 1) * k.kn));
    if (a.iki) {
      this.kanatAc(k);
      this.kapakla(dt);
    }
    // bacaklar
    const c = cos(this.yon),
      s = sin(this.yon),
      kr = 1;
    this.gerilme = 0;
    B.forEach((b, i) => {
      const m = b.e.length,
        dx = b.x - this.pos.x,
        dz = b.z - this.pos.z,
        fx = dx * c - dz * s,
        fz = dx * s + dz * c,
        fy = sar(b.yw - this.yon),
        of = k.a[i];
      for (let j = 0; j < m; j++) b.c[j].setFromMatrixPosition(this.M[b.e[j]]);
      const pt = b.pt + (of[1] > 0.05 ? min(1, of[1] * 4) * 0.5 : 0) + (of[3] || 0),
        sy = sin(fy),
        cy2 = cos(fy),
        tz = b.tz * (1 - cos(pt)) + b.by * sin(pt),
        hy = b.by * cos(pt) + b.tz * sin(pt),
        hd = (this.hd ||= V());
      hd.set(fx + of[0] * H + sy * tz, hy, fz + of[2] * H + cy2 * tz);
      b.h = 0;
      if (b.hav) {
        const q0 = (this.w4 ||= V());
        q0.copy(b.c[0]).applyMatrix4(Dl[0]);
        const L = this.boyu(b, min(b.fl, b.em ?? 9)),
          u = hypot(hd.x - q0.x, hd.z - q0.z);
        b.h = max(0, q0.y - sqrt(max(0, L * L - u * u)) - hy) * b.kap;
        if (a.donK) {
          // iri hayvan ayağını yerden az kaldırır
          const en = H * (0.09 + 0.13 * min(1, Fr * 1.6)) * (a.agir ? 0.5 : 1);
          b.h = en * Math.tanh(b.h / en);
        }
      }
      hd.y += max(0, b.h + of[1] * H) + (b.zem || 0) * (1 - (this.yy0 || 0)); // zem: ayağın bastığı yer (minder, basamak) gövdenin altındakinden ne kadar yüksek
      if (k.el[i] > 0) {
        // ön ayağını havada bir yere uzatır (pati verme, yüz yıkama)
        const e = this.elY[i];
        v2.set(e[0], e[1], e[2]);
        hd.lerp(v2, min(1, k.el[i]));
      }
      const yb = i < 2 ? this.yyO : this.yyA;
      if (yb > 0) this.katla(b, i, yb, hd);
      else if (ot > 0 && i > 1) this.oturt(b, ot * (1 - k.el[i]), hd);
      this.coz3(b, hd); // eklemler bulundu: b.q
      if (yb > 0) {
        const e = yum(0.1, 1, yb);
        for (let j = 1; j < m; j++) b.q[j].lerp(this.T2[j], e);
      } else if (ot > 0 && i > 1) for (let j = 1; j < m; j++) b.q[j].lerp(this.T2[j], ot * (1 - k.el[i]));
      for (let j = 0; j < m - 1; j++) {
        v1.subVectors(b.c[j + 1], b.c[j]).transformDirection(Dl[0]);
        v2.subVectors(b.q[j + 1], b.q[j]).normalize();
        q1.setFromUnitVectors(v1, v2);
        q2.setFromRotationMatrix(Dl[0]);
        m1.makeRotationFromQuaternion(q1.multiply(q2));
        v1.copy(b.c[j]).applyMatrix4(m1).negate().add(b.q[j]);
        m1.setPosition(v1);
        Dl[b.p[j]].copy(m1);
      }
      m1.makeRotationFromEuler(
        e1.set(
          pt + (k.el[i] || 0) * (this.elY[i]?.[3] ?? 0.5) + (yb || 0) * (b.on || (i < 2 && !a.iki) ? (a.on3 ?? -1.1) : (a.arka3 ?? -0.7)),
          fy * (1 - (yb || 0)),
          0,
          "YXZ",
        ),
      );
      v1.copy(b.c[m - 1])
        .applyMatrix4(m1)
        .negate()
        .add(b.q[m - 1]);
      m1.setPosition(v1);
      Dl[b.p[m - 1]].copy(m1);
    });
    // kemik dokusu
    const F = (this.F ||= this.K.map(() => new T.Matrix4()));
    let G0 = Dl[0];
    if (a.diz) {
      // soluk: göğüs kafesi genişleyip daralır
      const o = 1 + (0.006 + 0.007 * this.uykuS) * dal(t * (this.uykuS > 0.5 ? 0.2 : 0.34)),
        e = H * 1.02;
      G0 = (this.G0 ||= new T.Matrix4()).makeScale(o, 1 + (o - 1) * 0.6, 1).setPosition(0, e * (1 - 1 - (o - 1) * 0.6), 0);
      G0.premultiply(Dl[0]);
    }
    for (let i = 0; i < F.length; i++) F[i].multiplyMatrices(this.par[i] > 0 ? Dl[this.par[i]] : G0, this.M[i]);
    this.kus?.deri();
    if (a.iki) this.kabart(F, k.kab);
    if (a.soluk) {
      // soluk: göğüs ve karın yanlara ve aşağı genişler; uykuda derin ve yavaş
      this.solT = (this.solT || 0) + dt * (0.32 - 0.14 * us + 0.25 * yw);
      const e = a.soluk * (0.5 - 0.5 * cos(TAU * this.solT)) * (1 + 0.6 * us),
        y0 = this.karin + (H * 1.5 - this.karin) * 0.75;
      m1.makeScale(1 + e, 1 + e * 0.6, 1).setPosition(0, -y0 * e * 0.6, 0);
      m2.multiplyMatrices(Dl[0], m1);
      for (let i = 0; i < F.length; i++) if (this.par[i] === 0) F[i].multiplyMatrices(m2, this.M[i]);
    }
    for (const g of this.ag)
      if (g.isSkinnedMesh) {
        const s = g.skeleton,
          A = s.boneMatrices;
        for (let i = 0; i < s.kn.length; i++) m2.multiplyMatrices(F[s.kn[i]], s.boneInverses[i]).toArray(A, i * 16);
      }
    for (const g of this.kati) {
      if (!g.kb) {
        let x = g.ustKemik;
        g.kb = x ?? null;
      }
      if (g.kb != null) {
        g.matrix.multiplyMatrices(F[g.kb], g.yerel);
        g.matrixWorldNeedsUpdate = true;
      }
    }
    // bütün gövdenin devrilmesi: en alt nokta yerde kalır
    const g0 = this.govde;
    g0.rotation.set(k.rx * D, k.ry * D, k.rz * D, "YXZ");
    let yk = 0;
    const dv = max(abs(k.rx), abs(k.rz));
    if (dv > 0.3) {
      m1.makeRotationFromEuler(g0.rotation);
      yk = 9;
      this.yerN.forEach(
        ([p, b], i) => (yk = min(yk, v1.copy(p).applyMatrix4(F[b]).applyMatrix4(m1).y + (this.yerPay[i] && dv > 40 ? this.yerPay[i] : 0))),
      );
      yk *= yum(0, a.klipli ? 3 : 25, dv);
    }
    this.yk = yakla(this.yk ?? 0, yk, 30, dt);
    g0.position.set(0, k.uc * H - this.yk, 0);
    this.kok.position.copy(this.pos);
    this.kok.rotation.y = this.yon;
    this.k = k;
    return this;
  }
  // köpeğin çenesi: koşunca ağzını açıp sık sık solur, dinlenince kapatır
  soluma(dt) {
    const t = this.t,
      q = kes(t * 0.031),
      sakin = this.uyku || this.tasi || this.iz || this.har.some((x) => POZ.has(x.ad));
    this.yorgun = max(0, min(1, (this.yorgun || 0) + dt * (hypot(this.vx, this.vz) > this.H * 1.6 ? 0.25 : -0.07)));
    this.sol = yakla(this.sol || 0, sakin ? 0 : max(yum(0, 0.5, this.yorgun), 0.8 * yum(0.35, 0.4, q) * yum(0.8, 0.74, q)), 3, dt);
    return this.sol * (17 + 3.5 * dal(t * 2.6));
  }
  // kuş başını sallamaz, kısa atılımlarla çevirir ve her bakışta durur
  kusBasi(k, dt) {
    const S = (this.sicr ||= { t: 0, y: 0, p: 0, r: 0, Y: 0, P: 0, R: 0 });
    if ((S.t -= dt) < 0) {
      S.t = 0.35 + 1.5 * Math.random() ** 1.6;
      S.Y = (Math.random() * 2 - 1) * (1 - 0.6 * this.yw) * 30;
      S.P = (Math.random() * 2 - 1) * 7;
      S.R = (Math.random() * 2 - 1) * 9;
    }
    for (const [a, b] of [
      ["y", "Y"],
      ["p", "P"],
      ["r", "R"],
    ])
      S[a] = yakla(S[a], S[b], 19, dt);
    const s = (1 - min(1, k.oku)) * (1 - this.uykuS);
    k.bd += S.y * 0.55 * s;
    k.bz += S.y * 0.6 * s;
    k.bas += S.p * s;
    k.bx += S.r * s;
  }
  // kapalı kanat gövdede yatar; açılınca uç dışa, ön kenar öne döner, kn ile çırpılır
  kanatAc(k) {
    const e = (this.kq ||= [1, -1].map((s) => {
        const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0)));
        if (s < 0) q.set(q.x, -q.y, -q.z, q.w);
        return q;
      })),
      q = new T.Quaternion(),
      r = new T.Quaternion(),
      w = V(),
      p = V(),
      m = new T.Matrix4();
    this.acilir.forEach((i, j) => {
      const s = j ? -1 : 1,
        o = k.tek != null && k.tek !== j ? 0 : max(0, min(1, k.ac));
      q.identity().slerp(e[j], o);
      r.setFromAxisAngle(Z, s * k.kn * D * min(1, o * 1.6));
      q.premultiply(r);
      p.setFromMatrixPosition(this.M[this.P[i].kem]);
      if (o < 0.01) w.setScalar(this.a.kanatGor ? 1 : 0.001);
      else if (this.a.kanatGor) w.set(1, 1, 1 - 0.12 * o);
      else w.set(1, 1 + 0.25 * o, 1 + 0.45 * o);
      m.compose(V(), q, w); // kapalıyken kabuk saklanır, altındaki gövde aynı desendedir
      w.copy(p).applyMatrix4(m).negate().add(p);
      m.setPosition(w);
      this.Dl[i].multiplyMatrices(this.Dl[0], m);
    });
  }
  // göz kapağı: uykuda kapalı, uyanıkken arada bir an kırpar
  kapakla(dt) {
    this.kirp = (this.kirp ?? 2) - dt;
    if (this.kirp < -0.16) this.kirp = 1.5 + 4 * Math.random();
    const g = max(yum(0.45, 0.85, this.uykuS), this.kirp < 0 ? sin((PI * -this.kirp) / 0.16) : 0),
      m = new T.Matrix4(),
      p = V();
    this.gozK = g; // gözdeki parıltı kapanınca söner (gorunum.js)
    for (const i of this.kanatKapak) {
      p.setFromMatrixPosition(this.M[this.P[i].kem]);
      const o = max(0.001, g);
      m.makeScale(o, o, o).setPosition(p.x * (1 - o), p.y * (1 - o), p.z * (1 - o));
      this.Dl[i].multiplyMatrices(this.Dl[this.bas], m);
    }
  }
  // tüylerin kabarması: gövde ve boyun kemikleri kendi çevresinde şişer
  kabart(F, x) {
    if (abs(x) < 0.004) return;
    const m = (this.m3 ||= new T.Matrix4()),
      n = (this.m4 ||= new T.Matrix4()),
      say = this.P;
    for (let i = 0; i < F.length; i++) {
      const ad = say[this.par[i]].ad,
        o = ad === "govde" ? 0.12 : ad === "boyun0" || ad === "boyun1" ? 0.13 : ad === "boyun2" ? 0.1 : ad === "kanat" ? 0.12 : 0;
      if (!o) continue;
      // iskelet duruşundaki merkez çevresinde büyüt
      const c = (this.mrk ||= V(0, this.a.boy * 0.47, 0)),
        g = ad === "govde" || ad === "kanat",
        s = 1 + o * x;
      if (g) m.makeScale(s, 1 + o * 0.45 * x, 1 + o * 0.3 * x).setPosition(c.x * (1 - s), c.y * -o * 0.45 * x, c.z);
      else {
        const p = V().setFromMatrixPosition(this.M[i]);
        m.makeScale(s, 1, s).setPosition(p.x * (1 - s), 0, p.z * (1 - s));
      }
      n.multiplyMatrices(m, this.M[i]);
      F[i].multiplyMatrices(this.Dl[this.par[i]], n);
    }
  }
  // bacak çözümü: ara eklemler doğal yönde bükülerek boy ayarlanır, sonra bütün bacak ayağa döner
  coz3(b, hd) {
    const m = b.e.length,
      G = this.Dl[0],
      q = b.q,
      w = (this.w1 ||= V()),
      z = (this.w2 ||= V()),
      qt = (this.qt ||= new T.Quaternion()),
      S = (this.S1 ||= Array.from({ length: 5 }, () => V()));
    for (let j = 0; j < m - 1; j++) S[j].subVectors(b.c[j + 1], b.c[j]);
    q[0].copy(b.c[0]).applyMatrix4(G);
    const U = q[0].distanceTo(hd);
    const uc = (f) => {
      let a = 0;
      w.copy(S[0]);
      for (let j = 1; j < m - 1; j++) {
        a += f * b.k[j - 1];
        z.copy(S[j]).applyAxisAngle(X, a);
        w.add(z);
      }
      return w.length();
    };
    // önce istenen bükülme denenir; küçük farkı kemik boyu yutar (en çok yüzde 5), büyüğü eklemler kapatır
    // bacağın en kısa olduğu bükülme: bunun ötesinde eklem ters yana döner, oraya geçilmez
    if (b.em == null) {
      b.em = 0;
      while (b.em < 2.4 && uc(b.em + 0.05) < uc(b.em)) b.em += 0.05;
    }
    let f = min(b.fl || 0, b.em),
      L = uc(f),
      hedef = min(L, max(U / 1.05, min(U / 0.95, L)));
    if (U > L * 1.05 || U < L * 0.95) {
      hedef = U > L ? U / 1.05 : U / 0.95;
      let en = -1,
        ef = 0;
      const f0 = this.a.sek ? -1.9 : -0.5,
        fn = this.a.sek ? 30 : 12;
      for (let i = 0; i <= fn; i++) {
        const e = f0 + i * 0.08,
          u = uc(e);
        if (u > en) ((en = u), (ef = e));
      }
      let a0 = U > L ? ef : max(f, ef),
        a1 = U > L ? max(f, ef) : max(f, ef, b.em);
      if (U > L && f < ef) a1 = ef;
      for (let i = 0; i < 18; i++) {
        f = (a0 + a1) / 2;
        if (uc(f) > hedef) a0 = f;
        else a1 = f;
      }
      L = uc(f);
    }
    b.bk = f;
    if (b.f1 != null) {
      const en = this.f1hiz;
      if (abs(f - b.f1) > en) {
        f = b.f1 + sign(f - b.f1) * en;
        L = uc(f);
      }
    }
    b.f1 = f;
    b.bk = f;
    // yetişemediği yere uzamaz: pati inerken gövdeyi bekler
    const g = min(U / L, this.a.sek ? 1.06 : 1.12);
    b.eks = U / L;
    this.gerilme = max(this.gerilme, abs(g - 1));
    z.copy(w).normalize();
    const he = (this.w3 ||= V());
    he.subVectors(hd, q[0]).normalize();
    qt.setFromUnitVectors(z, he);
    let a = 0;
    for (let j = 0; j < m - 1; j++) {
      if (j) a += f * b.k[j - 1];
      z.copy(S[j]).applyAxisAngle(X, a).applyQuaternion(qt).multiplyScalar(g);
      q[j + 1].copy(q[j]).add(z);
    }
  }
  // yatarken bacak: her eklem yere iner; ön ayak dirsekten öne, arka ayak dizden öne katlanır
  katla(b, i, w, hd) {
    const m = b.e.length,
      on = b.on,
      Y = on ? (this.a.onYon ?? (m === 3 ? [-1, 1] : [-1, 1, 1])) : (this.a.arkaYon ?? (m === 3 ? [1, -1] : [1, -1, 1])),
      y0 = b.by * 0.55 + 0.01,
      yn = sign(b.n.x || (i % 2 ? -1 : 1)),
      T2 = (this.T2 ||= Array.from({ length: 6 }, () => V())),
      d = (this.w4 ||= V());
    T2[0].copy(b.c[0]).applyMatrix4(this.Dl[0]);
    for (let j = 0; j < m - 1; j++) {
      const l = b.c[j].distanceTo(b.c[j + 1]),
        ic = on && j === m - 2 ? this.a.dizIc || 0 : 0, // ön ayak dizden içe ve aşağı kıvrılır: deri keskin kırılmaz
        x = (T2[j].y - (on && j === m - 3 ? y0 + (this.a.dizYuk || 0) : y0)) / l,
        yu = this.a.yatYum || 0, // bacak birden değil, yavaşça kırılmaya başlar
        in_ = max(-0.25, yu && abs(x - 1) < yu ? 1 - (1 + yu - x) ** 2 / (4 * yu) : min(1, x)),
        yt = sqrt(max(0, 1 - in_ * in_)),
        ac = ic ? -ic * yn : (on ? (this.a.onAc ?? 0.1) : (this.a.arkaAc ?? 0.3)) * yn * (j === 0 ? 1 : 0.3);
      d.set(ac * yt, -in_, Y[j] * yt * sqrt(1 - ac * ac));
      T2[j + 1].copy(T2[j]).addScaledVector(d, l);
    }
    hd.lerp(T2[m - 1], yum(0, 0.9, w)); // ayak yerde kayarak katlanacağı yere gider
  }
  // otururken arka bacak: diz kalçanın önünde yukarıda, topuk yerde, pati öne bakar
  oturt(b, w, hd) {
    const T2 = (this.T2 ||= Array.from({ length: 6 }, () => V())),
      l = (j) => b.c[j].distanceTo(b.c[j + 1]),
      yn = sign(b.n.x || 1),
      p = T2[0].copy(b.c[0]).applyMatrix4(this.Dl[0]),
      y = b.by * 0.95,
      z = p.z - 0.2 * this.H,
      c = l(1),
      f = min(1.15, Math.atan2(p.y - y, p.z - z) + 0.12); // topuktan dize yön
    T2[2].set(p.x + yn * 0.012, y, z);
    T2[1].set(p.x + yn * 0.03, y + c * sin(f), z + c * cos(f));
    T2[3].set(p.x + yn * 0.03, b.by, z + sqrt(max(0, l(2) ** 2 - (b.by - y) ** 2)));
    hd.lerp(T2[3], w);
  }
  // zürafanın uzun koyu dili: ağzının içinden çıkar, üst dudağının önünden burnuna kıvrılır. yalnız yalanırken görünür
  dilYap() {
    const N = 14,
      R = 8,
      G = new T.BufferGeometry(),
      I = [],
      g = new T.Mesh(G, new T.MeshStandardMaterial({ color: "#5b4350", roughness: 0.4 }));
    G.setAttribute("position", new T.BufferAttribute(new Float32Array((N + 1) * R * 3), 3));
    for (let i = 0; i < N; i++)
      for (let j = 0; j < R; j++) {
        const a = i * R + j,
          b = i * R + ((j + 1) % R);
        I.push(a, b, a + R, b, b + R, a + R);
      }
    G.setIndex(I);
    // yanından görünen yol (yükseklik, ileri): boğaz, dudak, burun
    this.dilYol = new T.CatmullRomCurve3(
      [
        [1.462, 0.8],
        [1.457, 0.87],
        [1.452, 0.915],
        [1.4545, 0.936],
        [1.468, 0.941],
        [1.486, 0.929],
        [1.503, 0.911],
      ].map(([y, z]) => V(0, y, z)),
    );
    // dala uzanırken: dümdüz öne çıkar, ucu yukarı kıvrılıp yaprağı sarar
    this.dilOn = new T.CatmullRomCurve3(
      [
        [1.462, 0.8],
        [1.457, 0.87],
        [1.452, 0.92],
        [1.449, 0.955],
        [1.452, 0.986],
        [1.467, 1.005],
        [1.485, 0.997],
      ].map(([y, z]) => V(0, y, z)),
    );
    g.name = "dil";
    g.frustumCulled = false;
    g.visible = false;
    g.ustKemik = this.P[this.bas].kem;
    g.yerel = this.M[g.ustKemik].clone().invert();
    this.dil = g;
    this.govde.add(g);
    this.ag.push(g);
  }
  dilKur(e, x, o = 0) {
    const g = this.dil,
      P = g.geometry.attributes.position,
      N = 14,
      R = 8,
      p = (this.w3 ||= V()),
      t = (this.w4 ||= V());
    g.visible = e > 0.03;
    if (!g.visible) return;
    const uc = 0.4 + 0.6 * e; // yolun ne kadarını kaplar
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        q = uc * u,
        w = 0.014 * (1 + 0.3 * o) * sqrt(max(0, 1 - u ** 5)) * (1 - 0.25 * u) + 1e-5,
        on = yum(0.45, 1, q);
      this.dilYol.getPoint(q, p);
      this.dilYol.getTangent(q, t);
      if (o) {
        p.lerp(this.dilOn.getPoint(q, (this.w5 ||= V())), o);
        t.lerp(this.dilOn.getTangent(q, this.w5), o).normalize();
      }
      for (let j = 0; j < R; j++) {
        const a = (j / R) * TAU,
          y = 0.42 * w * sin(a) + 0.25 * w * cos(a) ** 2; // ortası oluklu
        P.setXYZ(i * R + j, w * cos(a) + x * on, p.y + y * t.z, p.z - y * t.y - abs(x) * 0.55 * on);
      }
    }
    P.needsUpdate = true;
    g.geometry.computeVertexNormals();
  }
  // geyiğin boynuzları modelde boyna bağlıydı: başa bağlanır, baş eğilince kopmaz
  boynuzBagla() {
    const q = this.ag[0],
      G = q.geometry,
      p = G.attributes.position,
      s = q.skeleton,
      hi = s.kn.indexOf(this.P[this.bas].kem),
      ni = s.kn.indexOf(this.P[this.boyun.at(-1)].kem),
      J0 = G.attributes.skinIndex,
      W0 = G.attributes.skinWeight,
      n = p.count,
      J = new Uint16Array(n * 4),
      W = new Float32Array(n * 4),
      pf = new Float32Array(n * 3),
      w = V(),
      M = this.M[s.kn[hi]].clone().multiply(s.boneInverses[hi]),
      I = M.clone().invert();
    this.byn = [];
    const dip = [V(), V()],
      aday = [];
    // boynuz ayrı parçadır: birbirine bağlı üçgen kümelerinden bütünü başın tepesinden yüksekte kalanlar
    const U = Array.from({ length: n }, (_, i) => i),
      kok = (i) => {
        while (U[i] !== i) i = U[i] = U[U[i]];
        return i;
      },
      alt = new Float32Array(n).fill(9),
      ust = new Float32Array(n).fill(-9),
      wx = new Float32Array(n);
    for (let t = 0; t < G.index.count; t += 3) for (const k of [1, 2]) U[kok(G.index.getX(t))] = kok(G.index.getX(t + k));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) ((J[i * 4 + k] = al(J0, i, k)), (W[i * 4 + k] = al(W0, i, k)));
      w.fromBufferAttribute(p, i);
      w.toArray(pf, i * 3);
      w.applyMatrix4(M);
      wx[i] = w.x;
      const c = kok(i);
      alt[c] = min(alt[c], w.y);
      ust[c] = max(ust[c], w.y);
    }
    for (let i = 0; i < n; i++) {
      if (alt[kok(i)] < 0.905 || ust[kok(i)] < 0.92) continue;
      J.set([ni, hi, 0, 0], i * 4);
      W.set([0, 1, 0, 0], i * 4);
      aday.push([i, V().fromArray(pf, i * 3), wx[i] > -0.035 ? 1 : 0, 1]);
    }
    // boynuz modelde kulağın arkasından çıkıyordu: alnın üstüne, kulağın önüne alınır
    const ile = V(0, -0.012, 0.04).applyMatrix3(new T.Matrix3().setFromMatrix4(I));
    for (const y of [0, 1]) dip[y].set(-0.035 + (y ? 0.034 : -0.034), 0.913, 0.534).applyMatrix4(I);
    for (const q of aday) q[1].add(ile).toArray(pf, q[0] * 3);
    this.byn = aday.map(([i, v, y, t]) => [i, v, dip[y], t]);
    G.setAttribute("position", new T.BufferAttribute(pf, 3));
    G.setAttribute("skinIndex", new T.BufferAttribute(J, 4));
    G.setAttribute("skinWeight", new T.BufferAttribute(W, 4));
  }
  // modelde olmayan kemik eklenir: yer gövde ölçüsünde, ust iskeletteki sırası
  kemikEkle(ad, ust, yer) {
    const b = new T.Bone(),
      u = this.K[ust];
    b.name = ad;
    u.add(b);
    b.position.copy(yer).applyMatrix4(this.N.clone().multiply(u.matrixWorld).invert());
    b.updateMatrixWorld(true);
    const i = this.K.push(b) - 1;
    this.no.set(b, i);
    this.M.push(new T.Matrix4().multiplyMatrices(this.N, b.matrixWorld));
    const p = new Int16Array(i + 1);
    p.set(this.par);
    p[i] = this.par[ust];
    this.par = p;
    return i;
  }
  // derinin kemiklere dağılımı yeniden yazılır, başlangıç duruşu bozulmaz. fn(yer, {kemik: ağırlık}, ağ, sıra) yeni ağırlıkları verir
  deriYaz(fn) {
    const m = new T.Matrix4(),
      v = V(),
      w = V();
    for (const g of this.ag) {
      if (!g.isSkinnedMesh) continue;
      const G = g.geometry,
        p = G.attributes.position,
        s = g.skeleton,
        J0 = G.attributes.skinIndex,
        W0 = G.attributes.skinWeight,
        n = p.count,
        J = new Uint16Array(n * 4),
        W = new Float32Array(n * 4),
        pf = new Float32Array(n * 3),
        X0 = s.kn.map((k, i) => this.M[k].clone().multiply(s.boneInverses[i])),
        kol = (k, u) => {
          let i = s.kn.indexOf(k);
          if (i < 0) {
            i = s.kn.push(k) - 1;
            s.bones.push(this.K[k]);
            X0.push(X0[u].clone());
            s.boneInverses.push(this.M[k].clone().invert().multiply(X0[u]));
          }
          return i;
        };
      for (let i = 0; i < n; i++) {
        const L = {};
        let en = 0,
          eb = 0;
        w.set(0, 0, 0);
        v.fromBufferAttribute(p, i);
        for (let k = 0; k < 4; k++) {
          const q = al(W0, i, k),
            b = al(J0, i, k);
          J[i * 4 + k] = b;
          W[i * 4 + k] = q;
          if (!q) continue;
          w.addScaledVector(v.clone().applyMatrix4(X0[b]), q);
          L[s.kn[b]] = (L[s.kn[b]] || 0) + q;
          if (q > en) ((en = q), (eb = b));
        }
        v.toArray(pf, i * 3);
        const y = fn(w, L, g, i);
        if (!y) continue;
        const D = Object.entries(y)
            .filter((q) => q[1] > 0.004)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4),
          t = D.reduce((a, q) => a + q[1], 0);
        m.elements.fill(0);
        for (let k = 0; k < 4; k++) {
          const b = D[k] ? kol(+D[k][0], eb) : 0,
            q = D[k] ? D[k][1] / t : 0;
          J[i * 4 + k] = b;
          W[i * 4 + k] = q;
          for (let e = 0; e < 16 && q; e++) m.elements[e] += X0[b].elements[e] * q;
        }
        w.applyMatrix4(m.invert()).toArray(pf, i * 3);
      }
      G.setAttribute("position", new T.BufferAttribute(pf, 3));
      G.setAttribute("skinIndex", new T.BufferAttribute(J, 4));
      G.setAttribute("skinWeight", new T.BufferAttribute(W, 4));
      s.boneMatrices = new Float32Array(s.bones.length * 16);
      s.boneTexture?.dispose();
      s.boneTexture = null;
      s.computeBoneTexture?.();
    }
  }
  // geyik ve devede kafatası ile kulaklar boyna bağlıydı, devenin boynu tek kemikti: baş bütün döner, boyun kavislenir, kulaklar oynar
  deriDuzelt() {
    const { P, K } = this,
      ge = this.id === "geyik",
      kem = (p) => K.findIndex((x) => x.name.includes(p)),
      bi = P[this.bas].kem,
      parca = (ad, ust, k) => {
        const i = P.push({ ad, ust, kem: k }) - 1;
        this.par[k] = i;
        return i;
      },
      ort = ge ? -0.03 : 0,
      KY = ge ? [0.062, 0.89, 0.5] : [0.075, 1.245, 0.745],
      kul = [1, -1].map((s) => this.kemikEkle("kulak" + s, bi, V(ort + s * KY[0], KY[1], KY[2])));
    this.kulak = kul.map((k) => parca("kulak", this.bas, k));
    if (ge) {
      const by = new Set(this.byn.map((q) => q[0]));
      this.deriYaz((v, L, g, i) => {
        if (by.has(i) || v.z < 0.38 || v.y < 0.66) return null;
        const u = (v.z - 0.52) * 0.545 + (v.y - 0.8) * 0.84,
          h = yum(-0.045, 0.04, u);
        if (h <= 0) return null;
        const y = {};
        let t = 0;
        for (const k in L) if (+k !== bi) t += L[k];
        for (const k in L) if (+k !== bi) y[k] = (L[k] / (t || 1)) * (1 - h);
        const s = v.x > ort ? 0 : 1,
          e = yum(0.045, 0.075, abs(v.x - ort)) * yum(0.855, 0.885, v.y) * yum(0.54, 0.505, v.z - (s ? 0 : 0.02)); // modelde sol kulak biraz öndedir
        y[bi] = (t ? h : 1) * (1 - e);
        if (e) y[kul[s]] = (t ? h : 1) * e;
        return y;
      });
      this.yirtikKapat(0.33, 0.63);
    } else {
      // boyun: omuzdan başa kavisli dört kemik
      const N = [
          [0.84, 0.47],
          [0.87, 0.6],
          [1.0, 0.7],
          [1.12, 0.755],
          [1.21, 0.79],
        ],
        ne = kem("Neck_16"),
        om = kem("Shoulders_17"),
        ce = P[this.cene].kem,
        S = [0];
      let ust = 0,
        uk = om;
      const B = N.slice(0, 4).map(([y, z], i) => {
        uk = this.kemikEkle("boyun" + i, uk, V(0, y, z));
        ust = parca("boyun" + i, ust, uk);
        return ust;
      });
      this.par[ne] = B[2];
      this.boyun = B;
      P[this.bas].ust = B[3];
      for (let i = 0; i < 4; i++) S.push(S[i] + hypot(N[i + 1][0] - N[i][0], N[i + 1][1] - N[i][1]));
      const Kb = [om, ...B.map((i) => P[i].kem), bi],
        bant = 0.055;
      this.deriYaz((v, L) => {
        if (v.z < 0.36 || v.y < 0.6) return null;
        // boyun çizgisinde en yakın yer
        let en = 9,
          s = 0;
        for (let i = 0; i < 4; i++) {
          const [y0, z0] = N[i],
            dy = N[i + 1][0] - y0,
            dz = N[i + 1][1] - z0,
            l = S[i + 1] - S[i];
          let u = ((v.y - y0) * dy + (v.z - z0) * dz) / (l * l);
          u = min(i === 3 ? 3 : 1, max(i ? 0 : -3, u));
          const d = hypot(v.y - y0 - dy * u, v.z - z0 - dz * u);
          if (d < en) ((en = d), (s = S[i] + u * l));
        }
        if (s < -0.07) return null;
        const y = {},
          W = Kb.map((_, i) => (i ? yum(S[i - 1] - bant, S[i - 1] + bant, s) : 1) * (i < 5 ? 1 - yum(S[i] - bant, S[i] + bant, s) : 1));
        // omuzda eski dağılım korunur
        for (const k in L) if (+k !== ne && +k !== bi && +k !== ce) y[k] = L[k] * W[0];
        let t = Object.values(y).reduce((a, b) => a + b, 0);
        if (W[0] > 0) y[om] = (y[om] || 0) + max(0, W[0] - t);
        for (let i = 1; i < 6; i++) y[Kb[i]] = (y[Kb[i]] || 0) + W[i];
        const c = L[ce] || 0,
          h = y[bi];
        if (h > 0) {
          const e = yum(0.045, 0.065, abs(v.x)) * yum(0.765, 0.735, v.z) * yum(1.225, 1.245, v.y),
            j = v.z > 0.8 || c > 0.9 ? c : c * yum(0.74, 0.8, v.z);
          y[bi] = h * (1 - e) * (1 - j);
          y[kul[v.x > 0 ? 0 : 1]] = h * e;
          y[ce] = h * (1 - e) * j;
        }
        return y;
      });
    }
  }
  // butta ve karında parçaların kenarları birbirine değmeden biter, kemikleri de ayrıdır: bacak açılınca aradan beyazlık görünürdü.
  // y0 ile y1 arasındaki noktaların kemik payları yakın komşularıyla yumuşatılır, iki kenar birlikte oynar
  yirtikKapat(y0, y1, r = 0.012) {
    const N = [],
      ku = this.kuyruk.slice(1).map((i) => this.P[i].kem),
      kova = new Map(),
      k = (v, a = 0, b = 0, c = 0) => `${floor(v.x / r) + a},${floor(v.y / r) + b},${floor(v.z / r) + c}`;
    this.deriYaz((v, L, g, i) => {
      if (v.y < y0 || v.y > y1) return null;
      const q = { v: v.clone(), L: { ...L }, i, g },
        p = ku.reduce((a, b) => a + (L[b] || 0), 0);
      // kuyruğun kendisi dışarıda kalır; buttaki noktalar kuyrukla sallanmaz
      if (abs(v.x + 0.03) < 0.03 && v.z < -0.24 && p > 0.15) return null;
      if (p > 0 && p < 0.9) for (const b of ku) delete q.L[b];
      N.push(q);
      kova.has(k(v)) ? kova.get(k(v)).push(q) : kova.set(k(v), [q]);
      return null;
    });
    for (const q of N) {
      q.K = [];
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (let c = -1; c < 2; c++)
            for (const e of kova.get(k(q.v, a, b, c)) || []) {
              const d = e.v.distanceTo(q.v) / r;
              if (d < 1) q.K.push([e, (1 - d * d) ** 2]);
            }
    }
    for (let n = 0; n < 5; n++) {
      for (const q of N) {
        q.Y = {};
        let t = 0;
        for (const [e, w] of q.K) {
          for (const b in e.L) q.Y[b] = (q.Y[b] || 0) + e.L[b] * w;
        }
        t = Object.values(q.Y).reduce((a, b) => a + b, 0);
        for (const b in q.Y) q.Y[b] /= t;
      }
      for (const q of N) q.L = q.Y;
    }
    const S = new Map(N.map((q) => [q.g.id + ":" + q.i, q.L]));
    this.deriYaz((v, L, g, i) => S.get(g.id + ":" + i) || null);
  }
  // yavruda boynuz küçüktür: 0 yok, 1 tam boy
  boynuz(g) {
    if (this.kus) return this.kus.yavru(g);
    if (this.id === "keci" && !this.byn) {
      const q = this.ag.find((x) => /Antle/.test(x.material.name)),
        p0 = q.geometry.attributes.position,
        M = this.M[q.ustKemik].clone().multiply(q.yerel),
        pf = new Float32Array(p0.count * 3),
        L = [[], []];
      this.byn = [];
      for (let i = 0; i < p0.count; i++) {
        const v = V().fromBufferAttribute(p0, i);
        v.toArray(pf, i * 3);
        L[v.y > 0 ? 1 : 0].push([v.clone().applyMatrix4(M).y, v, i]);
      }
      for (const l of L) {
        l.sort((a, b) => a[0] - b[0]);
        const n = floor(l.length * 0.12),
          d = V();
        for (let i = 0; i < n; i++) d.addScaledVector(l[i][1], 1 / n);
        for (const [, v, i] of l) this.byn.push([i, v, d, 1]);
      }
      q.geometry.setAttribute("position", new T.BufferAttribute(pf, 3));
      this.bynAg = q;
    }
    if (!this.byn) return;
    if (this.bynAg) this.bynAg.visible = g > 0.12; // bebeğin boynuzu henüz yok
    const p = (this.bynAg || this.ag[0]).geometry.attributes.position,
      v = V();
    g = max(0.08, g);
    for (const [i, a, o, t] of this.byn) {
      v.copy(a).lerp(o, (1 - g) * t);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true;
  }
  // burnun (filde hortum ucunun) gövdeye göre yeri: ileri z, yükseklik y
  agizYer(v = V()) {
    if (this.hortum.length) return v.setFromMatrixPosition(this.F[this.P[this.hortum.at(-1)].kem]);
    return v.copy(this.burun).applyMatrix4(this.F[this.P[this.bas].kem]);
  }
  boyu(b, f) {
    const m = b.e.length,
      w = (this.w1 ||= V()),
      z = (this.w2 ||= V());
    let a = 0;
    w.subVectors(b.c[1], b.c[0]);
    for (let j = 1; j < m - 1; j++) {
      a += f * b.k[j - 1];
      z.subVectors(b.c[j + 1], b.c[j]).applyAxisAngle(X, a);
      w.add(z);
    }
    return w.length();
  }
  at() {
    for (const g of this.ag) {
      g.geometry.dispose();
      for (const x of ["map", "normalMap"]) g.material[x]?.dispose();
      g.material.dispose();
      g.skeleton?.boneTexture?.dispose();
    }
    this.kok.removeFromParent();
  }
}

/* karttaki kadraj: hayvan nereye dönerse dönsün ortada kalır. tasma: tuvalin karttan ne kadar büyük olduğu */
export function kadraj(h, aci = h.aci0, kam, tasma = 1.4, A0 = h.aci0) {
  const k = h.kutu,
    L = k.max.z - k.min.z,
    W = k.max.x - k.min.x,
    uc = h.a.ucan,
    yari = uc ? h.boy * 0.92 : max((L * sin(A0) + W * cos(A0)) / 2, h.boy / 2) * 1.06,
    zc = (k.max.z + k.min.z) / 2,
    u = (yari * tasma) / Math.tan((kam.fov * D) / 2);
  const cx = h.pos.x + sin(h.yon) * zc,
    cz = h.pos.z + cos(h.yon) * zc,
    cy = uc ? 0 : h.boy / 2;
  kam.position.set(cx + sin(aci) * u * 0.985, cy + u * 0.17, cz + cos(aci) * u * 0.985);
  kam.near = u * 0.2;
  kam.far = u * 3;
  kam.updateProjectionMatrix();
  kam.lookAt(cx, cy, cz);
  kam.updateMatrixWorld();
}
export function kartSahnesi() {
  // ışık ve yerdeki yumuşak gölge
  const s = new T.Scene(),
    d = new T.DirectionalLight("#fff4e2", 2.5),
    g = new T.DirectionalLight("#dcecff", 0.55);
  d.position.set(2.4, 5, 3.2);
  g.position.set(-3, 1.5, -2);
  s.add(new T.HemisphereLight("#ffffff", "#a89c88", 2), d, g);
  const leke = (s.leke = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 v;void main(){float r=length(v);if(r>1.)discard;gl_FragColor=vec4(.06,.16,.23,.42*pow(1.-r,1.25));}",
    }),
  ));
  s.add(leke);
  s.onBeforeRender = kartIsigi;
  s.koy = (h) => {
    if (s.su !== h) {
      s.su?.kok.removeFromParent();
      s.add(h.kok);
      s.su = h;
    }
    const k = h.kutu;
    leke.visible = !h.a.ucan;
    const z = ((k.min.z + k.max.z) / 2) * 0.55;
    leke.position.set(h.pos.x + sin(h.yon) * z, 0.002, h.pos.z + cos(h.yon) * z);
    leke.rotation.y = h.yon;
    leke.scale.set((k.max.x - k.min.x) * 1.7, 1, (k.max.z - k.min.z) * 1.02);
  };
  return s;
}
