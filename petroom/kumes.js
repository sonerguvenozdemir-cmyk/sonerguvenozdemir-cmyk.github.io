// Tavuk: yumurta. Yuvasına gider, döner, kabarıp oturur, gıdaklar; kalkınca yumurta yuvada durur.
// Yumurta düğmeyle ya da yuvaya dokununca alınır; tavuk kendi kendine de yumurtlar ve yumurta alınana kadar yuvada bekler.
import * as T from "three";
import { Civciv } from "./civciv.js";
const { sin, cos, min, max, PI, atan2, hypot } = Math,
  TAU = 2 * PI,
  zar = (a, b) => a + Math.random() * (b - a),
  yum = (a, b, x) => {
    const t = min(1, max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
const uret = (t) => () => (t = (t * 16807) % 2147483647) / 2147483647;
/* ---- yumurta: gerçek biçimi (bir ucu sivri), krem kahve, ince benekli ---- */
export function yumurtaYap(r) {
  const g = new T.SphereGeometry(1, 64, 48),
    p = g.attributes.position,
    d = new Float32Array(p.count * 3),
    c = new T.Color(),
    a = new T.Color("#d9a57a"),
    b = new T.Color("#e9c3a0"),
    k = new T.Color("#b67a50"),
    z = uret(77),
    B = Array.from({ length: 90 }, () => {
      const y = z() * 2 - 1,
        f = z() * TAU,
        q = Math.sqrt(1 - y * y);
      return [q * cos(f), y, q * sin(f), 0.9955 + z() * 0.004];
    });
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      w = p.getZ(i);
    c.copy(a).lerp(b, 0.5 + 0.5 * sin(x * 3 + y * 2.2 + w * 4));
    let n = 0;
    for (const q of B) n = max(n, yum(q[3], q[3] + 0.0025, x * q[0] + y * q[1] + w * q[2]));
    c.lerp(k, 0.42 * n).toArray(d, i * 3);
    const e = 0.76 * (1 - 0.13 * y - 0.03 * y * y);
    p.setXYZ(i, x * e, y, w * e);
  }
  g.setAttribute("color", new T.BufferAttribute(d, 3));
  g.computeVertexNormals();
  g.scale(r, r, r);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: "#fff", vertexColors: true, roughness: 0.48, metalness: 0 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
/* ---- saman yuva: ortası çukur, kenarı örülmüş gibi ---- */
export function yuvaYap(r) {
  const z = uret(19),
    n = 900,
    a = new T.InstancedMesh(new T.BoxGeometry(1, 0.0026, 0.0036), new T.MeshStandardMaterial({ color: "#fff", roughness: 1 }), n),
    q = new T.Object3D(),
    c = new T.Color(),
    R = ["#a8925c", "#8f7a49", "#bba671", "#766338", "#9c8a5e"];
  for (let i = 0; i < n; i++) {
    const b = z() * TAU,
      dip = i < 270,
      f = z() * TAU,
      e = Math.sqrt(z()),
      u = dip ? Math.sqrt(z()) * r * 0.72 : r * (0.8 + 0.2 * e * cos(f)),
      y = dip ? 0.008 + 0.02 * (u / r) ** 2 + z() * 0.008 : r * 0.17 * (1 + 0.95 * e * sin(f)) + 0.004;
    q.position.set(u * cos(b), y, u * sin(b));
    q.rotation.set(zar0(z, 0.25), -b + PI / 2 + zar0(z, dip ? 1.4 : 0.42), zar0(z, dip ? 0.12 : 0.3), "YXZ");
    q.scale.set(r * (dip ? 0.5 + z() * 0.4 : 0.42 + z() * 0.45), 1, 0.7 + z() * 0.7);
    q.updateMatrix();
    a.setMatrixAt(i, q.matrix);
    a.setColorAt(i, c.set(R[i % 5]));
  }
  a.castShadow = a.receiveShadow = true;
  a.frustumCulled = false;
  const g = new T.Mesh(
      new T.TorusGeometry(r * 0.8, r * 0.15, 10, 36).rotateX(PI / 2),
      new T.MeshStandardMaterial({ color: "#6f5c34", roughness: 1 }),
    ),
    d = new T.Mesh(new T.CircleGeometry(r * 0.8, 36).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: "#75623a", roughness: 1 }));
  g.position.y = r * 0.15;
  g.receiveShadow = d.receiveShadow = true;
  d.position.y = 0.007;
  const kok = new T.Group();
  kok.add(d, g, a);
  return { kok, ad: "yuva", r, h: 0.02 };
}
const zar0 = (z, a) => (z() * 2 - 1) * a;

