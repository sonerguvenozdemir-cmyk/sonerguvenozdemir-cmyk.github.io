// 3D hayvanlar: modeli okur, iskeletini oynatır, küçük tuvallere çizer. three.js ile çalışır.
import * as T from "three";

const D = Math.PI / 180, { sin, cos, abs, max, min, PI } = Math;
const dal = (x) => sin(2 * PI * x);
const zarf = (u, a = .16) => { const f = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); return f(u / a) * f((1 - u) / a); };
const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

// ---- hareketler: k(ad) kemiği verir; u 0→1 ----
const bacak = (k, u, g, d = 1, f = [0, .5, .5, 0]) => ["onL", "onR", "arL", "arR"].forEach((b, i) => { const s = dal(u + f[i]); k(b).rotation.z += s * g * D * d; k(b + "2").rotation.z -= max(0, dal(u + f[i] + .25)) * g * 1.3 * D * d * (b[0] === "o" ? 1 : -.8); });
const DORT = {
  kos: (k, u, z, b) => { bacak(k, u * 3, 34 * z, 1, [0, .12, .5, .62]); k("kok").position.y += abs(dal(u * 3)) * .1 * b * z; k("govde").rotation.z += dal(u * 3 + .1) * 6 * D * z; k("boyun").rotation.z -= dal(u * 3) * 9 * D * z; k("kuyruk").rotation.z += dal(u * 3 + .3) * 16 * D * z; },
  yuru: (k, u, z, b) => { bacak(k, u * 2, 24 * z); k("kok").position.y += abs(dal(u * 2)) * .03 * b * z; k("govde").rotation.x += dal(u * 2) * 4 * D * z; k("boyun").rotation.z += dal(u * 4) * 5 * D * z; k("kuyruk").rotation.y += dal(u * 2) * 18 * D * z; },
  zipla: (k, u, z, b) => { const v = (u * 2) % 1, h = max(0, sin(PI * v)); k("kok").position.y += h * .24 * b * z; k("kok").rotation.z += cos(PI * v) * 11 * D * z; for (const x of ["onL", "onR"]) { k(x).rotation.z += h * 34 * D * z; k(x + "2").rotation.z -= h * 58 * D * z; } for (const x of ["arL", "arR"]) { k(x).rotation.z -= h * 30 * D * z; k(x + "2").rotation.z += h * 26 * D * z; } k("kuyruk").rotation.z -= h * 34 * D * z; },
  salla: (k, u, z) => { k("boyun").rotation.y += dal(u * 3) * 24 * D * z; k("bas").rotation.x += dal(u * 3 + .15) * 16 * D * z; k("kuyruk").rotation.y += dal(u * 5) * 38 * D * z; k("kulL").rotation.x += dal(u * 6) * 20 * D * z; k("kulR").rotation.x += dal(u * 6) * 20 * D * z; k("kok").rotation.x += dal(u * 3) * 8 * D * z; k("kok").rotation.y += dal(u * 1.5) * 14 * D * z; k("onL2").rotation.z -= max(0, dal(u * 3)) * 26 * D * z; k("onR2").rotation.z -= max(0, -dal(u * 3)) * 26 * D * z; },
  sahlan: (k, u, z, b, m) => { const h = z, p = m.arka; k("kok").rotation.z += 40 * D * h; const a = 40 * D * h; k("kok").position.x += p[0] * (1 - cos(a)) + p[1] * sin(a) * .25; k("kok").position.y += -p[0] * sin(a) * 1 - p[1] * (1 - cos(a)) * -.0; for (const x of ["arL", "arR"]) k(x).rotation.z -= a * .8; k("onL").rotation.z += (30 + dal(u * 4) * 26) * D * h; k("onR").rotation.z += (30 - dal(u * 4) * 26) * D * h; k("onL2").rotation.z -= 62 * D * h; k("onR2").rotation.z -= 62 * D * h; k("boyun").rotation.z -= 14 * D * h; },
  don: (k, u, z, b) => { const t = u * u * (3 - 2 * u); k("kok").rotation.y += t * 2 * PI; k("kok").position.y += abs(dal(u * 2)) * .08 * b; bacak(k, u * 3, 22 * z); },
  eg: (k, u, z) => { const e = z * (.8 + .2 * dal(u * 4)); k("boyun").rotation.z -= 42 * D * e; k("bas").rotation.z -= 14 * D * e; k("gogus").rotation.z -= 8 * D * e; k("onL").rotation.z += 10 * D * e; k("onR").rotation.z += 10 * D * e; k("kuyruk").rotation.y += dal(u * 4) * 26 * D * z; },
  ulu: (k, u, z) => { k("boyun").rotation.z += 30 * D * z; k("bas").rotation.z += 30 * D * z; k("kuyruk").rotation.z -= 14 * D * z; k("bas").rotation.x += dal(u * 2) * 6 * D * z; },
  hortum: (k, u, z) => { const e = z * (1 + .18 * dal(u * 3)); k("hor1").rotation.z += 52 * D * e; k("hor2").rotation.z += 56 * D * e; k("hor3").rotation.z += 44 * D * e; k("boyun").rotation.z += 9 * D * e; k("kulL").rotation.y -= dal(u * 3) * 30 * D * z; k("kulR").rotation.y += dal(u * 3) * 30 * D * z; k("onR").rotation.z += 34 * D * z; k("onR2").rotation.z -= 46 * D * z; },
  kulak: (k, u, z) => { k("kulL").rotation.y -= (.5 + .5 * dal(u * 3)) * 44 * D * z; k("kulR").rotation.y += (.5 + .5 * dal(u * 3)) * 44 * D * z; k("bas").rotation.x += dal(u * 1.5) * 8 * D * z; k("kuyruk").rotation.x += dal(u * 3) * 30 * D * z; k("kok").rotation.x += dal(u * 1.5) * 8 * D * z; k("kok").rotation.y += dal(u * 1.5) * 12 * D * z; },
  essele: (k, u, z) => { const s = dal(u * 4); k("onL").rotation.z += (18 + 26 * s) * D * z; k("onL2").rotation.z -= (34 + 22 * s) * D * z; k("boyun").rotation.z -= 22 * D * z; k("gogus").rotation.z -= 5 * D * z; k("kuyruk").rotation.y += dal(u * 5) * 24 * D * z; },
  yuvarlan: (k, u, z, b, m) => { const t = u * u * (3 - 2 * u), a = t * 2 * PI, h = m.yk; k("kok").rotation.x += a; k("kok").position.y += h * (1 - cos(a)) * .8; k("kok").position.z += h * sin(a) * .6; bacak(k, u * 4, 20 * z); },
};
const kanat = (k, r, y = 0) => { k("kanL").rotation.x -= r; k("kanR").rotation.x += r; k("kanL").rotation.y += y; k("kanR").rotation.y -= y; };
const KUS = {
  cirp: (k, u, z, b) => { const s = .5 + .5 * dal(u * 7); kanat(k, (20 + 95 * s) * D * z, -34 * D * z); k("kok").position.y += (.16 * z + .05 * dal(u * 7 + .3) * z) * b; k("govde").rotation.z += 9 * D * z; k("kuyruk").rotation.z += dal(u * 7) * 10 * D * z; k("arL").rotation.z -= 14 * D * z; k("arR").rotation.z -= 14 * D * z; },
  gagala: (k, u, z) => { const s = max(0, dal(u * 3)) * z; k("govde").rotation.z -= 24 * D * s; k("arL").rotation.z += 24 * D * s; k("arR").rotation.z += 24 * D * s; k("boyun").rotation.z -= 40 * D * s; k("bas").rotation.z -= 12 * D * s; k("kuyruk").rotation.z -= 14 * D * s; },
  dans: (k, u, z, b) => { const s = dal(u * 3); k("kok").rotation.x += s * 13 * D * z; k("kok").position.y += abs(s) * .05 * b * z; k("bas").rotation.x -= s * 20 * D * z; k("kuyruk").rotation.y += s * 22 * D * z; kanat(k, abs(s) * 26 * D * z); },
  ot: (k, u, z) => { k("govde").rotation.z += 9 * D * z; k("arL").rotation.z -= 9 * D * z; k("arR").rotation.z -= 9 * D * z; k("boyun").rotation.z += (12 + 5 * dal(u * 4)) * D * z; k("bas").rotation.z += 12 * D * z; kanat(k, (10 + 9 * dal(u * 6)) * D * z); k("kuyruk").rotation.z += dal(u * 4) * 12 * D * z; },
  zipla: (k, u, z, b) => { const h = abs(sin(PI * u * 3)); k("kok").position.y += h * .2 * b * z; k("arL").rotation.z += h * 20 * D * z; k("arR").rotation.z += h * 20 * D * z; kanat(k, h * 52 * D * z, -12 * D * h * z); k("bas").rotation.z -= dal(u * 3) * 8 * D * z; },
  don: (k, u, z, b) => { const t = u * u * (3 - 2 * u); k("kok").rotation.y += t * 2 * PI; k("kok").position.y += abs(dal(u * 2)) * .07 * b; kanat(k, (.5 + .5 * dal(u * 5)) * 46 * D * z); },
  yuru: (k, u, z, b) => { const s = dal(u * 3); k("arL").rotation.z += s * 30 * D * z; k("arR").rotation.z -= s * 30 * D * z; k("arL2").rotation.z -= max(0, dal(u * 3 + .25)) * 34 * D * z; k("arR2").rotation.z -= max(0, dal(u * 3 + .75)) * 34 * D * z; k("kok").position.y += abs(s) * .03 * b * z; k("boyun").rotation.z -= dal(u * 6) * 9 * D * z; k("govde").rotation.x += s * 4 * D * z; },
  yelpaze: (k, u, z) => { const e = z * (1 + .05 * dal(u * 9)); for (let i = 0; i < 20; i++) { const b = k("tuy" + i, 1); if (!b) break; b.scale.setScalar(.35 + .65 * (1 - z) + .8 * e * .82); b.rotation.x += dal(u * 6 + i * .13) * 3.5 * D * z; } k("govde").rotation.y += dal(u * 1.5) * 16 * D * z; k("bas").rotation.z += 8 * D * z; },
  cak: (k, u, z) => { const s = max(0, dal(u * 9)) * z; k("govde").rotation.z += 6 * D * z; k("boyun").rotation.z += (14 - 40 * s) * D * z; k("bas").rotation.z -= 14 * D * s; k("kuyruk").rotation.z -= 6 * D * z; },
  tekayak: (k, u, z) => { k("arR").rotation.z += 62 * D * z; k("arR2").rotation.z -= 112 * D * z; k("govde").rotation.x += (4 + 3 * dal(u * 2)) * D * z; k("boyun").rotation.z += dal(u * 2) * 10 * D * z; k("bas").rotation.x += dal(u * 2) * 16 * D * z; },
  geri: (k, u, z) => { k("boyun").rotation.z += 60 * D * z; k("bas").rotation.z += 44 * D * z; k("govde").rotation.z += 7 * D * z; kanat(k, 16 * D * z); },
};
const suz = (k, u, h, g) => ["kanL", "kanR"].forEach((b, i) => { const s = (i ? 1 : -1) * dal(u * h) * g * D; k(b).rotation.x += s; k(b + "2").rotation.x += (i ? 1 : -1) * dal(u * h - .12) * g * .7 * D; });
const UCAR = {
  uc: (k, u, z, b) => { suz(k, u, 6, 34 * z); k("kok").position.y += dal(u * 1.5) * .09 * b * z; k("kok").rotation.x += dal(u * 1.5 + .2) * 12 * D * z; },
  dal: (k, u, z, b) => { k("kok").rotation.z -= sin(2 * PI * u) * 34 * D * z; k("kok").position.y -= sin(2 * PI * u) * .13 * b * z; suz(k, u, 3, 14 * z); },
  don: (k, u, z) => { const t = u * u * (3 - 2 * u); k("kok").rotation.x += t * 2 * PI; suz(k, u, 3, 10 * z); },
};
const PENGUEN = {
  sallan: (k, u, z, b) => { const s = dal(u * 3); k("kok").rotation.x += s * 13 * D * z; k("kok").position.y += abs(s) * .03 * b * z; k("arL").rotation.x -= max(0, s) * 20 * D * z; k("arR").rotation.x += max(0, -s) * 20 * D * z; kanat(k, 26 * D * z); k("bas").rotation.x -= s * 9 * D * z; },
  cirp: (k, u, z, b) => { kanat(k, (34 + 34 * dal(u * 7)) * D * z); k("kok").position.y += abs(dal(u * 3.5)) * .06 * b * z; k("bas").rotation.z += 10 * D * z; },
  ot: (k, u, z) => { k("boyun").rotation.z += 24 * D * z; k("bas").rotation.z += 34 * D * z; k("gogus").rotation.z += 6 * D * z; kanat(k, (24 + 7 * dal(u * 5)) * D * z); },
  don: (k, u, z, b) => { KUS.don(k, u, z, b); }, zipla: (k, u, z, b) => { const h = abs(sin(PI * u * 3)); k("kok").position.y += h * .2 * b * z; kanat(k, h * 60 * D * z); },
};
const omur = (k, u, g, h = 2) => { k("bas").rotation.z += dal(u * h) * g * .5 * D; k("gogus").rotation.z += dal(u * h - .1) * g * .3 * D; k("kuyruk").rotation.z += dal(u * h - .3) * g * D; k("kuyruk2").rotation.z += dal(u * h - .42) * g * 1.3 * D; };
const DENIZ = {
  sicra: (k, u, z, b) => { const v = (u * 1.5) % 1, h = sin(PI * v); k("kok").position.y += h * .24 * b * z; k("kok").rotation.z += cos(PI * v) * 30 * D * z; k("kuyruk").rotation.z -= h * 24 * D * z; k("kuyruk2").rotation.z -= h * 18 * D * z; k("bas").rotation.z -= h * 10 * D * z; },
  yuz: (k, u, z, b) => { omur(k, u, 17 * z, 3); k("kok").position.y += dal(u * 3 + .2) * .05 * b * z; kanat(k, dal(u * 1.5) * 16 * D * z); },
  takla: (k, u, z, b) => { const t = u * u * (3 - 2 * u); k("kok").rotation.x += t * 2 * PI; k("kok").position.y += sin(PI * u) * .1 * b; omur(k, u, 9 * z); },
  kuyruk: (k, u, z, b) => { const s = abs(dal(u * 2)); k("kok").rotation.z -= 14 * D * z; k("kuyruk").rotation.z -= (26 - 44 * s) * D * z; k("kuyruk2").rotation.z -= (30 - 40 * s) * D * z; },
  dik: (k, u, z, b) => { k("kok").rotation.z += 48 * D * z; k("kok").position.y += .12 * b * z; k("kok").rotation.x += dal(u * 2) * 10 * D * z; kanat(k, (24 + 24 * dal(u * 4)) * D * z); k("bas").rotation.x += dal(u * 2) * 10 * D * z; },
};
const FOK = {
  alkis: (k, u, z) => { const s = .5 + .5 * dal(u * 5); k("kok").rotation.z += 13 * D * z; k("kanL").rotation.y += (46 + 34 * s) * D * z; k("kanR").rotation.y -= (46 + 34 * s) * D * z; k("bas").rotation.z += 10 * D * z; },
  bas: (k, u, z) => { k("boyun").rotation.z += (18 + 6 * dal(u * 4)) * D * z; k("bas").rotation.x += dal(u * 2) * 18 * D * z; k("gogus").rotation.z += 9 * D * z; k("kuyruk2").rotation.z += dal(u * 3) * 16 * D * z; },
  sek: (k, u, z, b) => { const s = abs(dal(u * 2)); k("kok").position.y += s * .12 * b * z; k("gogus").rotation.z += dal(u * 4) * 12 * D * z; k("kuyruk").rotation.z -= dal(u * 4 - .2) * 16 * D * z; kanat(k, s * 24 * D * z); },
  don: (k, u, z, b) => { const t = u * u * (3 - 2 * u); k("kok").rotation.y += t * 2 * PI; k("kok").position.y += abs(dal(u * 2)) * .05 * b; },
};
const OTURAN = {
  salla: (k, u, z) => { k("onL").rotation.x -= 118 * D * z; k("onL2").rotation.x -= (18 + 32 * dal(u * 4)) * D * z; k("bas").rotation.x += dal(u * 2) * 12 * D * z; k("govde").rotation.x -= 5 * D * z; },
  gogus: (k, u, z) => { const s = dal(u * 6); k("onL").rotation.z += (46 + 16 * s) * D * z; k("onR").rotation.z += (46 - 16 * s) * D * z; k("onL2").rotation.y += 52 * D * z; k("onR2").rotation.y -= 52 * D * z; k("onL2").rotation.z += (26 + 20 * s) * D * z; k("onR2").rotation.z += (26 - 20 * s) * D * z; k("gogus").rotation.z += 7 * D * z; k("bas").rotation.z += 9 * D * z; },
  zipla: (k, u, z, b) => { const h = abs(sin(PI * u * 3)); k("kok").position.y += h * .22 * b * z; k("onL").rotation.x -= h * 88 * D * z; k("onR").rotation.x += h * 88 * D * z; k("arL2").rotation.z -= h * 26 * D * z; k("arR2").rotation.z -= h * 26 * D * z; },
  sallan: (k, u, z) => { const s = dal(u * 2); k("kok").rotation.x += s * 12 * D * z; k("gogus").rotation.x += s * 9 * D * z; k("bas").rotation.x -= s * 22 * D * z; k("kuyruk").rotation.x -= s * 18 * D * z; k("onL").rotation.x -= max(0, s) * 42 * D * z; k("onR").rotation.x += max(0, -s) * 42 * D * z; },
  don: (k, u, z, b) => { const t = u * u * (3 - 2 * u); k("kok").rotation.y += t * 2 * PI; k("kok").position.y += abs(dal(u * 2)) * .09 * b; k("onL").rotation.x -= 52 * D * z; k("onR").rotation.x += 52 * D * z; },
  bak: (k, u, z, b) => { k("bas").rotation.y += dal(u * 1.5) * 52 * D * z; k("gogus").rotation.y += dal(u * 1.5) * 14 * D * z; k("kok").position.y += .03 * b * z; k("kuyruk").rotation.y += dal(u * 3) * 20 * D * z; },
  ye: (k, u, z) => { const s = dal(u * 5); k("onL").rotation.z += (52 + 9 * s) * D * z; k("onR").rotation.z += (52 + 9 * s) * D * z; k("onL2").rotation.z += 58 * D * z; k("onR2").rotation.z += 58 * D * z; k("onL2").rotation.y += 24 * D * z; k("onR2").rotation.y -= 24 * D * z; k("bas").rotation.z -= (8 + 5 * s) * D * z; },
};
const KURBAGA = {
  zipla: (k, u, z, b) => { const v = (u * 2) % 1, h = sin(PI * v); k("kok").position.y += h * .3 * b * z; k("kok").rotation.z += cos(PI * v) * 20 * D * z; for (const s of ["L", "R"]) { const y = s === "L" ? 1 : -1; k("ar" + s).rotation.z -= h * 40 * D * z; k("ar" + s + "2").rotation.y -= y * h * 60 * D * z; k("on" + s).rotation.z -= h * 26 * D * z; } },
  sisir: (k, u, z) => { const s = .5 + .5 * dal(u * 3); k("cene").scale.set(1 + .1 * s * z, 1 + 1.7 * s * z, 1 + .22 * s * z); k("gogus").scale.setScalar(1 + .05 * s * z); k("bas").rotation.z += 7 * D * z; },
  don: (k, u, z, b) => FOK.don(k, u, z, b), salla: (k, u, z) => { k("govde").rotation.y += dal(u * 2) * 16 * D * z; k("bas").rotation.x += dal(u * 2) * 12 * D * z; k("onL").rotation.x -= max(0, dal(u * 2)) * 46 * D * z; },
};
const vizz = (k, t, z) => { const s = sin(t * 95) * 34 * D * z; for (const b of ["kanL", "kanL2"]) k(b).rotation.x -= s; for (const b of ["kanR", "kanR2"]) k(b).rotation.x += s; };
const alti = (k, u, g) => ["onL", "orR", "arL", "onR", "orL", "arR"].forEach((b, i) => { k(b).rotation.y += dal(u + (i < 3 ? 0 : .5)) * g * D; k(b).rotation.x -= (b.endsWith("L") ? 1 : -1) * max(0, dal(u + (i < 3 ? .25 : .75))) * g * .7 * D; });
const BOCEK = {
  uc: (k, u, z, b, m, t) => { vizz(k, t, z); k("kok").position.y += (.22 + .05 * dal(u * 3)) * b * z; k("kok").rotation.z += dal(u * 1.5) * 8 * D * z; k("kok").position.x += dal(u * 1.5) * .07 * b * z; },
  don: (k, u, z, b, m, t) => { vizz(k, t, z); const e = u * u * (3 - 2 * u); k("kok").rotation.y += e * 2 * PI; k("kok").position.y += .16 * b * z; k("kok").rotation.x += 12 * D * z; },
  titre: (k, u, z, b, m, t) => { vizz(k, t, z * .55); k("kuyruk").rotation.z += dal(u * 6) * 11 * D * z; k("bas").rotation.x += dal(u * 3) * 15 * D * z; k("govde").rotation.x += dal(u * 3) * 5 * D * z; },
  yuru: (k, u, z) => { alti(k, u * 5, 20 * z); k("kok").rotation.y += dal(u * 1) * 20 * D * z; k("bas").rotation.x += dal(u * 4) * 8 * D * z; },
};
const ATLAR = {
  ot: (k, u, z, b, m, t) => { const s = sin(t * 55) * 12 * D * z; k("kanL").rotation.y += s + 9 * D * z; k("kanR").rotation.y -= s + 9 * D * z; k("bas").rotation.x += dal(u * 2) * 10 * D * z; k("arL").rotation.z += s * .5; k("arR").rotation.z -= s * .5; },
  zipla: (k, u, z, b) => { const v = (u * 2) % 1, h = sin(PI * v); k("kok").position.y += h * .32 * b * z; k("kok").rotation.z += cos(PI * v) * 22 * D * z; for (const a of ["arL", "arR"]) { k(a).rotation.z -= h * 40 * D * z; k(a + "2").rotation.z += h * 56 * D * z; } k("kanL").rotation.x -= h * 40 * D * z; k("kanR").rotation.x += h * 40 * D * z; },
  yuru: BOCEK.yuru, uc: BOCEK.uc, don: (k, u, z, b) => { alti(k, u * 5, 18 * z); FOK.don(k, u, z, b); },
};
const YILAN = {
  dalga: (k, u, z) => { for (let i = 0; i < 12; i++) { const b = k("om" + i, 1); if (b) b.rotation.y += dal(u * 2 - i * .13) * 9 * D * z; } k("bas").rotation.y += dal(u * 2 + .2) * 18 * D * z; },
  kalk: (k, u, z) => { k("boyun").rotation.z += 24 * D * z; k("bas").rotation.z -= 12 * D * z; k("boyun").rotation.y += dal(u * 2) * 26 * D * z; },
  citir: (k, u, z, b, m, t) => { k("kuyruk").rotation.z -= 9 * D * z; k("kuyruk2").rotation.y += sin(t * 70) * 34 * D * z; k("kuyruk2").rotation.x += cos(t * 61) * 16 * D * z; k("boyun").rotation.z += 12 * D * z; k("bas").rotation.y += dal(u * 2) * 20 * D * z; },
  hamle: (k, u, z, b) => { const s = max(0, dal(u * 2)) ** 3 * z; k("kok").position.x += s * .16 * b; k("boyun").rotation.z -= s * 38 * D; k("bas").rotation.z += s * 24 * D; },
};
const TIMSAH = {
  isir: (k, u, z) => { k("bas").rotation.z += (18 + 9 * dal(u * 2)) * D * z; k("cene").rotation.z -= (14 + 14 * dal(u * 2)) * D * z; k("kuyruk").rotation.y += dal(u * 2) * 15 * D * z; },
  yuru: (k, u, z) => { bacak(k, u * 3, 26 * z); k("govde").rotation.y += dal(u * 3) * 5 * D * z; k("boyun").rotation.y -= dal(u * 3) * 9 * D * z; k("kuyruk").rotation.y -= dal(u * 3 - .1) * 16 * D * z; k("kuyruk2").rotation.y -= dal(u * 3 - .25) * 24 * D * z; },
  kuyruk: (k, u, z) => { k("kuyruk").rotation.y += dal(u * 3) * 24 * D * z; k("kuyruk2").rotation.y += dal(u * 3 - .15) * 36 * D * z; k("bas").rotation.y -= dal(u * 3) * 10 * D * z; },
};
// dokunulmayan hayvanın ufak kıpırtısı
const BOS = (k, u, z, b) => { k("boyun").rotation.y += dal(u * 1.5) * 9 * D * z; k("bas").rotation.y += dal(u * 1.5 - .06) * 11 * D * z; k("bas").rotation.x += dal(u * 3) * 5 * D * z; k("kuyruk").rotation.y += dal(u * 5) * 16 * D * z; k("kok").position.y += abs(dal(u * 1.5)) * .012 * b * z; };
export const HAREKET = { dort: [DORT, "kos salla zipla"], kus: [KUS, "cirp gagala dans"], ucar: [UCAR, "uc dal don"], penguen: [PENGUEN, "sallan cirp ot"], deniz: [DENIZ, "sicra yuz takla"], fok: [FOK, "alkis bas sek"], oturan: [OTURAN, "salla zipla sallan"], kurbaga: [KURBAGA, "zipla sisir don"], bocek: [BOCEK, "uc don titre"], atlar: [ATLAR, "ot zipla yuru"], yilan: [YILAN, "dalga kalk citir"], timsah: [TIMSAH, "isir yuru kuyruk"] };

