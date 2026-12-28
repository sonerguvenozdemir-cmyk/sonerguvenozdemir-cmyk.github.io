// Bir odada yaşayan hayvan: yer, içer, oynar, dolaşır, uyur, büyür. Kararlarını açlığına, uykusuna ve odadaki eşyalara göre verir.
import * as T from "three";
import { yum, yakla, ara, FIL_TUR, YAP_TUR } from "./hayvan.js";
import { Canli } from "./kamera3.js";
import { evHiz } from "./dinamik.js";
import { Harita } from "./harita.js";
import * as E from "./esya.js";
import { Yasam, OYUNCAK, YEMEK, HUNER, yatan } from "./yasam.js";
import { HUNER_IS } from "./huner.js";
import { kartalSinif } from "./yuksek.js";
import * as TV from "./kumes.js";
import { ISCI, saksiKur } from "./isci.js";
import { yunKur, yunBoy, memeTak, memeKur, HAL } from "./ciftlik.js";
import { KENDI, HEVES } from "./kucuk.js";
import { battaniye } from "./sepet.js";
const { sin, cos, abs, min, max, PI, hypot, atan2, sqrt, floor, round } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const sar = (a) => atan2(sin(a), cos(a)),
  zar = (a, b) => a + Math.random() * (b - a),
  sec = (L) => L[Math.floor(Math.random() * L.length)],
  ihtimal = (p) => Math.random() < p;
// ekrandan kalkan eşyanın çizim belleği geri verilir; aynı eşya yeniden gelirse kendiliğinden yeniden yüklenir
const bosalt = (k) =>
  k.traverse((x) => {
    x.geometry?.dispose();
    for (const m of [x.material].flat())
      if (m) {
        m.map?.dispose();
        m.dispose();
      }
    if (x.isInstancedMesh) x.dispose();
  });
// zemini görülene kadar bekleyebilen eşyalar (top hayvanın yanına düşer, daldaki meyve ile sepeti hüner getirir)
const BEKLER = new Set(["kap", "su", "yatak", "yuva", "havuz", "basamak", "tunel", "cicek", "kutuk"]);
// odadaki gerçek eşyayla ilgilenenler (mobilyaIlgi)
const MERAKLI = new Set(["kopek", "keci", "geyik", "koyun", "at", "inek", "tavsan", "penguen", "tavuk"]);
const KEYIFLI = {
  kopek: ["kuyruk", "sevincZip"],
  inek: ["basSalla", "kuyruk"],
  at: ["basAt", "esele"],
  koyun: ["zipla", "kulak"],
  keci: ["yanZip", "zipla"],
  tavsan: ["dikil", "binki"],
  geyik: ["kulak", "zipla"],
  fil: ["selam", "sallan"],
  deve: ["basSalla", "yan"],
  zurafa: ["basSalla", "kulak"],
  penguen: ["kanatCirp", "dans"],
  kartal: ["silkin", "kanatCirp"],
  tavuk: ["kanatCirp", "silkin"],
};
const BOSTA = {
  kopek: "kokla bak yan gerin silkin kulak",
  inek: "bak kuyruk kulak gevis sinek gevis sinek",
  at: "bak esele sinek silkin basAt ayakDinle",
  koyun: "bak kulak gevis silkin ayakVur",
  keci: "bak yan esele yanZip gevis silkin dikil ayakVur",
  tavsan: "kulak kokla dikil bak",
  geyik: "bak kulak kaldir silkin dinle",
  fil: "sallan kulakCirp hortumKokla kulak hortum bak",
  deve: "gevis gevisBak gevis bak basSalla yan",
  zurafa: "bak kuyruk kulak yalan",
  penguen: "temizle bak kanatCirp silk esne basSilk",
  kartal: "bak temizle silkin basSalla",
  tavuk: "esele esele temizle silkin gerin kanatCirp otla tekAyak tekAyak",
};
const HOSNUT = ["fil", "zurafa", "deve", "geyik"]; // sevilince yüzü ve duruşu "hosnut" hareketiyle değişir
const KACAN = { geyik: 2.6, keci: 2.6, tavsan: 1.5, koyun: 2.2, tavuk: 2, at: 2.3 }; // dokununca üç karşılığından biri: oyun gibi kaçıp döner (hız katı)
const TEKME = ["at", "deve", "zurafa"];
const CIFTCI = ["inek", "at", "koyun", "keci"];
Object.assign(KENDI, HAL);
Object.assign(HEVES, {
  inek: ["yalan", "sinekKov", "kosZip"],
  at: ["eseleAt", "yalan", "sinekKov"],
  koyun: ["kosZip", "yalan"],
  keci: ["kosZip", "yalan", "tosla"],
});
const OTLAYAN = ["inek", "at", "koyun", "keci", "geyik", "deve", "tavuk"];