/* ---- odadaki yuva ---- */
const YR = 0.031; // yumurtanın yarı boyu (metre): tavuğa göre gerçek ölçüsünde
export function yuvaKur(s) {
  const e = yuvaYap(0.19 * (0.4 + 0.6 * (s.olcek || 1))),
    y = (e.yum = yumurtaYap(YR));
  y.visible = false;
  y.rotation.set(0, 0.6, PI / 2 - 0.12);
  y.position.set(0.012, 0.014 + YR * 0.76, -0.02);
  e.kok.add(y);
  e.tik = tik;
  s.koyEsya("yuva", e, 0);
  y.visible = !!s.can.yuvada;
}
// her karede: alınan yumurta yaydan geçerek bakana uçar, varınca sepete girer
function tik(s, dt) {
  s.civ?.guncelle(dt);
  const u = this.ucan;
  if (!u) {
    this.yum.visible = !!s.can.yuvada;
    return;
  }
  u.t += dt;
  const k = min(1, u.t / 1.35),
    g = s.cevre.goz(),
    d = new T.Vector3(g.x - u.a.x, 0, g.z - u.a.z),
    L = d.length() || 1;
  d.multiplyScalar(max(0, L - 0.42) / L);
  const q = yum(0, 1, k),
    b = new T.Vector3(u.a.x + d.x, g.y - 0.2, u.a.z + d.z);
  u.m.position.lerpVectors(u.a, b, q);
  u.m.position.y += 0.16 * sin(PI * q);
  u.m.rotation.set(0, 0.6 + 2.2 * q, (PI / 2 - 0.12) * (1 - q));
  u.m.scale.setScalar(k > 0.86 ? max(0.01, 1 - (k - 0.86) / 0.14) : 1);
  if (k >= 1) {
    u.m.removeFromParent();
    this.ucan = null;
    s.urunVer("yumurta");
  }
}
// yuvadaki yumurtayı bakana yollar; yumurta yoksa false
export function yumurtaUcur(s) {
  const e = s.esyalar.yuva;
  if (!e || e.ucan) return !!e?.ucan;
  if (!s.can.yuvada) return false;
  const m = yumurtaYap(YR);
  e.yum.updateWorldMatrix(true, false);
  m.position.setFromMatrixPosition(e.yum.matrixWorld);
  s.hazirMal(m);
  s.esyaKok.add(m);
  s.can.yuvada = 0;
  e.yum.visible = false;
  e.ucan = { m, a: m.position.clone(), t: 0 };
  if (!s.can.uyuyor) s.h3.bakY = 0;
  s.olay("durum");
  return true;
}

