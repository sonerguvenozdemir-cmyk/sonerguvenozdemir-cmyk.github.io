// Gerçek üç boyutlu hayvan: her yanı modellenmiş iskeletli gövde. Ayaklar yere basınca orada kalır,
// bacaklar eklemlerinden bükülür; boyun, kulak, kuyruk, çene ayrı oynar. Tarayıcıda da Node'da da çalışır.
import * as T from "three";
const { sin, cos, abs, min, max, PI, hypot, sqrt, sign, floor } = Math, D = PI / 180, TAU = 2 * PI;
export const yum = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dal = (x) => sin(TAU * x), kes = (x) => x - floor(x), sar = (a) => Math.atan2(sin(a), cos(a));
export const yakla = (x, y, hiz, dt) => x + (y - x) * (1 - Math.exp(-hiz * dt));
// zaman çizelgesi: ara(u, 0,0, .3,1, 1,0) — noktalar arasında yumuşak geçer
export const ara = (u, ...q) => { if (u <= q[0]) return q[1]; for (let i = 2; i < q.length; i += 2) if (u <= q[i]) return q[i - 1] + (q[i + 1] - q[i - 1]) * yum(q[i - 2], q[i], u); return q.at(-1); };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

/* ---- hayvanlar: boy metre (odaya sığsın diye büyükler küçük), on: modelin baktığı yön, bacak: kalçadan ayağa eklemler ----
   bacak sırası: sol ön, sağ ön, sol arka, sağ arka; k: ara eklemlerin bükülme yönü (+ ayak geri, - ayak ileri) */
const LR = (f) => [f("L"), f("R")], ken = (o, a, ko = [1], ka = [1, -1]) => [...LR((s) => ({ e: o(s), k: ko })), ...LR((s) => ({ e: a(s), k: ka }))];
const bx = (n) => `Bone0${n}_`;
export const AYAR = {
  kopek: { on3: 0, arka3: 0, oturur: 1, arkaYon: [1, 1, -1], uykuBoy: [46, 6, 0], boy: .64, on: 0, bacak: ken((s) => [`FrontUpperLeg${s}`, `FrontLowerLeg${s}`, `IKFrontLeg${s}`, `FF${s}_`], (s) => [`BackLeg${s}`, `BackUpperLeg${s}`, `BackLowerLeg${s}`, `IKBackLeg${s}`, `FFB${s}_`], [-1]), boyun: ["Neck1", "Neck2", "Neck3"], bas: "Head", kulak: ["Ear1L", "Ear1R"], kuyruk: ["Tail1", "Tail2", "Tail3", "Tail4", "Tail5"], egil: 70, bo: .8 },
  koyun: { arkaYon: [1, 1, -1], boy: .72, on: 0, bacak: ken((s) => [`FrontUpperLeg${s}`, `FrontLowerLeg${s}`, `IKFrontLeg${s}`, `FF${s}_`], (s) => [`BackLeg${s}`, `BackUpperLeg${s}`, `BackLowerLeg${s}`, `IKBackLeg${s}`, `FFB${s}_`]), boyun: ["Neck1", "Neck2", "Neck3"], bas: "Head", kuyruk: ["Tail1", "Tail2"], egil: 80 },
  geyik: { yeEi: 5, arkaYon: [1, 1, -1], uykuBoy: [34, 6, 34], boy: 1.15, on: 0, bacak: ken((s) => [`FrontUpperLeg${s}`, `FrontLowerLeg${s}`, `IKFrontLeg${s}`, `FF${s}_`], (s) => [`BackLeg${s}`, `BackUpperLeg${s}`, `BackLowerLeg${s}`, `IKBackLeg${s}`, `FFB${s}_`]), boyun: ["Neck1", "Neck2", "Neck3"], bas: "Head", kuyruk: ["Tail1", "Tail2", "Tail3"], egil: 95 },
  inek: { boy: .98, on: 0, bacak: ken((s) => [`${s}FBXASC032UpperArm`, `${s}FBXASC032Forearm`, `${s}FBXASC032Hand`], (s) => [`${s}FBXASC032Thigh`, `${s}FBXASC032Calf`, `${s}FBXASC032HorseLink`, `${s}FBXASC032Foot`]), boyun: ["FBXASC032Neck"], bas: "FBXASC032Head", cene: "Bone_jaw", kulak: ["Bone_earL", "Bone_earR"], kuyruk: ["Bone_tail_01", "Bone_tail_02", "Bone_tail_03", "Bone_tail_04", "Bone_tail_05"], egil: 62 },
  deve: { yeEi: 6, boy: 1.3, on: 0, bacak: ken((s) => [`FrontUpLeg${s}`, `FrontLowLeg${s}`, `FrontFoot${s}`], (s) => [`BackUpLeg${s}`, `BackLowLeg${s}`, `BackFoot${s}`], [1], [-1]), boyun: ["Neck_16"], bas: "Head_14", kuyruk: ["Back001", "Back002", "Back003", "Back004", "Back005"], egil: 50 },
  fil: { yeEi: 0, ayakta: [6, 6, 0], boy: 1.2, on: 0, bacak: ken((s) => [`DEF-humerus${s}`, `DEF-forearm${s}`, `DEF-manus${s}`], (s) => [`DEF-femur${s}`, `DEF-tibia${s}`, `DEF-pes${s}`], [-1], [1]), boyun: ["DEF-neck_01", "DEF-neck_02"], bas: "DEF-head", cene: "DEF-jaw", kulak: ["DEF-ear_rootL", "DEF-ear_rootR"], kuyruk: ["DEF-tail_01", "DEF-tail_03", "DEF-tail_05"], hortum: ["DEF-trunk_01", "DEF-trunk_03", "DEF-trunk_05", "DEF-trunk_07", "DEF-trunk_09", "DEF-trunk_11", "DEF-trunk_13"], egil: 16, agir: 1, bo: .6, ba: .6 },
  keci: { boy: .8, on: 90, bacak: [...LR((s) => ({ e: [`LegF${s}1_`, `LegF${s}2_`, `LegF${s}3_`, `LegF${s}Ankle`], k: [-.35, 1] })), ...LR((s) => ({ e: [`LegB${s}1_`, `LegB${s}2_`, `LegB${s}3_`, `LegB${s}Ankle`], k: [1, -1] }))], boyun: ["Neck1", "Neck2", "Neck3"], bas: "Head", cene: "Jaw_", kulak: ["EarL1", "EarR1"], kuyruk: ["Tail1", "Tail2", "Tail3"], egil: 88 },
  tavsan: { yeEi: 0, yatBoy: -12, uykuBoy: [-8, 0, 0], on3: 0, arka3: 0, boy: .3, on: 90, bacak: [...LR((s) => ({ e: [`LegF${s}1_`, `LegF${s}2_`, `LegF${s}3_`, `LegF${s}Ankle`], k: [-.6, 1] })), ...LR((s) => ({ e: [`LegB${s}1_`, `LegB${s}2_`, `LegB${s}3_`, `LegB${s}Ankle`], k: [1, -1] }))], boyun: ["Neck1"], bas: "Head", cene: "Jaw_", kulak: ["EarL1", "EarR1"], kuyruk: ["Tail1"], egil: 25, sek: 1 },
  at: { yeEi: 4, ayakta: [30, 6, 0], boy: 1.25, on: 180, bacak: [["44", "46", "48"], ["43", "45", "47"]].map((e) => ({ e: e.map(bx), k: [1] })).concat([["34", "36", "38", "40"], ["33", "35", "37", "39"]].map((e) => ({ e: e.map(bx), k: [1, -1] }))), boyun: ["Bone001_", "Bone002_", "Bone003_", "Bone004_"], bas: "Bone013_", kuyruk: ["Bone027_", "Bone028_", "Bone029_", "Bone030_"], egil: 85 },
  zurafa: { yeEi: 8, ayakta: [12, 14, 0], boy: 1.7, on: 180, bacak: [["20", "21", "22"], ["17", "18", "19"]].map((e) => ({ e: e.map(bx), k: [1] })).concat([["26", "27", "28"], ["23", "24", "25"]].map((e) => ({ e: e.map(bx), k: [-1] }))), boyun: ["Bone030_", "Bone031_", "Bone032_", "Bone033_"], bas: "Bone034_", kuyruk: ["Bone010_", "Bone011_", "Bone012_", "Bone013_", "Bone014_"], egil: 45 },
  penguen: { yeEi: 0, yeE: 82, ayakta: [26, 10, 22], boy: .6, on: 0, klipli: 1, boyun: ["Penguin003", "Penguin004"], bas: "AnimalHead", kanat: ["Pectoral_L_", "Pectoral_R_"], egil: 40 },
  kartal: { boy: .62, on: 0, ucan: 1, boyun: ["Bip01_Neck"], bas: "Bip01_Head", egil: 20 },
};

