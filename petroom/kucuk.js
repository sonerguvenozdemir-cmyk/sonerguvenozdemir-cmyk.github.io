// Köpek, tavşan ve penguenin hünerleri. KUCUK: düğmeyle istenenler; KENDI: hayvanın canı isteyince kendiliğinden yaptıkları
import * as T from "three";
import { yum, yakla } from "./hayvan.js";
const { sin, cos, min, max, PI, hypot, sqrt, atan2 } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  zar = (a, b) => a + Math.random() * (b - a),
  ihtimal = (p) => Math.random() < p;

// eşyalara ve odanın kenarına çarpmadan en uzağa gidilebilen yön
function* acikYon(s, ist) {
  const E = s.engeller(),
    al = s.alan() * 1.1,
    b0 = s.bakis(),
    L = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    let d = 0;
    for (; d < ist; d += 0.06) {
      const x = s.pos.x + sin(a) * (d + 0.06),
        z = s.pos.z + cos(a) * (d + 0.06);
      if (hypot(x - s.ev.x, z - s.ev.z) > al || E.some((e) => hypot(x - e.x, z - e.z) < e.r + s.gen * 0.2)) break;
    }
    L.push([a, d, d - 0.45 * max(0, cos(a - b0 - PI)) - 0.25 * max(0, cos(a - b0) - 0.8)]);
  }
  L.sort((p, q) => q[2] - p[2]);
  const [a, d] = L[0];
  if (d < 0.15) return { yon: a, bos: 0 };
  const q = yield* s.cevre.yokla(s, [a], d);
  return { yon: a, bos: min(d, q.bos) };
}
// eşyalara değmeden uzanacağı kadar boş en yakın yere geçer
function* ferah(s, pay = 0.55) {
  const L = Object.entries(s.esyalar).filter(([ad, e]) => e?.p && ad !== "top"),
    bos = (x, z) => min(9, ...L.map(([ad, e]) => hypot(x - e.p.x, z - e.p.z) - (ad === "tunel" ? max(e.r, (e.l || 0) / 2) : e.r) - s.en * pay)),
    X = s.pos.x,
    Z = s.pos.z;
  if (bos(X, Z) > 0) return;
  const Q = [];
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      u = s.alan() * 0.95 * sqrt((i + 0.5) / 40),
      x = s.ev.x + sin(a) * u,
      z = s.ev.z + cos(a) * u;
    Q.push([x, z, hypot(x - X, z - Z) - 6 * min(0, bos(x, z))]);
  }
  Q.sort((p, q) => p[2] - q[2]);
  yield* s.yol(Q[0][0], Q[0][1], 1);
}
function* otur(s) {
  s.h3.otur = 1;
  yield () => s.h3.oturS > 0.98;
}
function toz(s, p, n = 1, tur = "kirinti") {
  for (let i = 0; i < n; i++)
    s.isr.at(tur, V(p.x + zar(-0.03, 0.03), s.ev.y + 0.01, p.z + zar(-0.03, 0.03)), {
      v: V(zar(-0.12, 0.12) - sin(s.yon) * 0.25, zar(0.2, 0.45), zar(-0.12, 0.12) - cos(s.yon) * 0.25),
      boy: zar(0.006, 0.011),
      omur: 0.7,
      g: 2.2,
    });
}
// iki ayağını toplayıp bir yere atlar (minderin üstüne, minderden aşağı)
function* atla(s, x, z, h) {
  const a = s.pos.clone(),
    y0 = s.kat,
    u = hypot(x - a.x, z - a.z),
    b = max(0.09, s.S * 0.45),
    sure = 2 * sqrt((2 * (b + Math.abs(h - y0) * 0.5)) / 9.8) * 1.12;
  yield* cok(s);
  let t = 0;
  s.katKilit = true;
  s.katTut = 0;
  s.h3.hava = true;
  yield (dt) => {
    t = min(sure, t + dt);
    const q = t / sure;
    s.pos.x = a.x + (x - a.x) * q;
    s.pos.z = a.z + (z - a.z) * q;
    s.kat = y0 + (h - y0) * q + 4 * b * q * (1 - q);
    return t >= sure;
  };
  s.h3.hava = false;
  s.kat = h;
  s.katKilit = false;
}
function* cok(s) {
  s.h3.oyna("cokSicra", 0.95);
  yield* s.bekle(0.27 * sqrt(s.olc));
}

