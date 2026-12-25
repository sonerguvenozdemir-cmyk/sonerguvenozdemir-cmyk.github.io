// Telefon kamerasında hayvan: baktığın yüzeye konar, yürür ya da uçar, kendi sesini çıkarır, dokununca huyuna göre karşılık verir.
// Telefon odayı ölçebiliyorsa (WebXR) zemin, masa ve duvar gerçek uzaklığıyla kullanılır; ölçemiyorsa kamera görüntüsü ve yön algılayıcısıyla yerleşir.
import { T, Govde, durus, H, ara, yurut, golgeMal, DERINLIK } from "./gercek.js";
const { sin, cos, abs, min, max, PI, hypot, atan2 } = Math, D = PI / 180, TAU = 2 * PI;
const yum = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dal = (x) => sin(TAU * x), sar = (a) => atan2(sin(a), cos(a)), zar = (a, b) => a + Math.random() * (b - a);
const yakla = (x, y, hiz, dt) => x + (y - x) * (1 - Math.exp(-hiz * dt));

/* ---- huylar, boylar ---- */
const say = (s) => new Set(s.split(" "));
export const KUS = say("papagan kakadu tukan boynuzgaga kukaburra marti denizpapagani dalgic guvercin serce karga kuzgun saksagan guguk agackakan baykus puhu karbaykusu kartal leylek kugu flamingo pelikan turna bulbul karatavuk kizilgerdan kirlangic muhabbet kanarya sultan bastankara alakarga yalicapkini citkusu ebabil sariasma jako ordek kaz");
const VAHSI = say("aslan kaplan kurt ayi jaguar cita sirtlan timsah yilan gergedan suaygiri fil bizon yabandomuzu kirkurdu yabankopegi vasak tilki babun porsuk mors denizaslani katilbalina boga");
const UYSAL = say("kedi kopek at esek koyun kuzu keci inek alpaka kobay domuz panda kizilpanda koala deve orangutan sempanze gibon fok penguen kralpenguen adelie yunus beluga balina ispermecet");
const BOCEK = say("ari esekarisi sinek sivrisinek"), YUZEN = say("yunus katilbalina balina beluga ispermecet"), SEKEN = say("tavsan kurbaga karakurbaga cekirge circir agustos sincap lemur");
const SURUNEN = say("yilan fok mors denizaslani timsah"), SALINAN = say("penguen kralpenguen adelie gibon mirket uluyanmaymun");
export const huy = (id) => KUS.has(id) ? "kus" : VAHSI.has(id) ? "vahsi" : UYSAL.has(id) ? "uysal" : "urkek";
const yurus = (id) => KUS.has(id) ? "uc" : BOCEK.has(id) ? "vizz" : YUZEN.has(id) ? "yuz" : SEKEN.has(id) ? "sek" : SURUNEN.has(id) ? "sur" : SALINAN.has(id) ? "salin" : "yuru";
// en uzun kenarın metresi; odaya sığmayanlar küçültülmüştür, böcekler görülsün diye büyüktür
const BOY = {};
for (const [m, l] of [[.16, "ari esekarisi sinek sivrisinek circir agustos cekirge"], [.17, "fare kurbaga karakurbaga"], [.18, "serce bulbul kizilgerdan kanarya bastankara citkusu"], [.22, "kirlangic yalicapkini ebabil muhabbet"], [.26, "karatavuk sariasma agackakan kobay kirpi"], [.32, "sultan alakarga guguk guvercin denizpapagani jako sincap"], [.4, "baykus saksagan tavsan kukaburra mirket"], [.48, "karga kakadu tukan tavuk marti ordek"], [.55, "kuzgun puhu karbaykusu horoz kedi boynuzgaga adelie dalgic rakun"], [.62, "papagan kizilpanda porsuk koala lemur tilki"], [.75, "kaz gibon uluyanmaymun susamuru kuzu hindi penguen kralpenguen"], [.8, "kartal babun vasak"], [.95, "kopek kirkurdu yabankopegi keci kugu flamingo leylek pelikan turna sempanze orangutan"], [1.05, "koyun kurt sirtlan karaca domuz emu fok denizaslani tavuskusu"], [1.15, "cita yabandomuzu alpaka panda yilan jaguar"], [1.3, "kaplan aslan ayi geyik esek rengeyigi musgeyigi timsah mors"], [1.45, "at inek zebra deve bizon suaygiri gergedan yunus beluga"], [1.6, "fil zurafa katilbalina balina ispermecet"]]) for (const id of l.split(" ")) BOY[id] = m;
const HIZ = { yuru: .62, uc: 1.15, vizz: .55, yuz: .45, sek: .7, sur: .16, salin: .2 };