/* ---- GLB okuma ---- */
export async function coz(tampon, GLTFLoader, dokuYap) {
  const b = new Uint8Array(tampon), n = new DataView(tampon).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n)));
  for (const t of j.textures || []) if (t.extensions?.EXT_texture_webp) { t.source = t.extensions.EXT_texture_webp.source; delete t.extensions; }
  for (const k of ["extensionsRequired", "extensionsUsed"]) if (j[k]) { j[k] = j[k].filter((x) => x !== "EXT_texture_webp"); if (!j[k].length) delete j[k]; }
  const m = new TextEncoder().encode(JSON.stringify(j)), p = (4 - m.length % 4) % 4, son = b.subarray(20 + n), y = new Uint8Array(20 + m.length + p + son.length).fill(32); y.set(b.subarray(0, 20)); y.set(m, 20); y.set(son, 20 + m.length + p);
  const d = new DataView(y.buffer); d.setUint32(8, y.length, true); d.setUint32(12, m.length + p, true);
  const L = new GLTFLoader(); L.register((q) => ({ name: "doku", async loadTexture(i) { const im = q.json.images[q.json.textures[i].source]; return dokuYap(await q.getDependency("bufferView", im.bufferView), im.mimeType); } }));
  return new Promise((r, h) => L.parse(y.buffer, "", r, h));
}

/* ---- hareketler: kanallara ekler. u 0..1 ilerleme, z yumuşak zarf, t saniye ----
   by: boyun aşağı(+)/yukarı(-), bd: boyun sağa sola, bas: baş aşağı, bx: baş yana yatık, bz: baş sağa sola, ku: kulak, kd/kk: kuyruk yana/kalkık,
   y: gövde yükselir, ei: gövde öne eğilir(+), yt: gövde yatar, c: çene, a[i]: ayak kaydırması (metre/bacak boyu) */
