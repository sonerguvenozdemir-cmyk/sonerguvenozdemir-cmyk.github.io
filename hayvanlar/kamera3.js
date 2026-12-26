// Telefon kamerasında gerçek üç boyutlu hayvan: bakılan yüzeye konar, yürür ya da uçar, kendi sesini çıkarır, dokununca huyuna göre karşılık verir.
// Telefon odayı ölçebiliyorsa (WebXR) zemin, masa ve duvar gerçek uzaklığıyla kullanılır; ölçemiyorsa kamera görüntüsü ve yön algılayıcısıyla yerleşir.
import * as T from "three";
import { yum, yakla, ara } from "./hayvan.js";
const { sin, cos, abs, min, max, PI, hypot, atan2 } = Math, D = PI / 180, TAU = 2 * PI;
const sar = (a) => atan2(sin(a), cos(a)), zar = (a, b) => a + Math.random() * (b - a), yan = () => Math.random() < .5 ? 1 : -1;
const DERINLIK = `
#ifdef ODA
uniform sampler2D der;uniform mat4 derM;uniform vec3 derB;varying float uzak;
float onde(){if(derB.z<=0.)return 1.;vec2 s=(derM*vec4(gl_FragCoord.x/derB.x,1.-gl_FragCoord.y/derB.y,0.,1.)).xy;vec2 h=texture2D(der,s).rg*255.;float d=(h.x+h.y*256.)*derB.z;return d<.15?1.:1.-smoothstep(.03,.12,uzak-d-.04);}
#endif`;
// uysal: sevdirir, urkek: kaçıp döner, buyuk: ağırbaşlı karşılık verir, kus: uçar
export const HUY = { kopek: "uysal", inek: "uysal", at: "uysal", koyun: "uysal", deve: "uysal", penguen: "uysal", keci: "urkek", tavsan: "urkek", geyik: "urkek", fil: "buyuk", zurafa: "buyuk", kartal: "kus" };
const SAKIN = { kopek: "kuyruk kokla yan bak", inek: "otla kuyruk bak basSalla", at: "basSalla kuyruk otla bak", koyun: "otla bak kulak", deve: "bak basSalla otla", penguen: "temizle bak kanatCirp", keci: "otla bak yan", tavsan: "kulak kokla dikil", geyik: "bak otla kulak", fil: "ot sallan kulak hortum", zurafa: "bak otla kuyruk", kartal: "suzul" };
const SEVINC = { kopek: ["kuyruk", "zipla"], inek: ["basSalla", "kuyruk"], at: ["esele", "basSalla"], koyun: ["zipla", "kulak"], deve: ["basSalla", "yan"], penguen: ["kanatCirp", "silk"] };

/* gerçek nesnelerin arkasında kalan yeri siler (telefon derinlik ölçebiliyorsa) */
export function odaya(m, oda) {
  m.defines = { ...m.defines, ODA: 1 }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, oda);
    s.vertexShader = s.vertexShader.replace("void main() {", "varying float uzak;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\nuzak=-mvPosition.z;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", DERINLIK + "\nvoid main() {").replace(/}\s*$/, "float od=onde();if(od<.02)discard;" + (m.transparent ? "gl_FragColor.a*=od;" : "gl_FragColor*=od;") + "}"); }; m.customProgramCacheKey = () => "oda" + m.transparent; m.needsUpdate = true; return m;
}
/* oda ışığı, yerdeki gölge ve ayak altı karartısı */
class Isik {
  constructor(s, oda) {
    this.oda = oda; s.add(new T.HemisphereLight("#fffdf8", "#a59a8a", 2.1)); const g = this.g = new T.DirectionalLight("#fff4e2", 2.3); g.castShadow = true; g.shadow.mapSize.set(1024, 1024); g.shadow.bias = -.0006; g.shadow.normalBias = .01; g.shadow.radius = 5; s.add(g, g.target);
    const yer = this.yer = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), odaya(new T.ShadowMaterial({ opacity: .34, color: "#1a1410" }), oda)); yer.receiveShadow = true; yer.renderOrder = -2;
    this.leke = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, defines: { ODA: 1 }, uniforms: { ...oda, a: { value: .4 } }, vertexShader: "varying vec2 v;varying float uzak;void main(){v=uv*2.-1.;vec4 q=modelViewMatrix*vec4(position,1.);uzak=-q.z;gl_Position=projectionMatrix*q;}", fragmentShader: DERINLIK + "\nuniform float a;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;gl_FragColor=vec4(.08,.06,.05,a*pow(1.-r,1.6)*onde());}" })); this.leke.renderOrder = -1; s.add(yer, this.leke); yer.visible = this.leke.visible = false;
  }
  izle(c) { const b = max(c.golgeR || 0, max(c.en, c.S) * 1.15 + (c.ucus ? c.yuk : 0)), p = c.pos, G = this.g; this.yer.visible = this.leke.visible = c.gor > 0; this.yer.position.set(p.x, c.yer.y + .002, p.z); this.yer.scale.setScalar(b * 3.4); this.yer.material.opacity = .34 * c.gor * (c.ucus ? .7 : 1);
    const g = c.ev || p; G.position.set(g.x + b * .7, c.yer.y + b * 2.6, g.z + b * .5); G.target.position.set(g.x, c.yer.y, g.z); const k = G.shadow.camera; if (abs((this.b || 0) - b) > .04) { this.b = b; k.left = k.bottom = -b * 1.3; k.right = k.top = b * 1.3; k.near = .05; k.far = b * 5; k.updateProjectionMatrix(); }
    this.leke.position.set(p.x, c.yer.y + .004, p.z); this.leke.rotation.y = c.yon; const y = c.ucus ? c.yuk : 0; this.leke.scale.set(c.gen * 1.9 * (1 + y * .3), 1, c.en * 1.15 * (1 + y * .3)); this.leke.material.uniforms.a.value = .42 * c.gor / (1 + y * 3); }
}