/* ---- kanat: gerçek kanat fotoğrafı, omuzdan ve bilekten bükülen iki yüzey ---- */
class Kanat {
  constructor(foto, hucre, oda) {
    const NX = this.nx = 12, NY = this.ny = 4, g = this.geo = new T.BufferGeometry(), uv = [], ix = [], [u0, v0, u1, v1] = hucre;
    for (let y = 0; y < 2; y++) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) uv.push(u0 + (u1 - u0) * i / NX, v0 + (v1 - v0) * j / NY);
    const n = (NX + 1) * (NY + 1); for (let y = 0; y < 2; y++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = y * n + j * (NX + 1) + i, b = a + NX + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const mal = (sac) => new T.ShaderMaterial({ defines: { ODA: 1 }, uniforms: { foto: { value: foto }, sac: { value: sac }, ...oda }, side: T.DoubleSide, transparent: !!sac, depthWrite: !sac,
      vertexShader: "varying vec2 v;varying vec3 n;varying float uzak;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);uzak=-q.z;gl_Position=projectionMatrix*q;}",
      fragmentShader: DERINLIK + "\nuniform sampler2D foto;uniform float sac;varying vec2 v;varying vec3 n;void main(){vec4 c=texture2D(foto,v);float a=c.a*onde();if(sac<.5?a<.8:(a>=.8||a<.03))discard;vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;float l=dot(m,normalize(vec3(-.3,.9,.4)));gl_FragColor=vec4(c.rgb*(.78+.3*max(0.,l)),sac<.5?1.:a);}" });
    this.grup = new T.Group(); for (const s of [0, 1]) { const q = new T.Mesh(g, mal(s)); q.frustumCulled = false; this.grup.add(q); }
  }
  // o: omuz, yon: ileri x yönü, span/en: kanat boyu ve eni, a1: omuz açısı, a2: el açısı, ac: 0 kapalı 1 açık, kal: gövde yarı kalınlığı
  bük(o, yon, span, en, a1, a2, ac, kal, bur) {
    const P = this.geo.attributes.position.array, n = (this.nx + 1) * (this.ny + 1), L = span * (.35 + .65 * ac);
    for (let y = 0; y < 2; y++) { const s = y ? -1 : 1; let py = 0, pz = 0;
      for (let i = 0; i <= this.nx; i++) { const u = i / this.nx, f = a1 + (a2 - a1) * yum(.25, .75, u); if (i) { py += sin(f) * L / this.nx; pz += cos(f) * L / this.nx; }
        const geri = (yum(.35, 1, u) * .16 + (1 - ac) * u * .9) * span;
        for (let j = 0; j <= this.ny; j++) { const c = j / this.ny - .3, q = (y * n + j * (this.nx + 1) + i) * 3; P[q] = o[0] - yon * (c * en + geri); P[q + 1] = o[1] + py - bur * c * en * (.3 + .7 * u); P[q + 2] = o[2] + s * (kal + pz); } } }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

/* ---- canlı: kendi kararıyla gezen hayvan ---- */
export class Canli {
  constructor(h, m, foto, oda, kanat, cevre) {
    Object.assign(this, { h, m, foto, cevre, id: h.id, tur: yurus(h.id), huy: huy(h.id), a: m.a });
    const g = this.govde = new Govde(oda); this.kok = new T.Group(); this.ic = new T.Group(); this.ic.add(g.grup); this.kok.add(this.ic);
    this.golge = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), golgeMal(oda)); this.golge.renderOrder = -1;
    this.boy = BOY[h.id] || .5; this.olcek = 1; this.pos = new T.Vector3(); this.yon = 0; this.yuk = 0; this.v = 0; this.vy = 0; this.t = 0; this.faz = Math.random(); this.yw = 0; this.gor = 0;
    this.har = null; this.hu = 0; this.agiz = 0; this.kirp = 0; this.goz = 0; this.ucus = 0; this.kan = 0; this.cirpis = 0; this.guc = 1; this.yat = 0; this.dal = 0; this.dokunus = 0;
    this.f = m.f; this.don0 = this.f ? -this.f * (m.a.yon ?? 90) * D : 0;
    // yere konunca kuyruk zemine girmesin: ayağın çevresinde gereken kadar eğilir
    this.ayakY = 0; this.egri = 0;
    if (this.tur === "uc") { const A = m.ayak, ek = m.a.kn || {}; if (ek.ay != null) { this.ayakY = (1 - ek.ay / 100) * m.Y; this.ayakX = ((ek.ax ?? 50) / 100 - .5) * m.W; let e = 0; const { R, n } = m; for (let i = 0; i < n; i++) if (m.geo.index && m.dolu[i]) { const x = (R[i * 3] - this.ayakX) * -this.f, y = R[i * 3 + 1] - this.ayakY; if (x > .08 && y < 0) e = max(e, atan2(-y, x)); } this.egri = min(e, 42 * D); } else if (A.length) this.ayakX = A[0][0]; }
    if (this.tur === "uc" && kanat && m.a.kn) { this.kn = m.a.kn; this.kanat = new Kanat(kanat.foto, kanat.hucre(this.kn.t ?? h.id), oda); this.ic.add(this.kanat.grup); }
    this.is = null; this.kosul = null;
  }
  get S() { return this.boy * this.olcek; }
  basla(gen) { this.is = gen; this.kosul = null; this.har = null; }
  /* -- küçük işler: her biri bitene kadar sürer -- */
  *bekle(s) { const e = this.t + s; yield () => this.t >= e; }
  *oyna(har, s = 1.8, tek = true) { this.har = har; this.hs = s; this.hu = 0; const e = this.t + s; yield () => this.t >= e; if (tek) this.har = null; }
  *ot(har = "kaldir") { const s = this.cevre.cal(this); this.har = har; this.hs = max(1.7, min(s, 3.4)); this.hu = 0; const e = this.t + max(1.2, min(s, 5)); let d = this.t + this.hs; yield () => { if (this.t > d && this.t < e - .4) { this.hu = 0; d = this.t + this.hs; } return this.t >= e; }; this.har = null; }
  *don(yon, hiz = 2.4) { let g = 0; yield (dt) => { const f = sar(yon - this.yon); this.yon += Math.sign(f) * min(abs(f), hiz * dt * min(1, .25 + abs(f))); g += dt; this.kipir = min(1, abs(f) * 3); return abs(f) < .04 || g > 4; }; this.kipir = 0; }
  *git(x, z, kat = 1, son = .05) {
    const hiz = HIZ[this.tur] * Math.sqrt(this.S / .6) * kat; let g = 0;
    yield (dt) => {
      const dx = x - this.pos.x, dz = z - this.pos.z, u = hypot(dx, dz), hedef = atan2(dx, dz), f = sar(hedef - this.yon); g += dt;
      const don = 2.6 * kat ** .5 / max(.5, Math.sqrt(this.S)); this.yon += Math.sign(f) * min(abs(f), don * dt * min(1, .3 + abs(f) * 1.5)); this.yat = yakla(this.yat, -f * .12, 4, dt);
      const v = hiz * max(.12, cos(min(PI / 2, abs(f)))) * min(1, .25 + u / max(.05, this.S * .5)); this.v = yakla(this.v, v, 5, dt); return u < son + this.S * .06 || g > 9;
    };
    this.v = 0; this.yat = 0;
  }
  // havada bir noktaya yumuşak yol alır
  *uc(x, y, z, kat = 1, son = .16) {
    const hiz = HIZ[this.tur] * Math.sqrt(max(.25, this.S) / .4) * kat; let g = 0;
    yield (dt) => {
      if (this.cevre.kisit) [x, z] = this.cevre.kisit(this, x, z);
      const dx = x - this.pos.x, dz = z - this.pos.z, u = hypot(dx, dz), f = sar(atan2(dx, dz) - this.yon), dy = y - this.yuk; g += dt;
      const don = this.tur === "vizz" ? 5 : 2.7; const w = Math.sign(f) * min(abs(f), don * min(1, .25 + abs(f))); this.yon += w * dt; this.yat = yakla(this.yat, -w * .3, 3.2, dt);
      this.v = yakla(this.v, hiz * (.65 + .35 * cos(min(PI / 2, abs(f)))), 2.4, dt); this.vy = yakla(this.vy, max(-.75, min(.8, dy * 1.6)), 3, dt); this.yuk = max(.02, this.yuk + this.vy * dt); this.dal = yakla(this.dal, atan2(this.vy, max(.3, this.v)) * .75, 4, dt);
      this.guc = yakla(this.guc, this.vy > .06 ? 1 : this.vy < -.16 ? .3 : .3 + .6 * yum(-.1, .35, dal(this.t * .31 + this.faz)), 3, dt); return u < son + .05 || g > 6;
    };
  }
  *kalk() { this.cevre.tara?.(this); if (this.ucus) return; if (this.tur === "uc") { this.har = null; const e = this.t + .22; yield () => { this.comel = yum(0, .22, .22 - (e - this.t)); return this.t >= e; }; this.comel = 0; } this.ucus = 1; this.vy = .9; this.v = .35; }
  *kon(x, z) { // alçalır, gövdesini diker, kanatla frenler, basar
    yield* this.uc(x - sin(this.yon) * .1, max(.3, this.S * .8), z - cos(this.yon) * .1, .8, .3); let g = 0; const y0 = this.yuk;
    yield (dt) => { g += dt; const u = min(1, g / .9); const dx = x - this.pos.x, dz = z - this.pos.z; this.v = 0; this.pos.x += dx * min(1, dt * 3.5); this.pos.z += dz * min(1, dt * 3.5); this.yuk = y0 * (1 - yum(0, 1, u)); this.guc = 1; this.fren = sin(PI * min(1, u * 1.05)); this.dal = yakla(this.dal, 0, 5, dt); this.yat = yakla(this.yat, 0, 5, dt); return u >= 1; };
    this.ucus = 0; this.fren = 0; this.yuk = 0; this.vy = this.v = 0; const e = this.t + .2; yield () => { this.comel = sin(PI * min(1, 1 - (e - this.t) / .2)); return this.t >= e; }; this.comel = 0;
  }
  bakis() { const k = this.cevre.goz(); return atan2(k.x - this.pos.x, k.z - this.pos.z); }
  sakin() { const L = (this.a.hr || "bak").split(" ").filter((x) => !/yuru|sek|don|ucus|suzul|sicra|vizz/.test(x)); return L[Math.floor(Math.random() * L.length)] || "bak"; }
  /* -- gelince: kuş uçar, yürüyen biraz yürür; sonra kendi sesini çıkarır -- */
  *gel() {
    const y = this.yer = this.pos.clone(), b = this.bakis(), S = this.S;
    if (this.tur === "uc") {
      this.cevre.tara?.(this); const s = Math.random() < .5 ? -1 : 1, d = b + s * 1.9; this.ucus = this.kan = 1; this.yuk = 1; this.pos.set(y.x + sin(d) * 1.1, y.y, y.z + cos(d) * 1.1); this.yon = d + PI + s * .3; this.v = 1;
      yield* this.tur_(1, s); yield* this.kon(y.x, y.z); yield* this.don(b + s * 1.15, 4); yield* this.ot();
    } else if (this.tur === "vizz" || this.tur === "yuz") { this.cevre.tara?.(this); this.ucus = 1; this.yuk = this.havada(); yield* this.gez(3); yield* this.ot(this.tur === "yuz" ? "yuz" : "vizz"); }
    else { // bakılan yere yürüyerek gelir: birkaç adım geriden başlar
      const sag = Math.random() < .5 ? 1 : -1, geri = this.f ? [b + sag * PI / 2, b - sag * PI / 2, b + sag * 2.2, b - sag * 2.2] : [b + PI, b + PI + .5, b + PI - .5], q = yield* this.cevre.yokla(this, geri, min(1.15, .5 + S * .6));
      this.gor = 0; if (q.bos > .12) { this.pos.set(y.x + sin(q.yon) * q.bos, y.y, y.z + cos(q.yon) * q.bos); this.yon = q.yon + PI; yield* this.git(y.x, y.z); } if (this.f) yield* this.don(this.yon + sar(this.bakis() - this.yon) * .3, 1.4); yield* this.ot();
    }
    yield* this.yasa();
  }
  havada() { return this.tur === "yuz" ? .25 + this.S * .15 : .45; }
  *tur_(kac, s = 1) { // odada bir iki tur atar; uçarken de seslenir
    const y = this.yer, r = min(1.15, .55 + this.S), b0 = atan2(this.pos.x - y.x, this.pos.z - y.z); const n = 5 * kac;
    for (let i = 1; i <= n; i++) { const a = b0 + s * i * TAU / 5; if (i === 3) this.cevre.cal(this); yield* this.uc(y.x + sin(a) * r, .6 + .45 * (.5 + .5 * sin(i * 1.7)) + this.S * .3, y.z + cos(a) * r); }
  }
  *gez(n) { const y = this.yer; for (let i = 0; i < n; i++) { const a = zar(0, TAU), r = zar(.2, .55) + this.S * .3; yield* this.uc(y.x + sin(a) * r, this.havada() + zar(-.1, .25), y.z + cos(a) * r, .8, .12); } }
  *yuruyus(kat = 1, yol = null) { // odada boş olan yana doğru yürür
    const y = this.yer, u = hypot(y.x - this.pos.x, y.z - this.pos.z); if (yol == null && u > .3) { yield* this.git(y.x, y.z, kat); if (this.f) yield* this.don(this.yon + sar(this.bakis() - this.yon) * .3, 1.4); return; }
    const b = this.bakis(), S = this.S, ist = yol ?? min(1, .4 + S * .6), on = !this.f, L = on ? [b, b + .5, b - .5] : [b + PI / 2, b - PI / 2, b + 2.1, b - 2.1, b + 1, b - 1]; if (!on && Math.random() < .5) L.unshift(L.splice(1, 1)[0]);
    const { yon, bos } = yield* this.cevre.yokla(this, L, ist);
    if (bos < .12) { yield* this.don(L[0], 1.6); return; }
    yield* this.git(this.pos.x + sin(yon) * bos, this.pos.z + cos(yon) * bos, kat);
    if (!on) yield* this.don(this.yon + sar(this.bakis() - this.yon) * .3, 1.4);
  }
  *yasa() { for (;;) { // kendi haline bırakılınca: bakınır, arada gezer, arada seslenir
    yield* this.bekle(zar(.5, 1.4)); yield* this.oyna(this.sakin(), zar(1.6, 2.4)); yield* this.bekle(zar(.6, 1.8));
    if (this.tur === "uc") { if (Math.random() < .5) { yield* this.kalk(); yield* this.tur_(1, Math.random() < .5 ? 1 : -1); yield* this.kon(this.yer.x, this.yer.z); yield* this.don(this.bakis() + (Math.random() < .5 ? 1.1 : -1.1), 4); } }
    else if (this.ucus) yield* this.gez(3); else yield* this.yuruyus();
    yield* this.ot(this.tur === "yuz" ? "yuz" : this.tur === "vizz" ? "vizz" : undefined);
  } }
  /* -- dokununca: huyuna göre üç ayrı karşılık -- */
  dokun() { const n = this.dokunus++ % 3; this.kipir = this.comel = this.fren = this.goz = 0; this.yat = 0; if (!this.ucus) this.v = 0; this.basla(this.karsilik(n)); return n; }
  gitYeni(p) { this.yer = p.clone(); if (this.tur !== "uc" && !this.ucus) this.pos.y = p.y; const s = this; this.basla((function* () { if (s.tur === "uc") { yield* s.kalk(); yield* s.uc((s.pos.x + p.x) / 2, .8, (s.pos.z + p.z) / 2); s.pos.y = p.y; yield* s.kon(p.x, p.z); yield* s.don(s.bakis() + 1.1, 4); } else if (s.ucus) yield* s.uc(p.x, s.havada(), p.z); else yield* s.git(p.x, p.z, 1.15); yield* s.ot(); yield* s.yasa(); })()); }
  *karsilik(n) {
    const b = this.bakis(), S = this.S; this.kirpIste = 0;
    if (this.tur === "uc") { // kuş: havalanır
      const y = this.yer; if (n === 0) { this.cevre.cal(this); yield* this.kalk(); yield* this.tur_(1, 1); }
      else if (n === 1) { yield* this.kalk(); this.cevre.cal(this); const k = this.cevre.goz(); yield* this.uc(y.x + (k.x - y.x) * .45, 1, y.z + (k.z - y.z) * .45, 1.2); yield* this.uc(y.x + sin(b + 2) * 1, 1.35, y.z + cos(b + 2) * 1, 1.25); yield* this.uc(y.x + sin(b + PI) * 1.1, .9, y.z + cos(b + PI) * 1.1); }
      else { if (!this.ucus) yield* this.oyna("kabar", .9); yield* this.kalk(); this.cevre.cal(this); const a = b + PI + zar(-.7, .7); yield* this.uc(y.x + sin(a) * .7, 1.25, y.z + cos(a) * .7, 1.35); const yeni = yield* this.cevre.yokla(this, [a, a + .8, a - .8], 1); y.x += sin(yeni.yon) * yeni.bos * .6; y.z += cos(yeni.yon) * yeni.bos * .6; }
      yield* this.kon(y.x, y.z); yield* this.don(this.bakis() + 1.1, 4); yield* this.oyna("tik", 1.6);
    } else if (this.huy === "urkek") { // ürkek: irkilir, kaçar, uzaktan bakar, sonra yavaşça döner
      const ev = this.pos.clone(), u = this.ucus; this.cevre.cal(this);
      const kac = n === 0 ? [[b + PI, 1.25]] : n === 1 ? [[b + PI / 2, .7], [b + PI + .7, .8]] : [[b - PI / 2, .6], [b + PI, .6], [b - PI / 2 - .5, .6]];
      if (u) { for (const [a, r] of kac) yield* this.uc(this.pos.x + sin(a) * r, this.havada() + zar(.1, .5), this.pos.z + cos(a) * r, 2.6); yield* this.bekle(.8); yield* this.gez(2); }
      else { yield* this.oyna("irkil", .32); for (const [a, r] of kac) { const q = yield* this.cevre.yokla(this, [a, a + .5, a - .5], r + S * .3); if (q.bos > .1) yield* this.git(this.pos.x + sin(q.yon) * q.bos, this.pos.z + cos(q.yon) * q.bos, 2.6, .1); } yield* this.don(this.yon + sar(this.bakis() - this.yon) * .75, 3.5); yield* this.oyna("bak", 2.2); yield* this.bekle(.6); yield* this.git(ev.x, ev.z, .8); yield* this.oyna("kulak", 1.6); }
    } else if (this.huy === "vahsi") { // vahşi: döner, dikilir, seslenir
      const o = this.f ? b + (sar(this.yon - b) > 0 ? .75 : -.75) : b;
      if (this.ucus) { yield* this.uc(this.pos.x + sin(b) * .3, this.havada() + .2, this.pos.z + cos(b) * .3, 1.8); this.cevre.cal(this); yield* this.gez(2); }
      else if (n === 0) { yield* this.don(o, 4); yield* this.ot("kukre"); }
      else if (n === 1) { yield* this.don(o, 4); this.cevre.cal(this); yield* this.atil(b, .22 + S * .16); yield* this.oyna("silk", 1.5); }
      else { yield* this.oyna("sin", 1.1); yield* this.don(o, 2); yield* this.yuruyus(1.25, .5 + S * .4); yield* this.don(this.f ? this.bakis() + (sar(this.yon - this.bakis()) > 0 ? .75 : -.75) : this.bakis(), 3); yield* this.ot("kukre"); }
    } else { // uysal: gelir, başını uzatır, gözünü kısar
      const o = this.f ? b + (sar(this.yon - b) > 0 ? .6 : -.6) : b, k = this.cevre.goz();
      if (this.ucus) { yield* this.uc(this.pos.x + sin(b) * .35, this.havada() + .15, this.pos.z + cos(b) * .35, 1.3); this.cevre.cal(this); yield* this.oyna(n === 1 ? "yuvar" : n === 2 ? "sicra" : "yuz", 2.4); yield* this.gez(1); }
      else if (n === 0) { const uzak = hypot(k.x - this.pos.x, k.z - this.pos.z), r = min(.7, max(0, uzak - .55 - S * .6)); if (r > .08) yield* this.git(this.pos.x + sin(b) * r, this.pos.z + cos(b) * r, 1.2); yield* this.don(this.f ? this.yon + sar(o - this.yon) * .8 : b, 2.5); this.cevre.cal(this); this.kirpIste = .75; yield* this.oyna("sevdir", 3); }
      else if (n === 1) { yield* this.don(o, 2.4); this.kirpIste = .9; this.cevre.cal(this); yield* this.oyna("surtun", 3.2); }
      else { yield* this.don(o, 3); this.cevre.cal(this); yield* this.oyna("sevin", 1.9); this.kirpIste = .6; yield* this.oyna("sevdir", 2); }
      this.kirpIste = 0;
    }
    yield* this.bekle(.5); if (this.huy === "uysal" || this.huy === "vahsi") yield* this.oyna(this.sakin(), 1.8); yield* this.yasa();
  }
  *atil(b, r) { let g = 0; const x = this.pos.x, z = this.pos.z; this.har = "atil"; this.hs = 1; this.hu = 0; yield (dt) => { g += dt; const q = r * ara(g, 0, 0, .12, -.12, .34, 1, .62, 1, 1, .35); this.pos.x = x + sin(b) * q; this.pos.z = z + cos(b) * q; return g > 1; }; this.har = null; }