export const HAREKET = {
  bak: (k, u, z, t, h) => { const a = ara(u, 0, 0, .18, 1, .42, 1, .62, -1, .85, -1, 1, 0) * h.yan; k.bd += 26 * a; k.bz += 14 * a; k.by -= 5 * z; k.ku += 10 * dal(t * .9) * z; },
  kaldir: (k, u, z, t) => { const a = ara(u, 0, 0, .2, 1, .8, 1, 1, 0); k.by -= 14 * a; k.bas -= 8 * a; k.ku -= 8 * a; k.kd += 14 * dal(t * 1.1) * z; },
  seslen: (k, u, z, t, h) => { const a = ara(u, 0, 0, .16, 1, .86, 1, 1, 0); k.by -= (h.s.sek ? 6 : 12) * a; k.bas -= 12 * a * (.4 + h.agiz) ; k.bd += 7 * dal(t * .35) * a; k.kd += 12 * dal(t * 1.3) * z; },
  otla: (k, u, z, t, h) => { const a = ara(u, 0, 0, .3, 1, .78, 1, 1, 0); k.by += h.a.egil * a; k.bas -= 10 * a; k.c += 5 * max(0, dal(t * 1.7)) * yum(.7, 1, a); k.bz += 5 * dal(t * .5) * a; k.kd += 16 * dal(t * .8) * z; k.ku += 8 * dal(t * 1.3) * a; },
  yan: (k, u, z, t, h) => { const a = ara(u, 0, 0, .22, 1, .5, 1, .68, -.8, .86, -.8, 1, 0) * h.yan; k.bx += 20 * a; k.bd += 8 * a; k.ku += 12 * abs(a); k.kd += 22 * dal(t * 2.4) * z; },
  silkin: (k, u, z, t) => { const a = ara(u, 0, 0, .12, .5, .3, 1, .7, .9, 1, 0), s = dal(t * 5.2); k.bx += 25 * s * a; k.yt += 5 * dal(t * 5.2 - .18) * a; k.bd += 7 * dal(t * 5.2 + .2) * a; k.ku += 26 * dal(t * 5.2 - .1) * a; k.kd += 26 * dal(t * 5.2 - .4) * a; k.by += 6 * a; },
  kuyruk: (k, u, z, t, h) => { k.kd += 38 * dal(t * 2.7) * z; k.kk += 10 * z; k.yt += 1.6 * dal(t * 2.7 + .25) * z; k.yw += 2.2 * dal(t * 2.7 + .5) * z; k.by -= 6 * z; k.bx += 8 * dal(t * .6) * z; },
  esele: (k, u, z, t, h) => { const i = h.yan > 0 ? 0 : 1, a = ara(u, 0, 0, .15, 1, .85, 1, 1, 0), q = kes(t * .95), v = q < .45 ? yum(0, .45, q) : 1 - yum(.45, 1, q), y = q < .45 ? sin(PI * q / .45) : .1; k.a[i][1] += (.1 + .16 * y) * a; k.a[i][2] += (.22 * v - .06) * a; k.y -= .012 * a; k.yt += (i ? -1 : 1) * -1.6 * a; k.by += 16 * a; k.bas += 6 * a; k.kd += 14 * dal(t * .9) * z; },
  gerin: (k, u, z, t, h) => { const a = ara(u, 0, 0, .3, 1, .7, 1, 1, 0); k.ei += 13 * a; k.y -= .1 * a; k.gz -= .16 * a; k.a[0][2] += .16 * a; k.a[1][2] += .16 * a; k.by -= 26 * a; k.kk += 16 * a; k.kd += 14 * dal(t * 2.2) * a; },
  zipla: (k, u, z, t, h) => { const n = 2, q = kes(u * n) , a = q < .22 ? -sin(PI * q / .22) * .1 : q < .72 ? sin(PI * (q - .22) / .5) * .3 : -sin(PI * (q - .72) / .28) * .09; k.y += a; if (a > 0) { for (const e of k.a) e[1] += a * .82; k.ei -= 5 * dal((q - .22) / .5); } k.by -= 8 * z; k.ku += 14 * a / .3; k.kd += 26 * dal(t * 2.6) * z; k.kk += 12 * z; },
  sevdir: (k, u, z, t, h) => { const a = ara(u, 0, 0, .18, 1, .85, 1, 1, 0); k.by -= 9 * a; k.bas -= 7 * a; k.bx += (9 + 7 * dal(t * .55)) * a * h.yan; k.bz += 7 * dal(t * .4) * a; k.ku += 14 * a; k.kd += 24 * dal(t * 2.1) * a; k.yt += 1.4 * dal(t * .55) * a; },
  surtun: (k, u, z, t, h) => { const a = ara(u, 0, 0, .15, 1, .88, 1, 1, 0), s = dal(t * .62); k.bd += 15 * s * a; k.bx += 15 * dal(t * .62 - .12) * a; k.by += 9 * a; k.yt += 2.2 * dal(t * .62 - .2) * a; k.yw += 2.5 * s * a; k.kd += 24 * dal(t * 1.6) * a; k.ku += 14 * a; },
  irkil: (k, u, z, t) => { const a = sin(PI * u); k.y += .05 * a; k.by -= 20 * a; k.ku -= 18 * a; k.ei -= 2 * a; },
  sin: (k, u, z, t) => { const a = ara(u, 0, 0, .3, 1, .8, 1, 1, 0); k.y -= .1 * a; k.by += 10 * a; k.bas -= 6 * a; k.ku += 20 * a; },
  kulak: (k, u, z, t) => { k.ku += 24 * max(0, dal(t * 1.9)) * z; k.kf += 20 * dal(t * 1.2) * z; k.bx += 6 * dal(t * .8) * z; k.by -= 4 * z; },
  hortum: (k, u, z, t, h) => { const a = ara(u, 0, 0, .28, 1, .74, 1, 1, 0); k.ho -= 28 * a; k.by -= 6 * a; k.bas -= 6 * a; k.ku += 26 * dal(t * .7) * z; k.kd += 14 * dal(t * .8) * z; },
  sallan: (k, u, z, t, h) => { const s = dal(t * .42); k.hy += 9 * dal(t * .42 - .1) * z; k.bd += 6 * s * z; k.yt += 1.5 * s * z; k.ku += 24 * dal(t * .6) * z; k.kd += 16 * dal(t * .7) * z; },
  dikil: (k, u, z, t, h) => { if (h.klip.dikil) return; const a = ara(u, 0, 0, .25, 1, .75, 1, 1, 0); k.ei -= 34 * a; k.y += .16 * a; k.gz -= .22 * a; for (const i of [0, 1]) { k.a[i][1] += .62 * a; k.a[i][2] -= .1 * a; } k.by += 24 * a; k.bd += 14 * dal(t * .5) * a * h.yan; k.ku += 14 * dal(t * 1.1) * a; },
  kokla: (k, u, z, t, h) => { const a = ara(u, 0, 0, .25, 1, .8, 1, 1, 0); k.by += h.a.egil * .45 * a; k.bas += (4 + 5 * dal(t * 2.6)) * a; k.bd += 13 * dal(t * .5) * a * h.yan; k.ku += 8 * dal(t * 1.7) * z; k.kd += 20 * dal(t * 2) * z; },
  basSalla: (k, u, z, t) => { k.by += 15 * dal(t * 1.15) * z; k.bas += 9 * dal(t * 1.15 - .12) * z; k.bd += 5 * dal(t * .57) * z; k.kd += 24 * dal(t * 1.1) * z; k.ku += 12 * dal(t * 2.3) * z; },
  // odada yaşarken: yemek (sürdükçe başı aşağıda çiğner), burnuyla itmek, yüksekteki yaprağı koparmak
  ye: (k, u, z, t, h) => { const s = t / max(u, 1e-4), a = yum(0, 1.3, t) * yum(0, 1.3, s - t), q = h.yeKat ?? 1; k.by += (h.a.yeE ?? h.a.egil) * q * a + 3.2 * dal(t * .42) * a; k.bas += (-10 * q + 4.5 * dal(t * 1.6)) * a; k.c += 9 * max(0, dal(t * 1.6 + .2)) * yum(.7, 1, a); k.bz += 5 * dal(t * .27) * a; k.kd += 15 * dal(t * .8) * z; k.ku += 7 * dal(t * 1.1) * a; const e = h.a.yeEi ?? 4; k.ei += e * a; k.y -= e * .013 * a; },
  durt: (k, u, z, t, h) => { const a = ara(u, 0, 0, .42, 1, .6, .92, 1, 0), i = ara(u, 0, 0, .42, -.5, .58, 1, 1, 0); k.by += h.a.egil * .8 * a - 12 * max(0, i); k.bas -= 14 * max(0, i); k.gz += .16 * i; k.ei += 3 * a; k.ku -= 8 * a; k.kd += 28 * dal(t * 2.4) * z; k.kk += 12 * z; },
  yaprak: (k, u, z, t, h) => { const s = t / max(u, 1e-4), a = yum(0, 1.1, t) * yum(0, 1.1, s - t), q = kes(t * .42), c = yum(0, .3, q) * yum(.62, .42, q); k.by += (h.yapKat ?? 0) * a - 5 * c * a; k.bas -= (9 + 6 * c) * a; k.bz += 9 * dal(t * .21) * a; k.c += (7 * c + 6 * max(0, dal(t * 1.8))) * a; k.ku += 9 * dal(t * .9) * a; k.kd += 14 * dal(t * .7) * z; },
  // penguen
  kanatCirp: (k, u, z, t) => { k.kn += 34 * (.5 - .5 * cos(TAU * t * 2.6)) * z; k.by -= 8 * z; k.yt += 2.5 * dal(t * 1.3) * z; },
  // kartal
  suzul: (k, u, z, t, h) => { k.yt += 13 * dal(t * .28) * z * h.yan; k.bd += 9 * dal(t * .3) * z; },
  daire: (k, u, z, t, h) => { k.yt += 24 * z * h.yan; k.ei += 4 * z; k.bd -= 8 * z * h.yan; },
  dalis: (k, u, z, t) => { const a = ara(u, 0, 0, .28, 1, .62, -.8, 1, 0); k.ei += 22 * a; k.y -= .12 * a; },
};
export const KART = { // dokunuşta sırayla: her dokunuş ikişer üçer hareket
  kopek: "kuyruk yuru yan zipla sevdir gerin silkin kokla", inek: "seslen kuyruk otla yuru bak basSalla", at: "basSalla yuru esele kuyruk bak silkin", koyun: "seslen yuru otla kulak bak silkin", keci: "yan yuru zipla otla esele silkin",
  tavsan: "kulak yuru dikil kokla zipla bak", geyik: "bak yuru kulak otla kaldir esele", fil: "hortum yuru sallan kulak ot basSalla", deve: "basSalla yuru otla bak yan kaldir", zurafa: "bak yuru otla kuyruk kaldir yan", penguen: "kanatCirp yuru silk bak temizle yan", kartal: "daire suzul dalis daire suzul",
};

