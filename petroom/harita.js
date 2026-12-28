// Odanın yer haritası: zeminin yüksekliği, boş yerler ve engeller. Telefonun ölçtüğü noktalarla dolar; hayvan yolunu buna göre bulur, engel görünce durur.
const { floor, round, min, max, abs, hypot, sqrt, sign, exp, sin, cos, PI } = Math;
export const HUCRE = 0.08;
const MENZIL = 5.2;
// kartalın konacağı eşyalar, sevdiği sırayla
const KONAK = { tv: 1, dolap: 2, koltuk: 3, sirt: 3, kol: 4, masa: 5 };
// eşyanın üst yüzünden konma noktası: geniş yüzeyde öne yakın ama içeride; arka: arka kenara uzaklık (yukarıdan bakınca görüntüdeki üst kenar odur)
function konakYap(t, goz) {
  const ince = t.tur === "tv" || (t.der ?? 0.4) < 0.24,
    s = Math.sin(t.yon),
    c = Math.cos(t.yon),
    on = ince ? 0 : max(0, t.der / 2 - 0.2), // masanın tam kıyısında değil, bir karış içeride
    pay = max(0, (t.en ?? 0) / 2 - 0.24);
  // geniş eşyada bakanın karşısına düşen yer
  const yan = goz && !ince ? max(-pay, min(pay, (goz.x - t.x) * c - (goz.z - t.z) * s)) * 0.6 : 0;
  return { tur: t.tur, tv: t.tur === "tv", x: t.x + s * on + c * yan, z: t.z + c * on - s * yan, y: t.y, yon: t.yon, ince, arka: ince ? 0 : t.der / 2 + on, p: t.p, gor: t.gor };
}
export class Harita {
  constructor({ zemin = null, unutma = 0 } = {}) {
    this.sabit = zemin != null;
    this.zemin = zemin;
    this.unutma = unutma;
    this.H = new Map();
    this.U = new Map(); // yüksek yatay yüzeyler: TV üstü, raf, masa, dolap
    this.yatay = new Map();
    this.say = 0;
    this.bilinen = 0;
    this.surum = 0;
  }
  k(x, z) {
    return (floor(x / HUCRE) + 4096) * 8192 + floor(z / HUCRE) + 4096;
  }
  hucre(x, z) {
    const k = this.k(x, z);
    let h = this.H.get(k);
    if (!h) this.H.set(k, (h = { b: 0, e: 0, y: 0, t: 0, z: 0, d: 0, p: 0, m: 0, o: 0, zem: false }));
    return h;
  }
  /* -- zemin: görülen yatay yüzeylerin en alttaki güçlü kümesi -- */
  yataySay(y, a = 1) {
    const i = round(y / 0.03);
    this.yatay.set(i, (this.yatay.get(i) || 0) + a);
    this.say += a;
    if (this.say > 4000) {
      for (const [j, v] of this.yatay) v < 2 ? this.yatay.delete(j) : this.yatay.set(j, v / 2);
      this.say /= 2;
    }
  }
  // göz o yükseklikteki yüzeye ne dedi: zemin (+) ya da masa, koltuk, yatak (-)
  gozOy(y, a) {
    const O = (this.oy ||= new Map()),
      i = round(y / 0.03);
    O.set(i, max(-40, min(40, (O.get(i) || 0) + a)));
  }
  oyu(i) {
    let t = 0;
    if (this.oy) for (let j = -2; j <= 2; j++) t += this.oy.get(i + j) || 0;
    return t;
  }
  zeminBul(goz) {
    if (this.sabit) return this.zemin;
    const L = [...this.yatay].sort((a, b) => a[0] - b[0]);
    let en = 0;
    const T = L.map(([i]) => {
      let t = 0;
      for (let j = -2; j <= 2; j++) t += this.yatay.get(i + j) || 0;
      en = max(en, t);
      return [i, t];
    });
    for (let q = 0; q < T.length; q++) {
      const [i, t] = T[q],
        y = i * 0.03;
      if (goz - y < (this.altSinir || 0.5) || goz - y > 2.4) continue;
      // gözün masa, koltuk, yatak dediği yüzey zemin olmaz; zemin dediği yüzeye daha az ölçü yeter
      const o = this.oyu(i);
      if (o < -1 || t < (o > 3 ? 8 : max(14, en * 0.16))) continue;
      let e = i,
        et = t;
      for (let r = q; r < T.length && T[r][0] <= i + 4; r++) if (T[r][1] > et) [e, et] = T[r];
      let a = 0,
        s = 0;
      for (let j = -2; j <= 2; j++) {
        const v = this.yatay.get(e + j) || 0;
        a += v;
        s += v * (e + j) * 0.03;
      }
      const yn = s / a;
      this.guven = et;
      this.gozlu = this.oyu(e) > 3;
      this.zemin = this.zemin == null || abs(yn - this.zemin) > 0.1 ? yn : this.zemin + (yn - this.zemin) * 0.12;
      return this.zemin;
    }
    return this.zemin;
  }
  /* -- ölçülen bir nokta: zemindeyse boş, üstündeyse engel -- */
  nokta(x, y, z, u, an = 0) {
    if (this.zemin == null || u > MENZIL) return;
    const h = y - this.zemin;
    if (h < -0.25 - u * 0.05) return;
    // tanınan kişi yürüyüp gider: ölçülen gövdesi kalıcı engel yazılmaz, yeri ayrı katmanda izlenir
    if (h > 0.06 && this.kisi?.some((k) => hypot(k.x - x, k.z - z) < k.en / 2 + 0.2)) return;
    const c = this.hucre(x, z);
    this.eski(c, an);
    if (h < 0.045 + 0.02 * u) {
      c.b = min(12, c.b + 1);
      c.e = max(0, c.e - 0.5);
    } else if (h > 0.06 + 0.028 * u) {
      if (h < 1.9) {
        c.e = min(14, c.e + (u < 1.5 ? 1.2 : 1));
        c.y = max(c.y * 0.98, h);
      }
    }
    this.surum++;
  }
  /* -- yüksek yüzeyler: hayvan televizyonun, rafın, masanın üstüne konabilir -- */
  // ölçülen yatay nokta (y dünya yüksekliği)
  ustSay(x, y, z, a = 1) {
    if (this.zemin == null) return;
    const h = y - this.zemin;
    if (h < 0.3 || h > 2.3) return;
    const k = this.k(x, z);
    let L = this.U.get(k);
    if (!L) this.U.set(k, (L = []));
    let e = L.find((q) => abs(q.y - h) < 0.05);
    if (!e) {
      if (L.length > 3) L.splice(L.indexOf(L.reduce((p, q) => (q.n < p.n ? q : p))), 1);
      L.push((e = { y: h, n: 0, x, z }));
    }
    const s = min(0.5, a / (e.n + a));
    e.n = min(20, e.n + a);
    e.y += (h - e.y) * s;
    e.x += (x - e.x) * s;
    e.z += (z - e.z) * s;
    this.ustSurum = (this.ustSurum || 0) + 1;
  }
  // bu hücrede y yüksekliğinde yüzey var mı
  ustVar(x, z, y, n = 1.5) {
    const e = this.U.get(this.k(x, z))?.find((q) => abs(q.y - y) < 0.05);
    return e && e.n >= n ? e : null;
  }
  // konulacak yerler, en iyisi başta: {x, z, y (zeminden), yon (odaya bakan yön), ince (TV gibi dar kenar)}
  // goz: bakan kişi {x,z}; r: hayvanın yarı genişliği; en: kaç aday
  yuksekler(goz, { r = 0.14, alt = 0.4, ust = 2.2, en = 4, ince = true } = {}) {
    const A = [],
      H8 = HUCRE;
    for (const L of this.U.values())
      for (const e of L) {
        if (e.n < 2 || e.y < alt || e.y > ust) continue;
        const u = hypot(e.x - goz.x, e.z - goz.z);
        if (u < 0.7 || u > 4.6) continue;
        // kenar doğrultusu: aynı yükseklikteki komşuların en uzun dizisi
        let iyi = null;
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 8,
            dx = sin(a),
            dz = cos(a);
          let n = 0,
            m = 0;
          for (const s of [1, -1])
            for (let j = 1; j <= 4; j++) {
              let v = 0;
              for (const o of [0, -0.045, 0.045]) if (this.ustVar(e.x + dx * j * s * H8 + dz * o, e.z + dz * j * s * H8 - dx * o, e.y, 1)) v = 1;
              if (!v && j > 1) break;
              if (v) s > 0 ? n++ : m++;
            }
          const t = min(n, 3) + min(m, 3) - (n && m ? 0 : 1.5);
          if (!iyi || t > iyi.t) iyi = { t, dx, dz, n, m };
        }
        if (iyi.t < 2 || !iyi.n || !iyi.m) continue;
        // odaya bakan yön kenara diktir
        let nx = iyi.dz,
          nz = -iyi.dx;
        if (nx * (goz.x - e.x) + nz * (goz.z - e.z) < 0) ((nx = -nx), (nz = -nz));
        let derin = 0;
        for (let j = 1; j <= 4; j++) if (this.ustVar(e.x - nx * j * H8, e.z - nz * j * H8, e.y, 1)) derin++;
        let onde = 0;
        for (let j = 1; j <= 4; j++) if (this.ustVar(e.x + nx * j * H8, e.z + nz * j * H8, e.y, 1)) onde++;
        const dar = derin + onde < 2;
        if (dar && !ince) continue;
        // üstü ve önü boş olmalı
        let kapali = false;
        for (let q = -2; q <= 2 && !kapali; q++)
          for (let j = 0; j <= 4; j++) {
            const x = e.x + nx * j * H8 + nz * q * H8,
              z = e.z + nz * j * H8 - nx * q * H8;
            if (this.U.get(this.k(x, z))?.some((p) => p.n > 2 && p.y > e.y + 0.12 && p.y < e.y + 0.7)) kapali = true;
            const c = this.H.get(this.k(x, z));
            if (c && c.e >= 3 && c.y > e.y + 0.14 && (j > 1 || abs(q) < 2)) kapali = true;
          }
        if (kapali) continue;
        const p =
          (dar ? 1.2 : 0) + // televizyon gibi ince kenar en sevdiği yer
          iyi.t * 0.25 +
          min(1, e.n / 8) -
          abs(u - 2.2) * 0.35 -
          (e.y < 0.7 ? (0.7 - e.y) * 2.4 : e.y > 1.7 ? (e.y - 1.7) * 2 : 0) -
          onde * 0.35;
        A.push({ x: e.x, z: e.z, y: e.y, yon: Math.atan2(nx, nz), ince: dar, p });
      }
    A.sort((a, b) => b.p - a.p);
    const S = [];
    for (const a of A) {
      if (S.length >= en) break;
      if (S.every((b) => hypot(a.x - b.x, a.z - b.z) > 0.45 || abs(a.y - b.y) > 0.2)) S.push(a);
    }
    for (const a of S) this.ustOrta(a);
    return S;
  }
  // uzak kenar ölçüsü ışın boyunca birkaç santim oynar: yer ve yükseklik, çevredeki bütün ölçülerin ortasıdır. İnce kenar (televizyon) önünden ölçülür, ortası biraz arkadadır
  ustOrta(a) {
    const nx = sin(a.yon),
      nz = cos(a.yon);
    let n = 0,
      y = 0,
      o = 0;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        for (const e of this.U.get(this.k(a.x + i * HUCRE, a.z + j * HUCRE)) || []) {
          const u = (e.x - a.x) * nx + (e.z - a.z) * nz;
          if (e.n < 1 || abs(e.y - a.y) > 0.06 || abs(u) > 0.22 || abs((e.x - a.x) * nz - (e.z - a.z) * nx) > 0.2) continue;
          n += e.n;
          y += e.n * e.y;
          o += e.n * u;
        }
    if (n < 3) return;
    a.y = y / n;
    if (!a.ince) return;
    o = o / n - 0.02;
    a.x += nx * o;
    a.z += nz * o;
  }
  // yüksekliği bilinmek istenen yerler: görülen engellerin üstü (yukarıdan aşağı yoklanır)
  ustAday(goz, n = 3) {
    const L = [...this.H.entries()];
    const S = [];
    for (let i = 0; i < 60 && S.length < n && L.length; i++) {
      const [k, c] = L[floor(Math.random() * L.length)];
      if (c.e < 3 || c.y < 0.3 || (c.us || 0) > 5) continue;
      const x = (floor(k / 8192) - 4096 + 0.15 + 0.7 * Math.random()) * HUCRE,
        z = ((k % 8192) - 4096 + 0.15 + 0.7 * Math.random()) * HUCRE;
      if (hypot(x - goz.x, z - goz.z) > 4.4) continue;
      c.us = (c.us || 0) + 1;
      S.push([x, z]);
    }
    return S;
  }
  engelKoy(x, z, a = 3, y = 0.5, an = 0) {
    const c = this.hucre(x, z);
    this.eski(c, an);
    c.e = min(14, c.e + a);
    c.y = max(c.y, y);
  }
  bosKoy(x, z, a = 1, an = 0) {
    const c = this.hucre(x, z);
    this.eski(c, an);
    c.b = min(12, c.b + a);
    c.g = min(c.b, (c.g || 0) + a); // gözden gelen pay: tanınan eşyanın altını ancak ölçü boş sayabilir
    c.e = max(0, c.e - a * 0.7);
  }
  eski(c, an) {
    if (this.unutma && an > c.t) {
      const s = exp(-(an - c.t) / this.unutma);
      c.b *= s;
      c.g = (c.g || 0) * s;
      c.e *= s;
    }
    c.t = an;
  }
  /* -- odanın anlamlı hafızası: gözün her bakışı hücreye oy verir, bakışlar birikir, tek karelik yanılma yer değiştirmez --
     z: burası zemin; d: o hücreye giden bakış ışını eşyaya ya da duvara çarptı (hücre onun altında ya da arkasında); p: bir şeyin dibi tam burada.
     a: oyun ağırlığı (gözün güveni x yakınlık, diklik). Eski oylar hücreye yeniden bakıldıkça söner */
  gozOyla(x, z, ne, a, an, y = 0) {
    const c = this.hucre(x, z),
      f = exp(-max(0, an - c.o) / (this.sabit ? 14 : 40));
    c.o = an;
    c.z *= f;
    c.d *= f;
    c.p *= f;
    c.m *= f;
    if (ne === 1) {
      c.z = min(9, c.z + 1.25 * a);
      c.p = max(0, c.p - 0.8 * a);
      c.m = max(0, c.m - 0.3 * a);
    } else if (ne === 2) c.d = min(9, c.d + 1.25 * a);
    else if (ne === 4) {
      c.d = min(9, c.d + 2.5 * a);
      c.m = min(3, c.m + 1.5 * a);
    }
    else {
      c.p = min(10, c.p + 2.2 * a);
      c.y = max(c.y * 0.98, y);
    }
    // bir kez zemin olan yer, karşı oylar iyice çoğalmadan zeminlikten çıkmaz (sınırda titremez)
    c.zem = c.z > 0.8 && c.d <= c.z * (c.zem ? 0.8 : 0.5);
  }
  /* -- tanınan eşyalar (nesne.js): ayak izleri ayrı katmanda durur, liste değişince baştan yazılır -- */
  nesneKoy(L) {
    const N = new Map();
    for (const o of L) {
      const s = sin(o.yon),
        c = cos(o.yon),
        R = hypot(o.en, o.der) / 2 + HUCRE;
      for (let x = (floor((o.x - R) / HUCRE) + 0.5) * HUCRE; x <= o.x + R; x += HUCRE)
        for (let z = (floor((o.z - R) / HUCRE) + 0.5) * HUCRE; z <= o.z + R; z += HUCRE) {
          const dx = x - o.x,
            dz = z - o.z;
          if (o.yuv ? hypot(dx, dz) > o.en / 2 : abs(dx * c - dz * s) > o.en / 2 || abs(dx * s + dz * c) > o.der / 2) continue;
          const k = this.k(x, z),
            e = N.get(k);
          if (!e || e.y < o.boy) N.set(k, { y: o.boy, oynar: !!o.oynar, koltuk: o.ad === "couch" });
        }
    }
    this.N = N.size ? N : null;
    this.kisi = L.filter((o) => o.oynar);
    this.surum++;
  }
  // f içinde kişiler engel sayılmaz: çocuk yanından geçince mama kabı kaçmaz
  yalnizEsya(f) {
    this.kisisiz = true;
    try {
      return f();
    } finally {
      this.kisisiz = false;
    }
  }
  // konulacak gerçek yerler, sırasıyla: televizyon, dolap, koltuğun sırtı, masa; sonra adı bilinmeyen ölçülmüş yüzeyler.
  // L: ölçülen yüzeyler; U: tanınan eşyaların üstü (nesne.js ustler; yoksa tvL) {tur, x, z (üst yüzün ortası), y, yon, en, der, p}; goz: bakan kişi
  konaklar(L, U = null, goz = null) {
    const A = (U || []).filter((t) => KONAK[t.tur] && t.y > 0.25 && t.y < 2.3).map((t) => konakYap(t, goz));
    for (const t of (!U && this.tvL) || [])
      if (A.every((a) => a.tur !== "tv" || hypot(a.x - t.x, a.z - t.z) > 0.5)) A.push(konakYap({ ...t, tur: "tv", p: 1 }, goz));
    for (const a of A) {
      // üstü ölçüldüyse yükseklik ölçüden alınır, görüntüden ince ayar gerekmez
      const e = L.find((q) => hypot(q.x - a.x, q.z - a.z) < 0.4 && abs(q.y - a.y) < 0.25 && (a.tur !== "tv" || q.ince));
      if (e) Object.assign(a, { x: e.x, z: e.z, y: e.y, yon: e.yon, ince: e.ince, olcu: 1 });
      else {
        // kenarı bütün çıkmasa da oradaki üst ölçüldüyse yüksekliği odur; televizyonun yeri de gözle birkaç santim öne çıkar, ölçüye çekilir
        const h = this.ustYuk(a.x, a.z, a.y);
        if (h != null) {
          a.y = h;
          a.olcu = 1;
          if (a.tur === "tv") this.ustOrta(Object.assign(a, { ince: true }));
        }
      }
    }
    A.sort((a, b) => KONAK[a.tur] - KONAK[b.tur] || (b.p ?? 0) - (a.p ?? 0));
    return [...A, ...L.filter((q) => A.every((t) => hypot(t.x - q.x, t.z - q.z) > 0.3)).map((q) => ({ ...q, olcu: 1 }))];
  }
  // o yerin çevresinde en çok ölçülen üst yüksekliği (y'ye 20 cm'den yakın) | null
  ustYuk(x, z, y) {
    const L = [];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const e of this.U.get(this.k(x + i * HUCRE, z + j * HUCRE)) || []) if (e.n >= 2 && abs(e.y - y) < 0.2) L.push(e);
    let iyi = null;
    for (const a of L) {
      let n = 0,
        t = 0;
      for (const b of L) if (abs(b.y - a.y) < 0.035) ((n += b.n), (t += b.n * b.y));
      if (!iyi || n > iyi.n) iyi = { n, y: t / n };
    }
    return iyi && iyi.n >= 8 ? iyi.y : null;
  }
  // 1 engel, 0 boş, .5 bilinmiyor
  bak(x, z, alt = 0) {
    const k = this.k(x, z),
      c = this.H.get(k),
      n = this.N?.get(k);
    // tanınan eşya: ölçen telefonun açıkça boş gördüğü yer dışında engeldir
    if (n && n.y > alt && !(this.parmak && !n.oynar && hypot(x - this.parmak[0], z - this.parmak[1]) < 0.9) && !(n.koltuk && this.gorduk(x, z)) && !(n.oynar && this.kisisiz) && (n.oynar || this.sabit || !c || c.b - (c.g || 0) < 4 || c.e > 1)) return 1;
    if (!c) return 0.5;
    return this.neC(c, alt);
  }
  // cam masanın üstü mü: göz bir kez masanın çevresi içinde gördüyse birkaç "zemin" bakışı bunu silmez
  masada(x, z) {
    return (this.H.get(this.k(x, z))?.m || 0) > 0.6;
  }
  // koltuğun altı görünmez: ayak izi kaba ölçülür, gözün üst üste açıkça zemin gördüğü yere taşıyorsa orası boştur
  gorduk(x, z) {
    const c = this.H.get(this.k(x, z));
    return !!c && c.zem && c.z > 2 && c.d < c.z * 0.25 && !(c.m > 0.2) && this.neC(c) === 0;
  }
  // hücrenin hâli: ölçülen noktalar (b, e) ile gözün hafızası (z, p) birlikte
  neC(c, alt = 0) {
    const e = c.e + c.p,
      b = c.b + c.z;
    if (e >= 3 && e > b * 0.6 && c.y > alt) return 1;
    return b >= 1.5 && ((c.zem && !(c.m > 0.6)) || c.b >= 1.5) ? 0 : 0.5;
  }
  // yarıçapı r olan ayak izi buraya sığar mı
  kapali(x, z, r, alt = 0) {
    const n = Math.ceil(r / HUCRE);
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const a = i * HUCRE,
          b = j * HUCRE;
        if (a * a + b * b <= r * r && this.bak(x + a, z + b, alt) === 1) return true;
      }
    return false;
  }
  // buranın zemini gerçekten görüldü mü: dairenin pay kadarı boş görülmüş, hiçbiri dolu değil
  acik(x, z, r, pay = 0.85) {
    const n = Math.ceil(r / HUCRE);
    let t = 0,
      b = 0;
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const p = i * HUCRE,
          q = j * HUCRE;
        if (p * p + q * q > r * r) continue;
        const v = this.bak(x + p, z + q);
        if (v === 1) return false;
        t++;
        if (!v) b++;
      }
    return b >= t * pay;
  }
  // hiç görülmemiş ve görülen zemine uzak yer: orada ne olduğu bilinmez, hayvan girmez (harita yeterince dolunca)
  karanlik(x, z) {
    if (this.surum !== this.olgunS && this.surum - (this.olgunS || -9e9) > 400) {
      this.olgunS = this.surum;
      let n = 0;
      for (const c of this.H.values()) if (this.neC(c) === 0) n++;
      this.olgun = n > 90;
    }
    if (!this.olgun) return false;
    for (let i = 0; i < 8; i++) if (this.bak(x + 0.3 * sin(i * 0.785), z + 0.3 * cos(i * 0.785)) === 0) return false;
    return true;
  }
  // en yakın sığan yer (bilinen boş yer önce gelir)
  enYakin(x, z, r, en = 1.8, kosul = null, alt = 0) {
    let iyi = null;
    const n = Math.ceil(en / 0.12);
    for (let q = 0; q <= n; q++) {
      const R = q * 0.12,
        m = max(1, round((R * 2 * Math.PI) / 0.16));
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 2 * Math.PI + q,
          X = x + sin(a) * R,
          Z = z + cos(a) * R;
        if (this.kapali(X, Z, r, alt) || (this.bak(X, Z) === 0.5 && this.karanlik(X, Z)) || (kosul && !kosul(X, Z))) continue;
        const p = R + (this.bak(X, Z, alt) === 0.5 ? 0.35 : 0);
        if (!iyi || p < iyi.p) iyi = { x: X, z: Z, p };
      }
      if (iyi && iyi.p <= R) break;
    }
    return iyi;
  }
  // görülmüş boş yerlerden gelişigüzel biri
  bosYer(x, z, r, a, b) {
    for (let i = 0; i < 40; i++) {
      const q = Math.random() * 2 * Math.PI,
        u = a + Math.random() * (b - a),
        X = x + sin(q) * u,
        Z = z + cos(q) * u;
      if (this.bak(X, Z) === 0 && !this.kapali(X, Z, r)) return [X, Z];
    }
    return null;
  }
  duzMu(ax, az, bx, bz, r, alt = 0) {
    const L = hypot(bx - ax, bz - az),
      n = Math.ceil(L / (HUCRE * 0.9));
    for (let i = 1; i <= n; i++) if (this.kapali(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, r, alt)) return false;
    return true;
  }
  /* -- yol: engellerin çevresinden dolaşan kısa yol; ek: {x,z,r} eşyalar. ulaşılamazsa en yakın yere kadar gider -- */
  yol(ax, az, bx, bz, r, ek = [], alt = 0) {
    const A = 0.12,
      i0 = round(ax / A),
      j0 = round(az / A),
      i1 = round(bx / A),
      j1 = round(bz / A),
      tek = (i, j) => (i + 2048) * 4096 + j + 2048,
      KP = new Map(),
      dolu = (i, j) => {
        const k = tek(i, j);
        let v = KP.get(k);
        if (v === undefined) {
          const x = i * A,
            z = j * A;
          v = this.kapali(x, z, r, alt) || ek.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < e.r * e.r) ? 1 : 0;
          if (!v && this.bak(x, z) === 0.5) v = this.karanlik(x, z) ? 1 : -1;
          KP.set(k, v);
        }
        return v === 1 ? 1e9 : v === -1 ? 1.9 : 1;
      };
    const basDolu = dolu(i0, j0) > 1e8,
      G = new Map([[tek(i0, j0), 0]]),
      G0 = new Map(),
      Q = [[hypot(i1 - i0, j1 - j0), i0, j0]],
      kapan = new Set();
    let iyi = [1e9, i0, j0],
      n = 0;
    const it = (e) => {
        Q.push(e);
        let c = Q.length - 1;
        while (c) {
          const p = (c - 1) >> 1;
          if (Q[p][0] <= Q[c][0]) break;
          [Q[p], Q[c]] = [Q[c], Q[p]];
          c = p;
        }
      },
      al = () => {
        const b = Q[0],
          s = Q.pop();
        if (Q.length) {
          Q[0] = s;
          let c = 0;
          for (;;) {
            let m = 2 * c + 1;
            if (m >= Q.length) break;
            if (m + 1 < Q.length && Q[m + 1][0] < Q[m][0]) m++;
            if (Q[c][0] <= Q[m][0]) break;
            [Q[m], Q[c]] = [Q[c], Q[m]];
            c = m;
          }
        }
        return b;
      };
    while (Q.length && n++ < 5200) {
      const [, i, j] = al(),
        k = tek(i, j);
      if (kapan.has(k)) continue;
      kapan.add(k);
      const h = hypot(i1 - i, j1 - j);
      if (h < iyi[0]) iyi = [h, i, j];
      if (h < 0.5) break;
      const g = G.get(k);
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          if (!a && !b) continue;
          const x = i + a,
            z = j + b,
            c = dolu(x, z);
          if (c > 1e8 && !(basDolu && g < 7)) continue;
          if (a && b && !basDolu && (dolu(i + a, j) > 1e8 || dolu(i, j + b) > 1e8)) continue;
          const y = g + hypot(a, b) * (c > 1e8 ? 6 : c),
            t = tek(x, z);
          if (y < (G.get(t) ?? 1e9)) {
            G.set(t, y);
            G0.set(t, [i, j]);
            it([y + hypot(i1 - x, j1 - z), x, z]);
          }
        }
    }
    const P = [];
    let c = [iyi[1], iyi[2]];
    while (c) {
      P.push([c[0] * A, c[1] * A]);
      c = G0.get(tek(c[0], c[1]));
      if (P.length > 400) break;
    }
    P.reverse();
    const vardi = iyi[0] * A < 0.14;
    if (vardi && P.length) P[P.length - 1] = [bx, bz];
    if (P.length) P[0] = [ax, az];
    // gereksiz köşeler atılır
    const temiz = (p, q) =>
        this.duzMu(p[0], p[1], q[0], q[1], r, alt) &&
        !ek.some((e) => {
          const dx = q[0] - p[0],
            dz = q[1] - p[1],
            L = dx * dx + dz * dz || 1e-9,
            t = min(1, max(0, ((e.x - p[0]) * dx + (e.z - p[1]) * dz) / L));
          return (p[0] + dx * t - e.x) ** 2 + (p[1] + dz * t - e.z) ** 2 < e.r * e.r * 0.98;
        }),
      S = [P[0] || [ax, az]];
    let i = 0;
    while (i < P.length - 1) {
      let m = P.length - 1;
      while (m > i + 1 && !temiz(P[i], P[m])) m--;
      S.push(P[m]);
      i = m;
    }
    return { yol: S.slice(1), vardi };
  }
}

