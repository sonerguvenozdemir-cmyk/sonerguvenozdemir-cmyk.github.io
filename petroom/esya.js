// Odadaki eşyalar: mama, su, ot, oyuncak, yatak. Hepsi burada three.js ile kurulur; boyları hayvana göredir (metre).
import * as T from "three";
import { GOR, losla } from "./gorunum.js";
const { sin, cos, PI, min, max, abs, floor, ceil, sqrt } = Math,
  TAU = 2 * PI;
const uret = (t) => () => (t = (t * 16807) % 2147483647) / 2147483647;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const mal = (renk, r = 0.75, ek) => new T.MeshStandardMaterial({ color: renk, roughness: r, metalness: 0, ...ek });
const ag = (g, m, x = 0, y = 0, z = 0) => {
  const a = new T.Mesh(g, m);
  a.position.set(x, y, z);
  a.castShadow = a.receiveShadow = true;
  return a;
};
const dondur = (P, n = 40) =>
  new T.LatheGeometry(
    P.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );
// aynı biçimden çok sayıda: fn(i) her birinin yerini, açısını, boyunu, rengini verir
function cok(g, m, n, fn) {
  const a = new T.InstancedMesh(g, m, n),
    q = new T.Object3D(),
    c = new T.Color();
  for (let i = 0; i < n; i++) {
    const o = fn(i);
    q.position.set(...o.p);
    q.rotation.set(...(o.r || [0, 0, 0]));
    typeof o.s === "number" ? q.scale.setScalar(o.s) : q.scale.set(...(o.s || [1, 1, 1]));
    q.updateMatrix();
    a.setMatrixAt(i, q.matrix);
    a.setColorAt(i, c.set(o.c || "#fff"));
  }
  a.castShadow = true;
  a.receiveShadow = true;
  a.frustumCulled = false;
  a.tam = n;
  return a;
}
/* -- su ve parlak eşya: odanın yansıması (tavan aydınlık, iki pencere, zemin koyu) ve dalga dokusu; ikisi de burada üretilir -- */
let ortam_ = null,
  dalgaT = null;