const al = (a, i, j) => j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i);
const SON = .45; // yarıda kesilen hareketin sönme süresi
/* ---- hayvan ---- */
export class Hayvan {
  constructor(id, gltf) {
    const a = this.a = AYAR[id], sc = gltf.scene; this.id = id; this.s = {}; this.t = 0; this.yan = 1; this.agiz = 0; this.kok = new T.Group(); this.govde = new T.Group(); this.kok.add(this.govde);
    // klipler
    this.mx = new T.AnimationMixer(sc); this.klip = {}; let KL = gltf.animations; if (id === "tavsan") { const c = KL[0], b = (ad, x, y) => T.AnimationUtils.subclip(c, ad, x * 30, y * 30, 30); KL = [b("dur", 0, 8.9), b("dikil", 9.1, 13.2), b("sekis", 3.8, 3.9)]; }
    for (const c of KL) { const q = this.klip[c.name] = this.mx.clipAction(c); q.play(); q.setEffectiveWeight(0); }
    this.ana = this.klip.dur || this.klip.uc || null; this.simdi = this.ana; if (this.ana) this.ana.setEffectiveWeight(1); this.mx.update(0); sc.updateMatrixWorld(true);
    // kemikler ve parçalar
    const K = this.K = [], no = this.no = new Map; sc.traverse((x) => { if (x.isBone) { no.set(x, K.length); K.push(x); } }); const bul = (p) => { const q = K.find((x) => x.name.includes(p)); if (!q) throw Error(id + " kemik yok: " + p); return no.get(q); };
    const P = this.P = [{ ad: "govde", ust: -1, kem: -1 }], par = this.par = new Int16Array(K.length).fill(-1), ac = (ad, ust, kem, baska = []) => { const i = P.push({ ad, ust, kem }) - 1; par[kem] = i; for (const b of baska) par[b] = i; return i; };
    const zin = (ad, L, ust = 0) => (L || []).map((n, i) => (ust = ac(ad + i, ust, bul(n))));
    this.boyun = zin("boyun", a.boyun); this.bas = ac("bas", this.boyun.at(-1), bul(a.bas)); if (a.cene) this.cene = ac("cene", this.bas, bul(a.cene)); this.kulak = (a.kulak || []).map((n) => ac("kulak", this.bas, bul(n))); this.kuyruk = zin("kuyruk", a.kuyruk); this.hortum = zin("hortum", a.hortum, this.bas); this.kanat = (a.kanat || []).map((n) => ac("kanat", 0, bul(n)));
    this.B = (a.bacak || []).map((b) => { const n = b.k.length + 2, e = b.e.map(bul), p = []; for (let i = 0; i < n; i++) p.push(ac("bacak", 0, e[i], i === n - 1 ? e.slice(n) : [])); return { p, on: 0, fl: 0, e: e.slice(0, n), k: b.k, q: e.slice(0, n).map(() => V()), c: e.slice(0, n).map(() => V()) }; });
    // atası parça olan kemik o parçaya uyar
    const isle = (x, u) => { const i = no.get(x); if (i !== undefined) { if (par[i] < 0) par[i] = u; u = par[i]; } for (const c of x.children) isle(c, u); }; isle(sc, 0);
    // ağlar: iskelet hesabı burada yapılır, çizici yalnız gösterir
    this.ag = []; sc.traverse((x) => { if (x.isMesh) this.ag.push(x); });
    this.IB = new Map; const ust = (x) => { while (x && !x.isBone) x = x.parent; return x; };
    const N0 = new T.Matrix4().makeRotationY(-a.on * D); this.N = N0; this.M = K.map(() => new T.Matrix4()); this.kemikle();
    // ölçü: başlangıç duruşunun gerçek noktaları
    const nok = []; const v = V(), w = V(), m = new T.Matrix4(); for (const g of this.ag) { const pz = g.geometry.attributes.position, J = g.geometry.attributes.skinIndex, W = g.geometry.attributes.skinWeight, st = max(1, floor(pz.count / 6000)); for (let i = 0; i < pz.count; i += st) { v.fromBufferAttribute(pz, i); if (g.isSkinnedMesh) { w.set(0, 0, 0); let en = 0, eb = 0; for (let j = 0; j < 4; j++) { const q = al(W, i, j); if (!q) continue; const b = no.get(g.skeleton.bones[al(J, i, j)]); m.multiplyMatrices(this.M[b], g.skeleton.boneInverses[al(J, i, j)]); w.addScaledVector(v.clone().applyMatrix4(m), q); if (q > en) en = q, eb = b; } nok.push([w.clone(), eb]); } else nok.push([v.clone().applyMatrix4(m.multiplyMatrices(N0, g.matrixWorld)), no.get(ust(g)) ?? -1]); } }
    const ky = nok.map((q) => q[0].y).sort((p, q) => p - q), alt = ky[0], boy = a.ucan ? (() => { const k = new T.Box3().setFromPoints(nok.map((q) => q[0])); return (k.max.x - k.min.x) / 2; })() : ky.at(-1) - alt, S = a.boy / boy; let ort = V();
    if (this.B.length) { for (const b of this.B) ort.add(v.setFromMatrixPosition(this.M[b.e.at(-1)])); ort.multiplyScalar(1 / this.B.length); } else { const k = new T.Box3().setFromPoints(nok.map((q) => q[0])); k.getCenter(ort); if (a.ucan) ort.setFromMatrixPosition(this.M[bul("Bip01_Spine")]); if (a.klipli) { ort.set(0, 0, 0); let n = 0; for (const [q] of nok) if (q.y < alt + boy * .06 && q.z > -1e9) { ort.add(q); n++; } ort.multiplyScalar(1 / n); } }
    const y0 = a.ucan ? ort.y : alt; this.N = new T.Matrix4().makeScale(S, S, S).multiply(new T.Matrix4().makeTranslation(-ort.x, -y0, -ort.z)).multiply(N0); this.kemikle(); const q0 = new T.Matrix4().makeScale(S, S, S).multiply(new T.Matrix4().makeTranslation(-ort.x, -y0, -ort.z)); for (const q of nok) q[0].applyMatrix4(q0);
    const kutu = this.kutu = new T.Box3().setFromPoints(nok.map((q) => q[0])); this.boy = a.boy; this.nok = nok;
    // ayak bilgisi: bilek yüksekliği, tırnak ucu, doğal basma yeri
    for (const b of this.B) { const A = v.setFromMatrixPosition(this.M[b.e.at(-1)]).clone(), pa = b.p.at(-1); let yl = 1e9, zu = -1e9; const L = nok.filter((q) => par[q[1]] === pa); for (const [q] of L) yl = min(yl, q.y); for (const [q] of L) if (q.y < yl + max(.004, (A.y - yl) * .35)) zu = max(zu, q.z); b.by = A.y - (L.length > 3 ? yl : 0); b.tz = L.length > 3 ? max(.0, (zu - A.z) * .8) : 0; b.n = V(A.x, 0, A.z); b.say = L.length; b.kal = V().setFromMatrixPosition(this.M[b.e[0]]); b.uz = 0; for (let i = 1; i < b.e.length; i++) b.uz += V().setFromMatrixPosition(this.M[b.e[i]]).distanceTo(V().setFromMatrixPosition(this.M[b.e[i - 1]])); b.x = 0; b.z = 0; b.yw = 0; b.fz = 0; b.hav = 0; b.k0 = [0, 0, 0]; b.h = 0; b.pt = 0; }
    this.B.forEach((b, i) => { b.on = i < 2; });
    if (this.B.length) { this.H = this.B.reduce((t, b) => t + b.kal.y, 0) / this.B.length; this.once = this.B.map((b) => b.n.clone()); for (const [i, j] of [[0, 1], [2, 3]]) { const p = this.B[i].n, q = this.B[j].n, z = (p.z + q.z) / 2, x = (abs(p.x) + abs(q.x)) / 2; p.z = q.z = z; p.x = x * sign(p.x); q.x = x * sign(q.x); } this.govdeBoy = this.B[0].n.z - this.B[2].n.z; } else { this.H = a.boy * .4; this.govdeBoy = a.boy * .4; }
    // yatınca yere değecek yer (karın) ve burnun ucu
    { const G = nok.filter((q) => par[q[1]] <= 0 && (!this.B.length || (q[0].z < this.B[0].n.z + .1 * this.H && q[0].z > this.B[2].n.z - .1 * this.H))).map((q) => q[0].y).sort((x, y) => x - y); this.karin = G[floor(G.length * .03)] || 0; const bi = P[this.bas].kem, L = nok.filter((q) => par[q[1]] === this.bas || par[q[1]] === this.cene).map((q) => q[0]).sort((x, y) => y.z - x.z), n = max(1, floor(L.length * .04)); this.burun = V(); for (let i = 0; i < n; i++) this.burun.add(L[i] || V()); this.burun.multiplyScalar(1 / n).applyMatrix4(this.M[bi].clone().invert()); }
    this.yatis = this.uyku = 0; this.yatS = this.uykuS = 0; this.basOl = 1;
    for (const g of this.ag) if (!g.isSkinnedMesh) { const u = ust(g) ?? K[P[this.bas].kem]; g.ustKemik = no.get(u); g.yerel = u.matrixWorld.clone().invert().multiply(g.matrixWorld); }
    // çizim ağları kök altına alınır
    for (const g of this.ag) { g.removeFromParent(); g.frustumCulled = false; g.castShadow = true; g.matrixAutoUpdate = true; g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.set(1, 1, 1); this.govde.add(g); const M = g.material; M.metalness = 0; M.roughness = M.name === "yele" ? .62 : .82; if (M.map) M.map.anisotropy = 4; }
    this.kati = this.ag.filter((g) => !g.isSkinnedMesh).map((g) => { g.matrixAutoUpdate = false; return g; });
    for (const g of this.ag) if (g.isSkinnedMesh) { g.bindMode = "detached"; g.bindMatrix.identity(); g.bindMatrixInverse.identity(); const s = g.skeleton; s.kn = s.bones.map((b) => no.get(b)); s.update = () => { if (s.boneTexture) s.boneTexture.needsUpdate = true; }; if (!s.boneTexture) s.computeBoneTexture?.(); }
    if (id === "geyik") this.boynuzBagla();
    this.Dl = P.map(() => new T.Matrix4()); this.pos = V(); this.yon = 0; this.saat = Math.random(); this.vx = this.vz = this.wy = 0; this.sp = null; this.hz = 0; this.yw = 0; this.faz0 = [.25, .75, 0, .5]; this.fark = 0; this.har = []; this.bakY = this.bakP = 0; this.don_ = 0; this.sek = 0; this.kos = 0; this.agizY = 0;
    this.yerles(true); this.aci0 = a.ucan ? .5 : .95;
    // kuş süzülürken kanadın açık olduğu an: ilk çırpışta uçların en uzak olduğu yer
    if (a.ucan) { const u = K.filter((x) => /Bone09_|Bone09_mirrored|Bone09\(/.test(x.name) || /Bone09/.test(x.name)), L = []; for (let i = 0; i < 100; i++) { this.ana.time = i / 60; this.mx.update(0); sc.updateMatrixWorld(true); const p = u.map((x) => V().setFromMatrixPosition(x.matrixWorld)); L.push(p[0].distanceTo(p.at(-1))); } const en = max(...L.slice(0, 40)), t0 = L.indexOf(en); let t1 = t0 + 20; for (let i = t0 + 20; i < 100; i++) if (L[i] > L[t1]) t1 = i; this.suzT = t0 / 60; this.suzP = (t1 - t0) / 60; this.suzUc = L.map((x) => +x.toFixed(1)); this.ana.time = 0; this.mx.update(0); }
  }
  // kemiklerin gövde ölçüsündeki yeri (metre, ileri +z, yer y=0)
  kemikle() { for (let i = 0; i < this.K.length; i++) this.M[i].multiplyMatrices(this.N, this.K[i].matrixWorld); }
  // ayakları bulunduğu yere bastırır
  yerles(ilk = false) { const c = cos(this.yon), s = sin(this.yon); this.B.forEach((b, i) => { const n = ilk || !this.once ? (this.once?.[i] ?? b.n) : b.n; b.x = this.pos.x + n.x * c + n.z * s; b.z = this.pos.z - n.x * s + n.z * c; b.yw = this.yon; b.hav = 0; b.h = 0; b.pt = 0; }); this.sp = null; this.vx = this.vz = this.wy = 0; }
  oyna(ad, sure = 1.8) { this.yon2 = -(this.yon2 || -1); const q = { ad, bas: this.t, sure, yan: this.yon2 }; if (this.klip[ad]) { const c = this.klip[ad]; c.reset(); c.play(); q.klip = c; } this.har = this.har.filter((x) => { x.bit ??= this.t; return this.t - x.bit < SON; }); this.har.push(q); return q; }
  dur() { for (const q of this.har) q.bit ??= this.t; }
  /* -- her karede: dt saniye. pos, yon dışarıdan değişir; ayaklar buna uyar -- */
  guncelle(dt) {
    this.t += dt; this.f1hiz = max(.02, dt * (this.a.sek ? 24 : 15)); const { a, B, H, P, Dl } = this, t = this.t, n = B.length || 4;
    // hız
    if (!this.sp) this.sp = [this.pos.x, this.pos.z, this.yon]; if (dt > 0) { const q = [(this.pos.x - this.sp[0]) / dt, (this.pos.z - this.sp[1]) / dt, sar(this.yon - this.sp[2]) / dt]; this.vx = yakla(this.vx, q[0], 14, dt); this.vz = yakla(this.vz, q[1], 14, dt); this.wy = yakla(this.wy, q[2], 14, dt); this.sp = [this.pos.x, this.pos.z, this.yon]; }
    const v = hypot(this.vx, this.vz), hiz = v + abs(this.wy) * max(.12, this.govdeBoy * .95), Fr = hiz / sqrt(9.8 * H), gez = yum(.02, .12, Fr); this.yw = yakla(this.yw, gez, 7, dt); const yw = this.yw;
    this.kos = yakla(this.kos, yum(.62, .8, Fr), 5, dt);
    // kanallar
    const k = { by: 0, bd: 0, bas: 0, bx: 0, bz: 0, ku: 0, kf: 0, kd: 0, kk: 0, y: 0, ei: 0, yt: 0, yw: 0, gz: 0, c: 0, ho: 0, hy: 0, kn: 0, a: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]] };
    let kl = []; const SON_ = SON; this.har = this.har.filter((q) => { const u = (t - q.bas) / q.sure, son = q.bit != null ? yum(1, 0, (t - q.bit) / SON_) : 1; if (u >= 1 || son <= 0) return false; const z = yum(0, .16, u) * yum(1, .84, u); if (q.klip) { q.z = z * son; kl.push(q); } this.yan = q.yan; const f = HAREKET[q.ad]; if (f) { if (son >= 1) f(k, u, z, t - q.bas, this); else { const o = structuredClone(k); f(k, u, z, t - q.bas, this); for (const e in o) if (e !== "a") k[e] = o[e] + (k[e] - o[e]) * son; k.a = k.a.map((e, i) => e.map((x, j) => o.a[i][j] + (x - o.a[i][j]) * son)); } } return true; });
    // boşta küçük canlılık
    const L = this.id === "at" ? 1 : .45; k.by += L * (1.6 * dal(t * .19) + .8 * dal(t * .43)); k.bd += L * 3 * dal(t * .11 + .2); k.ku += 5 * max(0, dal(t * .37) - .8) * 5; k.kd += 7 * dal(t * .33) + 4 * dal(t * .71); if (this.id === "at") k.y += .003 * dal(t * .28);
    this.bakYs = yakla(this.bakYs || 0, this.bakY, 4, dt); k.bd += this.bakYs; const dn = max(-1, min(1, this.wy / 1.4)); this.don_ = yakla(this.don_, dn, 6, dt); k.bd += 20 * this.don_; k.kd -= 12 * this.don_;
    this.agizY = yakla(this.agizY, this.agiz, 18, dt); k.c += (this.id === "fil" ? 10 : 15) * this.agizY; if (!this.cene) { k.bas -= 7 * this.agizY; k.by -= 2 * this.agizY; } else k.bas -= 4 * this.agizY; k.ho -= 5 * this.agizY;
    // yatma: gövde karnına iner; uykuda baş yere yaklaşır, soluk yavaş ve derindir
    if (this.yatS !== this.yatis) this.yatS += max(-dt / 1.9, min(dt / 2.3, this.yatis - this.yatS)); this.uykuS = yakla(this.uykuS, this.uyku, 1.1, dt); const yy0 = yum(0, 1, this.yatS), us = this.uykuS; this.yy0 = yy0;
    if (yy0 > 0) { k.y -= yy0 * this.karin / H * (a.yatY ?? .96); k.ei += (a.oturur ? -9 : 8) * sin(PI * yy0); k.by += (a.yatBoy ?? 8) * yy0; k.kd *= 1 - .6 * yy0; }
    if (us > .01) { const u2 = yy0 > .5 ? a.uykuBoy ?? [40, 0, 0] : a.ayakta ?? [22, 4, 0]; k.by = k.by * (1 - .8 * us) + u2[0] * us; k.bas += u2[1] * us; k.bd = k.bd * (1 - .85 * us) + u2[2] * us; k.ku = k.ku * (1 - .8 * us) + 8 * us; k.kd *= 1 - .85 * us; k.y += us * .009 * dal(t * .2); k.by += us * 1.3 * dal(t * .2 - .1); } else k.y += .003 * dal(t * .42);
    // adım saati
    let dt2 = dt, calis = false; const sekiyor = !!a.sek, hata = (b) => { const c = cos(this.yon), s = sin(this.yon), dx = this.pos.x + b.n.x * c + b.n.z * s - b.x, dz = this.pos.z - b.n.x * s + b.n.z * c - b.z; return hypot(dx, dz) + abs(sar(this.yon - b.yw)) * H * .25; };
    const L0 = H * (sekiyor ? 2.5 : .85 + 1.15 * min(1, Fr)), f = max(sekiyor ? 1.7 : (a.agir ? .5 : .62) / sqrt(max(.3, H)) , hiz / L0), duty = sekiyor ? .3 : .64 - .2 * this.kos; const FZ = sekiyor ? [.5, .455, 0, .025] : this.faz0.map((x, i) => x + ([.5, 1, 0, .5][i] - x) * this.kos);
    if (B.length) {
      if (Fr > .02 || B.some((b) => b.hav || hata(b) > H * .13)) calis = true; if (calis) this.saat += f * dt;
      if (sekiyor) B.forEach((b) => { b.n0 ??= b.n.z; b.n.z = b.n0 + (b.on ? .1 : -.8) * H * yw; }); const c = cos(this.yon), s = sin(this.yon); B.forEach((b, i) => { const ph = kes(this.saat + FZ[i]);
        if (ph < duty) { b.hav = 0; b.fl = 0; b.kap = 0; b.pt = yw * 24 * D * yum(.7, 1, ph / duty) * min(1, Fr * 3); }
        else { const sw = (ph - duty) / (1 - duty); if (!b.hav) { if (!calis || (Fr <= .02 && hata(b) < H * .05)) { b.pt = yakla(b.pt, 0, 12, dt); return; } b.hav = 1; b.k0 = [b.x, b.z, b.yw]; b.p0 = b.pt; }
          const T1 = ((1 - sw) * (1 - duty) / f + .5 * duty / f) * yum(.004, .05, Fr), yy = this.yon + this.wy * T1, o = this.wy * T1 / 2, vx = this.vx * cos(o) + this.vz * sin(o), vz = this.vz * cos(o) - this.vx * sin(o), px = this.pos.x + vx * T1, pz = this.pos.z + vz * T1, cc = cos(yy), ss = sin(yy), lx = px + b.n.x * cc + b.n.z * ss, lz = pz - b.n.x * ss + b.n.z * cc, e = yum(.04, .96, sw);
          b.x = b.k0[0] + (lx - b.k0[0]) * e; b.z = b.k0[1] + (lz - b.k0[1]) * e; b.yw = b.k0[2] + sar(yy - b.k0[2]) * e; const ad = min(1, hypot(lx - b.k0[0], lz - b.k0[1]) / (H * .4) + .15); b.fl = (b.on ? a.bo ?? .95 : a.ba ?? .62) * (1 + .35 * this.kos) * ad * sin(PI * sw ** .8) ** 1.15; b.kap = sekiyor ? yum(0, .22, sw) * yum(1, .7, sw) : yum(0, .2 + .16 * yw * min(1, Fr * 2.2), sw) * yum(1, .78 - .14 * yw * min(1, Fr * 2.2), sw); b.pt = ara(sw, 0, b.p0, .28, 46 * D * ad, .8, 0, .92, -4 * D * ad, 1, 0); } });
    }
    // yürüyüşte gövde: iner kalkar, yana salınır; baş dengeler
    const g = this.saat; if (sekiyor) { const q = kes(g); k.y += yw * (.12 + ara(q, 0, .06, .1, .0, .29, .52, .42, .62, .56, .22, .68, .0, .86, .22, 1, .06)); k.ei += yw * ara(q, 0, 5, .12, 1, .29, -10, .42, -7, .56, 6, .78, 15, 1, 5); k.gz += yw * .16 * ara(q, 0, 0, .12, -1, .4, 1, .6, .6, 1, 0); k.ku += 12 * yw; k.by -= yw * 10 * ara(q, 0, 0, .38, -.6, .72, 1, 1, 0); }
    else if (B.length) { const kk = this.kos; k.y += yw * (-.022 + (.012 + .03 * kk) * cos(TAU * 2 * (g + .06))) - .015 * yum(.3, .8, Fr); k.yt += yw * 1.5 * dal(g + .1) * (1 - kk * .5); k.yw += yw * 1.6 * dal(g + .3); k.ei += yw * .7 * dal(2 * g + .2); k.by += yw * (a.agir ? 2.2 : 3.4) * dal(2 * g + .32) * (1 - kk * .6); k.bd -= yw * 1.6 * dal(g + .3); k.kd += yw * 9 * dal(g + .15); k.ku += yw * 3 * dal(2 * g); }
    // klipler: ana duruş, yürüyüş (penguen), özel hareket
    if (this.ana) { const yr = a.klipli || sekiyor ? yw : 0, kt = kl.reduce((x, q) => x + q.z, 0), ks = min(1, kt); for (const [ad, q] of Object.entries(this.klip)) { let w = q === this.ana ? (1 - yr) * (1 - ks) + (sekiyor ? 0 : 0) : a.klipli && ad === "yuru" || ad === "sekis" ? yr * (1 - ks) : kl.reduce((x, e) => x + (e.klip === q ? e.z : 0), 0) / max(1, kt); q.setEffectiveWeight(w); q.enabled = true; } if (a.klipli && this.klip.yuru) this.klip.yuru.timeScale = max(.6, min(2, hiz / (this.a.boy * .55))); if (a.ucan) { const d = ((this.suzT - this.ana.time) % this.suzP + this.suzP) % this.suzP; this.ana.timeScale = this.suz || this.har.some((q) => q.ad === "suzul" || q.ad === "dalis") ? min(1, d < .004 ? 0 : d * 7) : this.kanatHiz ?? 1; } this.mx.update(dt); }
    for (const c of this.K[0].parent.children) c.updateMatrixWorld(true); this.kemikle();
    // parçaların dönüşümü
    const q1 = this.q1 ||= new T.Quaternion(), q2 = this.q2 ||= new T.Quaternion(), v1 = this.v1 ||= V(), v2 = this.v2 ||= V(), m1 = this.m1 ||= new T.Matrix4(), m2 = this.m2 ||= new T.Matrix4(), e1 = this.e1 ||= new T.Euler();
    const don = (i, rx, ry, rz) => { const p = v1.setFromMatrixPosition(this.M[P[i].kem]); m1.makeRotationFromEuler(e1.set(rx * D, ry * D, rz * D, "YXZ")); v2.copy(p).applyMatrix4(m1).negate().add(p); m1.setPosition(v2); Dl[i].multiplyMatrices(Dl[P[i].ust], m1); };
    const cy = a.ucan ? 0 : H * .95; m1.makeRotationFromEuler(e1.set(k.ei * D, k.yw * D, k.yt * D, "YXZ")); v2.set(0, cy, 0).applyMatrix4(m1).negate(); v2.y += cy + k.y * H; v2.z += k.gz * H; m1.setPosition(v2); Dl[0].copy(m1);
    const nb = this.boyun.length; const fz = max(0, k.by - 20), bt = this.byT ||= this.boyun.reduce((x, _, i) => x + (nb - i) ** 1.6, 0); this.boyun.forEach((i, j) => don(i, (k.by - fz) / nb + fz * (nb - j) ** 1.6 / bt, k.bd / nb, 0)); don(this.bas, k.bas, k.bz, k.bx); if (this.basOl !== 1) { const p = v1.setFromMatrixPosition(this.M[P[this.bas].kem]), o = this.basOl; m1.makeScale(o, o, o).setPosition(p.x * (1 - o), p.y * (1 - o), p.z * (1 - o)); Dl[this.bas].multiply(m1); } if (this.cene) don(this.cene, k.c, 0, 0);
    this.kulak.forEach((i, j) => don(i, k.kf * (j ? -1 : 1) * .5, (j ? 1 : -1) * k.ku * (this.id === "fil" ? 1 : .35), (j ? 1 : -1) * k.ku * (this.id === "fil" ? 0 : .8)));
    this.kuyruk.forEach((i, j) => don(i, -(k.kk) / (j + 1) * (j < 2 ? 1 : .4), k.kd / this.kuyruk.length * (1 + j * .5) * 1.1 * cos(j * .5 - .1) , 0)); this.hortum.forEach((i, j) => don(i, k.ho * (.5 + j * .13), 0, k.hy * .4)); this.kanat.forEach((i, j) => don(i, 0, 0, (j ? -1 : 1) * k.kn));
    // bacaklar
    const c = cos(this.yon), s = sin(this.yon), kr = 1; this.gerilme = 0; B.forEach((b, i) => {
      const m = b.e.length, dx = b.x - this.pos.x, dz = b.z - this.pos.z, fx = dx * c - dz * s, fz = dx * s + dz * c, fy = sar(b.yw - this.yon), of = k.a[i]; for (let j = 0; j < m; j++) b.c[j].setFromMatrixPosition(this.M[b.e[j]]);
      const pt = b.pt + (of[1] > .05 ? min(1, of[1] * 4) * .5 : 0), sy = sin(fy), cy2 = cos(fy), tz = b.tz * (1 - cos(pt)) + b.by * sin(pt), hy = b.by * cos(pt) + b.tz * sin(pt), hd = this.hd ||= V(); hd.set(fx + of[0] * H + sy * tz, hy, fz + of[2] * H + cy2 * tz); b.h = 0; if (b.hav) { const q0 = this.w4 ||= V(); q0.copy(b.c[0]).applyMatrix4(Dl[0]); const L = this.boyu(b, b.fl), u = hypot(hd.x - q0.x, hd.z - q0.z); b.h = max(0, q0.y - sqrt(max(0, L * L - u * u)) - hy) * b.kap; } hd.y += max(0, b.h + of[1] * H);
      if (this.yy0 > 0) this.katla(b, i, this.yy0, hd);
      this.coz3(b, hd); // eklemler bulundu: b.q
      if (this.yy0 > 0) { const e = yum(.1, 1, this.yy0); for (let j = 1; j < m; j++) b.q[j].lerp(this.T2[j], e); }
      for (let j = 0; j < m - 1; j++) { v1.subVectors(b.c[j + 1], b.c[j]).transformDirection(Dl[0]); v2.subVectors(b.q[j + 1], b.q[j]).normalize(); q1.setFromUnitVectors(v1, v2); q2.setFromRotationMatrix(Dl[0]); m1.makeRotationFromQuaternion(q1.multiply(q2)); v1.copy(b.c[j]).applyMatrix4(m1).negate().add(b.q[j]); m1.setPosition(v1); Dl[b.p[j]].copy(m1); }
      m1.makeRotationFromEuler(e1.set(pt + (this.yy0 || 0) * (i < 2 ? a.on3 ?? -1.1 : a.arka3 ?? -.7), fy * (1 - (this.yy0 || 0)), 0, "YXZ")); v1.copy(b.c[m - 1]).applyMatrix4(m1).negate().add(b.q[m - 1]); m1.setPosition(v1); Dl[b.p[m - 1]].copy(m1); });
    // kemik dokusu
    const F = this.F ||= this.K.map(() => new T.Matrix4()); for (let i = 0; i < F.length; i++) F[i].multiplyMatrices(Dl[this.par[i]], this.M[i]);
    for (const g of this.ag) if (g.isSkinnedMesh) { const s = g.skeleton, A = s.boneMatrices; for (let i = 0; i < s.kn.length; i++) m2.multiplyMatrices(F[s.kn[i]], s.boneInverses[i]).toArray(A, i * 16); }
    for (const g of this.kati) { if (!g.kb) { let x = g.ustKemik; g.kb = x ?? null; } if (g.kb != null) { g.matrix.multiplyMatrices(F[g.kb], g.yerel); g.matrixWorldNeedsUpdate = true; } }
    this.kok.position.copy(this.pos); this.kok.rotation.y = this.yon; this.k = k; return this;
  }
  // bacak çözümü: ara eklemler doğal yönde bükülerek boy ayarlanır, sonra bütün bacak ayağa döner
  coz3(b, hd) {
    const m = b.e.length, G = this.Dl[0], q = b.q, w = this.w1 ||= V(), z = this.w2 ||= V(), qt = this.qt ||= new T.Quaternion(), S = this.S1 ||= Array.from({ length: 5 }, () => V()); for (let j = 0; j < m - 1; j++) S[j].subVectors(b.c[j + 1], b.c[j]); q[0].copy(b.c[0]).applyMatrix4(G); const U = q[0].distanceTo(hd);
    const uc = (f) => { let a = 0; w.copy(S[0]); for (let j = 1; j < m - 1; j++) { a += f * b.k[j - 1]; z.copy(S[j]).applyAxisAngle(X, a); w.add(z); } return w.length(); };
    // önce istenen bükülme denenir; küçük farkı kemik boyu yutar (en çok yüzde 5), büyüğü eklemler kapatır
    let f = b.fl || 0, L = uc(f), hedef = min(L, max(U / 1.05, min(U / .95, L))); if (U > L * 1.05 || U < L * .95) { hedef = U > L ? U / 1.05 : U / .95; let en = -1, ef = 0; const f0 = this.a.sek ? -1.9 : -.5, fn = this.a.sek ? 30 : 12; for (let i = 0; i <= fn; i++) { const e = f0 + i * .08, u = uc(e); if (u > en) en = u, ef = e; } let a0 = U > L ? ef : max(f, ef), a1 = U > L ? max(f, ef) : 2.5; if (U > L && f < ef) a1 = ef; for (let i = 0; i < 18; i++) { f = (a0 + a1) / 2; if (uc(f) > hedef) a0 = f; else a1 = f; } L = uc(f); }
    b.bk = f; if (b.f1 != null) { const en = this.f1hiz; if (abs(f - b.f1) > en) { f = b.f1 + sign(f - b.f1) * en; L = uc(f); } } b.f1 = f; b.bk = f; const g = U / L; b.eks = g; this.gerilme = max(this.gerilme, abs(g - 1)); z.copy(w).normalize(); const he = this.w3 ||= V(); he.subVectors(hd, q[0]).normalize(); qt.setFromUnitVectors(z, he); let a = 0; for (let j = 0; j < m - 1; j++) { if (j) a += f * b.k[j - 1]; z.copy(S[j]).applyAxisAngle(X, a).applyQuaternion(qt).multiplyScalar(g); q[j + 1].copy(q[j]).add(z); }
  }
  // yatarken bacak: her eklem yere iner; ön ayak dirsekten öne, arka ayak dizden öne katlanır
  katla(b, i, w, hd) {
    const m = b.e.length, on = i < 2, Y = on ? this.a.onYon ?? (m === 3 ? [-1, 1] : [-1, 1, 1]) : this.a.arkaYon ?? (m === 3 ? [1, -1] : [1, -1, 1]), y0 = b.by * .55 + .01, yn = sign(b.n.x || (i % 2 ? -1 : 1)), T2 = this.T2 ||= Array.from({ length: 6 }, () => V()), d = this.w4 ||= V(); T2[0].copy(b.c[0]).applyMatrix4(this.Dl[0]);
    for (let j = 0; j < m - 1; j++) { const l = b.c[j].distanceTo(b.c[j + 1]), in_ = max(-.25, min(1, (T2[j].y - y0) / l)), yt = sqrt(max(0, 1 - in_ * in_)), ac = (on ? this.a.onAc ?? .1 : this.a.arkaAc ?? .3) * yn * (j === 0 ? 1 : .3); d.set(ac * yt, -in_, Y[j] * yt * sqrt(1 - ac * ac)); T2[j + 1].copy(T2[j]).addScaledVector(d, l); }
    hd.lerp(T2[m - 1], yum(0, .9, w));   // ayak yerde kayarak katlanacağı yere gider
  }
  // geyiğin boynuzları modelde boyna bağlıydı: başa bağlanır, baş eğilince kopmaz
  boynuzBagla() {
    const q = this.ag[0], G = q.geometry, p = G.attributes.position, s = q.skeleton, hi = s.kn.indexOf(this.P[this.bas].kem), ni = s.kn.indexOf(this.P[this.boyun.at(-1)].kem), J0 = G.attributes.skinIndex, W0 = G.attributes.skinWeight, n = p.count, J = new Uint16Array(n * 4), W = new Float32Array(n * 4), pf = new Float32Array(n * 3), w = V(), M = this.M[s.kn[hi]].clone().multiply(s.boneInverses[hi]), I = M.clone().invert(); this.byn = []; const dip = [V(), V()], aday = [];
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) J[i * 4 + k] = al(J0, i, k), W[i * 4 + k] = al(W0, i, k); w.fromBufferAttribute(p, i); w.toArray(pf, i * 3); w.applyMatrix4(M); const t = yum(.9, .955, w.y); if (t <= 0) continue; let en = 0; for (let k = 1; k < 4; k++) if (W[i * 4 + k] > W[i * 4 + en]) en = k; if (J[i * 4 + en] !== ni) continue; J.set([ni, hi, 0, 0], i * 4); W.set([1 - t, t, 0, 0], i * 4); const y = w.x > -.035 ? 1 : 0; if (w.y > .92) aday.push([i, V().fromArray(pf, i * 3), y, yum(.92, .94, w.y)]); }
    for (const y of [0, 1]) dip[y].set(-.035 + (y ? .034 : -.034), .925, .5).applyMatrix4(I); this.byn = aday.map(([i, v, y, t]) => [i, v, dip[y], t]);
    G.setAttribute("position", new T.BufferAttribute(pf, 3)); G.setAttribute("skinIndex", new T.BufferAttribute(J, 4)); G.setAttribute("skinWeight", new T.BufferAttribute(W, 4));
  }
  // yavruda boynuz küçüktür: 0 yok, 1 tam boy
  boynuz(g) {
    if (this.id === "keci" && !this.byn) { const q = this.ag.find((x) => /Antle/.test(x.material.name)), p0 = q.geometry.attributes.position, M = this.M[q.ustKemik].clone().multiply(q.yerel), pf = new Float32Array(p0.count * 3), L = [[], []]; this.byn = []; for (let i = 0; i < p0.count; i++) { const v = V().fromBufferAttribute(p0, i); v.toArray(pf, i * 3); L[v.y > 0 ? 1 : 0].push([v.clone().applyMatrix4(M).y, v, i]); } for (const l of L) { l.sort((a, b) => a[0] - b[0]); const n = floor(l.length * .12), d = V(); for (let i = 0; i < n; i++) d.addScaledVector(l[i][1], 1 / n); for (const [, v, i] of l) this.byn.push([i, v, d, 1]); } q.geometry.setAttribute("position", new T.BufferAttribute(pf, 3)); this.bynAg = q; }
    if (!this.byn) return; const p = (this.bynAg || this.ag[0]).geometry.attributes.position, v = V(); g = max(.08, g); for (const [i, a, o, t] of this.byn) { v.copy(a).lerp(o, (1 - g) * t); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true;
  }
  // burnun (filde hortum ucunun) gövdeye göre yeri: ileri z, yükseklik y
  agizYer(v = V()) { if (this.hortum.length) return v.setFromMatrixPosition(this.F[this.P[this.hortum.at(-1)].kem]); return v.copy(this.burun).applyMatrix4(this.F[this.P[this.bas].kem]); }
  boyu(b, f) { const m = b.e.length, w = this.w1 ||= V(), z = this.w2 ||= V(); let a = 0; w.subVectors(b.c[1], b.c[0]); for (let j = 1; j < m - 1; j++) { a += f * b.k[j - 1]; z.subVectors(b.c[j + 1], b.c[j]).applyAxisAngle(X, a); w.add(z); } return w.length(); }
  at() { for (const g of this.ag) { g.geometry.dispose(); for (const x of ["map", "normalMap"]) g.material[x]?.dispose(); g.material.dispose(); g.skeleton?.boneTexture?.dispose(); } this.kok.removeFromParent(); }
}