// ---- model dosyası ----
const coz = (C, s) => new C(Uint8Array.from(atob(s), (x) => x.charCodeAt(0)).buffer);
export function modelOku(H) {
  const v = H.v, n = H.n, p = coz(Int16Array, v.p), ix = new Uint16Array(coz(Int16Array, v.i)), nr = coz(Int8Array, v.n), c = coz(Uint8Array, v.c), si = coz(Uint8Array, v.si), sw = coz(Uint8Array, v.sw), P = new Float32Array(n * 3), C = new Float32Array(n * 3);
  for (let i = 1; i < H.i; i++) ix[i] += ix[i - 1]; // dosyada komşu farkları durur, burada toplanır
  for (let i = 0; i < n * 3; i++) { if (i > 2) { p[i] += p[i - 3]; c[i] += c[i - 3]; } P[i] = p[i] * H.s; C[i] = lin[Math.round(c[i] * 255 / 63)]; }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(nr, 3, true)); g.setAttribute("color", new T.BufferAttribute(C, 3)); g.setAttribute("skinIndex", new T.BufferAttribute(new Uint16Array(si), 4)); g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1));
  const kem = H.k.map(([ad]) => { const b = new T.Bone(); b.name = ad; return b; }), ilk = H.k.map(([, u, x, y, z]) => { const q = u < 0 ? [0, 0, 0] : H.k[u].slice(2); return [x - q[0], y - q[1], z - q[2]]; }); H.k.forEach(([, u], i) => { kem[i].position.set(...ilk[i]); if (u >= 0) kem[u].add(kem[i]); });
  const mesh = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: H.par ?? .78, metalness: 0, side: T.DoubleSide })); mesh.frustumCulled = false; delete H.v; mesh.add(kem[0]); mesh.bind(new T.Skeleton(kem)); const ad = Object.fromEntries(kem.map((b) => [b.name, b])), bos = new T.Object3D();
  return { H, mesh, kem, ilk, k: (a, y) => ad[a] || (y ? null : bos) };
}
export function durus(m, har, u, t, agiz) { // hareket adı, 0→1 ilerleme, saniye, ağız açıklığı 0→1
  m.kem.forEach((b, i) => { b.position.set(...m.ilk[i]); b.rotation.set(0, 0, 0); b.scale.setScalar(1); });
  if (har) { const f = har === "bos" ? BOS : HAREKET[m.H.tur][0][har]; f(m.k, u, zarf(u), m.H.b, m.H, t); }
  m.k("cene").rotation.z -= agiz * (m.H.ca ?? 24) * D; if (m.H.gc) m.k("gc").rotation.z += agiz * m.H.gc * D;
}
export class Cizer {
  constructor(tuval, boy, ek = {}) {
    this.r = new T.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, powerPreference: "low-power", ...ek }); this.r.setClearColor(0, 0); this.r.setPixelRatio(1); this.boy(boy); this.r.toneMapping = T.NoToneMapping;
    const s = this.s = new T.Scene(); s.add(new T.HemisphereLight("#f4f8ff", "#a98f6c", 2.1)); const a = new T.DirectionalLight("#fff4df", 2.7); a.position.set(2.2, 4, 3); s.add(a); const b = new T.DirectionalLight("#bfe0ff", 1.1); b.position.set(-3, 2, -2.5); s.add(b);
    this.kam = new T.PerspectiveCamera(20, 1, .1, 60);
    const gol = (c, a, kes) => new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(c) }, a: { value: a } }, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: kes }));
    this.golge = gol("#0c2230", .42, "uniform vec3 c;uniform float a;varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(c,a*smoothstep(1.,.25,d));\n#include <colorspace_fragment>\n}"); this.su = gol("#58b4e0", .92, "uniform vec3 c;uniform float a;varying vec2 v;void main(){float d=length(v);float h=smoothstep(.05,.0,abs(d-.82))*.5+smoothstep(.04,.0,abs(d-.58))*.35;gl_FragColor=vec4(mix(c,vec3(1.),h),a*smoothstep(1.,.96,d));\n#include <colorspace_fragment>\n}"); s.add(this.golge, this.su);
  }
  boy(n) { this.n = n; this.r.setSize(n, n, false); }
  ciz(m, har = null, u = 0, t = 0, agiz = 0) {
    durus(m, har, u, t, agiz); const H = m.H, [x, y, z, r] = H.kam, d = H.yon, k = this.kam; k.position.set(x + d[0] * r, y + d[1] * r, z + d[2] * r); k.lookAt(x, y, z);
    const kok = m.k("kok").position, h = max(0, kok.y); this.golge.visible = H.su !== 1; this.su.visible = H.su === 1; const g = this.su.visible ? this.su : this.golge; g.position.set(H.gol[0], H.su === 1 ? H.suy ?? .02 : .002, H.gol[1]); const q = this.su.visible ? 1 : 1 - min(.45, h * .5); g.scale.set(H.gol[2] * q, 1, H.gol[3] * q); this.golge.material.uniforms.a.value = (H.hava ? .16 : .34) * q;
    this.s.add(m.mesh); m.mesh.updateMatrixWorld(true); this.r.render(this.s, k); this.s.remove(m.mesh);
  }
}
