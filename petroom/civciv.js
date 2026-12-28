// tavuğun yanındaki civciv: kanadının altından çıkar, peşinden gider, yanında yemlenir, sonunda yine altına girer
import * as T from "three";
const { sin, cos, max, min, PI, hypot, atan2, sqrt, exp } = Math,
  zar = (a, b) => a + Math.random() * (b - a),
  sar = (a) => atan2(sin(a), cos(a)),
  yakla = (x, y, h, dt) => x + (y - x) * (1 - exp(-h * dt)),
  BOY = 0.4; // civciv modeli tavuğa göre gerçek ölçüsüne iner
export class Civciv {
  constructor(s, h3) {
    Object.assign(this, { s, h3 });
    this.kok = new T.Group();
    this.kok.scale.setScalar(BOY);
    this.kok.add(h3.kok);
    for (const g of h3.ag) {
      g.material.userData.hayvan = 1;
      s.hazirla(g.material);
      g.castShadow = true;
    }
    this.gen = (h3.kutu.max.x - h3.kutu.min.x) * BOY;
    this.x = this.z = this.yon = this.v = this.w = this.kat = 0;
    this.yan = 1; // annesinin hangi yanında durur
    this.t = 0;
    this.isT = 0;
    this.kok.visible = false;
    s.esyaKok.add(this.kok);
  }
  // annesinin gövdesine göre bir nokta: yana (kendi yanına), ileri
  yer(yan, ileri) {
    const s = this.s,
      c = cos(s.yon),
      n = sin(s.yon);
    return [s.pos.x + c * yan * this.yan + n * ileri, s.pos.z - n * yan * this.yan + c * ileri];
  }
  // kanadın altında, görünmeden bekler
  gizlen() {
    [this.x, this.z] = this.yer(0, 0);
    this.yon = this.s.yon + (this.yan * PI) / 2;
    this.v = this.w = 0;
    this.ne = "altinda";
    this.kat = this.s.kat;
    this.kok.visible = false;
  }
  cik(ne) {
    this.ne = ne;
    const h = this.h3;
    h.pos.set(this.x / BOY, 0, this.z / BOY);
    h.yon = this.yon;
    h.yerles();
    this.kok.visible = true;
  }
  // bir hedefe yürür; dönüşü ve hızlanması sınırlıdır
  git(X, Z, hiz, dt) {
    const dx = X - this.x,
      dz = Z - this.z,
      u = hypot(dx, dz);
    let v = 0,
      w = 0;
    if (u > 0.015) {
      const f = sar(atan2(dx, dz) - this.yon);
      w = max(-7, min(7, f * 6));
      v = min(hiz, u * 3.2 + 0.03) * max(0, cos(f));
    }
    this.v = yakla(this.v, v, 7, dt);
    this.w = yakla(this.w, w, 9, dt);
    return u;
  }
  bak(X, Z, dt) {
    const f = sar(atan2(X - this.x, Z - this.z) - this.yon);
    this.v = yakla(this.v, 0, 10, dt);
    this.w = yakla(this.w, Math.abs(f) < 0.15 ? 0 : max(-4, min(4, f * 4)), 9, dt);
  }
  guncelle(dt) {
    if (!this.kok.visible) return;
    const s = this.s,
      h = this.h3,
      nx = this.x,
      nz = this.z;
    this.t += dt;
    // annesi kendiliğinden yatarsa (uyku, dinlenme) altına sokulur
    if (!s.gezer && this.ne === "yaninda" && s.h3.yatS > 0.95) this.ne = "altina";
    if (this.ne === "goz") {
      // başı dışarıda: kanadının altından bakar
      const [X, Z] = this.yer(s.gen * 0.3 + 0.03, s.en * 0.1);
      this.git(X, Z, 0.12, dt);
    } else if (this.ne === "yaninda") {
      const [X, Z] = this.yer(s.gen * 0.5 + 0.08, -s.en * 0.08),
        u = hypot(X - this.x, Z - this.z);
      // annesi durunca o da durur, yanında gagalar; uzaklaşınca koşar
      if (s.v > 0.04 || u > (this.gider ? 0.03 : 0.08)) {
        this.gider = u > 0.03;
        this.git(X, Z, s.v > 0.04 || u > 0.25 ? 0.62 : 0.26, dt);
      } else {
        this.gider = false;
        const [A, B] = this.yer(s.gen * 0.6 + 0.08, s.en * 0.7);
        this.bak(A, B, dt);
        if (this.t > this.isT && this.v < 0.01) {
          const q = ["otla", "otla", "otla", "kanatCirp", "silkin"][Math.floor(zar(0, 4.99))],
            sure = q === "otla" ? 2.2 : 1.4;
          h.oyna(q, sure / sqrt(BOY));
          this.isT = this.t + sure + zar(0.2, 0.9);
        }
      }
    } else if (this.ne === "altina") {
      const [X, Z] = this.yer(0, 0);
      if (this.git(X, Z, 0.4, dt) < 0.05) this.gizlen();
    }
    this.yon += this.w * dt;
    this.x += sin(this.yon) * this.v * dt;
    this.z += cos(this.yon) * this.v * dt;
    this.ac(dt);
    if (hypot(this.x - nx, this.z - nz) > 0.9 * dt) {
      const k = (0.9 * dt) / hypot(this.x - nx, this.z - nz);
      this.x = nx + (this.x - nx) * k;
      this.z = nz + (this.z - nz) * k;
    }
    this.kat = yakla(this.kat, s.destek(this.x, this.z), 11, dt);
    for (const b of h.B) b.zem = 0;
    h.yon = this.yon;
    h.pos.set(this.x / BOY, 0, this.z / BOY);
    h.agiz += ((s.h?.yavru ? s.cevre.agiz({ h: s.h.yavru }) : 0) - h.agiz) * min(1, dt * 16);
    h.guncelle(dt / sqrt(BOY));
    h.kok.position.y = (s.ev.y + this.kat) / BOY;
  }
  // annesinin, eşyaların ve duvarın içine girmez
  ac(dt) {
    const s = this.s,
      it = (x, z, r) => {
        const dx = this.x - x,
          dz = this.z - z,
          u = hypot(dx, dz) || 1e-3;
        if (u >= r) return;
        const k = min(r - u, 0.7 * dt);
        this.x += (dx / u) * k;
        this.z += (dz / u) * k;
      };
    if (this.ne === "yaninda") for (const i of [-0.2, 0.05, 0.3, 0.52]) it(...this.yer(0, s.en * i), s.gen * 0.34 + this.gen * 0.6);
    for (const ad of ["kap", "su"]) {
      const e = s.esyalar[ad];
      if (e) it(e.p.x, e.p.z, e.r + this.gen * 0.6);
    }
    const p = s.esyalar.top;
    if (p) it(p.p.x, p.p.z, p.r + this.gen * 0.6);
    if (s.cevre.kisit2) [this.x, this.z] = s.cevre.kisit2(this.x, this.z, this.gen * 0.6);
  }
  ot() {
    // annesinin ağzı kendi sesiyle oynamasın
    const y = this.s.h?.yavru;
    if (!y) return;
    this.s.cevre.cal({ h: y });
    this.s.h.odaAgiz = "";
  }
}