/* karttaki kadraj: hayvan nereye dönerse dönsün ortada kalır. tasma: tuvalin karttan ne kadar büyük olduğu */
export function kadraj(h, aci = h.aci0, kam, tasma = 1.4, A0 = h.aci0) {
  const k = h.kutu, L = k.max.z - k.min.z, W = k.max.x - k.min.x, uc = h.a.ucan, yari = uc ? h.boy * .92 : max((L * sin(A0) + W * cos(A0)) / 2, h.boy / 2) * 1.06, zc = (k.max.z + k.min.z) / 2, u = yari * tasma / Math.tan(kam.fov * D / 2);
  const cx = h.pos.x + sin(h.yon) * zc, cz = h.pos.z + cos(h.yon) * zc, cy = uc ? 0 : h.boy / 2; kam.position.set(cx + sin(aci) * u * .985, cy + u * .17, cz + cos(aci) * u * .985); kam.near = u * .2; kam.far = u * 3; kam.updateProjectionMatrix(); kam.lookAt(cx, cy, cz); kam.updateMatrixWorld();
}
export function kartSahnesi() { // ışık ve yerdeki yumuşak gölge
  const s = new T.Scene(), d = new T.DirectionalLight("#fff4e2", 2.5), g = new T.DirectionalLight("#dcecff", .55); d.position.set(2.4, 5, 3.2); g.position.set(-3, 1.5, -2); s.add(new T.HemisphereLight("#ffffff", "#a89c88", 2), d, g);
  const leke = s.leke = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;void main(){float r=length(v);if(r>1.)discard;gl_FragColor=vec4(.06,.16,.23,.42*pow(1.-r,1.25));}" })); s.add(leke);
  s.koy = (h) => { if (s.su !== h) { s.su?.kok.removeFromParent(); s.add(h.kok); s.su = h; } const k = h.kutu; leke.visible = !h.a.ucan; const z = (k.min.z + k.max.z) / 2 * .55; leke.position.set(h.pos.x + sin(h.yon) * z, .002, h.pos.z + cos(h.yon) * z); leke.rotation.y = h.yon; leke.scale.set((k.max.x - k.min.x) * 1.7, 1, (k.max.z - k.min.z) * 1.02); };
  return s;
}
