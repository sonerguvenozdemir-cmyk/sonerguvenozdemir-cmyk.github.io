// Odadaki hayvanın hayatı: acıkır, susar, oynamak ister, uyur, büyür. Sayfa kapalıyken de gerçek saate göre ilerler.
// Hiçbir şey kötüleşip bitmez: bakılmayınca yalnızca karnı acıkır ve uykusu gelir, hayvan hep iyidir.
const { min, max, floor } = Math, SAAT = 3600e3, k01 = (x) => min(1, max(0, x));
export const YEMEK = { // ad: tek kabın doyurduğu ve keyif verdiği
  kopek: ["mama", "kemik", "havuc"], inek: ["ot", "saman", "elma"], at: ["saman", "havuc", "elma"], koyun: ["ot", "saman", "havuc"], keci: ["ot", "dal", "saman"], tavsan: ["havuc", "marul", "ot"],
  geyik: ["ot", "elma", "dal"], fil: ["dal", "saman", "elma"], deve: ["saman", "dal", "havuc"], zurafa: ["agac", "havuc", "elma"], penguen: ["balik"],
};
export const OYUNCAK = { kopek: ["top"], inek: ["top"], at: ["top"], koyun: ["top"], keci: ["top", "basamak"], tavsan: ["tunel", "top"], geyik: ["top"], fil: ["top", "havuz"], deve: ["top"], zurafa: ["top"], penguen: ["havuz", "top"] };
const DOY = { mama: .75, saman: .7, ot: .6, balik: .8, dal: .6, agac: .75, havuc: .4, elma: .4, marul: .4, kemik: .3 }, KEYIF = { kemik: .3, havuc: .12, elma: .15, balik: .12, marul: .08 };
export const EVRE = ["Bebek", "Yavru", "Genç", "Büyük"], EVRE_SINIR = [0, .3, .65, 1], GUN = 14;   // iki haftada büyür
export const yatan = (id) => !["at", "fil", "zurafa", "penguen"].includes(id);
const DUSUS = { tok: 1 / 9, su: 1 / 8, nese: 1 / 10, temiz: 1 / 40 };
export class Yasam {
  constructor(d) { Object.assign(this, d); }
  static yeni(id, an = Date.now()) { return new Yasam({ id, dogum: an, son: an, tok: .55, su: .6, nese: .7, enerji: .9, temiz: 1, sevgi: 0, buyume: 0, uyuyor: false, uyanikSon: an + .5 * SAAT, kap: { tur: YEMEK[id][0], kalan: 0 }, sukap: 0, oyuncak: [OYUNCAK[id][0]], yer: {}, bakim: 0 }); }
  veri() { const { ...d } = this; return JSON.parse(JSON.stringify(d)); }
  gece(an) { const s = new Date(an).getHours(); return s >= 21 || s < 7; }
  // an'a kadar ilerler; uzakta: kimse bakmıyorken kabındakini kendi yer
  ilerle(an = Date.now(), uzakta = true) {
    if (an < this.son) { this.son = an; return this; } let kalan = min(an - this.son, 60 * 24 * SAAT); this.son = an - kalan;
    while (kalan > 0) { const adim = min(kalan, uzakta ? SAAT / 6 : kalan), h = adim / SAAT; this.son += adim; kalan -= adim; const u = this.uyuyor ? .45 : 1;
      for (const k in DUSUS) this[k] = max(.06, this[k] - DUSUS[k] * h * u);
      if (this.uyuyor) { this.enerji = k01(this.enerji + h / 7); if (this.enerji > .92 && this.son > (this.uykuSon || 0) && !this.gece(this.son)) { this.uyuyor = false; this.uyanikSon = this.son + SAAT; } }
      else { this.enerji = max(.05, this.enerji - h / 13); if (this.son > this.uyanikSon && (this.gece(this.son) || this.enerji < .14)) this.uyuyor = true; }
      if (uzakta && !this.uyuyor) { if (this.tok < .55 && this.kap.kalan > 0) this.ye(min(this.kap.kalan, .5)); if (this.su < .5 && this.sukap > 0) this.ic(min(this.sukap, .4)); }
      const bakim = (this.tok + this.su + this.nese + this.temiz) / 4; this.buyu(h / (GUN * 24) * (.45 + .75 * bakim)); }
    this.son = an; return this;
  }
  buyu(d) { const e = this.evre(); this.buyume = min(1, this.buyume + d); if (this.evre() > e) this.yeniEvre = this.evre(); }
  evre() { let e = 0; for (let i = 1; i < 4; i++) if (this.buyume >= EVRE_SINIR[i] - 1e-9) e = i; return e; }
  boy() { return .5 + .5 * this.buyume ** .85; }             // yavruyken yarı boyda
  bas() { return 1 + .3 * (1 - this.buyume) ** 1.2; }          // yavrunun başı gövdesine göre büyüktür
  gun(an = Date.now()) { return floor((an - this.dogum) / (24 * SAAT)) + 1; }
  // bakım
  koy(tur) { this.kap = { tur, kalan: 1 }; }
  suKoy() { this.sukap = 1; }
  ye(m) { m = min(m, this.kap.kalan); this.kap.kalan = max(0, this.kap.kalan - m); this.tok = k01(this.tok + m * (DOY[this.kap.tur] || .5)); this.nese = k01(this.nese + m * (KEYIF[this.kap.tur] || .05)); this.buyu(m * .006); return m; }
  ic(m) { m = min(m, this.sukap); this.sukap = max(0, this.sukap - m); this.su = k01(this.su + m * .9); return m; }
  oyna(m = .1) { this.nese = k01(this.nese + m); this.enerji = max(.05, this.enerji - m * .12); this.sevgi = k01(this.sevgi + m * .05); this.buyu(m * .004); }
  sev() { this.sevgi = k01(this.sevgi + .02); this.nese = k01(this.nese + .05); this.buyu(.0004); }
  tara() { this.temiz = 1; this.nese = k01(this.nese + .12); this.sevgi = k01(this.sevgi + .03); this.buyu(.001); }
  uyandir(an = Date.now()) { this.uyuyor = false; this.uyanikSon = an + 10 * 60e3; this.enerji = max(this.enerji, .2); }
  yatir(an = Date.now()) { this.uyuyor = true; this.uyanikSon = 0; this.uykuSon = an + 20 * 60e3; }
  // en çok neye ihtiyacı var
  ister() { const L = [["mama", this.tok], ["su", this.su], ["oyun", this.nese]].filter((q) => q[1] < .45).sort((a, b) => a[1] - b[1]); return L[0]?.[0] || null; }
  hal() { return this.uyuyor ? "uyuyor" : { mama: this.kap.kalan > 0 ? "yiyor" : "acıktı", su: this.sukap > 0 ? "içiyor" : "susadı", oyun: "oynamak istiyor" }[this.ister()] || "keyfi yerinde"; }
}
