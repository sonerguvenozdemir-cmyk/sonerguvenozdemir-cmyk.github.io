// Odadaki hayvanın hayatı: acıkır, susar, oynamak ister, uyur, büyür. Sayfa kapalıyken de gerçek saate göre ilerler.
// Hiçbir şey kötüleşip bitmez: bakılmayınca yalnızca karnı acıkır ve uykusu gelir, hayvan hep iyidir.
const { min, max, floor } = Math,
  SAAT = 3600e3,
  k01 = (x) => min(1, max(0, x));
export const YEMEK = {
  // ad: tek kabın doyurduğu ve keyif verdiği
  kopek: ["mama", "kemik", "havuc"],
  inek: ["ot", "saman", "elma"],
  at: ["saman", "havuc", "elma"],
  koyun: ["ot", "saman", "havuc"],
  keci: ["ot", "dal", "saman"],
  tavsan: ["havuc", "marul", "ot"],
  geyik: ["ot", "elma", "dal"],
  fil: ["dal", "saman", "elma"],
  deve: ["saman", "dal", "havuc"],
  zurafa: ["agac", "havuc", "elma"],
  penguen: ["balik"],
  kartal: ["balik"],
  tavuk: ["bugday", "marul", "havuc"],
};
export const OYUNCAK = {
  kopek: ["top"],
  inek: ["top"],
  at: ["top"],
  koyun: ["top"],
  keci: ["top", "basamak"],
  tavsan: ["tunel", "top"],
  geyik: ["top"],
  fil: ["top", "havuz"],
  deve: ["top"],
  zurafa: ["top"],
  penguen: ["havuz", "top"],
  kartal: ["top", "havuz"],
  tavuk: ["top"],
};
// sepetten verilen ikramlar: süt ve yumurta köpeğin de hakkı; atın havucu, zürafanın elması öbür hayvanlara
export const IKRAM = {
  kopek: ["sut", "yumurta"],
  inek: ["havuc"],
  keci: ["havuc", "elma"],
  geyik: ["havuc"],
  koyun: ["elma"],
  deve: ["elma"],
};
// sepetten yapılanlar: [ne, sepetten ne gider]; örtü yatağa serilir, kahvaltı çocuğa
export const SEPET_IS = { ortu: ["yun"], kahvalti: ["yumurta", "sut", "elma", "bogurtlen", "hurma"] };
const DOY = {
    sut: 0.25,
    yumurta: 0.3,
    mama: 0.75,
    bugday: 0.7,
    saman: 0.7,
    ot: 0.6,
    balik: 0.8,
    dal: 0.6,
    agac: 0.75,
    havuc: 0.4,
    elma: 0.4,
    marul: 0.4,
    kemik: 0.3,
  },
  KEYIF = { sut: 0.3, yumurta: 0.35, kemik: 0.3, havuc: 0.12, elma: 0.15, balik: 0.12, marul: 0.08 };
// Hayvanın aileye verdiği şeyler ve gördüğü işler. urun: sepete giren şey, sure: yeniden dolması kaç saat sürer (yalnız ürünlerde), evre: en az hangi evrede (yoksa hep)
export const HUNER = {
  inek: [{ ad: "sut", urun: "sut", sure: 6 }],
  keci: [{ ad: "sut", urun: "sut", sure: 8 }],
  koyun: [{ ad: "yun", urun: "yun", sure: 30 }],
  at: [{ ad: "araba" }],
  kartal: [{ ad: "kon" }, { ad: "ucus" }, { ad: "dalis" }],
  tavuk: [
    { ad: "yumurta", urun: "yumurta", sure: 8, evre: 1 },
    { ad: "civciv", evre: 2 },
  ],
  kopek: [{ ad: "pati" }, { ad: "getir" }],
  tavsan: [{ ad: "hopla" }],
  fil: [{ ad: "sula" }],
  zurafa: [{ ad: "kopar", urun: "elma", sure: 8 }],
  geyik: [{ ad: "bogurtlen", urun: "bogurtlen", sure: 8 }],
  deve: [{ ad: "hurma", urun: "hurma", sure: 10, evre: 1 }],
  penguen: [{ ad: "kaygan" }],
};
// bebekken başka modelle çizilenler ve bebekliği çabuk geçenler (civciv bir günde tüylenir)
export const YAVRU = { tavuk: "civciv" },
  COCUK_HIZ = { tavuk: 5 };
