// Kartalın duruşu: uçarken klip kanat çırpar; konunca kanatlar eklemlerinden katlanıp gövdenin yanına yatar, bacaklar iner, pençeler kavrar.
// Kanat katlanınca iskelet tek başına yetmez (tüyler buruşur): katlı kanadın yüzeyi bir kez hesaplanır, kemikler dönerken tüyler o yüzeye yerleşir.
import * as T from "three";
const { sin, cos, abs, min, max, PI, hypot, sqrt, atan2, exp } = Math,
  D = PI / 180;
const yum = (a, b, x) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ara = (u, ...q) => {
  if (u <= q[0]) return q[1];
  for (let i = 2; i < q.length; i += 2) if (u <= q[i]) return q[i - 1] + (q[i + 1] - q[i - 1]) * yum(q[i - 2], q[i], u);
  return q.at(-1);
};
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  X = V(1, 0, 0),
  sar = (a) => atan2(sin(a), cos(a)),
  yakla = (x, y, h, dt) => x + (y - x) * (1 - exp(-h * dt)),
  dal = (x) => sin(2 * PI * x);
const al = (a, i, j) => (j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i));
// iki yön çiftini (doğrultu, sırt) birbirine götüren dönüş
const tb = [V(), V(), V(), new T.Matrix4(), new T.Matrix4()];
function taban(m, d, n) {
  const z = tb[0].copy(d).normalize(),
    x = tb[1].crossVectors(n, z).normalize(),
    y = tb[2].crossVectors(z, x);
  return m.makeBasis(x, y, z);
}
const donus = (q, d0, n0, d1, n1) => {
  taban(tb[3], d0, n0).transpose();
  taban(tb[4], d1, n1).multiply(tb[3]);
  return q.setFromRotationMatrix(tb[4]);
};
// nokta kümesini öbürüne en iyi götüren dönüş
function uydur(A, B, w) {
  const a = V(),
    b = V(),
    q = new T.Quaternion(),
    o = V(),
    r = V(),
    t = V();
  let s = 0;
  A.forEach((p, i) => (a.addScaledVector(p, w[i]), b.addScaledVector(B[i], w[i]), (s += w[i])));
  a.divideScalar(s);
  b.divideScalar(s);
  for (let n = 0; n < 60; n++) {
    o.set(0, 0, 0);
    let d = 1e-9;
    A.forEach((p, i) => {
      r.subVectors(p, a).applyQuaternion(q);
      t.subVectors(B[i], b);
      d += r.dot(t) * w[i];
      o.addScaledVector(r.cross(t), w[i]);
    });
    o.divideScalar(abs(d));
    const u = o.length();
    if (u < 1e-5) break;
    q.premultiply(new T.Quaternion().setFromAxisAngle(o.divideScalar(u), min(u, 1.2)));
  }
  return q;
}
const BY = 0.186, // konunca kalçanın ayaktan yüksekliği
  BZ = -0.055;