/* ---- ölçemeyen telefonda zemini görüntüden bulma ----
   px: küçük RGBA kare (w x h); isin(u, v): o noktadan bakış yönü {x,y,z}; goz: kamera yeri; tohum: zeminde olduğu bilinen nokta (0..1) */
export function zeminGor(px, w, h, tohum, model) {
  const n = w * h,
    R = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = px[i * 4],
      g = px[i * 4 + 1],
      b = px[i * 4 + 2],
      t = r + g + b + 30;
    R[i * 3] = (r + g + b) / 3;
    R[i * 3 + 1] = (255 * (r - g)) / t;
    R[i * 3 + 2] = (255 * (g - b)) / t;
  }
  const sx = min(w - 3, max(2, round(tohum[0] * w))),
    sy = min(h - 3, max(2, round(tohum[1] * h))),
    O = [];
  for (let y = -3; y <= 3; y++)
    for (let x = -4; x <= 4; x++) {
      const X = sx + x,
        Y = sy + y;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const i = (Y * w + X) * 3;
      O.push([R[i], R[i + 1], R[i + 2]]);
    }
  O.sort((a, b) => a[0] - b[0]);
  const ort = O.slice(floor(O.length * 0.15), Math.ceil(O.length * 0.85));
  let m = [0, 0, 0],
    s = [0, 0, 0];
  for (const o of ort) for (let k = 0; k < 3; k++) m[k] += o[k] / ort.length;
  for (const o of ort) for (let k = 0; k < 3; k++) s[k] += (o[k] - m[k]) ** 2 / ort.length;
  s = s.map(sqrt);
  if (model) {
    const f = abs(m[0] - model.m[0]) < 45 && hypot(m[1] - model.m[1], m[2] - model.m[2]) < 14 ? 0.25 : 0;
    for (let k = 0; k < 3; k++) {
      model.m[k] += (m[k] - model.m[k]) * f;
      model.s[k] += (s[k] - model.s[k]) * f;
    }
    m = model.m;
    s = model.s;
  } else model = { m, s };
  const TL = 24 + 1.6 * s[0],
    TC = 6 + 1.6 * hypot(s[1], s[2]),
    K = new Uint8Array(n),
    uy = (i) => {
      const l = R[i * 3] - m[0],
        c = hypot(R[i * 3 + 1] - m[1], R[i * 3 + 2] - m[2]);
      return (l > 0 ? l / (TL * 1.25) : -l / (TL * 1.5)) ** 2 + (c / TC) ** 2 < 1;
    };
  // tohumdan yayılır: renk uyar ve komşusundan sert ayrılmazsa zemindir
  const Q = [];
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++) {
      const i = (sy + y) * w + sx + x;
      if (i >= 0 && i < n && uy(i) && !K[i]) {
        K[i] = 1;
        Q.push(i);
      }
    }
  const GE = 16 + 1.2 * s[0];
  while (Q.length) {
    const i = Q.pop(),
      x = i % w;
    for (const [j, u] of [
      [i - 1, x > 0],
      [i + 1, x < w - 1],
      [i - w, i >= w],
      [i + w, i < n - w],
    ])
      if (u && !K[j] && uy(j) && abs(R[j * 3] - R[i * 3]) < GE) {
        K[j] = 1;
        Q.push(j);
      }
  }
  // tek noktalık delikler kapanır
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!K[i] && K[i - 1] + K[i + 1] + K[i - w] + K[i + w] >= 3) K[i] = 2;
    }
  let say = 0;
  for (const v of K) if (v) say++;
  return { K, w, h, model, oran: say / n };
}
// maskeyi yere serer: zemin noktaları boş, zeminin bittiği yer engeldir
export function zeminSer(g, harita, isin, goz, an) {
  const { K, w, h } = g,
    yer = (x, y) => {
      const d = isin((x + 0.5) / w, (y + 0.5) / h);
      if (d.y > -0.06) return null;
      const t = (harita.zemin - goz.y) / d.y,
        X = goz.x + d.x * t,
        Z = goz.z + d.z * t,
        u = hypot(d.x * t, d.z * t);
      return u > 4.2 ? null : [X, Z, u, (d.x * t) / u, (d.z * t) / u];
    };
  for (let x = 1; x < w - 1; x += 1) {
    let once = false;
    for (let y = h - 1; y >= 0; y--) {
      const v = K[y * w + x],
        p = v || once ? yer(x, y) : null;
      if (v) {
        if (p) harita.bosKoy(p[0], p[1], 0.7, an);
        once = true;
      } else if (once) {
        let kalin = 0;
        for (let q = 1; q <= 3; q++) if (y - q >= 0 && !K[(y - q) * w + x]) kalin++;
        if (p && kalin >= 2) {
          for (const e of [0.02, 0.1, 0.18]) harita.engelKoy(p[0] + p[3] * e, p[1] + p[4] * e, 1.3, 0.6, an);
        }
        once = false;
        if (kalin >= 2) break;
      }
    }
  }
}
// karenin yalnız alt parçasına (y0'dan aşağı) yakından bakılmış etiketleri bütün kareye yayar
export function kesitAc({ S, G, A, w, h }, y0) {
  const s = new Uint8Array(w * h),
    m = A && new Uint8Array(w * h),
    g = new Uint8Array(w * h);
  for (let y = Math.ceil(y0 * h); y < h; y++) {
    const i = min(h - 1, floor((((y + 0.5) / h - y0) / (1 - y0)) * h)) * w;
    s.set(S.subarray(i, i + w), y * w);
    g.set(G.subarray(i, i + w), y * w);
    m?.set(A.subarray(i, i + w), y * w);
  }
  return { S: s, G: g, A: m, w, h, y0 };
}
/* ---- odayı gören gözün (oda.js) etiketlerinden zemin ----
   M: 1 zemin, 2 zemin olmayan (duvar, eşya), 0 emin değil. Tek tük lekeler silinir, küçük zemin adaları zemin sayılmaz */