export const KUCUK = {
  /* köpek: oturur, patisini uzatır */
  *pati(s) {
    yield* s.don(s.yandan(0.28), 1.5);
    s.bak3();
    yield* otur(s);
    s.h3.oyna("pati", 3.6);
    yield* s.bekle(0.9);
    s.kalp(3);
    s.cevre.cal(s);
    yield* s.bekle(2.8);
    yield* s.oyna("kuyruk", 1.8);
    s.can.oyna(0.1);
    s.olay("durum");
    yield* s.kalk();
    yield* s.sevin(false);
  },
  /* köpek: çocuğun önünden top fırlar; koşup alır, geri getirip önüne bırakır, oturup yenisini bekler */
  *getir(s) {
    if (!s.can.oyuncak.includes("top")) s.can.oyuncak.push("top");
    if (!s.esyalar.top) s.koyOyuncak("top");
    const e = s.esyalar.top;
    if (!e) return s.olay("zeminAz");
    yield* s.don(s.yandan(0.25), 1.6);
    s.bak3();
    yield* s.oyna("kuyruk", 1);
    const k = s.cevre.goz(),
      a = atan2(k.x - s.ev.x, k.z - s.ev.z),
      y = ihtimal(0.5) ? 1 : -1,
      b = a + PI + 0.5 * y; // köpeğin yanından odanın içine
    // çocuğun önünde görülen boş zemin nerede bitiyorsa oradan (öndeki koltuğun üstünden değil)
    let u = min(s.alan() * 0.92, max(0.2, hypot(k.x - s.ev.x, k.z - s.ev.z) - 0.35));
    while (u > 0.2 && !s.gorulen(e, s.ev.x + sin(a + 0.25 * y) * u, s.ev.z + cos(a + 0.25 * y) * u)) u -= 0.1;
    e.git = null;
    e.p.x = s.ev.x + sin(a + 0.25 * y) * u;
    e.p.z = s.ev.z + cos(a + 0.25 * y) * u;
    e.b = 0.3;
    e.al = 0;
    e.v.set(sin(b) * 1.15, 1.3, cos(b) * 1.15);
    e.serbest = true;
    s.h3.bakY = 0;
    yield* s.bekle(0.35);
    yield* s.topGetir();
    s.can.oyna(0.12);
    s.olay("durum");
  },
  /* tavşan: sevinçten havaya zıplayıp gövdesini burar */
  *hopla(s) {
    const { yon, bos } = yield* acikYon(s, 1.3);
    if (bos > 0.3) yield* s.don(yon, 1.4);
    s.bak3();
    yield* s.bekle(0.15);
    s.h3.bakY = 0;
    const n = 3,
      v = min(0.55, bos / n / 0.46);
    for (let i = 0; i < n; i++) {
      const q = s.h3.oyna("binki", 1.1);
      q.yan = i % 2 ? -1 : 1;
      const t0 = s.t;
      yield (dt) => {
        const u = (s.t - t0) / Math.sqrt(s.olc);
        s.v = u > 0.27 && u < 0.69 ? v : 0;
        return u >= 1.1;
      };
      s.v = 0;
      if (i === 1) s.kalp(2);
    }
    s.can.oyna(0.12);
    s.olay("durum");
    yield* s.don(s.yandan(0.5), 1.3);
    s.bak3();
    s.kalp(3);
    yield* s.oyna("dikil", 3.4);
    s.h3.bakY = 0;
  },
  /* penguen: koşup karnının üstünde kayar */
  *kaygan(s) {
    const { yon, bos } = yield* acikYon(s, 1.9);
    if (bos < 0.55) {
      yield* KENDI.dans(s);
      return;
    }
    yield* s.don(yon, 1.4);
    const h = s.h3,
      a = s.pos.clone(),
      L = bos,
      en = min(1.05, sqrt(2 * 0.62 * L)) * 0.95;
    let t = 0;
    s.cevre.cal(s);
    yield (dt) => {
      t += dt;
      const u = hypot(s.pos.x - a.x, s.pos.z - a.z),
        kal = max(0, L - u);
      if (u > min(0.22, L * 0.18) || t > 0.9) h.kayis = 1;
      const v = min(en * (0.35 + 0.65 * yum(0, 1.1, t)), sqrt(2 * 0.62 * kal));
      s.v = yakla(s.v, v, 9, dt);
      return kal < 0.02 || (t > 1.4 && s.v < 0.06) || t > 6;
    };
    s.v = 0;
    yield* s.bekle(0.35);
    yield* s.oyna("bak", 1.8);
    h.kayis = 0;
    yield () => h.kaySS < 0.01;
    yield* s.oyna("silk", 1.8);
    s.can.oyna(0.12);
    s.olay("durum");
    yield* s.don(s.yandan(0.5), 1.4);
    yield* s.sevin(false);
  },
};