export class Evcil extends Canli {
  // can: Yasam; olay(ad): ekrana haber verir; hazirla(malzeme): gerçek eşyaların arkasında kalmasını sağlar
  constructor(h, h3, oda, cevre, { can, olay = () => {}, hazirla = (m) => m, yavruYap }) {
    super(h, h3, oda, cevre);
    this.can = can;
    this.olay = olay;
    this.hazirla = hazirla;
    this.yavruYap = yavruYap;
    this.olcul?.();
    const S = { S: this.S, en: this.en, gen: this.gen, H: this.H, hiz0: this.hiz0, don0: this.don0 };
    this.asil = S;
    this.pos = V();
    this.yer = V();
    this.ev = V();
    this.on = 0;
    this.kat = 0;
    this.esyalar = {};
    this.esyaKok = new T.Group();
    this.isr = new E.Isaretler(this.esyaKok);
    this.zSay = 0;
    this.canSay = 0;
    this.canTik = 0;
    this.olculen = {};
    if (this.id === "koyun") {
      yunKur(h3);
      yunBoy(h3, can.doluluk("yun"));
    }
    if (this.id === "inek") memeKur(h3);
    if (this.id === "keci") memeTak(h3, (m) => this.hazirla(m));
    this.boyla(true);
    this.gor = 0;
    this.ayriydi = can.ayri();
  }
  // büyüdükçe bütün ölçüler değişir
  boyla(ilk) {
    const o = this.can.boy() * this.olcek; // olcek: odaya göre ev boyu (kamera3 boyUydur), konunca değişmez
    if (!ilk && abs(o - this.olc) < 0.004) return false;
    this.olc = o;
    const A = this.asil,
      h = this.h3;
    for (const k of ["S", "en", "gen", "H"]) this[k] = A[k] * o;
    // ev boyunda adım biraz daha canlıdır: yalnız √boy ile küçülen hız yavaş çekim gibi duruyordu
    this.hiz0 = A.hiz0 * sqrt(o) * evHiz(o) * (this.id === "penguen" ? 1.15 : 1);
    this.don0 = A.don0 / sqrt(o);
    h.oran = o;
    h.basOl = h.a.basSabit ? 1 : this.can.bas();
    h.boynuz(yum(0.12, 1, this.can.buyume));
    h.memeBoy?.(this.can.buyume);
    this.kok.scale.setScalar(o);
    // ağzın yetiştiği yer: yem kabı ve hayvanın duracağı uzaklık buna göre
    const olc = (ad, kat, s = 1.7) => {
      h.har = [];
      h.olcum = 1;
      h.yeKat = kat;
      h.oyna(ad, 60);
      const u = V(),
        t = V();
      let n = 0;
      for (let i = 0; i < s * 60 + 40; i++) {
        h.guncelle(1 / 60);
        if (i > s * 60) {
          t.add(h.agizYer(u));
          n++;
        }
      }
      h.har = [];
      h.olcum = 0;
      return t.multiplyScalar(o / n);
    };
    h.pos.set(0, 0, 0);
    h.yon = 0;
    h.yerles(true);
    const yp = h.yapKat;
    h.yapKat = this.id === "zurafa" ? -4 : 0;
    h.yeKat = 1;
    const a = olc("ye", 1);
    this.agizY = max(0.0, a.y - 0.02 * o);
    this.agizZ = a.z;
    const d = olc("yaprak", 1);
    this.yapY = d.y;
    this.yapZ = d.z;
    if (this.id === "kopek") {
      h.har = [];
      for (let i = 0; i < 60; i++) h.guncelle(1 / 60);
      // ağzı topun hizasına inecek kadar eğilir (yavrunun başı iridir, daha az eğilir)
      h.alK = 1;
      for (let n = 0; n < 14; n++) {
        h.har = [];
        h.oyna("yerdenAl", 2);
        for (let i = 0; i < 57; i++) h.guncelle(1 / 60);
        // ağzın ortası topun ortasının bir parmak üstüne, burnu yere değmeden
        const r = 0.038 * (0.88 + 0.12 / this.olc),
          d = V(0, 0.007 - r, -0.135 * h.boy),
          u = d.length(),
          b = h.agizYer(V()),
          y = b.y;
        b.add(d.transformDirection(h.Dl[h.bas]).multiplyScalar(u));
        this.alZ = b.z * o;
        if ((b.y > r + 0.013 && y > 0.045) || h.alK < 0.62) break;
        h.alK -= 0.03;
      }
      h.har = [];
    }
    const g = olc("durt", 1, 0.02);
    this.dz = max(this.en * 0.5, h.kutu.max.z * o * 0.82);
    h.yerles(true);
    for (let i = 0; i < 50; i++) h.guncelle(1 / 60);
    return true;
  }
  kabR() {
    const k = this.ek(),
      r = max(0.085, min(0.24, 0.07 + this.asil.S * 0.11)) * (0.62 + (0.38 * this.olc) / k) * k * (this.h3.a.basSabit ? 0.78 : 1),
      B = this.h3.B;
    if (!["kopek", "tavsan"].includes(this.id)) return r;
    return max(0.05 * k, min(r, this.agizZ - (B[0].n.z + B[0].tz) * this.olc - 0.02)); // patisi kabın içine girmez
  }
  /* -- eşyalar -- */
  // hayvanın bu odadaki ölçeği (kamera yazar): eşyalar da onunla küçülür
  ek() {
    return this.olcek || 1;
  }
  // ekranın yedide birinden çoğunu kaplayacak eşya küçük kurulur; y: boyunun yarıçapına oranı
  enCok(r, y) {
    const g = this.cevre.goz?.();
    if (!g || !this.cevre.harita?.()) return r;
    const d = max(1, g.distanceTo(this.ev)),
      e = max(0.2, min(1, (g.y - this.ev.y) / d));
    return min(r, d * sqrt(0.105 / (2 * (2 * e + y))));
  }
  dunya(q) {
    const c = cos(this.on),
      s = sin(this.on);
    return V(this.ev.x + q[0] * c + q[1] * s, this.ev.y, this.ev.z - q[0] * s + q[1] * c);
  } // [sağ, öne]
  yerel(p) {
    const c = cos(this.on),
      s = sin(this.on),
      x = p.x - this.ev.x,
      z = p.z - this.ev.z;
    return [+(x * c - z * s).toFixed(3), +(x * s + z * c).toFixed(3)];
  }
  duzen(ad) {
    const k = this.ek(),
      u = 0.42 * (0.4 + 0.6 * k) + this.asil.en * 0.42 * k,
      L = {
        kap: this.can.kap.tur === "agac" ? [-u * 1.35, -u * 0.2] : [-u * 0.82, u * 0.5], // ağaççık hayvanın yanında durur, önünde değil
        su: [u * 0.82, u * 0.5],
        yatak: [-u * 0.55, -u * 0.95],
        top: OYUNCAK[this.id].length > 1 ? [u * 0.1, u * 0.95] : [u * 0.95, -u * 0.6],
        havuz: [u * 1.05, -u * 0.8],
        basamak: [u * 1.05, -u * 0.7],
        tunel: [u * 1.0, -u * 0.6],
        yuva: [u * 0.55, -u * 1.15],
        cicek: [-u * 1.25, -u * 0.1],
        bitki: [u * 1.3, -u * 0.25],
        sepet: [u * 0.05, u * 1.05],
      };
    return this.can.yer[ad] || L[ad];
  }
  // shader ısınması için her tür malzemeden birer örnek (kamera3.js isit)
  isitma() {
    const k = new T.Group(),
      I = new E.Isaretler(k);
    for (const a of new Set(["su", "havuz", ...(YEMEK[this.id] || []), ...(OYUNCAK[this.id] || [])])) k.add(E.esyaYap(a, 0.1).kok);
    k.add(E.balon(0.1));
    const e = E.etiket("1");
    if (e) k.add(e);
    this.hazirMal(k);
    I.at("kalp", V());
    I.at("damla", V());
    return k;
  }
  koyEsya(ad, e, don = 0) {
    const eski = this.esyalar[ad];
    if (this.bek?.[ad]) {
      bosalt(this.bek[ad].kok);
      delete this.bek[ad];
    }
    if (eski) {
      eski.kok.removeFromParent();
      if (eski !== e) bosalt(eski.kok);
    }
    e.kok.traverse((x) => {
      if (x.material)
        for (const m of [x.material].flat())
          if (!m.hz) {
            this.hazirla(m);
            m.hz = 1;
          }
    });
    e.p = eski && !eski.git ? eski.p.clone() : this.dunya(this.duzen(ad));
    e.elle = eski?.elle;
    e.gordu = eski?.gordu;
    if (this.cevre.kisit2) [e.p.x, e.p.z] = this.cevre.kisit2(e.p.x, e.p.z, e.r + 0.03);
    const H = this.cevre.harita?.();
    // top duvarın öbür yanına düşmez
    if (ad === "top" && H) for (let i = 0; i < 12 && !(H.duzMu(this.ev.x, this.ev.z, e.p.x, e.p.z, e.r) && H.bak(e.p.x, e.p.z) === 0 && this.cevre.yerGor?.(e.p.x, e.p.z, e.r) !== false); i++) e.p.lerp(this.ev, 0.12);
    e.kok.position.copy(e.p);
    e.kok.rotation.y = this.on + don;
    e.kok.scale.setScalar(0.01);
    e.don = don;
    e.b = 0;
    this.esyaKok.add(e.kok);
    this.esyalar[ad] = e;
    if (!eski && this.duzeldi && this.cevre.harita?.()) this.esyaCik(true, ad); // sonradan gelen eşya baştan boş bir yerde belirir
    return e;
  }
  kur() {
    // odaya girince bütün eşyalar yerinde
    const c = this.can;
    this.koyKap();
    this.koySu();
    this.koyYatak();
    for (const o of c.oyuncak) this.koyOyuncak(o);
    if (this.id === "tavuk") TV.yuvaKur(this);
    if (c.cicek != null) saksiKur(this);
    this.cikar(true);
  }
  // odaya girerken: önce kap ve su, sonra yer kaldıkça ötekiler; sığmayan ya da yeri görülmeyen bekler
  sade() {
    return !!this.cevre.harita?.() || this.cevre.kip?.() === "resim";
  }
  cikar() {
    this.kurT = this.t;
    if (!this.sade()) return;
    // ilk gelişte yalnız kap ve su: ötekiler sırası gelince, yer genişse çıkar
    if (!this.can.uyuyor) for (const ad of ["yatak", "yuva", "top", "havuz", "basamak", "tunel", "cicek"]) if (this.esyalar[ad] && !(ad === "yuva" && this.can.yuvada)) this.beklet(ad);
    if (!this.cevre.harita?.()) return;
    const L = Object.keys(this.esyalar).filter((ad) => BEKLER.has(ad)),
      B = {};
    for (const ad of L) {
      B[ad] = this.esyalar[ad];
      delete this.esyalar[ad];
    }
    for (const ad of L) {
      this.esyalar[ad] = B[ad];
      this.esyaCik(true, ad);
    }
  }
  // yer çıkana kadar odadan kalkar
  beklet(ad) {
    const e = this.esyalar[ad];
    e.kok.removeFromParent();
    delete this.esyalar[ad];
    (this.bek ||= {})[ad] = e;
    e.sil = e.git = e.b0 = null;
    e.gordu = 0;
    e.kotu = 0;
    if (e.o) ((e.r /= e.o), (e.o = 1));
  }
  // sırası geldi mi: ilk dakika en çok üç eşya; havuz yalnız istenince ya da çok geniş yerde
  sirada(ad) {
    if (!this.sade() || ad === "kap" || ad === "su" || ad === "kutuk" || this.istendi?.has(ad)) return true;
    const t = this.t - (this.kurT ?? 0),
      yatar = ad === "yatak" || ad === "yuva";
    if (yatar && this.can.uyuyor) return true;
    if (t < (yatar ? 25 : ad === "top" ? 45 : ad === "cicek" ? 60 : 75)) return false;
    if (t < 60 && Object.values(this.esyalar).filter((e) => !e.sil).length > 2) return false;
    if (t - (this.sonCik ?? -99) < 12) return false;
    const H = this.cevre.harita?.();
    if (ad === "havuz") return !!H && H.acik(this.ev.x, this.ev.z, 1.15, 0.8);
    return true;
  }
  // sırasını bekleyen eşya bir hüner için gerekince çıkar; görülen boş yer yoksa haber verir, null döner
  *esyaGelsin(ad) {
    (this.istendi ||= new Set()).add(ad);
    const t1 = this.t + 4;
    this.cikSay = 0;
    if (!this.esyalar[ad]) yield () => (this.esyalar[ad] && !this.esyalar[ad].sil) || this.t > t1 || !this.bek?.[ad];
    if (!this.esyalar[ad]) this.olay("zeminAz");
    return this.esyalar[ad] || null;
  }
  // büyük eşya kişiyle hayvanın arasında durmaz
  onde(ad, x, z) {
    const e = this.esyalar[ad],
      g = this.cevre.goz?.();
    if (!e || !g || !this.sade() || ((ad === "kap" || ad === "su") && !e.ust) || ad === "top") return false;
    const dx = g.x - this.ev.x,
      dz = g.z - this.ev.z,
      L = hypot(dx, dz) || 1,
      a = ((x - this.ev.x) * dx + (z - this.ev.z) * dz) / L,
      b = abs((x - this.ev.x) * dz - (z - this.ev.z) * dx) / L;
    const R = max(e.r, e.ust || 0);
    // yanda da durabilir ama kişiye hayvandan daha yakın olmaz: önde büyür, ekranı kaplar
    return a > R * 0.4 || (a > -0.1 * this.S && b < R + this.en * 0.45);
  }
  // boylu eşya (ağaç, saksı) hayvanla aynı bakış çizgisinde durmaz: yoksa ağaç hayvanın kafasından çıkmış gibi görünür. pay: gövdenin yarısı ve bir baş boyu
  cizgide(e, x, z, hx, hz, pay = this.en * 0.42 + this.S * 0.12) {
    const g = this.cevre.goz?.();
    if (!g || !e?.ust || !this.sade()) return false;
    const dx = hx - g.x,
      dz = hz - g.z,
      L = hypot(dx, dz) || 1,
      a = ((x - g.x) * dx + (z - g.z) * dz) / L,
      b = abs((x - g.x) * dz - (z - g.z) * dx) / L;
    return a > 0.2 && (b * L) / a < (e.ust * L) / a + pay;
  }
  // bekleyenlerden biri: zemin görüldükçe çıkar
  bekleyenCik() {
    const L = Object.keys(this.bek || {}).filter((ad) => this.sirada(ad));
    if (!L.length) return false;
    const ad = L[(this.bekSay = ((this.bekSay ?? -1) + 1) % L.length)],
      e = this.bek[ad];
    delete this.bek[ad];
    e.p.copy(this.dunya(this.duzen(ad)));
    this.esyalar[ad] = e;
    this.esyaKok.add(e.kok);
    if (ad === "top") this.topYer(e);
    else this.esyaCik(true, ad);
    if (this.esyalar[ad] !== e) return false;
    if (!e.gordu) {
      this.beklet(ad);
      return false;
    }
    e.b0 = 0;
    e.oG = null;
    e.kok.position.copy(e.p);
    e.kok.scale.setScalar(0.01);
    if (ad !== "kap" && ad !== "su" && ad !== "kutuk") this.sonCik = this.t - (this.kurT ?? 0);
    return true;
  }
  // top da görülen boş zeminde, hiçbir şeye değmeden belirir
  topYer(e) {
    this.titiz = true;
    const ok = this.yerUygun("top", e.p.x, e.p.z, true, 0.05) && this.gorulen(e, e.p.x, e.p.z),
      q = ok ? [e.p.x, e.p.z] : this.yerAra("top", e.p.x, e.p.z, true);
    this.titiz = false;
    if (!q) return;
    e.p.x = q[0];
    e.p.z = q[1];
    e.p.y = this.ev.y;
    e.v?.set(0, 0, 0);
    e.gordu = 1;
  }
  koyYatak() {
    const r = max(this.en * 0.56, this.gen * 0.9, 0.2 * this.ek()) * (yatan(this.id) ? 1 : this.id === "penguen" ? 1.3 : 0.8),
      m = ["kopek", "tavsan"].includes(this.id),
      e = m ? E.minder(r * 1.15) : E.samanYatak(r);
    if (this.can.ortu != null) {
      // yünden örtü: samanı bastırır, minderin kenarından sarkar
      const b = battaniye(e.r, this.can.ortu, m);
      if (!m) for (const x of e.kok.children) x.scale.y *= 0.5;
      e.kok.add(b.kok);
      e.h = b.h;
    }
    return this.koyEsya("yatak", e);
  }
  // telefon yerini unuttu: eşyalar toplanır, hayvan yeniden konunca hepsi baştan kurulur
  kaldir() {
    this.tasir = this.suda = this.kul = this.haric = null;
    this.katKilit = false;
    this.kat = 0;
    this.zip = 0;
    if (this.civ) this.civ.kok.visible = false;
    for (const ad in this.esyalar) this.esyalar[ad].kok.removeFromParent();
    this.esyalar = {};
    this.bek = {};
    this.esyaKok.removeFromParent();
  }
  koyKap() {
    const c = this.can,
      y = c.kap.tur === "agac" ? this.yapY : this.agizY;
    const e = this.koyEsya("kap", E.yemKabi(c.kap.tur, this.kabR(), y, max(0.07, this.agizY * 1.05)));
    e.kalan(c.kap.kalan);
    return e;
  }
  koySu() {
    const e = this.koyEsya("su", E.suKabi(this.kabR(), this.agizY));
    e.kalan(this.can.sukap);
    return e;
  }
  koyOyuncak(o) {
    const S = this.asil,
      k = this.ek(),
      q = (0.3 + (0.7 * this.olc) / k) * k,
      r = o === "top" ? (this.id === "kopek" ? 0.038 * (0.12 + (0.88 * this.olc) / k) * k : max(0.06, min(0.16, 0.05 + S.S * 0.1) * q)) : 0;
    const e = this.koyEsya(
      o,
      o === "top"
        ? E.top(r)
        : o === "havuz"
          ? E.havuz(this.enCok(max(0.32 * k, min(0.62, S.S * 0.6) * q), 0.6))
          : o === "basamak"
            ? E.basamak(max(0.6 * k, S.en * 0.95 * q), 0.15 * q)
            : E.tunel(S.H * 1.75 * k, 0.85 * k),
      o === "tunel" ? PI / 2 + 0.35 : 0.2,
    );
    if (o === "top") e.v = V();
    return e;
  }
  // zeminin ölçüsü düzelince eşyalar da onunla iner çıkar
  zeminDegisti() {
    for (const ad in this.esyalar) if (ad !== "top") this.esyalar[ad].kok.position.y = this.ev.y;
  }
  /* -- yerleştirme: eşya mobilyanın, öbür eşyanın ya da hayvanın içine konmaz -- */
  // gövdenin yerdeki izi: art ayaklardan ön ayaklara üç daire
  govde(ic = 0.3, x = this.pos.x, z = this.pos.z, yon = this.yon) {
    const k = this.h3.kutu,
      B = this.h3.B,
      on = B.length > 2 ? B[0].n.z : k.max.z * 0.4,
      ar = B.length > 2 ? B[2].n.z : k.min.z * 0.4,
      r = max(0.04, this.gen * ic);
    return [on, (on + ar) / 2, ar].map((u) => [x + sin(yon) * u * this.olc, z + cos(yon) * u * this.olc, r]);
  }
  icinde(e, x, z, pay = 0) {
    // basamak ve tünel dikdörtgendir, ötekiler yuvarlak; dönüş: ne kadar içeride (artı) ve hangi yana çıkılır
    const dx = x - e.p.x,
      dz = z - e.p.z;
    if (e.b_ || e.l) {
      const a = e.kok.rotation.y,
        c = cos(a),
        s = sin(a),
        X = dx * c - dz * s,
        Z = dx * s + dz * c,
        ex = (e.b_ ? e.b_ / 2 : e.ic * 0.95) + pay,
        ez = (e.b_ ? e.b_ / 2 : e.l / 2) + pay,
        u = ex - abs(X),
        w = ez - abs(Z);
      if (u < w) return [u, Math.sign(X || 1) * c, -Math.sign(X || 1) * s];
      return [w, Math.sign(Z || 1) * s, Math.sign(Z || 1) * c];
    }
    const u = hypot(dx, dz) || 1e-3;
    return [e.r + pay - u, dx / u, dz / u];
  }
  // eşyanın oturacağı yer gerçekten görülmüş boş zemin mi; bakanla arasında onu örten eşya var mı
  gorulen(e, x, z) {
    const H = this.cevre.harita?.();
    if (!H) return true;
    // seyrek ölçülmüş yerde tek boş kalan hücre çevresinden tamamlanır
    const gor = (x, z) => {
      const b = H.bak(x, z);
      if (b !== 0.5) return b === 0;
      return [0.08, -0.08].reduce((n, d) => n + (H.bak(x + d, z) === 0) + (H.bak(x, z + d) === 0), 0) > 2;
    };
    const gz = this.cevre.yerGor?.(x, z, e.r);
    if (!gor(x, z) || gz === false || this.cevre.onAcik?.(this.ev.x, this.ev.z, x, z, e.r) === false) return false;
    let n = 0,
      t = 0;
    for (const [k, m] of [
      [e.r * 0.5, 6],
      [e.r * 0.92, 10],
      [e.r + 0.05, 10],
    ])
      for (let i = 0; i < m; i++, t++) if (gor(x + sin((i / m) * TAU) * k, z + cos((i / m) * TAU) * k)) n++;
    if (n < t * 0.86) return false;
    const g = this.cevre.goz(),
      u = hypot(x - g.x, z - g.z),
      y = g.y - this.ev.y;
    if (u < 0.5) return false;
    // göz orayı şu an açıkça zemin görüyorsa önü kapalı değildir: haritadaki boşluksuz sandalye, arkasında görünen yeri de kapatıyordu, kap çıkamıyordu
    // hayvanın yanaşacağı pay da görünmeli: yoksa kap sandalyenin tam kenarına konuyor, yerken yarısı arkada kalıyordu
    if (gz === true && this.cevre.yerGor(x, z, e.r + this.en * 0.3) === true) return true;
    for (let i = u - e.r - 0.05; i > 0.35; i -= 0.08)
      if (H.bak(g.x + ((x - g.x) * i) / u, g.z + ((z - g.z) * i) / u, max(0, y * (1 - i / u))) === 1) return false;
    return true;
  }
  // yalnız odaya bakar: mobilyanın ya da duvarın içine giren, arkasında kalan yer uygun değildir
  duvarUygun(e, x, z) {
    const H = this.cevre.harita?.();
    if (!H) return true;
    if (H.N) return H.yalnizEsya(() => this.duvarBak(H, e, x, z));
    return this.duvarBak(H, e, x, z);
  }
  duvarBak(H, e, x, z) {
    if (H.kapali(x, z, e.r * 0.98)) return false;
    // görülmemiş yer ve hayvanla arasında engel olan yer (koltuğun içi, arkası) sayılmaz
    if (!H.duzMu(this.ev.x, this.ev.z, x, z, 0.02)) return false;
    if (H.sabit)
      for (let i = 0; i < 5; i++)
        if (
          H.bak(x + sin(i * 1.26) * e.r * 0.7, z + cos(i * 1.26) * e.r * 0.7) !== 0 &&
          H.karanlik(x + sin(i * 1.26) * e.r * 0.7, z + cos(i * 1.26) * e.r * 0.7)
        )
          return false;
    return true;
  }
  yerUygun(ad, x, z, duvar = true, pay = 0.03) {
    const e = this.esyalar[ad];
    if (duvar && !this.duvarUygun(e, x, z)) return false;
    // sağma ve kırkmanın yeri (ciftlik.js yerAc): kova su kabının içinde duruyor, yün suya düşüyordu
    if (this.isYer && (ad === "kap" || ad === "su") && this.isYer.some(([a, b, r]) => hypot(a - x, b - z) < r + e.r)) return false;
    for (const k in this.esyalar) {
      const q = this.esyalar[k];
      if (k === ad || k === "top" || (ad === "top" && !this.titiz) || q.sil) continue;
      if (hypot((q.git?.[0] ?? q.p.x) - x, (q.git?.[1] ?? q.p.z) - z) < q.r + e.r + pay) return false;
    }
    // yatak da ayaktaki hayvanın altında belirmez; bir kez çıkınca üstüne basılabilir
    const yatar = (ad === "yatak" || ad === "yuva") && (e.gordu || this.can.uyuyor || !this.sade());
    if (!yatar && (ad !== "top" || this.titiz) && this.kul !== e && this.gor > 0)
      for (const [a, b, r] of this.govde()) if (hypot(a - x, b - z) < r + e.r) return false;
    return true;
  }
  // odadaki eşyaları gözden geçirir; yeri uymayan en yakın boş yere kayar. hemen: beklemeden yerine konur (odaya girerken)
  esyaCik(hemen = false, tek = null) {
    const H = this.cevre.harita?.(),
      t = !hemen && H && this.esyalar.top;
    if (t && !t.sil) this.gozDenet("top", t);
    for (const ad in this.esyalar) {
      const e = this.esyalar[ad];
      if (
        !e ||
        (tek && ad !== tek) ||
        e.sil ||
        ad === "top" ||
        e.tutuk ||
        e.git ||
        e === this.suda ||
        (ad === "kutuk" && !hemen && (this.ucuyor || this.tunekte?.esya === e)) || // üstünde kuş varken kütük kendiliğinden yer değiştirmez
        (this.katKilit && ad === "basamak") ||
        (ad === "tunel" && this.oyunda === e) || // içinden geçerken altından kaymaz
        (this.h3.yatS > 0.2 && (ad === "yatak" || ad === "yuva"))
      )
        continue;
      const duvar = !(e.elle && H?.sabit),
        ic = hemen || !this.kul ? 0 : -0.02;
      if (this.gozDenet(ad, e)) continue;
      if (!hemen && this.pesinden(ad, e)) continue;
      if (this.yerUygun(ad, e.p.x, e.p.z, duvar, ic) && (e.gordu || !duvar || (this.gorulen(e, e.p.x, e.p.z) && !this.onde(ad, e.p.x, e.p.z) && !this.cizgide(e, e.p.x, e.p.z, this.ev.x, this.ev.z)))) {
        e.gordu = 1;
        e.kotu = 0;
        continue;
      }
      let q = this.yerAra(ad, e.p.x, e.p.z, duvar);
      // yatak ya da havuz odaya sığmıyorsa küçülür
      const buyuk = ad === "yatak" || ad === "havuz";
      while (!q && buyuk && (e.o ?? 1) > 0.5) {
        // çok küçük oda: ikisinden yalnız biri durur, öbürü kaldırılır; gerekince geri gelir
        const b = this.esyalar[ad === "yatak" ? "havuz" : "yatak"];
        if (b && !b.sil && (e.o ?? 1) < 0.75 && hypot(b.p.x - e.p.x, b.p.z - e.p.z) < b.r + e.r) {
          const k = this.havuzIs ? "yatak" : "havuz";
          if (hemen) {
            this.esyalar[k].kok.removeFromParent();
            delete this.esyalar[k];
          } else this.esyalar[k].sil = 1;
          if (k === ad) break;
        } else {
          e.o = (e.o ?? 1) * 0.85;
          e.r *= 0.85;
          if (this.yerUygun(ad, e.p.x, e.p.z, duvar, ic) && this.gorulen(e, e.p.x, e.p.z)) q = [e.p.x, e.p.z];
        }
        q ||= this.yerAra(ad, e.p.x, e.p.z, duvar);
      }
      if (e.sil || this.esyalar[ad] !== e) continue;
      if (!q) {
        // görülen boş zemin yok: yeni eşya çıkmaz; duran eşya mobilyanın içinde kaldıysa kalkar
        if (!H || !BEKLER.has(ad) || this.kul === e || this.haric === ad) continue;
        if (hemen) {
          if (!e.gordu) this.beklet(ad);
        } else if (!this.duvarUygun(e, e.p.x, e.p.z) && (e.kotu = (e.kotu || 0) + 1) > 2) e.sil = 2;
        continue;
      }
      e.gordu = 1;
      e.kotu = 0;
      if (hemen) {
        e.p.x = e.kok.position.x = q[0];
        e.p.z = e.kok.position.z = q[1];
      } else {
        e.git = q;
        // uzağa taşınan eşya yerde kaymaz (hayvanın ayaklarının arasından geçiyordu): küçülüp yeni yerinde açılır
        if (!e.elle && hypot(q[0] - e.p.x, q[1] - e.p.z) > 0.25) e.sekT = 1;
      }
    }
  }
  // hayvan başka yana geçti, mama ve su ekranın dışında kaldı: kimse görmeden hayvanın yanındaki görülen yere gelir (kişinin koyduğu yerinde kalır)
  pesinden(ad, e) {
    const K = this.cevre.kadraj;
    if (!K || (ad !== "kap" && ad !== "su") || e.elle || e.git || !e.gordu || this.kul === e || this.haric === ad || !this.sade() || K(e.p.x, e.p.z, e.r * 2) !== false || K(this.pos.x, this.pos.z, this.en * 0.4) !== true) {
      e.disT = 0;
      return false;
    }
    if (!(e.disT ||= this.t) || this.t - e.disT < 2.2) return false;
    e.disT = this.t;
    const g = 0.04 + this.gen * 0.45;
    this.ekranda = 1;
    const p = this.dunya(this.duzen(ad)),
      q = this.yerAra2(ad, p.x, p.z, true, g, true) || this.yerAra2(ad, p.x, p.z, true, 0.03, true);
    this.ekranda = 0;
    if (!q) return false;
    e.p.x = e.kok.position.x = q[0];
    e.p.z = e.kok.position.z = q[1];
    e.b0 = 0;
    e.kok.scale.setScalar(0.01);
    return true;
  }
  // göz her bakışında eşyanın yerini yeniden sınar: iki kez üst üste mobilyada çıkan eşya kalkar, görülen boş zeminde yeniden belirir
  gozDenet(ad, e) {
    if (ad === "top" && (e.tutuk || this.tasir === e || this.pence === e || e.v?.lengthSq() > 0.01)) return false;
    if ((!e.gordu && ad !== "top") || (e.b0 ?? 0) < 1 || this.kul === e || this.haric === ad || this.t - (e.dnT ?? -9) < 2.3 || hypot(e.p.x - this.pos.x, e.p.z - this.pos.z) < e.r) return false;
    e.dnT = this.t;
    const d = this.cevre.yerDenetle?.(e.p.x, e.p.z, e.r * 0.8) ?? { true: "zemin", false: "esya" }[this.cevre.yerGor?.(e.p.x, e.p.z, e.r * 0.6)];
    if (d === "zemin") e.dn = 0;
    if (d !== "esya" || (e.dn = (e.dn || 0) + 1) < 2) return false;
    e.dn = 0;
    e.elle = 0;
    delete this.can.yer[ad];
    e.sil = 2;
    return true;
  }
  yerAra(ad, x, z, duvar) {
    const g = 0.04 + this.gen * 0.45;
    const e = this.esyalar[ad];
    this.ekranda = 1; // önce ekranda görünen yer
    const q = this.cevre.kadraj && ((e.ust && (this.yerAra2(ad, x, z, duvar, 0.03, true, 1) || this.yerAra2(ad, x, z, duvar, 0.03, true, 0.5))) || this.yerAra2(ad, x, z, duvar, g, true) || this.yerAra2(ad, x, z, duvar, 0.03, true));
    this.ekranda = 0;
    return (
      q ||
      (e.ust && (this.yerAra2(ad, x, z, duvar, 0.03, true, 1) || this.yerAra2(ad, x, z, duvar, 0.03, true, 0.5))) ||
      this.yerAra2(ad, x, z, duvar, g, true) ||
      this.yerAra2(ad, x, z, duvar, 0.03, true) ||
      (ad === "kap" && this.esyalar[ad].ust ? this.yerAra2(ad, x, z, duvar, 0.03) : null)
    );
  }
  yerAra2(ad, x, z, duvar, pay, on = false, yan = 0) {
    const m = this.menzil();
    for (let q = 1; q < 24; q++) {
      const R = q * 0.09,
        n = 6 + q * 3,
        L = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + q,
          X = x + sin(a) * R,
          Z = z + cos(a) * R;
        if (hypot(X - this.ev.x, Z - this.ev.z) < m && !(this.ekranda && this.cevre.kadraj(X, Z, this.esyalar[ad].r * 2) === false) && !(on && this.onde(ad, X, Z)) && !(yan && this.cizgide(this.esyalar[ad], X, Z, this.ev.x, this.ev.z, yan * (this.en * 0.42 + this.S * 0.12))) && this.yerUygun(ad, X, Z, duvar, pay) && this.gorulen(this.esyalar[ad], X, Z)) L.push([X, Z]);
      }
      if (L.length) return L.sort((a, b) => hypot(a[0] - this.ev.x, a[1] - this.ev.z) - hypot(b[0] - this.ev.x, b[1] - this.ev.z))[0];
    }
    return null;
  }
  menzil() {
    return 1.1 + this.asil.en * this.ek();
  }
  // gövde bir eşyaya değiyorsa küçük adımlarla yana açılır
  acil(dt) {
    if (this.katKilit || this.suda || this.gor < 1 || this.h3.yatS > 0.05) return;
    // biraz sonra duracağı yere de bakar: dönerken ayağı kabın içine basmaz
    const G = [
      ...this.govde(),
      ...this.govde(
        0.45,
        this.pos.x + sin(this.yon) * this.v * 0.2,
        this.pos.z + cos(this.yon) * this.v * 0.2,
        this.yon + max(-0.5, min(0.5, this.w * 0.4)),
      ),
    ];
    let x = 0,
      z = 0,
      en = 0,
      es = null;
    for (const ad of ["kap", "su", "havuz", "basamak", "tunel", "cicek", "bitki", "sepet"]) {
      const e = this.esyalar[ad];
      if (!e || e === this.kul || this.haric === ad || this.haricHep) continue;
      for (const [a, b, r] of G) {
        const [d, nx, nz] = this.icinde(e, a, b, r);
        if (d > 0.004 && d > en) ((en = d), (x = nx), (z = nz), (es = e));
      }
    }
    if (!en) {
      this.acV = 0;
      return;
    }
    // kişinin dibine doğru itilmez (tepeden yalnız sırtı görünür): orada ayağının değdiği kap kayar
    const k = this.cevre.goz?.();
    if (k && (es === this.esyalar.kap || es === this.esyalar.su) && !es.ust && !es.tutuk) {
      const dx = this.pos.x - k.x,
        dz = this.pos.z - k.z;
      if (hypot(dx, dz) < 0.7 + this.en * 0.6 && x * dx + z * dz < 0) {
        const X = es.p.x - x * (en + 0.05),
          Z = es.p.z - z * (en + 0.05);
        if (!es.git && !this.cevre.harita?.()?.kapali(X, Z, es.r * 0.8)) es.git = [X, Z];
        if (es.git) return;
      }
    }
    this.acV = yakla(this.acV || 0, min(0.5, 0.1 + en * 4), 7, dt);
    const s = min(en, this.acV * dt);
    this.pos.x += x * s;
    this.pos.z += z * s;
  }
  alan() {
    return 0.85 + this.en * 0.4;
  } // oyun ve gezme alanı: küçük odaya da sığar
  engeller(haric) {
    const L = [],
      sis = this.t - (this.sisT ?? -99) < 12 ? this.sis : 0; // takıldıysa eşyaların uzağından dolaşır
    for (const ad of ["kap", "su", "havuz", "tunel", "basamak", "yuva", "cicek", "bitki", "sepet"]) {
      const e = this.esyalar[ad];
      if (e && ad !== haric) L.push({ x: e.p.x, z: e.p.z, r: e.r + this.gen * 0.45 + sis });
    }
    return L;
  }
  /* -- yürüyüş: eşyaların çevresinden dolaşır, yatıyorsa önce kalkar -- */
  *kalk() {
    const h = this.h3;
    h.uyku = 0;
    if (h.otur || h.oturS > 0.01) {
      h.otur = 0;
      yield () => h.oturS < 0.01;
    }
    if (this.id === "penguen" && (h.kayis || h.kaySS > 0.01)) {
      h.kayis = 0;
      yield () => h.kaySS < 0.01;
    }
    if (h.yatis || h.yatS > 0.01) {
      h.yatis = 0;
      yield () => h.yatS < 0.01;
      if (["kopek", "keci"].includes(this.id) && ihtimal(0.6)) yield* this.oyna("gerin", 2.4);
    }
  }
  // yolu odadan çıkıp duvarın arkasından dolanıyorsa oraya gitmez: evine doğru en yakın varılır yeri seçer
  odada(x, z) {
    const H = this.cevre.harita?.(),
      u = (a, b) => hypot(a - this.ev.x, b - this.ev.z);
    if (!H || this.ucus) return [x, z];
    const m = max(this.alan() + this.en * 0.5 + 0.4, u(this.pos.x, this.pos.z) + 0.1);
    for (const q of [1, 0.75, 0.5, 0.25, 0]) {
      const a = this.ev.x + (x - this.ev.x) * q,
        b = this.ev.z + (z - this.ev.z) * q;
      if (H.yol(this.pos.x, this.pos.z, a, b, this.iz(), this.ekler()).yol.every(([c, d]) => u(c, d) < m)) return [a, b];
    }
    return null;
  }
  *git(x, z, kat = 1, son = 0.05) {
    // kendiliğinden gezerken çocuğun ekranından çıkmaz: hedef kadrajın dışındaysa yolun ekranda kalan yerine gider
    const K = this.cevre.kadraj;
    if (K && !this.haric && !this.verIs && !this.suda && !this.oyunda && !this.tasir && !this.katKilit && !this.arabada && !this.ucus && K(x, z, this.en * 0.5) === false && K(this.pos.x, this.pos.z, this.en * 0.3)) {
      let i = 0.75;
      while (i > 0.1 && K(this.pos.x + (x - this.pos.x) * i, this.pos.z + (z - this.pos.z) * i, this.en * 0.5) === false) i -= 0.25;
      x = this.pos.x + (x - this.pos.x) * max(0, i);
      z = this.pos.z + (z - this.pos.z) * max(0, i);
    }
    const q = this.odada(x, z);
    if (!q) {
      yield* this.bekle(0.5);
      return false;
    }
    [x, z] = q;
    yield* this.kalk();
    this.kul = null;
    this.h3.dur();
    return yield* super.git(x, z, kat, son);
  }
  ekler() {
    return this.haricHep ? [] : this.engeller(this.haric);
  }
  *don(y, k) {
    if (abs(sar(y - this.yon)) < 0.09) return;
    yield* this.kalk();
    yield* super.don(y, k);
  }
  *yol(x, z, kat = 1, haric = null, son = 0.05) {
    this.haric = haric;
    const v = yield* this.git(x, z, kat, son);
    this.haric = null;
    return v;
  }
  // oda ölçülmüyorsa (resmin önünde) boş harita: eşyaların çevresinden yine dolaşılır
  haritam() {
    return this.cevre.harita?.() || (this.bosH ||= new Harita({ zemin: 0 }));
  }
  // orada o yöne baksa gövdesinin, başının ve arkasının kaç noktası mobilyanın içinde ya da görülmemiş yerde kalır
  duvarda(x, z, yon) {
    const H = this.cevre.harita?.(),
      k = this.h3.kutu;
    if (!H) return 0;
    let n = 0;
    for (const u of [k.max.z * 0.8, k.max.z * 0.4, 0, k.min.z * 0.75]) {
      const a = x + sin(yon) * u * this.olc,
        b = z + cos(yon) * u * this.olc;
      if (H.kapali(a, b, this.gen * 0.18) || (H.bak(a, b) === 0.5 && H.karanlik(a, b))) n++;
    }
    return n;
  }
  // son birkaç santim: küçük adımlarla tam yerine geçer; yer doluysa ancak sığdığı kadar
  *kay(x, z, yon, s = 1) {
    const n0 = this.duvarda(this.pos.x, this.pos.z, this.yon);
    if (hypot(x - this.pos.x, z - this.pos.z) > 0.15)
      for (let i = 1; i <= 6; i++) {
        const u = i / 6,
          X = this.pos.x + (x - this.pos.x) * u,
          Z = this.pos.z + (z - this.pos.z) * u;
        if (this.duvarda(X, Z, this.yon + sar(yon - this.yon) * u) > n0) {
          x = this.pos.x + ((x - this.pos.x) * (i - 1)) / 6;
          z = this.pos.z + ((z - this.pos.z) * (i - 1)) / 6;
          break;
        }
      }
    const a = this.pos.clone(),
      y0 = this.yon,
      dy = sar(yon - y0),
      u = hypot(x - a.x, z - a.z),
      sure = max(s, u / max(0.05, this.hiz0 * 0.7), abs(dy) / (this.don0 * 0.8));
    let t = 0;
    yield (dt) => {
      t += dt;
      const q = yum(0, 1, t / sure);
      this.pos.x = a.x + (x - a.x) * q;
      this.pos.z = a.z + (z - a.z) * q;
      this.yon = y0 + dy * q;
      return t >= sure;
    };
  }
  // orada o yöne bakıp dursa gövdesi neye ne kadar değer (0: hiçbir şeye)
  degme(x, z, yon, haric) {
    const H = this.cevre.harita?.();
    let t = 0;
    for (const [a, b, r] of this.govde(0.32, x, z, yon)) {
      for (const ad of ["kap", "su", "havuz", "basamak", "tunel", "cicek", "bitki", "sepet"]) {
        const e = this.esyalar[ad];
        if (e && ad !== haric) t += max(0, this.icinde(e, a, b, r)[0]);
      }
      if (H?.kapali(a, b, r + 0.03)) t += 0.3;
    }
    return t;
  }
  // eşyaya hangi yandan yanaşacağı: yakın, boş ve çocuğun görebileceği yan
  yanSec(e, uz, haric, d0 = null) {
    const a0 = d0 ?? atan2(e.p.x - this.pos.x, e.p.z - this.pos.z),
      k = this.cevre.goz(),
      g = atan2(k.x - e.p.x, k.z - e.p.z);
    let iyi = null;
    for (let i = 0; i < 24; i++) {
      const d = a0 + (((i + 1) >> 1) * (i % 2 ? 1 : -1) * TAU) / 24,
        x = e.p.x - sin(d) * uz,
        z = e.p.z - cos(d) * uz,
        c =
          this.degme(x, z, d, haric) * 14 +
          abs(sar(d - a0)) * 0.5 +
          (abs(sar(d - g)) > 2.5 ? 0.5 : 0) +
          (e.ust ? cos(d - g) ** 2 * 2.6 : 0) + // ağaca yandan yanaşır: yaprakların önünde sırtı dönük durmaz
          (this.cevre.harita?.() && this.cevre.yerGor && this.cevre.yerGor(x, z, 0.05) !== true ? 0.7 : 0) + // çocuğun ekranında kalan yandan yanaşır
          (this.cevre.kadraj?.(x, z, this.en * 0.5) === false ? 1.4 : 0) +
          (1 - (this.cevre.govdeGor?.(x, z, d, this.en, this.gen) ?? 1)) * 1.2 + // öndeki eşyanın arkasında kalmayan yandan
          (this.cevre.onAcik?.(this.ev.x, this.ev.z, x, z, this.gen * 0.4) === false ? 4 : 0) + // öndeki koltuğun üstünden değil
          max(0, hypot(x - this.ev.x, z - this.ev.z) - this.menzil()) * 2;
      if (!iyi || c < iyi.c) iyi = { c, d, x, z };
    }
    return iyi;
  }
  *yanas(e, uz, haric) {
    // ağzı eşyanın üstüne gelecek biçimde durur
    let q = this.yanSec(e, uz, haric);
    if (hypot(q.x - this.pos.x, q.z - this.pos.z) > this.H * 0.25 + 0.05) {
      // önce biraz açıkta hizalanır, sonra düz yanaşır
      const pay = 0.1 + this.en * 0.12,
        a = q.x - sin(q.d) * pay,
        b = q.z - cos(q.d) * pay;
      if (this.degme(a, b, q.d, haric) < 0.02) yield* this.yol(a, b, 1.1);
      else yield* this.yol(q.x, q.z, 1.1, haric);
      const y = this.yanSec(e, uz, haric);
      if (abs(sar(y.d - q.d)) < 0.6) q = y;
    }
    yield* this.don(q.d, 1.5);
    this.kul = e;
    yield* this.kay(q.x, q.z, q.d, 0.7);
  }
  // ağzı kaba yetişiyor mu; kap arada oynadıysa yeniden yanaşır, köşeye sıkışmışsa kap önüne kayar
  *yetis(e, uz, haric) {
    const fark = () => hypot(this.pos.x + sin(this.yon) * uz - e.p.x, this.pos.z + cos(this.yon) * uz - e.p.z),
      pay = max(0.03, e.r * 0.4);
    if (fark() < pay) return true;
    if (e.tutuk || e.git) {
      const t1 = this.t + 6;
      yield () => (!e.tutuk && !e.git) || this.t > t1;
    }
    yield* this.yanas(e, uz, haric);
    if (fark() < pay) return true;
    const x = this.pos.x + sin(this.yon) * uz,
      z = this.pos.z + cos(this.yon) * uz;
    if (e.tutuk || this.cevre.harita?.()?.kapali(x, z, e.r * 0.8)) return false;
    e.git = [x, z];
    const t1 = this.t + 3;
    yield () => !e.git || this.t > t1;
    return fark() < pay * 1.5;
  }
  // ağzı kabın içinde, ön ayakları kabın dışında kalacak uzaklık
  kabaUz(e) {
    const B = this.h3.B,
      on = B.length ? B[0].n.z * this.olc : 0;
    return max(this.agizZ, min(this.agizZ + e.r * 0.6, on + e.r * 1.02 + 0.025 * this.S + 0.01));
  }
  *ye() {
    const e = this.esyalar.kap,
      c = this.can,
      ag = c.kap.tur === "agac",
      fil = this.id === "fil";
    if (!e || c.kap.kalan <= 0) return;
    this.is2 = "ye";
    // ağaçta burnu yaprakların kıyısına, yerde kabın yakın yarısına gelir
    const uz = ag
      ? this.dalUz(e.r * 1.95)
      : this.h3.a.iki
        ? this.agizZ + e.r * 0.4
        : fil
          ? this.agizZ + e.r * (c.kap.tur === "ot" ? 0.3 : 0)
          : max(this.kabaUz(e), this.agizZ + e.r * (c.kap.tur === "ot" && this.h3.a.yeP ? 0.3 : this.h3.a.yeP?.a ? 0.25 : 0));
    yield* this.yanas(e, uz, "kap");
    this.h3.yeKat = this.h3.a.yeP && ["elma", "havuc"].includes(c.kap.tur) ? 0.94 : c.kap.tur === "ot" && CIFTCI.includes(this.id) ? 1.16 : 1;
    const tur = c.kap;
    let kir = 0;
    const tB = this.t; // bir oturuşta bütün kabı bitirmez: doyunca bakınır, gezer, sonra yine gelir
    this.yeAra = this.t + 45;
    for (let n = 0; n < 6 && this.t - tB < 13 && c.kap === tur && c.kap.kalan > 0 && (c.tok < 0.985 || n < 1); n++) {
      if (!(yield* this.yetis(e, uz, "kap"))) break;
      const T1 = this.h3.a.yeP?.sure ?? 1.2, // başın inmesi
        s = ag ? YAP_TUR * 3 * sqrt(this.olc) : zar(5, 7) + (T1 > 2 ? 2.5 : 0),
        t0 = this.t;
      if (fil) {
        yield* this.filLokma(2, () => (c.ye(0.17), e.kalan(c.kap.kalan)), c.kap.tur);
        this.olay("durum");
        continue;
      }
      this.oynat(ag ? "yaprak" : "ye", s);
      const t1 = this.t + s;
      yield (dt) => {
        const u = t1 - this.t;
        if (ag) {
          // kopardığı yapraklı dal ağzında küçülür
          const q = ((this.t - t0) / sqrt(this.olc)) % YAP_TUR;
          if (q > 1.3 && q < 3.8 && !this.tutulan) {
            this.tutulan = E.lokma("dal", 0.05 + 0.03 * this.S);
            this.hazirMal(this.tutulan);
            this.esyaKok.add(this.tutulan);
          }
          if (this.tutulan) {
            this.tutulan.position.copy(this.agizDunya());
            this.tutulan.rotation.y = this.yon;
            this.tutulan.scale.setScalar(max(0.05, 1 - yum(2.1, 3.8, q)));
            if (q > 3.8 || q < 1.2) {
              this.tutulan.removeFromParent();
              this.tutulan = null;
            }
          }
        }
        if (u < s - T1 && u > T1 * 0.8) {
          c.ye(dt * 0.055);
          e.kalan(c.kap.kalan);
          if ((kir -= dt) < 0) {
            kir = zar(0.35, 0.8);
            const p = this.agizDunya();
            this.isr.at(ag || c.kap.tur === "ot" || c.kap.tur === "dal" ? "ot" : c.kap.tur === "sut" ? "sut" : "kirinti", p, {
              ...this.kirintiYol(e, p),
              renk: c.kap.tur === "balik" ? "#c5d3dc" : undefined,
              boy: 0.012 + 0.008 * this.S,
              omur: 0.8,
              g: 1.6,
            });
          }
        }
        return this.t >= t1;
      };
      this.olay("durum");
      if (this.id === "kopek") {
        if (ihtimal(0.4)) yield* this.oyna(sec(["bak", "kulak"]), zar(1.6, 2.2)); // arada başını kaldırıp bakınır
      } else if (this.h3.a.yeP || CIFTCI.includes(this.id)) {
        const s = zar(1.8, 2.8);
        if (CIFTCI.includes(this.id) && ["ot", "saman", "dal"].includes(tur.tur)) yield* this.agizda(tur.tur, s);
        else yield* this.oyna("cigne", s);
      }
    }
    this.yeAra = this.t + (c.tok < 0.35 ? 9 : zar(16, 26));
    yield* this.sevin(ihtimal(0.6));
  }
  // başını kaldırıp çiğner: ağzından sarkan tutam çiğnedikçe içeri çekilir
  *agizda(tur, s) {
    const k = (this.tutulan = E.lokma(tur, (this.id === "inek" || this.id === "at" ? 0.056 : tur === "dal" ? 0.055 : 0.04) * this.olc)),
      as = tur === "ot" ? 0.022 : tur === "dal" ? 0.034 : 0.045,
      t0 = this.t;
    this.hazirMal(k);
    this.esyaKok.add(k);
    this.oynat("cigne", s);
    yield () => {
      const u = (this.t - t0) / s;
      k.position.copy(this.bogazDunya(0.03, as));
      k.rotation.set(0, this.yon + 0.12 * sin(this.t * 9), 0.05 * sin(this.t * 9));
      k.scale.setScalar(max(0.02, 1 - 0.98 * yum(0.15, 0.85, u)));
      return u >= 1;
    };
    k.removeFromParent();
    this.tutulan = null;
  }
  // yavruda hareketler daha çabuktur: süreyi hayvanın kendi saatine çevirir, hareket ile iş birlikte biter
  oynat(ad, s) {
    this.h3.oyna(ad, s / sqrt(this.olc));
  }
  *oyna(ad, s = 2.4) {
    this.oynat(ad, s);
    yield* this.bekle(s);
  }
  // fil n lokma alır: hortumunun ucuyla tutar, ağzına götürür. al(): lokma kaptan ayrılınca; tur "su" ise su çeker, ağzına püskürtür
  *filLokma(n, al, tur) {
    const z = sqrt(this.olc),
      su = tur === "su",
      t0 = this.t;
    this.h3.oyna("ye", FIL_TUR * n);
    let g = -1,
      L = null,
      d = 0;
    yield (dt) => {
      const t = (this.t - t0) / z,
        i = floor(t / FIL_TUR),
        c = t - i * FIL_TUR;
      if (i < n && c > 2.35 && g < i) {
        g = i;
        al();
        if (!su) {
          L = E.lokma(tur, 0.05 + 0.05 * this.S);
          this.hazirMal(L);
          this.esyaKok.add(L);
          this.tutulan = L;
        }
      }
      if (L) {
        L.position.copy(this.agizDunya());
        L.rotation.y = this.yon;
        if (c > 4.45 || g < i) {
          L.removeFromParent();
          this.tutulan = L = null;
        } else L.scale.setScalar(1 - 0.6 * yum(4.05, 4.45, c));
      }
      if (su && (d -= dt) < 0 && ((c > 1.5 && c < 2.4) || (c > 4 && c < 4.8) || (c > 2.7 && c < 3.6))) {
        d = c > 4 ? 0.04 : c < 2.4 ? 0.16 : 0.22;
        this.isr.at("damla", this.agizDunya(), {
          v: V(zar(-0.12, 0.12), c > 4 ? zar(0.1, 0.45) : 0.12, zar(-0.12, 0.12)),
          boy: 0.01 + 0.01 * this.S,
          omur: 0.6,
          g: 2.6,
        });
      }
      return t >= FIL_TUR * n;
    };
  }
  *ic() {
    const e = this.esyalar.su,
      c = this.can,
      iki = this.h3.a.iki,
      fil = this.id === "fil";
    if (!e || c.sukap <= 0) return;
    const uz = iki ? this.agizZ + e.r * 0.4 : fil ? this.agizZ : this.kabaUz(e);
    yield* this.yanas(e, uz, "su");
    this.h3.yeKat = 0.97;
    this.h3.icer = true;
    const T1 = this.h3.a.yeP?.sure ?? 1.2;
    for (let n = 0; n < 3 && c.sukap > 0 && (c.su < 0.97 || n < 1); n++) {
      if (!(yield* this.yetis(e, uz, "su"))) break;
      if (fil) {
        yield* this.filLokma(2, () => (c.ic(0.2), e.kalan(c.sukap)), "su");
        this.olay("durum");
        continue;
      }
      const s = zar(4, 5.5) + (T1 > 2 ? 3 : 0);
      this.oynat(this.id === "tavuk" ? "yudum" : "ye", s);
      const t1 = this.t + s;
      let d = 0;
      yield (dt) => {
        const u = t1 - this.t;
        if (u < s - T1 && u > T1 * 0.8) {
          c.ic(dt * 0.07);
          e.kalan(c.sukap);
          if ((d -= dt) < 0) {
            d = zar(0.5, 0.9);
            this.isr.at("damla", this.agizDunya(), {
              v: iki ? V(zar(-0.04, 0.04), 0, zar(-0.04, 0.04)) : V(zar(-0.2, 0.2), 0.25, zar(-0.2, 0.2)),
              boy: iki ? 0.004 + 0.008 * this.S : 0.012 + 0.01 * this.S, // kuşun gagasından küçük damla düşer
              omur: 0.7,
              g: 2.4,
            });
          }
        }
        return this.t >= t1;
      };
      this.olay("durum");
    }
    this.h3.yeKat = 1;
    this.h3.icer = false;
    yield* this.don(this.yandan(0.8));
  }
  // dala uzanırken durduğu uzaklık: yüzü yaprakların dışında kalır, zürafa kalanını diliyle alır
  dalUz(u) {
    return this.yapZ + u + (this.h3.dil ? 0.05 * this.olc : 0);
  }
  agizDunya() {
    const v = this.h3.agizYer(V());
    return v.applyMatrix4(this.h3.govde.matrixWorld);
  }
  // ağzın içi (tutulan top) ve boğaz: burnun ucundan başın yönüne göre içeri, aşağı
  bogazDunya(ic = 0.24, as = 0.12) {
    const h = this.h3,
      v = h.agizYer(V()),
      d = V(0, -as * h.boy, -ic * h.boy),
      u = d.length();
    return v.add(d.transformDirection(h.Dl[h.bas]).multiplyScalar(u)).applyMatrix4(h.govde.matrixWorld);
  }
  *sevin(ses = true) {
    this.bak3();
    this.kalp(3);
    if (ses) this.cevre.cal(this);
    for (const a of [sec(KEYIFLI[this.id])]) yield* this.oyna(a, a === "selam" ? 3.6 : 2.2);
    this.h3.bakY = 0;
  }
  kalp(n = 2, t = "kalp") {
    for (let i = 0; i < n; i++)
      this.isr.at(
        t,
        V(
          this.pos.x + sin(this.yon) * this.agizZ * 0.5 + zar(-0.12, 0.12),
          this.ev.y + this.kat + this.S * zar(0.85, 1.05),
          this.pos.z + cos(this.yon) * this.agizZ * 0.5 + zar(-0.12, 0.12),
        ),
        { v: V(zar(-0.05, 0.05), zar(0.16, 0.26), zar(-0.05, 0.05)), boy: zar(0.05, 0.08) * (0.7 + this.S * 0.5), omur: zar(1.6, 2.4) },
      );
  }
  /* -- isteyince: boş kabının başında bakar, seslenir; balonda istediği durur -- */
  *iste(ne) {
    const e = this.esyalar[ne === "mama" ? "kap" : ne === "su" ? "su" : "top"];
    if (e && ne !== "oyun") {
      // boş kabına eğilip bakar, sonra başını kaldırıp kişiye döner
      const ad = ne === "mama" ? "kap" : "su",
        agac = ad === "kap" && this.can.kap.tur === "agac",
        iki = this.h3.a.iki;
      yield* this.yanas(e, agac ? this.dalUz(e.r * 1.95) : iki ? this.agizZ + e.r * 0.4 : this.kabaUz(e), ad);
      this.h3.yeKat = iki ? 0.45 : 0.85;
      if (!agac) yield* this.oyna("ye", 1.7 + min(1.2, this.H * 0.8));
      this.h3.yeKat = 1;
      this.kul = null;
      yield* this.don(this.yandan(0.35));
    } else if (e && !e.tutuk && !e.git && this.can.oyuncak.includes("top")) yield* this.topVer(e);
    else yield* this.don(this.yandan(0.4));
    this.bak3();
    this.balonAc(ne);
    yield* this.ot();
    yield* this.oyna(sec(["basSalla", "kulak", "bak"]), 2.4);
    yield* this.bekle(1.5);
    this.h3.bakY = 0;
    this.balonKapa();
  }
  // oynamak isteyince topu çocuğa doğru hafifçe iter, sonra ona bakar
  *topVer(e) {
    const k = this.cevre.goz(),
      ayak = TEKME.includes(this.id),
      u = ayak ? (this.h3.B[0].n.z + 0.2 * this.h3.H) * this.olc + e.r : this.dz + e.r + 0.06,
      y = this.yanSec(e, u, null, atan2(k.x - e.p.x, k.z - e.p.z));
    yield* this.yol(y.x, y.z, 1.1, null, 0.07);
    const d = atan2(e.p.x - this.pos.x, e.p.z - this.pos.z),
      git = min(0.5, hypot(k.x - e.p.x, k.z - e.p.z) - 0.9);
    yield* this.don(d, 1.4);
    if (hypot(e.p.x - this.pos.x, e.p.z - this.pos.z) < u * 1.5) {
      const w = this.id === "fil" ? 1.75 : 1; // fil hortumunu ağır savurur
      this.oynat(ayak ? "tekme" : "durt", 1.2 * w);
      yield* this.bekle(0.55 * w);
      if (git > 0.12) e.v.set(sin(d) * git, 0, cos(d) * git);
      yield* this.bekle(0.6);
    }
    yield* this.don(this.yandan(0.4));
  }
  balonAc(ne) {
    this.balonKapa();
    const k = (this.balon = E.balon(0.2 + 0.06 * this.S)),
      t =
        ne === "mama"
          ? this.can.yemegi()
          : ne === "su"
            ? "su"
            : ne === "uyku"
              ? null
              : this.can.oyuncak.includes("top")
                ? "top"
                : this.can.oyuncak[0],
      e = t && E.esyaYap(t, 0.19);
    if (e) {
      e.kalan?.(1);
      // görünmeyen dalga halkaları ölçüyü bozmasın: yoksa su kabı balonda nokta kadar kalır
      const gizli = [];
      e.kok.traverse((x) => x.visible || gizli.push(x));
      for (const x of gizli) x.removeFromParent();
      const b = new T.Box3().setFromObject(e.kok),
        s = b.getSize(V()),
        c = b.getCenter(V()),
        o = 0.62 / max(s.x, s.y, s.z);
      e.kok.position.copy(c).multiplyScalar(-o);
      e.kok.scale.setScalar(o);
      const g = new T.Group();
      g.add(e.kok);
      g.rotation.x = 0.5;
      k.yer.add(g);
      k.yer.position.y = 0.2;
      k.yer.scale.z = 0.25;
    }
    k.traverse((x) => {
      x.castShadow = false;
    });
    k.t = 0;
    this.esyaKok.add(k);
  }
  balonKapa() {
    this.balon?.removeFromParent();
    this.balon = null;
  }
  /* -- oyun -- */
  *oyunOyna(ad) {
    const c = this.can;
    if (ad === "havuz" && this.sade() && !this.istendi?.has(ad) && !this.esyalar.havuz) {
      yield* this.gez();
      return;
    }
    if (ad === "havuz") {
      this.havuzIs = 1;
      if (!this.esyalar.havuz || this.esyalar.havuz.sil) {
        this.koyOyuncak("havuz");
        this.esyaCik();
        yield* this.bekle(1);
      }
    }
    const e = this.esyalar[ad];
    if (!e) {
      yield* this.gez();
      return;
    }
    if (ad === "top") yield* this.topOyna(this.id === "kopek" ? 3 : 4);
    else if (ad === "havuz") yield* this.havuzOyna(e);
    else if (ad === "basamak") yield* this.basamakOyna(e);
    else if (ad === "tunel") yield* this.tunelOyna(e);
    this.havuzIs = 0;
    c.oyna(0.25);
    this.olay("durum");
  }
  *topOyna(n) {
    const e = this.esyalar.top;
    for (let i = 0; i < n; i++) {
      const k = this.cevre.goz(),
        dis = hypot(e.p.x - this.ev.x, e.p.z - this.ev.z) > this.alan() * 0.55;
      let d = (dis ? atan2(e.p.x - this.ev.x, e.p.z - this.ev.z) : atan2(e.p.x - this.pos.x, e.p.z - this.pos.z)) + zar(-0.7, 0.7);
      if (cos(d - atan2(k.x - e.p.x, k.z - e.p.z)) > 0.8 && hypot(k.x - e.p.x, k.z - e.p.z) < 1.4) d += 1.6;
      // uzun bacaklılar topa ayağıyla vurur, ötekiler burnuyla iter
      const ayak = TEKME.includes(this.id),
        u = ayak ? (this.h3.B[0].n.z + 0.2 * this.h3.H) * this.olc + e.r : this.dz + e.r + 0.06,
        y = this.yanSec(e, u, null, d);
      yield* this.yol(y.x, y.z, i ? 1.7 : 1.3, null, 0.07);
      d = atan2(e.p.x - this.pos.x, e.p.z - this.pos.z);
      yield* this.don(d, 1.7);
      if (hypot(e.p.x - this.pos.x, e.p.z - this.pos.z) > u * 1.5) continue;
      const w = this.id === "fil" ? 1.75 : 1; // fil hortumunu ağır savurur
      this.oynat(ayak ? "tekme" : "durt", 1.2 * w);
      yield* this.bekle(0.55 * w);
      const v = 0.75 + 0.5 * this.S;
      e.v.set(sin(d) * v, 0.0, cos(d) * v);
      e.serbest = true;
      this.can.oyna(0.05);
      yield* this.bekle(0.7);
    }
    yield* this.sevin(ihtimal(0.7));
  }
  *topGetir() {
    // köpek: atılan topu ağzıyla getirir
    const e = this.esyalar.top;
    const o = sqrt(this.olc);
    for (let i = 0; ; i++) {
      // yuvarlanan topun önünü keser: duracağı yere doğru koşar
      const yon = () => atan2(e.p.x - this.pos.x, e.p.z - this.pos.z),
        uz = () => hypot(e.p.x - this.pos.x, e.p.z - this.pos.z);
      yield* this.don(yon(), 2);
      for (let j = 0; j < 4; j++) {
        const q = min(1, uz() * 0.6),
          x = e.p.x + e.v.x * q,
          z = e.p.z + e.v.z * q,
          d = atan2(x - this.pos.x, z - this.pos.z);
        if (hypot(x - this.pos.x, z - this.pos.z) > this.alZ + 0.05) yield* this.git(x - sin(d) * this.alZ, z - cos(d) * this.alZ, 2.6, 0.06);
        if (abs(uz() - this.alZ) < 0.14) break;
      }
      yield* this.don(yon(), 1.6);
      if (abs(uz() - this.alZ) < 0.3) {
        // son adım: ağzı topun tam üstüne gelir, top dibindeyse geri çekilir
        const d = yon();
        e.al = this.t + 4 * o; // uzanırken başı topu itmez, top durulur
        e.v.multiplyScalar(0.2);
        yield () => hypot(e.v.x, e.v.z) < 0.02;
        yield* this.kay(e.p.x - sin(d) * this.alZ, e.p.z - cos(d) * this.alZ, d, 0.4);
      } else yield* this.yanas(e, this.alZ, null);
      if (abs(uz() - this.alZ) < (i ? 0.045 : 0.022) && abs(sar(yon() - this.yon)) < 0.12) {
        e.al = this.t + 2 * o;
        this.h3.oyna("yerdenAl", 2);
        yield* this.bekle(0.95 * o);
        if (abs(uz() - this.alZ) < 0.16) break;
      }
      if (i > 2) return; // top kaçtı
    }
    this.tasir = e;
    this.tasK = 0;
    this.h3.tasi = 1;
    yield* this.bekle(0.95 * o);
    const k = this.cevre.goz(),
      b = atan2(k.x - this.pos.x, k.z - this.pos.z),
      u = max(0, hypot(k.x - this.pos.x, k.z - this.pos.z) - 0.8 - this.en * 0.5),
      r = min(u, 1.3);
    yield* this.yol(this.pos.x + sin(b) * r, this.pos.z + cos(b) * r, 1.8);
    yield* this.don(this.yandan(0.3));
    this.h3.oyna("yerdenAl", 2);
    yield* this.bekle(0.98 * o);
    this.birak();
    yield* this.bekle(0.95 * o);
    this.can.oyna(0.15);
    // topu önüne koydu: oturur, bir topa bir çocuğa bakar, yeniden atmasını bekler
    this.bak3();
    this.kalp(3);
    this.cevre.cal(this);
    this.h3.otur = 1;
    yield () => this.h3.oturS > 0.98;
    yield* this.oyna("yan", 2.6);
    yield* this.oyna("kuyruk", 2.4);
    yield* this.kalk();
    this.h3.bakY = 0;
  }
  birak() {
    const e = this.tasir;
    if (this.h3) this.h3.tasi = 0;
    if (!e) return;
    this.tasir = null;
    e.b = max(0, e.kok.position.y - this.ev.y);
    e.v.set(0, 0, 0);
    e.al = this.t + 1.2;
    e.serbest = true;
  }
  *havuzOyna(e) {
    if (this.id === "fil") {
      yield* this.yanas(e, this.agizZ + e.r * 0.3, "havuz");
      for (let i = 0; i < 2; i++) {
        yield* this.oyna("cek", 3);
        this.oynat("puskurt", 3);
        const t1 = this.t + 3;
        if (!i) this.cevre.cal(this);
        yield () => {
          if (this.t > t1 - 2.3 && this.t < t1 - 0.7)
            for (let j = 0; j < 2; j++)
              this.isr.at("damla", this.agizDunya(), {
                v: V(sin(this.yon) * 0.5 + zar(-0.3, 0.3), zar(1, 1.7), cos(this.yon) * 0.5 + zar(-0.3, 0.3)),
                boy: zar(0.012, 0.028),
                omur: 1.2,
                g: 3,
              });
          return this.t >= t1;
        };
      }
      yield* this.sevin(false);
      return;
    }
    yield* this.yol(e.p.x + sin(this.on) * (e.r + 0.12), e.p.z + cos(this.on) * (e.r + 0.12), 1.2, "havuz");
    this.suda = e;
    this.haric = "havuz";
    yield* this.git(e.p.x, e.p.z, 1, 0.06);
    for (let i = 0; i < 3; i++) {
      this.h3.oyna(i === 1 ? "silk" : "kanatCirp", 2.6);
      if (i === 0) this.cevre.cal(this);
      const t1 = this.t + 2.6;
      yield () => {
        if (this.t < t1 - 0.5)
          for (let j = 0; j < 2; j++) {
            const a = zar(0, TAU);
            this.isr.at("damla", V(e.p.x + sin(a) * 0.14, this.ev.y + e.su + 0.02, e.p.z + cos(a) * 0.14), {
              v: V(sin(a) * zar(0.2, 0.5), zar(0.7, 1.3), cos(a) * zar(0.2, 0.5)),
              boy: zar(0.012, 0.026),
              omur: 1,
              g: 3,
            });
          }
        return this.t >= t1;
      };
      if (i < 2) yield* this.don(this.yon + zar(1, 2));
    }
    yield* this.git(e.p.x + sin(this.on) * (e.r + 0.3), e.p.z + cos(this.on) * (e.r + 0.3), 1);
    this.haric = null;
    this.suda = null;
    yield* this.sevin(false);
  }
  *basamakOyna(e) {
    const d = e.kok.rotation.y,
      on = e.b_ / 2 + this.en * 0.62,
      u = [d, d + PI].sort(
        (a, b) =>
          hypot(e.p.x + sin(a) * on - this.pos.x, e.p.z + cos(a) * on - this.pos.z) -
          hypot(e.p.x + sin(b) * on - this.pos.x, e.p.z + cos(b) * on - this.pos.z),
      )[0],
      B = (this.esyaBoy = e);
    yield* this.yol(e.p.x + sin(u) * on, e.p.z + cos(u) * on, 1.2, "basamak");
    yield* this.don(u + PI);
    yield* this.sicra(e.p.x, e.p.z, B.h);
    yield* this.don(this.yandan(0.5));
    yield* this.oyna("kaldir", 2.2);
    yield* this.ot();
    yield* this.oyna(sec(["yan", "esele", "bak"]), 2.6);
    const i = this.inis(e, u, true);
    yield* this.don(i.a, 1.2);
    yield* this.sicra(i.x, i.z, 0);
    yield* this.sevin(false);
  }
  // basamaktan ineceği yan: önü boş olan, dönmeden inebileceği
  inis(e, yon, doner = false) {
    const d = e.kok.rotation.y,
      u = e.b_ / 2 + this.en * 0.7;
    return [0, 1, 2, 3]
      .map((i) => {
        const a = d + (i * PI) / 2,
          x = e.p.x + sin(a) * u,
          z = e.p.z + cos(a) * u;
        return { a, x, z, c: this.degme(x, z, doner ? a : yon, "basamak") * 14 + abs(sar(a - yon)) * 0.3 };
      })
      .sort((p, q) => p.c - q.c)[0];
  }
  *sicra(x, z, h) {
    const a = this.pos.clone(),
      y0 = this.kat,
      s = 0.75;
    this.h3.oyna("irkil", s + 0.15);
    let t = 0;
    this.katKilit = true;
    this.katTut = h || 0.001;
    yield (dt) => {
      t += dt;
      const u = min(1, t / s),
        q = yum(0.12, 0.95, u);
      this.pos.x = a.x + (x - a.x) * q;
      this.pos.z = a.z + (z - a.z) * q;
      this.kat = y0 + (h - y0) * yum(0.2, 0.75, u) + ((0.13 * this.S) / 0.8) * sin(PI * yum(0.1, 0.95, u));
      return u >= 1;
    };
    this.kat = h;
    this.katTut = h;
  }
  // tünelin o ucunda hayvanın çıkacağı yer boş mu
  tunelAcik(e, a, x = e.p.x, z = e.p.z) {
    // yol boyunca bakılır: ince duvarın öbür yanı da boş görünür
    const u = e.l / 2 + this.en * 0.7,
      H = this.cevre.harita?.();
    if (H)
      for (let i = e.l * 0.3; i < u + 0.05; i += 0.07) if (H.kapali(x + sin(a) * min(i, u), z + cos(a) * min(i, u), this.gen * 0.4)) return false;
    return true;
  }
  // iki ucu da açık kalan en yakın yer ve yön; küçük odada tünelin körüğü kısalır
  tunelYer(e) {
    const l = e.l,
      L0 = (e.l0 ??= l);
    for (const k of [1, 0.8, 0.65]) {
      e.l = L0 * k;
      const q = e.l <= l && this.tunelYer2(e);
      e.l = l;
      if (q) return [...q, k];
    }
    return null;
  }
  // tünelin kendisi de duvara, eşyaya, hayvana girmez, odanın ortasını kapatmaz
  tunelYer2(e) {
    const H = this.cevre.harita?.(),
      y0 = e.kok.rotation.y,
      G = [...this.govde(), [this.ev.x, this.ev.z, this.gen * 0.5]],
      sig = (X, Z, a) => {
        if (hypot(X - this.ev.x, Z - this.ev.z) > this.menzil() || !this.tunelAcik(e, a, X, Z) || !this.tunelAcik(e, a + PI, X, Z)) return false;
        for (let i = -2; i <= 2; i++) {
          const x = X + (sin(a) * i * e.l) / 4,
            z = Z + (cos(a) * i * e.l) / 4;
          if (H?.kapali(x, z, e.ic * 0.9) || G.some(([p, q, r]) => hypot(p - x, q - z) < e.ic + r + 0.03)) return false;
          for (const ad in this.esyalar) {
            const b = this.esyalar[ad];
            if (b !== e && !b.sil && ad !== "top" && hypot(b.p.x - x, b.p.z - z) < b.r + e.ic + 0.02) return false;
          }
        }
        return !H || H.duzMu(this.ev.x, this.ev.z, X, Z, 0.02);
      };
    for (let q = 0; q < 11; q++)
      for (let k = 0; k <= 6; k++)
        for (const s of k ? [1, -1] : [1])
          for (let i = 0; i < (q ? 6 + q * 2 : 1); i++) {
            const b = (i / (6 + q * 2)) * TAU,
              x = e.p.x + sin(b) * q * 0.09,
              z = e.p.z + cos(b) * q * 0.09,
              a = y0 + (s * k * PI) / 12;
            if (sig(x, z, a)) return [x, z, a];
          }
    return null;
  }
  // koklar, tünel açıklık bir yere kayıp döner
  *tunelCevir(e, [x, z, y1, k]) {
    const y0 = e.kok.rotation.y,
      g = (e.koruk ||= new T.Group()),
      k0 = g.scale.z;
    if (!g.parent) {
      g.add(...e.kok.children);
      e.kok.add(g);
    }
    e.l = e.l0 * k;
    e.r = e.l / 2;
    yield* this.don(atan2(e.p.x - this.pos.x, e.p.z - this.pos.z));
    this.oynat("kokla", 1.6);
    yield* this.bekle(0.5);
    e.git = [x, z];
    let t = 0;
    const s = 0.8 + abs(y1 - y0) * 0.8;
    yield (dt) => {
      t += dt;
      e.kok.rotation.y = y0 + (y1 - y0) * yum(0, 1, t / s);
      g.scale.z = k0 + (k - k0) * yum(0, 1, t / s);
      return (t >= s && !e.git) || t > 4;
    };
    yield* this.bekle(0.3);
  }
  *tunelOyna(e) {
    this.oyunda = e;
    yield* this.tunelOyna2(e);
    this.oyunda = null;
  }
  *tunelOyna2(e) {
    if (!this.tunelAcik(e, e.kok.rotation.y) || !this.tunelAcik(e, e.kok.rotation.y + PI)) {
      const y = this.tunelYer(e);
      if (y) yield* this.tunelCevir(e, y);
    }
    if (!this.tunelAcik(e, e.kok.rotation.y) || !this.tunelAcik(e, e.kok.rotation.y + PI)) {
      // bir ucu duvara dayalı: açık ucundan içine bakar
      const y = e.kok.rotation.y,
        a = this.tunelAcik(e, y) ? y : y + PI,
        u = e.l / 2 + this.dz + 0.04;
      yield* this.yol(e.p.x + sin(a) * u, e.p.z + cos(a) * u, 1.2);
      yield* this.don(atan2(e.p.x - this.pos.x, e.p.z - this.pos.z));
      yield* this.oyna("kokla", 1.6);
      yield* this.sevin();
      return;
    }
    const d = e.kok.rotation.y,
      u = [d, d + PI].sort(
        (a, b) =>
          hypot(e.p.x + sin(a) * 0.7 - this.pos.x, e.p.z + cos(a) * 0.7 - this.pos.z) -
          hypot(e.p.x + sin(b) * 0.7 - this.pos.x, e.p.z + cos(b) * 0.7 - this.pos.z),
      )[0],
      g = e.l / 2 + this.en * 0.8;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      yield* this.yol(e.p.x + sin(u) * g * s, e.p.z + cos(u) * g * s, 1.2, i ? "tunel" : null, 0.03);
      yield* this.don(u + (i ? 0 : PI));
      yield* this.oyna("kokla", 1.4);
      this.haric = "tunel";
      yield* this.git(e.p.x - sin(u) * g * s, e.p.z - cos(u) * g * s, 1.2, 0.04);
      this.haric = null;
      yield* this.oyna("dikil", 2.6);
    }
    yield* this.sevin();
  }
  /* -- dinlenme ve uyku -- */
  // yatınca gövdenin ortası; penguen karnına yatar, ayaklarının önüne uzanır
  yatOrta() {
    if (this.id === "penguen") return 0.36 * this.S;
    // köpeğin kuyruğu minderden sarkabilir ama burnu kenarın içine girmez: biraz geriye yatar
    return ((this.h3.kutu.max.z + this.h3.kutu.min.z) / 2) * this.olc + (this.id === "kopek" ? 0.05 * this.en : 0);
  }
  *yatagaGit() {
    if (!this.esyalar.yatak || this.esyalar.yatak.sil) {
      // çok küçük odada havuz için kaldırılmıştı
      this.koyYatak();
      this.esyaCik();
      yield* this.bekle(1);
    }
    const e = this.esyalar.yatak;
    if (e) {
      const m = this.yatOrta(),
        y0 = this.on + (PI / 2) * (this.id === "penguen" ? 0.3 : 0.8);
      // başı ya da arkası duvara, koltuğa gelecekse yatağın üstünde başka yana döner
      let y = y0,
        en = 1e9;
      for (let i = 0; i < 12; i++) {
        const a = y0 + (((i + 1) >> 1) * (i % 2 ? 1 : -1) * TAU) / 12,
          c = this.duvarda(e.p.x - sin(a) * m, e.p.z - cos(a) * m, a) + abs(sar(a - y0)) * 0.05;
        if (c < en) ((en = c), (y = a));
      }
      const X = e.p.x - sin(y) * m,
        Z = e.p.z - cos(y) * m;
      if (hypot(X - this.pos.x, Z - this.pos.z) > 0.12) {
        yield* this.yol(X, Z, 0.85);
        yield* this.don(y);
        yield* this.kay(X, Z, y, 0.8);
      }
    } else yield* this.kalk();
  }
  *dinlen(s = zar(9, 15)) {
    yield* this.yatagaGit();
    if (yatan(this.id)) {
      this.h3.yatis = 1;
      yield* this.bekle(2.6);
    } else if (this.id === "penguen") {
      this.h3.kayis = 1;
      yield* this.bekle(1.2);
    }
    const t1 = this.t + s;
    while (this.t < t1) {
      const ozel = { kopek: "cenePati", tavsan: "devril" }[this.id];
      if (ozel && ihtimal(0.5)) {
        yield* this.oyna(ozel, zar(6, 9));
        yield* this.bekle(zar(0.4, 1.2));
        continue;
      }
      this.bak3();
      yield* this.oyna(sec(this.h3.a.diz ? ["gevis", "gevis", "kulak", "bak"] : ["kulak", "bak"]), 2.8);
      this.h3.bakY = 0;
      yield* this.bekle(zar(0.6, 2));
    }
    yield* this.kalk();
  }
  *uyu() {
    this.olay("durum");
    if (this.t < 1.5 && this.gor < 0.2) {
      const e = this.esyalar.yatak || { p: this.ev },
        m = this.yatOrta(),
        y = this.on + (PI / 2) * (this.id === "penguen" ? 0.3 : 0.8);
      this.yon = y;
      this.pos.set(e.p.x - sin(y) * m, this.ev.y, e.p.z - cos(y) * m);
      this.yerles();
      const h = this.h3;
      if (yatan(this.id)) h.yatis = h.yatS = 1;
      if (this.id === "penguen") h.kayis = h.kaySS = 1;
      h.uyku = h.uykuS = 1;
      this.gor = 0.01;
      // yatağı da onunla birlikte görünür, havada uyumaz
      e.b0 = 1;
      e.kok.scale.setScalar(1);
      this.kat = e.h * 0.85;
    } else {
      yield* this.yatagaGit();
      if (!this.h3.yatis) yield* this.oyna("basSalla", 1.8);
      if (yatan(this.id)) {
        this.h3.yatis = 1;
        yield* this.bekle(2.8);
      } else if (this.id === "penguen") {
        this.h3.kayis = 1;
        yield* this.bekle(1.4);
      }
      this.h3.uyku = 1;
    }
    this.uykuda = true;
    yield (dt) => {
      if ((this.zSay -= dt) < 0) {
        this.zSay = 2.4;
        const p = V(
          this.pos.x + sin(this.yon) * this.agizZ * 0.8,
          this.ev.y + (this.h3.yatis || this.h3.kayis ? 0.55 : 0.95) * this.S,
          this.pos.z + cos(this.yon) * this.agizZ * 0.8,
        );
        this.isr.at("uyku", p, { v: V(0.04, 0.13, 0), boy: 0.05 + 0.03 * this.S, omur: 2.6 });
      }
      return !this.can.uyuyor;
    };
    this.uykuda = false;
    this.h3.uyku = 0;
    yield* this.bekle(1.2);
    yield* this.kalk();
    this.bak3();
    yield* this.oyna(
      this.id === "penguen" ? "silk" : ["fil", "zurafa", "deve"].includes(this.id) ? "kulak" : "silkin" in this.h3.klip ? "bak" : "silkin",
      2,
    );
    this.h3.bakY = 0;
    this.olay("durum");
  }
  *tara() {
    yield* this.don(this.yandan(1.45), 1.5);
    const fb = 0.04 + this.S * 0.15,
      e = (this.fir = E.firca(fb)),
      k = this.h3.kutu;
    this.hazirMal(e.kok);
    this.esyaKok.add(e.kok);
    this.h3.oyna("surtun", 5);
    const t1 = this.t + 5,
      B = this.h3.B,
      z0 = B.length > 2 ? B[2].n.z * 0.8 : k.min.z * 0.6,
      z1 = B.length > 2 ? B[0].n.z * 0.7 : k.min.z * 0.15;
    let y = 0;
    yield (dt) => {
      const u = 1 - (t1 - this.t) / 5,
        a = 0.5 - 0.5 * cos(u * TAU * 2.5),
        z = (z0 + (z1 - z0) * a) * this.olc,
        h = this.sirt(z);
      e.kok.position.set(this.pos.x + sin(this.yon) * z, this.ev.y + this.kat + h, this.pos.z + cos(this.yon) * z);
      e.kok.rotation.set(0, this.yon + PI / 2, 0);
      if (B.length > 2) this.fircaKoy(e, z0 * 0.8, z1 * 0.75, u, fb);
      if (this.h3.a.klipli) {
        // ayakta duran penguenin sırtı diktir: fırça ensesinden kuyruğuna iner
        const yk = (0.3 + 0.4 * a) * this.asil.S,
          [zs, eg] = this.sirtDik(yk);
        e.kok.position.set(
          this.pos.x + sin(this.yon) * zs * this.olc,
          this.ev.y + this.kat + yk * this.olc,
          this.pos.z + cos(this.yon) * zs * this.olc,
        );
        e.kok.rotation.set(-PI / 2 + eg, this.yon, 0, "YXZ");
        e.kok.rotateY(PI / 2);
      }
      this.fircaYer?.(e.kok, a);
      if ((y -= dt) < 0) {
        y = 0.45;
        this.isr.at("yildiz", e.kok.position.clone().add(V(zar(-0.1, 0.1), 0.05, zar(-0.1, 0.1))), { v: V(0, 0.2, 0), boy: 0.05, omur: 1.1 });
      }
      return this.t >= t1;
    };
    e.kok.removeFromParent();
    this.fir = null;
    this.can.tara();
    this.olay("durum");
    yield* this.sevin(ihtimal(0.5));
  }
  // fırça omuzdan sağrıya tüyün yönünde çekilir, kalkıp başa döner; sırtın eğimine yatar, gövdeyle birlikte oynar
  fircaKoy(e, z0, z1, u, b) {
    const h = this.h3,
      o = this.olc,
      q = (u * 4) % 1,
      don = yum(0.68, 0.98, q),
      z = (z1 + (z0 - z1) * (yum(0, 0.66, q) - don)) * o,
      s = (x) => this.sirt(x) + 0.045 * this.S - (h.yun ? 0.03 * o * (1 - this.can.doluluk("yun")) : 0),
      y0 = s(z - 0.42 * b),
      y1 = s(z + 0.42 * b),
      G = new T.Matrix4().multiplyMatrices(h.kok.matrixWorld, h.Dl[0]),
      eg = max(-0.3, min(0.3, atan2(y1 - y0, 0.84 * b)));
    e.kok.position.set(0.02 * o * sin(u * 26), (s(z) - 0.015 * b + 0.45 * b * sin(PI * don)) / o, z / o).applyMatrix4(G);
    e.kok.quaternion
      .setFromRotationMatrix(new T.Matrix4().extractRotation(G))
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(-eg, 0, 0)))
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(0, PI / 2, 0)));
  }
  hazirMal(k) {
    k.traverse((x) => {
      if (x.material && !x.material.hz) {
        this.hazirla(x.material);
        x.material.hz = 1;
      }
    });
  }
  // kırıntı yere düşüp kalır; ayaklı kapta taburenin içinden geçmez, kabın içine düşer
  kirintiYol(e, p) {
    const v = V(zar(-0.15, 0.15), zar(0.05, 0.2), zar(-0.15, 0.15)),
      ic = e.kok.ic || 0;
    if (ic < 0.06) return { v, yer: this.ev.y + 0.004 };
    const a = zar(0, TAU),
      q = zar(0, 0.5) * e.r;
    v.x = (e.p.x + sin(a) * q - p.x) * 2.2;
    v.z = (e.p.z + cos(a) * q - p.z) * 2.2;
    return { v, yer: e.kok.position.y + ic + e.r * 0.14 };
  }
  sirt(z) {
    if (!this.sirtL) {
      const L = {},
        k = this.h3.kutu;
      this.sirtN = max(12, 16 / (k.max.z - k.min.z)); // metrede kaç dilim: civcivin sırtı da en az 16 dilime bölünür
      for (const [p] of this.h3.nok) {
        if (abs(p.x) > this.h3.kutu.max.x * 0.45) continue;
        (L[Math.round(p.z * this.sirtN)] ||= []).push(p.y);
      }
      this.sirtL = {};
      for (const i in L) {
        const q = L[i].sort((a, b) => b - a);
        this.sirtL[i] = q[Math.floor(q.length * 0.06)];
      }
    }
    const u = (z / this.olc) * this.sirtN,
      i = Math.floor(u),
      S = this.sirtL,
      a = S[i] ?? this.asil.S * 0.7,
      b = S[i + 1] ?? a;
    return (a + (b - a) * (u - i)) * this.olc - 0.045 * this.S;
  }
  // dik duran gövdede sırtın yeri ve eğimi
  sirtDik(y) {
    const z = (q) => {
      const L = this.h3.nok.filter(([p]) => abs(p.y - q) < 0.03 && abs(p.x) < 0.05).map(([p]) => p.z);
      return L.length ? min(...L) : -0.08;
    };
    this.sirtD ??= {};
    const i = Math.round(y * 100),
      al = (j) => (this.sirtD[j] ??= z(j / 100)),
      a = al(i - 6),
      b = al(i + 6);
    return [(a + b) / 2, atan2(b - a, 0.12)];
  }
  // özel anlar: büyüdü ya da çocuğu artık tanıyor; uykusundan kaldırmaz
  *anlar() {
    const c = this.can;
    if (c.uyuyor) return false;
    if (c.yeniEvre != null) {
      c.yeniEvre = null;
      yield* this.buyudu();
      return true;
    }
    if (c.tanir() && !c.tanidi) {
      c.tanidi = true;
      c.not("tanidi");
      this.kalp(6);
      this.olay("tanidi");
      yield* this.yanima();
      return true;
    }
    return false;
  }
  // çocuğun yanına gelir, başını uzatır
  *yanima(kat = 1.15, ses = true) {
    const k = this.cevre.goz(),
      b = this.bakis(),
      K = this.cevre.kadraj,
      // boylu hayvan başı da kadraja girsin diye daha geride durur; telefon yüksekteyse ayağın dibine sokulmaz (tepeden yalnız sırtı görünür)
      geri = max(0.85 + this.en * 0.62, 0.55 + this.S * 0.8, ((k.y ?? 0) - (this.pos.y || 0)) * 0.95),
      olur = (d) => {
        const x = this.pos.x + sin(b) * d,
          z = this.pos.z + cos(b) * d;
        return (!K || K(x, z, this.en * 0.9, this.S) !== false) && this.cevre.yerGor?.(x, z, this.gen * 0.4) !== false && this.cevre.onAcik?.(this.pos.x, this.pos.z, x, z, this.gen * 0.4) !== false;
      };
    let r = min(0.7, max(0, hypot(k.x - this.pos.x, k.z - this.pos.z) - geri));
    // yaklaştığı yerde bütün gövdesi ekranda ve boş zeminde olsun; değilse daha az yaklaşır
    while (r > 0.15 && !olur(r)) r -= 0.12;
    if (r > 0.15) yield* this.yol(this.pos.x + sin(b) * r, this.pos.z + cos(b) * r, kat);
    yield* this.don(this.yandan(0.35), 1.5);
    this.bak3();
    if (ses) this.cevre.cal(this);
    yield* this.oyna(this.id === "penguen" ? "kanatCirp" : HOSNUT.includes(this.id) ? "hosnut" : "sevdir", HOSNUT.includes(this.id) ? 4.6 : 3.2);
    this.h3.bakY = 0;
  }
  *buyudu() {
    // haber hemen gider: dokunup yarıda kesilse de kutlama ve yeni gövde kaçmaz
    this.can.not("buyudu");
    this.olay("buyudu", this.can.evre());
    yield* this.don(this.yandan(0.5));
    this.kalp(7, "yildiz");
    this.bak3();
    this.cevre.cal(this);
    for (const a of KEYIFLI[this.id]) yield* this.oyna(a, a === "selam" ? 3.6 : 2.2);
    this.kalp(4, "yildiz");
    this.h3.bakY = 0;
  }
  /* -- odaya girince ve kendi hâlinde -- */
  yerles() {
    this.h3.pos.set(this.pos.x / this.olc, 0, this.pos.z / this.olc);
    this.h3.yon = this.yon;
    this.h3.yerles();
  }
  konum(p, on) {
    this.boyla();
    this.ev.copy(p);
    this.yer.copy(p);
    this.pos.copy(p);
    this.on = on;
    this.golgeR = 0.75 + this.asil.en * 0.55 * this.olcek;
    this.yon = this.bakis() + 0.8;
    this.yerles();
    this.kur();
    this.cevre.tara?.(this);
  }
  *gel() {
    this.ev.copy(this.yer);
    if (this.can.uyuyor) {
      yield* this.uyu();
      yield* this.yasa();
      return;
    }
    const b = this.bakis(),
      e = this.esyalar.yatak,
      s = ihtimal(0.5) ? 1 : -1;
    let d = b + (s * PI) / 2;
    const q = yield* this.cevre.yokla(this, [d, d + PI, b + PI], min(1.3, 0.5 + this.H * 1.4));
    this.gor = 0;
    // yürüyüşü koltuğun arkasında başlamaz: oradan başı kesik çıkar; gerekirse olduğu yerde belirir
    const G = this.cevre.govdeGor;
    while (G && q.bos > 0.05 && [1, 0.6].some((k) => (G(this.ev.x + sin(q.yon) * q.bos * k, this.ev.z + cos(q.yon) * q.bos * k, q.yon, this.en, this.gen) ?? 1) < 0.7)) q.bos = q.bos > 0.2 ? q.bos - 0.15 : 0;
    this.pos.set(this.ev.x + sin(q.yon) * q.bos, this.ev.y, this.ev.z + cos(q.yon) * q.bos);
    this.yon = q.yon + PI;
    this.yerles();
    const tanir = this.can.tanir();
    yield* this.git(this.ev.x, this.ev.z, tanir ? 1.3 : 1.15);
    yield* this.don(this.yandan(0.5));
    this.bak3();
    this.kalp(tanir ? 3 + round(this.can.sevgi * 4) : 3);
    yield* this.ot();
    if (tanir) {
      // tanıdığı çocuğu yanına kadar gelip karşılar
      this.olay("karsila", this.ayriydi);
      yield* this.yanima(1.25, false);
    }
    yield* this.oyna(KEYIFLI[this.id][0], 2);
    this.h3.bakY = 0;
    yield* this.yasa();
  }
  *yasa() {
    for (;;) {
      const c = this.can;
      if (yield* this.anlar()) continue;
      if (c.uyuyor) {
        yield* this.uyu();
        continue;
      }
      // kap ya da su yer bulamadığı için bekliyorsa yemeye kalkmaz (yoksa döngü hiç durmaz, sayfa donar)
      if (c.kap.kalan > 0 && c.tok < 0.7 && this.onunde("kap") && this.t > (this.yeAra ?? 0)) {
        yield* this.ye();
        continue;
      }
      if (c.sukap > 0 && c.su < 0.65 && this.onunde("su")) {
        yield* this.ic();
        continue;
      }
      const ne = c.ister();
      if (ne && ne !== "oyun" && this.t > (this.isteSon || 0)) {
        this.isteSon = this.t + 40;
        yield* this.iste(ne);
        continue;
      }
      // odadaki eşyaya merak: ilk kez yarım dakikada, sonra dakikada bir
      if (MERAKLI.has(this.id) && this.cevre.mobilya && this.t > (this.mobT ??= this.t + zar(12, 25)) && !this.gezer) {
        const oldu = yield* this.mobilyaIlgi();
        this.mobT = this.t + (oldu ? zar(45, 80) : 8);
        if (oldu) continue;
      }
      if (this.id === "tavuk" && (yield* TV.kendiHali(this))) continue;
      const L = ["bosta", "bosta", "gez", "gez", "ses"];
      if (c.nese < 0.9) L.push("oyun", "oyun");
      if (c.nese < 0.5) L.push("oyun", "oyun");
      if (c.enerji < 0.5 || ihtimal(0.25)) L.push("dinlen");
      if (OTLAYAN.includes(this.id) || c.kap.tur === "ot") L.push("otla", "otla");
      if (HEVES[this.id]) L.push("heves", "heves", "heves");
      if (c.tanir()) L.push("yanina");
      if (c.sevgi > 0.7) L.push("yanina");
      if (c.kap.kalan > 0 && c.tok < 0.9 && this.onunde("kap") && this.t > (this.yeAra ?? 0)) L.push("ye");
      if (this.sonIs) for (let i = L.length; i--;) if (L[i] === this.sonIs && L.length > 2) L.splice(i, 1);
      const i = (this.sonIs = sec(L));
      if (i === "bosta") {
        yield* this.oyna(sec(BOSTA[this.id].split(" ")), zar(2.6, 3.6));
        if (ihtimal(0.5)) {
          this.bak3();
          yield* this.bekle(1.4);
          this.h3.bakY = 0;
        }
      } else if (i === "gez") yield* this.gez();
      else if (i === "ses") {
        yield* this.don(this.yandan(0.6));
        this.bak3();
        yield* this.ot();
        this.h3.bakY = 0;
      } else if (i === "oyun") {
        if (c.nese < 0.45 && this.t > (this.isteSon || 0)) {
          this.isteSon = this.t + 40;
          yield* this.iste("oyun");
        }
        yield* this.oyunOyna(sec(c.oyuncak));
      } else if (i === "yanina") {
        this.kalp(2);
        yield* this.yanima(1, ihtimal(0.4));
      } else if (i === "dinlen") yield* this.dinlen();
      else if (i === "ye") yield* this.ye();
      else if (i === "otla") yield* this.otla();
      else if (i === "heves") {
        // hep başka bir hüner
        const Q = HEVES[this.id].filter((x) => x !== this.sonHeves);
        yield* KENDI[(this.sonHeves = sec(Q))](this);
      }
      yield* this.bekle(zar(0.3, 1));
    }
  }
  /* -- odadaki gerçek eşyayla ilişki -- */
  // tanınan eşyanın önünde ya da köşesinde, görülen boş zeminde durulacak yer: {x, z, q, yuz (eşyaya bakış), yan}; pay: gövdenin önünden sonraki aralık
  mobilyaYeri(adlar, pay, r, kose = false) {
    const H = this.cevre.harita?.(),
      g = this.cevre.goz?.(),
      L = [];
    if (!H || !g) return null;
    for (const q of this.cevre.mobilya?.() || []) {
      if (!adlar.includes(q.ad)) continue;
      const n = [sin(q.yon), cos(q.yon)],
        s = [n[1], -n[0]];
      for (const u of kose ? [-1, 1] : [0, -0.3, 0.3, -0.6, 0.6])
        for (const d of [0, 0.08, 0.16]) {
          const w = kose ? u * (q.en / 2 + r * 0.6) : u * max(0, q.en / 2 - 0.1),
            y = q.der / 2 + pay + d,
            x = q.x + n[0] * y + s[0] * w,
            z = q.z + n[1] * y + s[1] * w,
            uz = hypot(x - this.pos.x, z - this.pos.z);
          if (uz > 1.6 || hypot(x - this.ev.x, z - this.ev.z) > this.menzil() + 0.3 || hypot(x - g.x, z - g.z) < 0.7) continue;
          // eşyanın kendi ayak izi kaba ölçüdür: gövde yalnız gerçekten görülmüş zemine sığarsa gidilir
          if (H.kapali(x, z, r) || H.bak(x, z) !== 0 || this.cevre.yerGor?.(x, z, r) !== true || this.cevre.onAcik?.(this.pos.x, this.pos.z, x, z, r) === false) continue;
          if (!H.duzMu(this.pos.x, this.pos.z, x, z, 0.02) || this.engeller().some((e) => hypot(x - e.x, z - e.z) < e.r + r * 0.8)) continue;
          L.push({ x, z, q, yuz: q.yon + PI, yan: u < 0 ? -1 : 1, c: uz + d * 2 });
        }
    }
    return L.sort((a, b) => a.c - b.c)[0] || null;
  }
  // köpek koltuğu koklar ya da önüne uzanır; tavşan masanın kenarına sokulur; keçi, geyik, koyun, at, inek yakındaki bitkiyi, yoksa eşyayı koklar; penguen, tavuk köşeden bakar. yer yoksa false
  *mobilyaIlgi() {
    const id = this.id,
      en = this.gen * 0.5,
      agiz = this.agizZ + 0.05,
      git = function* (y, son) {
        yield* this.yol(y.x, y.z, zar(0.8, 1));
        if (hypot(y.x - this.pos.x, y.z - this.pos.z) > 0.2) return false; // yolu kapandı
        if (son != null) yield* this.don(son, 1.2);
        return true;
      }.bind(this);
    if (!["tavsan", "penguen", "tavuk"].includes(id)) {
      const kop = id === "kopek";
      let uzan = kop && ihtimal(0.65);
      const yer = (adlar) => this.mobilyaYeri(adlar, uzan ? en + 0.1 : agiz, uzan ? this.en * 0.42 : max(en, 0.07));
      let y = kop ? null : yer(["potted plant"]);
      if (!y && !kop) {
        // bitki uzakta ya da önü kapalıysa ona dönüp bakar
        const b = (this.cevre.mobilya?.() || []).find((q) => q.ad === "potted plant" && hypot(q.x - this.pos.x, q.z - this.pos.z) < 4);
        if (b && (id === "keci" || id === "geyik")) {
          yield* this.don(atan2(b.x - this.pos.x, b.z - this.pos.z), 1.2);
          yield* this.oyna("bak", 2.2);
        }
      }
      if (uzan && !(y = yer(["couch", "bed", "chair"]))) uzan = false; // boyunca sığmıyorsa yalnız koklar
      y ||= yer(["couch", "bed", "chair", "dining table", "cabinet"]);
      if (!y) return false;
      if (uzan) {
        // eşyanın önüne, boyunca uzanır; başı çocuğa yakın yana
        const b = this.bakis(),
          d = [y.yuz + PI / 2, y.yuz - PI / 2].sort((p, q) => abs(sar(p - b)) - abs(sar(q - b)))[0];
        if (!(yield* git(y, d))) return true;
        // döndüğü gibi, eşyanın boyunca yatar: çenesi patilerinde, arada çocuğa bakar
        this.h3.yatis = 1;
        yield () => this.h3.yatS > 0.99;
        yield* this.oyna("cenePati", zar(6, 9));
        this.bak3();
        yield* this.oyna("kulak", 2.4);
        this.h3.bakY = 0;
        yield* this.kalk();
      } else {
        if (!(yield* git(y, y.yuz))) return true;
        yield* this.oyna("kokla", 3);
        // sırtı çocuğa dönük kalmaz: döner, ona bakar
        yield* this.don(this.yandan(0.6), 1.1);
        this.bak3();
        if (kop) yield* this.oyna("kuyruk", 1.6);
        else yield* this.bekle(1.4);
        this.h3.bakY = 0;
      }
    } else if (id === "tavsan") {
      const y = this.mobilyaYeri(["dining table", "cabinet", "couch", "chair"], en + 0.06, this.en * 0.42);
      if (!y || !(yield* git(y, y.yuz + (y.yan * PI) / 2))) return !!y;
      yield* this.oyna("kokla", 2);
      this.h3.yatis = 1;
      yield* this.bekle(zar(6, 9));
      this.bak3();
      yield* this.bekle(1.6);
      this.h3.bakY = 0;
      yield* this.kalk();
    } else {
      // köşeye kadar yürür, ardına bir bakar, sonra çocuğa döner
      const y = this.mobilyaYeri(["couch", "bed", "chair", "dining table", "cabinet"], en + 0.08, max(en, 0.08), true);
      if (!y || !(yield* git(y, y.yuz))) return !!y;
      yield* this.oyna("bak", 2.4);
      this.bak3();
      yield* this.bekle(1.4);
      this.h3.bakY = 0;
      yield* this.don(this.yandan(0.4), 1.2);
    }
    return true;
  }
  *gez(kat = zar(0.85, 1.15)) {
    const u = this.alan() * 0.85,
      H = this.cevre.harita?.();
    let X, Z;
    // görülen boş zemine gider; birkaç denemede bulamazsa evine yakın kalır
    for (let i = 0; i < 24; i++) {
      const a = zar(0, TAU),
        r = u * zar(0.3, 1) * (i < 16 ? 1 : 0.5);
      X = this.ev.x + sin(a) * r;
      Z = this.ev.z + cos(a) * r;
      // ilk denemelerde ekranda görünen zemini seçer: hayvan gözden kaybolmaz
      const g = this.cevre.yerGor?.(X, Z, i < 12 ? max(0.1, this.en * 0.35) : 0.1);
      const cz = i < 14 && Object.values(this.esyalar).some((e) => this.cizgide(e, e.p.x, e.p.z, X, Z, this.gen * 0.6)); // ağacın önünde durmaz
      if (!cz && (!H || (H.bak(X, Z) === 0 && g !== false && (g || i > 18 || !this.cevre.yerGor) && this.cevre.kadraj?.(X, Z, this.en * (i < 12 ? 0.9 : 0.5), i < 8 ? this.S : 0) !== false))) break;
      if (i === 23) {
        const e = this.cevre.kadraj?.(this.ev.x, this.ev.z) === false && this.cevre.kadraj(this.pos.x, this.pos.z) ? this.pos : this.ev;
        ((X = e.x), (Z = e.z));
      }
    }
    if (this.cevre.kisit2) [X, Z] = this.cevre.kisit2(X, Z, this.gen * 0.7 + 0.1);
    for (const e of this.engeller()) {
      const d = hypot(X - e.x, Z - e.z);
      if (d < e.r + 0.05) {
        X = e.x + ((X - e.x) / (d || 1)) * (e.r + 0.1);
        Z = e.z + ((Z - e.z) / (d || 1)) * (e.r + 0.1);
      }
    }
    if (hypot(X - this.pos.x, Z - this.pos.z) < 0.08) yield* this.bekle(0.6);
    yield* this.yol(X, Z, kat);
    if (kat > 1.2) return;
    if (ihtimal(0.5)) yield* this.don(this.yandan(zar(0.4, 1.3)));
  }
  *otla() {
    const e = this.esyalar.kap;
    if (e && this.can.kap.tur === "ot" && this.can.kap.kalan > 0.05 && ihtimal(0.5)) {
      yield* this.yanas(e, this.kabaUz(e), "kap");
      this.h3.oyna("ye", 5);
      const t1 = this.t + 5;
      yield (dt) => {
        this.can.ye(dt * 0.015);
        return this.t >= t1;
      };
      e.kalan(this.can.kap.kalan);
      return;
    }
    yield* this.gez();
    yield* this.oyna("otla", zar(3.4, 5));
  }
  /* -- büyüklerin ve çocuğun yaptıkları -- */
  basla(gen) {
    this.havuzIs = 0;
    this.verIs = null;
    this.isYer = null;
    this.haric = null;
    this.kul = null;
    this.is2 = null;
    this.balonKapa();
    this.birak();
    if (this.fir) {
      this.fir.kok.removeFromParent();
      this.fir = null;
    }
    for (const k of this.takimlar || []) (k.removeFromParent(), k.traverse((x) => x.geometry?.dispose())); // yarıda kalan sağma ve kırkmanın takımı
    this.takimlar = [];
    this.arabada = false;
    for (const ad of ["bitki", "sepet"])
      if (this.esyalar?.[ad]) {
        this.esyalar[ad].kok.removeFromParent();
        delete this.esyalar[ad];
      }
    if (this.h3) this.h3.icer = false;
    this.h3?.memeUc?.forEach((f) => f(0));
    if (this.h3?.yun?.elle) {
      this.h3.yun.elle = false;
      this.h3.yun.son = -1;
      yunBoy(this.h3, this.can.doluluk("yun"));
    }
    this.tutulan?.removeFromParent();
    this.tutulan = null;
    if (this.katKilit && this.kat <= 0.01) {
      // sıçrayışın tam başında kesildi: ayağı yerde, kilit kalmasın (yoksa eşyaların içinden yürür)
      this.katKilit = false;
      this.katTut = 0;
    }
    if (this.katKilit && this.kat > 0.01) {
      const s = this,
        g = gen;
      gen = (function* () {
        if (s.katTut > 0) {
          const i = s.inis(s.esyaBoy, s.yon);
          yield* s.sicra(i.x, i.z, 0);
        }
        s.katKilit = false;
        yield* g;
      })();
    }
    // suyun ya da tünelin içindeyken iş değişirse önce dışarı yürür
    const hv = this.suda,
      tn = this.esyalar.tunel,
      ic = hv ? hypot(this.pos.x - hv.p.x, this.pos.z - hv.p.z) < hv.r + this.gen * 0.5 : false;
    if (!ic) this.suda = null;
    if (ic || (tn && this.gor > 0.5 && this.icinde(tn, this.pos.x, this.pos.z, 0.02)[0] > 0)) {
      const s = this,
        g = gen;
      gen = (function* () {
        s.haric = ic ? "havuz" : "tunel";
        if (ic) {
          const a = s.v > 0.05 || hypot(s.pos.x - hv.p.x, s.pos.z - hv.p.z) < 0.05 ? s.yon : atan2(s.pos.x - hv.p.x, s.pos.z - hv.p.z);
          yield* s.gitDuz(hv.p.x + sin(a) * (hv.r + s.en * 0.5 + 0.12), hv.p.z + cos(a) * (hv.r + s.en * 0.5 + 0.12), 1.1);
        } else {
          const y = tn.kok.rotation.y,
            u = tn.l / 2 + s.en * 0.7,
            a0 = cos(s.yon - y) > 0 ? y : y + PI,
            a = s.tunelAcik(tn, a0) || !s.tunelAcik(tn, a0 + PI) ? a0 : a0 + PI;
          yield* s.gitDuz(tn.p.x + sin(a) * u, tn.p.z + cos(a) * u, 1.2);
        }
        s.haric = s.suda = null;
        yield* g;
      })();
    }
    this.uykuda = false;
    this.oyunda = null;
    this.gezer = false;
    this.gecici?.removeFromParent();
    this.gecici = null;
    this.v = this.v || 0;
    if (this.h3) {
      this.h3.uyku = this.h3.kayis = this.h3.iz = 0;
      this.h3.hava = false;
    }
    super.basla(gen);
  }
  ver(ne) {
    // mama:havuc, su, oyuncak:top, firca, uyku
    const c = this.can,
      [t, ad] = ne.split(":"),
      s = this,
      sonra = function* (g) {
        s.verIs = ne;
        yield* g;
        s.verIs = s.isYer = null;
        yield* s.yasa();
      };
    // art arda basınca iş baştan başlamaz: başladığını bitirir, düğme yine de karşılıksız kalmaz
    if (t === "uyku" ? this.t - (this.uykuT ?? -9) < 1.2 : this.verIs === ne && !c.uyuyor) {
      const e = this.esyalar[t === "mama" ? "kap" : t === "su" ? "su" : ""];
      if (t === "mama" && e) e.kalan((c.kap.kalan = max(c.kap.kalan, 1)));
      else if (t === "su" && e) e.kalan((c.sukap = 1));
      if (t !== "uyku" && this.t - (this.kalpT ?? -9) > 0.8) {
        this.kalpT = this.t;
        this.kalp(1);
      }
      return false;
    }
    if (t === "ikram" && c.kap.tur === ad && c.kap.kalan > 0.5) return false; // kabında duruyor, boşa gitmesin
    if (t !== "uyku" && c.uyuyor) c.uyandir();
    if (t === "mama" || t === "ikram") {
      c.koy(ad);
      this.koyKap();
      if (this.bek?.kap) this.olay("zeminAz");
      this.basla(sonra(this.kosYe("kap", () => this.ye())));
    } else if (t === "su") {
      c.suKoy();
      this.koySu();
      if (this.bek?.su) this.olay("zeminAz");
      this.basla(sonra(this.kosYe("su", () => this.ic())));
    } else if (t === "oyuncak") {
      if (!c.oyuncak.includes(ad)) c.oyuncak.push(ad);
      (this.istendi ||= new Set()).add(ad);
      if (!this.esyalar[ad]) this.koyOyuncak(ad);
      if (this.bek?.[ad]) {
        this.olay("zeminAz");
        this.basla(sonra(this.sevin()));
        this.olay("durum");
        return true;
      }
      this.basla(sonra(this.oyunOyna(ad)));
    } else if (t === "huner") {
      const q = (HUNER[this.id] || []).find((x) => x.ad === ad);
      if (!q || !HUNER_IS[ad]) return;
      if (!c.yeter(q)) this.olay("kucuk:" + ad);
      else if (q.urun && !c.hazir(ad)) {
        this.olay("bekle:" + ad);
        this.basla(sonra(this.oyna("basSalla", 1.8)));
      } else this.basla(sonra(HUNER_IS[ad](this)));
    } else if (t === "firca") this.basla(sonra(this.tara()));
    else if (t === "ortu") {
      c.ort();
      this.koyYatak();
      this.esyaCik();
      this.kalp(3, "yildiz");
      this.basla(sonra(this.ortuSer()));
    } else if (t === "sevin") {
      if (!this.verIs) this.basla(sonra(this.sevin()));
    } else if (t === "uyku") {
      this.uykuT = this.t;
      if (c.uyuyor) {
        c.uyandir();
      } else {
        c.yatir();
        this.basla(this.yasa());
      }
    }
    this.olay("durum");
    return true;
  }
  // yeni örtü: gidip üstüne kurulur, keyfini çıkarır
  *ortuSer() {
    this.bak3();
    yield* this.oyna(KEYIFLI[this.id][0], 1.8);
    this.h3.bakY = 0;
    yield* this.dinlen(8);
  }
  // ürün alındı: hayvanın dolusu boşalır, sepete girer
  urunVer(ad) {
    const q = (HUNER[this.id] || []).find((x) => x.ad === ad);
    if (!q || !this.can.al(ad)) return false;
    this.kalp(3, "yildiz");
    this.olay("urun:" + q.urun);
    this.olay("durum");
    return true;
  }
  *kosYe(ad, yap) {
    this.bak3();
    if (ihtimal(0.5)) this.cevre.cal(this);
    this.h3.bakY = 0;
    yield* yap();
  }
  dokun() {
    const c = this.can;
    if (c.uyuyor) {
      c.uyandir();
      this.kalp(2);
      this.olay("durum");
      return -1;
    }
    c.sev();
    this.kalp(4);
    this.olay("durum");
    const n = this.dokunus++ % 3;
    this.v = 0;
    this.w = 0;
    const s = this;
    // üç dokunuş üç ayrı iş: yanına gelir, kaçıp döner (kaçmayan kendini okşatır), sevinç gösterir. Henüz alışmamış ürkek önce kaçar
    const i = this.huy === "urkek" && c.sevgi < 0.25 ? [1, 0, 2][n] : n;
    if (i === 1 && KACAN[this.id])
      this.basla(
        (function* () {
          yield* s.kalk();
          yield* s.kacis();
          yield* s.yasa();
        })(),
      );
    else
      this.basla(
        (function* () {
          yield* s.kalk();
          if (i === 0) yield* s.yanima();
          else if (i === 1) {
            yield* s.don(s.yandan(HOSNUT.includes(s.id) ? 0.4 : 0.75), 1.5);
            s.cevre.cal(s);
            if (HOSNUT.includes(s.id)) {
              s.bak3();
              if (s.id === "fil") yield* s.oyna("selam", 4.4);
              yield* s.oyna("hosnut", 4.6);
            } else yield* s.oyna(s.id === "penguen" ? "temizle" : "surtun", 3.4);
          } else {
            yield* s.don(s.yandan(HOSNUT.includes(s.id) ? 0.4 : 0.6), 1.5);
            if (HOSNUT.includes(s.id)) s.bak3();
            s.cevre.cal(s);
            for (const a of KEYIFLI[s.id]) yield* s.oyna(a, a === "selam" ? 3.6 : 2);
          }
          s.kalp(3);
          s.h3.bakY = 0;
          yield* s.yasa();
        })(),
      );
    return n;
  }
  // kaçılacak yer: kişiden uzağa ya da yana, görülen boş zeminde, eşyaya çarpmadan, ekranda kalarak
  kacYer(uz, ters = 0) {
    const H = this.cevre.harita?.(),
      b = this.bakis(),
      s = ihtimal(0.5) ? 1 : -1,
      E_ = this.engeller();
    let iyi = null;
    for (let i = 0; i < 16; i++) {
      const y = b + PI + s * (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 0.2;
      for (const d of [uz, uz * 0.75, uz * 0.5, uz * 0.33]) {
        const X = this.pos.x + sin(y) * d,
          Z = this.pos.z + cos(y) * d,
          acik = (k) => {
            const x = this.pos.x + sin(y) * k,
              z = this.pos.z + cos(y) * k;
            return !E_.some((e) => hypot(e.x - x, e.z - z) < e.r + 0.03 && hypot(e.x - this.pos.x, e.z - this.pos.z) > hypot(e.x - x, e.z - z)) && !H?.kapali(x, z, this.iz());
          };
        if (!acik(d) || !acik(d * 0.66) || !acik(d * 0.33) || (H && H.bak(X, Z) !== 0) || (H && this.cevre.yerGor && !this.cevre.yerGor(X, Z, 0.08)) || this.cevre.kadraj?.(X, Z, this.en * 0.6) === false) continue;
        const p = d / uz + 0.25 * abs(sin(y - b)) + zar(0, 0.2) - (ters ? 0.5 * max(0, cos(y - ters)) : 0);
        if (!iyi || p > iyi.p) iyi = { x: X, z: Z, y, d, p };
        break;
      }
    }
    return iyi;
  }
  *kacis() {
    const kat = KACAN[this.id],
      uz = min(1.3, 0.3 + this.en * 1.5);
    yield* this.oyna("irkil", 0.34);
    this.cevre.cal(this);
    let q = this.kacYer(uz);
    if (!q) {
      // kaçacak yer yok: olduğu yerde dönüp sıçrar
      yield* this.don(this.yandan(1.2), 1.6);
      yield* this.oyna(KEYIFLI[this.id][1], 2);
      return yield* this.yanima(1, false);
    }
    yield* this.yol(q.x, q.z, kat, null, 0.1);
    // küçükler kıvrılarak kaçar
    if (["tavsan", "tavuk", "keci"].includes(this.id) && (q = this.kacYer(uz * 0.7, q.y + PI))) yield* this.yol(q.x, q.z, kat, null, 0.1);
    yield* this.don(this.yandan(0.5), 1.6);
    this.bak3();
    yield* this.oyna(this.id === "tavsan" ? "dikil" : this.id === "tavuk" ? "silkin" : "kulak", 2);
    this.h3.bakY = 0;
    yield* this.yanima(1, false);
    this.kalp(2);
  }
  /* -- kişi başka yana dönünce (kamera3.js takip) -- */
  // şimdi çağrılamaz: uyuyor, suda, arabada, yüksekte; kişinin istediği iş biraz daha beklenir
  mesgul(dis) {
    return this.can.uyuyor || this.ucuyor || this.arabada || !!this.tutulan || this.h3.uyku > 0 || (this.verIs && dis < 9) || (this.suda && dis < 5) || (this.tunekte && !this.tunekte.esya && dis < 7);
  }
  // görülen zemine taşınır: yakındaysa yürür, uzaktaysa ekranın kenarından girer (q.kenar), o da yoksa yerinde yumuşakça belirir
  cagir(q) {
    const s = this,
      k = q.kenar === undefined || q.kenar === null ? null : q.kenar || [q.x, q.z];
    this.ev.x = this.yer.x = q.x;
    this.ev.z = this.yer.z = q.z;
    // kartal olduğu yerden uçarak gelir
    if (k && this.govY === undefined) {
      this.birak();
      this.suda = this.kul = this.haric = null;
      this.katKilit = false;
      this.kat = this.v = this.w = 0;
      this.h3.yatis = this.h3.yatS = 0;
      this.pos.x = k[0];
      this.pos.z = k[1];
      this.yon = q.kenar ? atan2(q.x - k[0], q.z - k[1]) : this.yandan(0.8);
      if (!q.kenar) this.gor = 0;
      this.yerles();
    }
    this.basla(
      (function* () {
        yield* s.yol(q.x, q.z, 1.6);
        yield* s.don(s.yandan(0.6));
        s.bak3();
        yield* s.ot();
        s.h3.bakY = 0;
        yield* s.yasa();
      })(),
    );
  }
  // saniyede beş kez: hayvan ekranda mı. Evi de görülen yerde kalır; ekranda olmayan kap, su, oyuncak yeniden yanında çıkar
  gorunur(gor) {
    const K = this.cevre.kadraj;
    if (!gor || !K || this.gor < 1 || this.can.uyuyor || this.verIs || this.ucuyor || this.katKilit) return;
    if (K(this.ev.x, this.ev.z)) this.evDis = 0;
    else if ((this.evDis = (this.evDis || 0) + 0.2) > 4 && this.cevre.yerDenetle?.(this.pos.x, this.pos.z, 0.1) === "zemin") {
      this.evDis = 0;
      this.ev.x = this.yer.x = this.pos.x;
      this.ev.z = this.yer.z = this.pos.z;
    }
    for (const ad in this.esyalar) {
      const e = this.esyalar[ad];
      if (!e || !e.p || e.sil || e.tutuk || e.git || !BEKLER.has(ad) || this.kul === e || this.haric === ad || this.oyunda === e || this.suda === e || this.tasir === e || this.tunekte?.esya === e || K(e.p.x, e.p.z)) {
        if (e) e.dis = 0;
        continue;
      }
      const uz = hypot(e.p.x - this.ev.x, e.p.z - this.ev.z);
      if ((e.dis = (e.dis || 0) + 0.2) > (ad === "kap" || ad === "su" ? 5 : 8) && uz > (ad === "kap" || ad === "su" ? 0 : min(1.3, this.menzil() * 0.8)) && !(e.elle && uz < this.menzil())) {
        e.dis = 0;
        this.beklet(ad);
        if (this.kur && e.elle && uz >= this.menzil()) ((e.elle = 0), delete this.can.yer[ad]);
      }
    }
  }
  // kap ekranda değilse kendiliğinden ona gitmez (az sonra yanında çıkar)
  onunde(ad) {
    const e = this.esyalar[ad];
    return !!e && this.cevre.kadraj?.(e.p.x, e.p.z) !== false;
  }
  gitYeni(p) {
    const s = this;
    if (this.can.uyuyor) return;
    if (this.arabada) {
      this.arabaHedef = p.clone();
      return;
    }
    this.basla(
      (function* () {
        yield* s.yol(p.x, p.z, 1.2);
        yield* s.don(s.yandan(0.6));
        s.bak3();
        yield* s.ot();
        s.h3.bakY = 0;
        yield* s.yasa();
      })(),
    );
  }
  // parmakla: topa dokununca top yuvarlanır, eşya sürüklenince yeri değişir
  tut(o, d) {
    const R = new T.Ray(o, d),
      v = V();
    let en = null;
    for (const ad in this.esyalar) {
      const e = this.esyalar[ad];
      if (ad === "yatak" && this.uykuda) continue;
      const h = ad === "top" ? e.r : ad === "yatak" ? 0.03 : max(0.1, ad === "kap" || ad === "su" ? this.agizY : 0.15),
        r = ad === "top" ? e.r * 1.7 + 0.02 : e.r,
        k = new T.Box3(V(e.p.x - r, this.ev.y, e.p.z - r), V(e.p.x + r, this.ev.y + h * 1.3 + 0.02, e.p.z + r));
      if (R.intersectBox(k, v)) {
        const u = v.distanceTo(o);
        if (!en || (ad === "top" ? u * 0.7 : u) < en.u) en = { ad, u, e };
      }
    }
    return en;
  }
  esyaDokun(ad) {
    const c = this.can,
      s = this;
    if (ad === "yuva" && TV.yumurtaUcur(this)) return;
    if (c.uyuyor) return;
    const g =
      {
        yuva: () => TV.yuvaDokun(s),
        kap: () => (c.kap.kalan > 0 ? s.ye() : s.iste("mama")),
        su: () => (c.sukap > 0 ? s.ic() : s.iste("su")),
        yatak: () => s.dinlen(10),
        cicek: () => ISCI.sula(s),
      }[ad] || (() => s.oyunOyna(ad));
    this.basla(
      (function* () {
        yield* g();
        yield* s.yasa();
      })(),
    );
  }
  yereGel(o, d) {
    if (d.y > -0.05) return null;
    const t = (this.ev.y - o.y) / d.y;
    return t < 0.15 || t > 6 ? null : o.clone().addScaledVector(d, t);
  }
  tasi(ad, p) {
    const e = this.esyalar[ad],
      s = this,
      u = hypot(p.x - this.ev.x, p.z - this.ev.z),
      m = this.menzil();
    // üstünde ya da içinde hayvan varken eşya yerinden oynamaz
    if (
      !e ||
      e === this.suda ||
      (ad === "basamak" && this.katKilit) ||
      ((ad === "yatak" || ad === "yuva") && this.h3.yatS > 0.05) ||
      (ad === "tunel" && this.haric === ad)
    )
      return;
    if (!e.tutuk) {
      e.tutuk = true;
      e.eski = [e.p.x, e.p.z];
      // yediği kap elinden alınırsa bakar, yere konunca yanına gider
      if (this.kul === e && !this.can.uyuyor)
        this.basla(
          (function* () {
            s.bak3();
            yield* s.oyna("kulak", 1.4);
            const t1 = s.t + 8;
            yield () => (!e.tutuk && !e.git) || s.t > t1;
            s.h3.bakY = 0;
            if (ad === "kap") yield* s.ye();
            else if (ad === "su") yield* s.ic();
            yield* s.yasa();
          })(),
        );
    }
    if (u > m) {
      p.x = this.ev.x + ((p.x - this.ev.x) * m) / u;
      p.z = this.ev.z + ((p.z - this.ev.z) * m) / u;
    }
    // parmak mobilyanın üstüne giderse eşya onun kenarında kalır, içine girmez
    if (ad !== "top" && !this.duvarUygun(e, p.x, p.z)) {
      const [x, z] = this.cevre.kisit2?.(p.x, p.z, e.r * 0.94) || [p.x, p.z],
        yer = this.duvarUygun(e, x, z) ? [x, z] : this.duvarUygun(e, e.p.x, e.p.z) ? [e.p.x, e.p.z] : null;
      if (yer) [p.x, p.z] = yer;
    }
    e.elle = true;
    e.git = null;
    e.p.x = p.x;
    e.p.z = p.z;
    e.kok.position.x = p.x;
    e.kok.position.z = p.z;
    if (e.v) e.v.set(0, 0, 0);
    this.can.yer[ad] = this.yerel(p);
  }
  // parmak kalkınca eşya sığdığı en yakın yere oturur
  birakti(ad) {
    const e = this.esyalar[ad];
    if (!e) return;
    e.tutuk = false;
    if (ad === "top") {
      const [x, z] = this.cevre.kisit2?.(e.p.x, e.p.z, e.r + 0.02) || [e.p.x, e.p.z];
      if (hypot(x - e.p.x, z - e.p.z) > 0.01) e.git = [x, z];
      return;
    }
    // küçülmüş eşya geniş bir yere bırakılınca eski boyuna döner
    if (e.o < 1) {
      const o = e.o,
        r = e.r;
      e.r /= o;
      e.o = 1;
      if (!this.yerUygun(ad, e.p.x, e.p.z)) ((e.r = r), (e.o = o));
    }
    this.esyaCik();
    // yakında boş yer yoksa hayvanın ya da mobilyanın üstünde kalmaz, alındığı yere döner
    if (!e.git && !e.sil && e.eski && !this.yerUygun(ad, e.p.x, e.p.z, !this.cevre.harita?.()?.sabit)) e.git = e.eski;
    if (e.git) this.can.yer[ad] = this.yerel({ x: e.git[0], z: e.git[1] });
  }
  topVur(d) {
    const e = this.esyalar.top;
    if (!e) return;
    const a = atan2(d.x, d.z) + zar(-0.35, 0.35),
      v = 1.5;
    e.al = 0;
    e.v.set(sin(a) * v, 1.1, cos(a) * v);
    e.serbest = true;
    if (this.can.uyuyor) return;
    const s = this;
    this.basla(
      (function* () {
        yield* s.kalk();
        if (s.id === "kopek") yield* s.topGetir();
        else yield* s.topOyna(2);
        s.can.oyna(0.15);
        s.olay("durum");
        yield* s.yasa();
      })(),
    );
  }
  /* -- her karede -- */
  topla(dt) {
    const e = this.esyalar.top;
    if (!e) return;
    if (this.tasir === e) {
      const r = e.r / this.olc,
        p = this.bogazDunya(0.135, (r - 0.007) / this.h3.boy); // iki çenesinin arası; ağzı topun boyu kadar açılır
      this.h3.tasiC = 35 + (r - 0.038) * 400;
      this.tasK = min(1, (this.tasK ?? 1) + dt * 7);
      p.y -= e.r;
      e.kok.position.lerp(p, this.tasK);
      e.kok.position.y = max(this.ev.y, e.kok.position.y);
      e.p.set(p.x, this.ev.y, p.z);
      return;
    }
    // gövdeye, ayağa ya da yerdeki başa değen top yana yuvarlanır
    if (this.kul !== e && !e.tutuk && this.gor > 0.3 && !(e.al > this.t)) {
      const G = this.govde(0.42),
        m = this.agizDunya();
      if (m.y - this.ev.y < e.r * 2.2) G.push([m.x, m.z, 0.05 + 0.06 * this.S]);
      // hortumun yere yakın boğumları da topa değer
      const h = this.h3;
      for (let i = 6; i < h.hortum.length; i += 2) {
        m.setFromMatrixPosition(h.F[h.P[h.hortum[i]].kem]).applyMatrix4(h.govde.matrixWorld);
        if (m.y - this.ev.y < e.r * 2) G.push([m.x, m.z, 0.055 * this.S, 1]);
      }
      for (const [x, z, r, hor] of G) {
        const u = hypot(e.p.x - x, e.p.z - z),
          g = r + e.r - u;
        if (g > 0) {
          const a = u > 0.001 ? atan2(e.p.x - x, e.p.z - z) : this.yon + 1.5,
            k = max(0, 0.25 + g * 3 - (e.v.x * sin(a) + e.v.z * cos(a)));
          e.v.x += sin(a) * k * min(1, dt * 12);
          e.v.z += cos(a) * k * min(1, dt * 12);
          e.p.x += sin(a) * min(g, dt * (hor ? 1.5 : 0.5));
          e.p.z += cos(a) * min(g, dt * (hor ? 1.5 : 0.5));
        }
      }
    }
    const v = hypot(e.v.x, e.v.z);
    e.b += e.v.y * dt;
    e.v.y -= 5 * dt;
    if (e.b <= 0) {
      e.b = 0;
      e.v.y = e.v.y < -0.5 ? -e.v.y * 0.55 : 0;
    }
    if (v < 0.012) {
      e.v.x = e.v.z = 0;
    } else {
      const x0 = e.p.x,
        z0 = e.p.z;
      e.p.x += e.v.x * dt;
      e.p.z += e.v.z * dt;
      const s = Math.exp(-dt * (e.b > 0.01 ? 0.2 : e.al > this.t ? 5 : 0.95));
      e.v.x *= s;
      e.v.z *= s;
      const q = new T.Quaternion().setFromAxisAngle(V(e.v.z, 0, -e.v.x).normalize(), (v * dt) / e.r);
      e.ic.quaternion.premultiply(
        new T.Quaternion()
          .setFromAxisAngle(V(0, 1, 0), -e.kok.rotation.y)
          .multiply(q)
          .multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), e.kok.rotation.y)),
      );
      const m = this.alan(),
        dx = e.p.x - this.ev.x,
        dz = e.p.z - this.ev.z,
        u = hypot(dx, dz),
        sek = (nx, nz) => {
          const k = e.v.x * nx + e.v.z * nz;
          if (k < 0) {
            e.v.x -= 1.6 * k * nx;
            e.v.z -= 1.6 * k * nz;
          }
        };
      if (u > m) {
        e.p.x = this.ev.x + (dx / u) * m;
        e.p.z = this.ev.z + (dz / u) * m;
        sek(-dx / u, -dz / u);
      }
      if (this.cevre.kisit2) {
        const [X, Z] = this.cevre.kisit2(e.p.x, e.p.z, e.r);
        const a = X - e.p.x,
          b = Z - e.p.z,
          w = hypot(a, b);
        if (w > 1e-4) {
          e.p.x = X;
          e.p.z = Z;
          sek(a / w, b / w);
        }
      }
      const YOL = ["kap", "su", "havuz", "basamak", "tunel", "yuva", "cicek", "bitki", "sepet", "yatak"];
      for (const ad of YOL) {
        const q = this.esyalar[ad];
        if (!q || (ad === "yatak" && e.b > q.h)) continue;
        const a = e.p.x - q.p.x,
          b = e.p.z - q.p.z,
          w = hypot(a, b),
          r = q.r + e.r;
        if (w < r && w > 1e-4) {
          e.p.x = q.p.x + (a / w) * r;
          e.p.z = q.p.z + (b / w) * r;
          sek(a / w, b / w);
        }
      }
      // eşyadan seken top mobilyanın içine itilmez: eski yerinde kalıp geri döner
      const H = this.cevre.kip?.() !== "resim" && this.cevre.harita?.();
      if (H && H.kapali(e.p.x, e.p.z, e.r * 0.8) && !H.kapali(x0, z0, e.r * 0.8)) {
        e.p.x = x0;
        e.p.z = z0;
        e.v.x *= -0.4;
        e.v.z *= -0.4;
      }
    }
    e.kok.position.set(e.p.x, this.ev.y + e.b, e.p.z);
  }
  guncelle(dt) {
    this.canSay += dt;
    if (this.canSay > 1) {
      this.canSay = 0;
      const e = this.can.evre(),
        u = this.can.uyuyor;
      this.can.ilerle(Date.now(), false);
      if (this.can.uyuyor !== u) this.olay("durum");
      if (this.h3.yun) yunBoy(this.h3, this.can.doluluk("yun"));
      if (++this.canTik % 20 === 0) this.olay("durum");
    }
    return super.guncelle(dt);
  }
  // ayağın bastığı yerin yüksekliği: minder ya da saman üstünde biraz yüksek
  destek(x, z) {
    let h = 0;
    for (const y of [this.esyalar.yatak, this.esyalar.yuva])
      if (y && y.b0 > 0.9) h = max(h, (y.h * 0.85 + 0.022 * (this.h3.kaySS || 0)) * yum(y.r * 1.02, y.r * 0.9, hypot(x - y.p.x, z - y.p.z)));
    return h;
  }
  basilan() {
    const B = this.h3.B;
    return B.length ? B.reduce((t, b) => t + (b.yk || 0), 0) / B.length : this.destek(this.pos.x, this.pos.z);
  }
  // her ayak kendi bastığı yere iner; gövde dördünün ortasında durur
  ayakBas(dt) {
    const o = this.olc,
      kat = this.kat;
    for (const b of this.h3.B) {
      const d = this.katKilit ? kat : this.destek(b.x * o, b.z * o);
      b.yk = this.katKilit ? kat : yakla(b.yk ?? d, d, b.hav ? 16 : 7, dt);
      b.zem = (b.yk - kat) / o;
    }
  }
  yurut(dt) {
    const h = this.h3,
      o = this.olc;
    this.sonum(dt);
    this.acil(dt);
    this.yon += this.w * dt;
    this.pos.x += sin(this.yon) * this.v * dt;
    this.pos.z += cos(this.yon) * this.v * dt;
    h.yon = this.yon;
    h.pos.set(this.pos.x / o, 0, this.pos.z / o);
    h.agiz += (this.cevre.agiz(this) - h.agiz) * min(1, dt * 16);
    this.ayakBas(dt);
    h.guncelle(dt / sqrt(o));
    if (!this.katKilit) {
      const s = this.suda,
        u = s ? hypot(this.pos.x - s.p.x, this.pos.z - s.p.z) : 9;
      this.kat = yakla(this.kat, s ? (u < s.r * 0.72 ? 0.02 : u < s.r * 1.25 ? s.dudak * 0.95 : 0) : this.basilan(), 7, dt);
    } else if (this.kat < 0.004 && !this.katTut) this.katKilit = false;
    h.kok.position.y = (this.ev.y + this.kat) / o;
    h.kok.scale.setScalar(0.5 + 0.5 * yum(0, 1, this.gor));
    this.kok.visible = this.gor > 0;
    this.kok.updateMatrixWorld(true);
    for (const k of this.takimlar || []) k.userData.tik?.(dt); // koşum ve araba atın o anki yerine göre durur
    this.topla(dt);
    this.esyalar.yuva?.tik(this, dt);
    this.esyalar.cicek?.tik(this, dt);
    const g = this.cevre.goz();
    this.isr.guncelle(dt, g);
    if (!this.duzeldi && this.t > 0.6) {
      this.duzeldi = true;
      if (this.cevre.kisit2)
        for (const ad in this.esyalar) {
          const e = this.esyalar[ad];
          for (let i = 0; i < 3; i++) [e.p.x, e.p.z] = this.cevre.kisit2(e.p.x, e.p.z, e.r + 0.03);
          e.kok.position.x = e.p.x;
          e.kok.position.z = e.p.z;
        }
    } // duvarlar görülünce eşyalar önlerine alınır
    if (this.duzeldi && this.gor > 0.9 && (this.cikSay = (this.cikSay ?? 0) - dt) < 0) {
      this.cikSay = this.bekleyenCik() ? 0.5 : 1.5;
      this.esyaCik();
    }
    if (this.duzeldi)
      for (const ad in this.esyalar) {
        const e = this.esyalar[ad];
        if (e.sil) {
          // kaldırılan eşya küçülüp gider
          e.b0 = (e.b0 ?? 1) - dt * 2.6;
          if (e.b0 > 0) e.kok.scale.setScalar(max(0.01, e.b0 * (e.o ?? 1)));
          else if (e.sil === 2) this.beklet(ad);
          else {
            e.kok.removeFromParent();
            delete this.esyalar[ad];
          }
          continue;
        }
        if (e.sekT && (e.sekT = e.git && !e.tutuk ? 1 : 0)) {
          e.b0 = max(0.05, (e.b0 ?? 1) - dt * 3.2);
          e.kok.scale.setScalar(max(0.01, e.b0 * (e.o ?? 1)));
          if (e.b0 > 0.06) continue;
          e.sekT = 0;
        }
        if (e.git) {
          const x = e.git[0] - e.p.x,
            z = e.git[1] - e.p.z,
            u = hypot(x, z);
          if (e.b0 < 0.1 || u < 0.02) {
            e.p.x = e.git[0];
            e.p.z = e.git[1];
            e.git = null;
          } else {
            const s = min(u, 0.9 * dt);
            e.p.x += (x / u) * s;
            e.p.z += (z / u) * s;
          }
          e.kok.position.x = e.p.x;
          e.kok.position.z = e.p.z;
        }
        if ((e.b0 ??= 0) < 1) {
          e.b0 = min(1, e.b0 + dt * 2.6);
          const q = e.b0;
          e.kok.scale.setScalar(max(0.01, 1 + 1.7 * (q - 1) ** 3 + 0.7 * (q - 1) ** 2));
          e.oG ??= e.o ?? 1;
        }
        if (e.oG && abs(e.oG - (e.o ?? 1)) > 0.002) e.oG = yakla(e.oG, e.o, 5, dt);
        if (e.oG && e.oG !== 1) ((e.kok.scale.x = e.kok.scale.y * e.oG), (e.kok.scale.z = e.kok.scale.y * e.oG));
      }
    // su kıpırdar; ağzı ya da gövdesi suya değince halka halka açılır
    for (const ad of ["su", "havuz", "kap"]) {
      const e = this.esyalar[ad];
      if (!e?.oynat || (ad === "su" && this.can.sukap <= 0)) continue;
      let g = 0,
        q = null;
      if (ad === "havuz" && this.suda === e) ((g = 0.35 + min(0.65, this.v * 3 + (h.har.length ? 0.4 : 0))), (q = this.pos));
      else if (
        this.kul === e &&
        h.har.some((x) => x.bit == null && (x.ad === "ye" || x.ad === "ot") && h.t - x.bas > 1 && h.t - x.bas < x.sure - 0.8)
      ) {
        q = this.agizDunya();
        g = hypot(q.x - e.p.x, q.z - e.p.z) < e.r * 1.1 ? 0.8 : 0;
      }
      const a = e.kok.rotation.y,
        dx = q ? q.x - e.p.x : 0,
        dz = q ? q.z - e.p.z : 0;
      e.oynat(dt, g, q && { x: dx * cos(a) - dz * sin(a), z: dx * sin(a) + dz * cos(a) });
    }
    const hv = this.esyalar.havuz;
    if (hv) hv.suAg.position.y = hv.su + 0.004 * sin(this.t * 2.3) + (this.suda ? 0.006 * sin(this.t * 9) : 0);
    {
      const n = this.can.gun();
      if (n !== this.gunSay) {
        this.gunSay = n;
        this.etk?.removeFromParent();
        this.etk = E.etiket(`${n} gün`);
        if (this.etk) this.esyaKok.add(this.etk);
      }
      const e = this.etk;
      if (e) {
        e.visible = !this.balon && this.gor > 0.6;
        const yk =
            this.ev.y +
            this.kat +
            max((h.yatS > 0.5 || h.kaySS > 0.5 ? 0.72 : 1.06) * this.S, h.agizYer((this.eV ||= V())).y * o + ((h.a.etk ?? 0.32) + 0.1) * this.S),
          u = g.distanceTo(this.pos),
          b = max(0.16, min(0.34, u * 0.115)) * min(1, 0.45 + this.S * 1.6); // küçük hayvanın yazısı da küçük
        this.etY = yakla(this.etY ?? yk, yk, 5, dt);
        e.position.set(this.pos.x + sin(this.yon) * this.agizZ * 0.35, this.etY + b * 0.32, this.pos.z + cos(this.yon) * this.agizZ * 0.35);
        e.scale.setScalar(b);
        e.lookAt(g);
      }
    }
    if (this.balon) {
      const b = this.balon;
      b.t += dt;
      const s = min(0.2 + 0.06 * this.S, 0.11 * max(0.5, g.distanceTo(b.position.lengthSq() ? b.position : this.pos))) * (1 - (1 - min(1, b.t * 3)) ** 3),
        p = V(
          this.pos.x + sin(this.yon) * this.agizZ * 0.5,
          this.ev.y + this.kat + this.S * 1.12 + 0.16,
          this.pos.z + cos(this.yon) * this.agizZ * 0.5,
        );
      b.position.copy(p);
      b.scale.setScalar(max(0.001, s));
      b.lookAt(g);
    }
    return this;
  }
  at() {
    this.balonKapa();
    this.isr.bitir();
    this.esyaKok.removeFromParent();
    this.bitti = true;
    this.civ?.h3.at();
    bosalt(this.esyaKok);
    super.at();
  }
}
let Kartal = null;
// odada yaşayan hayvan: kartalın yüksek yerlere konan ayrı bir hâli var
export function evcilYap(h, ...a) {
  return new (h.id === "kartal" ? (Kartal ||= kartalSinif(Evcil)) : Evcil)(h, ...a);
}
export { Yasam };