/* ---- hareketler ---- */
// yuvanın içine girer, bir iki döner, oturur
function* yuvayaOtur(s, tur = true) {
  const e = s.esyalar.yuva;
  if (!e) return; // yuvaya boş yer yok
  yield* s.kalk();
  const d = atan2(s.pos.x - e.p.x, s.pos.z - e.p.z),
    u = e.r + s.onu() * 0.75;
  if (hypot(s.pos.x - e.p.x, s.pos.z - e.p.z) > e.r * 0.5) {
    yield* s.yol(e.p.x + sin(d) * u, e.p.z + cos(d) * u, 1.15, "yuva");
    yield* s.don(atan2(e.p.x - s.pos.x, e.p.z - s.pos.z), 1.5);
    if (tur) yield* s.oyna("otla", 1.3); // samanı gagasıyla düzeltir
    yield* s.kay(e.p.x, e.p.z, atan2(e.p.x - s.pos.x, e.p.z - s.pos.z), 1.2);
  }
  if (tur) {
    yield* s.don(s.yon + 2.2, 1.7);
    yield* s.oyna("esele", 1.6);
  }
  yield* s.don(s.yandan(0.95), 1.5);
  s.h3.yatis = 1;
  yield* s.bekle(2);
}
// yuvadan iner, dönüp yumurtasına bakar
function* yuvadanIn(s) {
  if (!s.esyalar.yuva) return;
  const e = s.esyalar.yuva,
    b = s.bakis() + 0.5 * (Math.random() < 0.5 ? 1 : -1),
    u = e.r + s.onu() * 0.9;
  yield* s.kalk();
  let x = e.p.x + sin(b) * u,
    z = e.p.z + cos(b) * u;
  if (s.cevre.kisit2) [x, z] = s.cevre.kisit2(x, z, s.gen * 0.6);
  yield* s.don(b, 1.2);
  yield* s.kay(x, z, b, 1.6);
}
// kisa: yumurta hemen alınacaksa bakıp seslenmeyi atlar
export function* yumurtla(s, kisa = false) {
  const e = s.esyalar.yuva;
  if (!e || s.can.yuvada) return;
  yield* yuvayaOtur(s);
  s.cevre.cal(s);
  yield* s.oyna("kulucka", kisa ? 4.2 : 6);
  s.can.yuvada = 1; // altında; kalkınca görünür
  s.olay("yumurta");
  yield* s.bekle(0.3);
  yield* yuvadanIn(s);
  if (kisa) return;
  yield* s.don(atan2(e.p.x - s.pos.x, e.p.z - s.pos.z), 1.4);
  s.kalp(3, "yildiz");
  yield* s.oyna("yumurtaBak", 2.2);
  yield* s.don(s.yandan(0.7), 1.4);
  s.bak3();
  yield* s.ot(); // yumurtladığını haber verir
  s.h3.bakY = 0;
}
// yuvaya dokununca (yumurta yoksa): hazırsa yumurtlar, değilse oturup dinlenir
export function* yuvaDokun(s) {
  if (s.can.evre() >= 1 && s.can.hazir("yumurta") && !s.can.yuvada) return yield* yumurtla(s);
  yield* yuvayaOtur(s, false);
  s.bak3();
  yield* s.bekle(zar(3, 5));
  s.h3.bakY = 0;
  yield* yuvadanIn(s);
}
// toz banyosu: çömelir, iki yanına yatıp kanadıyla toz savurur, kalkıp silkinir
export function* tozBanyosu(s) {
  yield* s.don(s.yandan(1.1), 1.3);
  yield* s.oyna("esele", 2.4);
  s.h3.yatis = 1;
  yield* s.bekle(2.1);
  s.oynat("tozban", 7);
  const t0 = s.t;
  let y = 0;
  yield (dt) => {
    const u = s.t - t0;
    if (u > 0.8 && u < 6.2 && (y -= dt) < 0) {
      y = 0.05;
      const a = zar(0, TAU),
        r = s.gen * zar(0.35, 0.75);
      s.isr.at("toz", new T.Vector3(s.pos.x + sin(a) * r, s.ev.y + 0.02, s.pos.z + cos(a) * r), {
        v: new T.Vector3(sin(a) * zar(0.05, 0.25), zar(0.15, 0.5), cos(a) * zar(0.05, 0.25)),
        boy: zar(0.006, 0.016) * s.olc ** 0.5,
        omur: zar(0.5, 0.9),
        g: 1.3,
        renk: ["#b99a72", "#a88a63", "#c9ad86"][Math.floor(zar(0, 3))],
      });
    }
    return u >= 7;
  };
  yield* s.kalk();
  yield* s.oyna("silkin", 2.2);
}
// civciv kısa kısa koşuşturur, arada kanat çırpıp zıplar, cıvıldar
export function* kosustur(s) {
  const n = 2 + Math.floor(zar(0, 2.9)),
    e = s.ev;
  let a = s.yon;
  for (let i = 0; i < n; i++) {
    a += zar(0.7, 1.9) * (i % 2 ? 1 : -1);
    const u = zar(0.3, 0.62);
    let x = s.pos.x + sin(a) * u,
      z = s.pos.z + cos(a) * u;
    // evinden uzaklaştıysa geriye koşar
    if (hypot(x - e.x, z - e.z) > 0.75) {
      a = atan2(e.x - s.pos.x, e.z - s.pos.z) + zar(-0.4, 0.4);
      x = s.pos.x + sin(a) * u;
      z = s.pos.z + cos(a) * u;
    }
    if (s.cevre.kisit2) [x, z] = s.cevre.kisit2(x, z, s.gen * 0.7 + 0.05);
    for (const q of s.engeller()) {
      const d = hypot(x - q.x, z - q.z) || 0.01;
      if (d < q.r + 0.05) {
        x = q.x + ((x - q.x) / d) * (q.r + 0.09);
        z = q.z + ((z - q.z) / d) * (q.r + 0.09);
      }
    }
    yield* s.yol(x, z, zar(1.9, 2.5));
    if (Math.random() < 0.4) yield* s.oyna("zipla", 0.8);
    else yield* s.bekle(zar(0.15, 0.5));
  }
  yield* s.don(s.yandan(0.5), 1.5);
  s.bak3();
  s.cevre.cal(s);
  yield* s.oyna("kanatCirp", 1.5);
  s.h3.bakY = 0;
}
// yemlenme: eşeler, bir adım geri çekilip açtığı yere bakar, gagalar
export function* esele(s) {
  const n = Math.random() < 0.5 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const u = zar(2.2, 2.8);
    s.oynat("esele", u);
    yield* s.bekle(u - 0.35);
    const g = s.gen * zar(0.35, 0.5);
    s.oynat("otla", 2.6); // başını kaldırmadan geri çekilir
    yield* s.kay(s.pos.x - sin(s.yon) * g, s.pos.z - cos(s.yon) * g, s.yon, 0.55);
    yield* s.bekle(1.9);
  }
  yield* s.bekle(0.3);
}
// civciv olduğu yere çöker, gözleri kapanır, başı düşer; biraz sonra uyanıp gerinir
export function* kestir(s) {
  const h = s.h3;
  yield* s.oyna("silkin", 1.6);
  h.yatis = 1;
  yield* s.bekle(1.8);
  h.uyku = 1;
  yield* s.bekle(zar(5, 8));
  h.uyku = 0;
  yield* s.bekle(1.1);
  yield* s.kalk();
  yield* s.oyna("gerin", 2.4);
}
// civcivini gezdirir: yuvada altından çıkar, annesiyle dolaşıp yemlenir, yine altına girer
export function* gezdir(s) {
  s.gezer = true;
  // modeli ilk seferde iner; geç gelirse sonraki sefere hazır olur, oda kapandıysa atılır
  s.yavruIn ||= s.yavruYap().then(
    (m) => (s.bitti ? m.at() : (s.civ = new Civciv(s, m))),
    () => (s.yavruIn = null),
  );
  yield* yuvayaOtur(s, false);
  const t1 = s.t + 8;
  yield () => s.civ || s.t > t1;
  if (!s.civ) return yield* yuvadanIn(s);
  const c = s.civ;
  if (!c.kok.visible) {
    c.yan = cos(s.bakis() - s.yon - PI / 2) > 0 ? 1 : -1; // bakana dönük yanından çıkar
    c.gizlen();
    c.cik("goz");
    s.oynat("kulucka", 3);
    yield* s.bekle(1.6);
    c.ot();
    yield* s.bekle(1.8);
  }
  c.ne = "yaninda";
  yield* s.oyna("yumurtaBak", 2);
  yield* yuvadanIn(s);
  s.kalp(3);
  for (let i = 0; i < 3; i++) {
    const a = s.yon + zar(-0.9, 0.9),
      u = zar(0.35, 0.55);
    let x = s.pos.x + sin(a) * u,
      z = s.pos.z + cos(a) * u;
    if (hypot(x - s.ev.x, z - s.ev.z) > 0.6) ((x = s.ev.x + zar(-0.15, 0.15)), (z = s.ev.z + zar(-0.15, 0.15)));
    yield* s.yol(x, z, 0.75);
    yield* s.don(s.bakis() - c.yan * (PI / 2 - zar(0.1, 0.8)), 1.3); // civciv bakana dönük yanda kalır
    if (i === 1) c.ot();
    yield* i === 1 ? esele(s) : s.oyna("otla", 3.4);
  }
  yield* civcivTopla(s);
}
// yuvaya oturur, civciv altına girer
function* civcivTopla(s) {
  const c = s.civ;
  s.gezer = true;
  yield* yuvayaOtur(s, false);
  c.ne = "altina";
  const t2 = s.t + 5;
  s.oynat("kulucka", 3);
  yield () => c.ne === "altinda" || s.t > t2;
  if (c.ne !== "altinda") c.gizlen();
  s.kalp(3);
  yield* s.bekle(1.5);
  s.gezer = false;
  yield* yuvadanIn(s);
}
// kendi hâlindeyken tavuğa özgü işler; bir şey yaptıysa true
export function* kendiHali(s) {
  const c = s.can;
  if (c.evre() < 1) {
    if (s.t < (s.kosSon ?? 5)) return false;
    s.kosSon = s.t + zar(11, 20);
    // birkaç koşudan sonra yorulup kestirir
    if ((s.kosN = (s.kosN || 0) + 1) % 3 === 0) yield* kestir(s);
    else yield* kosustur(s);
    return true;
  }
  // iş yarıda kesildiyse civciv ortada kalmaz
  if (s.civ?.kok.visible) {
    yield* civcivTopla(s);
    return true;
  }
  if (!c.yuvada && c.evre() >= 1 && c.hazir("yumurta") && s.t > (s.yumSon ?? 14)) {
    s.yumSon = s.t + 60;
    yield* yumurtla(s);
    return true;
  }
  if (s.t > (s.tozSon ?? 40) && Math.random() < 0.25) {
    s.tozSon = s.t + 70;
    yield* tozBanyosu(s);
    return true;
  }
  if (s.t > (s.eseSon ?? 8) && Math.random() < 0.4) {
    s.eseSon = s.t + zar(16, 26);
    yield* esele(s);
    return true;
  }
  return false;
}
export const KUMES = {
  *civciv(s) {
    if (!(yield* s.esyaGelsin("yuva"))) return;
    if (s.yavruYap) yield* gezdir(s);
  },
  *yumurta(s) {
    const e = yield* s.esyaGelsin("yuva");
    if (!e) return; // yuvaya görülen boş yer yok
    if (!s.can.yuvada) yield* yumurtla(s, true);
    else yield* s.don(atan2(e.p.x - s.pos.x, e.p.z - s.pos.z), 1.5);
    yield* s.bekle(0.4);
    yumurtaUcur(s);
    s.bak3();
    yield* s.bekle(1.5);
    s.h3.bakY = 0;
    yield* s.sevin(false);
  },
};
export const ESYA = {
  // düğme resmi civcivin kendisidir (ikonhay.mjs); burada yalnız yer tutar
  yumurta: (r) => {
    const m = yumurtaYap(r),
      kok = new T.Group();
    m.position.y = r;
    m.rotation.z = -0.22;
    kok.add(m);
    return { kok };
  },
};