/* ---- canlı: kendi kararıyla gezen hayvan ---- */
export class Canli {
  constructor(h, h3, oda, cevre) {
    Object.assign(this, { h, h3, cevre, id: h.id, huy: HUY[h.id] }); this.ucus = h3.a.ucan ? 1 : 0; this.tur = this.ucus ? "uc" : "yuru"; this.kok = new T.Group(); this.kok.add(h3.kok);
    for (const g of h3.ag) { odaya(g.material, oda); g.castShadow = true; }
    const k = h3.kutu; this.S = h3.boy; this.en = this.ucus ? h3.boy * 1.6 : k.max.z - k.min.z; this.gen = this.ucus ? h3.boy * 1.6 : k.max.x - k.min.x; this.H = h3.H; this.pos = h3.pos; this.yer = this.pos.clone(); this.yon = 0; this.yuk = this.ucus ? .9 : 0; this.v = 0; this.vy = 0; this.w = 0; this.t = 0; this.gor = 0; this.dokunus = 0; this.olcek = 1; this.dal = 0; this.yat = 0;
    this.hiz0 = this.ucus ? 1.25 : h3.a.sek ? .52 : h3.a.klipli ? .22 : .155 * Math.sqrt(9.8 * this.H); this.don0 = this.ucus ? 1.7 : h3.a.klipli || h3.a.sek ? 2.4 : 1.05 / Math.sqrt(max(.3, this.H));
  }
  basla(gen) { this.is = gen; this.kosul = null; this.h3.dur(); this.h3.bakY = 0; }
  /* -- küçük işler: her biri bitene kadar sürer -- */
  *bekle(s) { const e = this.t + s; yield () => this.t >= e; }
  *oyna(ad, s = 2.4) { this.h3.oyna(ad, s); const e = this.t + s; yield () => this.t >= e; }
  *ot() { const s = this.cevre.cal(this), m = max(1.8, min(s, 5)); if (this.id !== "tavsan") this.h3.oyna("seslen", m); else this.h3.oyna("kulak", m); const e = this.t + max(1.2, min(s, 5)); yield () => this.t >= e; }
  *don(yon, kat = 1.3) { let g = 0; yield (dt) => { const f = sar(yon - this.yon); g += dt; this.w = yakla(this.w, Math.sign(f) * min(this.don0 * kat, abs(f) * 2.6), 7, dt); return abs(f) < .06 || g > 7; }; yield (dt) => { this.w = yakla(this.w, 0, 9, dt); return abs(this.w) < .05; }; this.w = 0; }
  *git(x, z, kat = 1, son = .05) { // kavis çizerek yürür: önce hızlanır, varırken yavaşlar
    let g = 0; yield (dt) => {
      const dx = x - this.pos.x, dz = z - this.pos.z, u = hypot(dx, dz), f = sar(atan2(dx, dz) - this.yon); g += dt; const dm = this.don0 * max(1, kat ** .35) * (abs(f) > 1 && !this.h3.a.agir ? 1.3 : 1);
      this.w = yakla(this.w, Math.sign(f) * min(dm, abs(f) * 2.4), 6, dt); const h = this.hiz0 * kat * max(.12, cos(min(PI / 2, abs(f) * 1.1))) * min(1, .3 + u / max(.1, this.H)); this.v = yakla(this.v, h, 3.2 + kat, dt); return u < son + this.H * .1 || g > 12;
    }; yield (dt) => { this.v = yakla(this.v, 0, 6, dt); this.w = yakla(this.w, 0, 6, dt); return this.v < .02; }; this.v = this.w = 0;
  }
  // havada bir noktaya yumuşak yol alır
  *uc(x, y, z, kat = 1, son = .22) {
    let g = 0; yield (dt) => { { const k = this.cevre.goz(), a = x - k.x, c = z - k.z, u = hypot(a, c); if (u < 1.5) { x = k.x + a / (u || 1) * 1.5; z = k.z + c / (u || 1) * 1.5; } } if (this.cevre.kisit) [x, z] = this.cevre.kisit(this, x, z);
      const dx = x - this.pos.x, dz = z - this.pos.z, u = hypot(dx, dz), f = sar(atan2(dx, dz) - this.yon), dy = y - this.yuk; g += dt;
      this.w = yakla(this.w, Math.sign(f) * min(this.don0, abs(f) * 2.2), 3.2, dt); this.v = yakla(this.v, this.hiz0 * kat * (.34 + .66 * cos(min(PI / 2, abs(f)))), 3, dt); this.vy = yakla(this.vy, max(-.6, min(.6, dy * 1.4)), 2.6, dt); return u < son || g > 4; };
  }
  bakis() { const k = this.cevre.goz(); return atan2(k.x - this.pos.x, k.z - this.pos.z); }
  yandan(a) { const b = this.bakis(); return b + (sar(this.yon - b) > 0 ? a : -a); }
  bak3() { this.h3.bakY = max(-32, min(32, sar(this.bakis() - this.yon) / D)); }   // başını kişiye çevirir
  sakin() { const L = SAKIN[this.id].split(" "); return L[Math.floor(Math.random() * L.length)]; }
  /* -- gelince: kuş uçar, yürüyen biraz yürür; sonra kendi sesini çıkarır -- */
  *gel() {
    const y = this.yer = this.pos.clone(), b = this.bakis();
    if (this.ucus) { this.gizli = true; this.v = 0; this.cevre.tara?.(this); yield* this.bekle(.4); this.gizli = false; this.pos.copy(y); const s = yan(), d = b + s * 1.9, u = hypot(this.cevre.goz().x - y.x, this.cevre.goz().z - y.z), g = max(0, 3 - u); y.x -= sin(b) * g; y.z -= cos(b) * g; if (this.cevre.kisit) [y.x, y.z] = this.cevre.kisit(this, y.x, y.z); this.yuk = 1.05; this.pos.x += sin(d) * 1.3; this.pos.z += cos(d) * 1.3; if (this.cevre.kisit) [this.pos.x, this.pos.z] = this.cevre.kisit(this, this.pos.x, this.pos.z); this.yon = d + PI + s * .9; this.v = this.hiz0; yield* this.tur_(1, s); }
    else { // bakılan yere yandan yürüyerek gelir
      const s = yan(), q = yield* this.cevre.yokla(this, [b + s * PI / 2, b - s * PI / 2, b + s * 2.3, b - s * 2.3, b + PI], min(1.5, .5 + this.H * 1.5));
      this.gor = 0; if (q.bos > .12) { this.pos.set(y.x + sin(q.yon) * q.bos, y.y, y.z + cos(q.yon) * q.bos); this.yon = q.yon + PI; this.h3.yon = this.yon; this.h3.yerles(); yield* this.git(y.x, y.z); }
      yield* this.don(this.yandan(.7)); this.bak3(); yield* this.bekle(.3); yield* this.ot();
    }
    yield* this.yasa();
  }
  *tur_(kac, s = 1) { // odada tur atar; uçarken de seslenir
    const y = this.yer, r = 1.1, b0 = atan2(this.pos.x - y.x, this.pos.z - y.z), n = 6 * kac; for (let i = 1; i <= n; i++) { const a = b0 + s * i * TAU / 6; if (i === 3) { this.cevre.cal(this); } if (i === 4 && Math.random() < .5) this.h3.oyna("suzul", 2.2); yield* this.uc(y.x + sin(a) * r, .72 + .22 * sin(i * 1.4), y.z + cos(a) * r); }
  }
  *yuruyus(kat = 1, yol = null) { // odada boş olan yana doğru yürür
    const y = this.yer, u = hypot(y.x - this.pos.x, y.z - this.pos.z); if (yol == null && u > .35 + this.H * .3) { yield* this.git(y.x, y.z, kat); yield* this.don(this.yandan(.8)); return; }
    const b = this.bakis(), s = yan(), L = [b + s * PI / 2, b - s * PI / 2, b + s * 2.2, b - s * 2.2, b + s, b - s], { yon, bos } = yield* this.cevre.yokla(this, L, yol ?? min(1.4, .45 + this.H * 1.4));
    if (bos < .12) { yield* this.don(L[0]); return; } yield* this.git(this.pos.x + sin(yon) * bos, this.pos.z + cos(yon) * bos, kat); yield* this.don(this.yandan(.9));
  }
  *yasa() { for (;;) { // kendi haline bırakılınca: bakınır, gezer, arada seslenir
    if (this.ucus) { yield* this.tur_(1, yan()); continue; }
    yield* this.bekle(zar(.4, 1.2)); this.h3.bakY = 0; yield* this.oyna(this.sakin(), zar(2.6, 3.6)); this.bak3(); yield* this.bekle(zar(.6, 1.6)); this.h3.bakY = 0; yield* this.yuruyus(); this.bak3(); yield* this.ot();
  } }
  /* -- dokununca: huyuna göre üç ayrı karşılık -- */
  dokun() { const n = this.dokunus++ % 3; if (!this.ucus) this.v = 0; this.w = 0; this.basla(this.karsilik(n)); return n; }
  gitYeni(p) { this.yer.copy(p); if (!this.ucus) this.pos.y = p.y; const s = this; this.basla((function* () { if (s.ucus) { yield* s.uc(p.x, .8, p.z); yield* s.tur_(1, yan()); } else { yield* s.git(p.x, p.z, 1.15); yield* s.don(s.yandan(.7)); yield* s.ot(); } yield* s.yasa(); })()); }
  *karsilik(n) {
    const b = this.bakis(), H = this.H, y = this.yer;
    if (this.huy === "kus") { // üç ayrı uçuş: geniş dönüş, kişinin yanından süzülme, yükselip alçalma
      this.cevre.cal(this); const k = this.cevre.goz(), s = yan();
      if (n === 0) { this.h3.oyna("daire", 2.6); yield* this.tur_(1, s); }
      else if (n === 1) { yield* this.uc(y.x + (k.x - y.x) * .12 + sin(b + s * 1.5) * 1, .95, y.z + (k.z - y.z) * .12 + cos(b + s * 1.5) * 1, 1.35); this.h3.oyna("suzul", 2.4); yield* this.uc(y.x + sin(b - s * 2) * 1.3, 1.05, y.z + cos(b - s * 2) * 1.4, 1.1); }
      else { yield* this.uc(y.x + sin(b + PI) * 1.1, 1.35, y.z + cos(b + PI) * 1.1, 1.2); this.h3.oyna("dalis", 2); yield* this.uc(y.x + sin(b + s * 1.4) * 1.1, .55, y.z + cos(b + s * 1.4) * 1.1, 1.5); yield* this.uc(y.x + sin(b + s * 2.6) * 1.1, .85, y.z + cos(b + s * 2.6) * 1.1, 1.1); }
    } else if (this.huy === "urkek") { // irkilir, kaçar, uzaktan bakar, sonra yavaşça döner
      const ev = this.yer.clone(); yield* this.oyna("irkil", .34); this.cevre.cal(this); const s = yan(), kac = n === 0 ? [[b + PI + s * .4, 1.5]] : n === 1 ? [[b + s * PI / 2, .9], [b + PI + s * .5, 1]] : [[b - s * PI / 2, .8], [b + PI, .8], [b + s * PI / 2, .8]];
      for (const [a, r] of kac) { const q = yield* this.cevre.yokla(this, [a, a + .6, a - .6], r + H * .6); if (q.bos > .1) yield* this.git(this.pos.x + sin(q.yon) * q.bos, this.pos.z + cos(q.yon) * q.bos, this.h3.a.sek ? 1.5 : 2.8, .12); }
      yield* this.don(this.yandan(.5), 1.6); this.bak3(); yield* this.oyna(this.id === "tavsan" ? "dikil" : "kulak", 2.6); this.h3.bakY = 0; yield* this.git(ev.x, ev.z, .9); yield* this.don(this.yandan(.8)); yield* this.oyna(this.id === "keci" ? "yan" : "kulak", 2);
    } else if (this.huy === "buyuk") { // döner, bakar, seslenir; ürkütmez
      if (n === 0) { yield* this.don(this.yandan(.55), 1.4); this.cevre.cal(this); yield* this.oyna(this.id === "fil" ? "hortum" : "kaldir", 3.2); }
      else if (n === 1) { this.bak3(); this.cevre.cal(this); yield* this.oyna(this.id === "fil" ? "sallan" : "basSalla", 3); yield* this.yuruyus(1.2, .6 + H * .8); }
      else { yield* this.don(this.yandan(.9), 1.4); yield* this.oyna(this.id === "fil" ? "ot" : "otla", 3.6); this.cevre.cal(this); yield* this.oyna("kulak", 2.2); }
    } else { // uysal: yanaşır, başını uzatır, sevdirir
      const k = this.cevre.goz(), S = SEVINC[this.id];
      if (n === 0) { const uzak = hypot(k.x - this.pos.x, k.z - this.pos.z), r = min(.9, max(0, uzak - .85 - this.en * .62)); if (r > .1) yield* this.git(this.pos.x + sin(b) * r, this.pos.z + cos(b) * r, 1.15); yield* this.don(this.yandan(.35), 1.5); this.bak3(); this.cevre.cal(this); yield* this.oyna("sevdir", 3.4); }
      else if (n === 1) { yield* this.don(this.yandan(.75), 1.5); this.cevre.cal(this); yield* this.oyna("surtun", 3.6); }
      else { yield* this.don(this.yandan(.6), 1.5); this.cevre.cal(this); for (const a of S) yield* this.oyna(a, 2); this.bak3(); yield* this.oyna("sevdir", 2.2); }
      this.h3.bakY = 0;
    }
    yield* this.bekle(.5); yield* this.yasa();
  }
  /* -- her karede -- */
  guncelle(dt) {
    this.t += dt; if (!this.gizli && (this.v || this.ucus || this.gor > 0 || this.t > 1)) this.gor = min(1, this.gor + dt * 2.2);
    let g = 0; while (this.is && g++ < 6) { if (this.kosul) { if (!this.kosul(dt)) break; this.kosul = null; dt = 0; } const r = this.is.next(); if (r.done) { this.is = null; break; } this.kosul = r.value; } return this;
  }
  yurut(dt) {
    const h = this.h3; this.yon += this.w * dt; this.pos.x += sin(this.yon) * this.v * dt; this.pos.z += cos(this.yon) * this.v * dt; h.yon = this.yon; h.agiz += (this.cevre.agiz(this) - h.agiz) * min(1, dt * 16);
    if (this.ucus) { this.yuk = max(.45, this.yuk + this.vy * dt); this.yat = yakla(this.yat, -this.w * .32, 3.5, dt); this.dal = yakla(this.dal, -atan2(this.vy, max(.4, this.v)) * .7, 3, dt); h.kanatHiz = this.vy > .1 ? 1.05 : .85; h.suz = this.vy < -.12; }
    const y = this.pos.y; h.guncelle(dt); if (this.ucus) { h.kok.position.y = this.yer.y + this.yuk; h.kok.rotation.set(this.dal, this.yon, this.yat, "YXZ"); } else h.kok.position.y = y;
    const o = .5 + .5 * yum(0, 1, this.gor); h.kok.scale.setScalar(o); this.kok.visible = this.gor > 0; return this;
  }
  // ekrandaki dokunuş hayvana mı geldi: ışın ile gövde kutusu
  degdi(o, d) { this.kok.updateMatrixWorld(true); const M = this.kok.children[0].matrixWorld.clone().invert(), r = new T.Ray(o.clone().applyMatrix4(M), d.clone().transformDirection(M)), k = this.h3.kutu.clone().expandByScalar(.05 + this.S * .05); if (this.ucus) k.min.x *= .6, k.max.x *= .6; return r.intersectsBox(k); }
  at() { this.kok.removeFromParent(); this.h3.at(); }
}