export const KENDI = {
  /* köpek */
  *oturBak(s) {
    yield* s.don(s.yandan(zar(0.3, 0.9)));
    yield* otur(s);
    for (const a of ["bak", "yan", "kulak"]) {
      s.bak3();
      yield* s.oyna(a, zar(2.4, 3.2));
      s.h3.bakY = 0;
      yield* s.bekle(zar(0.3, 1));
    }
    yield* s.kalk();
  },
  *gobek(s) {
    // sırtüstü döner, göbeğini sevdirir
    yield* ferah(s);
    yield* s.don(s.yandan(1.25));
    s.h3.yatis = 1;
    yield () => s.h3.yatS > 0.99;
    yield* s.bekle(0.4);
    const q = s.h3.oyna("gobek", 5.2);
    q.yan = Math.sin(s.bakis() - s.yon) > 0 ? -1 : 1; // göbeği kişiye bakar
    yield* s.bekle(2);
    s.kalp(3);
    yield* s.bekle(3.4);
    yield* s.kalk();
    yield* s.oyna("silkin", 1.8);
  },
  *kuyrukKov(s) {
    const y = ihtimal(0.5) ? 1 : -1,
      n = zar(2.6, 3.4),
      q = s.h3.oyna("kuyrukKov", n + 0.5);
    q.yan = y;
    let t = 0;
    yield (dt) => {
      t += dt;
      s.w = yakla(s.w, y * 3.4 * yum(0.15, 0.6, t) * yum(n, n - 0.5, t), 7, dt);
      return t >= n;
    };
    s.w = 0;
    yield* s.bekle(0.4);
    yield* s.oyna("silkin", 1.7);
    s.bak3();
    yield* s.oyna("kuyruk", 1.8);
    s.h3.bakY = 0;
  },
  *kasin(s) {
    yield* ferah(s);
    yield* otur(s);
    yield* s.oyna("kasin", zar(3, 4.2));
    yield* s.bekle(0.4);
    yield* s.kalk();
    if (ihtimal(0.5)) yield* s.oyna("silkin", 1.8);
  },
  *uzan(s) {
    // olduğu yere uzanır, çenesini patilerine koyup gözüyle izler; ses gelince başını kaldırır
    yield* ferah(s);
    yield* s.don(s.yandan(zar(0.3, 0.9)));
    s.h3.yatis = 1;
    yield () => s.h3.yatS > 0.99;
    for (let i = 0; i < 2; i++) {
      yield* s.oyna("cenePati", zar(6, 9));
      s.bak3();
      yield* s.oyna(ihtimal(0.5) ? "yan" : "kulak", zar(2, 2.8));
      s.h3.bakY = 0;
    }
    yield* s.kalk();
  },
  *sesDuy(s) {
    // bir ses duyar: donup kalır, kulak kesilir, sesten yana döner, başını yana eğer
    const y = ihtimal(0.5) ? 1 : -1;
    s.h3.bakY = 38 * y;
    yield* s.oyna("dinle", 1.6);
    s.h3.bakY = 0;
    yield* s.don(s.yon + 0.9 * y, 1.5);
    yield* s.oyna("dinle", 1.8);
    yield* s.oyna("yan", 2.4);
    if (ihtimal(0.4)) s.cevre.cal(s);
    yield* s.oyna("kuyruk", 1.6);
  },
  *izSur(s) {
    // burnu yerde koku izler: döne dolaşa yürür, bir yerde durup iyice koklar
    s.h3.iz = 1;
    yield* s.bekle(0.8);
    for (let i = 0; i < 3; i++) {
      const { yon, bos } = yield* acikYon(s, 0.7);
      if (bos < 0.15) break;
      yield* s.don(yon + zar(-0.3, 0.3), 0.8);
      const u = min(bos, zar(0.35, 0.65));
      yield* s.git(s.pos.x + sin(s.yon) * u, s.pos.z + cos(s.yon) * u, 0.55);
      yield* s.bekle(zar(0.6, 1.4));
    }
    s.h3.iz = 0;
    yield* s.oyna(ihtimal(0.5) ? "silkin" : "bak", 1.9);
  },
  *topTasi(s) {
    if (s.esyalar.top) yield* s.topGetir();
  },
  *sevincZip(s) {
    yield* s.don(s.yandan(0.4), 1.5);
    s.bak3();
    s.cevre.cal(s);
    yield* s.oyna("reverans", 1.8);
    yield* s.oyna("sevincZip", 2.4);
    s.h3.bakY = 0;
  },
  *oyunaCagir(s) {
    // oyun reveransı: eğilir, fırlayıp dönüverir, yeniden eğilip bekler
    yield* s.don(s.yandan(0.55), 1.6);
    s.bak3();
    yield* s.oyna("reverans", 2.1);
    s.cevre.cal(s);
    yield* s.oyna("sevincZip", 1.2);
    s.h3.bakY = 0;
    yield* s.don(s.yandan(-0.55), 1.9);
    s.bak3();
    yield* s.oyna("reverans", 2.8);
    s.kalp(1);
    yield* s.oyna("kuyruk", 1.6);
    s.h3.bakY = 0;
  },
  /* tavşan */
  *dikilDinle(s) {
    // bir ses duyar: donar, arka ayaklarına dikilip dinler, öbür yana dönüp bir daha dinler
    const y = ihtimal(0.5) ? 1 : -1;
    yield* s.oyna("kulak", 1.4);
    s.h3.bakY = 26 * y;
    yield* s.oyna("dikil", 3.6);
    s.h3.bakY = 0;
    yield* s.don(s.yon - 0.8 * y, 1.3);
    yield* s.oyna("dikil", 3.2);
    yield* s.oyna("kokla", 1.8);
  },
  *kaz(s) {
    yield* s.oyna("kokla", 1.4);
    s.h3.oyna("kaz", 3.4);
    const t1 = s.t + 3.4;
    let d = 0.5;
    yield (dt) => {
      if ((d -= dt) < 0 && s.t < t1 - 0.6) {
        d = 0.16;
        toz(s, s.agizDunya());
      }
      return s.t >= t1;
    };
    yield* s.oyna("kokla", 1.8);
  },
  *devril(s) {
    // keyfi yerindeyse yatar ve yana devrilir
    yield* ferah(s);
    yield* s.don(s.yandan(zar(0.5, 1.1)));
    s.h3.yatis = 1;
    yield () => s.h3.yatS > 0.99;
    yield* s.bekle(zar(0.6, 1.5));
    const q = s.h3.oyna("devril", zar(7, 10));
    q.yan = Math.sin(s.bakis() - s.yon) > 0 ? -1 : 1; // karnı kişiye bakar
    yield* s.bekle(q.sure * sqrt(s.olc) + 0.2);
    yield* s.kalk();
    if (ihtimal(0.6)) yield* s.oyna("yuzYika", 4.5);
  },
  *yuzYika(s) {
    yield* s.don(s.yandan(zar(0.4, 1)));
    yield* s.oyna("yuzYika", zar(5, 6.5));
  },
  *hopla(s) {
    yield* KUCUK.hopla(s);
  },
  *minderde(s) {
    // minderinin üstüne atlar, oradan bakınır, sonra iner
    const e = s.esyalar.yatak;
    if (!e) return;
    const a = atan2(s.pos.x - e.p.x, s.pos.z - e.p.z),
      u = e.r + s.en * 0.42;
    yield* s.yol(e.p.x + sin(a) * u, e.p.z + cos(a) * u, 1);
    yield* s.don(atan2(e.p.x - s.pos.x, e.p.z - s.pos.z), 1.4);
    if (hypot(e.p.x - s.pos.x, e.p.z - s.pos.z) > u * 1.4) return;
    yield* atla(s, e.p.x, e.p.z, e.h * 0.85);
    yield* s.bekle(0.3);
    yield* s.don(s.yandan(0.5));
    yield* s.oyna("dikil", 3.6);
    if (ihtimal(0.5)) yield* s.oyna("yuzYika", 5);
    const b = s.bakis() + zar(-0.6, 0.6);
    yield* s.don(b, 1.3);
    yield* atla(s, e.p.x + sin(b) * u, e.p.z + cos(b) * u, 0);
    yield* s.bekle(0.3);
  },
  /* penguen */
  *bakim(s) {
    // tüylerini düzeltir: bir yanı, başını silker, öbür yanı; sonunda bütün gövdesiyle silkelenir
    yield* s.don(s.yandan(zar(0.4, 0.9)));
    const y = ihtimal(0.5) ? 1 : -1;
    for (const q of [y, -y]) {
      s.h3.oyna("temizle", 4.2).yan = q;
      yield* s.bekle(4.3);
      yield* s.oyna("basSilk", 1.3);
    }
    yield* s.oyna("silk", 2.2);
  },
  *esne(s) {
    yield* s.don(s.yandan(zar(0.3, 0.8)));
    yield* s.oyna("esne", 3.4);
    yield* s.bekle(0.3);
    yield* s.oyna("basSilk", 1.3);
  },
  *kaygan(s) {
    yield* KUCUK.kaygan(s);
  },
  *bagir(s) {
    // gagasını göğe kaldırıp kanatlarını açarak seslenir, sonra selam verir
    yield* s.don(s.yandan(0.5), 1.3);
    s.bak3();
    s.oynat("bagir", 7.5);
    yield* s.bekle(1.5);
    s.h3.bakY = 0;
    s.cevre.cal(s);
    yield* s.bekle(6.2);
    s.bak3();
    yield* s.oyna("basSalla", 1.8);
    s.h3.bakY = 0;
  },
  *pesinden(s) {
    // paytak paytak çocuğa doğru yürür, önünde durup başını iki yana yatırır
    const k = s.bakis(),
      q = yield* s.cevre.yokla(s, [k], 0.8);
    if (q.bos > 0.25) {
      const u = min(0.7, q.bos);
      yield* s.yol(s.pos.x + sin(k) * u, s.pos.z + cos(k) * u, 1.1);
    }
    yield* s.don(s.yandan(0.15), 1.2);
    s.bak3();
    yield* s.oyna("yan", 2.8);
    if (ihtimal(0.5)) yield* s.oyna("kanatCirp", 1.8);
    s.h3.bakY = 0;
  },
  *dans(s) {
    yield* s.don(s.yandan(0.3), 1.4);
    s.bak3();
    s.cevre.cal(s);
    s.h3.oyna("dans", 5);
    yield* s.bekle(2.5);
    s.kalp(2);
    yield* s.bekle(2.7);
    s.h3.bakY = 0;
  },
  *balikYakala(s) {
    // havadan gelen balığı gagasıyla kapar
    yield* s.don(s.yandan(0.35), 1.4);
    const b = balikYap(max(0.07, (0.13 * s.S) / 0.6)),
      k = s.bakis();
    s.gecici = b;
    s.hazirMal(b);
    b.visible = false;
    s.esyaKok.add(b);
    const o = Math.sqrt(s.olc),
      t0 = s.t,
      tu = 0.99 * o,
      bas = 0.36 * o,
      p0 = V(s.pos.x + sin(k + 0.5) * 0.75, s.ev.y + 0.12, s.pos.z + cos(k + 0.5) * 0.75);
    s.h3.oyna("yakala", 2.4);
    yield () => {
      const t = s.t - t0,
        m = s.agizDunya(),
        u = min(1, max(0, (t - bas) / (tu - bas)));
      b.visible = t > bas;
      if (u < 1) {
        b.position.lerpVectors(p0, m, u);
        b.position.y += 4 * (0.16 + 0.5 * s.S) * u * (1 - u) * 0.8;
        b.rotation.set(u * 7, k, 0);
        b.scale.setScalar(b.boy * min(1, u * 6));
      } else {
        // yutar: balık gagadan aşağı kayar
        const y = min(1, (t - tu) / (0.55 * o)),
          ic = s.bogazDunya(0.26, 0.0);
        b.position.lerpVectors(m, ic, yum(0.25, 1, y));
        b.rotation.set(-1.2, s.yon, 0);
        b.scale.setScalar(b.boy * (1 - 0.75 * yum(0.35, 1, y)));
        if (y >= 1) b.visible = false;
      }
      return t >= 2.4 * o;
    };
    b.removeFromParent();
    s.gecici = null;
    s.can.oyna(0.06);
    s.bak3();
    yield* s.oyna("kanatCirp", 1.8);
    s.h3.bakY = 0;
  },
};
// hangi hayvan neleri kendiliğinden yapar
export const HEVES = {
  kopek: ["oturBak", "gobek", "kuyrukKov", "topTasi", "sevincZip", "kasin", "uzan", "sesDuy", "izSur", "oyunaCagir"],
  tavsan: ["kaz", "yuzYika", "hopla", "minderde", "devril", "dikilDinle"],
  penguen: ["kaygan", "dans", "balikYakala", "bagir", "pesinden", "bakim", "esne"],
};

function balikYap(b) {
  const p = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    p.push(new T.Vector2(0.17 * sin(PI * u ** 0.75) ** 0.8 * (1 - u * 0.25) + 0.001, 0.5 - u));
  }
  const g = new T.LatheGeometry(p.reverse(), 16);
  g.scale(0.5, 1, 1);
  const m = new T.MeshStandardMaterial({ color: "#8ea9bd", roughness: 0.3, metalness: 0.2, side: T.DoubleSide }),
    s = new T.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.1, 0.12, 0.2, 0.24);
  s.quadraticCurveTo(0, 0.15, -0.2, 0.24);
  s.quadraticCurveTo(-0.1, 0.12, 0, 0);
  const a = new T.Mesh(g, m),
    k = new T.Mesh(new T.ShapeGeometry(s), new T.MeshStandardMaterial({ color: "#6d8ba1", roughness: 0.5, side: T.DoubleSide })),
    o = new T.Group();
  k.rotation.set(PI, PI / 2, 0);
  k.position.y = -0.42;
  o.add(a, k);
  o.traverse((x) => (x.castShadow = true));
  o.boy = b;
  o.scale.setScalar(b);
  return o;
}
export const ESYA = {};