export function ortam() {
  if (ortam_) return ortam_;
  const w = 64,
    h = 32,
    d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = y / (h - 1), // 0 alt, 1 üst
        p = v > 0.56 && v < 0.82 && (abs(x - 14) < 5 || abs(x - 44) < 7) && x !== 14 && x !== 44,
        t = v < 0.5 ? 70 + 60 * v : 120 + 150 * (v - 0.5),
        i = (y * w + x) * 4;
      d[i] = p ? 255 : t * 1.02;
      d[i + 1] = p ? 255 : t;
      d[i + 2] = p ? 250 : t * 0.96;
      d[i + 3] = 255;
    }
  ortam_ = new T.DataTexture(d, w, h, T.RGBAFormat);
  ortam_.mapping = T.EquirectangularReflectionMapping;
  ortam_.colorSpace = T.SRGBColorSpace;
  ortam_.magFilter = ortam_.minFilter = T.LinearFilter;
  ortam_.needsUpdate = true;
  return ortam_;
}
function dalga() {
  if (dalgaT) return dalgaT;
  const n = 64,
    d = new Uint8Array(n * n * 4),
    D = [
      [1, 2, 0.5],
      [3, -1, 0.35],
      [-2, 3, 0.3],
      [4, 3, 0.18],
      [-5, 2, 0.14],
    ];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let a = 0,
        b = 0;
      D.forEach(([k, m, g], i) => {
        const c = cos(TAU * ((k * x) / n + (m * y) / n) + i * 1.7) * g;
        a += c * k * 0.3;
        b += c * m * 0.3;
      });
      const i = (y * n + x) * 4;
      d[i] = 128 + 90 * a;
      d[i + 1] = 128 + 90 * b;
      d[i + 2] = 235;
      d[i + 3] = 255;
    }
  dalgaT = new T.DataTexture(d, n, n, T.RGBAFormat);
  dalgaT.wrapS = dalgaT.wrapT = T.RepeatWrapping;
  dalgaT.magFilter = T.LinearFilter;
  dalgaT.minFilter = T.LinearMipmapLinearFilter; // küçük kapta su pul pul parlamasın
  dalgaT.generateMipmaps = true;
  dalgaT.needsUpdate = true;
  return dalgaT;
}
// su yüzeyi: hep hafifçe kıpırdar; içilince ya da içine girilince halkalar açılır. oynat(dt, şiddet, yer: su yüzeyinin kendi ekseninde)
function suYuzey(r, renk, saydam) {
  const kd = min(1, r / 0.24), // küçük kapta dalga da küçüktür: tepeden bakınca desen desen parlamaz
    m = mal(renk, 0.2 + 0.25 * (1 - kd), { transparent: true, opacity: saydam, envMap: ortam(), envMapIntensity: 0.85, normalMap: dalga().clone() });
  m.normalMap.needsUpdate = true;
  m.normalMap.repeat.set(1.6, 1.6);
  m.normalScale.setScalar(0.16 * kd * kd);
  // su: ortası koyu, kenarı açık; dibinde oynaşan ışık çizgileri; alçaktan bakınca saydamlığı azalır, yansıması artar
  const su = saydam < 1 && { suT: { value: 0 }, suR: { value: r }, suL: GOR.los };
  if (su) {
    m.envMapIntensity = 0.5 + 0.8 * kd;
    m.onBeforeCompile = (h) => {
      Object.assign(h.uniforms, su);
      h.vertexShader = "varying vec2 vSu;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSu=position.xz;");
      h.fragmentShader =
        "varying vec2 vSu;uniform float suT,suR;uniform vec3 suL;\n" +
        h.fragmentShader.replace(
          "#include <opaque_fragment>",
          `{float d=length(vSu)/suR;vec2 p=vSu*13./suR+normal.xy*.8;
float q=sin(p.x+suT*1.1+sin(p.y*.7+suT*.8))+sin(p.y*1.2-suT*.9+sin(p.x*.8-suT*.6));
outgoingLight=outgoingLight*mix(.74,1.06,d*d)+suL*vec3(.85,1.,.96)*pow(1.-abs(q)*.5,7.)*.13*(1.-.5*d);
float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
diffuseColor.a=mix(diffuseColor.a,.96,max(f,smoothstep(.93,1.,d)*.5));}
#include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => "su";
  }
  const s = ag(new T.CircleGeometry(r, 40).rotateX(-PI / 2), m),
    H = [0, 1, 2].map(() => {
      const a = new T.Mesh(
        new T.RingGeometry(0.9, 1, 36).rotateX(-PI / 2),
        new T.MeshBasicMaterial({ color: "#f4fcff", transparent: true, opacity: 0, depthWrite: false }),
      );
      a.visible = false;
      a.t = 9;
      s.add(a);
      return a;
    });
  s.castShadow = false;
  let t = 0,
    sg = 0,
    bk = 0;
  return {
    ag: s,
    oynat(dt, g = 0, yer) {
      t += dt;
      if (su) su.suT.value = t;
      sg += (g - sg) * min(1, dt * (g > sg ? 6 : 1.2));
      m.normalMap.offset.set(t * 0.035 + 0.02 * sin(t * 0.9), t * 0.022);
      m.normalScale.setScalar((0.16 * kd + 0.55 * sg) * kd);
      if ((bk -= dt) < 0 && g > 0.1 && yer) {
        bk = 0.42;
        const a = H.reduce((x, q) => (q.t > x.t ? q : x)),
          u = Math.hypot(yer.x, yer.z),
          k = u > r * 0.7 ? (r * 0.7) / u : 1;
        a.t = 0;
        a.position.set(yer.x * k, 0.002, yer.z * k);
        a.en = r - u * k;
        a.g = g;
      }
      for (const a of H) {
        if (a.t >= 1) {
          a.visible = false;
          continue;
        }
        a.t += dt / 1.1;
        a.visible = a.t < 1;
        a.scale.setScalar(max(0.004, a.en * (0.12 + 0.86 * a.t ** 0.8)));
        a.material.opacity = 0.42 * a.g * (1 - a.t) ** 1.3;
      }
    },
  };
}
const topla = (...L) => {
  const g = new T.Group();
  L = L.filter(Boolean);
  if (L.length) g.add(...L);
  return g;
};

/* ---- yiyecekler: { kok, kalan(0..1) } ---- */
const SAMAN = ["#b5a068", "#9d8650", "#c4b27e", "#8b7443", "#aa9560"],
  OT = ["#5c8240", "#6f9148", "#4b7038", "#829c55"],
  YAP = ["#4d7540", "#5f8549", "#3f6637", "#769457"];
const azalan = (a) => (k) => {
  a.count = ceil(a.tam * k);
  a.visible = k > 0.01;
};
const bicak = () => {
  const g = new T.PlaneGeometry(0.017, 1, 1, 4);
  const p = g.attributes.position;
  g.translate(0, 0.5, 0);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - y * 0.85));
    p.setZ(i, y * y * 0.28);
  }
  g.computeVertexNormals();
  return g;
};
const yaprakG = () => {
  const g = new T.PlaneGeometry(1, 1, 4, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5,
      u = p.getX(i) * 2;
    p.setXYZ(i, u * 0.27 * sin(PI * min(1, v * 0.96 + 0.04)) ** 0.8, v, abs(u) * 0.08 + v * v * -0.18);
  }
  g.computeVertexNormals();
  return g;
};
const parcali = (n, yap, R) => {
  const L = Array.from({ length: n }, (_, i) => yap(i));
  return {
    kok: topla(...L),
    kalan: (k) =>
      L.forEach((a, i) => {
        const u = min(1, max(0, k * n - i));
        a.visible = u > 0.02;
        a.scale.setScalar(max(0.01, u ** 0.4));
      }),
  };
};
const YIYECEK = {
  mama(r) {
    const z = uret(11),
      a = cok(new T.SphereGeometry(r * 0.095, 8, 6), mal("#fff", 0.9), 150, (i) => {
        const u = sqrt(z()) * 0.8,
          b = z() * TAU,
          k = i / 150;
        return {
          p: [u * cos(b) * r * (1 - k * 0.45), r * (0.12 + k * 0.34 * (1 - u * u)), u * sin(b) * r * (1 - k * 0.45)],
          r: [z() * 3, z() * 3, 0],
          s: [1, 0.62, 1],
          c: ["#8a5a33", "#9b683d", "#7a4c2b", "#a8743f"][i % 4],
        };
      });
    return { kok: topla(a), kalan: azalan(a) };
  },
  bugday(r) {
    // buğday taneleri: ince uzun, ortası çizgili görünsün diye iki tonlu
    const z = uret(41),
      a = cok(new T.SphereGeometry(r * 0.066, 7, 5), mal("#fff", 0.7), 480, (i) => {
        const u = sqrt(z()) * 0.84,
          b = z() * TAU,
          k = i / 480;
        return {
          p: [u * cos(b) * r * (1 - k * 0.4), r * (0.08 + k * 0.34 * (1 - u * u)), u * sin(b) * r * (1 - k * 0.4)],
          r: [z() * 0.7 - 0.35, z() * TAU, z() * 0.7 - 0.35],
          s: [0.62, 0.56, 1.35],
          c: ["#d6a24e", "#c48b3a", "#e0b566", "#b97c31", "#d9ab5b"][i % 5],
        };
      });
    return { kok: topla(a), kalan: azalan(a) };
  },
  saman(r) {
    const z = uret(5),
      a = cok(new T.BoxGeometry(1, 0.007, 0.01), mal("#fff", 1), 420, (i) => {
        const u = sqrt(z()),
          b = z() * TAU,
          k = i / 420;
        return {
          p: [u * cos(b) * r * (0.5 + 0.25 * k), r * (0.09 + 0.6 * k * (1 - u * 0.75)), u * sin(b) * r * (0.5 + 0.25 * k)],
          r: [z() * 0.5 - 0.25, z() * TAU, (z() * 0.7 - 0.35) * (0.35 + 0.65 * k)],
          s: [r * (0.5 + z() * 0.55) * (0.72 + 0.28 * k), r * 1.3, r * 0.7],
          c: SAMAN[i % 5],
        };
      });
    return { kok: topla(a), kalan: azalan(a) };
  },
  ot(r, h = 0.16) {
    const z = uret(8),
      a = cok(bicak(), mal("#fff", 0.8, { side: T.DoubleSide }), 760, (i) => {
        const u = sqrt(z()),
          b = z() * TAU;
        return {
          p: [u * cos(b) * r, 0.006, u * sin(b) * r],
          r: [z() * 0.5 - 0.25, z() * TAU, z() * 0.5 - 0.25],
          s: [r * 3.4, h * (0.6 + z() * 0.55) * (1.1 - u * 0.4), h],
          c: OT[i % 4],
        };
      }),
      t = ag(new T.CylinderGeometry(r * 1.02, r * 1.1, 0.02, 36), mal("#6d5236", 0.98), 0, 0.008, 0);
    return {
      kok: topla(t, a),
      kalan: (k) => {
        // yendikçe seyrekleşir; boyu ancak bitmeye yakın kısalır, ağız havada kalmaz
        a.count = ceil(760 * min(1, 0.3 + 0.75 * k));
        a.scale.y = 0.24 + 0.46 * min(1, k / 0.12) + 0.3 * k;
      },
    };
  },
  havuc(r) {
    const g = dondur(
        [
          [0.0, -0.5],
          [0.05, -0.42],
          [0.1, -0.2],
          [0.135, 0.1],
          [0.15, 0.3],
          [0.12, 0.38],
          [0, 0.4],
        ],
        18,
      ),
      l = yaprakG();
    return parcali(4, (i) => {
      const a = topla(
          ag(g, mal("#ee7a22", 0.6)),
          ...[0, 1, 2, 3, 4].map((j) => {
            const q = ag(l, mal(OT[j % 4], 0.8, { side: T.DoubleSide }), 0, 0.37, 0);
            q.scale.set(0.32, 0.42, 0.4);
            q.rotation.set(0.35 * cos(j * 1.3), j * 1.3, 0.35 * sin(j * 1.3));
            return q;
          }),
        ),
        d = topla(a);
      a.scale.setScalar(r * 0.95);
      a.rotation.set(PI / 2 - 0.12, 0, i * 0.75 - 1.1, "YXZ");
      a.rotation.y = i * 0.75 - 1.1;
      a.rotation.z = 0;
      d.position.set((i - 1.5) * r * 0.3, r * (0.2 + (i % 2) * 0.16), (i % 2) * r * 0.12);
      return d;
    });
  },
  elma(r) {
    const g = dondur(
        [
          [0, -0.34],
          [0.12, -0.37],
          [0.27, -0.3],
          [0.38, -0.08],
          [0.4, 0.1],
          [0.32, 0.28],
          [0.16, 0.34],
          [0.05, 0.29],
          [0, 0.26],
        ],
        26,
      ),
      Y = [
        [-0.3, 0, 0.1],
        [0.3, 0, 0.16],
        [0.02, 0, -0.32],
        [0.02, 0.42, 0.02],
      ];
    return parcali(4, (i) => {
      const ic = topla(
        ag(g, mal(["#c8262a", "#d23a2c", "#b81f27", "#d8452f"][i], 0.32)),
        ag(new T.CylinderGeometry(0.018, 0.026, 0.2, 6), mal("#5b3c22"), 0.01, 0.36, 0),
      );
      ic.scale.setScalar(r * 0.74);
      ic.rotation.set(0.2 * i, i, 0.15);
      const d = topla(ic);
      d.position.set(Y[i][0] * r, r * 0.3 + Y[i][1] * r, Y[i][2] * r);
      return d;
    });
  },
  marul(r) {
    const l = yaprakG(),
      z = uret(21);
    return parcali(9, (i) => {
      const b = i * 2.4,
        a = ag(l, mal(["#8cc152", "#a4cf63", "#77ad45"][i % 3], 0.7, { side: T.DoubleSide })),
        d = topla(a);
      a.scale.set(r * 1.5, r * (1.05 - i * 0.03), r * 1.2);
      a.rotation.set(-1.15 + i * 0.07, 0, 0);
      d.rotation.y = b;
      d.position.y = r * 0.1 + i * r * 0.015;
      return d;
    });
  },
  balik(r) {
    const p = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      p.push([0.2 * sin(PI * u ** 0.75) ** 0.8 * (1 - u * 0.25) + 0.001, u - 0.6]);
    }
    const g = dondur(p, 18);
    g.scale(0.5, 1, 1);
    const kuy = new T.Shape();
    kuy.moveTo(0, 0);
    kuy.quadraticCurveTo(0.1, 0.12, 0.2, 0.26);
    kuy.quadraticCurveTo(0, 0.16, -0.2, 0.26);
    kuy.quadraticCurveTo(-0.1, 0.12, 0, 0);
    const kg = new T.ShapeGeometry(kuy);
    return parcali(3, (i) => {
      const m = mal(["#8ea9bd", "#9fb7c8", "#7f9db3"][i], 0.3, { metalness: 0.25 }),
        k = ag(kg, mal("#6d8ba1", 0.5, { side: T.DoubleSide }), 0, 0.34, 0);
      k.rotation.y = PI / 2;
      const goz = [1, -1].map((s) => ag(new T.SphereGeometry(0.022, 8, 6), mal("#15181c", 0.2), s * 0.062, -0.46, 0.03)),
        a = topla(ag(g, m), k, ...goz),
        d = topla(a);
      a.scale.setScalar(r * 0.93); // kuyruğu kabın içinde kalır
      a.rotation.set(PI / 2, 0, PI / 2 + 0.1, "XYZ");
      a.rotation.order = "YXZ";
      a.rotation.set(PI / 2, i * 0.5 - 0.5, 0);
      a.rotateY(PI / 2);
      d.position.set((i - 1) * r * 0.3, r * 0.13 + (i === 1 ? r * 0.1 : 0), 0);
      return d;
    });
  },
  // ikramlar: kapta süt ve soyulmuş haşlanmış yumurta
  sut(r) {
    const y = suYuzey(r * 0.76, "#fffdf6", 1),
      a = y.ag;
    a.material.envMapIntensity = 0.15;
    a.material.roughness = 0.3;
    return {
      kok: topla(a),
      oynat: y.oynat,
      kalan: (k) => {
        a.visible = k > 0.02;
        a.position.y = r * 0.24 * k;
        a.scale.setScalar(0.82 + 0.2 * k);
      },
    };
  },
  yumurta(r) {
    const P = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * PI;
      P.push([max(0, 0.36 * sin(t) * (1 + 0.14 * cos(t))), -0.46 * cos(t)]);
    }
    const g = dondur(P, 24);
    return parcali(3, (i) => {
      const a = ag(g, mal("#fdfaf1", 0.4)),
        d = topla(a);
      a.scale.setScalar(r * 0.62);
      a.rotation.set(PI / 2 - 0.1, 0, i * 2.1 + 0.4);
      d.position.set(r * 0.33 * cos(i * 2.1), r * 0.2, r * 0.33 * sin(i * 2.1));
      return d;
    });
  },
  kemik(r) {
    const m = mal("#efe4cd", 0.55),
      k = [
        [-0.42, 0.1],
        [-0.42, -0.1],
        [0.42, 0.1],
        [0.42, -0.1],
      ].map(([x, z]) => ag(new T.SphereGeometry(0.135, 16, 12), m, x, 0, z)),
      o = ag(new T.CylinderGeometry(0.075, 0.075, 0.8, 14), m);
    o.rotation.z = PI / 2;
    const a = topla(o, ...k);
    a.scale.setScalar(r * 1.15);
    const d = topla(a);
    a.position.y = r * 0.2;
    a.rotation.y = 0.5;
    return {
      kok: d,
      kalan: (q) => {
        // kemirildikçe bir ucundan kısalır
        d.visible = q > 0.02;
        o.scale.y = 0.35 + 0.65 * q;
        o.position.x = -0.4 * (1 - o.scale.y);
        k[2].position.x = k[3].position.x = 0.42 - 0.8 * (1 - o.scale.y);
        k[2].scale.setScalar(0.55 + 0.45 * q);
        k[3].scale.setScalar(0.45 + 0.55 * q);
      },
    };
  },
  dal(r) {
    const z = uret(31),
      l = yaprakG(),
      tahta = mal("#7a5a3a", 0.9),
      D = [0, 1, 2].map((i) => {
        const c = ag(new T.CylinderGeometry(r * 0.02, r * 0.045, r * 1.7, 7), tahta, 0, r * 0.16 + i * r * 0.08, (i - 1) * r * 0.28);
        c.rotation.set(0, i * 0.5 - 0.4, PI / 2 - 0.08);
        return c;
      }),
      a = cok(l, mal("#fff", 0.75, { side: T.DoubleSide }), 90, (i) => {
        const c = D[i % 3],
          u = z() * 1.5 - 0.75;
        c.updateMatrix();
        const p = V(0, u * r, 0).applyMatrix4(c.matrix);
        return { p: p.toArray(), r: [z() * 2 - 1, z() * TAU, z() * 2 - 1], s: r * (0.42 + z() * 0.2), c: YAP[i % 4] };
      });
    return { kok: topla(...D, a), kalan: azalan(a) };
  },
};

/* ---- kap ve yemlik: yk ağzın yetiştiği yükseklik; yüksekse ayaklı olur ---- */
function kap(r, yk, renk) {
  const y = max(0, yk - r * 0.42),
    dip = min(0.02, r * 0.18), // küçük kapta dip suyun üstüne çıkmaz
    g = dondur([
      [0, dip],
      [r * 0.74, dip],
      [r * 0.8, 0.06 * r],
      [r * 0.92, r * 0.4],
      [r * 1.04, r * 0.43],
      [r * 1.05, r * 0.36],
      [r * 0.94, 0],
      [0, 0],
    ]),
    k = topla(ag(g, mal(renk, 0.55, { side: T.DoubleSide, envMap: ortam(), envMapIntensity: 0.22 }), 0, y, 0));
  k.children[0].receiveShadow = false;
  if (y > 0.03) {
    const t = mal("#a9764a", 0.8),
      t2 = mal("#94643c", 0.85),
      u = r * 0.82;
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      k.add(ag(new T.BoxGeometry(r * 0.14, y + r * 0.06, r * 0.14), t2, x * u, (y + r * 0.06) / 2, z * u));
    for (const s of [1, -1])
      k.add(
        ag(new T.BoxGeometry(u * 2, r * 0.13, r * 0.1), t, 0, y - r * 0.02, s * u),
        ag(new T.BoxGeometry(r * 0.1, r * 0.13, u * 2), t, s * u, y - r * 0.02, 0),
      );
  }
  k.ic = y + r * 0.05;
  return k;
}
export function suKabi(r, yk) {
  const k = kap(r, yk, "#8b98a0"),
    y = suYuzey(r * 0.9, "#84b4c8", 0.6),
    s = y.ag;
  s.position.y = k.ic;
  k.add(s);
  return {
    kok: k,
    r,
    suAg_: s,
    oynat: y.oynat,
    kalan: (q) => {
      s.visible = q > 0.02;
      s.position.y = k.ic + r * 0.3 * q;
      s.scale.setScalar(0.8 + 0.17 * q);
    },
  };
}
export function yemKabi(ad, r, yk, otBoy) {
  if (ad === "agac") return agac(r, yk);
  if (ad === "ot" && yk < 0.5) {
    const y = YIYECEK.ot(r * 1.35, max(0.1, otBoy ?? yk * 1.15));
    return { kok: y.kok, r: r * 1.35, kalan: y.kalan, ad };
  }
  const y = YIYECEK[ad](r * (ad === "saman" || ad === "dal" ? 0.98 : 1.14), r * 0.8),
    k = kap(r, yk, "#a9836a");
  y.kok.position.y = k.ic + r * (["mama", "bugday", "havuc", "elma", "balik", "kemik", "yumurta"].includes(ad) ? 0.12 : 0.06);
  k.add(y.kok);
  return { kok: k, r, kalan: y.kalan, ad, oynat: y.oynat };
}
function agac(r, yk) {
  // saksıda ağaççık: yapraklar ağız yüksekliğinde
  const z = uret(17),
    R = max(0.05, yk * 0.12),
    s = ag(
      dondur([
        [0, 0],
        [R * 0.6, 0],
        [R * 0.85, R * 1.05],
        [R * 0.95, R * 1.1],
        [R * 0.95, R * 1.25],
        [R * 0.8, R * 1.25],
        [R * 0.78, R * 1.05],
        [0, R * 1.05],
      ]),
      mal("#9a6650", 0.95),
    ),
    g = ag(new T.CylinderGeometry(R * 0.11, R * 0.19, yk - R * 0.8, 9), mal("#7b5b3c", 0.95), 0, R + (yk - R * 0.8) / 2, 0),
    a = cok(yaprakG(), mal("#fff", 0.7, { side: T.DoubleSide }), 460, (i) => {
      const u = z() ** 0.45,
        b = z() * TAU,
        c = z() * 2 - 1,
        q = sqrt(1 - c * c);
      return {
        p: [u * q * cos(b) * R * 1.75, yk + R * 0.1 + u * c * R * 1.6, u * q * sin(b) * R * 1.75],
        r: [z() * 3, z() * TAU, z() * 3],
        s: R * (0.5 + z() * 0.32),
        c: YAP[i % 4],
      };
    });
  return {
    kok: topla(s, g, a),
    r: R * 1.1,
    ust: R * 1.5,
    kalan: (k) => {
      a.count = ceil(460 * (0.12 + 0.88 * k));
    },
    ad: "agac",
  };
}
// hortumun ucunda tutulan bir lokma: yapraklı dal, saman tutamı, elma
export function lokma(tur, r) {
  if (tur === "elma" || tur === "havuc") {
    const k = YIYECEK[tur](r * 1.1).kok.children[0];
    k.position.set(0, -r * 0.35, 0);
    return topla(k);
  }
  if (tur === "ot") {
    // ağzın iki yanından sarkan taze ot tutamı
    const z = uret(47),
      a = cok(bicak(), mal("#fff", 0.8, { side: T.DoubleSide }), 22, (i) => {
        const y = i % 2 ? 1 : -1;
        return {
          p: [(z() - 0.5) * r * 0.5, (z() - 0.6) * r * 0.3, (z() - 0.5) * r * 0.5],
          r: [z() * 0.9 - 0.45, z() * 0.8 - 0.4, y * (1.75 + z() * 0.75)],
          s: [r * 11, r * (1.7 + z() * 0.9), r * 2],
          c: OT[i % 4],
        };
      });
    return topla(a);
  }
  const z = uret(43),
    ot = tur === "saman",
    n = ot ? 34 : 12,
    a = cok(ot ? new T.BoxGeometry(1, 0.03, 0.045) : yaprakG(), mal("#fff", 0.8, { side: T.DoubleSide }), n, (i) => ({
      p: [(z() - 0.5) * r * 0.7, (z() - 0.6) * r * 0.7, (z() - 0.5) * r * 0.7],
      r: [z() * 1.2 - 0.6, z() * TAU, z() * 1.2 - 0.6],
      s: ot ? [r * (1.6 + z()), r, r] : r * (1 + z() * 0.5),
      c: ot ? SAMAN[i % 5] : YAP[i % 4],
    }));
  return topla(a);
}
/* ---- oyuncaklar ---- */
export function top(r) {
  const g = new T.SphereGeometry(r, 48, 32),
    R = ["#b04a40", "#e4dccb", "#41708f", "#e4dccb", "#c79a45", "#e4dccb"].map((c) => new T.Color(c));
  const h = g.toNonIndexed(),
    q = h.attributes.position,
    d = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i += 3) {
    const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3,
      y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3,
      z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3,
      a = (Math.atan2(z, x) / TAU + 1) % 1,
      k = abs(y) > 0.95 * r ? R[1] : R[min(5, floor(a * 6))];
    for (let j = 0; j < 3; j++) k.toArray(d, (i + j) * 3);
  }
  h.setAttribute("color", new T.BufferAttribute(d, 3));
  const a = ag(h, mal("#fff", 0.62, { vertexColors: true, envMap: ortam(), envMapIntensity: 0.16 }));
  a.position.y = r;
  const kok = topla(a);
  return { kok, ad: "top", r, ic: a };
}
export function havuz(r) {
  const m1 = mal("#5b88a6", 0.5),
    m2 = mal("#dfe2dd", 0.5),
    t = r * 0.11,
    L = [0, 1, 2].map((i) => {
      const a = ag(new T.TorusGeometry(r, t, 14, 56).rotateX(PI / 2), i % 2 ? m2 : m1, 0, t * (1 + i * 1.6), 0);
      return a;
    }),
    y = suYuzey(r, "#79b6cd", 0.58),
    s = y.ag,
    d = ag(new T.CircleGeometry(r, 48).rotateX(-PI / 2), mal("#bfe3f2", 0.7), 0, 0.006, 0);
  s.position.y = t * 2.7;
  return { kok: topla(...L, s, d), ad: "havuz", oynat: y.oynat, r: r + t, su: t * 2.7, suAg: s, dudak: t * 5.2 };
}
export function basamak(b, h) {
  const t = ["#b98554", "#a87647", "#c2905f", "#ad7b4b"],
    k = topla(),
    n = 5;
  for (let i = 0; i < n; i++) k.add(ag(new T.BoxGeometry(b, h * 0.22, (b * 0.96) / n), mal(t[i % 4], 0.85), 0, h * 0.89, ((i - 2) * b) / n));
  for (const x of [-1, 1])
    for (const z of [-1, 1]) k.add(ag(new T.BoxGeometry(b * 0.1, h * 0.8, b * 0.1), mal("#8a5f38", 0.9), x * b * 0.42, h * 0.4, z * b * 0.4));
  return { kok: k, ad: "basamak", r: b * 0.62, b_: b, h };
}
export function tunel(r, l) {
  const k = topla(),
    n = 8,
    R = ["#b9975a", "#5f7f92"];
  for (let i = 0; i < n; i++) {
    const a = ag(
      new T.CylinderGeometry(r, r, l / n, 30, 1, true, 0, TAU),
      mal(R[i % 2], 0.8, { side: T.DoubleSide }),
      0,
      r * 0.93,
      ((i + 0.5) * l) / n - l / 2,
    );
    a.rotation.x = PI / 2;
    k.add(a);
  }
  for (const s of [-1, 1]) {
    const h = ag(new T.TorusGeometry(r, r * 0.07, 10, 34), mal("#7d5a48", 0.8), 0, r * 0.93, (s * l) / 2);
    k.add(h);
  }
  return { kok: k, ad: "tunel", r: l * 0.5, l, ic: r };
}
/* ---- yatak ---- */
export function minder(r) {
  const g = new T.SphereGeometry(1, 40, 24),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      q = Math.hypot(x, z);
    p.setY(i, y * (0.11 - 0.055 * max(0, 1 - q * 1.35)) + (y > 0 ? 0.02 * q : 0));
  }
  g.computeVertexNormals();
  const a = ag(g, mal("#8d8a83", 1), 0, 0.09 * r, 0);
  a.scale.setScalar(r);
  const h = ag(new T.TorusGeometry(r * 0.86, r * 0.13, 14, 48).rotateX(PI / 2), mal("#a8a298", 1), 0, r * 0.12, 0);
  return { kok: topla(a, h), ad: "minder", r, h: r * 0.175 };
}
// gerçek saman: ince, uzun, hafif kıvrık saplar; altta sık ve koyu, üstte seyrek ve açık, kenarda tek tük dağılır
const sapG = () => {
  // yassı, kıvrık iki parçalı sap: kutudan daha az üçgen
  const g = new T.BufferGeometry(),
    p = [],
    d = [];
  for (const [x, y, z] of [
    [-0.5, 0, 0],
    [0.02, 0.05, 0.035],
    [0.5, 0, -0.01],
  ])
    p.push(x, y, z - 0.0021, x, y + 0.0022, z, x, y, z + 0.0021);
  for (const a of [0, 3]) for (const k of [0, 1]) d.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3);
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(18), 2));
  g.setIndex(d);
  g.computeVertexNormals();
  return g;
};
const SAP = ["#a8925c", "#8f7a49", "#bba671", "#766338", "#9c8a5e", "#c7b685", "#867a50"];
export function samanYatak(r) {
  const z = uret(3),
    n = 1050,
    c = new T.Color(),
    a = cok(sapG(), mal("#fff", 1, { side: T.DoubleSide }), n, (i) => {
      const k = i / n,
        kenar = i % 7 === 0, // dağılan saplar
        b = z() * TAU,
        u = kenar ? 0.8 + z() * 0.3 : sqrt(z()) * (0.93 + 0.07 * sin(b * 3 + 1) + 0.05 * sin(b * 7)),
        // iki üç öbek: yığın dümdüz bir yuvarlak değildir
        obek = 0.75 + 0.35 * sin(b * 2 + 0.6) * u + 0.2 * sin(u * 9 + b),
        h = kenar ? 0.004 : 0.006 + k * 0.034 * max(0, 1 - u * u) * obek;
      return {
        p: [u * cos(b) * r, h + z() * 0.004, u * sin(b) * r],
        r: [z() * TAU, z() * TAU, (z() - 0.5) * (kenar ? 0.06 : 0.34)],
        s: [min(0.24, r * (0.32 + z() * 0.5)), kenar ? 0.4 : 0.9, 0.75 + z() * 0.9],
        c: "#" + c.set(SAP[floor(z() * 7)]).multiplyScalar(0.62 + 0.42 * k + z() * 0.16).getHexString(),
      };
    }),
    // altındaki sık, koyu saman: kenarı düzgün daire değil
    t = new T.CircleGeometry(r, 48).rotateX(-PI / 2),
    q = t.attributes.position;
  for (let i = 1; i < q.count; i++) {
    const b = Math.atan2(q.getZ(i), q.getX(i)),
      f = 0.8 + 0.07 * sin(b * 3 + 1) + 0.05 * sin(b * 7) + 0.035 * sin(b * 13 + 2);
    q.setX(i, q.getX(i) * f);
    q.setZ(i, q.getZ(i) * f);
  }
  a.castShadow = false; // ince saplar gölge haritasında lekelenir; gölgeyi zemin parçası verir
  return { kok: topla(ag(t, mal("#6f5c34", 1), 0, 0.005, 0), a), ad: "saman", r, h: 0.02 };
}
export function firca(b) {
  const g = topla(
    ag(new T.BoxGeometry(1, 0.16, 0.42), mal("#c58a52", 0.6), 0, 0.2, 0),
    cok(new T.CylinderGeometry(0.012, 0.012, 0.2, 4), mal("#fff", 0.9), 120, (i) => ({
      p: [(i % 20) / 21 - 0.45, 0.05, floor(i / 20) * 0.065 - 0.165],
      c: "#efe2c4",
    })),
  );
  g.scale.setScalar(b);
  return { kok: g, ad: "firca" };
}

/* ---- küçük işaretler: kalp, uyku, yıldız, damla, kırıntı ---- */
const bicim = {
  kalp() {
    const s = new T.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(-0.75, -0.02, -0.5, 0.55, -0.18, 0.48);
    s.quadraticCurveTo(-0.02, 0.44, 0, 0.24);
    s.quadraticCurveTo(0.02, 0.44, 0.18, 0.48);
    s.bezierCurveTo(0.5, 0.55, 0.75, -0.02, 0, -0.5);
    return s;
  },
  uyku() {
    const s = new T.Shape(),
      L = [
        [-0.4, 0.45],
        [0.4, 0.45],
        [0.4, 0.26],
        [-0.1, -0.27],
        [0.4, -0.27],
        [0.4, -0.46],
        [-0.42, -0.46],
        [-0.42, -0.27],
        [0.08, 0.26],
        [-0.4, 0.26],
      ];
    L.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return s;
  },
  yildiz() {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5 + PI / 2,
        r = i % 2 ? 0.22 : 0.5;
      i ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(cos(a) * r, sin(a) * r);
    }
    return s;
  },
};
// işaretlerin malzemeleri ortaktır ve yeniden kullanılır: her kalpte yeni malzeme, son kalp gidince silinen shader takılma yapıyordu
const ISM = { duz: [], top: [], sis: [] },
  ISG = {};
const isMal = (tur, renk) => {
  const m =
    ISM[tur].pop() ||
    (tur === "duz"
      ? losla(new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, forceSinglePass: true, depthWrite: false }))
      : tur === "sis"
        ? new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, map: sisYap() })
        : new T.MeshStandardMaterial({ roughness: 0.35, transparent: true }));
  m.color.set(renk);
  m.opacity = 1;
  return m;
};
const RENK = { kalp: "#e8505b", uyku: "#fffaf0", yildiz: "#ffcf3f", damla: "#8fd0ee", kirinti: "#c9a24a", ot: "#74ab3f", sut: "#fffdf6" };
// toz bulutu: kenarına doğru eriyen yumuşak leke
let sisDoku;
function sisYap() {
  if (sisDoku) return sisDoku;
  const n = 32,
    d = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / n - 0.5,
      y = (Math.floor(i / n) + 0.5) / n - 0.5;
    d[i * 4 + 3] = 255 * Math.max(0, 1 - 4 * (x * x + y * y)) ** 2;
  }
  sisDoku = new T.DataTexture(d, n, n, T.RGBAFormat);
  sisDoku.magFilter = T.LinearFilter;
  sisDoku.needsUpdate = true;
  return sisDoku;
}
export class Isaretler {
  constructor(kok) {
    this.kok = kok;
    this.L = [];
  }
  geo(t) {
    return (ISG[t] ||= t === "sis" ? new T.PlaneGeometry(1, 1) : bicim[t] ? new T.ShapeGeometry(bicim[t]()) : new T.SphereGeometry(0.5, 8, 6));
  }
  at(t, p, { v = V(0, 0.2, 0), boy = 0.06, omur = 1.8, g = 0, renk, sis = 0, yer } = {}) {
    if (this.L.length > 90) return;
    const duz = !!bicim[t],
      tur = sis ? "sis" : duz ? "duz" : "top",
      m = new T.Mesh(this.geo(sis ? "sis" : t), isMal(tur, renk || RENK[t]));
    m.position.copy(p);
    m.scale.setScalar(0.001);
    m.renderOrder = duz ? 5 : 0;
    this.kok.add(m);
    if (sis) m.material.emissive.set(m.material.color).multiplyScalar(0.45);
    this.L.push({ m, v: v.clone(), boy, omur, t: 0, g, duz, sis, tur, yer, f: Math.random() * 6 });
  }
  guncelle(dt, goz) {
    this.L = this.L.filter((q) => {
      q.t += dt;
      const u = q.t / q.omur;
      if (u >= 1 || q.m.position.y < 0) {
        q.m.removeFromParent();
        ISM[q.tur].push(q.m.material);
        return false;
      }
      q.v.y -= q.g * dt;
      q.m.position.addScaledVector(q.v, dt);
      // düştüğü yerde kalır
      if (q.yer != null && q.v.y < 0 && q.m.position.y <= q.yer) {
        q.m.position.y = q.yer;
        q.v.set(0, 0, 0);
        q.g = 0;
      }
      if (q.duz) {
        q.m.position.x += sin(q.t * 2.4 + q.f) * 0.03 * dt;
        q.m.lookAt(goz);
      }
      if (q.sis) q.m.lookAt(goz);
      // sis: toz bulutu, yayıldıkça büyür ve silinir
      q.m.scale.setScalar(q.boy * (q.sis ? 0.4 + 1.6 * u : min(1, u * 6)));
      q.m.material.opacity = q.sis ? q.sis * min(1, u * 5) * (1 - u) : min(1, (1 - u) * 2.5);
      return true;
    });
  }
  bitir() {
    for (const q of this.L) {
      q.m.removeFromParent();
      ISM[q.tur].push(q.m.material);
    }
    this.L = [];
  }
}
// istediğini gösteren düşünce balonu: içinde o şeyin küçüğü durur
export function balon(b) {
  const m = losla(new T.MeshBasicMaterial({ color: "#fffaf0", side: T.DoubleSide })),
    k = topla();
  for (const [r, x, y] of [
    [0.5, 0, 0.2],
    [0.1, -0.26, -0.42],
    [0.06, -0.36, -0.6],
  ]) {
    const a = new T.Mesh(new T.CircleGeometry(r, 36), m);
    a.position.set(x, y, 0);
    k.add(a);
  }
  k.yer = topla();
  k.yer.position.set(0, 0.06, 0.14);
  k.add(k.yer);
  k.scale.setScalar(b);
  return k;
}
// hayvanın üstündeki gün etiketi
export const YAZI = {
  yap(t) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas"),
      k = c.getContext("2d");
    c.width = 320;
    c.height = 112;
    if (!k?.roundRect && !k?.arcTo) return null;
    k.fillStyle = "#fffaf0";
    k.beginPath();
    if (k.roundRect) k.roundRect(4, 4, 312, 104, 52);
    else k.rect(4, 4, 312, 104);
    k.fill();
    k.fillStyle = "#22301c";
    k.font = '800 62px "Grandstander","Trebuchet MS",sans-serif';
    k.textAlign = "center";
    k.textBaseline = "middle";
    k.fillText(t, 160, 60, 280);
    const d = new T.CanvasTexture(c);
    d.colorSpace = T.SRGBColorSpace;
    return d;
  },
};
export function etiket(t) {
  const d = YAZI.yap(t);
  if (!d) return null;
  const a = new T.Mesh(new T.PlaneGeometry(1, 0.35), losla(new T.MeshBasicMaterial({ map: d, transparent: true, depthWrite: false })));
  a.renderOrder = 6;
  return a;
}
export function esyaYap(ad, r) {
  return ad === "su"
    ? suKabi(r, 0)
    : ad === "top"
      ? top(r)
      : ad === "havuz"
        ? havuz(r)
        : ad === "basamak"
          ? basamak(r * 1.8, r * 0.5)
          : ad === "tunel"
            ? tunel(r * 0.6, r * 2)
            : ad === "minder"
              ? minder(r)
              : ad === "samanYatak"
                ? samanYatak(r)
                : ad === "firca"
                  ? firca(r * 1.6)
                  : yemKabi(ad, r, ad === "agac" ? r * 3 : 0);
}