/* ---- kamera ---- */
const BOSD = () => { const t = new T.DataTexture(new Uint8Array([0, 0]), 1, 1, T.RGFormat); t.needsUpdate = true; return t; };
export class Kamera {
  // yer: tam ekran kap; cal(h): sıradaki sesi çalar, süresini verir; agiz(h): o andaki ağız açıklığı; soz(anahtar): ekrandaki ipucu
  constructor({ kap, tuval, video, cal, agiz, soz, bitti }) {
    Object.assign(this, { kap, tuval, video, soz, bitti }); this.sesCal = cal; this.sesAgiz = agiz;
    this.oda = { der: { value: BOSD() }, derM: { value: new T.Matrix4() }, derB: { value: new T.Vector3() } };
    this.s = new T.Scene(); this.kam = new T.PerspectiveCamera(62, 1, .02, 40); this.kare = this.kare.bind(this); this.isinlar = []; this.goz_ = new T.Vector3(); this.isik = new Isik(this.s, this.oda);
  }
  static async xrVar() { try { return !!navigator.xr && await navigator.xr.isSessionSupported("immersive-ar"); } catch { return false; } }
  cizici() {
    if (this.r) return this.r; const r = this.r = new T.WebGLRenderer({ canvas: this.tuval, alpha: true, antialias: true });
    r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.sortObjects = true; r.xr.enabled = true; return r;
  }
  // önce dokunuş izni gereken işler: çağıran, parmak dokunuşunun içinden çağırır
  async ac(xr) {
    this.acik = true; this.son = 0; this.bekleyen = null; this.zemin = null; this.dur = 0;
    if (xr) try { return await this.acXr(); } catch (e) { if (e && e.name === "NotAllowedError") throw e; this.xr = null; }
    return this.acVideo();
  }
  async acXr() {
    const r = this.cizici(), o = await navigator.xr.requestSession("immersive-ar", { requiredFeatures: ["hit-test"], optionalFeatures: ["dom-overlay", "depth-sensing"], domOverlay: { root: this.kap }, depthSensing: { usagePreference: ["cpu-optimized"], dataFormatPreference: ["luminance-alpha"], depthTypeRequest: ["smooth"] } });
    this.xr = o; r.xr.setReferenceSpaceType("local"); await r.xr.setSession(o); this.uzay = r.xr.getReferenceSpace(); this.bakUzay = await o.requestReferenceSpace("viewer");
    this.bakis = await o.requestHitTestSource({ space: this.bakUzay }); this.derVar = !!(o.enabledFeatures ? o.enabledFeatures.includes("depth-sensing") : o.depthUsage);
    const isin = (e) => { const p = e.frame.getPose(e.inputSource.targetRaySpace, this.uzay); return p && [new T.Vector3().copy(p.transform.position), new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion().copy(p.transform.orientation))]; };
    o.addEventListener("selectstart", (e) => { const q = isin(e); if (q) { this.basildi(...q); this.kaynak = e.inputSource; this.sonIsin = q; } });
    o.addEventListener("selectend", (e) => { const q = isin(e) || this.sonIsin; this.kaynak = null; if (q) this.birakildi(...q); });
    o.addEventListener("end", () => { if (this.xr === o) { this.xr = null; this.kapat(); } }); this.kap.classList.add("xr"); this.soz("ara"); r.setAnimationLoop(this.kare); return "xr";
  }
  // kamerasız: odanın saklanan resminin önünde, uzaktan bakım için
  acResim() { this.acik = true; this.son = 0; this.bekleyen = null; this.dur = 0; this.resimde = true; this.duzKur(); this.kap.classList.add("resimli"); return "resim"; }
  async acVideo() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("kamera yok"), { name: "NotFoundError" });
    const izin = typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission().catch(() => "denied") : null;
    this.akis = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (izin) await izin;
    if (!this.acik) { this.akis.getTracks().forEach((t) => t.stop()); return "kapandi"; }
    this.video.srcObject = this.akis; await this.video.play().catch(() => {});
    this.resimde = false; this.duzKur(); return "video";
  }
  duzKur() {
    this.yonum = null; this.yonDinle = (e) => { if (e.beta == null) return; this.yonum = [e.alpha || 0, e.beta, e.gamma || 0, (screen.orientation?.angle ?? window.orientation ?? 0)]; }; if (!this.resimde) addEventListener("deviceorientation", this.yonDinle);
    const r = this.cizici(); this.boyla = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); this.kam.aspect = w / h; this.kam.fov = w < h ? 64 : 42; this.kam.updateProjectionMatrix(); }; this.boyla(); addEventListener("resize", this.boyla);
    const isin = (e) => { const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2; return [this.kam.position.clone(), new T.Vector3(x, y, .5).unproject(this.kam).sub(this.kam.position).normalize()]; };
    this.olaylar = { pointerdown: (e) => { this.parmak = e.pointerId; try { this.tuval.setPointerCapture(e.pointerId); } catch {} this.basildi(...isin(e)); }, pointermove: (e) => { if (this.parmak === e.pointerId) this.suruklendi(...isin(e)); }, pointerup: (e) => { if (this.parmak === e.pointerId) { this.parmak = null; this.birakildi(...isin(e)); } }, pointercancel: () => { this.parmak = this.tutulan = null; } }; for (const a in this.olaylar) this.tuval.addEventListener(a, this.olaylar[a]);
    this.kam.position.set(0, 1.35, 0); this.kap.classList.add("duz"); r.setAnimationLoop(this.kare);
  }
  /* -- parmak: hayvana dokunma, topa vurma, eşya taşıma -- */
  basildi(o, d) { const c = this.canli; this.tutulan = null; if (!c?.tut) return; const t = c.tut(o, d); if (t && (t.ad === "top" || !c.degdi(o, d))) { const p = c.yereGel(o, d); this.tutulan = { ad: t.ad, p0: p, fark: p && t.e.p.clone().sub(p), tas: false }; } }
  suruklendi(o, d) { const t = this.tutulan, c = this.canli; if (!t || !t.p0 || !c) return; const p = c.yereGel(o, d); if (!p) return; if (!t.tas && p.distanceTo(t.p0) > .09) t.tas = true; if (t.tas) c.tasi(t.ad, p.add(t.fark)); }
  birakildi(o, d) { const t = this.tutulan, c = this.canli; this.tutulan = null; if (!c) return; if (t?.tas) { c.olay("tasindi"); return; } if (t?.ad === "top") c.topVur(d); else if (t) c.esyaDokun(t.ad); else this.dokunus(o, d); }
  getir(h, h3, yap) { // hayvan hazır: bakılan yer bulununca oraya konur
    this.canli?.at(); this.canli = null; const ev = { cal: (c) => this.sesCal(c.h), agiz: (c) => this.sesAgiz(c.h), goz: () => this.goz_, yokla: (c, L, r) => this.yokla(c, L, r), kisit: (c, x, z) => { const pay = c.en * .5 + .2; for (const { p, n } of this.duvar || []) { const u = (x - p.x) * n.x + (z - p.z) * n.z, v = (c.pos.x - p.x) * n.x + (c.pos.z - p.z) * n.z; if (u < pay && v > -.6 && hypot(c.pos.x - p.x, c.pos.z - p.z) < 3.4) { x += n.x * (pay - u); z += n.z * (pay - u); } } return [x, z]; }, tara: (c) => { if (this.xr) for (let i = 0; i < 8; i++) this.isin(new T.Vector3(c.yer.x, c.yer.y + .8, c.yer.z), new T.Vector3(sin(i * TAU / 8), 0, cos(i * TAU / 8))); } }; ev.kisit2 = (x, z, r) => { for (const { p, n } of this.duvar || []) { const u = (x - p.x) * n.x + (z - p.z) * n.z; if (u < r && u > -.7 && hypot(x - p.x, z - p.z) < 2.6) { x += n.x * (r - u); z += n.z * (r - u); } } return [x, z]; }; this.bekleyen = yap ? yap(h, h3, this.oda, ev) : new Canli(h, h3, this.oda, ev); this.dur = 0; if (this.xr) this.soz("ara");
  }
  koy(c, p) { c.pos.copy(p); c.yon = atan2(this.goz_.x - p.x, this.goz_.z - p.z); this.s.add(c.kok); if (c.esyaKok) this.s.add(c.esyaKok); c.konum?.(p, c.yon); this.canli = c; this.bekleyen = null; c.basla(c.gel()); this.soz("var"); }
  dokunus(o, d) {
    const c = this.canli; if (!c || !this.acik) return; if (c.degdi(o, d)) { c.dokun(); return; }
    if (d.y > -.05) return; const t = (c.yer.y - o.y) / d.y; if (t < .2 || t > 6) return; const p = o.clone().addScaledVector(d, t); c.gitYeni(p);
  }
  /* -- odayı yoklama: telefon ölçebiliyorsa her yöne bakış yollar; duvar ve masa kenarı önceden görülür -- */
  *yokla(c, L, ist) {
    const pay = c.en * .5 + .06; if (!this.xr) return { yon: L[0], bos: ist };
    let iyi = { yon: L[0], bos: 0 };
    for (const y of L.slice(0, 6)) {
      const d = new T.Vector3(sin(y), 0, cos(y)), S = [this.isin(c.pos.clone().add(new T.Vector3(0, max(.08, c.S * .5), 0)), d)]; const n = 3;
      for (let i = 1; i <= n; i++) S.push(this.isin(c.pos.clone().addScaledVector(d, ist * i / n).add(new T.Vector3(0, .35, 0)), new T.Vector3(0, -1, 0)));
      const son = c.t + .7; yield () => S.every((q) => q.bitti) || c.t > son;
      let bos = ist; if (S[0].uzak != null) bos = min(bos, S[0].uzak - pay); if (!c.ucus) for (let i = 1; i <= n; i++) if (S[i].bitti && (S[i].uzak == null || abs(S[i].uzak - .35) > .09)) { bos = min(bos, ist * (i - 1) / n); break; }
      if (bos > iyi.bos) iyi = { yon: y, bos: max(0, bos) }; if (bos > ist * .75) break;
    }
    return iyi;
  }
  isin(o, d) { const q = { bitti: false, uzak: null }; try { this.xr.requestHitTestSource({ space: this.uzay, offsetRay: new XRRay({ x: o.x, y: o.y, z: o.z, w: 1 }, { x: d.x, y: d.y, z: d.z, w: 0 }) }).then((k) => this.isinlar.push({ k, q, o, n: 0 }), () => { q.bitti = true; }); } catch { q.bitti = true; } return q; }
  kare(an, cer) {
    if (!this.acik) return; const dt = min(.05, this.son ? (an - this.son) / 1000 : .016); this.son = an; const v = new T.Vector3();
    if (this.xr && cer) {
      const p = cer.getViewerPose(this.uzay); if (p) { this.goz_.copy(p.transform.position); this.derinlik(cer, p); }
      this.isinlar = this.isinlar.filter((i) => { let R; try { R = cer.getHitTestResults(i.k); } catch { i.q.bitti = true; return false; } const e = R[0]?.getPose(this.uzay); if (e) { i.q.uzak = v.copy(e.transform.position).distanceTo(i.o); this.duvarEkle(e.transform); } if (e || ++i.n > 3) { i.q.bitti = true; i.k.cancel(); return false; } return true; });
      if (this.bekleyen && p) this.ara(cer, dt);
    } else if (!this.xr) { this.yonle(dt); if (this.bekleyen) { this.dur += dt; if (this.dur > .7) this.koy(this.bekleyen, this.duzYer()); } }
    if (this.kaynak && this.xr && cer && this.tutulan) { const p = cer.getPose(this.kaynak.targetRaySpace, this.uzay); if (p) { this.sonIsin = [new T.Vector3().copy(p.transform.position), new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion().copy(p.transform.orientation))]; this.suruklendi(...this.sonIsin); } }
    if (this.canli?.ev && this.xr) { const e = this.canli.ev, u = hypot(this.goz_.x - e.x, this.goz_.z - e.z); this.uzakta = u > 4.6 ? (this.uzakta || 0) + dt : 0; if (this.uzakta > 2.5 && this.uzakta - dt <= 2.5) this.soz("uzak"); }
    if (this.canli) { this.canli.guncelle(dt); this.duvardan(this.canli, dt); this.canli.yurut(dt); this.isik.izle(this.canli); } this.r.render(this.s, this.kam);
  }
  // görülen dik yüzeyler akılda kalır; gezen ya da uçan hayvan onlardan uzaklaşır
  duvarEkle(tr) {
    const n = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion().copy(tr.orientation)); if (abs(n.y) > .4) return; n.y = 0; n.normalize(); const p = new T.Vector3().copy(tr.position), L = this.duvar ||= [];
    const i = L.findIndex((d) => d.n.dot(n) > .94 && abs(d.p.clone().sub(p).dot(n)) < .15 && d.p.distanceTo(p) < .8); if (i >= 0) L.splice(i, 1); L.push({ p, n }); if (L.length > 24) L.shift();
  }
  duvardan(c, dt) {
    const pay = c.en * (c.ucus ? .5 : .3) + .05, v = new T.Vector3();
    for (const { p, n } of this.duvar || []) { v.copy(c.pos).sub(p); v.y = 0; const u = v.dot(n); if (u > pay + .5 || u < -1.2 || v.addScaledVector(n, -u).length() > 2.2) continue; if (u < pay) c.pos.addScaledVector(n, (pay - u) * min(1, dt * 7)); if (c.ucus && sin(c.yon) * n.x + cos(c.yon) * n.z < -.1) c.yon += Math.sign(sar(atan2(n.x, n.z) - c.yon)) * 4 * dt * yum(pay + .5, pay, u); }
  }
  ara(cer, dt) { // bakılan yüzey: yerse üstüne, duvarsa önüne
    const c = this.bekleyen, e = cer.getHitTestResults(this.bakis)[0]?.getPose(this.uzay); if (e) this.duvarEkle(e.transform); if (!e) { this.dur = 0; this.ariyor = (this.ariyor || 0) + dt; return; }
    const p = new T.Vector3().copy(e.transform.position), n = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion().copy(e.transform.orientation)); let yer = null;
    if (n.y > .8) { yer = p; this.zemin = this.zemin == null ? p.y : min(this.zemin, p.y); }
    else if (abs(n.y) < .5 && this.zemin != null) { n.y = 0; n.normalize(); yer = p.addScaledVector(n, c.S * .6 + .12); yer.y = this.zemin; }   // duvara bakılıyor: dibine
    if (!yer || yer.distanceTo(this.goz_) > 6) { this.dur = 0; return; }
    if (this.dur && yer.distanceTo(this.aday) > .25) this.dur = 0; this.aday = yer; this.dur += dt; if (this.dur > .45) { c.olcek = 1; this.koy(c, yer); }
  }
  derinlik(cer, p) {
    if (!this.derVar) return; let d; try { d = cer.getDepthInformation(p.views[0]); } catch { this.derVar = false; return; } const U = this.oda; if (!d) { U.derB.value.z = 0; return; }
    let t = U.der.value; if (t.image.width !== d.width || t.image.height !== d.height) { t.dispose(); t = U.der.value = new T.DataTexture(new Uint8Array(d.width * d.height * 2), d.width, d.height, T.RGFormat); t.minFilter = t.magFilter = T.NearestFilter; t.unpackAlignment = 1; }
    t.image.data.set(new Uint8Array(d.data, 0, d.width * d.height * 2)); t.needsUpdate = true; U.derM.value.fromArray(d.normDepthBufferFromNormView.matrix); const g = this.r.xr.getCamera().cameras[0]?.viewport; U.derB.value.set(g?.z || innerWidth, g?.w || innerHeight, d.rawValueToMeters);
  }
  yonle(dt) { // telefonun duruşu: kamera görüntüsünün baktığı yön
    const q = this.kam.quaternion, y = this.yonum; if (y) { const e = new T.Euler(y[1] * D, y[0] * D, -y[2] * D, "YXZ"), h = new T.Quaternion().setFromEuler(e).multiply(new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -y[3] * D)); q.slerp(h, min(1, dt * 14)); } else q.setFromEuler(new T.Euler(-24 * D, 0, 0));
    this.kam.updateMatrixWorld(); this.goz_.copy(this.kam.position);
  }
  duzYer() { const d = new T.Vector3(0, 0, -1).applyQuaternion(this.kam.quaternion), y = this.kam.position.y; const c = this.bekleyen; let r = d.y < -.12 ? y * hypot(d.x, d.z) / -d.y : 2.3; r = max(.9 + c.S * .5, min(3.2, r)); if (c.asil) r = max(r, 1.5 + c.en * .9); const a = atan2(d.x, d.z); return new T.Vector3(sin(a) * r, 0, cos(a) * r); }
  kapat() {
    if (!this.acik) return; this.acik = false; this.r?.setAnimationLoop(null); const o = this.xr; this.xr = null; o?.end().catch(() => {}); this.akis?.getTracks().forEach((t) => t.stop()); this.akis = null; if (this.video) this.video.srcObject = null;
    removeEventListener("deviceorientation", this.yonDinle); removeEventListener("resize", this.boyla); for (const a in this.olaylar) this.tuval.removeEventListener(a, this.olaylar[a]); this.olaylar = {}; this.tutulan = this.kaynak = this.parmak = null; this.resimde = false; this.kap.classList.remove("xr", "duz", "resimli"); this.canli?.at(); this.canli = this.bekleyen = null; this.isinlar = []; this.duvar = []; this.oda.derB.value.z = 0; this.bitti?.();
  }
}
