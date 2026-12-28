// Kartal: yüksek yerlere konan, uçan, balığını ayağıyla tutup yiyen oda sakini.
// Konacak yer sırası: kişinin gösterdiği yer, telefonun ölçtüğü yüksek yüzey (TV üstü, raf, masa), hiçbiri yoksa yer (yanında yatan alçak bir kütük).
import * as T from "three";
import { yum, yakla } from "./hayvan.js";
import * as E from "./esya.js";
import { DINAMIK } from "./dinamik.js";
const U = DINAMIK.kartal;
const { sin, cos, abs, min, max, PI, hypot, atan2, sqrt, exp } = Math,
  TAU = 2 * PI,
  D = PI / 180,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  sar = (a) => atan2(sin(a), cos(a)),
  zar = (a, b) => a + Math.random() * (b - a),
  sec = (L) => L[Math.floor(Math.random() * L.length)],
  ihtimal = (p) => Math.random() < p;
const mal = (c, r = 0.85, ek) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, ...ek }),
  ag = (g, m, x = 0, y = 0, z = 0) => {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    a.castShadow = a.receiveShadow = true;
    return a;
  };
// yatan kütük: kalın bir ağaç gövdesi parçası, bütün boyuyla yere oturur. L: boyu, R: yarıçapı
export function kutuk(L = 0.62, R = 0.082) {
  const k = new T.Group(),
    N = 72,
    M = 44,
    g = new T.CylinderGeometry(R, R, L, N, M, true),
    q = g.attributes.position,
    C = new Float32Array(q.count * 3),
    c = new T.Color(),
    c1 = new T.Color("#4f3b2a"),
    c2 = new T.Color("#8a6d50"),
    c3 = new T.Color("#7c7f58"),
    // kabuğun boyuna çatlakları: açıya göre dişli, boyda kıvrılır; çevrede kapanır
    cat = (a, y) => {
      const w = a + 0.1 * sin(y * 23) + 0.06 * sin(y * 51 + 2 * a);
      return 0.5 * abs(sin(w * 9 + 1.3 * sin(y * 17))) + 0.3 * abs(sin(w * 16 + 2 * sin(y * 29 + 1))) + 0.2 * (0.5 + 0.5 * sin(w * 5 + y * 90 + sin(w * 11) * 2));
    },
    // gövde düz silindir değildir: boğumlu, hafif yassı
    boy = (a, y) => 1 + 0.035 * sin(a * 2 + 0.6) + 0.03 * sin(y * 11 + 0.8) + 0.05 * exp(-(((y - 0.1) / 0.05) ** 2)) * max(0, cos(a - 1)) - 0.05 * (y / L);
  for (let i = 0; i < q.count; i++) {
    const a = atan2(q.getZ(i), q.getX(i)),
      y = q.getY(i),
      d = cat(a, y),
      r = R * (boy(a, y) - 0.07 * (1 - d) ** 2);
    q.setX(i, cos(a) * r);
    q.setZ(i, sin(a) * r);
    c.copy(c1).lerp(c2, min(1, d * 1.15));
    c.lerp(c3, 0.35 * max(0, sin(a * 1.5 + y * 7) - 0.35)); // yosun
    c.toArray(C, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(C, 3));
  g.computeVertexNormals();
  // dikişte normal birleşsin
  const n = g.attributes.normal;
  for (let j = 0; j <= M; j++) {
    const a = j * (N + 1),
      b = a + N,
      v = V().fromBufferAttribute(n, a).add(V().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  const govde = new T.Group(),
    kabuk = mal("#ffffff", 0.96, { vertexColors: true });
  govde.add(ag(g, kabuk));
  // kesik uçlar: halkalı açık renk odun
  for (const s of [-1, 1]) {
    const h = 14,
      u = new T.RingGeometry(0.0001, 1, N, h),
      p = u.attributes.position,
      K = new Float32Array(p.count * 3),
      o1 = new T.Color("#d8b98c"),
      o2 = new T.Color("#a97f52");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        r = hypot(x, y),
        a = atan2(y, x),
        e = R * (boy(a, (s * L) / 2) - 0.07 * (1 - cat(a, (s * L) / 2)) ** 2) * 0.998;
      p.setXYZ(i, cos(a) * r * e, (s * L) / 2, sin(a) * r * e);
      c.copy(o1).lerp(o2, (0.35 + 0.35 * sin(r * 44 + 0.6 * sin(a * 3))) * (0.4 + 0.6 * r));
      if (r > 0.95) c.copy(c1);
      const ca = exp(-((sar(a - 0.7 * s) / 0.05) ** 2)) * r; // kuruma çatlağı
      c.lerp(c1, 0.6 * ca);
      c.toArray(K, i * 3);
    }
    u.setAttribute("color", new T.BufferAttribute(K, 3));
    if (s > 0) {
      const t = u.index;
      for (let i = 0; i < t.count; i += 3) {
        const w = t.getX(i);
        t.setX(i, t.getX(i + 1));
        t.setX(i + 1, w);
      }
    }
    u.computeVertexNormals();
    govde.add(ag(u, mal("#ffffff", 0.9, { vertexColors: true, side: T.DoubleSide })));
  }
  // kırık dal kökü
  const b = ag(new T.CylinderGeometry(0.017, 0.026, 0.06, 14, 1), mal("#6b523b", 0.95), R * 0.62, 0.1, R * 0.82);
  b.rotation.set(1.15, 0, -0.5);
  govde.add(b);
  govde.rotation.z = PI / 2;
  govde.position.y = R * 0.955; // ağırlığıyla zemine oturur, altında boşluk kalmaz
  k.add(govde);
  return { kok: k, ad: "kutuk", r: L / 2, h: R * 1.93, L, R, iz: [L * 1.8, R * 5] };
}
const balikYap = (r) => {
  const y = E.yemKabi("balik", r, 0).kok.children.at(-1).children[0],
    k = new T.Group();
  y.position.set(0, 0, 0);
  y.visible = true;
  y.scale.setScalar(1);
  k.add(y);
  // ağırlık merkezi ortada, yatay
  y.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(y),
    c = b.getCenter(V());
  y.position.sub(V(c.x, b.min.y, c.z));
  const g = new T.Group();
  g.add(k);
  return g;
};

export const kartalSinif = (Evcil) =>
  class Kartal extends Evcil {
    olcul() {
      // konmuş kartalın ölçüleri (uçarkenki kanat açıklığı değil)
      this.S = 0.5;
      this.en = 0.55;
      this.gen = 0.26;
      this.H = 0.2;
      this.hiz0 = 0.26;
      this.don0 = 2.2;
      this.tunekte = null; // konduğu yer {x, z, y, yon, ince, esya}
      this.ucuyor = false;
      this.govY = 0;
      this.duvarsiz = false;
      this.katTut = 0;
      this.ucus = 0;
      this.h3.kus.dik = 34;
      this.h3.kus.kavra = 0;
      this.h3.kus.hemen();
    }
    boyla(ilk) {
      const h = this.h3,
        u = h.kus;
      if (!ilk && (this.ucuyor || this.tunekte)) return false;
      u.dik = 34;
      u.kavra = 0;
      u.hemen();
      const r = super.boyla(ilk);
      if (r) {
        // gagasının yerde yetiştiği nokta
        const p = V();
        h.har = [];
        h.oyna("durt", 1);
        let y = 9,
          z = 0;
        for (let i = 0; i < 60; i++) {
          h.guncelle(1 / 60);
          h.agizYer(p);
          if (p.y < y) ((y = p.y), (z = p.z));
        }
        h.har = [];
        this.agizY = max(0, y * this.olc - 0.01);
        this.agizZ = z * this.olc;
        this.dz = 0.17 * this.olc;
        // ayak parmağının en öndeki noktası
        this.parmakZ = 0;
        h.K.forEach((b, i) => {
          if (/Toe/.test(b.name)) this.parmakZ = max(this.parmakZ, p.setFromMatrixPosition(h.M[i]).z * this.olc);
        });
        this.parmakZ += 0.035 * this.olc; // tırnak
        u.hemen();
        for (let i = 0; i < 40; i++) h.guncelle(1 / 60);
      }
      return r;
    }
    iz() {
      return 0.15 * this.olc + 0.03;
    }
    onu() {
      return 0.2 * this.olc;
    }
    sirt(z) {
      return (0.44 + (z / this.olc) * 0.9) * this.olc;
    }
    // fırça ensesinden kuyruğuna iner (a: 1 ense): sırtı gövdesinin eğimiyle birlikte yatar ya da dikilir
    fircaYer(k, a) {
      const e = (this.h3.kus.dikS + 18) * (PI / 180),
        s = -0.13 + 0.225 * a,
        z = (s * cos(e) - 0.116 * sin(e)) * this.olc,
        y = (0.186 + s * sin(e) + 0.116 * cos(e)) * this.olc;
      k.position.set(this.pos.x + sin(this.yon) * z, this.ev.y + this.kat + y, this.pos.z + cos(this.yon) * z);
      k.rotation.set(-e, this.yon, 0, "YXZ");
      k.rotateY(PI / 2);
    }
    /* -- eşyalar -- */
    duzen(ad) {
      return (
        this.can.yer[ad] ||
        { kutuk: [-0.62, -0.28], kap: [-0.42, 0.42], su: [0.5, 0.36], top: [0.62, -0.1], havuz: [0.78, -0.42] }[ad] ||
        super.duzen(ad)
      );
    }
    kur() {
      this.koyKap();
      this.koySu();
      for (const o of this.can.oyuncak) this.koyOyuncak(o);
      this.koyEsya("kutuk", kutuk(0.62 * this.ek(), 0.082 * this.ek()), 0.3);
      this.yokT = 0;
      if (this.cevre.harita?.()) this.beklet("kutuk"); // konacak gerçek bir eşya aranırken bekler
      this.cikar();
    }
    // kütük yalnız odada konacak gerçek bir yer bulunamayınca çıkar; bulununca kalkar
    kutukBak(dt) {
      if (!this.cevre.harita?.()) return;
      this.yokT = this.gercekYer() ? 0 : (this.yokT || 0) + dt;
      const e = this.esyalar.kutuk,
        t = this.tunekte;
      if (e && !e.sil && !e.tutuk && !e.elle && t && !t.esya && !this.ucuyor && !this.yokT) e.sil = 2;
    }
    bekleyenCik() {
      const k = this.bek?.kutuk;
      if (k && (this.yokT || 0) < 7) {
        delete this.bek.kutuk;
        const r = super.bekleyenCik();
        this.bek.kutuk = k;
        return r;
      }
      return super.bekleyenCik();
    }
    engeller(haric) {
      const L = super.engeller(haric),
        e = this.esyalar.kutuk;
      if (e && haric !== "kutuk") {
        // yatan kütük: boyunca üç daire
        const y = this.on + e.don;
        for (const u of [-0.2, 0, 0.2]) L.push({ x: e.p.x + cos(y) * u * this.ek(), z: e.p.z - sin(y) * u * this.ek(), r: e.R + 0.13 * this.ek() });
      }
      return L;
    }
    /* -- nereye konacak -- */
    kutukYer() {
      const e = this.esyalar.kutuk;
      return e && !e.sil && !e.git && !e.tutuk ? { x: e.p.x, z: e.p.z, y: e.h, yon: this.on + e.don, ince: false, esya: e } : null;
    }
    // konacak yüksek yer yoksa zemin: görülen, boş, bakana göre açıkta bir yer. yerdeyse olduğu yer iyidir
    zeminYer() {
      if (!this.tunekte && !this.ucuyor) return { x: this.pos.x, z: this.pos.z, y: 0, yer: true, burada: true, yon: null };
      const H = this.cevre.harita?.(),
        E = this.engeller(),
        r = 0.2 * this.olc + 0.04,
        a = zar(0, TAU),
        bos = (x, z) => E.every((e) => hypot(x - e.x, z - e.z) > e.r + 0.05);
      let q = null;
      for (let i = 0; i < 16 && !q; i++) {
        const u = zar(0.1, 0.45),
          x = this.ev.x + sin(a + i * 2.4) * u,
          z = this.ev.z + cos(a + i * 2.4) * u;
        if (bos(x, z) && (!H || (H.bak(x, z) === 0 && !H.kapali(x, z, r))) && this.cevre.yerGor?.(x, z, r) !== false) q = { x, z };
      }
      q ||= (H && H.enYakin(this.ev.x, this.ev.z, r, 1.2, bos)) || this.ev;
      return { x: q.x, z: q.z, y: 0, yer: true, ince: false, yon: null };
    }
    yerDunya(L) {
      const p = this.dunya([L[0], L[1]]);
      return { x: p.x, z: p.z, y: L[2], yon: this.on + L[3], ince: !!L[4] };
    }
    olculen_() {
      if (this.yL && this.t - this.yLt < 1.5) return this.yL;
      this.yLt = this.t;
      const L = [];
      for (const q of this.cevre.yuksek?.() || []) if (this.oturur(q)) L.push(q);
      const s = this.can.yer.tun;
      // önceki gelişte konduğu yükseklik ve yön öne alınır
      if (s) {
        const q = this.yerDunya(s);
        const u = (a) => hypot(a.x - q.x, a.z - q.z, (a.y - q.y) * 2);
        L.sort((a, b) => (u(a) < 0.5 ? u(a) - 9 : 0) - (u(b) < 0.5 ? u(b) - 9 : 0));
      }
      // az önce ekranda görülen yer, görünmeyenden önce gelir: kuş gözden kaybolmaz
      const g = (q) => (q.olcu || this.t - (this.kenarL?.find((k) => k.tur === q.tur && hypot(k.x - q.x, k.z - q.z) < 0.5)?.t ?? -99) < 4 ? 0 : 1);
      // telefon belirgin yukarı kaldırılmadan bütünü görünmeyecek yer (yüksek duvar televizyonu) en sona kalır
      L.forEach((q) => {
        q.gizli = g(q);
        q.tasar = this.tunekte && this.ayni(q, this.tunekte) ? 0 : (this.cevre.ustTasma?.(q.x, q.z, q.y + 0.52 * this.olc) ?? 0) > 5 ? 1 : 0;
      });
      L.sort((a, b) => a.gizli - b.gizli || a.tasar - b.tasar);
      return (this.yL = L);
    }
    // tanınan eşyanın üst kenarı görüntüde bulunduysa pençeler oraya oturur; bulunamadıysa oraya konulmaz
    oturur(q) {
      if (q.olcu || !this.cevre.kenar) return true;
      const K = (this.kenarL ||= []),
        y = this.cevre.kenar(q);
      let e = K.find((k) => k.tur === q.tur && hypot(k.x - q.x, k.z - q.z) < 0.5);
      if (!e) K.push((e = { tur: q.tur, n: q.gor >= 2 ? 2 : 0, y: q.gor >= 2 ? q.y : undefined })); // kenarı tanıma sırasında ölçüldüyse beklenmez
      e.x = q.x;
      e.z = q.z;
      if (y === null || (y != null && abs(y - q.y) > 0.4)) e.n = max(0, e.n - 1);
      else if (y != null) {
        const f = y - (e.y ?? y);
        // iki bakış birbirini tutmuyorsa baştan sayar
        e.n = abs(f) > 0.12 ? 1 : min(6, e.n + 1);
        e.y = abs(f) > 0.12 ? y : (e.y ?? y) + f * 0.4;
        e.t = this.t;
      }
      if (e.n < 2) return false;
      q.y = e.y;
      return true;
    }
    // odadaki gerçek eşyanın üstü görülünce oraya uçar: yerde oyalanmayı, gezinmeyi, yemeyi beklemez
    yereBak(dt) {
      if ((this.ybT = (this.ybT ?? 0) - dt) > 0) return;
      this.ybT = 0.4;
      if (!this.yasada || this.ucuyor || this.gor < 1 || this.suda || this.can.uyuyor || !this.cevre.harita?.() || this.cevre.kip?.() === "resim") return;
      if (this.tunekte && !this.tunekte.esya) return;
      const q = this.gercekYer();
      if (!q || q.gizli || this.t < (this.inT ?? -1)) return;
      // ekrandan taşacak yere hemen uçmaz: bu arada daha alçak bir eşya görülebilir
      if (q.tasar && (this.tasT = (this.tasT || 0) + 0.4) < 5) return;
      const s = this;
      this.basla(
        (function* () {
          yield* s.konYere(q);
          s.kondu1 = true;
          yield* s.ot();
          yield* s.yasa();
        })(),
      );
    }
    // televizyonun arkasına sarkan kuyruk ekranın önünde görünmez: kenarın altına yalnız derinlik yazan ince bir levha durur
    ort(t) {
      const v = !!t?.ince && !t.esya;
      if (!v && !this.perde) return;
      if (!this.perde) {
        this.perde = new T.Mesh(new T.BoxGeometry(0.9, 0.5, 0.012).translate(0, -0.25, 0), new T.MeshBasicMaterial({ colorWrite: false }));
        this.perde.renderOrder = -8;
        this.perde.userData.ort = 1;
        this.esyaKok.add(this.perde);
      }
      const p = this.perde;
      p.visible = v;
      if (!v) return;
      p.position.set(t.x - sin(t.yon) * 0.012, this.ev.y + t.y - 0.006, t.z - cos(t.yon) * 0.012);
      p.rotation.y = t.yon;
    }
    konum(p, on) {
      super.konum(p, on);
      this.perde = null;
    }
    // konmuşken de görüntüyle birlikte kalır: kenar kayarsa pençeler yavaşça onu izler
    kenarIzle(dt) {
      const t = this.tunekte;
      if (!t?.tur || t.olcu || !this.cevre.kenar) return;
      if ((this.keT = (this.keT ?? 0) - dt) < 0) {
        this.keT = 0.7;
        const y = this.cevre.kenar(t);
        if (y != null && abs(y - t.y) < 0.3) t.hy = (t.hy ?? t.y) + (y - (t.hy ?? t.y)) * 0.5;
      }
      if (t.hy != null && abs(t.hy - t.y) > 0.004) {
        const f = max(-0.12 * dt, min(0.12 * dt, t.hy - t.y));
        t.y += f;
        this.kat += f;
        this.golgeY = t.y;
      }
    }
    gercekYer() {
      if (this.secilen) return this.secilen;
      const k = this.cevre.kip?.();
      if (k !== "resim") return this.olculen_()[0] || null; // ölçemeyen telefonda yalnız tanınan eşyanın üstü
      if (k === "resim" && this.can.yer.tunr) return (this.secilen = this.yerDunya(this.can.yer.tunr));
      return null;
    }
    konak() {
      return this.gercekYer() || (this.kutukta() ? this.kutukYer() : null) || this.zeminYer();
    }
    // kütük bir uğrak yeridir: kimi zaman üstüne çıkar, çoğu zaman yerde durur
    kutukta() {
      return this.tunekte?.esya || ihtimal(0.4);
    }
    yazYer(q) {
      const p = this.yerel(q),
        L = [p[0], p[1], +q.y.toFixed(3), +sar(q.yon - this.on).toFixed(3), q.ince ? 1 : 0];
      this.can.yer[this.cevre.kip?.() === "resim" ? "tunr" : "tun"] = L;
    }
    // kişi bir yer gösterdi
    yereKon(q) {
      if (!q) {
        this.olay("yerYok");
        return;
      }
      this.olay("yerSecildi");
      this.secilen = q;
      this.yazYer(q);
      this.olay("durum");
      if (this.can.uyuyor) return;
      const s = this;
      this.basla(
        (function* () {
          yield* s.konYere(q);
          yield* s.sevin();
          yield* s.yasa();
        })(),
      );
    }
    ayni(a, b) {
      return (
        a && b && (a === b || (a.esya && a.esya === b.esya) || (!a.esya && !b.esya && hypot(a.x - b.x, a.z - b.z) < 0.2 && abs(a.y - b.y) < 0.1))
      );
    }
    /* -- uçuş -- */
    // iki yer arasında, eşyaların ve duvarların çevresinden geçen eğri
    egri(b, son) {
      const o = this.olc,
        H = this.cevre.harita?.(),
        r = 0.32 * o + 0.06,
        p0 = V(this.pos.x, this.govY, this.pos.z),
        P = [p0],
        seyir = min(1.95, max(p0.y, b.y + 0.1, 0.75) + 0.12),
        alt = this.altSinir(seyir - 0.3 * o - 0.1),
        yf = V(sin(this.yon), 0, cos(this.yon));
      // çıkış: önce baktığı yöne
      const uz = hypot(b.x - p0.x, b.z - p0.z),
        ac = this.havada ? 0.3 : min(0.42, 0.16 + uz * 0.2);
      let c = p0.clone().addScaledVector(yf, ac);
      if (H && H.kapali(c.x, c.z, 0.14, p0.y - 0.1)) c = p0.clone().addScaledVector(yf, 0.12);
      c.y = this.havada ? p0.y * 0.7 + seyir * 0.3 : p0.y + 0.16;
      P.push(c);
      // iniş: konacağı yerin önünden, biraz alttan yaklaşır
      let d;
      if (son.yon != null && !son.esya) {
        const n = [sin(son.yon), cos(son.yon)],
          a = atan2(c.x - b.x, c.z - b.z),
          f = max(-0.9, min(0.9, sar(a - son.yon)));
        // ince kenara yandan yaklaşır: gagası arkadaki duvara girmez
        d = son.yon + (son.ince ? (f < 0 ? -1 : 1) * max(0.8, abs(f)) : f * 0.8);
      } else d = atan2(c.x - b.x, c.z - b.z);
      // yere inerken görülmüş boş zeminin üstünden alçalır: koltuğun içinden geçmez
      if (son.yer && H) {
        const d0 = d;
        let en = -1;
        for (const f of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.2, -2.2, 3]) {
          let n = 0;
          for (const u of [0.2, 0.4, 0.6, 0.8]) {
            if (H.bak(b.x + sin(d0 + f) * u, b.z + cos(d0 + f) * u) !== 0 || H.kapali(b.x + sin(d0 + f) * u, b.z + cos(d0 + f) * u, 0.14)) break;
            n++;
          }
          if (n > en) ((en = n), (d = d0 + f));
          if (n > 3) break;
        }
      }
      const ya = min(0.5, max(0.22, uz * 0.4)),
        A = V(b.x + sin(d) * ya, b.y - (son.yer ? -0.16 : 0.07), b.z + cos(d) * ya);
      let y = [];
      if (H) {
        y = H.yol(c.x, c.z, A.x, A.z, r, [], alt).yol.slice(0, -1);
      }
      for (const w of this.ugra || []) y.push(w);
      for (const [x, z] of y) {
        let X = x,
          Z = z;
        if (this.cevre.kisit2 && !H) [X, Z] = this.cevre.kisit2(x, z, r);
        if (hypot(X - P.at(-1).x, Z - P.at(-1).z) > 0.25) P.push(V(X, seyir, Z));
      }
      if (hypot(A.x - P.at(-1).x, A.z - P.at(-1).z) > 0.2) {
        if (y.length === 0 && uz > 1) P.push(V((c.x + A.x) / 2, seyir, (c.z + A.z) / 2));
        if (son.yer) {
          const X = b.x + sin(d) * 0.85,
            Z = b.z + cos(d) * 0.85;
          if (hypot(X - P.at(-1).x, Z - P.at(-1).z) > 0.3) P.push(V(X, max(0.62, b.y + 0.42), Z));
        }
        P.push(A);
      }
      P.push(b.clone());
      const E = new T.CatmullRomCurve3(P, false, "centripetal");
      E.arcLengthDivisions = 120;
      return E;
    }
    // ölçemeyen telefonda engelin yüksekliği bilinmez: hiçbirinin üstünden geçilmez
    altSinir(y) {
      return this.cevre.kip?.() === "video" ? 0 : max(0.3, y);
    }
    // hedefe döner, çömelir, fırlar
    *havalan(q) {
      const h = this.h3,
        u = h.kus,
        o = this.olc;
      // önü kapalıysa ya da hedef arkadaysa döner, çömelir, fırlar
      const a = atan2(q.x - this.pos.x, q.z - this.pos.z),
        f = sar(a - this.yon),
        tk = this.tunekte;
      if (abs(f) > 1.1) yield* this.cevril(this.yon + Math.sign(f) * (abs(f) - (tk?.ince && !tk.esya ? 1.2 : 0.4)));
      if (tk && !tk.yer) {
        this.oynat("basSalla", 0.9);
        yield* this.bekle(0.7);
      }
      this.oynat("comel", 0.56);
      yield* this.bekle(0.42);
      this.govY = this.kat + u.govdeY() * o;
      this.duvQ = (this.duvK = !!this.tunekte?.duv) ? this.tunekte : null; // duvardan uzaklaşana kadar
      this.tunekte = this.konQ = null;
      this.ucuyor = true;
      this.ucus = 1;
      this.katKilit = true;
      this.katTut = 1;
      u.acikKal();
      h.dur();
      h.ana.time = u.yukT;
      u.konH = 0;
      u.katH = 0;
      this.ileri = 0.5;
      this.golgeY = 0;
      this.golgeDar = false;
    }
    // yolun kıvrımına yetişemiyorsa yavaşlar: yan yan uçmaz
    keskin() {
      return max(0.6, 1 - 0.09 * max(0, abs(this.donH || 0) - 1.2) ** 2);
    }
    *konYere(q, { hiz = 1 } = {}) {
      const h = this.h3,
        u = h.kus,
        o = this.olc;
      if (!q || (q.burada && !this.ucuyor)) return;
      if (!this.ucuyor && this.ayni(q, this.tunekte)) return;
      if (q.ince && !q.esya && q.yon != null) q.duv = this.arkaDar(q);
      const dik = q.yer ? 34 : q.ince ? (!q.esya && this.arkaDar(q) ? 72 : 52) : 34;
      yield* this.kalk();
      this.duvarsiz = true;
      if (!this.ucuyor) yield* this.havalan(q);
      this.v = this.w = 0;
      const son = V(q.x, q.y + u.govdeY(dik) * o, q.z);
      let C = this.egri(son, q);
      // televizyonda kenar boyunca durarak iner, sonra tek sıçrayışla odaya döner
      const son1 = C.getTangentAt(0.97),
        ys = atan2(son1.x, son1.z),
        yn = q.ince && !q.esya && q.yon != null ? q.yon + (sar(ys - q.yon) < 0 ? -1 : 1) * 1.45 : null,
        dikI = q.ince ? this.yanDik(dik, (yn ?? ys) - this.kenarYon(q)) : dik;
      if (dikI !== dik) {
        son.y = q.y + u.govdeY(dikI) * o;
        C = this.egri(son, q);
      }
      if (q.duv) ((this.duvQ = q), (this.duvK = false));
      const suzP = h.suzP || 1.2,
        L = C.getLength(),
        p = V(),
        t = V(),
        vEn = 1.55 * hiz * (0.75 + 0.25 * o);
      this.havada = true;
      let s = 0,
        g = 0,
        ind = false;
      let yeni = null, // odaya girip yere inerken üstüne konacak eşya görülürse yolunu oraya çevirir
        yT = 0;
      let cir = null; // konana kadar kanadın alacağı yol: pençe değdiğinde kanatlar yukarıda, geride olur
      yield (dt) => {
        g += dt;
        const kal = L - s,
          vh = min(vEn, sqrt(0.3 * 0.3 + 2 * U.ucFren * max(0, kal - 0.05))) * this.keskin();
        this.ileri = this.ileri < vh ? min(vh, this.ileri + U.ucIvme * dt) : max(this.ileri - 4 * dt, yakla(this.ileri, vh, 14, dt));
        s = min(L, s + this.ileri * dt);
        C.getPointAt(s / L, p);
        C.getTangentAt(s / L, t);
        this.pos.x = p.x;
        this.pos.z = p.z;
        this.govY = p.y;
        const th = hypot(t.x, t.z);
        let dy = th > 0.12 ? sar(atan2(t.x, t.z) - this.yon) : 0;
        if (yn != null && kal < 0.62) dy = sar(yn - this.yon);
        const w = max(-U.ucDon, min(U.ucDon, dy * 6));
        this.donH = yakla(this.donH || 0, w, 7, dt);
        this.yon += this.donH * dt;
        u.yatis = yakla(u.yatis || 0, max(-38, min(38, -this.donH * 15)) * yum(0.2, 0.9, kal), 6, dt);
        const fren = q.yer ? 46 : 54,
          tir = atan2(t.y, max(0.2, th)) / D;
        u.egim = yakla(u.egim, max(-18, min(30, tir * 0.55)) * yum(0.3, 0.8, kal) + fren * yum(0.62, 0.16, kal) + 22 * yum(0.35, 0, g), 9, dt);
        // önce derin çırpar, yol uzunsa araya süzülme girer, inerken hızlı fren çırpışı
        const suzul = g > 1.1 && kal > 0.75 && tir < 12 && sin(g * 1.7) > 0.1;
        h.suz = suzul;
        const kh = kal < 0.7 ? 1.5 : g < 0.7 ? 1.65 : tir > 12 ? 1.35 : 1.05;
        h.kanatHiz = yakla(h.kanatHiz ?? kh, suzul ? 0.35 : kh, 6, dt);
        if (kal < 0.95) {
          const tr = (sqrt(0.09 + 2 * U.ucFren * max(0, kal - 0.05)) - sqrt(0.09 + 0.1 * U.ucFren)) / U.ucFren / sqrt(o); // klip saatiyle kalan süre
          if (cir == null) {
            cir = (((u.yukT - h.ana.time) % suzP) + suzP) % suzP;
            if (cir / tr < 0.5) cir += suzP;
          }
          // hız birden sıçramaz, doğal çırpışı da aşmaz: konarken kanadı bir an titriyor gibi görünüyordu
          const hd = max(0, min(1.75, cir / max(tr, 0.12)));
          h.kanatHiz += max(-9 * dt, min(9 * dt, hd - (h.kanatHiz ?? 1)));
          cir -= (h.kanatHiz * dt) / sqrt(o);
        }
        u.bacH = g < 0.3 || kal < 0.8 ? 1 : 0;
        u.kavra = kal < 0.8 ? (q.yer || !q.ince ? 0 : 1) : 1;
        if (kal < 0.8) {
          u.dik = dikI;
          this.konQ = q;
        }
        if (kal < 0.1 && !ind) {
          ind = true;
          u.konH = 1;
        }
        if (q.yer && this.gelis && g > 0.5 && kal > 1 && (yT -= dt) < 0) {
          yT = 0.25;
          const y = this.gercekYer();
          if (y && !y.gizli && !y.tasar) yeni = y;
        }
        return !!yeni || s >= L - 1e-4 || g > 14;
      };
      if (yeni) {
        this.gelis = this.ugra = null;
        return yield* this.konYere(yeni, { hiz });
      }
      u.konH = 1;
      h.suz = false;
      this.govY = son.y;
      yield () => u.kon > 0.6;
      u.katH = 1;
      this.oynat("denge", 0.9);
      yield () => u.kon >= 1;
      this.ucuyor = false;
      this.havada = false;
      this.ugra = null;
      this.ucus = 0;
      u.egim = u.yatis = this.donH = 0;
      this.govY = 0;
      if (q.yer) {
        this.kat = 0;
        this.katKilit = false;
        this.katTut = 0;
        this.duvarsiz = false;
      } else {
        this.kat = q.y;
        this.tunekte = q;
        this.golgeY = q.esya ? 0 : q.y;
        this.golgeDar = q.ince;
        // kanatları kapanmadan odaya döner, sonra toplar
        yield* this.bekle(0.12);
        if (!q.esya) yield* this.cevril(q.yon);
        else if (ihtimal(0.8)) yield* this.cevril(this.bakis() + zar(-0.5, 0.5));
        this.olay("kondu");
      }
      yield* this.bekle(0.3);
    }
    // konduğu yerde küçük bir sıçrayışla döner; kanatları dengeler
    *cevril(yon) {
      const f = sar(yon - this.yon);
      if (abs(f) < 0.12) return;
      const n = Math.ceil(abs(f) / 1.2),
        h = this.h3,
        k0 = this.kat;
      for (let i = 0; i < n; i++) {
        const y0 = this.yon,
          s = 0.42 + 0.17 * abs(f / n);
        this.oynat("denge", s + 0.25);
        let t = 0;
        yield (dt) => {
          t += dt;
          const q = yum(0.12, 0.88, t / s);
          this.yon = y0 + (f / n) * q;
          this.zip = 0.055 * this.olc * sin(PI * yum(0.1, 0.92, t / s));
          h.kus.topla = t < s * 0.9;
          h.kus.havK = yum(0.08, 0.35, t / s) * yum(0.86, 0.6, t / s);
          return t >= s;
        };
        this.zip = h.kus.havK = 0;
        h.kus.topla = false;
        yield* this.bekle(0.22);
      }
    }
    kenarYon(q) {
      return q.esya ? this.on + q.esya.don : q.yon;
    }
    yanDik(dik, y) {
      return dik + (32 - dik) * sin(y) ** 2;
    }
    // açılan kanadın değeceği yerde ölçülmüş engel var mı
    kanatDar() {
      const t = this.tunekte,
        H = this.cevre.harita?.();
      if (!t || t.esya || !H) return false;
      if (t.duv || t.tur === "tv") return true; // televizyonun arkası hemen hep duvardır, göz onu ölçemez
      const r = 0.55 * this.olc;
      for (const y of [1, -1])
        for (const u of [0.5, 1]) if (H.bak(this.pos.x + cos(this.yon) * y * u * r, this.pos.z - sin(this.yon) * y * u * r, t.y + 0.25 * this.olc) === 1) return true;
      return false;
    }
    // televizyonun arkasında duvar varsa kuyruk daha dik iner
    arkaDar(q) {
      const H = this.cevre.harita?.();
      if (!H) return true;
      for (let i = 0.1; i < 0.36; i += 0.06) if (H.bak(q.x - sin(q.yon) * i, q.z - cos(q.yon) * i, q.y + 0.1) === 1) return true;
      return false;
    }
    // duvara asılı televizyonda duvar tarafındaki kanat açılmaz: yanaşırken toplanır, uzaklaşınca açılır
    duvarKanat(t) {
      const u = this.h3.kus,
        q = t?.duv ? t : this.duvQ;
      u.siki[0] = u.siki[1] = u.one = 0;
      if (!q) return;
      const d = (this.pos.x - q.x) * sin(q.yon) + (this.pos.z - q.z) * cos(q.yon),
        y = sar(q.yon + PI - this.yon);
      if (t) u.one = max(0, cos(y - PI)) * 0.06;
      // üstünde dururken ikisi de az açılır; önce ileri atlar, sonra kanat açar
      const az = t ? 0.8 : this.duvK ? 0.75 * yum(0.4, 0.12, d / this.olc) : 0;
      u.siki[0] = u.siki[1] = az;
      u.siki[y > 0 ? 1 : 0] = max(az, yum(0.8, 0.45, d / this.olc) * min(1, abs(sin(y)) * 1.7));
      if (!t && d > 0.9 * this.olc && this.duvK) this.duvQ = null;
    }
    // yere iner: istenen noktanın biraz gerisine
    *yereIn(x, z, uz = 0.3) {
      if (!this.tunekte && !this.ucuyor) return;
      const H = this.cevre.harita?.(),
        a = atan2(this.pos.x - x, this.pos.z - z);
      let X = x + sin(a) * uz,
        Z = z + cos(a) * uz;
      // kütüğün ya da kabın üstüne inmez
      for (let i = 0; i < 12; i++) {
        const e = [...this.engeller()].find((e) => hypot(X - e.x, Z - e.z) < e.r);
        if (!e && !H?.kapali(X, Z, 0.2)) break;
        const b = a + (i % 2 ? 1 : -1) * 0.35 * (1 + (i >> 1)),
          r = uz + 0.04 * i;
        X = x + sin(b) * r;
        Z = z + cos(b) * r;
      }
      const q = H && H.enYakin(X, Z, 0.2, 1.4);
      if (q && H.kapali(X, Z, 0.2)) {
        X = q.x;
        Z = q.z;
      }
      yield* this.konYere({ x: X, z: Z, y: 0, yer: true, ince: false, yon: null });
    }
    // odada bir iki tur atıp konar
    *turAt(yer) {
      const H = this.cevre.harita?.(),
        s = ihtimal(0.5) ? 1 : -1,
        a0 = atan2(this.pos.x - this.ev.x, this.pos.z - this.ev.z),
        L = [],
        yr = 0.36 * this.olc,
        // boş olduğu görülen yer: oda tanındıkça çember büyür
        bos = (q) => {
          let n = 0;
          for (let i = 0; i < 10; i++) {
            const x = this.ev.x + sin((i * TAU) / 10) * q,
              z = this.ev.z + cos((i * TAU) / 10) * q;
            if (H.bak(x, z) === 0 && !H.kapali(x, z, yr, this.altSinir(0.9))) n++;
          }
          return n >= 7;
        };
      let r = 0.95;
      if (H) for (const q of [1.15, 1.35]) if (bos(q)) r = q;
      for (let i = 1; i <= 5; i++) {
        const a = a0 + (s * i * TAU) / 5.4;
        let x = this.ev.x + sin(a) * r,
          z = this.ev.z + cos(a) * r;
        const k = this.cevre.goz(),
          u = hypot(x - k.x, z - k.z);
        if (u < 1.15) {
          x = k.x + ((x - k.x) / u) * 1.15;
          z = k.z + ((z - k.z) / u) * 1.15;
        }
        if (H?.kapali(x, z, yr, this.altSinir(0.9))) {
          const q = H.enYakin(x, z, yr, 0.9, null, this.altSinir(0.9));
          if (!q) continue;
          x = q.x;
          z = q.z;
        }
        L.push([x, z]);
      }
      this.ugra = L;
      let q = yer || this.konak();
      if (q.burada) {
        // yerden kalkıp bir tur atar, yakınına alçalarak iner
        const e = this.engeller(),
          r = 0.2 * this.olc + 0.04;
        q = { x: this.ev.x, z: this.ev.z, y: 0, yer: true, ince: false, yon: null };
        for (let i = 0; i < 12; i++) {
          const x = this.ev.x + zar(-0.35, 0.35),
            z = this.ev.z + zar(-0.35, 0.35);
          if (e.every((k) => hypot(x - k.x, z - k.z) > k.r) && !H?.kapali(x, z, r) && this.cevre.yerGor?.(x, z, r) !== false) {
            q.x = x;
            q.z = z;
            break;
          }
        }
      }
      if (this.ayni(q, this.tunekte)) {
        // aynı yere dönecekse uçuş yine baştan sona sürer
        this.tunekte = { ...this.tunekte, x: 99 };
      }
      yield* this.konYere(q);
    }
    /* -- topu getirme: süzülerek dalar, topu pençesiyle yakalar, bakanın önüne bırakır -- */
    penceDunya() {
      const h = this.h3,
        p = V(),
        a = V();
      for (const e of h.kus.ayak) p.add(a.setFromMatrixPosition(h.M[e.e[3]]));
      return p.multiplyScalar(0.5).applyMatrix4(h.govde.matrixWorld);
    }
    acikNokta(x, z, y) {
      const H = this.cevre.harita?.(),
        r = 0.3 * this.olc;
      if (this.cevre.kisit2 && !H) [x, z] = this.cevre.kisit2(x, z, r);
      if (H?.kapali(x, z, r, this.altSinir(y))) {
        const q = H.enYakin(x, z, r, 0.9, null, this.altSinir(y));
        if (q) ((x = q.x), (z = q.z));
      }
      return V(x, y, z);
    }
    *dalis() {
      const e = this.esyalar.top,
        h = this.h3,
        u = h.kus,
        o = this.olc,
        k = this.cevre.goz(),
        H = this.cevre.harita?.(),
        T0 = V(e.p.x, 0, e.p.z);
      if (H?.kapali(T0.x, T0.z, 0.26 * o)) return yield* super.topOyna(3); // top dar yerde: uçarak alınmaz
      e.v.set(0, 0, 0);
      yield* this.kalk();
      this.duvarsiz = true;
      if (!this.ucuyor) yield* this.havalan({ x: T0.x, z: T0.z });
      this.v = this.w = 0;
      this.havada = true;
      const p0 = V(this.pos.x, this.govY, this.pos.z),
        uz = hypot(T0.x - p0.x, T0.z - p0.z),
        // topa geliş yönü: uzaksa düz, yakınsa odanın içinden bir yay çizerek
        g = uz > 1.15 ? atan2(T0.x - p0.x, T0.z - p0.z) : atan2(T0.x - this.ev.x, T0.z - this.ev.z) + (uz < 0.3 ? 0.4 : 0),
        dx = sin(g),
        dz = cos(g),
        al = e.r * 2 + 0.225 * o, // gövdenin topu yakaladığı yükseklik
        yk = max(0.85, min(1.35, p0.y + 0.2)),
        P = [p0, V(p0.x + sin(this.yon) * 0.3, p0.y * 0.5 + yk * 0.5, p0.z + cos(this.yon) * 0.3)];
      if (uz <= 1.15) {
        const s = sar(this.yon - g) > 0 ? 1 : -1;
        P.push(this.acikNokta(T0.x - dx * 0.55 + s * dz * 0.75, T0.z - dz * 0.55 - s * dx * 0.75, yk));
        P.push(this.acikNokta(T0.x - dx * 1.05 + s * dz * 0.2, T0.z - dz * 1.05 - s * dx * 0.2, yk * 0.92));
      } else if (uz > 1.6) P.push(this.acikNokta(T0.x - dx * 1.05, T0.z - dz * 1.05, yk));
      P.push(V(T0.x - dx * 0.42, al + 0.13, T0.z - dz * 0.42), V(T0.x, al, T0.z));
      const iG = P.length - 1;
      P.push(this.acikNokta(T0.x + dx * 0.5, T0.z + dz * 0.5, al + 0.24));
      // bakanın önü: evinden ona doğru
      const kx = k.x - this.ev.x,
        kz = k.z - this.ev.z,
        kl = hypot(kx, kz) || 1,
        ile = min(0.45, max(0, kl - 1.15)),
        B = this.acikNokta(this.ev.x + (kx / kl) * ile, this.ev.z + (kz / kl) * ile, 0.42 * o + e.r * 2 + 0.12),
        C1 = P.at(-1),
        by = atan2(B.x - C1.x, B.z - C1.z),
        f = sar(by - g);
      // dönüş dar olmasın
      if (abs(f) > 1.2) {
        const s = Math.sign(f);
        P.push(this.acikNokta(C1.x + sin(g + s * 0.9) * 0.55, C1.z + cos(g + s * 0.9) * 0.55, 0.95));
      }
      P.push(B);
      const C = new T.CatmullRomCurve3(P, false, "centripetal"),
        L = C.getLength(),
        p = V(),
        t = V();
      // yakalama anının eğri üstündeki yeri
      let sG = 0,
        en = 9;
      for (let i = 0; i <= 300; i++) {
        const d = C.getPointAt(i / 300, p).distanceTo(P[iG]);
        if (d < en) ((en = d), (sG = (i / 300) * L));
      }
      let s = 0,
        sr = 0;
      yield (dt) => {
        sr += dt;
        const kG = sG - s, // topa kalan yol
          kal = L - s,
          vh = (kG > 0 ? (kG < 0.9 ? 1.35 : 1.6) : min(1.45, sqrt(0.16 + 2.6 * max(0, kal)))) * this.keskin();
        this.ileri += max(-3.2 * dt, min(U.ucIvme * dt, vh - this.ileri));
        s = min(L, s + max(0.25, this.ileri) * dt);
        C.getPointAt(s / L, p);
        C.getTangentAt(s / L, t);
        this.pos.x = p.x;
        this.pos.z = p.z;
        this.govY = p.y;
        const dy = sar(atan2(t.x, t.z) - this.yon),
          w = max(-U.ucDon, min(U.ucDon, dy * 6));
        this.donH = yakla(this.donH || 0, w, 7, dt);
        this.yon += this.donH * dt;
        u.yatis = yakla(u.yatis || 0, max(-38, min(38, -this.donH * 15)), 6, dt);
        const tir = atan2(t.y, max(0.2, hypot(t.x, t.z))) / D,
          uzan = yum(0.62, 0.2, kG) * yum(-0.3, -0.05, kG); // pençeler topa uzanır
        u.egim = yakla(u.egim, max(-24, min(30, tir * 0.6)) + 34 * uzan + 40 * yum(0.4, 0.05, kal), 8, dt);
        const suz = kG > -0.02 && kG < 1.25 && sr > 0.8;
        h.suz = suz;
        h.kanatHiz = yakla(h.kanatHiz ?? 1.3, suz ? 0.6 : kG < 0 ? 1.6 : 1.4, 6, dt);
        u.bacH = sr < 0.3 || kG < 0.8 ? 1 : 0;
        u.kavra = kG > 0.05 && kG < 0.8 ? 0 : 1;
        if (!this.pence && kG < 0.02) {
          this.pence = e;
          this.penK = 0;
          this.cevre.cal(this);
        }
        return kal < 0.03 || sr > 12;
      };
      h.suz = false;
      this.birakPence();
      this.can.oyna(0.2);
      this.olay("durum");
      this.kalp(3);
      yield* this.konYere(this.konak());
      this.bak3();
      yield* this.ot();
      this.h3.bakY = 0;
    }
    birakPence() {
      const e = this.pence;
      if (!e) return;
      this.pence = null;
      e.b = max(0, e.kok.position.y - this.ev.y);
      e.v.set(sin(this.yon) * 0.25, 0, cos(this.yon) * 0.25);
      e.serbest = true;
    }
    topla(dt) {
      const e = this.pence;
      if (!e) return super.topla(dt);
      // top pençelerin altında asılı durur
      const p = this.penceDunya();
      p.y -= e.r * 2 + 0.013 * this.olc;
      this.penK = min(1, this.penK + dt * 8);
      e.kok.position.lerp(p, this.penK);
      e.kok.position.y = max(this.ev.y, e.kok.position.y);
      e.p.set(e.kok.position.x, this.ev.y, e.kok.position.z);
    }
    *topOyna(n) {
      if (ihtimal(0.6)) yield* this.dalis();
      else yield* super.topOyna(n);
    }
    /* -- yerdeki işler: yüksekteyse önce iner -- */
    *git(x, z, kat, son) {
      if (this.tunekte || this.ucuyor) yield* this.yereIn(x, z);
      return yield* super.git(x, z, kat, son);
    }
    *yol(x, z, kat, haric, son) {
      const u = hypot(x - this.pos.x, z - this.pos.z);
      if (this.tunekte || this.ucuyor) yield* this.yereIn(x, z);
      else if (u > 1.1 && ihtimal(0.5)) {
        // uzaksa yürümez, kısa bir uçuşla gider
        yield* this.konYere({ x: x - ((x - this.pos.x) / u) * 0.3, z: z - ((z - this.pos.z) / u) * 0.3, y: 0, yer: true });
      }
      // varacağı yer kabın içindeyse kenarına çekilir
      for (const e of this.engeller(haric)) {
        const d = hypot(x - e.x, z - e.z);
        if (d < e.r) {
          const a = d > 0.02 ? atan2(x - e.x, z - e.z) : atan2(this.pos.x - e.x, this.pos.z - e.z);
          x = e.x + sin(a) * (e.r + 0.02);
          z = e.z + cos(a) * (e.r + 0.02);
        }
      }
      return yield* super.yol(x, z, kat, haric, son);
    }
    *don(y, k) {
      const t = this.tunekte;
      if (t) {
        // ince kenarda gövdesini az çevirir, gerisini başıyla bakar
        const m = t.esya ? 9 : t.ince ? 0.45 : 1.3,
          b = t.esya ? y : t.yon + max(-m, min(m, sar(y - t.yon)));
        if (abs(sar(b - this.yon)) > 0.3) yield* this.cevril(b);
        return;
      }
      yield* super.don(y, k);
    }
    *kay(x, z, yon, s) {
      if (this.tunekte) return;
      yield* super.kay(x, z, yon, s);
    }
    *yatagaGit() {
      yield* this.konYere(this.konak());
    }
    *ye() {
      const c = this.can,
        e = this.esyalar.kap,
        h = this.h3,
        o = this.olc;
      if (!e || c.kap.kalan <= 0) return;
      this.is2 = "ye";
      const tur = c.kap;
      for (let n = 0; n < 3 && c.kap === tur && c.kap.kalan > 0.02 && (c.tok < 0.97 || n < 1); n++) {
        // kaptan bir balık alır
        yield* this.yanas(e, this.kapUz(e, 0.25), "kap");
        this.oynat("durt", 1.3);
        yield* this.bekle(0.62);
        const pay = min(0.34, c.kap.kalan),
          b = (this.balik = balikYap(0.062 * (0.7 + 0.3 * o)));
        this.hazirMal(b);
        this.esyaKok.add(b);
        this.balikAgiz = true;
        c.kap.kalan = max(0, c.kap.kalan - pay);
        e.kalan(c.kap.kalan);
        yield* this.bekle(0.6);
        // boş yere döner, yere bırakır, ayağıyla tutar
        this.kul = null; // dönerken gövdesi kabın üstüne gelmesin
        const y = atan2(e.p.x - this.pos.x, e.p.z - this.pos.z) + (ihtimal(0.5) ? 1 : -1) * 2.1;
        yield* super.don(y, 1.4);
        this.oynat("durt", 1.2);
        yield* this.bekle(0.5);
        this.balikAgiz = false;
        // gagasından ayağının dibine düşer
        const b0 = b.position.clone(),
          t0 = this.t;
        yield () => {
          const u = min(1, (this.t - t0) / 0.13);
          b.position.lerpVectors(b0, this.balikYeri(), u);
          b.position.y = b0.y + (this.ev.y + 0.001 - b0.y) * u * u;
          return u >= 1;
        };
        yield* this.bekle(0.47);
        h.kusAyak = true;
        const s = 7.2;
        this.oynat("ye", s);
        const t1 = this.t + s;
        let kir = 0,
          m = 0;
        yield (dt) => {
          const u = 1 - (t1 - this.t) / s;
          if (u > 0.12 && u < 0.9) {
            const d = (dt / (s * 0.78)) * pay;
            m += d;
            c.kap.kalan += d; // yenen pay kaptan çıkmıştı; doyurma hesabı aynı kalsın
            c.ye(d);
            if ((kir -= dt) < 0) {
              kir = zar(0.7, 1.2);
              const p = this.agizDunya();
              this.isr.at("kirinti", p, {
                v: V(zar(-0.1, 0.1), 0.1, zar(-0.1, 0.1)),
                boy: 0.008,
                omur: 0.6,
                g: 1.6,
                yer: this.ev.y + 0.003,
                renk: "#c5d3dc",
              });
            }
          }
          b.scale.set(1, 1, 1).multiplyScalar(max(0.05, 1 - 0.85 * yum(0.12, 0.92, u)));
          return this.t >= t1;
        };
        h.kusAyak = false;
        b.removeFromParent();
        this.balik = null;
        this.olay("durum");
        yield* this.oyna("basSalla", 1.2);
      }
      // gagasını siler, sevinir
      yield* this.oyna("temizle", 2.6);
      yield* this.sevin(ihtimal(0.6));
    }
    // kabın önünde duracağı uzaklık: pençesi kenarın dışında, gagası içinde kalır
    kapUz(e, k, z = this.agizZ) {
      return max(z + e.r * k, min(z + e.r * 0.72, this.parmakZ + e.r + 0.012));
    }
    balikYeri() {
      return V(this.pos.x + sin(this.yon) * 0.095 * this.olc, this.ev.y + 0.001, this.pos.z + cos(this.yon) * 0.095 * this.olc);
    }
    *ic() {
      const e = this.esyalar.su,
        c = this.can;
      if (!e || c.sukap <= 0) return;
      yield* this.yanas(e, this.kapUz(e, 0.15, 0.185 * this.olc), "su");
      for (let n = 0; n < 2 && c.sukap > 0 && (c.su < 0.97 || n < 1); n++) {
        const s = 5.2;
        this.oynat("ic", s);
        const t1 = this.t + s;
        let d = 0;
        yield (dt) => {
          const u = t1 - this.t;
          if (u < s - 0.8 && u > 0.6) {
            c.ic(dt * 0.09);
            e.kalan(c.sukap);
            if ((d -= dt) < 0) {
              d = zar(0.7, 1.1);
              this.isr.at("damla", this.agizDunya(), { v: V(zar(-0.1, 0.1), 0.1, zar(-0.1, 0.1)), boy: 0.012, omur: 0.6, g: 2.4 });
            }
          }
          return this.t >= t1;
        };
        this.olay("durum");
      }
      yield* super.don(this.yandan(0.8));
    }
    *sevin(ses = true) {
      this.bak3();
      this.kalp(3);
      if (ses) yield* this.ot();
      yield* this.oyna("silkin", 2);
      this.h3.bakY = 0;
    }
    *dinlen(s = zar(9, 15)) {
      yield* this.konYere(this.konak());
      const t1 = this.t + s;
      while (this.t < t1) yield* this.bosta();
    }
    // oyalanır: bakınır, tüylerini düzeltir, silkinir, gerinir, seslenir
    *bosta() {
      // arkasında duvar, üstünde tavan ya da raf varken kanat açmaz: başını çevirir, tüyünü kabartır, silkinir
      const dar = this.kanatDar(),
        L = ["bak", "bak", "temizle", "temizle", "silkin", "basSalla", "bekle", "seslen", "bakis"];
      let a = sec(dar ? L : [...L, "gerin", "tekKanat", "havalandir"]);
      if (a === this.sonB) a = "bak";
      this.sonB = a;
      if (a === "bekle") yield* this.oyna("gozle", zar(3, 5));
      else if (a === "seslen") {
        yield* this.ot();
      } else if (a === "bakis") {
        this.bak3();
        yield* this.bekle(2.2);
        this.h3.bakY = 0;
      } else
        yield* this.oyna(
          a,
          { bak: zar(3, 4.2), temizle: zar(3.4, 5), silkin: 1.9, gerin: 3.2, tekKanat: zar(3.6, 4.4), havalandir: zar(5, 7), basSalla: 1.7 }[a],
        );
      yield* this.bekle(zar(0.3, 1.1));
    }
    *uyu() {
      this.olay("durum");
      const u = this.h3.kus;
      if (this.t < 1.5 && this.gor < 0.2) this.oturt(this.konak());
      else {
        yield* this.konYere(this.konak());
        yield* this.oyna("silkin", 1.8);
      }
      this.h3.uyku = 1;
      this.uykuda = true;
      yield (dt) => {
        if ((this.zSay -= dt) < 0) {
          this.zSay = 2.6;
          this.isr.at("uyku", V(this.pos.x + sin(this.yon) * 0.08, this.ev.y + this.kat + 0.98 * this.S, this.pos.z + cos(this.yon) * 0.08), {
            v: V(0.04, 0.13, 0),
            boy: 0.06,
            omur: 2.6,
          });
        }
        return !this.can.uyuyor;
      };
      this.uykuda = false;
      this.h3.uyku = 0;
      yield* this.bekle(1);
      yield* this.oyna("gerin", 3);
      yield* this.oyna("silkin", 1.8);
      this.olay("durum");
    }
    // uçmadan, zaten oradaymış gibi
    oturt(q) {
      const u = this.h3.kus;
      this.pos.set(q.x, this.ev.y, q.z);
      if (q.yer) {
        // yerde duruyor
        this.yon = this.bakis() + 0.5;
        this.kat = this.katTut = 0;
        this.katKilit = this.duvarsiz = false;
        this.tunekte = null;
        u.dik = 34;
        u.kavra = 0;
        this.yerles();
        u.hemen();
        this.gor = max(this.gor, 0.01);
        return;
      }
      this.yon = q.esya ? this.bakis() + 0.5 : q.yon;
      this.kat = q.y;
      this.katKilit = true;
      this.katTut = 1;
      this.tunekte = q;
      this.duvarsiz = true;
      this.golgeY = q.esya ? 0 : q.y;
      this.golgeDar = q.ince;
      u.dik = q.ince ? (this.arkaDar(q) ? 72 : 52) : 34;
      u.kavra = q.ince ? 1 : 0;
      this.yerles();
      u.hemen();
      this.gor = max(this.gor, 0.01);
    }
    *gel() {
      this.ev.copy(this.yer);
      if (this.can.uyuyor) {
        yield* this.uyu();
        yield* this.yasa();
        return;
      }
      // yandan süzülerek gelir, bir yay çizip yüksek yere konar
      const u = this.h3.kus,
        q = this.konak(),
        b = this.bakis(),
        H = this.cevre.harita?.(),
        o = this.olc;
      let s = sar(atan2(q.x - this.ev.x, q.z - this.ev.z) - b) > 0 ? -1 : 1,
        iyi = null;
      for (const y of [s, -s])
        for (const r of [1.7, 1.3, 0.9]) {
          const a = b + (y * PI) / 2 + 0.25 * y,
            x = this.ev.x + sin(a) * r,
            z = this.ev.z + cos(a) * r;
          if (!iyi && !H?.kapali(x, z, 0.3 * o, this.altSinir(0.9))) iyi = [x, z, a];
        }
      iyi ||= [this.ev.x, this.ev.z, b + 1];
      this.pos.set(iyi[0], this.ev.y, iyi[1]);
      this.yon = atan2(this.ev.x - iyi[0], this.ev.z - iyi[1]) + 0.2 * s;
      this.govY = 1.25;
      this.ucuyor = true;
      this.havada = true;
      this.ucus = 1;
      this.katKilit = true;
      this.katTut = 1;
      this.duvarsiz = true;
      u.kon = u.konH = u.katH = u.bac = u.bacH = 0;
      u.kat = [0, 0];
      u.egim = 0;
      this.ileri = 1.1;
      this.kat = this.govY;
      this.yerles();
      this.gor = 0.01;
      const k = this.cevre.goz(),
        e = this.ev;
      this.ugra = [[e.x + (e.x - k.x) * 0.02, e.z + (e.z - k.z) * 0.02]];
      this.gelis = 1;
      yield* this.konYere(q);
      this.gelis = null;
      this.bak3();
      const tanir = this.can.tanir();
      this.kalp(tanir ? 3 + Math.round(this.can.sevgi * 4) : 3);
      if (tanir) this.olay("karsila", this.ayriydi);
      this.yasada = true; // eşya bu arada görüldüyse selamı bitirmeyi beklemez, oraya uçar
      yield* this.ot();
      if (tanir) yield* this.oyna("silkin", 2);
      this.h3.bakY = 0;
      yield* this.yasa();
    }
    // çocuğun yanına yerde yürümez: olduğu yerden ona döner, başını eğer
    *yanima(kat, ses = true) {
      yield* this.don(this.yandan(0.35));
      this.bak3();
      if (ses) this.cevre.cal(this);
      yield* this.oyna("sevdir", 3);
      this.h3.bakY = 0;
    }
    *yasa() {
      for (;;) {
        const c = this.can;
        this.yasada = true;
        // gerçek bir eşyanın üstüne yeni kondu: bir süre orada kalır, hemen inmez
        const t0 = this.tunekte;
        if (t0 !== this.sonT) ((this.sonT = t0), (this.konT = this.t));
        const kalir = t0 && !t0.esya && !t0.yer && this.t - this.konT < 30;
        if (this.ucuyor) yield* this.konYere(this.konak());
        if (yield* this.anlar()) continue;
        if (c.uyuyor) {
          yield* this.uyu();
          continue;
        }
        if (!kalir && this.esyalar.kap && c.kap.kalan > 0.02 && c.tok < 0.7) {
          this.inT = this.kondu1 ? this.t + 25 : 0; // yerken yarıda kesilmez, bitince eşyaya döner; ilk konuş beklemez
          yield* this.ye();
          this.inT = 0;
          continue;
        }
        if (!kalir && this.esyalar.su && c.sukap > 0 && c.su < 0.65) {
          this.inT = this.kondu1 ? this.t + 25 : 0;
          yield* this.ic();
          this.inT = 0;
          continue;
        }
        const ne = c.ister();
        if (ne && ne !== "oyun" && this.t > (this.isteSon || 0)) {
          this.isteSon = this.t + 40;
          yield* this.iste(ne);
          continue;
        }
        // yüksekte çok, yerde az durur; konacak yer yoksa yerde yaşar: gezinir, tüylerini düzeltir, ara sıra alçaktan uçar
        if (!this.tunekte && !this.gercekYer()) {
          const L = ["bosta", "bosta", "gez", "gez", "tur"];
          if (this.kutukYer()) L.push("kutuk");
          if (c.nese < 0.9) L.push("oyun");
          let i = sec(L);
          if (i === this.sonIs) i = i === "bosta" ? "gez" : "bosta";
          this.sonIs = i;
          if (i === "gez") {
            yield* this.gez();
            yield* this.bosta();
          } else if (i === "tur") yield* this.turAt(this.kutukYer() && ihtimal(0.3) ? this.kutukYer() : null);
          else if (i === "kutuk") {
            yield* this.konYere(this.kutukYer());
            yield* this.dinlenBurada(zar(10, 22));
          } else if (i === "oyun") yield* this.oyunOyna(sec(c.oyuncak));
          else yield* this.bosta();
          continue;
        }
        if (!this.tunekte) {
          yield* this.konYere(this.konak());
          continue;
        }
        const g = this.gercekYer();
        if (this.tunekte.esya && !g && ihtimal(0.35)) {
          yield* this.gez();
          continue;
        }
        if (g && this.tunekte.esya) {
          // televizyonun ya da dolabın üstü bulundu: oraya geçer
          yield* this.konYere(g);
          yield* this.ot();
          continue;
        }
        if (kalir) {
          yield* this.bosta();
          continue;
        }
        // görülen başka bir eşyanın üstüne süzülür (televizyondan koltuğa); sık değil
        if (this.t - this.konT > (this.gecSure ??= zar(35, 70)) && !this.secilen) {
          const M = this.olculen_().filter((q) => !q.gizli && !this.ayni(q, this.tunekte) && hypot(q.x - this.tunekte.x, q.z - this.tunekte.z) > 0.5);
          this.gecSure = null;
          if (M.length) {
            yield* this.konYere(sec(M.slice(0, 2)));
            this.bak3();
            yield* this.bekle(1.5);
            this.h3.bakY = 0;
            continue;
          }
          this.konT = this.t - 25;
        }
        const L = ["bosta", "bosta", "bosta", "bosta", "bosta", "bosta", "bosta", "tur", "gez"];
        if (c.nese < 0.9) L.push("oyun");
        if (c.nese < 0.5) L.push("oyun", "oyun");
        let i = sec(L);
        if (i !== "bosta" && i === this.sonIs) i = "bosta";
        if (i !== "bosta") this.sonIs = i;
        if (i === "tur") {
          const M = this.cevre.kip?.() === "olcen" && !this.secilen ? this.olculen_() : [];
          yield* this.turAt(M.length > 1 && ihtimal(0.5) ? M[1] : null);
        } else if (i === "gez") {
          yield* this.gez();
          yield* this.bosta();
        } else if (i === "oyun") yield* this.oyunOyna(sec(c.oyuncak));
        else yield* this.bosta();
      }
    }
    /* -- dokunma ve düğmeler -- */
    basla(gen) {
      this.yasada = false;
      this.inT = 0;
      const k = this.katKilit;
      this.katKilit = false;
      if (this.balik) {
        this.balik.removeFromParent();
        this.balik = null;
        this.h3.kusAyak = false;
      }
      this.birakPence();
      this.zip = 0;
      if (this.h3?.kus) this.h3.kus.topla = this.h3.kus.havK = 0;
      if (this.ucuyor) {
        const s = this,
          g = gen;
        gen = (function* () {
          yield* s.konYere(s.konak());
          yield* g;
        })();
      }
      super.basla(gen);
      this.katKilit = k;
    }
    dokun() {
      const c = this.can;
      if (c.uyuyor) return super.dokun();
      c.sev();
      this.kalp(4);
      this.olay("durum");
      if (this.ucuyor) return -1;
      const n = this.dokunus++ % 3,
        s = this;
      this.v = this.w = 0;
      this.basla(
        (function* () {
          s.bak3();
          if (n === 0) {
            s.cevre.cal(s);
            yield* s.oyna("sevdir", 3);
          } else if (n === 1) {
            yield* s.ot();
            yield* s.oyna("gerin", 2.8);
          } else {
            s.h3.bakY = 0;
            s.cevre.cal(s);
            yield* s.turAt();
          }
          s.h3.bakY = 0;
          s.kalp(2);
          yield* s.yasa();
        })(),
      );
      return n;
    }
    esyaDokun(ad) {
      if (ad !== "kutuk") return super.esyaDokun(ad);
      if (this.can.uyuyor) return;
      const s = this;
      this.basla(
        (function* () {
          yield* s.konYere(s.kutukYer());
          yield* s.ot();
          yield* s.dinlenBurada(8);
          yield* s.yasa();
        })(),
      );
    }
    *dinlenBurada(n) {
      const t1 = this.t + n;
      while (this.t < t1) yield* this.bosta();
    }
    degdi(o, d) {
      const M = this.kok.children[0].matrixWorld.clone();
      this.kok.updateMatrixWorld(true);
      M.copy(this.kok.children[0].matrixWorld).invert();
      const r = new T.Ray(o.clone().applyMatrix4(M), d.clone().transformDirection(M)),
        k = this.ucuyor ? new T.Box3(V(-0.45, -0.25, -0.5), V(0.45, 0.35, 0.3)) : new T.Box3(V(-0.17, -0.03, -0.3), V(0.17, 0.52, 0.24));
      return r.intersectsBox(k);
    }
    zeminle(z, dt) {
      const y = this.ev.y;
      super.zeminle(z, dt);
      const f = this.ev.y - y;
      if (f && this.kat > 0.01 && !this.tunekte?.esya) {
        // zemin ölçüsü düzelse de konduğu yer yerinden oynamaz
        if (this.tunekte && this.tunekte === this.secilen) {
          this.kat -= f;
          this.tunekte.y -= f;
          this.golgeY -= f;
        }
      }
    }
    yurut(dt) {
      const u = this.h3.kus,
        t = this.tunekte;
      if (t?.esya) {
        // kütük sürüklenirse kartal da onunla gider
        const x = t.esya.p.x - this.pos.x,
          z = t.esya.p.z - this.pos.z;
        this.pos.x += x;
        this.pos.z += z;
        if (x || z)
          for (const a of u.ayak) {
            a.x += x / this.olc;
            a.z += z / this.olc;
            a.k0[0] += x / this.olc;
            a.k0[1] += z / this.olc;
          }
      }
      // havuzda kuyruğunu kenardan yukarı kaldırır
      u.kuyEk = this.suda ? -48 : 0;
      this.kenarIzle(dt);
      this.kutukBak(dt);
      this.yereBak(dt);
      this.ort(t);
      const kq = t || (this.ucuyor && this.konQ);
      u.kenar = kq?.ince ? this.kenarYon(kq) : null;
      this.duvarKanat(t);
      if (t?.ince) {
        // kenar boyunca duruyorsa kuyruğu üstünde kalsın diye daha yatık durur
        const y = this.yon - u.kenar;
        u.dik = this.yanDik((t.dik ??= this.arkaDar(t) ? 72 : 52), y);
      }
      if (u.kenar != null) u.kuyEk = -16 * sin(this.yon - u.kenar) ** 2;
      if (!this.tunekte && !this.ucuyor) u.dik = this.suda ? 22 : 34;
      if (this.ucuyor) {
        const ko = yum(0, 1, u.kon);
        this.kat = this.govY - ko * u.govdeY() * this.olc;
        this.yuk = max(0, this.kat);
      }
      const z = this.zip || 0;
      this.kat += z;
      const r = super.yurut(dt);
      if (z) this.kat -= z;
      const b = this.balik;
      if (b && this.balikAgiz) {
        const p = this.agizDunya();
        b.position.copy(p);
        b.position.y -= 0.013 * this.olc;
        b.rotation.set(0, this.yon + 1.35, 0); // gagasında enine durur
      }
      return r;
    }
  };

// Düğmeler
export const YUKSEK = {
  // yükseğe kon: bilinen yere uçar; bilinmiyorsa ya da zaten oradaysa yer sorar
  *kon(s) {
    if (!s.konYere) return;
    const L = s.cevre.kip?.() === "olcen" && !s.secilen ? s.olculen_() : [],
      g = s.gercekYer();
    if (g && !s.ayni(g, s.tunekte)) {
      yield* s.konYere(g);
      yield* s.sevin();
      return;
    }
    if (L.length > 1) {
      const q = L.find((x) => !s.ayni(x, s.tunekte));
      if (q) {
        yield* s.konYere(q);
        yield* s.sevin();
        return;
      }
    }
    s.olay("yerSec");
    s.cevre.yerSec?.((q) => s.yereKon(q));
    s.bak3();
    yield* s.ot();
    s.h3.bakY = 0;
    yield* s.dinlenBurada(10);
  },
  // topu getir: dalar, pençesiyle alır, önümüze bırakır
  *dalis(s) {
    if (!s.dalis) return;
    if (!s.esyalar.top) {
      if (!s.can.oyuncak.includes("top")) s.can.oyuncak.push("top");
      s.koyOyuncak("top");
      yield* s.bekle(0.6);
    }
    yield* s.dalis();
    yield* s.sevin(false);
  },
  *ucus(s) {
    if (!s.turAt) return;
    s.cevre.cal(s);
    yield* s.turAt();
    s.can.oyna(0.15);
    s.olay("durum");
    yield* s.sevin(false);
  },
};
export const ESYA = {
  // düğme resimleri: televizyonun üstünde bir kuş, uçan kuş
  kon(r) {
    const k = new T.Group(),
      s = r * 5;
    k.add(
      ag(new T.BoxGeometry(1, 0.58, 0.05), mal("#23272b", 0.4), 0, 0.42, 0),
      ag(new T.BoxGeometry(0.93, 0.51, 0.01), mal("#4f87a8", 0.25), 0, 0.42, 0.028),
      ag(new T.BoxGeometry(0.3, 0.12, 0.05), mal("#23272b", 0.5), 0, 0.08, 0),
      ag(new T.BoxGeometry(0.46, 0.03, 0.2), mal("#23272b", 0.5), 0, 0.015, 0),
    );
    const b = kucukKus(false);
    b.position.set(0.05, 0.71, 0);
    k.add(b);
    k.scale.setScalar(s * 0.2);
    return { kok: k };
  },
  dalis(r) {
    const k = new T.Group(),
      b = kucukKus(true),
      t = E.top(0.17).kok;
    b.position.y = 0.36;
    t.position.y = 0;
    k.add(b, t);
    k.scale.setScalar(r * 1.5);
    return { kok: k };
  },
  ucus(r) {
    const b = kucukKus(true);
    b.scale.setScalar(r * 1.6);
    return { kok: b };
  },
};
function kucukKus(acik) {
  const k = new T.Group(),
    koyu = mal("#3b2d25", 0.8, { side: T.DoubleSide }),
    ak = mal("#fbf8f0", 0.8, { side: T.DoubleSide }),
    sari = mal("#f2a31b", 0.5),
    kure = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const a = ag(new T.SphereGeometry(r, 20, 14), m, x, y, z);
      a.scale.set(sx, sy, sz);
      return a;
    };
  const govde = new T.Group();
  govde.add(kure(0.12, koyu, 0, 0, 0, 0.85, 1.55, 0.9));
  const ku = ag(new T.ConeGeometry(0.1, 0.24, 16, 1), ak, 0, -0.25, 0);
  ku.scale.z = 0.3;
  govde.add(ku);
  govde.position.y = 0.24;
  govde.rotation.x = acik ? 0.5 : 0.25;
  k.add(govde);
  k.add(kure(0.088, ak, 0, 0.45, acik ? 0.09 : 0.05));
  const g = ag(new T.ConeGeometry(0.034, 0.1, 12), sari, 0, 0.44, acik ? 0.19 : 0.15);
  g.rotation.x = PI / 2 + 0.5;
  k.add(g);
  for (const s of [1, -1]) k.add(kure(0.014, mal("#1a1612", 0.3), s * 0.045, 0.47, acik ? 0.16 : 0.12));
  for (const s of [1, -1]) {
    if (acik) {
      const f = new T.Shape();
      f.moveTo(0, 0.08);
      f.quadraticCurveTo(0.3, 0.32, 0.62, 0.3);
      for (let i = 0; i < 5; i++) {
        const x = 0.6 - i * 0.1;
        f.quadraticCurveTo(x + 0.02, 0.2 - i * 0.05, x - 0.05, 0.13 - i * 0.045);
        f.lineTo(x - 0.06, 0.17 - i * 0.04);
      }
      f.lineTo(0, -0.12);
      const a = ag(new T.ExtrudeGeometry(f, { depth: 0.02, bevelEnabled: false }), koyu, s * 0.05, 0.27, 0);
      a.scale.x = s;
      k.add(a);
    } else k.add(kure(0.1, mal("#31251e", 0.8), s * 0.085, 0.22, -0.01, 0.42, 1.55, 0.9));
    k.add(kure(0.03, sari, s * 0.05, 0.02, 0.05, 1, 0.6, 1.4));
  }
  return k;
}