export class Kus {
  constructor(h) {
    this.h = h;
    const K = h.K,
      no = h.no,
      bul = (p) => K.findIndex((x) => x.name.includes(p));
    this.kon = this.konH = 0; // 0 uçar, 1 konmuş (H: istenen)
    this.kat = [0, 0]; // kanat katlanması sağ, sol
    this.katH = 0;
    this.siki = [0, 0]; // duvar yanındaysa o kanat açılmaz (sağ, sol): 1 kapalı durur
    this.sikS = [0, 0];
    this.one = this.oneS = 0; // arkası duvara gelirse kalçasını ayaklarının önüne alır
    this.bac = this.bacH = 0; // bacak: 0 kuyruk altında, 1 aşağıda
    this.egim = 0; // uçarken gövdenin dikilmesi (iniş freni)
    this.dik = 52; // konmuş gövdenin eğimi (derece)
    this.dikS = 52;
    this.kavra = 1; // 1 dal gibi kavrar, 0 düz yere basar
    this.kavS = 1;
    this.kenar = null; // ince bir kenarda duruyorsa kenarın baktığı yön: ayaklar kenar çizgisine basar
    this.havK = 0; // küçük sıçrayışta 1: ayaklar kenardan ayrılmıştır
    this.t = 0;
    this.leg = bul("Pelvis");
    this.ust = K.map((x) => (no.has(x.parent) ? no.get(x.parent) : -1));
    // başvuru duruşu: kanat açık süzülüş
    const a0 = h.ana.time;
    h.ana.time = h.suzT;
    h.mx.update(0);
    K[0].parent.updateMatrixWorld(true);
    h.kemikle();
    this.M0 = h.M.map((m) => m.clone());
    this.p0 = h.M.map((m) => V().setFromMatrixPosition(m));
    h.ana.time = a0;
    // kanatların en yukarıda olduğu an: gerinme ve kalkış oradan başlar
    const ucu = K.findIndex((x) => x.name.startsWith("Bone08"));
    let en = -9;
    for (let i = 0; i < 100; i++) {
      h.ana.time = i / 60;
      h.mx.update(0);
      K[0].parent.updateMatrixWorld(true);
      const y = V().setFromMatrixPosition(K[ucu].matrixWorld).applyMatrix4(h.N).y;
      if (y > en) ((en = y), (this.yukT = i / 60));
    }
    h.ana.time = a0;
    h.mx.update(0);
    this.kanatKur();
    this.ayak = ["L", "R"].map((s, i) => {
      const b = (n) => K.findIndex((x) => x.name.startsWith(`Bip01_${s}_${n}_`)),
        e = ["Thigh", "Calf", "HorseLink", "Foot"].map(b),
        par = [0, 1, 2, 3].map((n) => [b("Toe" + n), b(`Toe${n}1`), b(`Toe${n}2`), b(`Toe${n}Nub`)]),
        q = e.concat(par.flat()).map(() => new T.Quaternion());
      return { e, par, q, s: i ? -1 : 1, x: 0, z: 0, y: 0, kalk: 0, yw: 0, hz: 0, u: 1, k0: [0, 0, 0] };
    });
    this.adimSay = 0;
    this.yasak = 0;
    this.hip = V();
    this.don = new T.Quaternion();
  }
  /* -- katlı kanat yüzeyi -- */
  kanatKur() {
    const h = this.h,
      g = (this.g = h.ag[0]),
      G = g.geometry,
      sk = g.skeleton,
      P = G.attributes.position,
      N = G.attributes.normal,
      J = G.attributes.skinIndex,
      W = G.attributes.skinWeight,
      n = P.count,
      K = h.K,
      M0 = this.M0;
    const tur = K.map((x) => (/Bone(05|06|07|08|09|1\d|2[01])/.test(x.name) ? (/mirr/.test(x.name) ? 2 : 1) : /Bone0[34]|Tail/.test(x.name) ? 3 : 0)); // 1 sağ kanat, 2 sol kanat, 3 kuyruk
    const J1 = new Uint16Array(n * 4),
      W1 = new Float32Array(n * 4),
      P1 = new Float32Array(n * 3),
      N1 = new Float32Array(n * 3),
      m = new T.Matrix4(),
      v = V(),
      L = (this.L = []);
    const sab = sk.kn.indexOf(K.findIndex((x) => x.name.includes("Spine")));
    this.sab = sab;
    for (let i = 0; i < n; i++) {
      const I = [],
        w = [];
      let en = 0,
        eb = 0,
        c = 0;
      for (let j = 0; j < 4; j++) {
        const q = al(W, i, j);
        J1[i * 4 + j] = al(J, i, j);
        W1[i * 4 + j] = q;
        if (q < 1e-4) continue;
        const b = al(J, i, j);
        I.push(b);
        w.push(q);
        if (tur[sk.kn[b]]) c += q;
        if (q > en) ((en = q), (eb = sk.kn[b]));
      }
      const p = V().fromBufferAttribute(P, i),
        nr = V().fromBufferAttribute(N, i),
        r = V(),
        rn = V();
      p.toArray(P1, i * 3);
      nr.toArray(N1, i * 3);
      I.forEach((b, j) => {
        m.multiplyMatrices(M0[sk.kn[b]], sk.boneInverses[b]);
        r.addScaledVector(v.copy(p).applyMatrix4(m), w[j]);
        rn.addScaledVector(v.copy(nr).transformDirection(m), w[j]);
      });
      rn.normalize();
      const y = tur[eb];
      if (c > 0.02 && (y || c > 0.02)) {
        const t = y || (r.z < -0.2 ? 3 : r.x > 0 ? 2 : 1);
        L.push({ i, I, w, p, nr, r, rn, t, eb, c });
      } else if (eb === this.leg && abs(r.x) > 0.045 && r.z < -0.09) L.push({ i, I, w, p, nr, r, rn, t: 4, eb, c }); // kalça tüyleri: konunca içeri çekilir
    }
    // baldırın üst tüyleri kalçaya bağlanır: bacak dönünce dışarı çıkıntı yapmaz
    {
      const pe = sk.kn.indexOf(this.leg),
        A = L.map((q) => q.i),
        kanat = new Set(A);
      for (const s of ["L", "R"]) {
        const c = K.findIndex((x) => x.name.startsWith(`Bip01_${s}_Calf_`)),
          l = K.findIndex((x) => x.name.startsWith(`Bip01_${s}_HorseLink_`)),
          jc = sk.kn.indexOf(c),
          d = V().subVectors(this.p0[l], this.p0[c]).normalize();
        for (let i = 0; i < n; i++) {
          if (kanat.has(i)) continue;
          let w = 0;
          for (let j = 0; j < 4; j++) if (J1[i * 4 + j] === jc) w += W1[i * 4 + j];
          if (w < 0.5) continue;
          v.set(P1[i * 3], P1[i * 3 + 1], P1[i * 3 + 2]).applyMatrix4(m.multiplyMatrices(M0[c], sk.boneInverses[jc]));
          const u = v.sub(this.p0[c]).dot(d),
            k = yum(0.062, 0.02, u) * w;
          if (k <= 0) continue;
          J1.set([jc, pe, 0, 0], i * 4);
          W1.set([1 - k, k, 0, 0], i * 4);
        }
      }
    }
    // gövdenin kesiti (z, yarı genişlik, alt, üst): kanat bunun üstüne yatar
    const kes = [
      [-0.3, 0.05, -0.02, 0.015],
      [-0.2, 0.066, -0.055, 0.04],
      [-0.12, 0.076, -0.073, 0.074],
      [-0.06, 0.077, -0.07, 0.095],
      [0, 0.069, -0.052, 0.101],
      [0.06, 0.061, -0.031, 0.104],
      [0.12, 0.046, 0.0, 0.094],
    ];
    const kst = (z) => {
      if (z <= kes[0][0]) return kes[0];
      for (let i = 1; i < kes.length; i++)
        if (z <= kes[i][0]) return kes[i].map((x, j) => kes[i - 1][j] + (x - kes[i - 1][j]) * yum(kes[i - 1][0], kes[i][0], z));
      return kes.at(-1);
    };
    const kem = (s, a) => this.p0[K.findIndex((x) => x.name.startsWith("Bone" + a) && /mirr/.test(x.name) === (s === 2))];
    for (const s of [1, 2]) {
      const yn = s === 2 ? 1 : -1,
        b = ["06", "07", "08", "09"].map((a) => kem(s, a)),
        X_ = [0, ...b.map((p) => abs(p.x))],
        S_ = [0, abs(b[0].x)];
      for (let i = 1; i < 4; i++) S_.push(S_.at(-1) + hypot(b[i].x - b[i - 1].x, b[i].y - b[i - 1].y));
      const acik = (x) => {
          let i = 1;
          while (i < 4 && x > X_[i]) i++;
          return S_[i - 1] + ((x - X_[i - 1]) * (S_[i] - S_[i - 1])) / (X_[i] - X_[i - 1]);
        },
        Q = L.filter((q) => q.t === s);
      for (const q of Q) q.s = acik(abs(q.r.x));
      const sw = S_[3] - 0.055,
        on = (x) => {
          let e = -9;
          for (const q of Q) if (abs(q.s - x) < 0.03) e = max(e, q.r.z);
          return e;
        },
        ON = Array.from({ length: 30 }, (_, i) => on(i * 0.03)),
        onz = (x) => {
          const u = min(28, x / 0.03),
            i = Math.floor(u);
          return ON[i] + (ON[i + 1] - ON[i]) * (u - i);
        },
        zc = onz(sw) - 0.03,
        s0 = min(...Q.map((q) => q.s));
      this.olc = { s0, sw, zc, S_ };
      for (const q of Q) {
        const ds = q.s - sw,
          dz = zc - q.r.z;
        let a, l;
        if (ds <= 0) {
          a = 0.68 * ((q.s - s0) / (sw - s0)) ** 0.9;
          l = onz(q.s) - q.r.z;
        } else {
          const th = atan2(ds, dz) / D;
          a = 0.68 + 0.32 * min(1, max(0, th) / 112);
          l = hypot(ds, dz) + 0.03 * cos(min(PI / 2, th * D));
        }
        q.a = a;
        q.l = l;
        const uz = yum(0.13, 0.36, l),
          ust = q.rn.y > 0 ? 1 : 0;
        let fi = 80 - 106 * a;
        fi += (52 + (fi - 52) * 0.3 - fi) * uz;
        const z = 0.072 - 0.05 * (a - 0.42) ** 2 * 4 * 0.5 - l * (0.95 + 0.12 * a),
          k = kst(z),
          dar = yum(-0.16, -0.42, z),
          gn = k[1] * 0.93 * (1 - dar) + 0.03 * dar,
          yo = ((k[2] + k[3]) / 2) * (1 - dar) + 0.0 * dar,
          yh = ((k[3] - k[2]) / 2) * (1 - dar) + 0.026 * dar,
          kal = (ust ? 0.013 : 0.004) * (1 - 0.5 * uz) * yum(-0.004, 0.03, l) + 0.002;
        q.h = V(yn * (gn + kal) * max(0.02, cos(fi * D)), yo + (yh + kal) * sin(fi * D), z);
      }
    }
    // kuyruk kapanınca daralır, tüyler üst üste biner
    for (const q of L)
      if (q.t === 3) {
        const u = yum(-0.2, -0.36, q.r.z);
        q.h = q.r.clone();
        q.h.x = Math.sign(q.r.x) * min(abs(q.r.x) * (1 - 0.52 * u), 0.046 + 0.25 * max(0, -q.r.z - 0.29));
        q.h.y += 0.012 * u * (1 - min(1, abs(q.r.x) / 0.09));
      }
    for (const q of L)
      if (q.t === 4) {
        q.h = q.r.clone();
        q.h.x = Math.sign(q.r.x) * (0.045 + (abs(q.r.x) - 0.045) * 0.2);
      }
    // yeni yüzeyin dikleri
    const ix = G.index,
      nm = new Map(L.map((q) => [q.i, q]));
    for (const q of L) q.hn = V();
    for (let t = 0; t < ix.count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => nm.get(ix.getX(t + j)));
      if (!a || !b || !c) continue;
      const f = V().subVectors(b.h, a.h).cross(V().subVectors(c.h, a.h)),
        e = V().subVectors(b.r, a.r).cross(V().subVectors(c.r, a.r)),
        y = e.dot(a.rn) < 0 ? -1 : 1;
      for (const q of [a, b, c]) q.hn.addScaledVector(f, y);
    }
    const ay = new Map();
    for (const q of L) {
      const k = q.h
        .toArray()
        .map((x) => Math.round(x * 2e3))
        .join();
      ay.has(k) ? ay.get(k).push(q) : ay.set(k, [q]);
    }
    for (const Q of ay.values()) {
      const o = V();
      for (const q of Q) if (!Q.length || q.hn.dot(Q[0].hn) > 0) o.add(q.hn);
      for (const q of Q) q.ho = q.hn.dot(Q[0].hn) > 0 ? o : q.hn;
    }
    for (const q of L) {
      q.hn = q.ho.lengthSq() > 1e-16 ? q.ho.clone().normalize() : q.rn.clone();
      // katlı kanadın dışa bakan yüzü hep gövdeden dışarı bakar, parlama ve kararma olmaz
      if (q.t < 3) {
        const d = V(q.h.x, q.h.y * 0.9, 0).normalize();
        if (q.rn.y > 0) q.hn.lerp(d, q.hn.dot(d) < 0.3 ? 0.9 : 0.55).normalize();
      }
    }
    // kemiklerin katlı dönüşü: taşıdığı tüylerin eski ve yeni yerinden
    this.kem = [];
    const Lr = (i) => tur[i] === 1 || tur[i] === 2;
    const Qf = new Map();
    K.forEach((x, i) => {
      if (!Lr(i)) return;
      const Q = L.filter((q) => q.eb === i && q.t < 3);
      let r = Qf.get(this.ust[i]) || new T.Quaternion();
      if (Q.length > 12)
        r = uydur(
          Q.map((q) => q.r),
          Q.map((q) => q.h),
          Q.map(() => 1),
        );
      Qf.set(i, r);
      this.kem.push({ i, u: this.ust[i], y: tur[i] - 1, r });
    });
    // katlı kemikler: yerel dönüş
    const q0 = (i) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(M0[i]));
    for (const e of this.kem) {
      const ku = Qf.has(e.u) ? Qf.get(e.u).clone().multiply(q0(e.u)) : q0(e.u);
      e.f = ku.invert().multiply(e.r.clone().multiply(q0(e.i)));
    }
    // düzeltme: katlı kemiklerle bulunan yer ile istenen yerin farkı, gövdenin ölçüsünde
    const M = h.M.map((q) => q.clone());
    this.kanatla(M0, M, [1, 1]);
    for (const q of L) {
      const r = V(),
        rn = V();
      q.I.forEach((b, j) => {
        m.multiplyMatrices(M[sk.kn[b]], sk.boneInverses[b]);
        r.addScaledVector(v.copy(q.p).applyMatrix4(m), q.w[j]);
        rn.addScaledVector(v.copy(q.nr).transformDirection(m), q.w[j]);
      });
      q.d = V().subVectors(q.h, r);
    }
    // çizilecek düğümler gövde kemiğine bağlanır, yerlerini biz yazarız
    for (const q of L) {
      J1.set([sab, 0, 0, 0], q.i * 4);
      W1.set([1, 0, 0, 0], q.i * 4);
    }
    G.setAttribute("position", new T.BufferAttribute(P1, 3).setUsage(T.DynamicDrawUsage));
    G.setAttribute("normal", new T.BufferAttribute(N1, 3).setUsage(T.DynamicDrawUsage));
    G.setAttribute("skinIndex", new T.BufferAttribute(J1, 4));
    G.setAttribute("skinWeight", new T.BufferAttribute(W1, 4));
  }
  // kanat kemikleri: k[y] 0 açık (klip), 1 katlı
  kanatla(M0, M, k) {
    const a = (this.w1 ||= new T.Matrix4()),
      p = (this.w2 ||= V()),
      q = (this.w3 ||= new T.Quaternion()),
      s = (this.w4 ||= V());
    for (const e of this.kem) {
      a.copy(M0[e.u]).invert().multiply(M0[e.i]).decompose(p, q, s);
      q.slerp(e.f, k[e.y]);
      M[e.i].multiplyMatrices(M[e.u], a.compose(p, q, s));
    }
  }
  /* -- her karede: kemikler klipten geldi (h.M); duruş uygulanır -- */
  uygula(dt, k) {
    const h = this.h,
      M = h.M;
    this.t += dt;
    const hz = (x, y, a) => x + max(-a * dt, min(a * dt, y - x));
    this.kon = hz(this.kon, this.konH, 3.2);
    this.bac = hz(this.bac, this.bacH, 3);
    this.kavS = yakla(this.kavS, this.kavra, 5, dt);
    this.dikS = yakla(this.dikS, this.dik, 4, dt);
    const ko = yum(0, 1, this.kon),
      ac = [min(1, max(0, k.kr)), min(1, max(0, k.kl))];
    for (let y = 0; y < 2; y++) this.kat[y] = hz(this.kat[y], this.katH, this.katH ? 2.6 : 5.5);
    // uykuda çömelir, tüylerini kabartır
    const us = h.uykuS || 0;
    k.hy2 -= 0.035 * us;
    k.kab += (0.45 + 0.12 * dal(this.t * 0.2)) * us;
    this.oneS = yakla(this.oneS, this.one, 6, dt);
    for (let y = 0; y < 2; y++) this.sikS[y] = yakla(this.sikS[y], this.siki[y], this.siki[y] > this.sikS[y] ? 9 : 5, dt);
    const f = this.kat.map((x, y) => yum(0, 1, max(x, this.sikS[y])) * (1 - ac[y] * (1 - this.sikS[y])));
    // klip duruşu saklanır, gövde kalçadan dikilir
    const C = (this.C ||= M.map((m) => m.clone()));
    M.forEach((m, i) => C[i].copy(m));
    const P = this.leg,
      hp = (this.hp ||= V()).setFromMatrixPosition(C[P]),
      egim = (this.egim * (1 - ko) + (this.dikS + k.pi) * ko) * D,
      yat = (k.yat + (this.yatis || 0) * (1 - ko)) * D;
    this.gez = yakla(this.gez || 0, this.yuru ? 1 : 0, 6, dt);
    const sal = this.gez * 5 * this.salS * D || 0;
    this.don.setFromEuler((this.eu ||= new T.Euler()).set(-egim, 0, yat - sal, "YXZ"));
    const hh = BY + (k.hy2 || 0);
    this.hip.set(
      hp.x * (1 - ko) + (k.hx + sal * 0.12) * ko,
      hp.y * (1 - ko) + ko * (hh + 0.004 * dal(this.t * 0.4) * 0.5 - 0.012 * this.gez),
      hp.z * (1 - ko) + ko * (BZ + (52 - this.dikS - k.pi) * -0.0009 + k.hz2 + this.oneS),
    );
    const R = (this.R ||= new T.Matrix4()).makeRotationFromQuaternion(this.don);
    const a = (this.w1 ||= new T.Matrix4()),
      v = (this.w2 ||= V());
    v.copy(hp).applyMatrix4(R).negate().add(this.hip);
    R.setPosition(v);
    for (const m of M) m.premultiply(R);
    // kuyruk: gövdeye göre iner kalkar
    this.dondur(
      M,
      "ku",
      ["Tail", "Bone03", "Bone04"],
      X,
      (k.kuy + this.kuyruk(ko) + (this.kuyS = yakla(this.kuyS || 0, this.kuyEk || 0, 5, dt))) * D,
    );
    this.kanatla(C, M, f);
    // baş yatay kalır
    const by = ko * (this.dikS + k.pi) + this.egim * (1 - ko);
    this.dondur(M, "by", ["Neck", "Head", "Bone01", "Bone02"], X, (by * 0.42 - 14 * ko) * D);
    this.dondur(M, "ba", ["Head", "Bone01", "Bone02"], X, (by * 0.5 - 6 * ko) * D);
    this.bacakla(C, M, dt, ko, k);
    this.f = f;
    this.konS = ko;
    this.kab = k.kab;
    this.kuyKap = ko * (1 - min(1, k.yay)) * 0.94;
  }
  // kuyruk yere ya da dala değmesin: düz zeminde kalkar
  kuyruk(ko) {
    return -ko * (this.kavS < 0.5 ? 4 : -6) * 1;
  }
  dondur(M, ad, L, eks, aci) {
    if (abs(aci) < 1e-5) return;
    const S = ((this.S ||= {})[ad] ||= this.h.K.map((x, i) => i).filter((i) => {
      const n = this.h.K[i].name;
      return L.some((a) => n.includes(a));
    }));
    const p = (this.w5 ||= V()).setFromMatrixPosition(M[S[0]]),
      m = (this.w6 ||= new T.Matrix4()),
      q = (this.w7 ||= new T.Quaternion()),
      v = (this.w8 ||= V());
    for (const i of S) if (!S.includes(this.ust[i])) p.setFromMatrixPosition(M[i]);
    m.makeRotationFromQuaternion(q.setFromAxisAngle(eks, aci));
    v.copy(p).applyMatrix4(m).negate().add(p);
    m.setPosition(v);
    for (const i of S) M[i].premultiply(m);
  }
  /* -- bacaklar: basan ayak yerinde kalır; yürürken sırayla kalkar -- */
  // a ayağının gövdeye göre basacağı yer ve yönü; ince kenarda iki ayak da kenarın üstünde kalır
  ayakYer(a, yon) {
    const o = (this.ay ||= { x: 0, z: 0, yw: 0 }),
      b = a.s * 0.047;
    o.x = b * cos(yon);
    o.z = -b * sin(yon);
    o.yw = yon;
    if (this.kenar == null) return o;
    let A = this.kenar,
      f = sar(yon - A);
    if (abs(f) > PI / 2) {
      A += PI;
      f = sar(yon - A);
    }
    // yan dururken ayaklar kenar boyunca art arda gelir
    const e = max(0.047 * cos(f), 0.036) * a.s,
      k = 1 - this.havK;
    o.x += (e * cos(A) - o.x) * k;
    o.z += (-e * sin(A) - o.z) * k;
    o.yw += (A + max(-0.75, min(0.75, f)) - yon) * k;
    return o;
  }
  bas() {
    // ayaklar gövdenin altına konur
    const h = this.h;
    for (const a of this.ayak) {
      const o = this.ayakYer(a, h.yon);
      a.x = h.pos.x + o.x;
      a.z = h.pos.z + o.z;
      a.yw = o.yw;
      a.u = 1;
      a.y = 0;
    }
  }
  adimla(dt) {
    const h = this.h,
      v = hypot(h.vx, h.vz),
      A = this.ayak;
    this.yuru = v > 0.02 || abs(h.wy) > 0.25;
    const sure = max(0.17, 0.34 - v * 0.35);
    let hav = 0;
    for (const a of A) if (a.u < 1) hav++;
    const L = A.map((a) => {
      const t = sure * 0.75,
        o = this.ayakYer(a, h.yon + h.wy * t);
      a.hx = h.pos.x + o.x + (this.kenar == null ? h.vx * t : 0);
      a.hz = h.pos.z + o.z + (this.kenar == null ? h.vz * t : 0);
      a.hw = o.yw;
      this.ayakYer(a, h.yon);
      a.hata = hypot(h.pos.x + o.x - a.x, h.pos.z + o.z - a.z) + abs(sar(o.yw - a.yw)) * 0.07;
      return a.hata;
    });
    if (hypot(A[0].x - h.pos.x, A[0].z - h.pos.z) > 0.4) this.bas();
    if (!hav) {
      const i = L[0] > L[1] ? 0 : 1;
      if (L[i] > (this.yuru ? 0.03 : 0.022)) {
        const a = A[i];
        a.u = 0;
        a.k0 = [a.x, a.z, a.yw];
        a.sure = sure;
      }
    }
    let sl = 0;
    for (const a of A)
      if (a.u < 1) {
        a.u = min(1, a.u + dt / a.sure);
        const e = yum(0.05, 0.95, a.u);
        a.x = a.k0[0] + (a.hx - a.k0[0]) * e;
        a.z = a.k0[1] + (a.hz - a.k0[1]) * e;
        a.yw = a.k0[2] + sar(a.hw - a.k0[2]) * e;
        a.y = 0.045 * sin(PI * a.u) * min(1, 0.4 + v * 4);
        sl = -a.s;
      } else a.y = 0;
    this.salS = yakla(this.salS || 0, sl, 7, dt);
  }
  bacakla(C, M, dt, ko, k) {
    const h = this.h,
      b1 = yum(0, 1, this.bac);
    if (ko > 0.5 && !this.topla) this.adimla(dt);
    else this.bas();
    if (this.topla) for (const a of this.ayak) a.y = 0.03;
    const c = cos(h.yon),
      s = sin(h.yon),
      kv = this.kavS,
      A3 = V(),
      d = V(),
      nn = V(),
      q = new T.Quaternion(),
      m = new T.Matrix4(),
      p = V(),
      p1 = V();
    this.don0 ||= new T.Quaternion();
    // ince kenarda parmaklar kenardan aşağı kıvrılır
    const kn = (this.knS = yakla(this.knS || 0, this.kenar == null ? 0 : 1, 6, dt)),
      on1 = [2 + 5 * kn, 20 + 22 * kn, 46 + 32 * kn],
      ar1 = [2 + 5 * kn, 26 + 18 * kn, 52 + 28 * kn],
      uzt = yum(26, 50, this.egim) * (1 - ko); // inerken pençeler öne uzanır
    for (const [j, a] of this.ayak.entries()) {
      const c0 = a.e.map((i) => V().setFromMatrixPosition(C[i])),
        hip = V().setFromMatrixPosition(M[a.e[0]]),
        dx = a.x - h.pos.x,
        dz = a.z - h.pos.z,
        fx = dx * c - dz * s,
        fz = dx * s + dz * c,
        yw = sar(a.yw - h.yon) * ko,
        kal = a.y + (j ? k.ar : k.al),
        ile = j ? k.arz : k.alz;
      // ayak ekleminin hedefi: konmuşken yerdeki yeri, inerken gövdenin önünde
      const hed = V(fx, 0.024 + kal, fz + ile),
        hav = V(hip.x * 1.05, hip.y - 0.2 + 0.045 * uzt, hip.z + 0.045 + 0.07 * yum(10, 45, this.egim) + 0.055 * uzt);
      hed.lerpVectors(hav, hed, ko);
      // bilekten yukarı: incik geriye yatık
      const uy = min(1, kal * 9),
        tar = V(0, cos((24 + 25 * uy) * D), -sin((24 + 25 * uy) * D)),
        l1 = c0[0].distanceTo(c0[1]),
        l2 = c0[1].distanceTo(c0[2]),
        l3 = c0[2].distanceTo(c0[3]),
        ayb = hed.clone().addScaledVector(tar, l3);
      // kalça - diz - bilek: diz öne bükülür
      let u = ayb.distanceTo(hip);
      const en = (l1 + l2) * 0.995,
        az = abs(l2 - l1) * 1.03;
      d.subVectors(ayb, hip).normalize();
      if (u > en || u < az) {
        // uzaksa bilek kalçaya yaklaşır, incik uzanır
        const w = u > en ? en : az;
        ayb.copy(hip).addScaledVector(d, w);
        u = w;
      }
      const x = (l1 * l1 - l2 * l2 + u * u) / (2 * u),
        yk = sqrt(max(0, l1 * l1 - x * x));
      nn.set(0, 0, 1).addScaledVector(d, -d.z).normalize();
      const diz = hip.clone().addScaledVector(d, x).addScaledVector(nn, yk);
      const J = [hip, diz, ayb, hed],
        o0 = V(0, -1, 0);
      const Q = a.q,
        yon1 = (i, d0, n0, d1, n1) => {
          donus(q, d0, n0, d1, n1);
          Q[i].copy(this.don).slerp(q, b1);
          return Q[i];
        };
      p.copy(hip);
      const koy = (i, kem, pc) => {
        // kemik i: klipteki yerinden (pc) p'ye, Q[i] dönüşüyle
        m.makeRotationFromQuaternion(Q[i]);
        A3.copy(pc).applyMatrix4(m).negate().add(p);
        m.setPosition(A3);
        M[kem].multiplyMatrices(m, C[kem]);
      };
      for (let i = 0; i < 3; i++) {
        d.subVectors(c0[i + 1], c0[i]);
        p1.subVectors(J[i + 1], J[i]);
        const on = V(0, 0, 1);
        yon1(i, d, i === 0 ? V(0, -1, -0.6) : o0, p1, on);
        koy(i, a.e[i], c0[i]);
        p.add(d.applyQuaternion(Q[i]));
      }
      // ayak: parmaklar yere yayılır ya da kenarı kavrar
      const T1 = a.par.map((L) => L.map((i) => V().setFromMatrixPosition(C[i])));
      const yp = V(sin(yw), 0, cos(yw)),
        sg = V(cos(yw), 0, -sin(yw)),
        ucar = min(1, uy + (1 - ko));
      d.subVectors(c0[3], c0[2]);
      yon1(3, d, o0, V(0, -0.72, 0.7), V(0, 0.7, 0.72));
      koy(3, a.e[3], c0[3]);
      const ay0 = p.clone(),
        q3 = Q[3].clone();
      a.par.forEach((L, n) => {
        const ac = [30, 0, -26, 184][n] * a.s * D,
          yo = V().addScaledVector(yp, cos(ac)).addScaledVector(sg, sin(ac)),
          kok = V().subVectors(T1[n][0], c0[3]).applyQuaternion(q3),
          kY = V(0, 0, 0).addScaledVector(yo, n === 3 ? 0.012 : 0.02);
        kY.y = -0.008;
        kY.lerp(kok, 1 - b1);
        p.copy(ay0).add(kY);
        let eg = 0;
        for (let i = 0; i < 3; i++) {
          const iX = 4 + n * 4 + i;
          eg = (n === 3 ? ar1 : on1)[i] * kv + (n === 3 ? [4, 10, 24] : [4, 6, 20])[i] * (1 - kv);
          eg += [10, 30, 48][i] * ucar * (0.7 - 0.75 * uzt);
          eg = eg * D;
          d.subVectors(T1[n][i + 1], T1[n][i]);
          p1.copy(yo).multiplyScalar(cos(eg)).setY(-sin(eg));
          nn.copy(yo).multiplyScalar(sin(eg)).setY(cos(eg));
          yon1(iX, d, n === 3 ? V(0, 1, 0) : o0, p1, nn);
          koy(iX, L[i], T1[n][i]);
          p.add(d.applyQuaternion(Q[iX]));
        }
        M[L[3]].copy(M[L[2]]);
      });
    }
  }
  /* -- kanat ve kuyruk tüyleri: önce kemiklerle, sonra katlı yüzeye -- */
  deri() {
    const h = this.h,
      M = h.M,
      sk = this.g.skeleton,
      P = this.g.geometry.attributes.position,
      N = this.g.geometry.attributes.normal,
      n = sk.kn.length,
      B = (this.B ||= sk.kn.map(() => new T.Matrix4()));
    for (let i = 0; i < n; i++) B[i].multiplyMatrices(M[sk.kn[i]], sk.boneInverses[i]);
    const gv = (this.gv ||= new T.Matrix4()).copy(this.M0[this.leg]).invert().premultiply(M[this.leg]), // gövde: başvurudan şimdiye
      ters = (this.trs ||= new T.Matrix4()).copy(B[this.sab]).invert(),
      kt = (this.kt ||= new T.Matrix4()),
      kto = (this.kto ||= new T.Matrix4()),
      ku = (this.kuI ??= h.K.findIndex((x) => x.name.includes("Tail_"))),
      kx = (this.kx ||= V()),
      r = V(),
      rn = V(),
      v = V(),
      w = V(),
      p = P.array,
      nr = N.array,
      f = this.f || [0, 0],
      kk = this.kuyKap || 0,
      kab = this.kab || 0,
      us = (this.h.uykuS || 0) > 0.05,
      t = this.t;
    kt.copy(this.M0[ku]).invert().premultiply(M[ku]);
    for (const q of this.L) {
      r.set(0, 0, 0);
      rn.set(0, 0, 0);
      for (let j = 0; j < q.I.length; j++) {
        const m = B[q.I[j]];
        r.addScaledVector(v.copy(q.p).applyMatrix4(m), q.w[j]);
        rn.addScaledVector(v.copy(q.nr).transformDirection(m), q.w[j]);
      }
      const e = q.t === 4 ? this.konS || 0 : q.t === 3 ? kk : f[q.t - 1];
      if (e > 0.001) {
        const G = q.t === 3 ? kt : gv;
        if (q.t > 2) r.lerp(v.copy(q.h).applyMatrix4(G), e);
        else {
          // yol boyunca fark azar azar eklenir; sonda tam yüzeye oturur
          const e2 = e * e * (3 - 2 * e);
          r.addScaledVector(v.copy(q.d).transformDirection(G), q.d.length() * e2);
          w.copy(q.h);
          if (kab) {
            const a = kab * (0.014 + (us ? 0 : 0.01) * sin(t * 60 + q.l * 30 + q.a * 9)) * yum(0, 0.08, q.l);
            w.addScaledVector(q.hn, q.rn.y > 0 ? a : a * 0.6);
          }
          r.lerp(w.applyMatrix4(G), yum(0.6, 1, e));
        }
        rn.normalize().lerp(v.copy(q.hn).transformDirection(G), e);
      }
      r.applyMatrix4(ters).toArray(p, q.i * 3);
      rn.transformDirection(ters).toArray(nr, q.i * 3);
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  // yavru kartalın başı ve kuyruğu koyu kahverengidir, büyüdükçe beyazlaşır. b: 0 yavru, 1 yetişkin
  yavru(b) {
    const G = this.g.geometry,
      h = this.h,
      n = G.attributes.position.count;
    if (!this.renk) {
      this.renk = new Float32Array(n * 3).fill(1);
      this.ak = new Float32Array(n);
      const sk = this.g.skeleton,
        v = V(),
        m = new T.Matrix4();
      const L = new Map(this.L.map((q) => [q.i, q]));
      for (let i = 0; i < n; i++) {
        const q = L.get(i);
        if (q) {
          this.ak[i] = q.t === 3 ? yum(-0.22, -0.3, q.r.z) : 0;
          continue;
        }
        const b0 = sk.kn[G.attributes.skinIndex.getX(i)];
        if (!/Head|Neck|Bone0[12]_/.test(h.K[b0].name)) continue;
        v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(
          m.multiplyMatrices(this.M0[b0], sk.boneInverses[G.attributes.skinIndex.getX(i)]),
        );
        // gaga dokuda ayrı bir köşededir: rengi değişmez
        const uv = G.attributes.uv,
          x = uv.getX(i) * 1024,
          y = uv.getY(i) * 1024,
          gaga = x > 222 && x < 380 && y > 100 && y < 240 && (x > 292 || y < 206 - (x - 222) * 0.25);
        this.ak[i] = gaga ? 0 : yum(0.02, 0.05, v.z);
      }
      G.setAttribute("color", new T.BufferAttribute(this.renk, 3));
      this.g.material.vertexColors = true;
      this.g.material.needsUpdate = true;
    }
    const k = 1 - yum(0.35, 0.95, b);
    for (let i = 0; i < n; i++) {
      const a = this.ak[i] * k;
      this.renk[i * 3] = 1 - a * 0.87;
      this.renk[i * 3 + 1] = 1 - a * 0.915;
      this.renk[i * 3 + 2] = 1 - a * 0.945;
    }
    G.attributes.color.needsUpdate = true;
  }
  // konmuşken gövdenin ayaktan yüksekliği
  govdeY(dik = this.dik) {
    return BY + 0.143 * sin(dik * D);
  }
  // hareketle açılmış kanat kapanmadan uçuşa geçer
  acikKal() {
    this.f?.forEach((f, y) => {
      let x = 1;
      while (x > 0 && yum(0, 1, x) > f) x -= 0.01;
      this.kat[y] = max(0, x);
    });
  }
  // konmuş duruşa hemen geçer (deneme ve odaya konmuş girerken)
  hemen(kon = 1) {
    this.kon = this.konH = kon;
    this.bac = this.bacH = kon;
    this.katH = kon;
    this.kat = [kon, kon];
    this.kavS = this.kavra;
    this.dikS = this.dik;
    this.egim = 0;
    this.bas();
  }
}
/* ---- konmuş kartalın hareketleri. pi: gövde öne(-)/dik(+), hy2: kalça iner, kr kl: kanat açılır, kab: tüy kabarır, kuy: kuyruk, yay: kuyruk açılır ----
   by bd bas bz bx: boyun ve baş (hayvan.js'teki gibi) */
export const KUS_HAREKET = {
  // kartal başını birdenbire çevirir, sonra bir süre kıpırdamadan bakar
  bak: (k, u, z, t, h) => {
    const y = h.yan,
      a = ara(u, 0, 0, 0.05, 1, 0.3, 1, 0.35, 0.35, 0.52, 0.35, 0.58, -1, 0.82, -1, 0.88, 0, 1, 0);
    k.bd += 34 * a * y;
    k.bz += 22 * a * y;
    k.bx += 9 * ara(u, 0, 0, 0.36, 0, 0.4, 1, 0.52, 1, 0.56, 0, 1, 0) * y;
  },
  // çevreyi gözler: başı kısa kısa, birdenbire döner, arada durur
  gozle: (k, u, z, t, h) => {
    const n = Math.floor(t * 1.25),
      r = (i) => (i < 0 ? 0 : dal(i * 0.377 + 0.11) * (i % 3 === 2 ? 0.25 : 1)),
      a = (r(n - 1) + (r(n) - r(n - 1)) * yum(0, 0.13, t * 1.25 - n)) * yum(1, 0.9, u) * h.yan;
    k.bd += 24 * a;
    k.bz += 13 * a;
    k.bx += 4 * dal(n * 0.29) * yum(0, 0.2, u) * yum(1, 0.9, u);
  },
  temizle: (k, u, z, t, h) => {
    // göğsünü ve kanadının üstünü gagasıyla düzeltir
    const y = h.yan,
      a = ara(u, 0, 0, 0.16, 1, 0.84, 1, 1, 0);
    k.bd += 46 * a * y;
    k.bz += 34 * a * y;
    k.by += 36 * a;
    k.bas += (34 + 7 * dal(t * 2.6)) * a;
    k.bd += 4 * dal(t * 1.3) * a;
    k.pi += 5 * a;
    k[y > 0 ? "kl" : "kr"] += 0.06 * a;
    k.kab += 0.35 * a * max(0, dal(t * 2.6));
  },
  silkin: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.3, 0.7, 0.42, 1, 0.75, 1, 1, 0),
      s = dal(t * 6);
    k.kab += a * 1.1;
    k.yat += 5 * s * yum(0.35, 0.5, u) * a;
    k.bx += 20 * dal(t * 6 - 0.15) * yum(0.35, 0.5, u) * a;
    k.kr += 0.09 * a;
    k.kl += 0.09 * a;
    k.kuy += 5 * dal(t * 8) * a;
    k.yay += 0.35 * a;
    k.by += 6 * a;
  },
  gerin: (k, u, z, t) => {
    // iki kanadını yukarı açıp gerinir
    const a = ara(u, 0, 0, 0.3, 1, 0.68, 1, 1, 0);
    k.pi -= 30 * a;
    k.kr += 0.99 * a;
    k.kl += 0.99 * a;
    k.by += 14 * a;
    k.hy2 += 0.008 * a;
    k.yay += 0.6 * a;
  },
  // bir kanadını yana ağır ağır açıp gerer, kuyruğunu yelpaze yapar; gövde ötekine yaslanır
  tekKanat: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.34, 1, 0.68, 1, 1, 0),
      y = h.yan > 0 ? 1 : -1;
    k[y > 0 ? "kl" : "kr"] += 0.97 * a;
    k.yat += 6 * a * y;
    k.pi -= 10 * a;
    k.bd -= 16 * a * y;
    k.yay += 0.7 * a;
    k.kab += 0.15 * a;
  },
  // kanatlarını yarı açık tutup havalandırır, arada hafifçe titretir
  havalandir: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.16, 1, 0.84, 1, 1, 0),
      w = 0.46 + 0.035 * dal(t * 0.45) + 0.02 * dal(t * 5) * yum(0.75, 0.95, dal(t * 0.31));
    k.kr += w * a;
    k.kl += w * a;
    k.pi -= 8 * a;
    k.yay += 0.45 * a;
    k.kab += 0.3 * a;
    k.bd += 20 * dal(Math.floor(t * 0.9) * 0.37) * a * h.yan;
  },
  seslen: (k, u, z, t, h) => {
    // başını geriye atıp seslenir
    const a = ara(u, 0, 0, 0.12, 0.5, 0.24, -0.3, 0.4, 1, 0.82, 1, 1, 0);
    k.by -= 24 * a;
    k.bas -= (28 + 9 * h.agiz) * a;
    k.pi += 5 * a;
    k.kab += 0.12 * h.agiz;
    k.kuy += 3 * h.agiz * a;
  },
  sevdir: (k, u, z, t, h) => {
    const a = ara(u, 0, 0, 0.18, 1, 0.85, 1, 1, 0);
    k.kab += 0.5 * a;
    k.by += 10 * a;
    k.bx += (14 + 5 * dal(t * 0.6)) * a * h.yan;
    k.bas += 6 * a;
    k.hy2 -= 0.018 * a;
  },
  basSalla: (k, u, z, t) => {
    // uzaklığı ölçer: başını indirip kaldırır
    k.by += 13 * dal(t * 1.3) * z;
    k.bas -= 12 * dal(t * 1.3) * z;
    k.hz2 += 0.012 * dal(t * 1.3) * z;
  },
  comel: (k, u, z) => {
    // kalkıştan önce çömelir, sonra fırlar
    const a = ara(u, 0, 0, 0.55, 1, 0.75, 0.9, 1, -0.6);
    k.hy2 -= 0.05 * a;
    k.pi -= 26 * max(0, a) + 6 * z;
    k.by -= 10 * a;
    k.kr += yum(0.3, 0.8, u);
    k.kl += yum(0.3, 0.8, u);
  },
  kanatCirp: (k, u, z, t) => {
    k.kr += z;
    k.kl += z;
    k.pi -= 12 * z;
    k.yay += 0.6 * z;
  },
  ye: (k, u, z, t, h) => {
    // ayağıyla tuttuğu balıktan küçük lokmalar koparır
    const s = t / max(u, 1e-4),
      a = yum(0, 1, t) * yum(0, 1, s - t),
      q = (t * 0.42) % 1,
      i = ara(q, 0, 0.25, 0.14, 1, 0.42, 1, 0.56, 0.72, 0.62, 0.35, 1, 0.25);
    k.pi -= 44 * a * (0.55 + 0.45 * i);
    k.hy2 -= 0.045 * a;
    k.by += 38 * a * i;
    k.bas += 34 * a * i - 6 * a * ara(q, 0, 0, 0.6, 0, 0.7, 1, 0.9, 1, 1, 0);
    k.bx += 9 * dal(t * 2.2) * a * ara(q, 0, 0, 0.18, 1, 0.4, 1, 0.5, 0, 1, 0);
    k.kuy -= 14 * a;
    if (h.kusAyak) {
      k.alz += 0.05 * a;
      k.al += 0.018 * a;
    }
  },
  ic: (k, u, z, t) => {
    // gagasını daldırır, başını kaldırıp yutar
    const s = t / max(u, 1e-4),
      a = yum(0, 0.9, t) * yum(0, 0.9, s - t),
      q = (t * 0.4) % 1,
      i = ara(q, 0, 0, 0.2, 1, 0.42, 1, 0.62, -0.35, 0.86, -0.35, 1, 0);
    k.pi -= 44 * a * max(0.3, i);
    k.hy2 -= 0.04 * a * max(0, i);
    k.by += 38 * a * i;
    k.bas += (i > 0 ? 14 : 34) * a * i;
    k.hz2 += 0.035 * a * max(0, i); // kaba doğru uzanır
    k.kuy -= 12 * a;
  },
  durt: (k, u, z, t) => {
    const a = ara(u, 0, 0, 0.35, 1, 0.55, 1, 1, 0),
      i = ara(u, 0, 0, 0.4, -0.4, 0.55, 1, 1, 0);
    k.pi -= 34 * a;
    k.hy2 -= 0.03 * a;
    k.by += 30 * a - 8 * i;
    k.bas += 20 * a - 10 * i;
    k.kuy -= 8 * a;
  },
  irkil: (k, u) => {
    const a = sin(PI * u);
    k.hy2 += 0.01 * a;
    k.by -= 10 * a;
  },
};
// dönerken ve dengede: kanatlar yarı açılır
KUS_HAREKET.denge = (k, u) => {
  const a = sin(PI * yum(0, 1, u));
  k.kr += 0.5 * a;
  k.kl += 0.5 * a;
  k.pi -= 10 * a;
  k.yay += 0.5 * a;
};
KUS_HAREKET.kokla = KUS_HAREKET.basSalla;
KUS_HAREKET.surtun = KUS_HAREKET.temizle;
KUS_HAREKET.silk = KUS_HAREKET.silkin;
KUS_HAREKET.kulak = KUS_HAREKET.bak;
KUS_HAREKET.yan = KUS_HAREKET.bak;
KUS_HAREKET.kaldir = KUS_HAREKET.basSalla;
KUS_HAREKET.zipla = KUS_HAREKET.kanatCirp;