export const EVRE = ["Bebek", "Yavru", "Genç", "Büyük"],
  EVRE_SINIR = [0, 0.3, 0.65, 1],
  GUN = 14; // iki haftada büyür
export const yatan = (id) => !["at", "fil", "zurafa", "penguen", "kartal"].includes(id);
const DUSUS = { tok: 1 / 9, su: 1 / 8, nese: 1 / 10, temiz: 1 / 40 };
export class Yasam {
  constructor(d) {
    Object.assign(this, d);
    this.duzelt();
  }
  // eski sürümde ya da yarım yazılmış kayıt: eksik ve bozuk değer yerine sağlam bir başlangıç değeri konur
  duzelt() {
    const an = Date.now(),
      sayi = (k, y, a = 0, b = 1) => {
        this[k] = Number.isFinite(this[k]) ? min(b, max(a, this[k])) : y;
      },
      nesne = (x) => x && typeof x === "object" && !Array.isArray(x);
    for (const [k, y] of Object.entries({ tok: 0.55, su: 0.6, nese: 0.7, enerji: 0.9, temiz: 1, sevgi: 0, buyume: 0, sukap: 0 })) sayi(k, y);
    sayi("dogum", an, 1, Infinity);
    sayi("son", an, 1, Infinity);
    sayi("uyanikSon", 0, 0, Infinity);
    this.uyuyor = !!this.uyuyor;
    if (this.uykuSon != null) sayi("uykuSon", 0, 0, Infinity);
    if (this.sonGor != null) sayi("sonGor", an, 1, Infinity);
    if (this.cicek != null) sayi("cicek", 0);
    if (this.ortu != null && !Number.isInteger(this.ortu)) delete this.ortu;
    if (!nesne(this.dolu)) this.dolu = {};
    for (const k in this.dolu) if (!Number.isFinite(this.dolu[k])) delete this.dolu[k];
    if (!nesne(this.gunluk)) this.gunluk = null;
    const Y = YEMEK[this.id];
    if (!Y) return;
    if (!nesne(this.kap) || !Object.hasOwn(DOY, this.kap.tur)) this.kap = { tur: Y[0], kalan: 0 };
    this.kap.kalan = Number.isFinite(this.kap.kalan) ? k01(this.kap.kalan) : 0;
    this.oyuncak = [...new Set(Array.isArray(this.oyuncak) ? this.oyuncak : [])].filter((o) => OYUNCAK[this.id].includes(o));
    if (!this.oyuncak.length) this.oyuncak = [OYUNCAK[this.id][0]];
    if (!nesne(this.yer)) this.yer = {};
    for (const k in this.yer) if (!Array.isArray(this.yer[k]) || this.yer[k].length < 2 || !this.yer[k].every(Number.isFinite)) delete this.yer[k];
  }
  static yeni(id, an = Date.now()) {
    return new Yasam({
      id,
      dogum: an,
      son: an,
      tok: 0.55,
      su: 0.6,
      nese: 0.7,
      enerji: 0.9,
      temiz: 1,
      sevgi: 0,
      buyume: 0,
      uyuyor: false,
      uyanikSon: an + 0.5 * SAAT,
      kap: { tur: YEMEK[id][0], kalan: 0 },
      sukap: 0,
      oyuncak: [OYUNCAK[id][0]],
      yer: {},
      bakim: 0,
    });
  }
  veri() {
    const { ...d } = this;
    return JSON.parse(JSON.stringify(d));
  }
  // sıradaki yemeği: ikram bitince yine kendi yemeğini ister
  yemegi() {
    return YEMEK[this.id].includes(this.kap.tur) ? this.kap.tur : YEMEK[this.id][0];
  }
  /* -- günlük: bugün ne yaptı. yeni gün başlayınca dün kenara konur -- */
  bugun(an = this.son) {
    const t = new Date(an),
      g = t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate();
    if (this.gunluk?.g !== g) {
      this.dunku = this.gunluk || null;
      this.gunluk = { g };
    }
    return this.gunluk;
  }
  not(ad, n = 1) {
    const b = this.bugun(Date.now());
    b[ad] = +((b[ad] || 0) + n).toFixed(3);
  }
  gece(an) {
    const s = new Date(an).getHours();
    return s >= 21 || s < 7;
  }
  // an'a kadar ilerler; uzakta: kimse bakmıyorken kabındakini kendi yer
  ilerle(an = Date.now(), uzakta = true) {
    if (an < this.son) {
      // telefonun saati geri alındı: bütün saatler birlikte kayar; hayvan küçülmez, uykuda da kalmaz
      const f = this.son - an;
      this.dogum -= f;
      this.uyanikSon = max(0, this.uyanikSon - f);
      if (this.uykuSon) this.uykuSon -= f;
      if (this.sonGor) this.sonGor = max(1, this.sonGor - f);
      this.son = an;
      return this;
    }
    let kalan = min(an - this.son, 60 * 24 * SAAT);
    this.son = an - kalan;
    while (kalan > 0) {
      const adim = min(kalan, uzakta ? SAAT / 6 : kalan),
        h = adim / SAAT;
      this.son += adim;
      kalan -= adim;
      const u = this.uyuyor ? 0.45 : 1;
      for (const k in DUSUS) this[k] = max(0.06, this[k] - DUSUS[k] * h * u);
      if (this.cicek > 0) this.cicek = max(0, this.cicek - h / 30); // saksı bir günde susar
      if (this.uyuyor) {
        this.enerji = k01(this.enerji + h / 7);
        const b = this.bugun();
        b.uyku = +((b.uyku || 0) + h).toFixed(4);
        if (this.enerji > 0.92 && this.son > (this.uykuSon || 0) && !this.gece(this.son)) {
          this.uyuyor = false;
          this.uyanikSon = this.son + SAAT;
        }
      } else {
        this.enerji = max(0.05, this.enerji - h / 13);
        if (this.son > this.uyanikSon && (this.gece(this.son) || this.enerji < 0.14)) this.uyuyor = true;
      }
      if (uzakta && !this.uyuyor) {
        if (this.tok < 0.55 && this.kap.kalan > 0) this.ye(min(this.kap.kalan, 0.5));
        if (this.su < 0.5 && this.sukap > 0) this.ic(min(this.sukap, 0.4));
      }
      this.dol(h);
      const bakim = (this.tok + this.su + this.nese + this.temiz) / 4;
      this.buyu((h / (GUN * 24)) * (0.45 + 0.75 * bakim));
    }
    this.son = an;
    if (!uzakta) this.sonGor = an; // çocuk en son şimdi yanındaydı
    return this;
  }
  // çocuk kaç saattir uğramadı
  ayri(an = Date.now()) {
    return this.sonGor ? max(0, (an - this.sonGor) / SAAT) : 0;
  }
  // yeterince sevilince çocuğu tanır: kapıda karşılar, kendiliğinden yanına gelir
  tanir() {
    return this.sevgi >= 0.3;
  }
  buyu(d) {
    const e = this.evre();
    this.buyume = min(1, this.buyume + d * (e ? 1 : (COCUK_HIZ[this.id] ?? 1)));
    if (this.evre() > e) this.yeniEvre = this.evre();
  }
  evre() {
    let e = 0;
    for (let i = 1; i < 4; i++) if (this.buyume >= EVRE_SINIR[i] - 1e-9) e = i;
    return e;
  }
  boy() {
    return 0.5 + 0.5 * this.buyume ** 0.85;
  } // yavruyken yarı boyda
  bas() {
    return 1 + 0.3 * (1 - this.buyume) ** 1.2;
  } // yavrunun başı gövdesine göre büyüktür
  // kaçıncı günü: takvime göre. Akşam gelen hayvan ertesi sabah ikinci günündedir (24 saat dolması beklenmez)
  gun(an = Date.now()) {
    const g = (t) => new Date(t).setHours(0, 0, 0, 0);
    return max(0, Math.round((g(an) - g(this.dogum)) / (24 * SAAT))) + 1;
  }
  // hünerin evresi geldi mi
  yeter(q) {
    return this.evre() >= (q?.evre ?? 0);
  }
  // ürünler: karnı tok ve suyu varken dolar; 1 olunca alınır
  hazir(ad) {
    return this.doluluk(ad) >= 1;
  }
  doluluk(ad) {
    return this.dolu[ad] ?? 1;
  }
  al(ad) {
    if (!this.hazir(ad)) return false;
    this.dolu[ad] = 0;
    this.not("u_" + ((HUNER[this.id] || []).find((q) => q.ad === ad)?.urun || ad));
    this.sevgi = k01(this.sevgi + 0.03);
    return true;
  }
  dol(h) {
    for (const q of HUNER[this.id] || [])
      if (q.urun && this.yeter(q) && this.doluluk(q.ad) < 1)
        this.dolu[q.ad] = min(1, this.dolu[q.ad] + (h / q.sure) * (this.tok > 0.25 && this.su > 0.2 ? 1 : 0.35));
  }
  kalanSaat(ad) {
    const q = (HUNER[this.id] || []).find((x) => x.ad === ad);
    return q?.sure ? (1 - this.doluluk(ad)) * q.sure : 0;
  }
  // bakım
  koy(tur) {
    this.kap = { tur, kalan: 1 };
  }
  suKoy() {
    this.sukap = 1;
  }
  ye(m) {
    m = min(m, this.kap.kalan);
    this.kap.kalan = max(0, this.kap.kalan - m);
    const b = this.bugun();
    b.ye = +((b.ye || 0) + m).toFixed(4);
    this.tok = k01(this.tok + m * (DOY[this.kap.tur] || 0.5));
    this.nese = k01(this.nese + m * (KEYIF[this.kap.tur] || 0.05));
    this.buyu(m * 0.006);
    return m;
  }
  ic(m) {
    m = min(m, this.sukap);
    this.sukap = max(0, this.sukap - m);
    const b = this.bugun();
    b.ic = +((b.ic || 0) + m).toFixed(4);
    this.su = k01(this.su + m * 0.9);
    return m;
  }
  oyna(m = 0.1) {
    this.nese = k01(this.nese + m);
    if (m >= 0.15) this.not("oyun");
    this.enerji = max(0.05, this.enerji - m * 0.12);
    this.sevgi = k01(this.sevgi + m * 0.05);
    this.buyu(m * 0.004);
  }
  // yünden örülen örtü yatağa serilir; her yenisi başka renk
  ort() {
    this.ortu = Number.isInteger(this.ortu) ? (this.ortu + 1) % 4 : 0;
    this.not("ortu");
    this.nese = k01(this.nese + 0.2);
    this.sevgi = k01(this.sevgi + 0.03);
  }
  sev() {
    this.not("sev");
    this.sevgi = k01(this.sevgi + 0.02);
    this.nese = k01(this.nese + 0.05);
    this.buyu(0.0004);
  }
  tara() {
    this.temiz = 1;
    this.not("firca");
    this.nese = k01(this.nese + 0.12);
    this.sevgi = k01(this.sevgi + 0.03);
    this.buyu(0.001);
  }
  uyandir(an = Date.now()) {
    this.uyuyor = false;
    this.uyanikSon = an + 10 * 60e3;
    this.enerji = max(this.enerji, 0.2);
  }
  yatir(an = Date.now()) {
    this.uyuyor = true;
    this.uyanikSon = 0;
    this.uykuSon = an + 20 * 60e3;
  }
  // en çok neye ihtiyacı var
  ister() {
    const L = [
      ["mama", this.tok],
      ["su", this.su],
      ["oyun", this.nese],
    ]
      .filter((q) => q[1] < 0.45)
      .sort((a, b) => a[1] - b[1]);
    return L[0]?.[0] || null;
  }
  hal() {
    return this.uyuyor
      ? "uyuyor"
      : { mama: this.kap.kalan > 0 ? "yiyor" : "acıktı", su: this.sukap > 0 ? "içiyor" : "susadı", oyun: "oynamak istiyor" }[this.ister()] ||
          "keyfi yerinde";
  }
}