export function gozTemizle({ S, G, w, h }, isin) {
  const n = w * h,
    M = new Uint8Array(n),
    O = new Uint8Array(n);
  for (let i = 0; i < n; i++) O[i] = S[i] === 1 ? (G[i] > 120 ? 1 : 0) : G[i] > 90 ? 2 : 0;
  // komşularının çoğuna uyar
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let bir = 0,
        iki = 0,
        t = 0;
      for (let Y = max(0, y - 1); Y <= min(h - 1, y + 1); Y++)
        for (let X = max(0, x - 1); X <= min(w - 1, x + 1); X++, t++) {
          const o = O[Y * w + X];
          if (o === 1) bir++;
          else if (o === 2) iki++;
        }
      const i = y * w + x;
      M[i] = bir * 2 > t ? 1 : iki * 2 > t ? 2 : O[i];
      if (M[i] === 1 && isin && isin((x + 0.5) / w, (y + 0.5) / h).y > -0.05) M[i] = 0; // ufkun üstünde zemin olmaz
    }
  const K = new Uint8Array(n),
    en = n * 0.012;
  for (let i = 0; i < n; i++) {
    if (K[i] || M[i] !== 1) continue;
    const L = [i];
    K[i] = 1;
    for (let q = 0; q < L.length; q++) {
      const j = L[q],
        x = j % w;
      if (x > 0 && !K[j - 1] && M[j - 1] === 1) ((K[j - 1] = 1), L.push(j - 1));
      if (x < w - 1 && !K[j + 1] && M[j + 1] === 1) ((K[j + 1] = 1), L.push(j + 1));
      if (j >= w && !K[j - w] && M[j - w] === 1) ((K[j - w] = 1), L.push(j - w));
      if (j < n - w && !K[j + w] && M[j + w] === 1) ((K[j + w] = 1), L.push(j + w));
    }
    if (L.length < en) for (const j of L) M[j] = 0;
  }
  let say = 0,
    alt = 0;
  for (let i = 0; i < n; i++) if (M[i] === 1) (say++, i >= n / 3 && alt++);
  return { M, w, h, oran: say / n, alt: alt / n };
}
const DIP = [0.5, 0, 2.2, 0.8, 0.6, 0.9, 0.75, 1.6, 1, 0, 0, 0.8]; // sınıfa göre engelin boyu (kişi ve hayvan kalıcı yazılmaz)
// etiketleri yere serer: her hücreye giden bakış ışını neye çarptıysa o oy yazılır (gozOyla); zeminin bittiği yerdeki eşya ya da duvar dibi engeldir
export function gozSer(g, harita, an, a = 1) {
  const { M, S, G, A, w, h, goz } = g,
    Z = harita.zemin,
    E = new Map(),
    dik = goz.y - Z,
    // yakın ve dik bakış daha değerli
    deger = (u) => min(1, 0.15 + (1.2 * dik) / hypot(u, dik)) * a,
    guv = (i) => (G ? G[i] / 255 : 1);
  if (!(dik > 0.3)) return 0;
  for (let x = 0; x < w; x++)
    for (let y = h - 2; y > 0; y--) {
      const i = y * w + x;
      if (M[i] === 1 || M[i + w] !== 1 || M[i - w] === 1) continue;
      if (A?.[i]) continue; // masanın iki ayağının arası: orada duran bir şey yok, yalnız oraya girilmez
      let c = 0,
        kati = 0,
        gv = 0;
      for (let k = 0; k < 4 && y - k >= 0; k++) {
        const j = i - k * w;
        if (M[j] !== 2) continue;
        if (!kati) c = S[j];
        gv = max(gv, guv(j));
        kati++;
      }
      if (kati < 2 || !DIP[c]) continue;
      const d = g.isin((x + 0.5) / w, (y + 1) / h);
      if (d.y > -0.05) continue;
      const t = -dik / d.y,
        H = hypot(d.x, d.z),
        u = H * t;
      if (u > 4.6) continue;
      for (const e of [0.03, 0.1, 0.18]) {
        const X = goz.x + (d.x / H) * (u + e),
          Y = goz.z + (d.z / H) * (u + e),
          j = harita.k(X, Y),
          o = gv * deger(u);
        if (!(E.get(j)?.[3] > o)) E.set(j, [X, Y, DIP[c], o]);
      }
    }
  for (const [x, z, y, o] of E.values()) harita.gozOyla(x, z, 3, o, an, y);
  // karenin gördüğü hücreler
  let n = 0;
  const N = Math.ceil(4.6 / HUCRE),
    i0 = floor(goz.x / HUCRE),
    j0 = floor(goz.z / HUCRE),
    o = g.isin(0.5, 0.5),
    oh = hypot(o.x, o.z);
  for (let i = -N; i <= N; i++)
    for (let j = -N; j <= N; j++) {
      const x = (i0 + i + 0.5) * HUCRE,
        z = (j0 + j + 0.5) * HUCRE,
        dx = x - goz.x,
        dz = z - goz.z,
        u = hypot(dx, dz);
      if (u > 4.6 || (oh > 0.5 && u > 1 && dx * o.x + dz * o.z < 0)) continue;
      const q = g.ekran(dx, -dik, dz);
      if (!q || q[0] < 0 || q[0] >= 1 || q[1] < (g.y0 || 0) || q[1] >= 1) continue;
      const k = floor(q[1] * h) * w + floor(q[0] * w),
        m = M[k] || (S[k] !== 1 ? 2 : 0); // ne olduğu belirsiz ama zemin değil: yine karşı oydur (güveni kadar)
      if (!m || E.has(harita.k(x, z))) continue;
      harita.gozOyla(x, z, m === 2 && A?.[k] ? 4 : m, guv(k) * deger(u), an);
      if (m === 1) n++;
    }
  harita.surum += n + E.size;
  return n;
}
/* ---- bakış yönlerinin hafızası: kişi yerinde dururken aynı yöne düşen etiketler birleşir ----
   masa bir karede görünüp öbüründe kaybolmaz, üst kenarı oynamaz. Kişi yürüdükçe (uzaklık değişir) ve zaman geçtikçe eski söner.
   isle(goru) -> birleşik {S, G}; goru değişmez */
