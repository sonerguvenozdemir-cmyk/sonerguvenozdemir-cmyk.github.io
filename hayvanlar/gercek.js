// Gerçek fotoğraftan üç boyutlu hayvan: derinlik ızgarasından ön ve arka yüzü olan bir gövde kurar,
// kemiklerle büker, ağzı sesle açar. three.js ile çizilir.
import * as T from "three";
const D = Math.PI / 180, { sin, cos, abs, max, min, PI, hypot } = Math;
const dal = (x) => sin(2 * PI * x);
const yum = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const zarf = (u, a = .2) => yum(0, a, u) * yum(0, a, 1 - u);

/* ---- hareketler ----
   k(ad): kemik {rx,ry,rz,tx,ty,s}; f: baktığı yön (+1 sağ, -1 sol, 0 bize); u: 0→1; z: yumuşak giriş çıkış.
   Canlı durması için: baş hızlı döner, sonra bekler; boyun başı azıcık geriden izler; kuyruk ve kulak kısa, aralıklı oynar. */
export const ara = (u, ...a) => { if (u <= a[0]) return a[1]; for (let i = 2; i < a.length; i += 2) if (u < a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * yum(a[i - 2], a[i], u); return a[a.length - 1]; };
const at = (u, t, w) => { const x = (u - t) / w; return x > 0 && x < 1 ? sin(PI * x) ** 2 : 0; };             // tek kısa atış
const basY = (k, f, der) => { if (k.f !== undefined) f = k.f; if (f) k.rz += f * der * D; else k.rx -= der * D; };          // + yukarı
const basD = (k, f, der) => { k.ry -= (f || 1) * der * D; };                                  // + bize doğru
const kulaklar = (k, u, z, ...t) => t.forEach((q, i) => { k("kulak" + (1 + i % 2)).rz += (i % 2 ? -1 : 1) * at(u, q, .09) * 15 * D * z; k("kulak" + (1 + i % 2)).ry += at(u, q, .12) * 22 * D * z; });
const kuyrukla = (k, u, z, hiz, g) => { k("kuyruk").rz += dal(u * hiz) * g * .6 * D * z; k("kuyruk").ry += dal(u * hiz + .08) * g * 1.3 * D * z; k("kuyruk2").rz += dal(u * hiz - .17) * g * .9 * D * z; };
// bir bacağın adımı: yerdeyken (.62) sabit hızla geri gider, havadayken dizini bükerek öne gelir
export const adim = (p) => { p -= Math.floor(p); return p < .62 ? [1 - 2 * p / .62, 0] : [-1 + 2 * yum(.62, 1, p), sin(PI * (p - .62) / .38)]; };
export const yurut = (k, f, faz, g, az = 1) => {                                            // b1 b2 ön, b3 b4 arka; çapraz sıra
  const y = f || 1; [0, .5, .75, .25].forEach((d, i) => { const [a, h] = adim(faz + d), b = k("b" + (i + 1)), c = k("b" + (i + 1) + "d"); if (f) b.rz += y * a * g * D; else { b.rx -= a * g * .55 * D; b.ty += h * .02 * az; } c.rz -= y * h * g * (i < 2 ? 1.5 : 1.25) * D; if (c.sahte && f) b.ty += h * .012 * az; });
  k("kok").ty += (.5 + .5 * dal(faz * 2 + .1)) * .006 * az; k("kok").rz += dal(faz * 2) * .35 * D * az; basY(k("boyun"), f, dal(faz * 2 + .15) * 1.8 * az); basY(k("bas"), f, -dal(faz * 2 + .1) * 1.2 * az); k("kuyruk").rz += dal(faz) * 3.5 * D * az; k("kuyruk2").rz += dal(faz - .15) * 4.5 * D * az;
};
export const H = {
  yuru: (k, f, u, z) => { yurut(k, f, u * 2.4, 11 * z, z); k("kok").tx += (f || 0) * .035 * ara(u, 0, 0, .5, 1, 1, 0); kulaklar(k, u, z, .3, .72); },
  bak: (k, f, u, z) => { const a = ara(u, 0, 0, .13, 1, .42, 1, .57, -.75, .84, -.75, 1, 0), b = ara(u - .035, 0, 0, .16, 1, .42, 1, .6, -.75, .84, -.75, 1, 0); basD(k("bas"), f, 13 * a); basD(k("boyun"), f, 7 * b); basY(k("bas"), f, 3 * z); k("kok").ry += b * 2.5 * D; kulaklar(k, u, 1, .24, .7, .3); kuyrukla(k, u, z, 2, 4); },
  don: (k, f, u, z) => { const a = ara(u, 0, 0, .24, 1, .72, 1, 1, 0), g = at(u, .02, .24) + at(u, .72, .26); k("kok").ry += a * -(f || 1) * 13 * D; basD(k("bas"), f, 6 * ara(u, 0, 0, .12, 1, .7, .4, 1, 0)); yurut(k, f, u * 4, 5 * g, g * .5); kulaklar(k, u, 1, .4, .62); kuyrukla(k, u, z, 2, 5); },
  kuyruk: (k, f, u, z) => { const g = ara(u, 0, 0, .1, 1, .42, .75, .52, .15, .6, 1, .88, .8, 1, 0); kuyrukla(k, u, g, 4.5, 13); basD(k("bas"), f, 5 * ara(u, .1, 0, .24, 1, .7, 1, .9, 0)); basY(k("bas"), f, 2 * z); },
  eg: (k, f, u, z) => { const a = ara(u, 0, 0, .26, 1, .74, 1, 1, 0), c = a * dal(u * 7) * (u > .3 && u < .72 ? 1 : 0); basY(k("boyun"), f, -12 * a - c * .8); basY(k("bas"), f, -9 * a + c * 1.6); kulaklar(k, u, 1, .45, .6); kuyrukla(k, u, z, 2, 6); },
  kaldir: (k, f, u, z) => { const a = ara(u, 0, 0, .16, 1.12, .27, 1, .8, .95, 1, 0), b = ara(u - .04, 0, 0, .2, 1, .8, 1, 1, 0); basY(k("boyun"), f, 6.5 * b); basY(k("bas"), f, 9 * a); k("govde").s += .016 * b; kulaklar(k, u, 1, .1, .55); kuyrukla(k, u, z, 1.5, 4); },
  silk: (k, f, u) => { const g = ara(u, .06, 0, .18, 1, .5, .8, .8, 0), s = sin(u * 2 * PI * 8.5) * g, r = sin(u * 2 * PI * 8.5 - .9) * ara(u, .14, 0, .28, 1, .6, .7, .88, 0); if (f) { k("bas").rx += s * 9 * D; k("boyun").rx += s * 6 * D; k("kok").rx += r * 2.5 * D; } else { k("bas").rz += s * 8 * D; k("boyun").rz += s * 4 * D; k("kok").rz += r * 1.3 * D; } k("kulak1").rz += r * 17 * D; k("kulak2").rz += r * 17 * D; k("kuyruk").rz -= r * 7 * D; k("govde").s += .012 * g; },
  kivrt: (k, f, u, z) => { const s = dal(u * 2); for (const [b, y] of [["b1", 1], ["b4", 1], ["b2", -1], ["b3", -1]]) k(b).rz += y * s * 8 * D * z; k("bas").rz += dal(u * 2 + .12) * 4.5 * D * z; k("kuyruk").rz += dal(u * 2 - .14) * 9 * D * z; k("kuyruk2").rz += dal(u * 2 - .28) * 11 * D * z; k("kok").rz -= s * 1.4 * D * z; },
  yan: (k, f, u, z) => { const a = ara(u, 0, 0, .15, 1, .46, 1, .62, -.7, .84, -.7, 1, 0); k("bas").rz += a * 9 * D; basD(k("bas"), f, a * 4); k("boyun").rz += a * 2 * D; kulaklar(k, u, 1, .22, .7); kuyrukla(k, u, z, 2, 4); },
  sek: (k, f, u, z) => { const v = (u * 2) % 1, y = f || 1, c = v < .24 ? sin(PI * v / .24) : v > .8 ? .55 * sin(PI * (v - .8) / .2) : 0, h = v > .2 && v < .82 ? sin(PI * (v - .2) / .62) : 0; k("kok").ty += h * .055 * z; k("kok").sy -= c * .035 * z; k("kok").rz += y * (v < .5 ? 1 : -1) * h * 2.5 * D * z; for (const b of ["b1", "b2"]) k(b).rz += y * h * 10 * D * z; for (const b of ["b3", "b4"]) k(b).rz -= y * h * 12 * D * z; k("kuyruk").rz -= y * h * 6 * D * z; k("kulak1").rz -= y * h * 5 * D * z; k("kulak2").rz -= y * h * 5 * D * z; },
  essele: (k, f, u, z) => { const y = f || 1, a = ara(u, 0, 0, .16, 1, .24, .2, .38, 1, .46, .2, .6, 1, .7, .1, 1, 0); k("b1").rz += y * 15 * a * D; k("b1d").rz -= y * 26 * a * D; basY(k("boyun"), f, -5 * z); basY(k("bas"), f, -3 * z); kulaklar(k, u, 1, .5, .8); kuyrukla(k, u, z, 2, 5); },
  kulak: (k, f, u, z) => { kulaklar(k, u, 1.25, .08, .2, .34, .5, .52, .74); basD(k("bas"), f, 5 * ara(u, .4, 0, .54, 1, .8, 1, 1, 0)); basY(k("bas"), f, 2 * z); kuyrukla(k, u, z, 2, 5); },
  hortum: (k, f, u, z) => { const a = ara(u, 0, 0, .3, 1, .7, 1, 1, 0), s = dal(u * 1.2); k("hor1").rz += s * 5 * D * z; k("hor2").rz += dal(u * 1.2 - .12) * 9 * D * z; k("hor3").rz += dal(u * 1.2 - .24) * 13 * D * z; if (f) { k("hor1").rz += f * a * 9 * D; k("hor2").rz += f * a * 18 * D; k("hor3").rz += f * a * 24 * D; } else { k("hor1").rx -= a * 12 * D; k("hor2").rx -= a * 18 * D; } k("kulak1").ry += dal(u * 1.6) * 15 * D * z; k("kulak2").ry -= dal(u * 1.6) * 15 * D * z; kuyrukla(k, u, z, 1.5, 5); },
  // kuşlar: baş bir anda döner, sonra kıpırdamadan bakar
  gaga: (k, f, u, z) => { const a = [.14, .38, .62].reduce((t, q) => t + ara(u, q - .08, 0, q, 1, q + .04, 1, q + .13, 0), 0); k("govde2").rz -= (f || 1) * 10 * D * a; basY(k("boyun"), f, -12 * a); basY(k("bas"), f, -10 * a); k("kuyruk").rz -= (f || 1) * 4 * D * a; basD(k("bas"), f, 8 * ara(u, .78, 0, .82, 1, .94, 1, 1, 0)); },
  kabar: (k, f, u, z) => { const g = ara(u, 0, 0, .25, 1, .55, 1, .62, .5, 1, 0), t = sin(u * 2 * PI * 13) * ara(u, .4, 0, .48, 1, .6, 1, .7, 0); k("govde").s += .038 * g; k("kok").rx += t * 1.6 * D; k("kanat1").rz += t * 4 * D; k("kanat2").rz -= t * 4 * D; k("kuyruk").rz += t * 4 * D; basY(k("bas"), f, 4 * z); basD(k("bas"), f, 7 * ara(u, .72, 0, .76, 1, .92, 1, 1, 0)); },
  tik: (k, f, u, z) => { const a = ara(u, 0, 0, .05, 14, .22, 14, .26, -9, .42, -9, .46, 18, .66, 18, .7, 4, .84, 4, .9, 0), e = ara(u, .22, 0, .26, 5, .42, 5, .46, -4, .66, -4, .72, 0); basD(k("bas"), f, a); basY(k("bas"), f, e); k("bas").rz += a * .22 * D; k("kuyruk").rz += (f || 1) * (at(u, .28, .1) + at(u, .5, .1)) * 5 * D * z; },
  ucus: (k, f, u, z) => { const s = dal(u * 5), g = dal(u * 5 - .13); k("kanat1").rx += s * 30 * D * z; k("kanat1u").rx += g * 20 * D * z; k("kanat2").rx -= s * 30 * D * z; k("kanat2u").rx -= g * 20 * D * z; k("kok").ty -= s * .016 * z; k("kok").rz += dal(u) * 2.5 * D * z; },
  suzul: (k, f, u, z) => { const s = sin(2 * PI * u); k("kok").rz += s * 6 * D; k("kok").rx += s * 7 * D; k("kok").ry += s * 8 * D; k("kanat1").rx += dal(u * 2) * 5 * D * z; k("kanat2").rx -= dal(u * 2) * 5 * D * z; },
  vur: (k, f, u, z) => { const g = (u > .08 && u < .4) || (u > .56 && u < .86) ? 1 : 0, s = max(0, sin(u * 2 * PI * 9)) * g; basY(k("bas"), f, 9 * z * g - 19 * s); basY(k("boyun"), f, 4 * z * g - 8 * s); },
  // deniz
  yuz: (k, f, u, z) => { const y = f || 1; k("kuyruk").rz += y * dal(u * 1.7) * 7 * D * z; k("kuyruk2").rz += y * dal(u * 1.7 - .17) * 11 * D * z; k("bas").rz -= y * dal(u * 1.7 + .2) * 2.5 * D * z; k("kok").ty += dal(u * 1.7 + .3) * .012 * z; k("kok").rz += y * dal(u * 1.7 + .1) * 1.8 * D * z; k("kanat1").rz += dal(u * 1.7) * 8 * D * z; k("kok").ry += dal(u) * 5 * D * z; },
  sicra: (k, f, u, z) => { const y = f || 1, h = sin(PI * u); k("kok").ty += h * .07; k("kok").rz += y * cos(PI * u) * 11 * D * z; k("kuyruk").rz -= y * h * 7 * D; k("kuyruk2").rz += y * dal(u * 2) * 8 * D * z; },
  yuvar: (k, f, u, z) => { const s = sin(2 * PI * u); k("kok").rx += s * 13 * D; k("kuyruk").rz += dal(u * 1.5) * 6 * D * z; k("kuyruk2").rz += dal(u * 1.5 - .16) * 8 * D * z; k("kanat1").rz += dal(u * 2) * 10 * D * z; k("kok").rz += s * 3 * D; },
  // sürüngen, kurbağa, böcek
  gerdan: (k, f, u, z) => { const s = (.5 + .5 * dal(u * 5 - .25)) * z; k("gerdan").s += .17 * s; k("govde").s += .016 * s; basY(k("bas"), f, 3 * z); },
  kivril: (k, f, u, z) => { for (let i = 1; i < 7; i++) k("om" + i).rz += dal(u * 1.4 - i * .15) * 6 * D * z; k("bas").rz += dal(u * 1.4 + .1) * 5 * D * z; },
  citir: (k, f, u, z) => { k("citir").rz += sin(u * 2 * PI * 30) * 11 * D * z; k("bas").rz += ara(u, 0, 0, .2, 7, .55, 7, .75, -4, 1, 0) * D; k("om1").rz += dal(u - .1) * 4 * D * z; },
  vizz: (k, f, u, z, t) => { const s = sin(t * 88); k("kanat1").rz += s * 6 * D * z; k("kanat1").rx += s * 28 * D * z; k("kanat2").rz -= s * 6 * D * z; k("kanat2").rx -= s * 28 * D * z; k("kok").ty += (.04 + .008 * dal(u * 2)) * z; k("kok").tx += dal(u * 1.3) * .012 * z; k("kok").rz += dal(u * 1.3 + .2) * 3 * D * z; k("kok").ry += dal(u) * 7 * D * z; },
  kipir: (k, f, u, z) => { for (let i = 1; i < 7; i++) k("b" + i).rz += dal(u * 3 + i * .37) * 4 * D * ara(u, 0, 0, .1, 1, .4, 1, .46, 0, .6, 0, .66, 1, .9, 1, 1, 0); k("kulak1").rz += dal(u * 3.3) * 8 * D * z; k("kulak2").rz += dal(u * 3.3 + .4) * 8 * D * z; k("bas").rz += ara(u, 0, 0, .2, 4, .5, 4, .6, -3, .9, -3, 1, 0) * D; },
  ot: (k, f, u, z, t) => { const s = sin(t * 60) * z; k("kanat1").rz += s * 2.6 * D; k("kanat2").rz -= s * 2.6 * D; k("b3").rz += s * 2 * D; k("b4").rz -= s * 2 * D; k("kulak1").rz += dal(u * 2) * 7 * D * z; k("kulak2").rz += dal(u * 2 + .3) * 7 * D * z; },
  // oturanlar
  salla: (k, f, u, z) => { const y = f || 1, a = ara(u, 0, 0, .18, 1, .82, 1, 1, 0); k("kol1").rz += y * (6 + 5 * dal(u * 2.5)) * D * a; k("kol1d").rz += y * (5 + 9 * dal(u * 2.5 - .1)) * D * a; k("kol2").rz -= y * dal(u * 2.5) * 3 * D * a; k("bas").rz += ara(u, 0, 0, .2, 5, .55, 5, .75, -3, 1, 0) * D; k("govde2").rz += dal(u) * 1.6 * D * z; },
  sallan: (k, f, u, z) => { const s = dal(u * 1.5); k("govde2").rz += s * 2.2 * D * z; k("kok").rz += s * 1.6 * D * z; k("bas").rz -= s * 4.5 * D * z; basD(k("bas"), f, ara(u, .1, 0, .22, 8, .6, 8, .8, 0)); },
  // dokunulmayan hayvan: arada bir yana bakar
  bos: (k, f, u, z) => { const a = ara(u, .06, 0, .16, 1, .55, 1, .68, 0); basD(k("bas"), f, a * 9); basD(k("boyun"), f, ara(u, .09, 0, .2, 1, .55, 1, .72, 0) * 4); basY(k("bas"), f, 2 * a); kulaklar(k, u, 1, .28, .5, .8); kuyrukla(k, u, z, 2, 5); },
};

/* ---- model ---- */
const coz = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
export function modelOku(V, id) {
  const { w, h, g: [gw, gh] } = V, B = max(w, h), W = w / B, Y = h / B, nx = gw + 1, ny = gh + 1, n = nx * ny, o = coz(V.o), t = coz(V.t), a = V.a || {};
  const X = (p) => (p / 100 - .5) * W, U = (p) => (1 - p / 100) * Y, iz = (x, y) => [min(gw, max(0, Math.round((x / W + .5) * gw))), min(gh, max(0, Math.round((1 - y / Y) * gh)))];
  // köşeler: 0..n ön yüz, n..2n arka yüz
  const P = new Float32Array(n * 6), uv = new Float32Array(n * 4), mk = new Uint8Array(n);
  for (let j = 0, i = 0; j < ny; j++) for (let c = 0; c < nx; c++, i++) {
    const x = (c / gw - .5) * W, y = (1 - j / gh) * Y, z = V.z[0] + o[i] / 255 * V.z[1], q = t[i] ? (t[i] - 1) / 254 * V.z[2] : 0; mk[i] = t[i] ? 1 : 0;
    P.set([x, y, z], i * 3); P.set([x, y, z - q], (n + i) * 3); uv.set([c / gw, j / gh], i * 2); uv.set([c / gw, j / gh], (n + i) * 2);
  }
  const zAt = (x, y, pay = .5) => { const [c, j] = iz(x, y); let e = -1, ed = 1e9; for (let b = max(0, j - 4); b <= min(gh, j + 4); b++) for (let d = max(0, c - 4); d <= min(gw, c + 4); d++) { const i = b * nx + d, m = hypot(b - j, d - c); if (mk[i] && m < ed) { ed = m; e = i; } } return e < 0 ? 0 : P[e * 3 + 2] + (P[(n + e) * 3 + 2] - P[e * 3 + 2]) * pay; };
  const on = [], ar = [];
  for (let j = 0; j < gh; j++) for (let c = 0; c < gw; c++) { const i = j * nx + c, q = [i, i + 1, i + nx, i + nx + 1]; if (!q.every((x) => mk[x])) continue; on.push(q[0], q[2], q[1], q[1], q[2], q[3]); ar.push(n + q[0], n + q[1], n + q[2], n + q[1], n + q[3], n + q[2]); }
  // ağız: [köşe x,y, uç x,y, çene kalınlığı, açı] ya da bize bakanlarda {on:[sol x,y, sağ x,y, açılma, çene]}
  let ag = null;
  if (a.a) { const [x0, y0, x1, y1, kal, der = 16, yn = 0, kav = 0] = a.a, k = [X(x0), U(y0)], e = [X(x1) - k[0], U(y1) - k[1]], L = hypot(...e), e1 = [e[0] / L, e[1] / L], yon = yn || (e1[0] >= 0 ? 1 : -1); ag = { k, L, e1, e2: [e1[1] * yon, -e1[0] * yon], yon, kal: kal / 100, der, on: 0, kav: kav / 100 }; }
  if (a.ag) { const [x0, y0, x1, y1, ac, kal] = a.ag, k = [X(x0), U(y0)], e = [X(x1) - k[0], U(y1) - k[1]], L = hypot(...e), e1 = [e[0] / L, e[1] / L]; ag = { k, L, e1, e2: [e1[1], -e1[0]], yon: 1, kal: kal / 100, ac: ac / 100, on: 1, kav: 0 }; }
  // ağız içi şeridi
  const M = 12, ek = ag ? (M + 1) * 2 : 0, nT = 2 * n + ek, R = new Float32Array(nT * 3); R.set(P);
  const yer = (x, y) => { const c = min(gw - 1e-3, max(0, (x / W + .5) * gw)), j = min(gh - 1e-3, max(0, (1 - y / Y) * gh)); return [c, j]; };
  for (let i = 0; i < ek; i++) { const s = (i >> 1) / M * ag.L * (ag.on ? 1 : .97), q = min(1, s / ag.L), kv = ag.kav * 4 * q * (1 - q), x = ag.k[0] + ag.e1[0] * s - ag.e2[0] * kv, y = ag.k[1] + ag.e1[1] * s - ag.e2[1] * kv; R.set([x, y, zAt(x, y, .3)], (2 * n + i) * 3); }
  // kemikler: kökten uca sıralı; ağırlık = eklemden ötede kalan ve uca bağlı parça
  const K = [], ad = {}, bos = { rx: 0, ry: 0, rz: 0, tx: 0, ty: 0, s: 0, sy: 0 };
  const kemik = (isim, px, py, w0) => { const wt = new Float32Array(nT); wt.set(w0); wt.set(w0, n);
    for (let i = 0; i < ek; i++) { const q = (2 * n + i) * 3, [c, j] = yer(R[q], R[q + 1]), c0 = Math.floor(c), j0 = Math.floor(j), fx = c - c0, fy = j - j0, b = j0 * nx + c0; wt[2 * n + i] = (w0[b] * (1 - fx) + w0[b + 1] * fx) * (1 - fy) + (w0[b + nx] * (1 - fx) + w0[b + nx + 1] * fx) * fy; }
    const ix = []; for (let i = 0; i < nT; i++) if (wt[i] > .004) ix.push(i);
    const b = { ad: isim, p: [px, py, zAt(px, py)], ix: Uint16Array.from(ix), wt: Float32Array.from(ix, (i) => wt[i]), ...bos }; K.push(b); ad[isim] = b; };
  for (const [isim, px, py, ex, ey, s = 5, en = /^b\d/.test(isim) ? 6 : /^kulak/.test(isim) ? 7 : 0] of a.k || []) {
    const p = [X(px), U(py)], e = [X(ex), U(ey)], w0 = new Float32Array(n);
    if (s === "o") { // yuvarlak bölge: öne bakan baş, göğüs, gerdan
      const r = en / 100; for (let i = 0; i < n; i++) { const m = hypot(P[i * 3] - e[0], P[i * 3 + 1] - e[1]) / r; w0[i] = 1 - yum(.55, 1.15, m); }
    } else {
      const L = hypot(e[0] - p[0], e[1] - p[1]) || 1e-3, d = [(e[0] - p[0]) / L, (e[1] - p[1]) / L], y = s / 100, gen = en / 100, m = (i) => (P[i * 3] - p[0]) * d[0] + (P[i * 3 + 1] - p[1]) * d[1], [c, j] = iz(...e), G = new Uint8Array(n), Q = [];
      let b0 = -1, bm = 1e9; for (let i = 0; i < n; i++) if (mk[i]) { const q = hypot(P[i * 3] - e[0], P[i * 3 + 1] - e[1]); if (q < bm) { bm = q; b0 = i; } }
      if (b0 >= 0) { Q.push(b0); G[b0] = 1; }
      while (Q.length) { const i = Q.pop(), c = i % nx; for (const q of [c ? i - 1 : -1, c < gw ? i + 1 : -1, i - nx, i + nx]) if (q >= 0 && q < n && mk[q] && !G[q] && m(q) > -y) { G[q] = 1; Q.push(q); } }
      for (let i = 0; i < n; i++) if (G[i]) { let v = yum(-y, y, m(i)); if (gen) { const yan = abs((P[i * 3] - p[0]) * d[1] - (P[i * 3 + 1] - p[1]) * d[0]); v *= 1 - yum(gen * .8, gen * 1.5, yan); if (isim[0] === "k") v *= 1 - yum(L * 1.35 + .02, L * 1.8 + .04, m(i)); } w0[i] = v; }
    }
    kemik(isim, ...p, w0);
  }
  if (!ad.govde) { let sx = 0, sy = 0, c = 0; for (let i = 0; i < n; i++) if (mk[i] && P[i * 3 + 2] - P[(n + i) * 3 + 2] > V.z[2] * .55) { sx += P[i * 3]; sy += P[i * 3 + 1]; c++; } sx /= c || 1; sy /= c || 1; const w0 = new Float32Array(n), r = .3; for (let i = 0; i < n; i++) w0[i] = 1 - yum(.3, 1.1, hypot(P[i * 3] - sx, P[i * 3 + 1] - sy) / r); kemik("govde", sx, sy, w0); K.unshift(K.pop()); }
  // çene payı: her köşenin ağız çizgisine göre yeri
  let cn = null, cIx = [];
  if (ag) {
    cn = new Float32Array(nT * 2);
    for (let i = 0; i < nT; i++) { const x = R[i * 3] - ag.k[0], y = R[i * 3 + 1] - ag.k[1], s = x * ag.e1[0] + y * ag.e1[1], sq = min(1, max(0, s / ag.L)), b = x * ag.e2[0] + y * ag.e2[1] + ag.kav * 4 * sq * (1 - sq); cn[i * 2] = s; cn[i * 2 + 1] = i >= 2 * n ? 0 : b; }
    const icinde = (i) => { const s = cn[i * 2], b = cn[i * 2 + 1], p = 1.5 / max(gw, gh); return s > -p && s < ag.L * (ag.on ? 1 : 2.2) + p && b > -p && b < ag.kal * 2.3 + p; };
    const sec = (A) => { for (let q = 0; q < A.length; q += 3) if (icinde(A[q]) || icinde(A[q + 1]) || icinde(A[q + 2])) cIx.push(A[q], A[q + 1], A[q + 2]); };
    sec(ar); sec(on);
  }
  const iIx = []; for (let i = 0; i < M && ek; i++) { const b = 2 * n + i * 2; iIx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = (ix, uvx, say) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(say * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(say * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("uv", new T.BufferAttribute(uvx, 2)); g.setIndex(new T.BufferAttribute(Uint16Array.from(ix), 1)); return g; };
  const m = { id, V, a, W, Y, n, nx, ny, nT, R, K, ag, cn, M, ek, f: a.y ?? 1, k: (x) => ad[x] || (ad[x] = { ...bos, sahte: 1 }), kok: { ...bos }, geo: geo([...ar, ...on], uv, 2 * n) };
  ad.kok = m.kok; m.k("bas").f = a.yb ?? a.y ?? 1;
  if (ag) { m.cene = geo(cIx, uv, 2 * n); const iu = new Float32Array(ek * 2); for (let i = 0; i < ek; i++) iu.set([(i >> 1) / M, i & 1], i * 2); m.ic = geo(iIx.map((i) => i - 2 * n), iu, ek); }
  m.tampon = new Float32Array(nT * 3); m.dolu = mk; m.zo = 0;
  // yere değen yerler: alt kenardaki çıkıntılar; her birine yumuşak bir gölge düşer
  const dip = []; for (let c = 0; c < nx; c++) { let b = -1; for (let j = ny - 1; j >= 0; j--) if (mk[j * nx + c] && (o[j * nx + c] || 1) && t[j * nx + c] > 6) { b = j; break; } dip.push(b); }
  m.ayak = []; const es = ny - 1 - .34 * ny;
  for (let c = 0; c < nx;) { if (dip[c] < es) { c++; continue; } let e = c, top = 0; while (e < nx && dip[e] >= es && abs(dip[e] - dip[max(c, e - 1)]) < ny * .09) { top = max(top, dip[e]); e++; } let l = e, r0 = c - 1; for (let q = c; q < e; q++) if (dip[q] > top - ny * .035) { l = min(l, q); r0 = max(r0, q); } if (r0 >= l && e - c > 1) { const x = ((l + r0) / 2 / gw - .5) * W, y = (1 - top / gh) * Y; m.ayak.push([x, y, max(.035, (r0 - l) / 2 / gw * W), zAt(x, y)]); } c = max(e, c + 1); }
  m.ayak.sort((a, b) => b[2] - a[2]); m.ayak.length = min(6, m.ayak.length);
  return m;
}
const kemikUygula = (Q, K) => {
  for (let q = K.length - 1; q >= 0; q--) {
    const b = K[q]; if (!(b.rx || b.ry || b.rz || b.tx || b.ty || b.s)) continue;
    const [px, py, pz] = b.p, cx = cos(b.rx), sx = sin(b.rx), cy = cos(b.ry), sy = sin(b.ry), cz = cos(b.rz), sz = sin(b.rz), s = 1 + b.s, I = b.ix, w = b.wt;
    for (let r = 0; r < I.length; r++) {
      const i = I[r] * 3, x = (Q[i] - px) * s, y = (Q[i + 1] - py) * s, z = (Q[i + 2] - pz) * s, v = w[r];
      const y1 = y * cx - z * sx, z1 = y * sx + z * cx, x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy, x3 = x2 * cz - y1 * sz, y3 = x2 * sz + y1 * cz;
      Q[i] += (x3 + px + b.tx - Q[i]) * v; Q[i + 1] += (y3 + py + b.ty - Q[i + 1]) * v; Q[i + 2] += (z2 + pz - Q[i + 2]) * v;
    }
  }
};
function normal(m, Q, N) { // ızgara komşularından yüzey yönü
  const { nx, ny, n } = m;
  for (let y = 0; y < 2; y++) for (let j = 0, i = y * n; j < ny; j++) for (let c = 0; c < nx; c++, i++) {
    const l = (c ? i - 1 : i) * 3, r = (c < nx - 1 ? i + 1 : i) * 3, u = (j ? i - nx : i) * 3, d = (j < ny - 1 ? i + nx : i) * 3;
    const ax = Q[r] - Q[l], ay = Q[r + 1] - Q[l + 1], az = Q[r + 2] - Q[l + 2], bx = Q[u] - Q[d], by = Q[u + 1] - Q[d + 1], bz = Q[u + 2] - Q[d + 2], s = y ? -1 : 1, k = i * 3;
    N[k] = (ay * bz - az * by) * s; N[k + 1] = (az * bx - ax * bz) * s; N[k + 2] = (ax * by - ay * bx) * s;
  }
}
export function durus(m, har, u, t, agiz, canli = !!har) {
  for (const b of [m.kok, ...m.K]) b.rx = b.ry = b.rz = b.tx = b.ty = b.s = b.sy = 0;
  const k = m.k, f = m.f;
  k("govde").s += canli ? .009 * dal(t * .42) : 0;               // soluk
  if (typeof har === "function") har(k, f, t); else if (har && H[har]) H[har](k, f, u, zarf(u), t);
  if (agiz) { basY(k("bas"), f, 5 * agiz); basY(k("boyun"), f, 2 * agiz); k("govde").s += .012 * agiz; k("gerdan").s += .17 * agiz; }
  const Q = m.tampon;
  Q.set(m.R); kemikUygula(Q, m.K);
  m.geo.attributes.position.array.set(Q.subarray(0, m.n * 6)); normal(m, Q, m.geo.attributes.normal.array);
  m.geo.attributes.position.needsUpdate = m.geo.attributes.normal.needsUpdate = true;
  m.acik = m.ag ? agiz : 0;
  if (m.acik > .02) {
    const { ag, cn, R, nT } = m, L = ag.L; Q.set(R);
    for (let i = 0; i < nT; i++) {
      const s = cn[i * 2], b = cn[i * 2 + 1]; if (b < -.03) continue;
      if (i >= 2 * m.n && !(i & 1)) continue;                      // ağız içinin üst kenarı yerinde kalır
      const g = 1 - yum(ag.kal, ag.kal * 2.3, b);
      if (ag.on) { const q = 2 * s / L - 1; if (abs(q) >= 1) continue; const v = ag.ac * agiz * (1 - q * q) * g; Q[i * 3] += ag.e2[0] * v; Q[i * 3 + 1] += ag.e2[1] * v; }
      else { if (s <= 0) continue; const o = -ag.yon * ag.der * D * agiz * g * yum(0, L * .12, s), x = R[i * 3] - ag.k[0], y = R[i * 3 + 1] - ag.k[1]; Q[i * 3] = ag.k[0] + x * cos(o) - y * sin(o); Q[i * 3 + 1] = ag.k[1] + x * sin(o) + y * cos(o); }
    }
    kemikUygula(Q, m.K);
    m.cene.attributes.position.array.set(Q.subarray(0, m.n * 6)); normal(m, Q, m.cene.attributes.normal.array); m.ic.attributes.position.array.set(Q.subarray(m.n * 6));
    m.cene.attributes.position.needsUpdate = m.cene.attributes.normal.needsUpdate = m.ic.attributes.position.needsUpdate = true;
  }
}

/* ---- çizici ---- */
const KOSE = "varying vec2 v;varying vec3 n;varying float uzak;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);uzak=-q.z;gl_Position=projectionMatrix*q;}";
// kamerada: telefon derinlik ölçüyorsa önünde eşya olan yerler çizilmez
export const DERINLIK = `
#ifdef ODA
uniform sampler2D der;uniform mat4 derM;uniform vec3 derB;varying float uzak;
float onde(){if(derB.z<=0.)return 1.;vec2 s=(derM*vec4(gl_FragCoord.x/derB.x,1.-gl_FragCoord.y/derB.y,0.,1.)).xy;vec2 h=texture2D(der,s).rg*255.;float d=(h.x+h.y*256.)*derB.z;return d<.15?1.:1.-smoothstep(.03,.12,uzak-d-.04);}
#endif`;
const PARCA = DERINLIK + `
uniform sampler2D foto;uniform vec2 olc;uniform vec4 agz,agz2,gizle;uniform vec3 goz[2];uniform float kav,kip,sac,kirp,isik,ucu,egim;varying vec2 v;varying vec3 n;
void main(){
  vec2 p=vec2((v.x-.5)*olc.x,(1.-v.y)*olc.y);vec2 q=v;
  if(ucu>0.&&v.x>gizle.x&&v.x<gizle.z&&v.y>gizle.y+egim*(v.x-gizle.x)&&v.y<gizle.w)discard;
  if(kip>0.){vec2 d=p-agz.xy;float s=dot(d,agz.zw),sq=clamp(s/agz2.z,0.,1.),b=dot(d,vec2(agz.w,-agz.z)*agz2.w)+kav*4.*sq*(1.-sq);bool cene=b>0.&&s>0.&&s<agz2.x&&b<agz2.y;if(kip<1.5?cene:!cene)discard;}
  for(int i=0;i<2;i++){float r=goz[i].z;if(r>0.&&kirp>0.){vec2 e=(p-goz[i].xy)/r;float m=length(e*vec2(.8,1.));if(m<1.&&e.y>1.-2.*kirp)q=v-vec2(0.,(1.15*r+e.y*r*.55)/olc.y);}}
  vec4 c=texture2D(foto,q);float a=texture2D(foto,v).a;
#ifdef ODA
  float o1=onde();if(o1<.99)a*=o1;
#endif
  if(sac<.5?a<.8:(a>=.8||a<.03))discard;
  vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;
  float l=dot(m,normalize(vec3(-.42,.78,.62)));
  vec3 o=c.rgb*(1.+isik*(l-.52))+vec3(.03)*pow(max(0.,m.y),3.);
  gl_FragColor=vec4(clamp(o,0.,1.),sac<.5?1.:a);
}`;
// bir hayvanın çizilen parçaları: gövde, tüy kenarı, ağız açıkken çene ve ağız içi
export class Govde {
  constructor(oda = null) {
    const uni = this.uni = { foto: { value: null }, olc: { value: new T.Vector2() }, agz: { value: new T.Vector4() }, agz2: { value: new T.Vector4() }, gizle: { value: new T.Vector4() }, egim: { value: 0 }, ucu: { value: 0 }, goz: { value: [new T.Vector3(), new T.Vector3()] }, kirp: { value: 0 }, kav: { value: 0 }, isik: { value: .42 }, ...oda };
    const defines = oda ? { ODA: 1 } : {}, mal = (kip, sac) => new T.ShaderMaterial({ defines, uniforms: { ...uni, kip: { value: kip }, sac: { value: sac } }, vertexShader: KOSE, fragmentShader: PARCA, side: T.DoubleSide, transparent: !!sac, depthWrite: !sac });
    const bos = new T.BufferGeometry();
    this.ag = [mal(0, 0), mal(0, 1), mal(2, 0), mal(2, 1)].map((x) => { const q = new T.Mesh(bos, x); q.frustumCulled = false; return q; });
    this.ic = new T.Mesh(bos, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { dil: { value: 1 }, son: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float dil,son;varying vec2 v;void main(){if(v.x>son)discard;vec3 k=mix(vec3(.16,.04,.04),vec3(.36,.11,.1),v.y);vec3 d=vec3(.66,.33,.33);float t=dil*smoothstep(.45,.75,v.y)*smoothstep(.02,.25,v.x)*(1.-smoothstep(.72,.95,v.x));gl_FragColor=vec4(mix(k,d,t),1.);}" })); this.ic.frustumCulled = false;
    this.grup = new T.Group(); this.grup.add(this.ag[0], this.ic, this.ag[2], this.ag[1], this.ag[3]);
  }
  koy(m, foto, kirp = 0) {
    const { W, Y, a, ag, kok } = m, U = this.uni, X = (p) => (p / 100 - .5) * W, V = (p) => (1 - p / 100) * Y;
    U.foto.value = foto; U.olc.value.set(W, Y); U.kirp.value = kirp; U.isik.value = a.isik ?? .42;
    for (let i = 0; i < 2; i++) { const g = a.g && a.g[i]; g ? U.goz.value[i].set(X(g[0]), V(g[1]), g[2] / 100) : U.goz.value[i].set(0, 0, 0); }
    const acik = m.acik > .02;
    if (acik) { U.agz.value.set(ag.k[0], ag.k[1], ag.e1[0], ag.e1[1]); U.agz2.value.set(ag.on ? ag.L : ag.L * 2.2, ag.kal * 2.3, ag.L, ag.on ? 1 : ag.yon); U.kav.value = ag.kav; this.ic.material.uniforms.dil.value = a.dil ?? 1; this.ic.material.uniforms.son.value = a.ic ?? 1; }
    const A = this.ag; A[0].geometry = A[1].geometry = m.geo; A[0].material.uniforms.kip.value = A[1].material.uniforms.kip.value = acik ? 1 : 0;
    A[2].visible = A[3].visible = this.ic.visible = acik; if (acik) { A[2].geometry = A[3].geometry = m.cene; this.ic.geometry = m.ic; }
    // gövdenin tümü: ayak hizasında, orta düzlem çevresinde döner
    const g = this.grup, py = a.don ?? 0; g.position.set(kok.tx, py * Y + kok.ty, 0); g.rotation.set(kok.rx, kok.ry, kok.rz); g.scale.set(1 + kok.s, (1 + kok.s) * (1 + kok.sy), 1 + kok.s);
    for (const c of g.children) c.position.y = -py * Y;
  }
}
export const golgeMal = (oda = null) => new T.ShaderMaterial({ defines: oda ? { ODA: 1 } : {}, transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color("#0c2736") }, a: { value: .4 }, ...oda }, vertexShader: "varying vec2 v;varying float uzak;void main(){v=uv*2.-1.;vec4 q=modelViewMatrix*vec4(position,1.);uzak=-q.z;gl_Position=projectionMatrix*q;}", fragmentShader: DERINLIK + `
uniform vec3 c;uniform float a;varying vec2 v;void main(){float d=length(v),o=1.;
#ifdef ODA
o=onde();
#endif
gl_FragColor=vec4(c,o*a*pow(max(0.,1.-d),1.35));}` });
export class Cizer {
  constructor(tuval, boy, ek = {}) {
    const r = this.r = new T.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true, powerPreference: "low-power", ...ek });
    r.setClearColor(0, 0); r.setPixelRatio(1); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.sortObjects = false; this.boy(boy);
    const s = this.s = new T.Scene(); this.kam = new T.PerspectiveCamera(18, 1, .1, 60);
    this.golge = Array.from({ length: 7 }, () => new T.Mesh(new T.PlaneGeometry(2, 2), golgeMal()));
    this.g = new Govde(); s.add(...this.golge, this.g.grup);
  }
  boy(n) { this.n = n; this.r.setSize(n, n, false); }
  // m: model, foto: three dokusu
  ciz(m, foto, har = null, u = 0, t = 0, agiz = 0, kirp = 0) {
    durus(m, har, u, t, agiz); this.g.koy(m, foto, kirp);
    const { W, Y, a, kok } = m;
    const kam = this.kam, d = .7 / Math.tan(9 * D); kam.position.set(0, Y / 2 + d * .1, d * .995); kam.lookAt(0, Y / 2, 0);
    const q = 1 - min(.6, max(0, kok.ty) * 5), c = cos(kok.ry), si = sin(kok.ry), F = m.ayak, gz = a.golge ?? 1;
    this.golge.forEach((G, i) => {
      const f = i ? F[i - 1] : F.length ? [F.reduce((t, v) => t + v[0], 0) / F.length, F.reduce((t, v) => t + v[1], 0) / F.length * .5 + min(...F.map((v) => v[1])) * .5 - .012, min(.42, max(...F.map((v) => abs(v[0] - F[0][0]) + v[2]), .1)), 0] : null;
      if (!(G.visible = !!f && gz > 0 && !((a.hava || a.su) && i))) return;
      const yuk = i ? .028 + f[2] * .16 : .05 + f[2] * .13; G.position.set(f[0] * c + f[3] * si + kok.tx, a.hava ? -.07 : f[1] + (i ? .006 : 0), -.35); if (a.su && !i) { G.position.set(0, .035, -.5); G.scale.set(W * .66, .1, 1); G.material.uniforms.a.value = .75; G.material.uniforms.c.value.set("#3f92c4"); return; } G.scale.set((i ? f[2] * 1.7 + .02 : f[2] * 1.3) * (.7 + .3 * abs(c)) * q, yuk * q, 1);
      G.material.uniforms.a.value = (a.hava ? .2 : i ? .5 : .3) * q * min(1, gz); G.material.uniforms.c.value.set(a.su ? "#2f7fae" : "#0c2736");
    });
    this.r.render(this.s, kam);
  }
}
export function doku(resim) { const t = new T.Texture(resim); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }
export { T };