  /* -- her karede -- */
  guncelle(dt) {
    this.t += dt; if (this.v || this.ucus || this.gor > 0 || this.t > 1) this.gor = min(1, this.gor + dt * 2.2);
    let g = 0; while (this.is && g++ < 6) { if (this.kosul) { if (!this.kosul(dt)) break; this.kosul = null; dt = 0; } const r = this.is.next(); if (r.done) { this.is = null; break; } this.kosul = r.value; }
    dt = max(dt, 0); return this;
  }
  yurut(dt) { // hareketi yere, bacağa, kanada çevirir
    const { m, S, tur } = this, k = m.k, f = this.f; this.pos.x += sin(this.yon) * this.v * dt; this.pos.z += cos(this.yon) * this.v * dt;
    if (this.har) this.hu = min(1, this.hu + dt / this.hs);
    const A = 15, bacak = .45 * S * m.Y, w = !this.ucus && (this.v > .01 || this.kipir) ? 1 : 0; this.yw = yakla(this.yw, w, 7, dt);
    this.faz += dt * (tur === "sek" ? min(3.4, .9 + this.v * 1.6) * w : tur === "sur" ? (.3 + this.v * 3.5) * (w || .1) : tur === "salin" ? (.9 + this.v * 2) * w : min(3.2, max(.5, .62 * (this.v + (this.kipir || 0) * .22) / max(.02, 2 * bacak * sin(A * D)))) * w);
    this.kan = yakla(this.kan, this.ucus, this.ucus ? 11 : 9, dt); this.cirpis += dt * (tur === "uc" ? (1.5 + .85 / max(.12, S)) * (.75 + .35 * this.guc) : 0);
    // göz: ara sıra kırpar, sevilince kısar
    if (!(this.t < this.kSon)) { this.kBas = this.t + zar(1.2, 4); this.kSon = this.kBas + .18; } const kx = (this.t - this.kBas) / .18; this.goz = yakla(this.goz, this.kirpIste || 0, 5, dt);
    this.agiz += (this.cevre.agiz(this) - this.agiz) * min(1, dt * 16);
    const faz = this.faz, yw = this.yw, kc = this.kan;
    const poz = (k, f, t) => {
      if (yw > .02) {
        if (tur === "yuru") yurut(k, f, faz, A * yw * min(1.35, .8 + this.v * .5), yw);
        else if (tur === "sek") { const v = faz % 1, y = f || 1, c = v < .24 ? sin(PI * v / .24) : 0, h = v > .2 && v < .85 ? sin(PI * (v - .2) / .65) : 0; k("kok").ty += h * .16 * yw; k("kok").sy -= c * .05 * yw; k("kok").rz += y * (v < .52 ? 1 : -1) * h * 6 * D * yw; for (const b of ["b1", "b2"]) k(b).rz += y * h * 14 * D * yw; for (const b of ["b3", "b4"]) k(b).rz -= y * h * 16 * D * yw; k("kulak1").rz -= y * h * 8 * D * yw; k("kulak2").rz -= y * h * 8 * D * yw; }
        else if (tur === "salin") { k("kok").rz += dal(faz) * 5 * D * yw; k("kok").ty += abs(dal(faz)) * .012 * yw; k("kok").ry += dal(faz + .25) * 7 * D * yw; k("bas").rz -= dal(faz) * 4 * D * yw; k("kanat1").rz += dal(faz) * 5 * D * yw; k("kanat2").rz += dal(faz) * 5 * D * yw; }
        else if (tur === "sur") { for (let i = 1; i < 7; i++) k("om" + i).rz += dal(faz - i * .15) * 7 * D * yw; for (const [b, y] of [["b1", 1], ["b4", 1], ["b2", -1], ["b3", -1]]) k(b).rz += y * dal(faz) * 9 * D * yw; k("kuyruk").rz += dal(faz - .1) * 8 * D * yw; k("kuyruk2").rz += dal(faz - .25) * 10 * D * yw; k("kanat1").rz += dal(faz) * 10 * D * yw; if (!m.a.k?.some((q) => q[0] === "om1" || q[0] === "b1")) { k("kok").ty += max(0, dal(faz)) * .02 * yw; k("kok").rz += (f || 1) * dal(faz + .2) * 2.4 * D * yw; } }
      }
      if (this.ucus && tur === "yuz") { const y = f || 1, q = t * .9; k("kuyruk").rz += y * dal(q) * 8 * D; k("kuyruk2").rz += y * dal(q - .17) * 12 * D; k("bas").rz -= y * dal(q + .2) * 2.5 * D; k("kok").ty += dal(q + .3) * .014; k("kanat1").rz += dal(q * .7) * 7 * D; }
      if (this.ucus && tur === "vizz") H.vizz(k, f, .3, 1, t), k("kok").ry = 0;
      if (this.har) (EK[this.har] || H[this.har])?.(k, f, this.hu, sin(PI * this.hu) ** .5, t);
      if (kc > .02 && tur === "uc" && this.kn) { const e = this.kn.e || 0; k("bas").rz += f * e * .55 * D * kc; if (!f) k("bas").rx = (k("bas").rx || 0) - e * .8 * D * kc; k("boyun").rz += f * (e * .15 - (this.kn.bo || 0)) * D * kc; k("bas").rz += f * (this.kn.bo || 0) * .8 * D * kc; }
      if (this.comel) { k("kok").sy -= .09 * this.comel; k("kok").ty -= .012 * this.comel; }
    };
    durus(m, poz, 0, this.t, this.agiz, true); const U = this.govde.uni; this.govde.koy(m, this.foto, max(this.goz, kx > 0 && kx < 1 ? sin(PI * kx) : 0));
    // gövde: ayak ortası köke oturur; uçarken gövde yatar, omuzdan taşınır
    const g = this.govde.grup, ic = this.ic, s = S * (.6 + .4 * yum(0, 1, this.gor)); this.kok.position.set(this.pos.x, this.pos.y + this.yuk, this.pos.z); this.kok.rotation.set(0, this.yon + this.don0, 0); this.kok.scale.setScalar(s);
    ic.position.set(0, 0, 0); ic.rotation.set(0, 0, 0);
    if (tur === "uc") {
      const e = (this.kn?.e || 0) * D, kon = this.egri * (1 - kc), don = -f * e * kc + f * this.dal * kc + f * (this.fren || 0) * 38 * D, px = this.kn ? (this.kn.o[0] / 100 - .5) * m.W : 0, py = this.kn ? (1 - this.kn.o[1] / 100) * m.Y : m.Y / 2;
      // konarken ayak, uçarken omuz çevresinde
      const ax = (this.ayakX || 0), ay = this.ayakY, qx = ax + (px - ax) * kc, qy = ay + (py - ay) * kc, r = don - f * kon; ic.rotation.set(-f * 0 + this.yat * kc * -1 * (f || 1), 0, r);
      const c = cos(r), si = sin(r); if (!f && this.kn) { const w = (e + this.dal) * kc - (this.fren || 0) * 38 * D; ic.rotation.set(w, 0, -this.yat * kc); ic.position.set(-qx, -qy * cos(w) + py * kc * .35, -qy * sin(w)); } else ic.position.set(-(qx * c - qy * si), -(qx * si + qy * c) + py * kc * .35 + dal(this.cirpis + .3) * -.035 * kc * this.guc, 0);
      const b = this.kn?.b; U.ucu.value = b && kc > .5 ? 1 : 0; if (b) U.gizle.value.set(b[0] / 100, b[1] / 100, b[2] / 100, b[3] / 100), U.egim && (U.egim.value = b[4] || 0);
      if (this.kanat) { const K = this.kanat, q = this.cirpis % 1, vur = q < .56 ? cos(PI * q / .56) : -cos(PI * (q - .56) / .44), el = q < .56 ? cos(PI * max(0, q - .08) / .56) : -cos(PI * (q - .64) / .44), G = this.guc; K.grup.visible = kc > .06; const cukur = q > .56 ? 1 - .22 * sin(PI * (q - .56) / .44) * G : 1;
        const a1 = (10 + 38 * vur * G) * D * kc + (1 - kc) * -.6, a2 = (4 + 50 * el * G - 6 * (1 - G)) * D * kc + (1 - kc) * -1.2; K.bük(f ? [px, py, m.zo] : [0, py, 0], f || 1, (this.kn.s ?? .75) * cukur, this.kn.c ?? .34, a1, a2, kc, .02 + (this.kn.k ?? .05), .12 * sin(TAU * q) * G + (this.fren || 0) * .5); K.grup.rotation.y = f ? 0 : -PI / 2; if (!f) K.grup.position.set(px, 0, 0); }
    } else if (m.a.yere) ic.rotation.x = -PI / 2 + .1, ic.position.set(0, .05, m.Y * .5); else ic.rotation.x = this.yat * (f || 1) * .5 * -1, ic.rotation.z = (tur === "yuz" ? f * this.dal * .6 : 0);
    // gölge: yerde kalır, yükseldikçe silinir
    const G = this.golge, y = this.yuk, solar = 1 - yum(0, 1.6, y) * .75, W = m.W * s, ke = this.f ? 1 : .8; G.position.set(this.pos.x, this.pos.y + .004, this.pos.z); G.rotation.y = this.kok.rotation.y; G.scale.set(W * .56 * ke * (1 + y * .25), 1, max(.16 * s, W * .24) * (1 + y * .25)); G.material.uniforms.a.value = .62 * solar * this.gor;
    return this;
  }
  // ekrandaki dokunuş hayvana mı geldi: ışın ile gövde kutusu
  degdi(o, d, pay = 1.15) { const M = this.kok.matrixWorld.clone().invert(), a = o.clone().applyMatrix4(M), b = d.clone().transformDirection(M), { W, Y } = this.m, uc = this.ucus && this.tur === "uc", r = uc ? .55 : max(W, Y) / 2 * pay, c = new T.Vector3(0, uc ? .05 : Y / 2, 0), t = c.clone().sub(a).dot(b); if (t < 0) return false; const p = a.addScaledVector(b, t).sub(c); return uc ? p.length() < r : abs(p.y) < Y / 2 * pay + .06 && hypot(p.x, p.z) < max(.3, W / 2) * pay; }
  at() { this.kok.removeFromParent(); this.golge.removeFromParent(); this.kok.traverse((q) => { q.material?.dispose?.(); }); this.golge.material.dispose(); this.golge.geometry.dispose(); this.kanat?.geo.dispose(); }
}
// yalnız kamerada görülen hareketler
const basY = (k, f, d) => { if (k.f !== undefined) f = k.f; if (f) k.rz += f * d * D; else k.rx -= d * D; };
const EK = {
  irkil: (k, f, u) => { const a = sin(PI * u); k("kok").ty += a * .05; basY(k("bas"), f, 9 * a); basY(k("boyun"), f, 6 * a); k("kulak1").rz += a * 12 * D; k("kulak2").rz -= a * 12 * D; },
  kukre: (k, f, u, z, t) => { const a = ara(u, 0, 0, .14, -.5, .3, 1, .82, 1, 1, 0); basY(k("boyun"), f, 9 * a); basY(k("bas"), f, 12 * a + sin(t * 40) * .5 * max(0, a)); k("govde").s += .035 * max(0, a); k("kok").rz += (f || 0) * 1.6 * D * a; k("kuyruk").rz += dal(u * 3) * 9 * D * z; k("kuyruk2").rz += dal(u * 3 - .17) * 12 * D * z; k("kulak1").rz += 9 * D * a; k("kulak2").rz -= 9 * D * a; },
  atil: (k, f, u) => { const a = ara(u, 0, 0, .12, -1, .32, 1, .55, .5, 1, 0), y = f || 1; k("kok").sy -= max(0, -a) * .07; k("kok").rz += -(f || 0) * a * 3 * D; k("b1").rz += y * 20 * max(0, a) * D; k("b2").rz += y * 12 * max(0, a) * D; k("b3").rz -= y * 13 * max(0, a) * D; k("b4").rz -= y * 9 * max(0, a) * D; basY(k("bas"), f, -4 * a); basY(k("boyun"), f, 3 * a); k("kuyruk").rz += dal(u * 3) * 8 * D; },
  sin: (k, f, u) => { const a = ara(u, 0, 0, .3, 1, .8, 1, 1, .4); k("kok").sy -= .07 * a; basY(k("boyun"), f, -9 * a); basY(k("bas"), f, 5 * a); k("kuyruk").rz += dal(u * 3) * 7 * D * a; k("kuyruk2").rz += dal(u * 3 - .2) * 10 * D * a; k("kulak1").rz += 8 * D * a; k("kulak2").rz -= 8 * D * a; },
  sevdir: (k, f, u) => { const a = ara(u, 0, 0, .18, 1, .85, 1, 1, 0); k("bas").rz += (9 * a + 3.5 * dal(u * 1.6) * a) * D; basY(k("bas"), f, 6 * a); basY(k("boyun"), f, 4 * a); k("kuyruk").rz += dal(u * 5) * 10 * D * a; k("kuyruk").ry += dal(u * 5) * 16 * D * a; k("kuyruk2").rz += dal(u * 5 - .16) * 13 * D * a; k("kulak1").rz += 7 * D * a; k("kulak2").rz -= 7 * D * a; k("kol1").rz += (f || 1) * 10 * a * D; },
  surtun: (k, f, u) => { const a = ara(u, 0, 0, .12, 1, .9, 1, 1, 0), s = dal(u * 2.2); k("bas").rz += s * 10 * D * a; k("boyun").rz += dal(u * 2.2 - .08) * 5 * D * a; k("bas").ry += dal(u * 2.2 + .2) * 8 * D * a; k("kok").rx += dal(u * 1.1) * 3 * D * a; k("kok").rz += s * .8 * D * a; k("kuyruk").rz += dal(u * 3) * 8 * D * a; k("kuyruk2").rz += dal(u * 3 - .16) * 12 * D * a; },
  sevin: (k, f, u, z) => { H.sek(k, f, u, z, 0); k("kuyruk").rz += dal(u * 7) * 14 * D * z; k("kuyruk").ry += dal(u * 7) * 18 * D * z; basY(k("bas"), f, 6 * z); },
};