const YB = 1 / 0.014, // bir kutu 0.8 derece
  YE = 449,
  YD = 172;
export class Yonler {
  constructor({ omur = 7, yol = 0.3 } = {}) {
    this.omur = omur;
    this.yol = yol;
    this.V = new Float32Array(YE * YD * 12);
    this.T = new Float32Array(YE * YD).fill(-99);
    this.as = 0; // aşınma: geçen süre ve yürünen yol
  }
  isle({ S, G, w, h, isin, goz, an }) {
    const { V, T } = this,
      n = w * h,
      s = new Uint8Array(n),
      g = new Uint8Array(n);
    if (this.son) this.as += max(0, an - this.son.an || 0) / this.omur + hypot(goz.x - this.son.x, goz.y - this.son.y, goz.z - this.son.z) / this.yol;
    this.son = { an, x: goz.x, y: goz.y, z: goz.z };
    const K = new Int32Array(n),
      B = new Uint8Array(YE * YD);
    for (let i = 0; i < n; i++) {
      const d = isin(((i % w) + 0.5) / w, (floor(i / w) + 0.5) / h),
        a = min(YE - 1, floor((Math.atan2(d.x, d.z) + PI) * YB)),
        b = min(YD - 1, floor((Math.asin(max(-1, min(1, d.y))) + PI / 2) * YB)),
        k = b * YE + a,
        f = exp(T[k] - this.as);
      K[i] = k;
      let e = S[i],
        m = 0,
        t = 0;
      for (let c = 0; c < 12; c++) {
        const v = V[k * 12 + c] * (B[k] ? 1 : f) * 0.8 + (c === S[i] ? G[i] / 255 : 0);
        t += v;
        if (v > m) ((m = v), (e = c));
      }
      s[i] = e;
      g[i] = round(((e === S[i] ? G[i] : 170) * m) / (t || 1));
      if (!B[k]) {
        // ilk kez: eskisi söner, toplamı sınırlı kalır (oda değişirse iki üç bakışta uyar)
        let q = 0;
        for (let c = 0; c < 12; c++) q += V[k * 12 + c] *= f;
        if (q > 1.6) for (let c = 0; c < 12; c++) V[k * 12 + c] *= 1.6 / q;
        T[k] = this.as;
        B[k] = 1;
      }
    }
    B.fill(0);
    for (let i = 0; i < n; i++) if (!B[K[i]]) ((B[K[i]] = 1), (V[K[i] * 12 + S[i]] += G[i] / 255));
    return { S: s, G: g };
  }
}
// yerdeki nokta son görülende zemin mi: 1 zemin, 2 değil, 0 bilinmiyor, null karede yok
export function gozde(g, x, z, y) {
  const q = g.ekran(x - g.goz.x, y - g.goz.y, z - g.goz.z);
  if (!q || q[0] < 0 || q[1] < (g.y0 || 0) || q[0] >= 1 || q[1] >= 1) return null;
  return g.M[floor(q[1] * g.h) * g.w + floor(q[0] * g.w)];
}
const masadaMi = (g, x, z, y) => {
  const q = g.A && g.ekran(x - g.goz.x, y - g.goz.y, z - g.goz.z);
  return !!q && q[0] >= 0 && q[1] >= (g.y0 || 0) && q[0] < 1 && q[1] < 1 && g.A[floor(q[1] * g.h) * g.w + floor(q[0] * g.w)] === 1;
};
// iki bakış yerdeki aynı noktalara aynı şeyi mi diyor (0..1)
export function gozUyum(a, b, y) {
  let n = 0,
    k = 0;
  for (const [p, q] of [
    [a, b],
    [b, a],
  ])
    for (let j = 1; j < p.h; j += 3)
      for (let i = 1; i < p.w; i += 3) {
        if (p.M[j * p.w + i] !== 1) continue;
        const d = p.isin((i + 0.5) / p.w, (j + 0.5) / p.h);
        if (d.y > -0.12) continue;
        const t = (y - p.goz.y) / d.y,
          X = p.goz.x + d.x * t,
          Z = p.goz.z + d.z * t,
          v = masadaMi(q, X, Z, y) ? null : gozde(q, X, Z, y); // cam masa bir bakışta tanınır, öbüründe tanınmaz: bu göz kararsızlığı değildir
        if (v) (n++, v === 1 && k++);
      }
  return n < 12 ? 1 : k / n;
}
// bir karelik yanılma yetmesin: son üç kare de (biri alt parçaya yakından bakar; düz duvarı zemin sanan göz orada fikir değiştirir) gövdenin altına zemin demeli
const hepsiZemin = (L, x, z, s, c, en, y) =>
  L.every((g) => {
    let n = 0,
      k = 0;
    for (let j = -2; j <= 2; j++)
      for (const p of [-0.12, 0, 0.12]) {
        const v = gozde(g, x + s * j * en * 0.22 + c * p, z + c * j * en * 0.22 - s * p, y);
        if (v != null) (n++, v === 1 && k++);
      }
    return k >= n * 0.9;
  });
// görülen boş zeminde her noktanın en yakın bilinmeyen ya da dolu yere uzaklığı (ölçek ölçek denerken bir kez hesaplanır)
export function bosAlan(H, goz) {
  const N = 84,
    h = HUCRE,
    x0 = (floor(goz.x / h) - N / 2 + 0.5) * h,
    z0 = (floor(goz.z / h) - N / 2 + 0.5) * h,
    D = new Float32Array(N * N);
  for (let j = 0, i = 0; j < N; j++)
    for (let k = 0; k < N; k++, i++) D[i] = j && k && j < N - 1 && k < N - 1 && H.bak(x0 + k * h, z0 + j * h) === 0 ? 99 : 0;
  // en yakın bilinmeyen ya da dolu hücreye uzaklık
  const A = h,
    C = h * 1.414;
  for (let i = N + 1; i < N * N - N - 1; i++) if (D[i]) D[i] = min(D[i], D[i - 1] + A, D[i - N] + A, D[i - N - 1] + C, D[i - N + 1] + C);
  for (let i = N * N - N - 2; i > N; i--) if (D[i]) D[i] = min(D[i], D[i + 1] + A, D[i + N] + A, D[i + N + 1] + C, D[i + N - 1] + C);
  return { N, x0, z0, D };
}
/* ---- hayvanın konacağı yer: görülen zeminin en geniş yeri ----
   goz: {x,z}; bak: bakılan yön (açı); en, gen: hayvanın boyu ve eni; goru: son görülenler (en yenisi başta); gorunur(x,z): o yer ekranda mı; dolu(x,z): tanınan eşyanın ayak izi; dar: döndüğü daire sığmıyorsa gövdesi sığsın yeter (2: payı da azalır)
   dönüş {x, z, yon, ac} ya da null */
export function konBul(H, { goz, bak, en, gen, goru, gorunur, dolu, dar = 0, ideal = 1.8, enAz = 1, yakin = false, alan }) {
  const { N, x0, z0, D } = alan || bosAlan(H, goz),
    h = HUCRE,
    R = dar ? max(gen * 0.5, en * 0.2) + (dar > 1 ? 0.03 : 0.08) : max(en, gen) * 0.5 + 0.1,
    L = [];
  for (let i = 0; i < N * N; i++) {
    if (D[i] < R) continue;
    const x = x0 + (i % N) * h,
      z = z0 + floor(i / N) * h,
      u = hypot(x - goz.x, z - goz.z);
    if (u < enAz || u > 3.2 || dolu?.(x, z) || !gorunur(x, z)) continue;
    const a = Math.atan2(x - goz.x, z - goz.z) - bak;
    L.push([min(D[i], R + 0.5) * 1.3 - abs(u - ideal) * 0.35 - abs(Math.atan2(sin(a), cos(a))) * 0.35, x, z, D[i], u]);
  }
  L.sort((a, b) => b[0] - a[0]);
  for (const [, x, z, ac, u] of L.slice(0, 60)) {
    const b = Math.atan2(goz.x - x, goz.z - z),
      pay = (0.05 + 0.02 * u) * (dar > 1 ? 0.8 : 1);
    for (const yon of dar ? [b + 0.7, b - 0.7, b, b + 1.57, b + 1.15, b - 1.15, b + 0.35, b - 0.35] : [b]) {
      let n = 0,
        k = 0,
        ic = 0; // gövdenin kendisi: i -2..2, j -3..3
      const s = sin(yon),
        c = cos(yon);
      for (let i = -3; i <= 3; i++)
        for (let j = -4; j <= 4; j++) {
          // sığan yerde dönebilsin: bütün daire; dar yerde gövdenin dikdörtgeni
          let p = (i / 3) * (dar ? gen * 0.5 + pay : R),
            q = (j / 4) * (dar ? en * 0.5 + pay : R);
          if (!dar && hypot(p, q) > R) continue;
          const X = x + p * c + q * s,
            Z = z - p * s + q * c;
          n++;
          if (H.bak(X, Z) === 0 && !dolu?.(X, Z) && (!goru || gozde(goru[0], X, Z, H.zemin) === 1)) (k++, abs(i) < 3 && abs(j) < 4 && ic++);
        }
      // hemen önünde (bakana doğru) eşya başlamasın: ayağı masanın kenarına basıyor, kendisi arkada kalmış sanılır
      const o = R + (yakin && dar > 1 ? 0.03 : 0.1);
      if (goru && gozde(goru[0], x + sin(b) * o, z + cos(b) * o, H.zemin) === 2) break;
      // son çare: gövdenin altı bütünüyle zemin, payının köşeleri biraz taşabilir
      if ((k >= n * 0.97 || (yakin && dar > 1 && ic >= 34 && k >= n * 0.86)) && (!goru || hepsiZemin(goru, x, z, s, c, en, H.zemin))) return { x, z, yon, ac };
    }
  }
  return null;
}
// karanlıkta köşeler silikleşir: gri kare gündüz parlaklığına çekilir
export const esitle = (G, w) => {
  let t = 0;
  for (const v of G) t += v;
  t /= G.length;
  if (t >= 100) return G;
  const k = min(3.2, 100 / (t + 2)),
    h = G.length / w;
  if (t < 70) {
    // gürültü komşularla yumuşar (1 2 1), önce yana sonra aşağı
    const T_ = new Float32Array(G);
    for (let y = 0; y < h; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) T_[i] = (G[i - 1] + 2 * G[i] + G[i + 1]) / 4;
    for (let i = w; i < G.length - w; i++) G[i] = (T_[i - w] + 2 * T_[i] + T_[i + w]) / 4;
  }
  for (let i = 0; i < G.length; i++) G[i] *= k;
  return G;
};
/* ---- yön algılayıcısı olmayan telefonda dönüş görüntüden bulunur ----
   gri kare eskisiyle (anahtar kare) karşılaştırılır; dönüş: {dx, dy, da} nokta ve açı olarak kayma, yeni: anahtar kare değişti */
export class Doner {
  bak(gr) {
    const { w, h } = gr;
    let g = gr.g;
    const ortala = () => {
        let t = 0;
        for (const v of g) t += v;
        return t / g.length + 1;
      },
      parlak = ortala(),
      kur = () => ((this.A = { g, w, h, l: parlak, k: this.kucult(g, w, h) }), (this.dx = this.dy = this.da = 0));
    if (!this.A || this.A.w !== w || this.A.h !== h) {
      kur();
      return { dx: 0, dy: 0, da: 0, yeni: true };
    }
    const A = this.A,
      ham = g;
    // kamera pozunu kendi değiştirince parlaklık eşitlenir
    if (abs(parlak / A.l - 1) > 0.04) g = g.map((v) => (v * A.l) / parlak);
    const k = this.kucult(g, w, h),
      W = A.k.w,
      HH = A.k.h;
    // kaba kayma: dörtte bir boyda
    let en = 1e9,
      ex = 0,
      ey = 0;
    let bx = round(this.dx / 4),
      by = round(this.dy / 4);
    for (let tur = 0; tur < 3; tur++) {
      for (let y = -4; y <= 4; y++)
        for (let x = -4; x <= 4; x++) {
          const X = bx + x,
            Y = by + y;
          let t = 0,
            n = 0;
          for (let j = max(0, -Y); j < min(HH, HH - Y); j++)
            for (let i = max(0, -X); i < min(W, W - X); i++) {
              t += abs(A.k.g[j * W + i] - k.g[(j + Y) * W + i + X]);
              n++;
            }
          if (n > W * HH * 0.3 && t / n < en) ((en = t / n), (ex = X), (ey = Y));
        }
      // telefon birden döndü: en iyi yer aramanın kıyısındaysa oradan sürdürülür
      if (abs(ex - bx) < 4 && abs(ey - by) < 4) break;
      ((bx = ex), (by = ey));
    }
    // ince kayma: desenli küçük parçalar
    const F = [],
      B = 3;
    for (let cy = 8; cy < h - 8; cy += 10)
      for (let cx = 8; cx < w - 8; cx += 10) {
        const X0 = cx + ex * 4,
          Y0 = cy + ey * 4;
        if (X0 < 9 || Y0 < 9 || X0 > w - 10 || Y0 > h - 10) continue;
        let gx = 0,
          gy = 0;
        for (let b = -B; b <= B; b++)
          for (let a = -B; a <= B; a++) {
            const i = (cy + b) * w + cx + a;
            gx += abs(A.g[i + 1] - A.g[i - 1]);
            gy += abs(A.g[i + w] - A.g[i - w]);
          }
        if (min(gx, gy) < 260) continue;
        const P = new Float32Array(121);
        let e = 1e9,
          mx = 0,
          my = 0;
        for (let y = -5; y <= 5; y++)
          for (let x = -5; x <= 5; x++) {
            let t = 0;
            for (let b = -B; b <= B; b++)
              for (let a = -B; a <= B; a++) t += abs(A.g[(cy + b) * w + cx + a] - (g[(Y0 + y + b) * w + X0 + x + a] ?? 0));
            P[(y + 5) * 11 + x + 5] = t;
            if (t < e) ((e = t), (mx = x), (my = y));
          }
        if (abs(mx) > 4 || abs(my) > 4 || e > 49 * 14) continue;
        const c = (a, b) => P[(b + 5) * 11 + a + 5],
          ince = (a, b) => max(-0.5, min(0.5, (a - b) / (2 * (a + b - 2 * e) || 1)));
        F.push([cx - w / 2, cy - h / 2, ex * 4 + mx + ince(c(mx - 1, my), c(mx + 1, my)), ey * 4 + my + ince(c(mx, my - 1), c(mx, my + 1))]);
      }
    if (F.length < 6) {
      // bulanık kare (hızlı dönüş): küçük parçalar tutmaz. Küçük resmin bütünü başka bir yerde açıkça daha iyi oturuyorsa kaba kayma alınır;
      // desensiz görüntüde her yer aynı oturur, ona güvenilmez
      const E = (X, Y) => {
          let t = 0,
            n = 0;
          for (let j = max(0, -Y); j < min(HH, HH - Y); j++)
            for (let i = max(0, -X); i < min(W, W - X); i++, n++) t += abs(A.k.g[j * W + i] - k.g[(j + Y) * W + i + X]);
          return t / (n || 1);
        },
        a = E(ex - 1, ey),
        b = E(ex + 1, ey);
      if (en < E(round(this.dx / 4), round(this.dy / 4)) * 0.9 && en < min(E(ex - 3, ey), E(ex + 3, ey)) * 0.95 && en < min(E(ex, ey - 3), E(ex, ey + 3)) * 1.05) {
        this.dx = 4 * (ex + max(-0.5, min(0.5, (a - b) / (2 * (a + b - 2 * en) || 1))));
        this.dy = 4 * ey;
        this.kayip = 1;
        const s = { dx: this.dx, dy: this.dy, da: this.da, yeni: hypot(this.dx / w, this.dy / h) > 0.22 };
        if (s.yeni) ((g = ham), kur());
        return s;
      }
      if (++this.kayip > 4) ((g = ham), kur());
      return { dx: this.dx, dy: this.dy, da: this.da, yeni: this.kayip > 4 };
    }
    this.kayip = 0;
    // ortanca, sonra ona uyanlarla kayma + küçük dönme
    const ort = (L) => L.sort((a, b) => a - b)[L.length >> 1],
      m = ort(F.map((f) => f[2])),
      o = ort(F.map((f) => f[3]));
    let dx = m,
      dy = o,
      da = 0;
    for (const e of [4, 2, 1.2]) {
      const U = F.filter((f) => hypot(f[2] - dx + da * f[1], f[3] - dy - da * f[0]) < e);
      if (U.length < 5) break;
      let a = 0,
        b = 0,
        X = 0,
        Y = 0,
        p = 0,
        q = 0;
      for (const f of U) ((a += f[2]), (b += f[3]), (X += f[0]), (Y += f[1]));
      ((a /= U.length), (b /= U.length), (X /= U.length), (Y /= U.length));
      for (const f of U) {
        p += (f[0] - X) * (f[3] - b) - (f[1] - Y) * (f[2] - a);
        q += (f[0] - X) ** 2 + (f[1] - Y) ** 2;
      }
      da = q ? p / q : 0;
      dx = a + da * Y;
      dy = b - da * X;
    }
    ((this.dx = dx), (this.dy = dy), (this.da = da));
    const s = { dx, dy, da, yeni: false };
    if (hypot(dx / w, dy / h) > 0.22 || abs(da) > 0.2) {
      g = ham;
      kur();
      s.yeni = true;
    }
    return s;
  }
  kayip = 0;
  kucult(g, w, h) {
    return kucult4(g, w, h);
  }
}
function kucult4(g, w, h) {
  const W = w >> 2,
    H = h >> 2,
    k = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let t = 0;
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) t += g[(y * 4 + b) * w + x * 4 + a];
      k[y * W + x] = t / 16;
    }
  return { g: k, w: W, h: H };
}
/* ---- ölçemeyen telefonda dokunulan yerin yakınındaki yatay kenar (televizyonun, rafın üstü) ----
   px: RGBA w x h; u, v: dokunulan yer 0..1; en: kaç satır yukarı aşağı bakılır. dönüş: {v, egim, guc} ya da null */
export function kenarBul(px, w, h, u, v, en = 0.1) {
  const g = (x, y) => {
      const i = (min(h - 1, max(0, y)) * w + min(w - 1, max(0, x))) * 4;
      return (px[i] + 2 * px[i + 1] + px[i + 2]) / 4;
    },
    cx = round(u * w),
    cy = round(v * h),
    R = Math.ceil(en * h),
    G = round(w * 0.11);
  let iyi = null;
  for (let dy = -R; dy <= R; dy++)
    for (const e of [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24]) {
      let t = 0,
        var_ = 0,
        n = 0;
      for (let x = -G; x <= G; x++) {
        const X = cx + x,
          Y = round(cy + dy + e * x);
        if (X < 1 || X >= w - 1 || Y < 2 || Y >= h - 2) continue;
        const d = g(X, Y - 1) + g(X, Y - 2) - g(X, Y) - g(X, Y + 1);
        t += d;
        n++;
        if (abs(d) > 16) var_++;
      }
      if (n < G) continue;
      const s = (abs(t) / n) * (var_ / n) * (1 - 0.45 * (abs(dy) / (R + 1))) * (1 - abs(e) * 0.6);
      if (var_ / n > 0.6 && s > 9 && (!iyi || s > iyi.guc)) iyi = { v: (cy + dy) / h, egim: e, guc: s };
    }
  return iyi;
}
/* ---- odayı gören gözün etiketlerinde bir eşyanın üst kenarı ----
   goru: {S, w, h}; no: eşyanın sınıfı; u, v: kenarın sanıldığı yer; dönüş: kenarın v'si ya da null (emin değil).
   Komşu sütunların çoğunda, aynı hizada (az eğik olabilir), altında eşya üstünde başka şey varsa kenardır. */
export function ustKenar(goru, no, u, v, en = 0.13) {
  const { S, w, h } = goru,
    cx = floor(u * w),
    cy = v * h - 0.5,
    R = Math.ceil(en * h),
    P = [];
  if (cx < 1 || cx > w - 2 || cy < 1 || cy > h - 2) return null;
  for (let x = max(0, cx - 4); x <= min(w - 1, cx + 4); x++) {
    let iyi = null;
    for (let y = max(2, round(cy) - R); y <= min(h - 3, round(cy) + R); y++) {
      let a = 0,
        b = 0;
      for (let q = 0; q < 3; q++) {
        if (S[(y + q) * w + x] === no) a++;
        if (S[(y - 1 - q) * w + x] !== no && y - 1 - q >= 0) b++;
      }
      if (S[y * w + x] !== no || a < 3 || b < 2 || S[(y - 1) * w + x] === no) continue;
      const d = abs(y - 0.5 - cy);
      if (!iyi || d < iyi.d) iyi = { d, y: y - 0.5 };
    }
    if (iyi) P.push([x, iyi.y]);
  }
  if (P.length < 6) return null;
  // eğimli doğru: ortancaların arası
  const o = (L) => L.sort((a, b) => a - b)[L.length >> 1],
    n = P.length >> 1,
    e = max(-0.7, min(0.7, o(P.slice(n).map((p) => p[1])) - o(P.slice(0, n).map((p) => p[1]))) / max(1, P.length - n)),
    y0 = o(P.map((p) => p[1] - e * (p[0] - cx))),
    uy = P.filter((p) => abs(p[1] - e * (p[0] - cx) - y0) <= 1.3).length;
  if (uy < 6 || abs(e) > 0.6) return null;
  // kenarın üstünde kuşun durabileceği boşluk: başka bir eşyanın içi değil (raf arası)
  return (y0 + 0.5) / h;
}
/* ---- telefonun yön olayları -> görüntünün çekildiği andaki duruş ----
   Olaylar 20-60 Hz gelir, 0,1 dereceye yuvarlanır; görüntü de sensör de kendi gecikmesiyle gelir. gec: sensör görüntüden kaç saniye geride
   (eksi: önde), dönüşlerde görüntünün kaymasıyla karşılaştırılarak ölçülür (goruntu). Öndeyse eski duruş okunur, gerideyse son hızla az ileri götürülür. */
const SUZ = 14,
  GEC = Array.from({ length: 23 }, (_, i) => (i - 11) * 0.02);