/* ---- kamera ---- */
const BOSD = () => { const t = new T.DataTexture(new Uint8Array([0, 0]), 1, 1, T.RGFormat); t.needsUpdate = true; return t; };
export class Kamera {
  // yer: tam ekran kap; cal(h): sıradaki sesi çalar, süresini verir; agiz(h): o andaki ağız açıklığı; soz(anahtar): ekrandaki ipucu
  constructor({ kap, tuval, video, cal, agiz, soz, bitti }) {
    Object.assign(this, { kap, tuval, video, soz, bitti }); this.sesCal = cal; this.sesAgiz = agiz;
    this.oda = { der: { value: BOSD() }, derM: { value: new T.Matrix4() }, derB: { value: new T.Vector3() } };
    this.s = new T.Scene(); this.kam = new T.PerspectiveCamera(62, 1, .02, 40); this.kare = this.kare.bind(this); this.isinlar = []; this.goz_ = new T.Vector3();
  }
  static async xrVar() { try { return !!navigator.xr && await navigator.xr.isSessionSupported("immersive-ar"); } catch { return false; } }
  cizici() {
    if (this.r) return this.r; const r = this.r = new T.WebGLRenderer({ canvas: this.tuval, alpha: true, antialias: true });
    r.setClearColor(0, 0); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.sortObjects = true; r.xr.enabled = true; return r;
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
    o.addEventListener("select", (e) => { const p = e.frame.getPose(e.inputSource.targetRaySpace, this.uzay); if (p) this.dokunus(new T.Vector3().copy(p.transform.position), new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion().copy(p.transform.orientation))); });
    o.addEventListener("end", () => { this.xr = null; this.kapat(); }); this.kap.classList.add("xr"); this.soz("ara"); r.setAnimationLoop(this.kare); return "xr";
  }
  async acVideo() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("kamera yok"), { name: "NotFoundError" });
    const izin = typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission ? DeviceOrientationEvent.requestPermission().catch(() => "denied") : null;
    this.akis = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (izin) await izin;
    if (!this.acik) { this.akis.getTracks().forEach((t) => t.stop()); return "kapandi"; }
    this.video.srcObject = this.akis; await this.video.play().catch(() => {});
    this.yonum = null; this.yonDinle = (e) => { if (e.beta == null) return; this.yonum = [e.alpha || 0, e.beta, e.gamma || 0, (screen.orientation?.angle ?? window.orientation ?? 0)]; }; addEventListener("deviceorientation", this.yonDinle);
    const r = this.cizici(); this.boyla = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); this.kam.aspect = w / h; this.kam.fov = w < h ? 64 : 42; this.kam.updateProjectionMatrix(); }; this.boyla(); addEventListener("resize", this.boyla);
    this.basla = (e) => { const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2, d = new T.Vector3(x, y, .5).unproject(this.kam).sub(this.kam.position).normalize(); this.dokunus(this.kam.position.clone(), d); }; this.tuval.addEventListener("click", this.basla);
    this.kam.position.set(0, 1.35, 0); this.kap.classList.add("duz"); r.setAnimationLoop(this.kare); return "video";
  }
  getir(h, m, foto, kanat) { // hayvan hazır: bakılan yer bulununca oraya konur
    this.canli?.at(); this.canli = null; const ev = { cal: (c) => this.sesCal(c.h), agiz: (c) => this.sesAgiz(c.h), goz: () => this.goz_, yokla: (c, L, r) => this.yokla(c, L, r), kisit: (c, x, z) => { const pay = c.S * c.m.W * .5 + .2; for (const { p, n } of this.duvar || []) { const u = (x - p.x) * n.x + (z - p.z) * n.z, v = (c.pos.x - p.x) * n.x + (c.pos.z - p.z) * n.z; if (u < pay && v > -.6 && hypot(c.pos.x - p.x, c.pos.z - p.z) < 3.4) { x += n.x * (pay - u); z += n.z * (pay - u); } } return [x, z]; }, tara: (c) => { if (this.xr) for (let i = 0; i < 8; i++) this.isin(new T.Vector3(c.yer.x, c.yer.y + .8, c.yer.z), new T.Vector3(sin(i * TAU / 8), 0, cos(i * TAU / 8))); } }; this.bekleyen = new Canli(h, m, foto, this.oda, kanat, ev); this.dur = 0; if (this.xr) this.soz("ara");
  }
  koy(c, p) { c.pos.copy(p); c.yon = atan2(this.goz_.x - p.x, this.goz_.z - p.z) + (c.f ? (Math.random() < .5 ? 1.2 : -1.2) : 0); this.s.add(c.golge, c.kok); this.canli = c; this.bekleyen = null; c.basla(c.gel()); this.soz("var"); }
  dokunus(o, d) {
    const c = this.canli; if (!c || !this.acik) return; if (c.degdi(o, d)) { c.dokun(); return; }
    if (d.y > -.05) return; const t = (c.pos.y - o.y) / d.y; if (t < .2 || t > 6) return; const p = o.clone().addScaledVector(d, t); c.gitYeni(p);
  }
  /* -- odayı yoklama: telefon ölçebiliyorsa her yöne bakış yollar; duvar ve masa kenarı önceden görülür -- */
  *yokla(c, L, ist) {
    const pay = c.S * c.m.W * .5 + .06; if (!this.xr) return { yon: L[0], bos: ist };
    let iyi = { yon: L[0], bos: 0 };
    for (const y of L.slice(0, 6)) {
      const d = new T.Vector3(sin(y), 0, cos(y)), S = [this.isin(c.pos.clone().add(new T.Vector3(0, max(.08, c.S * c.m.Y * .5), 0)), d)]; const n = 3;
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
    if (this.canli) { this.canli.guncelle(dt); this.duvardan(this.canli, dt); this.canli.yurut(dt); } this.r.render(this.s, this.kam);
  }
  // görülen dik yüzeyler akılda kalır; gezen ya da uçan hayvan onlardan uzaklaşır
  duvarEkle(tr) {
    const n = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion().copy(tr.orientation)); if (abs(n.y) > .4) return; n.y = 0; n.normalize(); const p = new T.Vector3().copy(tr.position), L = this.duvar ||= [];
    const i = L.findIndex((d) => d.n.dot(n) > .94 && abs(d.p.clone().sub(p).dot(n)) < .15 && d.p.distanceTo(p) < .8); if (i >= 0) L.splice(i, 1); L.push({ p, n }); if (L.length > 24) L.shift();
  }
  duvardan(c, dt) {
    const pay = c.S * c.m.W * (c.ucus ? .5 : .3) + .05, v = new T.Vector3();
    for (const { p, n } of this.duvar || []) { v.copy(c.pos).sub(p); v.y = 0; const u = v.dot(n); if (u > pay + .5 || u < -1.2 || v.addScaledVector(n, -u).length() > 2.2) continue; if (u < pay) c.pos.addScaledVector(n, (pay - u) * min(1, dt * 7)); if (c.ucus && sin(c.yon) * n.x + cos(c.yon) * n.z < -.1) c.yon += Math.sign(sar(atan2(n.x, n.z) - c.yon)) * 2.2 * dt * yum(pay + .5, pay, u); }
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
  duzYer() { const d = new T.Vector3(0, 0, -1).applyQuaternion(this.kam.quaternion), y = this.kam.position.y; let r = d.y < -.12 ? y * hypot(d.x, d.z) / -d.y : 2.3; r = max(.9 + this.bekleyen.S * .5, min(3.2, r)); const a = atan2(d.x, d.z); return new T.Vector3(sin(a) * r, 0, cos(a) * r); }
  kapat() {
    if (!this.acik) return; this.acik = false; this.r?.setAnimationLoop(null); const o = this.xr; this.xr = null; o?.end().catch(() => {}); this.akis?.getTracks().forEach((t) => t.stop()); this.akis = null; if (this.video) this.video.srcObject = null;
    removeEventListener("deviceorientation", this.yonDinle); removeEventListener("resize", this.boyla); this.tuval.removeEventListener("click", this.basla); this.kap.classList.remove("xr", "duz"); this.canli?.at(); this.canli = this.bekleyen = null; this.isinlar = []; this.duvar = []; this.oda.derB.value.z = 0; this.bitti?.();
  }
}