export class Yon {
  L = []; // [t, q]
  gec = 0;
  // açılar derece, ekran: ekranın dönüşü; t: saniye
  olay(alfa, beta, gama, ekran, t) {
    const D = PI / 360,
      a = [sin(beta * D), cos(beta * D)],
      b = [sin(alfa * D), cos(alfa * D)],
      c = [sin(-gama * D), cos(-gama * D)],
      R = Math.SQRT1_2;
    let q = qCarp(
      qCarp(
        [
          a[0] * b[1] * c[1] + a[1] * b[0] * c[0],
          a[1] * b[0] * c[1] - a[0] * b[1] * c[0],
          a[1] * b[1] * c[0] - a[0] * b[0] * c[1],
          a[1] * b[1] * c[1] + a[0] * b[0] * c[0],
        ],
        [-R, 0, 0, R],
      ),
      [0, 0, sin(-ekran * D), cos(ekran * D)],
    );
    const L = this.L,
      s = L.at(-1);
    if (this.ekran !== ekran || (s && t - s[0] > 0.7)) {
      // ekran döndü ya da olaylar uzun süre kesildi: eskiyle karıştırılmaz
      L.length = 0;
      this.q = null;
      this.ekran = ekran;
    } else if (s) {
      // tek olayda insanın dönemeyeceği kadar dönüş: pusula kendini düzeltmiştir, kişi dönmemiştir.
      // Saniyede 15-20 olay gönderen telefonda hızlı ama gerçek dönüş de böyle görünür: gerçek dönüşün öncesi ya da sonrası da hızlıdır
      const [y, e] = qAyir(q, s[2]),
        d = t - s[0];
      this.ara += (min(0.12, max(0, d)) - this.ara) * 0.15;
      const v = y / max(d, this.ara * 0.8, 0.008), // olaylar üst üste gelirse sıradan aralık sayılır
        surer = (a, b) => a * b > 0 && abs(a) > 0.35 * abs(b);
      if (this.sup && abs(v) < 9 && surer(v, this.sup.v)) {
        this.v0 = this.v = this.sup.v;
        this.gerAl(this.sup);
      }
      this.sup = null;
      if (d < 0.12 && abs(y) > (this.SC.at(-1)?.t === s[0] && abs(this.SC.at(-1).v) > 9 ? 0.06 : 0.2) && e < 0.1 && !(abs(v) < 9 && surer(this.v, v))) {
        const k = this.v * this.v0 > 0 ? (abs(this.v) < abs(this.v0) ? this.v : this.v0) : 0, // kişi zaten dönüyorsa (son iki olayda) o kadarı kalır
          S = { t, y: y - k * min(d, 0.12), v };
        this.sic -= S.y;
        this.SC.push(S);
        if (this.SC.length > 4) this.SC.shift();
        if (abs(v) < 9) this.sup = S; // sonraki olay da böyle hızlıysa gerçekmiş
        else this.v = k; // birkaç olaya yayılan sıçramanın ilk parçası dönüş hızı sayılmaz
      } else [this.v0, this.v] = [this.v, v];
    }
    // telefon kıpırdamayınca olay gelmez: aradaki süre eski duruştur, yavaş bir dönüş değil
    if (L.length && t - s[0] > 0.1) L.push([t - 0.04, s[1], s[2]]);
    L.push([t, qCarp([0, sin(this.sic / 2), 0, cos(this.sic / 2)], q), q]);
    while (L.length > 2 && L[1][0] < t - 0.9) L.shift();
  }
  v = 0; // son olaydaki yatay dönüş hızı (radyan/sn), v0 ondan öncekinde
  v0 = 0;
  ara = 0.03; // olayların sıradan aralığı
  sup = null; // sıçrama sayıldı ama sonraki olay belli edecek
  SC = []; // son sıçramalar
  // sıçrama sanılan dönüş gerçekmiş: geri eklenir
  gerAl(S) {
    this.SC = this.SC.filter((a) => a !== S);
    this.sic += S.y;
    const k = [0, sin(this.sic / 2), 0, cos(this.sic / 2)];
    for (const a of this.L) if (a[0] >= S.t) a[1] = qCarp(k, a[2]);
  }
  // t anında gelmiş olayların söylediği duruş (süzülmemiş)
  oku(t) {
    const L = this.L;
    let i = L.length - 1;
    if (i < 1 || t > L[i][0] || t < L[0][0]) return null;
    while (i > 1 && L[i - 1][0] > t) i--;
    return qAra(L[i - 1][1], L[i][1], (t - L[i - 1][0]) / (L[i][0] - L[i - 1][0] || 1));
  }
  /* görüntü t0 ile t1 arasında dünya ekseninde y kadar döndü: sensör bunu ne kadar geç (ya da erken) söylüyor?
     Yanıt ancak gecikme kadar sonra belli olur, ölçü o yüzden bekletilir. */
  goruntu(t0, t1, y) {
    this.B.push([t0, t1, y]);
    while (this.B.length && this.B[0][1] < t1 - 0.27) {
      const [a, b, y] = this.B.shift(),
        S = this.SC.find((s) => s.t > a + this.gec && s.t <= b + this.gec),
        p0 = S && this.oku(a + this.gec),
        p1 = p0 && this.oku(b + this.gec),
        f = p1 ? (y - qAyir(p1, p0)[0]) / S.y : 0; // görüntü de o kadar dönmüşse sıçrama değildir
      if (f > 0.65 && f < 1.35) this.gerAl(S);
      const E = GEC.map((g) => {
          const p = this.oku(a + g),
            q = p && this.oku(b + g);
          return q ? qAyir(q, p)[0] - y : null;
        });
      if (E.includes(null) || E.some((e) => abs(e) > 0.35)) continue;
      E.forEach((e, i) => (this.E[i] = this.E[i] * 0.99 + e * e));
      this.top = this.top * 0.99 + y * y;
    }
    let j = 0;
    this.E.forEach((e, i) => e < this.E[j] && (j = i));
    // dönüş yeterince büyük, en iyi gecikme öbürlerinden belirgin iyi
    if (this.top > 0.04 && this.E[j] < this.top * 0.25 && max(...this.E) > this.E[j] * 2.5) {
      const [a, b, c] = [this.E[j - 1] ?? this.E[j + 1], this.E[j], this.E[j + 1] ?? this.E[j - 1]];
      this.ol = GEC[j] + (0.02 * max(-1, min(1, (a - c) / (a + c - 2 * b || 1)))) / 2 + 1 / SUZ;
    }
  }
  B = [];
  E = GEC.map(() => 0);
  top = 0;
  ol = null; // ölçülen gecikme, süzgecinki de içinde
  sic = 0; // pusula sıçramalarının toplamı (radyan)
  // şimdi çizilecek duruş
  al(t, dt) {
    const L = this.L,
      s = L.at(-1);
    if (!s) return null;
    this.gec += max(-dt * 0.2, min(dt * 0.2, (this.ol || 0) - this.gec)); // gecikme düzeltmesi göze batmadan değişir
    const u = t + this.gec;
    let i = L.length - 1;
    while (i > 0 && L[i - 1][0] > u) i--;
    // u, i-1 ile i arasında; son olaydan ilerideyse son iki olayın hızıyla sürdürülür (en çok 90 ms)
    let h = s[1];
    if (L[i][0] > u && i > 0) h = qAra(L[i - 1][1], L[i][1], (u - L[i - 1][0]) / (L[i][0] - L[i - 1][0]));
    else if (L[i][0] > u) h = L[0][1];
    else if (this.gec > 0) {
      let j = L.length - 1;
      while (j > 0 && s[0] - L[j][0] < 0.06) j--;
      const a = s[0] - L[j][0],
        hiz = a > 0.02 ? (2 * Math.acos(min(1, abs(s[1].reduce((n, v, i) => n + v * L[j][1][i], 0))))) / a : 0,
        // dururken titremeyi büyütmesin, olaylar kesilince (telefon durdu) ileri gitmesin
        k = max(0, min(1, (hiz - 0.1) / 0.25)) * max(0, min(1, (0.16 - (t - s[0])) / 0.06));
      if (k) h = qAra(L[j][1], s[1], 1 + (k * min(0.12, u - s[0])) / a);
    }
    return (this.q = this.q ? qAra(this.q, h, min(1, dt * SUZ)) : h);
  }
}
const qCarp = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ],
  qAra = (a, b, k) => {
    const y = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1,
      q = a.map((v, i) => v + (b[i] * y - v) * k),
      n = 1 / hypot(...q);
    return q.map((v) => v * n);
  },
  // b'den a'ya dünya eksenindeki dönüş (y) ve geri kalan eğilme (toplam açı); yan: kamera ekseninde kalan [x, z]
  qAyir = (a, b) => {
    const f = qCarp(a, [-b[0], -b[1], -b[2], b[3]]);
    let y = 2 * Math.atan2(f[1], f[3]);
    if (y > PI) y -= 2 * PI;
    if (y < -PI) y += 2 * PI;
    const g = qCarp([0, -sin(y / 2), 0, cos(y / 2)], a),
      k = qCarp([-b[0], -b[1], -b[2], b[3]], g),
      i = k[3] < 0 ? -2 : 2;
    return [y, 2 * hypot(k[0], k[1], k[2]), k[0] * i, k[2] * i];
  };
/* ---- ölçemeyen telefonda kişinin yürüyüşünü yerdeki desenden izleme ----
   zemindeki köşelerin dünyadaki yeri bir kez yazılır; sonraki karelerde nerede göründüklerinden kameranın yeri bulunur */
const ESK = +(globalThis.process?.env?.ESK ?? 0.65),
  KN = +(globalThis.process?.env?.KN ?? 14),
  KM = +(globalThis.process?.env?.KM ?? 80);
// her noktanın (2B+1)² çevresinin 1 / kontrastı
function pencere(g, w, h, B) {
  const W = w + 1,
    A = new Float64Array(W * (h + 1)),
    K = new Float64Array(W * (h + 1)),
    C = new Float32Array(w * h),
    n = 2 * B + 1;
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0, a = 0, k = 0; x < w; x++, i++) {
      const v = g[i],
        j = (y + 1) * W + x + 1;
      A[j] = A[j - W] + (a += v);
      K[j] = K[j - W] + (k += v * v);
    }
  for (let y = B; y < h - B; y++)
    for (let x = B; x < w - B; x++) {
      const p = (y - B) * W + x - B,
        q = p + n * W,
        m = A[q + n] - A[q] - A[p + n] + A[p];
      C[y * w + x] = 1 / sqrt(max(4, K[q + n] - K[q] - K[p + n] + K[p] - (m * m) / (n * n)));
    }
  return C;
}
const EGIM = 0.07; // sensörün eğim hatası en çok (radyan)
const YAN4 = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
export class Izci {
  constructor() {
    this.L = [];
    this.son = 0;
    this.guven = 0;
    // anı kareleri: küçük resim, duruş ve o karede görünen köşeler. İz kopunca kişinin nereye baktığı bunlardan bulunur
    this.AN = [];
    this.devre = 0; // köşeler baştan seçildikçe artar: yeni köşelerin yeri kaymış olabilir, eski devrenin anısı görülünce ona dönülür
  }
  // k: küçük resim; şimdiki görüntüye en çok benzeyen anılar: [{a, dx, dy (küçük resim noktası), c}]
  benzer(k, devre) {
    // ad: kayma adımı, s: kaç noktada bir bakılır
    const tara = (q, ad, s, n) => {
        const A = q.a.k,
          { dx, dy } = q;
        for (let y = -n; y <= n; y++)
          for (let x = -n; x <= n; x++) {
            const X = dx + x * ad,
              Y = dy + y * ad;
            if (abs(X) > k.w * 0.55 || abs(Y) > k.h * 0.4) continue;
            let n = 0,
              m1 = 0,
              m2 = 0,
              s1 = 0,
              s2 = 0,
              c = 0;
            for (let j = max(0, -Y); j < min(k.h, k.h - Y); j += s)
              for (let i = max(0, -X); i < min(k.w, k.w - X); i += s) {
                const u = A.g[j * k.w + i],
                  v = k.g[(j + Y) * k.w + i + X];
                n++;
                m1 += u;
                m2 += v;
                s1 += u * u;
                s2 += v * v;
                c += u * v;
              }
            const r = (c - (m1 * m2) / n) / sqrt(max(1, s1 - (m1 * m1) / n) * max(1, s2 - (m2 * m2) / n));
            if (r > q.c) ((q.c = r), (q.dx = X), (q.dy = Y));
          }
      },
      sirala = (L) => L.sort((x, y) => y.c - x.c),
      L = this.AN.filter((a) => (devre == null || a.devre < devre) && a.k.w === k.w && a.k.h === k.h).map((a) => ({ a, dx: 0, dy: 0, c: -1 }));
    for (const q of L) tara(q, 3, 3, 3);
    const E = sirala(L).slice(0, 3);
    for (const q of E) (tara(q, 2, 2, 1), tara(q, 1, 1, 1));
    return sirala(E.filter((q) => q.c > 0.6)).slice(0, 2);
  }
  // kişi yürüyor ya da iz kaçıyor: daha sık bakılmalı
  hizli() {
    return this.guven < 0.7 || hypot(...(this.hiz || [0, 0])) > 0.12;
  }
  // gr: gri kare {g, w, h}; maske(u, v): orası zemin mi
  /* bütün duruş: yer (x, z) ve gerekirse dönüş düzeltmesi, yerdeki köşelerin göründüğü yerden (en küçük kareler).
     o: {q: [x,y,z,w], fov: derece, en: en/boy, y, x, z, dt, serbest: yön algılayıcısı yok}; dönüş: {x, z, q} ya da null */
  adim(gr, o, maske) {
    const { g, w, h } = gr,
      B = 4,
      N = (2 * B + 1) ** 2,
      ty = Math.tan((o.fov * PI) / 360),
      tx = ty * o.en,
      dt = max(0.03, min(0.3, o.dt || 0.1)),
      V = (this.hiz ||= [0, 0]);
    let Q0 = o.q;
    // duruş: [x, z, dönüş (dünya ekseni y), eğim (kamera ekseni x), yatma (kamera ekseni z)]
    const dondur = (q, x, y, z) => {
        const a = q[3] * x + q[1] * z - q[2] * y,
          b = q[3] * y + q[2] * x - q[0] * z,
          c = q[3] * z + q[0] * y - q[1] * x,
          d = -q[0] * x - q[1] * y - q[2] * z;
        return [a * q[3] - d * q[0] - b * q[2] + c * q[1], b * q[3] - d * q[1] - c * q[0] + a * q[2], c * q[3] - d * q[2] - a * q[1] + b * q[0]];
      },
      carp = (a, b) => [
        a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
        a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
        a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
        a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
      ],
      durus = (P) => {
        const q = carp(carp([0, sin(P[2] / 2), 0, cos(P[2] / 2)], Q0), [sin(P[3] / 2), 0, sin(P[4] / 2), 1]),
          n = 1 / hypot(...q);
        return q.map((v) => v * n);
      },
      ters = (P, q, x, z) => {
        const a = dondur([-q[0], -q[1], -q[2], q[3]], x - P[0], -o.y, z - P[1]);
        return a[2] > -0.08 ? null : [((a[0] / -a[2] / tx + 1) / 2) * w - 0.5, ((1 - a[1] / -a[2] / ty) / 2) * h - 0.5];
      },
      yer = (P, q, X, Y) => {
        const d = dondur(q, (((X + 0.5) / w) * 2 - 1) * tx, (1 - ((Y + 0.5) / h) * 2) * ty, -1);
        if (d[1] > -0.1) return null;
        const t = -o.y / d[1];
        return [P[0] + d[0] * t, P[1] + d[2] * t, hypot(d[0], d[2]) * t];
      },
      al = (x, y) => {
        const t = new Float32Array(N);
        let m = 0,
          s = 0;
        for (let b = -B, i = 0; b <= B; b++) for (let a = -B; a <= B; a++, i++) m += t[i] = g[(y + b) * w + x + a];
        m /= N;
        for (let i = 0; i < N; i++) s += (t[i] -= m) * t[i];
        s = sqrt(s) + 1e-3;
        for (let i = 0; i < N; i++) t[i] /= s;
        t.kontrast = s;
        return t;
      },
      // her noktanın çevresinin kontrastı bir kez hesaplanır (toplam tabloları); benzerliğe yalnız çarpım kalır
      KT = pencere(g, w, h, B),
      uy = (p, x, y) => {
        if (x < B || y < B || x >= w - B || y >= h - B) return -1;
        const t = p.t;
        let c = 0;
        for (let b = -B, k = 0; b <= B; b++)
          for (let i = (y + b) * w + x - B, e = i + 9; i < e; i++, k++) c += g[i] * t[k];
        return c * KT[y * w + x];
      },
      // zemindeki belirgin köşeler, ekrana yayılmış, en belirgini önde: [güç, X, Y]
      koseler = () => {
        const C = [],
          ad = 11;
        if (!maske) return C;
        for (let cy = 0; cy < h; cy += ad)
          for (let cx = 0; cx < w; cx += ad) {
            let en = 0,
              X = 0,
              Y = 0;
            for (let y = max(6, cy); y < min(h - 6, cy + ad); y += 2)
              for (let x = max(6, cx); x < min(w - 6, cx + ad); x += 2) {
                if (
                  !maske(x / w, y / h) ||
                  !maske(max(0, x - 4) / w, y / h) ||
                  !maske(min(w - 1, x + 4) / w, y / h) ||
                  !maske(x / w, max(0, y - 4) / h)
                )
                  continue;
                let a = 0,
                  b = 0,
                  c = 0;
                for (let e = -2; e <= 2; e++)
                  for (let f = -2; f <= 2; f++) {
                    const i = (y + e) * w + x + f,
                      ix = g[i + 1] - g[i - 1],
                      iy = g[i + w] - g[i - w];
                    a += ix * ix;
                    b += iy * iy;
                    c += ix * iy;
                  }
                const m = (a + b) / 2 - sqrt(((a - b) / 2) ** 2 + c * c);
                if (m > en) ((en = m), (X = x), (Y = y));
              }
            if (en > KM) C.push([en, X, Y]);
          }
        return C.sort((a, b) => b[0] - a[0]);
      },
      /* İz koptu, yer hiç bilinmiyor ama nereye bakıldığı (q) aşağı yukarı belli: görünen her köşe, akıldaki kendine benzeyen her köşe için
         "öyleyse kişi şuradadır" der; sözlerin toplandığı yer kişinin yeridir. dönüş: en çok üç yer [{x, z, n}] */
      oyla = (L, q) => {
        const V = [];
        for (const [, X, Y] of koseler().slice(0, 36)) {
          const e = yer([0, 0], q, X, Y);
          if (!e || e[2] > 4.2) continue;
          const U = [];
          for (const p of L) {
            if (abs(e[2] / p.uz - 1) > 0.6) continue;
            let c = uy(p, X, Y);
            if (c < 0.3) continue;
            for (const [a, b] of YAN4) c = max(c, uy(p, X + a, Y + b));
            if (c > 0.72) U.push([c, p.x - e[0], p.z - e[1], X * 200 + Y, 0.07 + 0.05 * e[2]]);
          }
          V.push(...U.sort((a, b) => b[0] - a[0]).slice(0, 6));
        }
        const S = [];
        for (const v of V) {
          if (hypot(v[1] - o.x, v[2] - o.z) > 2.5) continue;
          const K = new Map();
          let x = 0,
            z = 0,
            n = 0;
          for (const u of V)
            if (hypot(u[1] - v[1], u[2] - v[2]) < (u[4] + v[4]) / 2 && !K.has(u[3])) (K.set(u[3], 1), (x += u[1]), (z += u[2]), n++);
          if (n >= 6) S.push({ x: x / n, z: z / n, n });
        }
        S.sort((a, b) => b.n - a.n);
        const Y = [];
        for (const s of S) if (Y.length < 3 && Y.every((y) => hypot(s.x - y.x, s.z - y.z) > 0.15)) Y.push(s);
        return Y;
      },
      // köşeyi (X, Y) çevresinde ara
      ara = (p, X, Y, R) => {
        let en = -1,
          ex = 0,
          ey = 0;
        // önce dama tahtası gibi atlayarak (ince karo çizgisi kaçmasın), sonra en umutlu üç yerin çevresinde tek tek
        const U = [];
        for (let b = -R; b <= R; b += R > 9 ? 2 : 1)
          for (let a = -R + ((b + R) & 1); a <= R; a += 2) {
            const c = uy(p, X + a, Y + b);
            if (U.length < 3 || c > U[2][0]) (U.push([c, X + a, Y + b]), U.sort((q, r) => r[0] - q[0]), (U.length = min(3, U.length)));
          }
        for (const [c, x, y] of U) {
          if (c < 0.3) continue;
          if (c > en) ((en = c), (ex = x), (ey = y));
          for (let b = -1; b <= 1; b++)
            for (let a = -1; a <= 1; a++) {
              const c = a || b ? uy(p, x + a, y + b) : -1;
              if (c > en) ((en = c), (ex = x + a), (ey = y + b));
            }
        }
        if (en < ESK || abs(ex - X) >= R || abs(ey - Y) >= R) return null;
        const f = (a, b) => max(-0.5, min(0.5, (a - b) / (2 * (a + b - 2 * en) || -1)));
        return [ex, ey, ex + f(uy(p, ex - 1, ey), uy(p, ex + 1, ey)), ey + f(uy(p, ex, ey - 1), uy(p, ex, ey + 1)), en];
      };
    let T0 = [o.x + V[0] * dt, o.z + V[1] * dt, 0, 0, 0];
    const DZ = o.serbest ? [0, 0, 0] : (this.duz ||= [0, 0, 0]), // algılayıcının yavaş değişen hatası
      T1 = T0.map((v, i) => (i > 1 ? DZ[i - 2] : v)),
      T2 = [o.x, o.z, ...DZ],
      sy = this.guven > 0.7 ? 0.12 : 0.3,
      // sensörün dediği dönüş hızı: hızlı dönerken gecikmesi, yavaş kayarken pusulası yanıltır; o kadar az güvenilir
      [dy_, de_] = o.serbest || !this.sensQ ? [0, 0] : qAyir(o.q, this.sensQ),
      w1 = dy_ / dt,
      sd_ = (this.oynak = max(min(0.12, 0.1 * abs(w1)), (this.oynak || 0) * 0.7)),
      // eğimi yerçekimi bilir: yanılması küçüktür. Serbest bırakılırsa düz desenli zeminde (parke) yürüyüş eğim sanılıyor, harita bükülüyordu
      se_ = (this.oynakE = max(min(0.01, (0.1 * de_) / dt), (this.oynakE || 0) * 0.7)),
      sigS = [sy, sy, 0.003 + sd_, 0.003 + se_, 0.003 + se_ / 2],
      sigF = [sy, sy, 0.12, 0.03, 0.03];
    let sig = o.serbest ? sigF : sigS;
    if (!o.serbest) this.sensQ = [...o.q];
    // sensör varken de hızlı dönüşte ve iz zayıfken dönüş bir de bütün görüntüden ölçülür: sensörün gecikmesi, pusulanın kayması buradan bilinir
    let qg = null,
      dg = null;
    if (!o.serbest) {
      this.donT = abs(w1) > 0.25 || this.guven < 0.7 ? 0.5 : (this.donT || 0) - dt;
      const D_ = (this.don ||= new Doner());
      if (this.donT > 0) {
        dg = D_.bak(gr);
        const f = (2 * ty) / h;
        if (this.donK && D_.A && !(dg.yeni && !dg.dx && !dg.dy)) {
          const q = carp(this.donK, [Math.atan(dg.dy * f) / 2, Math.atan(dg.dx * f) / 2, dg.da / 2, 1]),
            m = 1 / hypot(...q);
          qg = q.map((v) => v * m);
          if (this.donO && o.yon && o.an - this.donAn < 0.3) o.yon.goruntu(this.donAn, o.an, qAyir(qg, this.donO)[0]);
        }
        this.donO = qg;
        this.donAn = o.an;
      } else D_.A = this.donK = this.donO = null;
    }
    const
      cozum = (F, P) => {
        P = [...P];
        for (const e of [8, 5, 3, 1.8, 1.4, 1.4]) {
          const A = sig.map((s, i) => sig.map((_, j) => (i === j ? 1 / (s * s) : 0))),
            b = P.map((p, i) => (T0[i] - p) / sig[i] ** 2),
            q = durus(P),
            DP = P.map((p, i) => {
              const K = [...P];
              K[i] += 1e-3;
              return [K, durus(K)];
            });
          if (!o.serbest && Q0 === o.q) for (const i of [3, 4]) ((A[i][i] += 1e3), (b[i] -= P[i] * 1e3)); // sensörün eğimine çeker (~1,8 derece)
          for (const f of F) {
            const s = ters(P, q, f.p.x, f.p.z);
            if (!s) continue;
            const rx = f.x - s[0],
              ry = f.y - s[1],
              a = 1 / (1 + (rx * rx + ry * ry) / (e * e)) ** 2 / 0.16; // 0.4 nokta gürültü
            const J = DP.map(([K, u]) => {
              const t = ters(K, u, f.p.x, f.p.z) || s;
              return [(t[0] - s[0]) * 1e3, (t[1] - s[1]) * 1e3];
            });
            for (let i = 0; i < 5; i++) {
              b[i] += a * (J[i][0] * rx + J[i][1] * ry);
              for (let j = 0; j < 5; j++) A[i][j] += a * (J[i][0] * J[j][0] + J[i][1] * J[j][1]);
            }
          }
          // Gauss
          for (let i = 0; i < 5; i++)
            for (let j = i + 1; j < 5; j++) {
              const k = A[j][i] / A[i][i];
              for (let c = i; c < 5; c++) A[j][c] -= k * A[i][c];
              b[j] -= k * b[i];
            }
          for (let i = 4; i >= 0; i--) {
            for (let j = i + 1; j < 5; j++) b[i] -= A[i][j] * b[j];
            b[i] /= A[i][i];
            P[i] += max(-0.3, min(0.3, b[i]));
          }
        }
        const q = durus(P);
        let n = 0;
        for (const f of F) {
          const s = ters(P, q, f.p.x, f.p.z);
          f.iyi = s && hypot(f.x - s[0], f.y - s[1]) < 1.6;
          if (f.iyi) n++;
        }
        return { P, q, n };
      };
    // görünen köşeler; ekranda olmayanlar akılda kalır (geri dönünce yer yeniden bulunur)
    const bul = (R, ust) => {
        const q = durus(T0),
          F = [];
        let n = 0;
        for (const p of this.L) {
          if (n >= ust) break;
          const s = ters(T0, q, p.x, p.z);
          if (!s || s[0] < 5 || s[1] < 5 || s[0] > w - 6 || s[1] > h - 6) continue;
          n++;
          const m = ara(p, round(s[0]), round(s[1]), R);
          p.gor = m;
          if (m) F.push({ p, x: m[2] + p.ox, y: m[3] + p.oy, m });
        }
        return { F, n };
      },
      // kişi bir karede metrelerce gidemez: bakılan köşelerin azı tutuyor ve yer sıçrıyorsa o çözüm rastlantıdır
      sicrar = (S) => S.n < max(12, S.say * 0.45) && hypot(S.P[0] - o.x, S.P[1] - o.z) > 0.1 + 1.8 * (dt + min(0.3, this.kopuk || 0)),
      yeter = (S, F) => S && S.n >= 5 && S.n >= F.length * 0.5 && S.n >= S.say * 0.2 && (S.n > 7 || this.guven > 0.3) && !sicrar(S);
    let F = [],
      n = 0,
      S = null,
      en = [Q0, T1];
    const dene = (L, R, ust) => {
      for (const [q, t] of L) {
        ((Q0 = q), (T0 = t));
        sig = o.serbest || q !== o.q ? sigF : sigS;
        const k = bul(R, ust),
          s = k.F.length >= 5 ? cozum(k.F, t) : null;
        if (s) {
          s.say = k.n;
          // görüntüden bulunan duruş, sensörün bildiği eğimden uzaksa desen yanlış yere oturmuştur
          if (!o.serbest && q !== o.q && qAyir(s.q, o.q).some((v, i) => i > 1 && abs(v) > 0.12)) s.n = 0;
        }
        if (!F.length || (yeter(s, k.F) && s.n > (S?.n || 0) + 1 && (o.serbest || q === o.q || s.n >= 10))) ((S = s), ({ F, n } = k), (en = [q, t]));
      }
    };
    dene([[Q0, T1]], 6, 32);
    if (qg && !(S?.n >= 10 && S.n >= n * 0.8)) dene([[qg, [o.x, o.z, 0, 0, 0]]], 6, 32);
    // hızlı yürürken bir de durmuş olabileceği denenir
    if (hypot(...V) > 0.15 && !(S?.n >= 10 && S.n >= n * 0.8)) dene([[(o.serbest && this.sonQ) || o.q, T2]], 6, 32);
    // iz kaçtı: daha geniş arama; algılayıcısızda bir de son bulunan duruştan (görüntü kayması yürüyüşü dönüş sanmış olabilir)
    if (n >= 5 && (!yeter(S, F) || S.n < n * 0.25))
      dene(
        o.serbest && this.sonQ
          ? [
              [o.q, T1],
              [this.sonQ, T1],
            ]
          : this.sonQ && this.kopuk < 0.6
            ? [
                [o.q, T1],
                [this.sonQ, [o.x, o.z, 0, 0, 0]], // sensör döndü diyor ama görüntü yerinde: pusula kaymıştır
              ]
            : [[o.q, T1]],
        12,
        22,
      );
    // iz koptu ya da köşeler yolda baştan seçildi: eski anılardan yer bulunur
    let yerBul = false;
    this.anN = (this.anN || 0) + 1;
    if (o.don?.kayip > 1) this.kor = 1;
    const kop = !yeter(S, F),
      eski = !kop && this.devre > 0 && this.AN.some((a) => a.devre < this.devre);
    if ((this.AN.length || this.L.length > 9) && ((kop && this.guven < 0.95) || (eski && this.anN % 4 === 0))) {
      // iş karelere bölünür (telefonda takılma olmasın): bir karede görüntüsü benzeyen anılar, sonrakilerde birer devrenin köşeleri
      const DV = [...new Set([...this.AN.map((b) => b.devre), ...(eski ? [] : [this.devre])])].filter((d) => !eski || d < this.devre).sort((a, b) => a - b);
      if (DV.length > 3) DV.splice(2, DV.length - 3);
      const sira = (this.araN = ((this.araN ?? -1) + 1) % (1 + DV.length));
      const L0 = this.L,
        ks = [S, F, n],
        f = (8 * ty) / h;
      let iyi = null,
        kaba = null;
      const esik = this.kor > 0 ? 0.74 : 0.87; // dönüş görüntüden izlenemediyse eldeki yön zaten yanlıştır, daha azı yeter
      const AD = sira ? [] : this.benzer(kucult4(g, w, h), eski ? this.devre : null);
      if (sira) {
        // en eski devreden başlayarak: onun köşeleri hayvanın konduğu andaki yere göredir
        const q = o.serbest || en[0] !== o.q ? en[0] : ((Q0 = o.q), durus([0, 0, ...DZ]));
        const d = DV[sira - 1],
          pts = [...new Set([...this.AN.flatMap((b) => (b.devre === d ? b.pts : [])), ...(d === this.devre ? L0 : [])])];
        for (const y of pts.length > 7 ? oyla(pts.slice(0, 90), q) : []) AD.push({ a: { ...y, pts, devre: d }, oy: q });
      }
      for (const { a, dx, dy, c: cc, oy } of AD) {
        const q = oy ? oy : o.serbest ? carp(a.q, [Math.atan(dy * f) / 2, Math.atan(dx * f) / 2, 0, 1]) : o.q,
          m = 1 / hypot(...q);
        if (cc > (kaba?.cc || esik)) kaba = { a, cc, q: q.map((v) => v * m) };
        this.L = [...new Set([...a.pts, ...this.AN.flatMap((b) => (b.devre === a.devre ? b.pts : [])), ...(a.devre === this.devre ? L0 : [])])];
        ((Q0 = q.map((v) => v * m)), (T0 = [a.x, a.z, ...(oy ? [0, 0, 0] : DZ)]));
        sig = o.serbest || oy ? sigF : sigS;
        let k = bul(9, 30),
          c = k.F.length >= 7 ? cozum(k.F, T0) : null;
        if (!c || c.n < 6) continue;
        // bulunan duruştan bir daha, dar aramayla: doğruysa daha çok köşe yerine oturur
        ((Q0 = c.q), (T0 = [c.P[0], c.P[1], 0, 0, 0]));
        if (!o.serbest && !oy) ((Q0 = o.q), (T0 = c.P));
        k = bul(4, 36);
        c = k.F.length >= 8 ? cozum(k.F, T0) : null;
        if (c) c.say = k.n;
        // kişi bu kadar kısa sürede oraya gidemez: fayans gibi yinelenen desende bir karo yana oturmuştur
        if (c && a.devre === this.devre && hypot(c.P[0] - o.x, c.P[1] - o.z) > 0.15 + 1.2 * ((this.kopuk || 0) + dt)) c = null;
        if (c && c.n >= 10 && c.n >= k.F.length * 0.6 && c.n >= k.n * 0.45 && c.n > (iyi?.S.n || 0))
          iyi = { S: c, F: k.F, n: k.n, q: Q0, t: T0, a, L: this.L };
      }
      if (iyi && (kop || iyi.S.n >= 12)) {
        ({ S, F, n } = iyi);
        en = [iyi.q, iyi.t];
        const a = iyi.a;
        yerBul = true;
        this.L = iyi.L;
        for (const p of this.L) p.kac = min(p.kac, 4);
        this.AN = this.AN.filter((b) => b.devre <= a.devre);
        this.devre = a.devre;
        this.guven = max(this.guven, 0.5);
        V[0] = V[1] = 0;
      } else {
        this.L = L0;
        [S, F, n] = ks;
        // köşeler az ama görüntü bir anının neredeyse aynısı: kaba duruş oradan alınır, köşeler sonraki karelerde oturur
        // iz sağlam görünse de köşeler yanlış yerde baştan seçilmiş olabilir: eski anı iki kez üst üste başka bir yön söylüyorsa ona dönülür
        const Q = ks[0]?.q,
          ters_ = eski && Q && kaba?.cc > 0.9 && abs(kaba.q[0] * Q[0] + kaba.q[1] * Q[1] + kaba.q[2] * Q[2] + kaba.q[3] * Q[3]) < 0.9986; // ~6 derece
        if (eski && !sira) this.tersN = ters_ ? (this.tersN || 0) + 1 : 0;
        const az = kaba && !kaba.a.pts.length; // yerde köşe yokken yazılmış anı: yalnız yönü bilinir
        if (kaba && !o.serbest) {
          // sensör var ama görüntü bildik bir yere bakıyor ve yön başka: pusula kaymıştır, eğim sensörün
          const y = kop && this.guven <= 0.1 && abs(w1) < 0.3 ? qAyir(kaba.q, ((Q0 = o.q), durus([0, 0, ...DZ])))[0] : 0;
          if (abs(y) > 0.1) {
            this.duz = DZ.map((v, i) => (i ? v : v + y));
            return { x: o.x, z: o.z, q: durus([0, 0, ...this.duz]), tut: false, yerBul: true };
          }
        } else if (az && kop && this.guven <= 0.1 && qAyir(kaba.q, en[0]).reduce((t, v, i) => (i < 2 ? t + abs(v) : t), 0) < 0.05) {
          // zaten orada
        } else if (kaba && this.anN > (this.kabaN || 0) && (kop ? this.guven <= 0.1 : this.tersN > 1)) {
          this.tersN = 0;
          const { a, q } = kaba;
          this.kabaN = this.anN + 12;
          this.L = [...new Set(this.AN.flatMap((b) => (b.devre === a.devre ? b.pts : [])))];
          for (const p of this.L) p.kac = min(p.kac, 4);
          this.AN = this.AN.filter((b) => b.devre <= a.devre);
          this.devre = a.devre;
          this.guven = 0.35;
          this.kopuk = this.kor = 0;
          this.sonQ = q;
          V[0] = V[1] = 0;
          return { x: a.x, z: a.z, q, tut: false, yerBul: true };
        }
      }
    }
    [Q0, T0] = en;
    if (!o.serbest && Q0 !== o.q && !yeter(S, F)) ((Q0 = o.q), (T0 = T1)); // görüntü bir şey demiyorsa söz sensörün
    const tut = yeter(S, F);
    this.bilgi = `${F.length}/${n} uyan ${S?.n ?? 0}`;
    let P = T0,
      q = durus(T0);
    if (tut) {
      this.kopuk = 0;
      ((P = S.P), (q = S.q));
      if (!o.serbest) {
        // görüntünün bulduğu duruş ile sensörünki arasındaki fark. Yönünki sınırsızdır (pusula), eğimi yerçekimi bilir
        const f = Q0 === o.q ? P.slice(2) : ((v) => [v[0], v[2], v[3]])(qAyir(q, o.q));
        this.duz = [f[0], ...f.slice(1).map((v) => max(-EGIM, min(EGIM, v * 0.98)))];
      }
      this.guven = min(1, this.guven + 0.25);
      this.sonQ = q;
      const k = min(1, dt * 6);
      if (yerBul) ((o.x = P[0]), (o.z = P[1]));
      V[0] += (max(-1.2, min(1.2, (P[0] - o.x) / dt)) - V[0]) * k;
      V[1] += (max(-1.2, min(1.2, (P[1] - o.z) / dt)) - V[1]) * k;
      for (const { p, m, iyi, x, y } of F)
        if (iyi) {
          p.kac = max(0, p.kac - 1);
          p.yas++;
          const e = yer(P, q, x, y);
          if (e && p.yas < 8) ((p.x += (e[0] - p.x) / (p.yas + 1)), (p.z += (e[1] - p.z) / (p.yas + 1)));
          if (e && m[4] < 0.92 && p.yas > 3 && abs(e[2] / p.uz - 1) > 0.08) {
            // yaklaşınca deseni yenilenir, gerçek yeri (kesir) korunur
            const t = al(m[0], m[1]);
            if (t.kontrast > KN) ((p.t = t), (p.ox = x - m[0]), (p.oy = y - m[1]), (p.uz = e[2]));
          }
        } else p.kac += 2;
    } else {
      this.guven = max(0, this.guven - 0.1);
      if (qg && !this.don.kayip && abs(w1) < 0.5) {
        // yerde köşe yok: sensör dönüyor ama görüntünün bütünü dönmüyorsa (kişinin adımı 10 dereceyi geçirmez) pusula kaymıştır
        const y = ((Q0 = o.q), qAyir(qg, durus([0, 0, ...DZ]))[0]);
        if (abs(y) > 0.17) ((this.duz = [DZ[0] + y, DZ[1], DZ[2]]), (T0 = [T0[0], T0[1], ...this.duz]));
      }
      this.kopuk = (this.kopuk || 0) + dt; // bulanık bir iki kare yüzünden bildiği köşeler atılmaz
      // iz kaçtı: kısa süre son hızla sürdüğü varsayılır
      V[0] *= 0.85;
      V[1] *= 0.85;
      ((P = T0), (q = durus(P)));
    }
    if (dg?.yeni) ((this.donK = [...q]), (this.donO = this.donK));
    for (const p of this.L) if (p.gor === null && tut) p.kac++;
    if (tut && !yerBul && this.guven > 0.9 && S.n >= 12 && S.n > F.length * 0.7) {
      const yakin = (a) => hypot(a.x - P[0], a.z - P[1]) < 0.22 && abs(a.q[0] * q[0] + a.q[1] * q[1] + a.q[2] * q[2] + a.q[3] * q[3]) > 0.9975; // ~8 derece
      if (!this.AN.some(yakin)) {
        this.AN.push({ k: kucult4(g, w, h), q: [...q], x: P[0], z: P[1], pts: F.filter((f) => f.iyi).map((f) => f.p), devre: this.devre });
        if (this.AN.length > 18) this.AN.splice(3, 1);
      }
    }
    // yerde izlenecek köşe yok (düz renk zemin): bakılan yönler yine de akılda tutulur, hızlı dönüşten sonra yön bunlardan bulunur
    if (tut) this.kor = 0;
    if (!tut && (!this.kor || !this.AN.length) && this.guven <= 0.05 && this.anN % 4 === 0 && (!w1 || abs(w1) < 0.4) && this.AN.length < 18) {
      const k = kucult4(g, w, h);
      if (!this.AN.some((a) => abs(a.q[0] * q[0] + a.q[1] * q[1] + a.q[2] * q[2] + a.q[3] * q[3]) > 0.9975) && !(this.benzer(k)[0]?.c > 0.8))
        this.AN.push({ k, q: [...q], x: P[0], z: P[1], pts: [], devre: this.devre });
    }
    this.L = this.L.filter((p) => (p.gor = undefined) || p.kac < 10);
    // yeni köşeler: yalnızca zeminden, ekrana yayılarak
    if ((tut ? S.n < 26 && (this.sira = (this.sira || 0) + 1) % (S.n < 12 ? 1 : 3) === 0 : !n || (this.guven <= 0.05 && this.kopuk > 1.6)) && maske) {
      if (!tut && this.guven <= 0.05 && this.kopuk > 1.6) ((this.L = []), this.devre++, (this.kopuk = 0));
      const C = koseler();
      for (const [, X, Y] of C.slice(0, 40)) {
        const e = yer(P, q, X, Y);
        if (!e || e[2] > 4.5) continue;
        if (this.L.some((p) => hypot(p.x - e[0], p.z - e[1]) < 0.04 + 0.05 * e[2])) continue;
        const t = al(X, Y);
        if (t.kontrast > KN) this.L.unshift({ x: e[0], z: e[1], t, ox: 0, oy: 0, uz: e[2], kac: 0, yas: 0 });
      }
      if (this.L.length > 140) this.L.length = 140;
      // ilk köşeler: hayvan konar konmaz telefon başka yana dönerse dönülecek yer bilinsin
      if (!this.AN.some((b) => b.pts.length) && this.L.length > 9) this.AN.push({ k: kucult4(g, w, h), q: [...q], x: P[0], z: P[1], pts: [...this.L], devre: this.devre });
    }
    return tut || (this.guven > 0.05 && this.L.length) ? { x: P[0], z: P[1], q, tut, yerBul } : null;
  }
}
