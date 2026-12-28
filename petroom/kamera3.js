// Telefon kamerasında gerçek üç boyutlu hayvan: bakılan yüzeye konar, yürür ya da uçar, kendi sesini çıkarır, dokununca huyuna göre karşılık verir.
// Telefon odayı ölçebiliyorsa (WebXR) zemin, masa ve duvar gerçek uzaklığıyla kullanılır; ölçemiyorsa kamera görüntüsü ve yön algılayıcısıyla yerleşir.
import * as T from "three";
import { ortDerin, kareden, keskinlik } from "./gorunum.js";
import { yum, yakla, ara } from "./hayvan.js";
import { sur, donHizi, evHiz } from "./dinamik.js";
import { GOR, TON, TON_U, losCiz, YUZEY, YUZEY_V, YUZEY_VK, YUZEY_R, YUZEY_P, YANSI } from "./gorunum.js";
import {
  esitle,
  Harita,
  HUCRE,
  Izci,
  Doner,
  Yon,
  zeminGor,
  zeminSer,
  kenarBul,
  gozTemizle,
  gozSer,
  kesitAc,
  gozde,
  konBul,
  bosAlan,
  gozUyum,
  ustKenar,
} from "./harita.js";
import { odaciAc, boyut } from "./oda.js";
import { Bekci, Nesneler, ikiGozAc, supheli, masaAlti } from "./nesne.js";
const { sin, cos, abs, min, max, PI, hypot, atan2 } = Math,
  D = PI / 180,
  TAU = 2 * PI;
const sar = (a) => atan2(sin(a), cos(a)),
  zar = (a, b) => a + Math.random() * (b - a),
  yan = () => (Math.random() < 0.5 ? 1 : -1);
// derinlik görüntüsü iridir: dokuz komşusu ayrı ayrı sınanıp karıştırılır, eşyanın arkasında kalan kenar basamaksız ve yumuşak kesilir
const DERINLIK = `
#ifdef ODA
uniform sampler2D der;uniform mat4 derM;uniform vec3 derB;uniform float derG,derK;varying float uzak;
float ondeD(vec2 h){float d=(h.x+h.y*256.)*derB.z;return d<.15?1.:1.-smoothstep(.02,.09+.025*d,uzak-d-.03);}
float ondeT(ivec2 p,ivec2 n){vec4 h=texelFetch(der,clamp(p,ivec2(0),n-1),0)*255.;float o=ondeD(h.rg);return derG<1.?mix(ondeD(h.ba),o,derG):o;}
float onde(){if(derB.z<=0.||derK>.5)return 1.;ivec2 n=textureSize(der,0);vec4 q=derM*vec4(gl_FragCoord.x/derB.x,1.-gl_FragCoord.y/derB.y,0.,1.);vec2 s=q.xy/q.w*vec2(n);ivec2 i=ivec2(floor(s));vec2 f=s-floor(s),a=.5*(1.-f)*(1.-f),c=.5*f*f,b=1.-a-c;
vec3 X=vec3(a.x,b.x,c.x),Y=vec3(a.y,b.y,c.y);float o=0.;for(int y=0;y<3;y++)for(int x=0;x<3;x++)o+=X[x]*Y[y]*ondeT(i+ivec2(x-1,y-1),n);return smoothstep(.12,.88,o);}
#endif`;
// 1: hayvan eşyanın arkasında bütünüyle kaybolmuştu, onu (ve gölgesini) eşya örtmez (derGizli); kap ve oyuncaklar yine örtülür
const DER_K = { value: 0 };
/* yerdeki gölge: ayağın dibinde keskin, uzaklaştıkça yumuşak. gol = ışığın genişliği (0: sade gölge), örnek sayısı */
const YUM_GOLGE = `
uniform vec3 gol;varying vec2 vKon;
float yumGolge(){
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS>0
if(gol.x<=0.)return getShadowMask();
vec3 c=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
if(c.z>1.||c.x<0.||c.x>1.||c.y<0.||c.y>1.)return 1.;
float z=c.z-.0006,a0=6.2832*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))),t=0.,n=0.,N=gol.y,R=min(.04,gol.x*.32);
for(int i=0;i<8;i++){float k=float(i)+.5,a=a0+k*2.39996;float d=unpackRGBAToDepth(texture2D(directionalShadowMap[0],c.xy+R*sqrt(k/8.)*vec2(cos(a),sin(a))));if(d<z){t+=d;n+=1.;}}
if(n<.5)return 1.;
float r=clamp((z-t/n)*1.92*gol.x,gol.z,.035);t=0.;
for(int i=0;i<20;i++){float k=float(i)+.5;if(k>N)break;float a=a0+k*2.39996;t+=step(z,unpackRGBAToDepth(texture2D(directionalShadowMap[0],c.xy+r*sqrt(k/N)*vec2(cos(a),sin(a)))));}
return 1.-(1.-t/N)*min(1.,n*.3)*(1.-smoothstep(.72,1.,length(vKon)));
#else
return 1.;
#endif
}
`;
const golgeYum = (m, gol) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.gol = gol;
    s.vertexShader = s.vertexShader.replace("void main() {", "varying vec2 vKon;\nvoid main() {\nvKon=uv*2.-1.;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", YUM_GOLGE + "void main() {").replace("getShadowMask() )", "yumGolge() )");
  };
  return m;
};
// uysal: sevdirir, urkek: kaçıp döner, buyuk: ağırbaşlı karşılık verir, kus: uçar
export const HUY = {
  kopek: "uysal",
  inek: "uysal",
  at: "uysal",
  koyun: "uysal",
  deve: "uysal",
  penguen: "uysal",
  tavuk: "uysal",
  keci: "urkek",
  tavsan: "urkek",
  geyik: "urkek",
  fil: "buyuk",
  zurafa: "buyuk",
  kartal: "kus",
};
const SAKIN = {
  kopek: "kuyruk kokla yan bak",
  inek: "otla kuyruk bak basSalla",
  at: "basSalla kuyruk otla bak",
  koyun: "otla bak kulak",
  deve: "bak basSalla otla",
  penguen: "temizle bak kanatCirp",
  tavuk: "otla esele temizle bak",
  keci: "otla bak yan",
  tavsan: "kulak kokla dikil",
  geyik: "bak otla kulak",
  fil: "ot sallan kulak hortum",
  zurafa: "bak otla kuyruk",
  kartal: "suzul",
};
const SEVINC = {
  kopek: ["kuyruk", "zipla"],
  inek: ["basSalla", "kuyruk"],
  at: ["esele", "basSalla"],
  koyun: ["zipla", "kulak"],
  deve: ["basSalla", "yan"],
  penguen: ["kanatCirp", "silk"],
  tavuk: ["kanatCirp", "silkin"],
};

/* gerçek nesnelerin arkasında kalan yeri siler (telefon derinlik ölçebiliyorsa) */
export function odaya(m, oda) {
  const u = m.userData;
  if (!u.oda) ((u.oda = 1), (u.on0 = m.onBeforeCompile), (u.ad0 = m.customProgramCacheKey));
  const ton = m.isMeshStandardMaterial,
    duz = m.isMeshBasicMaterial,
    hay = ton && !!u.hayvan,
    esya = ton && !u.hayvan && !m.transparent;
  // kenar yumuşatma: gövdenin kıyısındaki son nokta örnek örnek seyrelir, kamera görüntüsüne kesilip yapıştırılmış gibi durmaz
  m.alphaToCoverage = ton && !m.transparent;
  m.forceSinglePass = true; // iki yüzlü saydam malzeme her karede üç kez shader arıyordu
  m.defines = { ...m.defines, ODA: 1 };
  m.onBeforeCompile = (s, r) => {
    u.on0.call(m, s, r);
    Object.assign(s.uniforms, oda, ton ? TON_U : null);
    if (hay || m.isShadowMaterial) s.uniforms.derK = DER_K;
    if (duz && !u.los) ((s.uniforms.los = GOR.los), (s.fragmentShader = losCiz(s.fragmentShader)));
    s.vertexShader = s.vertexShader
      .replace("void main() {", "varying float uzak;" + (hay ? "varying float yerY;" : "") + "\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nuzak=-mvPosition.z;" + (hay ? "yerY=(modelMatrix*vec4(transformed,1.)).y;" : ""),
      );
    if (esya) {
      s.vertexShader = YUZEY_V + s.vertexShader.replace("#include <begin_vertex>", YUZEY_VK);
      s.fragmentShader = YUZEY + s.fragmentShader.replace("#include <color_fragment>", YUZEY_R).replace("#include <roughnessmap_fragment>", YUZEY_P);
    }
    s.fragmentShader = s.fragmentShader
      .replace("void main() {", DERINLIK + "\n" + (ton ? TON : "") + (hay ? YANSI : "") + "void main() {")
      .replace(
        "#include <lights_fragment_end>",
        ton ? "#ifdef USE_ENVMAP\nradiance*=los;iblIrradiance*=los;\n#endif\n#include <lights_fragment_end>" : "",
      )
      .replace(
        "#include <opaque_fragment>",
        (ton ? "{float e=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=kenar*e*e*e" + (esya ? "*.35" : "") + ";}\n" : "") +
          (hay ? "outgoingLight=yansi(outgoingLight,diffuseColor.rgb,normal);\n" : "") +
          "#include <opaque_fragment>",
      )
      .replace("#include <dithering_fragment>", ton ? "gl_FragColor.rgb=tonla(pusla(gl_FragColor.rgb,uzak));" : "")
      .replace(
        /}\s*$/,
        "float od=onde();if(od<.02)discard;" +
          (m.transparent
            ? "gl_FragColor.a*=od;"
            : m.alphaToCoverage
              ? "gl_FragColor*=sqrt(od*kiyi(normalize(vNormal),normalize(vViewPosition)));"
              : "gl_FragColor*=od;") +
          "}",
      );
  };
  m.customProgramCacheKey = () => "oda" + m.transparent + (esya ? "esya" : "") + (hay ? "hay" : "") + (ton ? u.ad0.call(m) : u.los ? "los" : "");
  m.needsUpdate = true;
  return m;
}
/* oda ışığı, yerdeki gölge ve ayak altı karartısı */
class Isik {
  constructor(s, oda) {
    this.oda = oda;
    this.gol = { value: new T.Vector3(0.22, 16, 0.0016) };
    this.kure = new T.HemisphereLight("#fffdf8", "#a59a8a", 2.1);
    this.renk = new T.Color(1, 1, 1); // odanın ışığının rengi ve gücü; kamera görüntüsünden ya da telefonun ölçümünden
    this.guc = 1;
    this.hedef = { guc: 1, renk: new T.Color(1, 1, 1), yon: null };
    s.add(this.kure);
    const g = (this.g = new T.DirectionalLight("#fff4e2", 2.3));
    g.castShadow = true;
    g.shadow.mapSize.set(1024, 1024);
    g.shadow.bias = -0.0006;
    g.shadow.normalBias = 0.01;
    g.shadow.radius = 5;
    s.add(g, g.target);
    const yer = (this.yer = new T.Mesh(
      new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
      odaya(golgeYum(new T.ShadowMaterial({ opacity: 0.34, color: "#1a1410" }), this.gol), oda),
    ));
    yer.receiveShadow = true;
    yer.renderOrder = -2;
    this.leke = new T.Mesh(
      new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        defines: { ODA: 1 },
        uniforms: { ...oda, derK: DER_K, a: { value: 0.4 } },
        vertexShader:
          "varying vec2 v;varying float uzak;void main(){v=uv*2.-1.;vec4 q=modelViewMatrix*vec4(position,1.);uzak=-q.z;gl_Position=projectionMatrix*q;}",
        fragmentShader:
          DERINLIK +
          "\nuniform float a;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;gl_FragColor=vec4(.08,.06,.05,a*pow(1.-r,1.6)*onde());}",
      }),
    );
    this.leke.renderOrder = -1;
    // eşyaların altındaki yumuşak karartı: hepsi tek çizimde
    const M = this.leke.material.clone();
    M.uniforms = { ...oda, a: { value: 0.3 } };
    // kopyanın dikey ölçeği karartının gücüdür
    M.vertexShader = M.vertexShader
      .replace("varying vec2 v;", "varying vec2 v;varying float g;")
      .replace("v=uv*2.-1.;", "v=uv*2.-1.;g=instanceMatrix[1][1];")
      .replace("modelViewMatrix*vec4", "modelViewMatrix*instanceMatrix*vec4");
    M.fragmentShader = M.fragmentShader.replace("varying vec2 v;", "varying vec2 v;varying float g;").replace("a*pow", "g*a*pow");
    this.lekeler = new T.InstancedMesh(this.leke.geometry, M, 22);
    this.lekeler.renderOrder = -1;
    this.lekeler.frustumCulled = false;
    this.lekeler.count = 0;
    this.lm = new T.Matrix4();
    s.add(yer, this.leke, this.lekeler);
    yer.visible = this.leke.visible = false;
  }
  // l: ortalama parlaklık 0..255, [r,g,b]: ortalama renk, yon: ışığın geldiği yan (dünya, birim)
  // ek.zem: hayvanın bastığı yerin rengi (0..255), ek.sert: ışık tek yandan mı geliyor (0 dağınık .. 1 pencere ya da lamba)
  olc(l, r, g, b, yon, ek) {
    const H = this.hedef,
      t = (r + g + b) / 3 || 1,
      y = 0.5; // duvar ve eşya rengi ışık sanılmasın diye yarı yarıya
    H.guc = max(0.17, min(1.15, 0.85 * (l / 120) ** 1.36)); // görüntüdeki parlaklık eğrisi: loş odada hayvan da gerçekten loş
    H.gren = 0.007 + 0.03 * yum(95, 25, l);
    // ortalama da parlak yerler de aynı yana çalıyorsa bu ışığın rengidir (akşam lambası): hayvan da öyle boyanır; yalnız biri çalıyorsa eşyanın rengidir
    const P = ek?.parlak,
      pt = P && (P[0] + P[1] + P[2]) / 3;
    H.renk.setRGB(
      ...[r, g, b].map((v, i) => {
        const a = v / t - 1,
          p = pt ? P[i] / pt - 1 : a,
          e = a * p > 0 ? (abs(a) < abs(p) ? a : p) : 0;
        return pt ? max(0.36, min(1.7, (1 + e * 0.95) ** 1.8)) : max(0.72, min(1.25, 1 + a * y)); // görüntüdeki oran ışıkta daha büyüktür (gama)
      }),
    );
    if (yon) H.yon = yon;
    if (ek?.sert != null) H.sert = ek.sert;
    if (ek?.kara) (H.kara ||= new T.Color()).setRGB(...ek.kara.map((v) => max(0.006, min(0.13, v * 0.75))));
    if (ek?.zem) {
      // rengi alınır, parlaklığı odanınkine oranlanır: koyu halı az, açık parke çok yansıtır
      const z = ek.zem.map((v) => (v / 255) ** 2.2),
        k = 1 / max(0.05, (l / 255) ** 2.2);
      (H.zem ||= new T.Color()).setRGB(...z.map((v) => max(0.03, min(0.6, v * k * 0.32))));
    }
  }
  uyum() {
    const H = this.hedef,
      k = this.hemen ? 1 : 0.04; // yeni gelen hayvan ilk karede odanın ışığındadır, sonra yavaşça uyar
    const ge = this.gece || 0; // uzaktan bakışta oda gece kararır, ay ışığı mavidir
    this.guc += (max(0.17, H.guc * (1 - 0.5 * ge)) - this.guc) * k;
    this.renk.lerp((this.hr ||= new T.Color()).copy(H.renk).lerp((this.ay ||= new T.Color(0.74, 0.86, 1.22)), 0.8 * ge), k);
    // karanlıkta yandan gelen ışık küçük bir gece lambasıdır: sıcak ve yumuşak; çevre serin kalır
    const lam = (this.lam = max(ge, yum(0.45, 0.2, this.guc) * 0.75));
    this.kure.color.set("#fffdf8").multiply(this.renk);
    // yerden yansıyan ışık zeminin rengindedir: karın ve bacak içi ona çalar
    const Z = (this.zem ||= new T.Color(0.38, 0.33, 0.26));
    if (H.zem) Z.lerp(H.zem, k);
    GOR.zem.value.copy(Z).multiply(this.renk).multiplyScalar(this.guc);
    this.kure.groundColor
      .set("#a59a8a")
      .lerp((this.zr ||= new T.Color()).copy(Z).multiplyScalar(1.05), 0.5)
      .multiply(this.renk);
    this.sert = yakla(this.sert ?? 0.5, H.sert ?? 0.5, 1, k);
    this.kure.intensity = 2.1 * this.guc;
    this.g.color
      .set("#fff4e2")
      .multiply(this.renk)
      .lerp((this.lamR ||= new T.Color(1.15, 0.7, 0.36)), 0.8 * lam);
    this.g.intensity = 2.3 * this.guc ** (1.15 - 0.27 * lam);
    this.gren = yakla(this.gren || 0, H.grenO ?? H.gren ?? 0, 1, k);
    if (H.kara) (this.kara ||= new T.Color(0.012, 0.012, 0.012)).lerp(H.kara, k);
  }
  // malzemelerin ortak değerleri: her çizimden önce yazılır, çünkü karttaki hayvanlar da aynı değerleri kullanır
  yaz() {
    GOR.isik.value.copy(this.renk).multiplyScalar(min(1.1, this.guc ** 0.8));
    if (this.yon) GOR.yon.value.copy(this.yon);
    GOR.los.value.copy(this.renk).multiplyScalar(min(1, 0.2 + 0.85 * this.guc));
    GOR.kenar.value
      .setRGB(0.055, 0.06, 0.078)
      .multiply(this.renk)
      .multiplyScalar((this.lam || 0) ** 1.5 * 0.85);
    GOR.gren.value = this.gren || 0;
    if (this.kara) GOR.kara.value.copy(this.kara);
    GOR.an.value = (GOR.an.value + 0.1373) % 1;
    GOR.tuyA.value = yakla(GOR.tuyA.value, this.tuy ?? 1, 2.5, 0.016); // basamak inerken tüy deseni bir anda silinmez
    if (GOR.tuyA.value < 0.01) GOR.tuyA.value = 0;
    GOR.kabuk = this.kabuk ?? 2;
  }
  // tabanların yere değdiği yer: ayak kalkınca karartısı açılır
  taban(c) {
    const h = c.h3;
    if (!h.taban) {
      const L = h.nok.filter((q) => q[0].y < h.boy * 0.035);
      h.taban = h.B.map((b) => {
        const e = b.e.at(-1),
          p = new T.Vector3().setFromMatrixPosition(h.M[e]),
          N = L.filter((q) => hypot(q[0].x - p.x, q[0].z - p.z) < h.boy * 0.13).map((q) => q[0]),
          o = new T.Vector3();
        if (!N.length) return null;
        for (const q of N) o.add(q);
        o.multiplyScalar(1 / N.length);
        o.y = 0;
        const g = Math.sqrt(N.reduce((t, q) => t + hypot(q.x - o.x, q.z - o.z) ** 2, 0) / N.length);
        return { e, r: max(0.008, g * 1.35), p: o.applyMatrix4(h.M[e].clone().invert()) };
      });
    }
    return h.taban;
  }
  izle(c) {
    this.uyum();
    const b = max(c.golgeR || 0, max(c.en, c.S) * 1.15 + (c.ucus ? c.yuk : 0)),
      p = c.pos,
      G = this.g;
    this.yer.visible = this.leke.visible = c.gor > 0;
    const yy = c.yer.y + (c.golgeY || 0); // yüksek yere konmuşsa gölge oraya düşer
    this.yer.position.set(p.x, yy + 0.002, p.z);
    this.yer.scale.setScalar(c.golgeY ? (c.golgeDar ? 0.04 : 0.34) : b * 3.4);
    this.yer.material.opacity = 0.46 * c.gor * (c.ucus ? 0.7 : 1) * (0.55 + 0.45 * min(1, this.guc));
    // dağınık ışıkta gölge soluk ve yumuşak, tek pencere ya da lambada koyu ve belirgin
    this.yer.material.opacity *= 0.95 + 0.35 * this.sert;
    this.gol.value.x = this.golN ? 0.1 - 0.05 * this.sert : 0;
    this.gol.value.y = this.golN || 1;
    this.gol.value.z = 1.3 / this.g.shadow.mapSize.x;
    GOR.zemY.value.set(yy, 1 / max(0.05, c.H), c.ucus ? 0.4 : 1);
    const g = c.golgeY ? p : c.ev || p;
    const Y = (this.yon ||= new T.Vector3(0.26, 0.95, 0.18));
    if (this.hedef.yon) Y.lerp(this.hedef.yon, this.hemen ? 1 : 0.03).normalize();
    this.hemen = 0;
    G.position.set(g.x + b * 2.75 * Y.x, yy + b * 2.75 * Y.y, g.z + b * 2.75 * Y.z);
    G.target.position.set(g.x, yy, g.z);
    const k = G.shadow.camera;
    if (abs((this.b || 0) - b) > 0.04) {
      this.b = b;
      k.left = k.bottom = -b * 1.3;
      k.right = k.top = b * 1.3;
      k.near = 0.05;
      k.far = b * 5;
      k.updateProjectionMatrix();
    }
    this.leke.position.set(p.x, yy + 0.004, p.z);
    this.leke.rotation.y = c.yon;
    const y = c.ucus ? c.yuk : 0;
    this.leke.visible &&= !c.golgeDar;
    this.leke.scale.set(c.gen * 1.9 * (1 + y * 0.3), 1, c.en * 1.15 * (1 + y * 0.3));
    if (c.golgeY) this.leke.scale.set(c.gen * 1.2, 1, c.en * 0.5);
    this.leke.material.uniforms.a.value = (0.6 * c.gor) / (1 + y * 3);
    let n = 0;
    for (const ad in c.esyalar || {}) {
      const e = c.esyalar[ad];
      if (n > 15 || !e.p || !(e.b0 > 0.3)) continue;
      const o = e.r * (ad === "top" ? 1.9 : ad === "yatak" ? 2.3 : 2.6) * min(1, e.b0) * (ad === "top" ? 1 / (1 + 3 * (e.b || 0)) : 1);
      if (e.iz)
        // uzun eşya: karartısı da uzun, değdiği çizgi koyu
        this.lm
          .makeRotationY(e.kok.rotation.y)
          .scale((this.lv ||= new T.Vector3()).set(e.iz[0] * e.b0, 2.4, e.iz[1] * e.b0))
          .setPosition(e.p.x, c.yer.y + 0.003 + n * 0.0001, e.p.z);
      else this.lm.makeScale(o, ad === "top" ? 2.2 : 1.8, o).setPosition(e.p.x, c.yer.y + 0.003 + n * 0.0001, e.p.z);
      this.lekeler.setMatrixAt(n++, this.lm);
    }
    if (c.gor > 0.3 && !c.golgeY && !c.ucus) {
      const o = c.h3.govde,
        v = (this.tv ||= new T.Vector3());
      o.updateWorldMatrix(true, false);
      const k = o.matrixWorld.getMaxScaleOnAxis();
      for (const q of this.taban(c)) {
        if (!q || n > 21) continue;
        v.copy(q.p).applyMatrix4(c.h3.F[q.e]).applyMatrix4(o.matrixWorld);
        const u = max(0, v.y - yy) / (q.r * k),
          R = q.r * k * (2.5 + 0.8 * min(2, u));
        this.lm.makeScale(R, (3 * c.gor) / (1 + 2.2 * u), R).setPosition(v.x, yy + 0.0045 + n * 0.0001, v.z);
        this.lekeler.setMatrixAt(n++, this.lm);
      }
    }
    this.lekeler.count = n;
    this.lekeler.instanceMatrix.needsUpdate = n > 0;
  }
}

/* ---- canlı: kendi kararıyla gezen hayvan ---- */
export class Canli {
  constructor(h, h3, oda, cevre) {
    Object.assign(this, { h, h3, cevre, id: h.id, huy: HUY[h.id] });
    this.ucus = h3.a.ucan ? 1 : 0;
    this.tur = this.ucus ? "uc" : "yuru";
    this.kok = new T.Group();
    this.kok.add(h3.kok);
    for (const g of h3.ag) {
      g.material.userData.hayvan = 1;
      odaya(g.material, oda);
      g.castShadow = true;
    }
    const k = h3.kutu;
    this.S = h3.boy;
    this.en = this.ucus ? h3.boy * 1.6 : k.max.z - k.min.z;
    this.gen = this.ucus ? h3.boy * 1.6 : k.max.x - k.min.x;
    this.H = h3.H;
    this.pos = h3.pos.clone();
    this.yer = this.pos.clone();
    this.yon = 0;
    this.yuk = this.ucus ? 0.9 : 0;
    this.v = 0;
    this.vy = 0;
    this.w = 0;
    this.t = 0;
    this.gor = 0;
    this.dokunus = 0;
    this.olcek = 1;
    this.dal = 0;
    this.yat = 0;
    this.dn = h3.dn;
    this.hiz0 = this.ucus ? 1.25 : h3.a.sek ? 0.52 : h3.a.klipli ? 0.22 : this.dn.fr * Math.sqrt(9.8 * this.H);
    this.don0 = this.ucus ? 1.7 : h3.a.klipli || h3.a.sek ? 2.4 : this.dn.don / Math.sqrt(max(0.3, this.H));
  }
  // odaya göre ev boyu (Evcil kendi boyla'sını kullanır)
  olcekle(s) {
    const A = (this.tam ||= { S: this.S, en: this.en, gen: this.gen, H: this.H, hiz0: this.hiz0, don0: this.don0 });
    this.olcek = this.olc = s;
    for (const k of ["S", "en", "gen", "H"]) this[k] = A[k] * s;
    this.hiz0 = A.hiz0 * Math.sqrt(s) * evHiz(s);
    this.h3.oran = s;
    this.don0 = A.don0 / Math.sqrt(s);
    this.kok.scale.setScalar(s);
  }
  yerles() {
    this.h3.pos.copy(this.pos).multiplyScalar(1 / (this.olc || 1));
    this.h3.yon = this.yon;
    this.h3.yerles();
  }
  basla(gen) {
    this.is = gen;
    this.kosul = null;
    this.h3.dur();
    this.h3.bakY = 0;
  }
  /* -- küçük işler: her biri bitene kadar sürer -- */
  *bekle(s) {
    const e = this.t + s;
    yield () => this.t >= e;
  }
  *oyna(ad, s = 2.4) {
    this.h3.oyna(ad, s);
    const e = this.t + s;
    yield () => this.t >= e;
  }
  *ot() {
    const s = this.cevre.cal(this),
      m = max(1.8, min(s, 5));
    if (this.id !== "tavsan") this.h3.oyna("seslen", m);
    else this.h3.oyna("kulak", m);
    const e = this.t + max(1.2, min(s, 5));
    yield () => this.t >= e;
  }
  *don(yon, kat = 1.3) {
    let g = 0;
    yield (dt) => {
      const f = sar(yon - this.yon);
      g += dt;
      this.donT = this.t;
      this.h3.hedefY = f;
      // önce baş döner; gövde biraz sonra, adım atarak arkasından gelir
      sur(this, 0, donHizi(this, f, this.don0 * min(kat, 1.3)) * yum(0, this.dn.donS * 0.5, g), dt);
      return abs(f) < 0.06 || g > 9;
    };
    yield (dt) => {
      this.donT = this.t;
      sur(this, 0, 0, dt);
      return abs(this.w) < 0.05;
    };
    this.w = 0;
  }
  // ayak izinin yarıçapı ve burnunun önü
  iz() {
    return max(this.gen * 0.5, this.en * 0.2) + 0.04;
  }
  onu() {
    return this.h3.kutu.max.z * (this.olc || 1);
  }
  ekler() {
    return [];
  }
  haritam() {
    return this.cevre.harita?.();
  }
  // yolu haritadan bulur, engellerin çevresinden dolaşır; önüne engel çıkarsa durup başka yol arar
  *git(x, z, kat = 1, son = 0.05) {
    const H = this.haritam();
    if (!H) {
      yield* this.gitDuz(x, z, kat, son);
      return true;
    }
    [x, z] = this.cevre.gorulenYer?.(this, x, z) || [x, z];
    for (let n = 0; n < 4; n++) {
      const r = this.iz(),
        { yol, vardi } = H.yol(this.pos.x, this.pos.z, x, z, r, this.ekler());
      if (!yol.length) return vardi;
      let engel = false;
      for (let i = 0; i < yol.length && !engel; i++) {
        const [a, b] = yol[i],
          sonu = i === yol.length - 1;
        if (hypot(a - this.pos.x, b - this.pos.z) < 0.04) continue;
        engel = yield* this.gitDuz(a, b, kat, sonu ? son : 0.1 + this.H * 0.12, H, !sonu);
      }
      if (!engel) return vardi;
      yield* this.engelGordu();
      if (n && this.t - (this.sisT ?? -9) < 3) return false; // iki kez takıldıysa vazgeçer
    }
    return false;
  }
  *engelGordu() {
    this.engelSay = (this.engelSay || 0) + 1;
    this.v = 0;
    if (this.t - (this.engelT ?? -9) < 5) {
      yield* this.bekle(0.25);
      return;
    }
    this.engelT = this.t;
    if (this.ucus) return;
    this.h3.oyna(this.h3.a.klipli ? "bak" : "kokla", 1.5);
    const e = this.t + 1.3;
    yield () => this.t >= e;
  }
  *gitDuz(x, z, kat = 1, son = 0.05, H = null, kose = false) {
    // kavis çizerek yürür: önce hızlanır, varırken yavaşlar
    let g = 0,
      bk = 0,
      dur = false,
      ta = 0,
      bek = 0,
      A = [this.pos.x, this.pos.z];
    yield (dt) => {
      const dx = x - this.pos.x,
        dz = z - this.pos.z,
        u = hypot(dx, dz),
        f = sar(atan2(dx, dz) - this.yon);
      g += dt;
      this.gitT = this.donT = this.t;
      this.h3.hedefY = u > 0.15 ? f : 0;
      // hızlıyken dar dönemez: ya kavis çizer ya da yavaşlayıp adım adım döner
      const D_ = this.dn,
        R = D_.yari * this.en,
        dm = this.don0 * max(0.7 + 0.5 * min(1, abs(f) * 1.2), min(max(1, kat ** 0.35), this.v / R / this.don0));
      let h = this.hiz0 * kat * max(0.12, cos(min(PI / 2, abs(f) * 1.1))) * min(1, 0.3 + u / max(0.1, this.H));
      // durabileceği kadar hızlı: kalan yola göre yavaşlar
      if (!kose) h = min(h, max(this.hiz0 * 0.35, Math.sqrt(1.5 * D_.fren * max(0, u - son - this.H * 0.1))));
      if (this.acV > 0.08) h *= 0.5; // eşyadan açılırken
      if (this.onDar) h = min(h, this.hiz0 * 0.45);
      sur(this, h, donHizi(this, f, dm), dt, kat);
      // bir eşyaya dayanıp olduğu yerde adım atmaz: yarım saniyede yol alamadıysa bırakır
      bek += this.v * dt;
      if ((ta += dt) > 0.6) {
        if (bek > this.hiz0 * 0.2 && hypot(this.pos.x - A[0], this.pos.z - A[1]) < bek * 0.25) {
          // eşya sanılandan geniş: yeni yol onun biraz daha uzağından geçer
          this.sis = min(0.2, (this.t - (this.sisT ?? -99) < 12 ? this.sis : 0) + 0.07);
          this.sisT = this.t;
          return ((dur = kose), true);
        }
        ta = bek = 0;
        A = [this.pos.x, this.pos.z];
      }
      if (H && (bk -= dt) < 0) {
        bk = 0.09;
        const o = this.onu(),
          a = o * 0.75 + 0.07 + this.v * 0.28,
          r = this.gen * 0.32 + 0.03;
        if (
          abs(f) < 0.6 &&
          a < u + o + 0.05 &&
          (H.kapali(this.pos.x + sin(this.yon) * a, this.pos.z + cos(this.yon) * a, r) ||
            H.kapali(this.pos.x + sin(this.yon) * a * 0.55, this.pos.z + cos(this.yon) * a * 0.55, r))
        ) {
          dur = true;
          return true;
        }
        // ilerisi kapalıysa daha varmadan yavaşlar
        const n = a + 0.12 + (this.v * this.v) / D_.fren;
        this.onDar = n < u + o && H.kapali(this.pos.x + sin(this.yon) * n, this.pos.z + cos(this.yon) * n, r);
      }
      return u < son + this.H * 0.1 || g > 12;
    };
    this.onDar = false;
    // köşe noktasında durmaz, yalnız varınca ya da engel çıkınca durur
    if (!dur && kose) return dur;
    yield (dt) => {
      this.gitT = this.donT = this.t;
      sur(this, 0, 0, dt, kat, dur ? 2 : 1);
      return this.v < 0.02 && abs(this.w) < 0.06;
    };
    this.v = this.w = 0;
    return dur;
  }
  // ölçülen zemin değişince ayaklar ona iner ya da çıkar
  zeminle(z, dt) {
    const f = z - this.yer.y;
    if (abs(f) < 0.002) return;
    const e = f * (1 - Math.exp(-dt * (abs(f) > 0.12 ? 7 : 2.6)));
    this.yer.y += e;
    this.pos.y += e;
    if (this.ev) this.ev.y += e;
    this.zeminDegisti?.();
  }
  // ölçemeyen telefonda eşyanın boyu bilinmez: kuş yalnız görülen boş zeminin üstünde, sığan en geniş çemberde uçar
  ucCember() {
    const H = this.cevre.harita?.();
    if (!H || this.cevre.kip?.() !== "video") return null;
    if (this.cemb && this.t - this.cembT < 2) return this.cemb;
    this.cembT = this.t;
    const y = this.yer,
      k = this.cevre.goz(),
      ac = (x, z, R) => {
        if (hypot(x - k.x, z - k.z) < R + 0.9 || H.kapali(x, z, 0.3)) return false;
        if (R > 0.6 && H.kapali(x, z, R)) return false;
        for (let i = 0; i < 12; i++) {
          const X = x + sin((i * TAU) / 12) * R,
            Z = z + cos((i * TAU) / 12) * R;
          if (H.bak(X, Z) !== 0 || H.kapali(X, Z, 0.32)) return false;
        }
        return true;
      };
    // eski çember hâlâ açıksa ondan ayrılmaz
    const e = this.cemb;
    if (e && !e.y && e.yx === y.x && e.yz === y.z && ac(e.x, e.z, e.R)) return e;
    for (const R of [1, 0.85, 0.7, 0.55, 0.42])
      for (const [m, n] of [
        [0, 1],
        [0.3, 6],
        [0.6, 8],
        [0.9, 10],
      ])
        for (let i = 0; i < n; i++) {
          const x = y.x + m * sin((i * TAU) / n),
            z = y.z + m * cos((i * TAU) / n);
          if (ac(x, z, R)) return (this.cemb = { x, z, R, y: 0, yx: y.x, yz: y.z });
        }
    // yer dar: koltuk ve masa boyunun üstünde, küçük bir çemberde
    return (this.cemb = { x: y.x, z: y.z, R: 0.35, y: 0.5 });
  }
  // havada bir noktaya yumuşak yol alır
  *uc(x, y, z, kat = 1, son = 0.22) {
    let g = 0;
    const c = this.ucCember();
    if (c) {
      const a = x - c.x,
        b = z - c.z,
        u = max(1, hypot(a, b) / c.R);
      x = c.x + a / u;
      z = c.z + b / u;
      y = min(1.35, y + c.y);
      kat = min(kat, max(0.55, c.R * 0.95));
    }
    yield (dt) => {
      {
        const k = this.cevre.goz(),
          a = x - k.x,
          c = z - k.z,
          u = hypot(a, c);
        if (u < 1.5 && !this.cemb) {
          x = k.x + (a / (u || 1)) * 1.5;
          z = k.z + (c / (u || 1)) * 1.5;
        }
      }
      if (this.cevre.kisit && !this.cemb) [x, z] = this.cevre.kisit(this, x, z);
      const dx = x - this.pos.x,
        dz = z - this.pos.z,
        u = hypot(dx, dz),
        f = sar(atan2(dx, dz) - this.yon),
        dy = y - this.yuk;
      g += dt;
      this.w = yakla(this.w, Math.sign(f) * min(this.don0, abs(f) * 2.2), 3.2, dt);
      const hv = this.hiz0 * kat * (0.34 + 0.66 * cos(min(PI / 2, abs(f))));
      this.v = max(this.v - this.dn.ucFren * dt, min(this.v + this.dn.ucIvme * dt, yakla(this.v, hv, 3, dt)));
      this.vy = yakla(this.vy, max(-0.6, min(0.6, dy * 1.4)), 2.6, dt);
      return u < son || g > 4;
    };
  }
  bakis() {
    const k = this.cevre.goz();
    return atan2(k.x - this.pos.x, k.z - this.pos.z);
  }
  yandan(a) {
    const b = this.bakis();
    return b + (sar(this.yon - b) > 0 ? a : -a);
  }
  bak3() {
    this.h3.bakY = max(-32, min(32, sar(this.bakis() - this.yon) / D));
  } // başını kişiye çevirir
  sakin() {
    const L = SAKIN[this.id].split(" ");
    return L[Math.floor(Math.random() * L.length)];
  }
  /* -- gelince: kuş uçar, yürüyen biraz yürür; sonra kendi sesini çıkarır -- */
  *gel() {
    const y = (this.yer = this.pos.clone()),
      b = this.bakis();
    if (this.ucus) {
      this.gizli = true;
      this.v = 0;
      this.cevre.tara?.(this);
      yield* this.bekle(0.4);
      this.gizli = false;
      this.pos.copy(y);
      const s = yan(),
        d = b + s * 1.9,
        u = hypot(this.cevre.goz().x - y.x, this.cevre.goz().z - y.z),
        g = max(0, 3 - u);
      y.x -= sin(b) * g;
      y.z -= cos(b) * g;
      if (this.cevre.kisit) [y.x, y.z] = this.cevre.kisit(this, y.x, y.z);
      this.yuk = 1.05;
      this.pos.x += sin(d) * 1.3;
      this.pos.z += cos(d) * 1.3;
      if (this.cevre.kisit) [this.pos.x, this.pos.z] = this.cevre.kisit(this, this.pos.x, this.pos.z);
      this.yon = d + PI + s * 0.9;
      this.v = this.hiz0;
      const c = this.ucCember();
      if (c) {
        this.pos.x = c.x + sin(d) * c.R;
        this.pos.z = c.z + cos(d) * c.R;
        this.yon = d + (s * PI) / 2;
        this.v = this.hiz0 * max(0.55, c.R * 0.95);
        this.yuk += c.y * 0.5;
      }
      yield* this.tur_(1, s);
    } else {
      // bakılan yere yandan yürüyerek gelir
      const s = yan(),
        q = yield* this.cevre.yokla(this, [b + (s * PI) / 2, b - (s * PI) / 2, b + s * 2.3, b - s * 2.3, b + PI], min(1.5, 0.5 + this.H * 1.5));
      this.gor = 0;
      if (q.bos > 0.12) {
        this.pos.set(y.x + sin(q.yon) * q.bos, y.y, y.z + cos(q.yon) * q.bos);
        this.yon = q.yon + PI;
        this.yerles();
        yield* this.git(y.x, y.z);
      }
      yield* this.don(this.yandan(0.7));
      this.bak3();
      yield* this.bekle(0.3);
      yield* this.ot();
    }
    yield* this.yasa();
  }
  *tur_(kac, s = 1) {
    // odada tur atar; uçarken de seslenir
    const y = this.yer,
      r = 1.1,
      b0 = atan2(this.pos.x - y.x, this.pos.z - y.z),
      n = 6 * kac;
    for (let i = 1; i <= n; i++) {
      const c = this.ucCember(),
        a = c ? atan2(this.pos.x - c.x, this.pos.z - c.z) + s * 0.95 : b0 + (s * i * TAU) / 6;
      if (i === 3) {
        this.cevre.cal(this);
      }
      if (i === 4 && Math.random() < 0.5) this.h3.oyna("suzul", 2.2);
      if (c) yield* this.uc(c.x + sin(a) * c.R, 0.8 + 0.16 * sin(i * 1.4), c.z + cos(a) * c.R);
      else yield* this.uc(y.x + sin(a) * r, 0.72 + 0.22 * sin(i * 1.4), y.z + cos(a) * r);
    }
  }
  *yuruyus(kat = 1, yol = null) {
    // odada boş olan yana doğru yürür
    const y = this.yer,
      u = hypot(y.x - this.pos.x, y.z - this.pos.z);
    if (yol == null && u > 0.35 + this.H * 0.3) {
      yield* this.git(y.x, y.z, kat);
      yield* this.don(this.yandan(0.8));
      return;
    }
    const b = this.bakis(),
      s = yan(),
      L = [b + (s * PI) / 2, b - (s * PI) / 2, b + s * 2.2, b - s * 2.2, b + s, b - s],
      { yon, bos } = yield* this.cevre.yokla(this, L, yol ?? min(1.4, 0.45 + this.H * 1.4));
    if (bos < 0.3) {
      const H = this.cevre.harita?.(),
        q = H && H.bosYer(this.pos.x, this.pos.z, this.iz(), 0.4, 1.5);
      if (q) {
        yield* this.git(q[0], q[1], kat);
        yield* this.don(this.yandan(0.9));
        return;
      }
    }
    if (bos < 0.12) {
      yield* this.don(L[0]);
      return;
    }
    yield* this.git(this.pos.x + sin(yon) * bos, this.pos.z + cos(yon) * bos, kat);
    yield* this.don(this.yandan(0.9));
  }
  *yasa() {
    for (;;) {
      // kendi haline bırakılınca: bakınır, gezer, arada seslenir
      if (this.ucus) {
        yield* this.tur_(1, yan());
        continue;
      }
      yield* this.bekle(zar(0.4, 1.2));
      this.h3.bakY = 0;
      yield* this.oyna(this.sakin(), zar(2.6, 3.6));
      this.bak3();
      yield* this.bekle(zar(0.6, 1.6));
      this.h3.bakY = 0;
      yield* this.yuruyus();
      this.bak3();
      yield* this.ot();
    }
  }
  /* -- dokununca: huyuna göre üç ayrı karşılık -- */
  dokun() {
    const n = this.dokunus++ % 3;
    if (!this.ucus) this.v = 0;
    this.w = 0;
    this.basla(this.karsilik(n));
    return n;
  }
  gitYeni(p) {
    this.yer.copy(p);
    if (!this.ucus) this.pos.y = p.y;
    const s = this;
    this.basla(
      (function* () {
        if (s.ucus) {
          yield* s.uc(p.x, 0.8, p.z);
          yield* s.tur_(1, yan());
        } else {
          yield* s.git(p.x, p.z, 1.15);
          yield* s.don(s.yandan(0.7));
          yield* s.ot();
        }
        yield* s.yasa();
      })(),
    );
  }
  *karsilik(n) {
    const b = this.bakis(),
      H = this.H,
      y = this.yer;
    if (this.huy === "kus") {
      // üç ayrı uçuş: geniş dönüş, kişinin yanından süzülme, yükselip alçalma
      this.cevre.cal(this);
      const k = this.cevre.goz(),
        s = yan();
      if (n === 0) {
        this.h3.oyna("daire", 2.6);
        yield* this.tur_(1, s);
      } else if (n === 1) {
        yield* this.uc(y.x + (k.x - y.x) * 0.12 + sin(b + s * 1.5) * 1, 0.95, y.z + (k.z - y.z) * 0.12 + cos(b + s * 1.5) * 1, 1.35);
        this.h3.oyna("suzul", 2.4);
        yield* this.uc(y.x + sin(b - s * 2) * 1.3, 1.05, y.z + cos(b - s * 2) * 1.4, 1.1);
      } else {
        yield* this.uc(y.x + sin(b + PI) * 1.1, 1.35, y.z + cos(b + PI) * 1.1, 1.2);
        this.h3.oyna("dalis", 2);
        yield* this.uc(y.x + sin(b + s * 1.4) * 1.1, 0.55, y.z + cos(b + s * 1.4) * 1.1, 1.5);
        yield* this.uc(y.x + sin(b + s * 2.6) * 1.1, 0.85, y.z + cos(b + s * 2.6) * 1.1, 1.1);
      }
    } else if (this.huy === "urkek") {
      // irkilir, kaçar, uzaktan bakar, sonra yavaşça döner
      const ev = this.yer.clone();
      yield* this.oyna("irkil", 0.34);
      this.cevre.cal(this);
      const s = yan(),
        kac =
          n === 0
            ? [[b + PI + s * 0.4, 1.5]]
            : n === 1
              ? [
                  [b + (s * PI) / 2, 0.9],
                  [b + PI + s * 0.5, 1],
                ]
              : [
                  [b - (s * PI) / 2, 0.8],
                  [b + PI, 0.8],
                  [b + (s * PI) / 2, 0.8],
                ];
      for (const [a, r] of kac) {
        const q = yield* this.cevre.yokla(this, [a, a + 0.6, a - 0.6], r + H * 0.6);
        if (q.bos > 0.1) yield* this.git(this.pos.x + sin(q.yon) * q.bos, this.pos.z + cos(q.yon) * q.bos, this.h3.a.sek ? 1.5 : 2.8, 0.12);
      }
      yield* this.don(this.yandan(0.5), 1.6);
      this.bak3();
      yield* this.oyna(this.id === "tavsan" ? "dikil" : "kulak", 2.6);
      this.h3.bakY = 0;
      yield* this.git(ev.x, ev.z, 0.9);
      yield* this.don(this.yandan(0.8));
      yield* this.oyna(this.id === "keci" ? "yan" : "kulak", 2);
    } else if (this.huy === "buyuk") {
      // döner, bakar, seslenir; ürkütmez
      if (n === 0) {
        yield* this.don(this.yandan(0.55), 1.4);
        this.cevre.cal(this);
        yield* this.oyna(this.id === "fil" ? "hortum" : "kaldir", 3.2);
      } else if (n === 1) {
        this.bak3();
        this.cevre.cal(this);
        yield* this.oyna(this.id === "fil" ? "sallan" : "basSalla", 3);
        yield* this.yuruyus(1.2, 0.6 + H * 0.8);
      } else {
        yield* this.don(this.yandan(0.9), 1.4);
        yield* this.oyna(this.id === "fil" ? "ot" : "otla", 3.6);
        this.cevre.cal(this);
        yield* this.oyna("kulak", 2.2);
      }
    } else {
      // uysal: yanaşır, başını uzatır, sevdirir
      const k = this.cevre.goz(),
        S = SEVINC[this.id];
      if (n === 0) {
        const uzak = hypot(k.x - this.pos.x, k.z - this.pos.z),
          r = min(0.9, max(0, uzak - 0.85 - this.en * 0.62));
        if (r > 0.1) yield* this.git(this.pos.x + sin(b) * r, this.pos.z + cos(b) * r, 1.15);
        yield* this.don(this.yandan(0.35), 1.5);
        this.bak3();
        this.cevre.cal(this);
        yield* this.oyna("sevdir", 3.4);
      } else if (n === 1) {
        yield* this.don(this.yandan(0.75), 1.5);
        this.cevre.cal(this);
        yield* this.oyna("surtun", 3.6);
      } else {
        yield* this.don(this.yandan(0.6), 1.5);
        this.cevre.cal(this);
        for (const a of S) yield* this.oyna(a, 2);
        this.bak3();
        yield* this.oyna("sevdir", 2.2);
      }
      this.h3.bakY = 0;
    }
    yield* this.bekle(0.5);
    yield* this.yasa();
  }
  /* -- her karede -- */
  guncelle(dt) {
    this.t += dt;
    if (!this.gizli && (this.v || this.ucus || this.gor > 0 || this.t > 1)) this.gor = min(1, this.gor + dt * 2.2);
    let g = 0;
    while (this.is && g++ < 6) {
      if (this.kosul) {
        if (!this.kosul(dt)) break;
        this.kosul = null;
        dt = 0;
      }
      const r = this.is.next();
      if (r.done) {
        this.is = null;
        break;
      }
      this.kosul = r.value;
    }
    return this;
  }
  // yürüyüş yarıda kesildiyse kalan hız söner: hayvan yerken ya da dururken kaymaz
  sonum(dt) {
    if (this.ucus) return;
    if (this.t - (this.gitT ?? -9) > dt * 1.5) this.v = this.v < 0.004 ? 0 : max(yakla(this.v, 0, 8, dt), this.v - this.dn.fren * 2 * dt);
    if (this.t - (this.donT ?? -9) > dt * 1.5) this.w = abs(this.w) < 0.004 ? 0 : yakla(this.w, 0, 9, dt);
  }
  yurut(dt) {
    const h = this.h3,
      o = this.olc || 1;
    this.sonum(dt);
    this.yon += this.w * dt;
    this.pos.x += sin(this.yon) * this.v * dt;
    this.pos.z += cos(this.yon) * this.v * dt;
    h.yon = this.yon;
    h.agiz += (this.cevre.agiz(this) - h.agiz) * min(1, dt * 16);
    if (this.ucus) {
      this.yuk = max(0.45, this.yuk + this.vy * dt);
      this.yat = yakla(this.yat, -this.w * this.dn.ucYat, 3.5, dt);
      this.dal = yakla(this.dal, -atan2(this.vy, max(0.4, this.v)) * 0.7, 3, dt);
      h.kanatHiz = this.vy > 0.1 ? 1.05 : 0.85;
      h.suz = this.vy < -0.12;
    }
    h.pos.copy(this.pos).multiplyScalar(1 / o);
    const y = this.pos.y / o;
    h.guncelle(dt / Math.sqrt(o));
    if (this.ucus) {
      h.kok.position.y = (this.yer.y + this.yuk) / o;
      h.kok.rotation.set(this.dal, this.yon, this.yat, "YXZ");
    } else h.kok.position.y = y;
    h.kok.scale.setScalar(0.5 + 0.5 * yum(0, 1, this.gor));
    this.kok.visible = this.gor > 0;
    return this;
  }
  // ekrandaki dokunuş hayvana mı geldi: ışın ile gövde kutusu
  degdi(o, d) {
    this.kok.updateMatrixWorld(true);
    const M = this.kok.children[0].matrixWorld.clone().invert(),
      r = new T.Ray(o.clone().applyMatrix4(M), d.clone().transformDirection(M)),
      k = this.h3.kutu.clone().expandByScalar(0.05 + this.S * 0.05);
    if (this.ucus) ((k.min.x *= 0.6), (k.max.x *= 0.6));
    return r.intersectsBox(k);
  }
  at() {
    this.kok.removeFromParent();
    this.h3.at();
  }
}

/* ---- kalite basamakları: yavaş telefonda kendiliğinden iner ----
   kabuk: tüy kabuğu, tuy: tüy dokusu, nokta: ekran yoğunluğu, golge: gölge haritası, ara: gölge kaç karede bir çizilir, xr: AR'da çizim ölçeği, gol: yumuşak gölgenin örnek sayısı */
// bu telefonun AR'ı kamerayı ve derinliği vermiyor: bir ay hatırlanır, kamera doğrudan görüntü kipinde açılır
const bekleMs = (n) => new Promise((r) => setTimeout(r, n));
// oturumun gerçekten kapanması beklenir: three.js "end" olayında tuvalin eski boyunu geri koyar, görüntü kipi ondan sonra kurulmalı
const oturumBitir = (o) =>
  Promise.race([
    new Promise((r) => o.addEventListener?.("end", () => setTimeout(r, 30))),
    Promise.resolve(o.end?.())
      .catch(() => {})
      .then(() => bekleMs(120)),
    bekleMs(1500),
  ]);
// AR kapandıktan hemen sonra kamera kısa bir süre "meşgul" görünebilir
async function kameraAl() {
  for (let i = 0; ; i++)
    try {
      const a = await navigator.mediaDevices.getUserMedia(KAMERA_IST);
      return i < 2 ? await anaLens(a) : a;
    } catch (e) {
      if (i > 4 || !/NotReadable|TrackStart|Abort/.test(e?.name || "")) throw e;
      await bekleMs(400);
    }
}
// Android Chrome çok kameralı telefonda "arka kamera" diye çok geniş ya da yakın lensi verebilir: görüş açısı tutmaz, zemin yanlış yere serilir.
// Android'de ana arka kameranın numarası 0'dır; başkası geldiyse ona geçilir. Etiket başka biçimdeyse dokunulmaz
const LENS = /camera2?\s+(\d+),\s*facing back/i;
async function anaLens(a) {
  const no = LENS.exec(a.getVideoTracks?.()[0]?.label || "")?.[1];
  if (!no || no === "0") return a;
  let ana = null;
  try {
    ana = (await navigator.mediaDevices.enumerateDevices()).find((d) => d.kind === "videoinput" && d.deviceId && LENS.exec(d.label)?.[1] === "0");
  } catch {}
  if (!ana) return a;
  a.getTracks().forEach((t) => t.stop()); // çoğu telefon iki kamerayı birden açamaz
  const { width, height } = KAMERA_IST.video;
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: { exact: ana.deviceId }, width, height } });
  } catch {
    return navigator.mediaDevices.getUserMedia(KAMERA_IST);
  }
}
// dışarıdan gelen dokunun örnekleme ayarı bilinmez: mip'siz dokuda varsayılan ayar siyah okur
function dokuAyar(r, gl, doku) {
  r.state.bindTexture(gl.TEXTURE_2D, doku);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
function arKor(v) {
  try {
    if (v == null) return Date.now() - (+localStorage.getItem("petroomArKor") || 0) < 30 * 864e5;
    v ? localStorage.setItem("petroomArKor", Date.now()) : localStorage.removeItem("petroomArKor");
  } catch {}
  return false;
}
export const KALITE = [
  { kabuk: 0, tuy: 0, nokta: 1.15, golge: 512, ara: 2, xr: 0.75, gol: 0 },
  { kabuk: 1, tuy: 1, nokta: 1.6, golge: 768, ara: 1, xr: 0.9, gol: 16 },
  { kabuk: 2, tuy: 1, nokta: 2, golge: 1024, ara: 1, xr: 1, gol: 20 },
];
/* ---- kamera ---- */
const BOSD = () => {
  const t = new T.DataTexture(new Uint8Array([0, 0]), 1, 1, T.RGFormat);
  t.needsUpdate = true;
  return t;
};
const g0 = (g) => g.y - 1.3; // hiç ölçü yokken: ayakta tutulan telefonun yerden yüksekliği
const KAMERA_IST = { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } };
/* telefon dönerken biriken kaymalardan dikey görüş açısı (derece) ya da null. S: {a: kayma x dönme, b: dönme kare, n: ölçü sayısı}
   el de yürüdüğü için ölçü sapabilir: olağan telefon açısına (64) doğru çekilir, 57-71 dışına çıkmaz */
export function fovSez(S, asil = 64) {
  if (!S || S.n < 10 || !(S.a > 0)) return null;
  const f = (2 * Math.atan(S.b / S.a)) / D,
    g = min(1, S.b / 0.12); // dönüş azsa az güvenilir
  return f > 45 && f < 85 ? max(57, min(71, asil + (f - asil) * 0.8 * g)) : null;
}
// algılayıcının açıları (alpha, beta, gamma, ekranın dönüşü) -> kameranın duruşu; ek: yatay dönüş payı
const yonCevir = (y, ek = 0) =>
  new T.Quaternion()
    .setFromEuler(new T.Euler(y[1] * D, y[0] * D + ek, -y[2] * D, "YXZ"))
    .multiply(new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2))
    .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -y[3] * D));
// yatayda bakılan yön; telefon dümdüz aşağı bakıyorsa üst kenarının yönü
const yonAci = (q) => {
  let d = new T.Vector3(0, 0, -1).applyQuaternion(q);
  if (hypot(d.x, d.z) < 0.25) d = new T.Vector3(0, 1, 0).applyQuaternion(q);
  return atan2(d.x, d.z);
};
export class Kamera {
  // yer: tam ekran kap; cal(h): sıradaki sesi çalar, süresini verir; agiz(h): o andaki ağız açıklığı; soz(anahtar): ekrandaki ipucu
  constructor({ kap, tuval, video, cal, agiz, soz, bitti, duzeGecti }) {
    Object.assign(this, { kap, tuval, video, soz, bitti, duzeGecti });
    this.sesCal = cal;
    this.sesAgiz = agiz;
    // ekran kartı bellek yüzünden çizimi keserse three.js geri gelince kendisi sürer; birkaç saniyede gelmezse kişi hayvansız görüntüye bakıp kalmasın
    let cizT = 0;
    tuval?.addEventListener?.("webglcontextlost", (e) => {
      e.preventDefault();
      clearTimeout(cizT);
      cizT = setTimeout(() => ((cizT = 0), this.acik && this.soz("cizim")), 4000);
    });
    tuval?.addEventListener?.("webglcontextrestored", () => {
      if (!cizT && this.acik) this.dondu();
      clearTimeout(cizT);
      cizT = 0;
    });
    this.oda = { der: { value: BOSD() }, derM: { value: new T.Matrix4() }, derB: { value: new T.Vector3() }, derG: { value: 1 } };
    this.s = new T.Scene();
    this.kam = new T.PerspectiveCamera(62, 1, 0.02, 40);
    this.kare = this.kare.bind(this);
    this.isinlar = [];
    this.goz_ = new T.Vector3();
    this.isik = new Isik(this.s, this.oda);
    this.s.onBeforeRender = () => this.isik.yaz();
    const n = typeof navigator === "undefined" ? {} : navigator;
    this.kalite = (n.deviceMemory || 8) <= 2 ? 0 : (n.deviceMemory || 8) <= 4 || (n.hardwareConcurrency || 8) <= 4 ? 1 : 2;
    this.kaliteKur();
  }
  kaliteKur() {
    const k = KALITE[this.kalite],
      I = this.isik,
      g = I.g.shadow;
    I.kabuk = k.kabuk;
    I.tuy = k.tuy;
    I.golN = k.gol;
    if (g.mapSize.x !== k.golge) {
      g.mapSize.set(k.golge, k.golge);
      g.map?.dispose();
      g.map = null;
      this.golgeYeni = 1;
    }
    this.hizT = this.hizN = this.hizY = 0;
    if (this.r && !this.xr) this.boyla?.();
  }
  // kare süresi ölçülür: iki buçuk saniye boyunca yavaşsa bir basamak iner, bir daha çıkmaz (gidip gelme göze batar)
  hizOlc(ms) {
    if (!(ms > 0) || ms > 400) return; // sekme arkadaydı
    this.hizT += ms;
    this.hizN++;
    if (ms > (this.kalite > 1 ? 27 : 42)) this.hizY++;
    if (this.hizT < 2500) return;
    // AR'da ekran çoğu telefonda saniyede 30 karedir
    const yavas = this.hizT / this.hizN > (this.xr ? 40 : this.kalite > 1 ? 27 : 42) && this.hizY > this.hizN * 0.6;
    this.hizT = this.hizN = this.hizY = 0;
    if (yavas && this.kalite > 0) {
      this.kalite--;
      this.kaliteKur();
    }
  }
  // çizimin nokta yoğunluğu: kamera görüntüsü ne kadar keskinse hayvan da o kadar (daha keskini yapıştırılmış durur, telefonu da boşuna yorar)
  nokta() {
    const O = this.gorOlc,
      n = min(globalThis.devicePixelRatio || 1, KALITE[this.kalite].nokta);
    return O?.s ? min(n, max(1.3, Math.round((5 * O.vpc) / O.s) / 10)) : n;
  }
  // ölçülecek parçanın yeri: karenin orta ve alt yanında gezer
  keskinYer(w, h, n, i) {
    return [Math.floor((w - n) * [0.5, 0.2, 0.8, 0.35, 0.65][i % 5]), Math.floor((h - n) * [0.55, 0.75, 0.4, 0.9][i % 4])];
  }
  keskinBak(px, n, vpc) {
    const O = keskinlik(px, n, (this.gorOlc ||= {}));
    O.n = (O.n || 0) + 1;
    O.vpc = vpc;
    if (O.gren != null) this.isik.hedef.grenO = max(0.004, min(0.034, O.gren / 255 / 0.41));
  }
  // kamera görüntüsünden küçük bir parça olduğu gibi alınır; hayvan gelmeden birkaç kez, sonra seyrek
  keskinOlc() {
    const V = this.video,
      O = this.gorOlc;
    if ((O?.n || 0) > 24 || this.xr) return;
    const c = (this.parcaT ||= document.createElement("canvas")),
      n = 160,
      [x, y] = this.keskinYer(V.videoWidth, V.videoHeight, n, O?.n || 0);
    if (V.videoWidth < n || V.videoHeight < n) return;
    if (c.width !== n) c.width = c.height = n;
    try {
      const k = c.getContext("2d", { willReadFrequently: true });
      k.drawImage(V, x, y, n, n, 0, 0, n, n);
      const px = k.getImageData(0, 0, n, n)?.data;
      if (px?.length === n * n * 4) this.keskinBak(px, n, min(V.videoWidth / innerWidth, V.videoHeight / innerHeight));
    } catch {
      return;
    }
    // hayvan ekrandayken yoğunluk ancak çok saptıysa değişir
    const N = this.nokta(),
      e = this.r?.getPixelRatio?.() ?? N;
    if (abs(N - e) > (this.canli ? 0.35 : 0.05)) this.boyla?.();
  }
  static async xrVar() {
    try {
      return !!navigator.xr && !arKor() && (await navigator.xr.isSessionSupported("immersive-ar"));
    } catch {
      return false;
    }
  }
  /* -- ısınma ve temizlik: shader takılması ve bellek artışı -- */
  // derlenmiş shader'lar elde tutulur: son kullanan eşya kalkınca silinip yeniden derlenmesi takılma yapar
  programTut() {
    // ShaderMaterial'ın programı tutulmaz: three onu malzemeyle birlikte unutur, sıradaki hayvanın gözü yeniden derlenir; tutulanlar hiç işe yaramadan birikirdi
    for (const p of this.r.info?.programs || [])
      if (!p.tut && p.type !== "ShaderMaterial") {
        p.tut = 1;
        p.usedTimes++;
      }
  }
  // hayvan ve eşyalar daha görünmeden (yer aranırken) shader'ları derlenir, dokuları karta yüklenir
  async isit(c) {
    const r = this.r;
    if (!r?.compileAsync) return;
    const E = c.isitma?.(),
      s = this.s;
    let rt = null;
    try {
      // yavaş telefonda hayvan derleme bitmeden konabilir: ısınan eşyalar (havuz, top, balon) üstünde yığın hâlinde görünmesin
      if (E) ((E.visible = false), c.kok.add(E));
      const b = r.compileAsync(c.kok, this.kam, s);
      r.compile(s, this.kam);
      this.programTut();
      await b;
      if (this.bekleyen !== c || c.kok.parent) return;
      // ekranın dışında küçük bir çizim: gölge shader'ları, dokular, su yansıması
      rt = new T.WebGLRenderTarget(4, 4);
      rt.isXRRenderTarget = true; // ekranla aynı shader kullanılsın
      rt.texture.colorSpace = r.outputColorSpace;
      const L = [],
        x = r.xr.enabled,
        g = c.kok.visible,
        o = r.getRenderTarget(),
        a = r.shadowMap.autoUpdate;
      c.kok.traverse((m) => {
        if (m.frustumCulled) (L.push(m), (m.frustumCulled = false));
      });
      s.add(c.kok);
      c.kok.visible = r.shadowMap.autoUpdate = true;
      if (E) E.visible = true;
      r.xr.enabled = false;
      r.setRenderTarget(rt);
      try {
        r.render(s, this.kam);
      } finally {
        r.setRenderTarget(o);
        r.xr.enabled = x;
        r.shadowMap.autoUpdate = a;
        c.kok.visible = g;
        s.remove(c.kok);
        for (const m of L) m.frustumCulled = true;
      }
      this.programTut();
    } catch {
      // ısınma olmazsa ilk karede derlenir
    } finally {
      rt?.dispose();
      if (E) {
        E.removeFromParent();
        this.supur(E);
      }
    }
  }
  // sahneden kalkan eşyaların çizim belleği geri verilir; aynı eşya yeniden gelirse kendiliğinden yeniden yüklenir
  supur(tek) {
    const eski = this.gorulmus || new Map(),
      yeni = new Map(),
      bak = (x) => {
        if (x.geometry) yeni.set(x.geometry, 1);
        if (x.isInstancedMesh) yeni.set(x, 1);
        for (const m of [x.material].flat())
          if (m) {
            yeni.set(m, 1);
            for (const d of ["map", "normalMap", "alphaMap"]) if (m[d]) yeni.set(m[d], 1);
          }
      };
    if (tek) {
      tek.traverse(bak);
      for (const o of yeni.keys()) o.dispose();
      return;
    }
    this.s.traverse(bak);
    this.bekleyen?.kok.traverse(bak);
    for (const o of eski.keys()) if (!yeni.has(o)) o.dispose();
    this.gorulmus = yeni;
    this.programTut();
  }
  cizici() {
    if (this.r) return this.r;
    const r = (this.r = new T.WebGLRenderer({ canvas: this.tuval, alpha: true, antialias: true }));
    r.setClearColor(0, 0);
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.sortObjects = true;
    r.xr.enabled = true;
    return r;
  }
  // önce dokunuş izni gereken işler: çağıran, parmak dokunuşunun içinden çağırır
  async ac(xr) {
    // izin penceresi ve ARCore kurulumu sayfayı arkaya atabilir: o sırada sayfa odayı kapatmaz, kamera ikinci kez açılmaz
    const no = (this.aciliyor = (this.aciliyorNo = (this.aciliyorNo || 0) + 1));
    try {
      return await this.ac_(xr);
    } finally {
      if (this.aciliyor === no) {
        this.aciliyor = 0;
        if (globalThis.document?.hidden) this.uyu();
      }
    }
  }
  async ac_(xr) {
    this.arNeden = "";
    xr &&= !arKor(); // bu oturumda AR'ın odayı göremediği anlaşıldıysa bir daha denenmez
    this.acik = true;
    this.son = 0;
    this.bekleyen = null;
    this.zemin = null;
    this.dur = 0;
    this.haritaKur(xr);
    this.gozKur();
    if (xr)
      try {
        return await this.acXr();
      } catch (e) {
        const o = this.xr;
        this.xr = null;
        if (o) await oturumBitir(o); // yarıda kalan oturum açık kalmaz
        // AR'a izin verilmediyse de düz kamera denenir: kameraya da izin yoksa aynı hata oradan gelir
        this.arNeden = { KorAR: "odayı göremiyor", NotAllowedError: "izin yok" }[e?.name] || String(e?.name || e).slice(0, 24);
        if (!this.acik) return "kapandi";
      }
    this.haritaKur(false);
    const no = this.gozNo;
    return this.acVideo().catch((e) => {
      if (no === this.gozNo) this.gozKapat(); // izin verilmedi: gözün işçisi boşuna açık kalmaz
      throw e;
    });
  }
  haritaKur(xr) {
    this.harita = xr ? new Harita() : new Harita({ zemin: 0, unutma: 8 });
    this.goru = this.tohum = this.dokunAra = this.maske = this.sanal = this.izYer = null;
    this.goruN = this.bekT = 0;
    this.gorular = [];
    this.yonIpucu = null;
    this.acikYok = 0;
    this.bekSoz = this.dokunBekle = this.tasin = null;
    this.doner = new Doner();
    if (this.fovS) this.fovS.q = null;
    this.izci = new Izci();
    this.duzG = null;
    this.model = null;
    this.olcT = this.gorT = this.izT = this.itT = 0;
    this.yelpaze = [];
    this.saat = this.takB = this.gizB = this.yarT = 0;
    this.cikDene = -99;
    if (this.bekci) ((this.bekci.N = new Nesneler({ kayar: !xr })), (this.bekci.Y = null));
    else
      this.bekci = new Bekci({
        kayar: !xr,
        yaz: (N) => {
          // yer aranırken haritaya yazılmaz (kaba ayak izi görülen boş yeri daraltır, etiketler yeter); hayvan konunca yazılır
          this.nesneBek = !this.canli;
          if (this.canli) this.harita.nesneKoy(N.engeller());
          this.harita.tvL = N.tv();
        },
      });
  }
  /* -- odayı gören göz (oda.js): kamera açılınca hemen yüklenir; saniyede en çok bir kare, oda öğrenilince seyrek -- */
  gozKur() {
    this.gozcu?.kapat?.();
    this.gozcu = null;
    this.gozNo = (this.gozNo || 0) + 1;
    this.gozDurum = "yukleniyor";
    this.gozMesgul = false;
    this.gozT = 0.5; // yön algılayıcısının ilk sözü beklenir
    this.gozHata = 0;
    // göz hâlâ inerken kapatılıp yeniden açıldıysa süren açılış beklenir: 14 MB ikinci kez inmez, iki işçi birden çalışmaz
    if (this.gozAcan) return;
    this.gozYol = 0;
    const ilerle = (v) => (this.gozYol = v),
      bekler = () => ((this.gozAcan = false), this.acik && this.gozDurum === "yukleniyor");
    this.gozAcan = true;
    (this.odaci ? this.odaci() : ikiGozAc(() => odaciAc({ ilerle }))).then(
      (m) => {
        if (!bekler()) return m?.kapat?.();
        if (!m || m.yok) this.gozDurum = "yok";
        else {
          this.gozcu = m;
          this.gozDurum = "acik";
          // göz geç geldiyse ona da yer arayacak zaman verilir
          if (this.bekleyen && this.bekT > 2) ((this.bekT = 1), (this.bekSoz = null));
        }
        // "Büyükler için" yazısında görünür: gerçek telefonda gözün hâli
        globalThis.petroomGoz = {
          durum: this.gozDurum,
          neden: m?.yok || "",
          get ms() {
            return Math.round(m?.ms || 0);
          },
        };
      },
      () => {
        if (bekler()) this.gozDurum = "yok";
      },
    );
  }
  gozKapat() {
    this.gozNo = (this.gozNo || 0) + 1;
    this.gozcu?.kapat?.();
    this.gozcu = null;
    this.gozDurum = "yok";
  }
  // karenin çekildiği andaki bakış; u, v kameranın bütün karesidir (ekranda kırpılan kenarlar dahil)
  bakisim(P, q, goz, fx = 1, fy = 1) {
    const TP = P.clone().invert(),
      tq = q.clone().invert(),
      a = new T.Vector3();
    return {
      goz: { x: goz.x, y: goz.y, z: goz.z },
      q: [q.x, q.y, q.z, q.w],
      t: [1 / P.elements[0] / fx, 1 / P.elements[5] / fy], // karenin yarı eni ve boyu (tanjant)
      isin: (u, v) => {
        a.set((u * 2 - 1) / fx, (1 - v * 2) / fy, 0.5)
          .applyMatrix4(TP)
          .applyQuaternion(q)
          .normalize();
        return { x: a.x, y: a.y, z: a.z };
      },
      ekran: (x, y, z) => {
        a.set(x, y, z).applyQuaternion(tq);
        if (a.z > -0.05) return null;
        a.applyMatrix4(P);
        return [(a.x * fx + 1) / 2, (1 - a.y * fy) / 2];
      },
    };
  }
  // ekranın dikey görüş açısı: kameranın uzun kenarı 64 derece görür; yan tutulan telefonda ve geniş ekranda (tablet) görüntünün üstü altı kırpılır
  fovAsil() {
    const V = this.video,
      dik = innerWidth < innerHeight,
      [w, h] = V?.videoWidth ? [V.videoWidth, V.videoHeight] : dik ? [9, 16] : [16, 9],
      pay = min(1, (innerHeight * w) / (innerWidth * h)); // karenin ekranda görünen boyu
    if (dik && h >= w && pay > 0.9) return this.fovD || 64; // görüntü yan geldiyse (bazı tabletler) ekranın boyu karenin kısa kenarıdır
    if (this.resimde) return dik ? 64 : 42;
    return (2 * Math.atan(Math.tan(32 * D) * min(1, h / w) * pay)) / D;
  }
  // ekranın, kameranın bütün karesinde kapladığı pay
  gorunen() {
    const V = this.video,
      o = max(innerWidth / V.videoWidth, innerHeight / V.videoHeight);
    return [min(1, innerWidth / (V.videoWidth * o)) || 1, min(1, innerHeight / (V.videoHeight * o)) || 1];
  }
  // videonun bütün karesi (y0: yalnız ondan aşağısı), gözün istediği boyda
  async butunKare(y0 = 0) {
    const V = this.video;
    if (!V || V.readyState < 2 || !V.videoWidth) return null;
    const [w, h] = boyut(V.videoWidth, V.videoHeight * (1 - y0)); // kare kendi biçiminde kalır: ezilen koltuk tanınmaz
    // önce tuval: izleyiciyle (gorus) aynı yol, aynı an. createImageBitmap sonraki kareyi verebilir (duruş eskide kalır), bazı Android'lerde dönük video karesinin yönünü de şaşırabilir
    const tuval = () => {
        const c = (this.gozTuval ||= document.createElement("canvas"));
        if (c.width !== w || c.height !== h) ((c.width = w), (c.height = h));
        const x = c.getContext("2d", { willReadFrequently: true });
        x.imageSmoothingQuality = "medium"; // varsayılan küçültme noktaları atlar: halı ve parke gürültüye döner
        x.drawImage(V, 0, V.videoHeight * y0, V.videoWidth, V.videoHeight * (1 - y0), 0, 0, w, h);
        return x.getImageData(0, 0, w, h);
      },
      bit = () =>
        createImageBitmap(V, 0, Math.round(V.videoHeight * y0), V.videoWidth, Math.round(V.videoHeight * (1 - y0)), {
          resizeWidth: w,
          resizeHeight: h,
          resizeQuality: "medium",
        });
    for (const yol of this.kareBit ? [bit, tuval] : [tuval, bit])
      try {
        const k = await yol();
        if (k) return k;
      } catch {}
    return null;
  }
  gozBak(dt) {
    if (this.serBek) {
      const [g, H] = this.serBek;
      this.serBek = null;
      if (H === this.harita) {
        gozSer(g, H, this.saat);
        if (!g.y0) this.hayvanDenetle();
      }
      return;
    }
    if (this.gozDurum !== "acik" || this.gozMesgul || this.resimde || (this.gozT -= dt) > 0) return;
    if (this.donHiz > 0.9) return;
    const H = this.harita,
      xr = this.xr;
    // yer aranırken iki karede bir, karenin alt üçte ikisine yakından bakılır
    const y0 = this.bekleyen && this.goru && !this.gorular[0]?.y0 ? 1 / 3 : 0;
    let P, q, B, der, kare, ek;
    if (xr) {
      const v = this.xrV,
        oturum = this.xr;
      if (!v?.camera || this.xrDene) return;
      try {
        // doku yalnız bu karenin içinde geçerlidir; noktaları bir iki kare sonra gelir
        kare = Promise.resolve(this.kucukXr(v)).then((k) => {
          this.xrOkundu = true;
          this.xrHata = 0;
          if (!y0 || !k.data) return k;
          const i = Math.round(k.height * y0);
          return new ImageData(k.data.slice(i * k.width * 4), k.width, k.height - i);
        });
      } catch {
        kare = Promise.reject(0);
      }
      kare = kare.catch(() => {
        // tek bir okunamayan kare gözü kapatmaz; hep okunamıyorsa derinlik varsa onunla, yoksa görüntü kipiyle sürer (xrDenetle)
        if (++this.xrHata >= 5 && this.xr === oturum && this.derVar && this.derSus < 8) this.gozKapat();
        return null;
      });
      P = new T.Matrix4().fromArray(v.projectionMatrix);
      q = new T.Quaternion().copy(this.yonX);
      der = this.derAl(v);
      B = this.bakisim(P, q, this.goz_);
    } else {
      P = this.kam.projectionMatrix.clone();
      q = this.kam.quaternion.clone();
      kare = this.butunKare(y0);
      if (!y0) ek = this.kareAni?.(); // oda tanıma: gözün gördüğü anın gri karesi, sınıflarıyla eşleşsin
      B = this.bakisim(P, q, this.goz_, ...this.gorunen());
    }
    const no = this.gozNo,
      an = this.saat;
    this.gozMesgul = true;
    Promise.resolve(kare)
      .then((k) => k && this.gozcu.bak(k))
      .then((R) => {
        if (no !== this.gozNo || !this.acik) return;
        this.gozMesgul = false;
        if (H !== this.harita) return;
        if (!R) {
          this.gozT = 0.4;
          if (this.gozcu.hata && ++this.gozHata > 3) this.gozKapat();
          return;
        }
        this.gozHata = 0;
        if (xr && this.tersMi(R, B)) return;
        supheli(R); // zemin sanılan sehpa, yorgan ayıklanır
        masaAlti(R); // cam masanın içinden görünen yer de
        if (y0) R = kesitAc(R, y0);
        else if (!xr && !this.yonum) B = this.egimSez(R, B, P, q);
        this.goruldu({ ...R, ...B, ek, der: der || null, an, zemin: xr ? H.zemin : 0 });
        // ilk karelerde sık, hayvan konunca seyrek; bilinmeyen yere dönülünce yeniden sık bakar. Yavaş telefon dinlenerek bakar
        const ms = (this.gozcu.ms || 0) / 1000;
        this.gozT = this.bekleyen || !this.canli ? max(0.2, 0.8 - ms) : max(ms * 2, this.goruN < 12 ? 1.6 : 3.5);
      })
      .catch(() => no === this.gozNo && this.gozKapat());
  }
  // AR kamerasının dokusu standartta hangi ucundan başladığı yazılmayan bir dokudur: zemin üç kez ufkun üstünde çıkarsa resim baş aşağıdır, çevrilir
  tersMi(R, B) {
    let a = 0,
      u = 0;
    for (let y = 1; y < R.h; y += 3)
      for (let x = 1; x < R.w; x += 3) if (R.S[y * R.w + x] === 1) B.isin((x + 0.5) / R.w, (y + 0.5) / R.h).y > 0.03 ? u++ : a++;
    this.xrTersN = u > 20 && u > a * 2 ? this.xrTersN + 1 : 0;
    if (this.xrTersN < 3) return u > 20 && u > a * 2;
    this.xrTersN = 0;
    this.xrTers = !this.xrTers;
    return true;
  }
  // parmakla gösterilen yerin çevresinde gözün yatak, masa dediği noktalar zemin olur; yoksa hayvan orada parça parça örtülür
  parmakYer(g) {
    const H = this.harita,
      [X, Z] = H.parmak,
      y = H.zemin - g.goz.y;
    for (let j = 0, i = 0; j < g.h; j++)
      for (let k = 0; k < g.w; k++, i++) {
        const s = g.S[i];
        if (s === 1 || s === 3 || (s > 8 && s < 11)) continue; // koltuk, kişi, hayvan kalır
        const d = g.isin((k + 0.5) / g.w, (j + 0.5) / g.h);
        if (d.y > -0.05) continue;
        const t = y / d.y;
        if (hypot(g.goz.x + d.x * t - X, g.goz.z + d.z * t - Z) < 0.9) ((g.S[i] = 1), (g.G[i] = 200));
      }
  }
  goruldu(g) {
    if (this.harita.parmak && this.harita.zemin != null) this.parmakYer(g);
    const H = this.harita,
      m = gozTemizle(g, g.isin);
    g.M = m.M;
    g.oran = m.oran;
    g.alt = m.alt;
    if (!g.y0) this.goru = g; // herkesin baktığı, bütün karedir
    this.gorular = [g, ...(this.gorular || [])].slice(0, 5);
    this.goruN = (this.goruN || 0) + 1;
    // ölçen telefonda zeminin yüksekliğine göz de oy verir: masanın üstü zemin sanılmaz
    if (this.xr && g.der)
      for (let y = 2; y < g.h; y += 4)
        for (let x = 2; x < g.w; x += 4) {
          const s = g.M[y * g.w + x],
            p = s === 1 && g.der((x + 0.5) / g.w, (y + 0.5) / g.h);
          if (p) (H.yataySay(p[1], 0.4), H.gozOy(p[1], 0.3));
        }
    this.serBek = H.zemin != null && [g, H]; // yere serme sonraki kareye kalır: tek karede iki ağır iş olmasın
  }
  // ölçülen yatay yüzeyi göz ne sanıyor
  zeminOyla(p) {
    const g = this.goru;
    if (!g || this.saat - g.an > 6) return;
    const q = g.ekran(p.x - g.goz.x, p.y - g.goz.y, p.z - g.goz.z);
    if (!q || q[0] < 0.02 || q[1] < 0.02 || q[0] > 0.98 || q[1] > 0.98) return;
    const i = Math.floor(q[1] * g.h) * g.w + Math.floor(q[0] * g.w);
    if (g.M[i] === 1) this.harita.gozOy(p.y, 1);
    else if (g.M[i] === 2) this.harita.gozOy(p.y, -1);
  }
  // yön algılayıcısı yoksa eğim gözden kestirilir: zeminin bittiği uzak duvar dibi üç metre kadar ötededir
  egimSez(R, B, P, q) {
    const { M, w, h } = gozTemizle(R),
      L = [];
    for (let x = 0; x < w; x++) {
      let t = -1;
      for (let y = 0; y < h && t < 0; y++) if (M[y * w + x] === 1) t = y;
      if (t >= 0) L.push(t / h);
    }
    if (L.length < w * 0.12) return B;
    L.sort((a, b) => a - b);
    const v = L[Math.floor(L.length * 0.12)],
      fy = this.gorunen()[1],
      ust = Math.atan((1 - 2 * v) / fy / P.elements[5]), // eksenin üstünde kalan açı
      e = max(-62 * D, min(-9 * D, v < 0.03 ? -52 * D : -22 * D - ust)),
      s = this.sanal,
      f = e - new T.Euler().setFromQuaternion(q, "YXZ").x,
      k = this.canli ? 0 : this.goruN ? 0.3 : 1;
    if (!k || !s) return B;
    s.kx += f * k;
    s.x += f * k;
    if (abs(f * k) > 0.004) ((this.izci.L = []), (this.izci.AN = [])); // köşelerin yeri eski eğimle yazılmıştı
    const E = new T.Euler().setFromQuaternion(q, "YXZ");
    E.x += f * k;
    return this.bakisim(P, new T.Quaternion().setFromEuler(E), B.goz, ...this.gorunen());
  }
  // gözün zemini o anki ekranda: 1 zemin. Eşya yeri, izleme ve kuşun konacağı kenar buna bakar
  goruMaske(w, h) {
    const g = this.goru,
      K = new Uint8Array(w * h),
      y0 = -this.goz_.y;
    let say = 0;
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++) {
        const d = this.isin2((x + 0.5) / w, (y + 0.5) / h);
        if (d.y > -0.05) continue;
        const t = y0 / d.y;
        if (gozde(g, this.goz_.x + d.x * t, this.goz_.z + d.z * t, 0) === 1) ((K[i] = 1), say++);
      }
    return { K, w, h, oran: say / (w * h) };
  }
  // zeminin rengi gözün gösterdiği yerden öğrenilir: göz sonradan kapanırsa renkle sürdürülür
  renkOgren(px, W, H, m) {
    const s = [0, 0, 0],
      k = [0, 0, 0];
    let n = 0;
    for (let y = 0; y < H; y += 2)
      for (let x = 0; x < W; x += 2) {
        if (!m.K[Math.floor((y / H) * m.h) * m.w + Math.floor((x / W) * m.w)]) continue;
        const i = (y * W + x) * 4,
          t = px[i] + px[i + 1] + px[i + 2],
          c = [t / 3, (255 * (px[i] - px[i + 1])) / (t + 30), (255 * (px[i + 1] - px[i + 2])) / (t + 30)];
        for (let q = 0; q < 3; q++) ((s[q] += c[q]), (k[q] += c[q] * c[q]));
        n++;
      }
    if (n > 40) this.model = { m: s.map((v) => v / n), s: k.map((v, q) => min(q ? 6 : 30, Math.sqrt(max(0, v / n - (s[q] / n) ** 2)))) };
  }
  /* -- konma: hayvan ancak görülen zemine, sığdığı en geniş yere konur -- */
  konSec() {
    const c = this.bekleyen,
      H = this.harita,
      g = this.goru,
      t = this.bekT;
    if (!g || this.goruN < 2 || H.zemin == null || this.saat - this.gorular[0].an > max(5, ((this.gozcu?.ms || 0) / 1000) * 1.6 + 2)) return null; // yavaş telefonda son BÜTÜN kare 5 sn'den eski olabilir; en yeni bakışa bakılır
    // bir bakışın zemin dediğine öbürü eşya diyorsa göz emin değildir (telefonun eğilmesi sayılmaz: yerdeki aynı noktalar karşılaştırılır); iki kare ancak birbirini tam tutuyorsa yeter
    const G = this.gorular.slice(0, 3),
      erken = this.goruN < 3;
    if (G.some((q, i) => i && gozUyum(G[0], q, H.zemin) < (erken ? 0.9 : t > 4 ? 0.5 : 0.78)) || // uzun sürdüyse bütün kare değil, hayvanın basacağı yer her bakışta zemin olsun yeter (konBul)
       (erken && G[0].alt < 0.12)) return null;
    const q = this.xr ? this.yonX : this.kam.quaternion,
      d = new T.Vector3(0, 0, -1).applyQuaternion(q),
      { en, gen, S } = this.tamBoy(c),
      B = this.ekranBak(),
      alan = bosAlan(H, this.goz_),
      dene = (s, dar, tam = 1) =>
        konBul(H, {
          goz: this.goz_,
          bak: atan2(d.x, d.z),
          en: en * s,
          gen: gen * s,
          goru: G,
          alan,
          dar,
          yakin: t > 5, // başka yer yoksa eşyanın hemen ardı da olur: ayaklarının altı görünsün yeter
          enAz: t > 3.8 ? 0.62 : 0.8, // aşağı bakan telefonda boş yer ayak dibinde olabilir
          dolu,
          ideal: max(1.25, min(2.4, 1 + max(en, S) * s * 1.1)),
          gorunur: (x, z) => this.ekranaSigar(B, x, z, en * s * tam, S * s, t > 3.2), // dar yerde yüzü ya da yarım yanı dönük durur
        }),
      dolu = this.esyaIzi();
    // en büyük boydan başlanır; ilk saniyelerde görülen yer daha açılabilir, çok küçülmek için beklenir
    const L = this.olcekler(c);
    for (const s of L) {
      if (t < 2.6 && s < L[0] * 0.55 && s > L.at(-1) * 1.3) break;
      const p = dene(s, 0);
      if (p && (!erken || p.ac > max(en, gen) * s * 0.5 + 0.2)) return { ...p, s };
    }
    // önce yan dönünce de bütün gövdesi ekrana sığan (daha küçük) boy denenir, yüzü dönük sığması ancak sonra yeter
    if (t > 2.3)
      for (const tam of t > 3.8 ? [1, 0.65] : [1])
        for (const s of t > 3.2 ? this.darOlcek(L, en) : L.slice(-3)) {
          const p = dene(s, t > 4 ? 2 : 1, tam);
          if (p) return { ...p, s };
        }
    // sığacak yer henüz görülmediyse en geniş boşluğun yanı söylenir: o yana dönünce gerisi de görülür
    if (t > 2.4) {
      const r = max(gen * 0.5, en * 0.2) * L.at(-1) + (t > 4 ? 0.03 : 0.08);
      this.yonIpucu = this.bosYon(alan, dolu, r, d, B) || this.bosYon(alan, dolu, 0.07, d, B);
    }
    return null;
  }
  // ekranda sığacak yer yokken az önce görülmüş en geniş boş zemin ne yanda: "sol" | "sag" | "asagi" | null
  bosYon({ N, x0, z0, D: U }, dolu, R, d, B) {
    const g = this.goz_,
      b = atan2(d.x, d.z);
    let iyi = null;
    for (let i = 0; i < N * N; i++) {
      if (U[i] < R) continue;
      const x = x0 + (i % N) * HUCRE,
        z = z0 + Math.floor(i / N) * HUCRE,
        u = hypot(x - g.x, z - g.z);
      if (u < 0.6 || u > 3 || dolu(x, z)) continue;
      const a = sar(atan2(x - g.x, z - g.z) - b),
        p = U[i] - 0.1 * abs(a);
      if (!iyi || p > iyi.p) iyi = { p, a, k: B.ekran(x - g.x, this.harita.zemin - g.y, z - g.z), e: atan2(this.harita.zemin - g.y, u) - Math.asin(d.y) };
    }
    if (!iyi) return null;
    // ekranın neresinde: kenardaysa o yana, ortada ama alttaysa aşağı
    if (iyi.k) return iyi.k[0] < 0.3 ? "sol" : iyi.k[0] > 0.7 ? "sag" : iyi.k[1] > 0.78 ? "asagi" : null;
    if (iyi.e < -0.2 && abs(iyi.a) < 0.5) return "asagi";
    return iyi.a > 0.2 ? "sol" : iyi.a < -0.2 ? "sag" : null;
  }
  // dar odada en küçük ölçeğin de altına inilir: gövdesi 35 cm'den kısa olmadan
  darOlcek(L, en) {
    const k = L.at(-1);
    return [...L.slice(-3), ...[0.85, 0.7].map((q) => q * k).filter((s) => en * s > 0.35)];
  }
  // tanınan eşyanın ayak izi doludur, üstü zemin gibi görünse de (cam, parlak masa). Masanın izi neredeyse bütünüyle, öbürlerinin kaba ölçülen kenarı biraz içeriden sayılır
  esyaIzi() {
    const L = (this.bekci?.N?.engeller?.() || [])
      .filter((n) => !n.oynar && !n.tahmin && !n.asili)
      .map((n) => {
        const pay = n.ad === "dining table" ? 0.06 : 0.12;
        return { x: n.x, z: n.z, s: sin(n.yon), c: cos(n.yon), a: n.en / 2 - pay, b: n.der / 2 - pay, koltuk: n.ad === "couch" };
      })
      .filter((n) => n.a > 0 && n.b > 0);
    const P = this.harita.parmak;
    return (x, z) => !(P && hypot(x - P[0], z - P[1]) < 0.9) && L.some((n) => !(n.koltuk && this.harita.gorduk(x, z)) && abs((x - n.x) * n.c - (z - n.z) * n.s) < n.a && abs((x - n.x) * n.s + (z - n.z) * n.c) < n.b);
  }
  /* -- ev boyu: hayvanın ölçeği (c.olcek, 0..1) görülen boş zemine ve ekrana uydurulur, konunca değişmez -- */
  // bugünkü yaşında, ölçeği 1 iken boyu
  tamBoy(c) {
    const b = c.asil ? c.can.boy() : 1,
      A = c.asil || c.tam || c;
    return { en: c.ucus ? 0.75 * b : A.en * b, gen: c.ucus ? 0.4 * b : A.gen * b, S: A.S * b };
  }
  // denenecek ölçekler, büyükten küçüğe. O odada daha önce durduysa eski boyu önce gelir (yer genişse ziyarette onda bir büyür)
  olcekler(c) {
    const b = c.asil ? c.can.boy() : 1,
      S = (c.asil || c.tam || c).S,
      az = min(1, ((0.22 + 0.2 * S) / S) * (max(0.7, b) / b)), // minik ama şirin: fil 46, zürafa 56, köpek 35 cm
      k = c.can?.odaOlcek,
      L = k ? [min(1, k * 1.1), k] : [];
    for (let s = k ? k * 0.88 : 1; s > az * 1.05; s *= 0.88) L.push(s);
    if (!k || k > az) L.push(az);
    return L;
  }
  olcekKoy(c, s) {
    if (!c.asil) return c.olcekle(s);
    c.olcek = s;
    if (!(c.can.odaOlcek >= s)) c.can.odaOlcek = +s.toFixed(3);
  }
  ekranBak() {
    return this.xr
      ? this.bakisim(new T.Matrix4().fromArray(this.xrV.projectionMatrix), this.yonX, this.goz_)
      : { ekran: (x, y, z) => this.ekran(x, y, z) };
  }
  // orada duran gövde bütünüyle ekranda mı ve ekranı doldurmuyor mu (yan dönse de)
  ekranaSigar(B, x, z, en, boy, dar = false) {
    const g = this.goz_,
      y = (this.harita?.zemin ?? 0) - g.y,
      dx = x - g.x,
      dz = z - g.z,
      u = hypot(dx, dz) || 1,
      a = (dx / u) * en * 0.5,
      b = (dz / u) * en * 0.5,
      L = [
        B.ekran(dx - b, y, dz + a),
        B.ekran(dx + b, y, dz - a),
        B.ekran(dx - a * 0.8, y, dz - b * 0.8),
        B.ekran(dx, y + boy, dz),
        B.ekran(dx - b, y + boy, dz + a),
        B.ekran(dx + b, y + boy, dz - a),
      ];
    // dar odada hayvan daha yakında durur: ekranı biraz daha doldurabilir, ayağı alt kenara yaklaşabilir. En alttaki düğme şeridi (96 px) ayağını örtmez
    const alt = min(dar ? 0.96 : 0.93, 1 - (dar ? 78 : 96) / max(400, globalThis.innerHeight || 844));
    if (!L.every((p) => p && p[0] > 0.02 && p[0] < 0.98 && p[1] > 0.06 && p[1] < alt)) return false;
    return abs(L[0][0] - L[1][0]) < (dar ? 0.88 : 0.74) && L[2][1] - L[3][1] < (dar ? 0.46 : 0.4);
  }
  // verilen yerde ekrana ve boş zemine sığan en büyük ölçek; sığmıyorsa en küçüğü (sigdi: 0)
  boyUydur(c, x, z) {
    const H = this.resimde ? null : this.harita,
      { en, gen, S } = this.tamBoy(c),
      B = this.ekranBak(),
      L = this.olcekler(c);
    for (const s of L) if (this.ekranaSigar(B, x, z, en * s, S * s) && !H?.kapali(x, z, max(gen * 0.5, en * 0.45) * s + 0.05)) return { s, sigdi: 1 };
    return { s: L.at(-1), sigdi: 0 };
  }
  // yer aranırken ne yapılacağı söylenir; uzun sürerse yer parmakla gösterilir
  bekleSoz(dt) {
    this.bekT = (this.bekT || 0) + dt;
    const g = this.goru,
      // ilk kullanımda göz iner: ne kadarı indiği görünür, beklemek istemeyen yere dokunur
      yuk = this.gozDurum === "yukleniyor" && this.bekT > 1.2;
    if (yuk) {
      const y = Math.round(20 * (this.gozYol || 0)) * 5;
      this.dokunBekle = this.bekT > 7.5;
      if (this.bekSoz === "yukle" && y === this.yukY && this.bekT - dt < 7.5 === this.bekT < 7.5) return;
      this.bekSoz = "yukle";
      this.yukY = y;
      this.soz("yukle", y, this.dokunBekle);
      return;
    }
    const s =
      innerWidth > innerHeight && innerHeight < 520 && !this.resimde && this.bekT < 7.5
        ? "dik" // yan tutulan telefon yerin ancak ince bir şeridini görür
        : this.bekT > (this.yonIpucu ? 10.5 : 7.5) || (this.gozDurum === "yok" && (!this.xr || !this.derVar || this.bekT > 9))
        ? "dokun"
        : !g
          ? this.bekT > 3.4
            ? "bakiyor" // göz daha yükleniyor ya da telefon yavaş
            : "bak"
          : g.oran < (this.bekT < 5 ? 0.14 : 0.05) && !(this.yonIpucu && this.bekT > 3)
            ? "ara"
            : (this.bekT > 3.8 || (this.yonIpucu && this.bekT > 3 && g.oran < 0.14)) && this.goruN > 2
              ? "dar"
              : "gez";
    this.dokunBekle = s === "dokun" || this.bekT > 7.5; // yanı söylenirken de dokunulabilir
    const yon = s === "dar" ? this.yonIpucu || null : null;
    if ((s === this.bekSoz && yon === this.bekYon) || (this.bekSoz && this.bekT - this.bekSozT < 1.5)) return;
    this.bekSoz = s;
    this.bekYon = yon;
    this.bekSozT = this.bekT;
    this.soz(s, yon);
  }
  // yer aranırken yere dokunuldu: orası zemindir
  yereDokun(o, d) {
    if (!this.bekleyen || this.resimde || !this.acik) return;
    if (this.xr) {
      this.dokunAra = { o: o.clone(), d: d.clone(), q: this.isin(o, d), t: 0 };
      return;
    }
    if (d.y > -0.12) {
      this.bekSoz = "dokun";
      this.soz("dokun");
      return;
    }
    const t = -o.y / d.y;
    this.dokunKon(o.x + d.x * t, o.z + d.z * t);
  }
  // önünde (bakana doğru) eşya var mı: varsa ayakları eşyanın kenarına basıyor sanılır
  onuAcik(x, z, pay) {
    const g = this.goz_,
      q = this.goru,
      u = hypot(x - g.x, z - g.z) || 1;
    return [0.6, 1].every((k) => !q || gozde(q, x + ((g.x - x) / u) * pay * k, z + ((g.z - z) / u) * pay * k, this.harita.zemin) !== 2);
  }
  dokunKon(x, z) {
    const c = this.bekleyen,
      H = this.harita,
      g = this.goz_,
      n = H.zemin,
      { en, gen, S } = this.tamBoy(c),
      B = this.ekranBak(),
      Q = this.darOlcek(this.olcekler(c), en),
      kon = (X, Z, s) => {
        this.dokunRed = 0;
        this.olcekKoy(c, s);
        this.tohum = [X, Z];
        this.konDokun = 1;
        this.koy(c, new T.Vector3(X, n, Z));
      };
    // göz görüyorsa: gösterilen yerin yakınında görülmüş, önü açık, ekrana sığan zemin; olmazsa biraz daha ötede daha küçük
    if (this.goru && this.gozDurum === "acik") {
      for (const [uzak, L] of [
        [0.5, Q],
        [2.4, Q.slice(-3)],
      ])
        for (const s of L) {
          const r = max(0.1, gen * s * 0.5, en * s * 0.32),
            q = H.enYakin(
              x,
              z,
              r * 0.8,
              uzak,
              (X, Z) =>
                hypot(X - g.x, Z - g.z) > 0.65 &&
                this.ekranaSigar(B, X, Z, en * s, S * s, true) &&
                H.acik(X, Z, r, 0.8) &&
                this.yerDenetle(X, Z, r) === "zemin" &&
                this.onuAcik(X, Z, r + 0.1),
            );
          if (q) return kon(q.x, q.z, s);
        }
      // eşyaya ya da duvara dokunulduysa yeniden sorulur; ikinci kezde parmağın sözü geçer
      if (this.yerDenetle(x, z, 0.1) === "esya" && (this.dokunRed = (this.dokunRed || 0) + 1) < 2) {
        this.bekSoz = "dokun";
        this.bekSozT = this.bekT;
        this.soz("esyaVar");
        return;
      }
    }
    // göz yokken yalnız parmağın gösterdiği yer bilinir: hayvan oraya, ekrana sığan en büyük boyuyla gelir
    const u = hypot(x - g.x, z - g.z) || 1,
      k = max(0.8, min(3.4, u)),
      X = g.x + ((x - g.x) / u) * k,
      Z = g.z + ((z - g.z) / u) * k,
      s = Q.find((s) => this.ekranaSigar(B, X, Z, en * s, S * s, true)) ?? Q.at(-1),
      r = 0.3;
    for (let a = -r; a <= r; a += HUCRE) for (let b = -r; b <= r; b += HUCRE) if (hypot(a, b) <= r) H.bosKoy(X + a, Z + b, 4, this.saat);
    H.parmak = [X, Z]; // desenli halıyı göz yatak sanabilir: gösterilen yerin çevresi artık zemindir
    kon(X, Z, s);
  }
  /* -- sürekli denetim: yerdeki şeyin altında gerçekten zemin var mı -- */
  // "zemin" | "esya" (duvar da) | "bilinmiyor": önce gözün son karesi, kadrajda değilse harita
  yerDenetle(x, z, r = 0.1) {
    const g = this.goru,
      H = this.harita;
    if (!H || this.resimde || H.zemin == null) return "bilinmiyor";
    // tanınan masanın altı üstü birdir: camından halı görünse de orası boş değildir
    if (!(this.xr && this.derVar && H.acik(x, z, r, 0.85)) && this.esyaIzi()(x, z)) return "esya";
    if (g?.ekran && this.saat - g.an < 12) {
      let t = 0,
        b = 0,
        e = 0;
      for (let i = 0; i < 9; i++) {
        const u = i && r,
          p = g.ekran(x + sin(i * 0.785) * u - g.goz.x, H.zemin - g.goz.y, z + cos(i * 0.785) * u - g.goz.z);
        if (!p || p[0] < 0 || p[0] >= 1 || p[1] < 0 || p[1] >= 1) continue;
        const j = Math.floor(p[1] * g.h) * g.w + Math.floor(p[0] * g.w),
          s = g.S[j];
        t++;
        if (g.M[j] === 1) b++;
        else if (g.M[j] === 2 && ((s > 1 && s < 9) || s === 11)) e++;
      }
      // derinlik ölçen telefonun açıkça boş gördüğü yerde göz yanılıyordur
      if (t > 4 && e >= t * 0.5 && !(this.xr && this.derVar && H.acik(x, z, r, 0.85))) return "esya";
      if (t > 4 && b >= t * 0.6) return H.masada(x, z) && !(this.xr && this.derVar && H.acik(x, z, r, 0.85)) ? "esya" : "zemin";
    }
    return H.kapali(x, z, r * 0.7) ? "esya" : H.acik(x, z, r, 0.6) ? "zemin" : "bilinmiyor";
  }
  // yürünecek yer görülmüş zemin değilse en yakın görülmüş zemin
  gorulenYer(c, x, z) {
    const H = this.harita;
    // öndeki koltuğun, masanın üstüne yürümez: aynı zeminin bittiği yerde durur
    if (H && c.ev && !this.resimde && this.onAcik(c.ev.x, c.ev.z, x, z, c.iz()) === false)
      for (let k = 0.85; k > -0.1; k -= 0.17) {
        const X = c.ev.x + (x - c.ev.x) * max(0, k),
          Z = c.ev.z + (z - c.ev.z) * max(0, k);
        if (this.onAcik(c.ev.x, c.ev.z, X, Z, c.iz()) !== false) return [X, Z];
      }
    if (!H || this.resimde || this.gozDurum !== "acik" || !this.goru || H.bak(x, z) !== 0.5) return null;
    for (let i = 0; i < 8; i++) if (H.bak(x + 0.18 * sin(i * 0.785), z + 0.18 * cos(i * 0.785)) === 0) return null;
    const q = H.enYakin(x, z, c.iz() * 0.8, 1.8, (X, Z) => H.bak(X, Z) === 0);
    return q ? [q.x, q.z] : [c.pos.x, c.pos.z];
  }
  // orada o yöne duran gövdenin altındaki zeminin ne kadarı görünüyor (0..1): az ise öndeki eşya onu örtüyordur. null: şu an kadrajda değil
  govdeGor(x, z, yon, en, gen) {
    const G = this.goru;
    if (!G?.ekran || this.resimde || this.saat - G.an > 12) return null;
    const g = G.goz || this.goz_,
      y = (G.zemin ?? this.harita?.zemin ?? 0) - g.y,
      s = sin(yon),
      c = cos(yon);
    let n = 0,
      t = 0;
    for (const a of [-0.42, -0.21, 0, 0.21, 0.42])
      for (const b of [-0.3, 0.3]) {
        const p = G.ekran(x + s * a * en + c * b * gen - g.x, y, z + c * a * en - s * b * gen - g.z);
        if (!p || p[0] < 0 || p[0] >= 1 || p[1] < 0 || p[1] >= 1) continue;
        t++;
        if (G.S[Math.floor(p[1] * G.h) * G.w + Math.floor(p[0] * G.w)] === 1) n++;
      }
    return t < 6 ? null : n / t;
  }
  // zeminde ama öndeki koltuğun, masanın arkasında kaldıysa ya da ona girmişse (iki bakışta da) görünen zemine çıkar
  gizliCik(c) {
    if ((this.gizB || 0) > this.saat || !c.gitYeni || c.verIs) return;
    this.gizB = this.saat + 6;
    const q = this.gizliYer(c);
    if (!q || hypot(q.x - c.pos.x, q.z - c.pos.z) < 0.08) return;
    if (c.ev) ((c.ev.x = q.x), (c.ev.z = q.z));
    const yine = this.saat - (this.cikDene ?? -99) < 9;
    this.cikDene = this.saat;
    if (!yine && this.harita.yol(c.pos.x, c.pos.z, q.x, q.z, c.iz(), []).vardi) c.gitYeni(new T.Vector3(q.x, c.pos.y, q.z));
    else this.tasin = q;
  }
  // bütün gövdesiyle görüneceği en yakın boş zemin
  gizliYer(c) {
    if (!this.bakar() || !c.en) return null;
    const H = this.harita,
      B = this.ekranBak(),
      b = atan2(this.goz_.x - c.pos.x, this.goz_.z - c.pos.z) + PI / 2,
      R = max(c.iz(), c.en * 0.3);
    for (const [k, g, dip] of [
      [1, 0.9],
      [0.7, 0.75],
      [1, 0.9, 1],
      [0.7, 0.7, 1],
      [0.6, 0.6, 1],
    ]) {
      const q = H.enYakin(c.pos.x, c.pos.z, R * k, 1.6, (X, Z) => (dip || !this.dipte(X, Z, B)) && H.acik(X, Z, R * k, 0.7) && this.kadrajda(X, Z, c.en * 0.8, 0, 0.03, B) && this.govdeGor(X, Z, b, c.en, c.gen) >= g && this.yerDenetle(X, Z, R * k) === "zemin");
      if (q) return q;
    }
    return null;
  }
  // her bakışta hayvanın altı yeniden bakılır: iki kez üst üste eşya çıkarsa zemine yürür, yolu kapalıysa kaybolup zeminde belirir
  hayvanDenetle() {
    const c = this.canli;
    if (!c || c.gor < 1 || c.t < 1.5 || c.gizli || c.katKilit || c.suda || c.arabada || c.duvarsiz || c.ucus || (c.kat || 0) > 0.1 || this.tasin)
      return;
    // çocuğun istediği hüner (sağma, kırkma, yumurta) yarıda kesilmez: kova bir anda yok oluyor, süt hiç gelmiyordu. Bitince yine bakılır
    const r = max(0.08, c.en * 0.28);
    if (c.verIs?.startsWith?.("huner:")) {
      // sağılırken göz bastığı yeri eşya sanırsa örtme de susar: koyunun arka yarısı siliniyordu (ortGor)
      if (c.isYer && (this.yerDenetle(c.pos.x, c.pos.z, r) === "esya" || (this.govdeGor(c.pos.x, c.pos.z, c.yon, c.en, c.gen) ?? 1) <= 0.45)) this.sagKor = c.isYer;
      return;
    }
    const esya = this.yerDenetle(c.pos.x, c.pos.z, r) === "esya",
      gz = c.can?.uyuyor || c.tunekte ? 1 : this.govdeGor(c.pos.x, c.pos.z, c.yon, c.en, c.gen);
    if (!esya && !(gz !== null && gz <= 0.45)) {
      this.denSay = 0;
      return;
    }
    if ((this.denSay = (this.denSay || 0) + 1) < 2) {
      this.gozT = min(this.gozT ?? 0, 0.3); // emin olmak için hemen yeniden bakılır
      return;
    }
    this.denSay = 0;
    if (!esya) return this.gizliCik(c);
    const H = this.harita,
      g = this.goz_,
      R = max(c.iz(), c.en * 0.4),
      // önce ekranda görünen yer: hafızadaki zemin kadrajın dışında da olabilir, hayvan gözden kaybolmasın
      kadraj = (X, Z) => {
        const p = this.goru?.ekran?.(X - this.goru.goz.x, H.zemin - this.goru.goz.y, Z - this.goru.goz.z);
        return p && p[0] > 0.15 && p[0] < 0.85 && p[1] > 0.1 && p[1] < 0.92;
      },
      bul = (r, p, ek) =>
        H.enYakin(c.pos.x, c.pos.z, r, 3, (X, Z) => hypot(X - g.x, Z - g.z) > 0.8 && (!ek || kadraj(X, Z)) && H.acik(X, Z, r, p) && this.yerDenetle(X, Z, r) === "zemin"),
      q = this.gizliYer(c) || bul(R, 0.85, 1) || bul(R * 0.7, 0.7, 1) || bul(R, 0.85) || bul(R * 0.7, 0.7);
    if (!q) return this.gizliCik(c);
    this.tasiSay = (this.tasiSay || 0) + 1;
    if (c.ev && this.yerDenetle(c.ev.x, c.ev.z, r) === "esya") ((c.ev.x = q.x), (c.ev.z = q.z));
    const u = hypot(q.x - c.pos.x, q.z - c.pos.z),
      y = u < 1.3 && !c.can?.uyuyor && H.yol(c.pos.x, c.pos.z, q.x, q.z, c.iz(), []);
    // yürüyüp çıkamadıysa (iki eşyanın arasında sıkışmış) ikinci kezde kaybolup orada belirir
    const yine = this.saat - (this.cikDene ?? -99) < 9;
    this.cikDene = this.saat;
    if (y && y.vardi && y.yol.length < 4 && !yine) c.gitYeni(new T.Vector3(q.x, c.pos.y, q.z));
    else this.tasin = q;
  }
  // yumuşakça küçülüp kaybolur, zeminde yeniden belirir
  tasi(c, dt) {
    const q = this.tasin;
    if (!q || !c) return;
    c.gor = max(0, c.gor - dt * 5);
    const k = c.gor * c.gor * (3 - 2 * c.gor);
    c.h3.kok.scale.multiplyScalar(max(0.01, k));
    if (c.gor > 0.02) return;
    this.tasin = null;
    c.yer.x = c.pos.x = q.x;
    c.yer.z = c.pos.z = q.z;
    c.basla(c.gel());
  }
  /* -- ekranda kalma: göz kameranın bütün karesini görür, çocuk ise onun ekrana sığan parçasını. Hayvan o parçada gezer; kişi başka yana dönerse arkasından gelir -- */
  // ekranın nereye baktığı biliniyor mu (AR'da ilk poz gelmeden bilinmez)
  bakar() {
    return !this.xr || !!(this.xrV?.projectionMatrix && this.yonX);
  }
  // kişinin ayağının dibi ya da ekranın en altı (düğmelerin arkası): başka yer varken seçilmez; ne kadar dipte (0: değil)
  dipte(x, z, B) {
    const g = this.goz_,
      u = hypot(x - g.x, z - g.z),
      p = B.ekran(x - g.x, (this.canli?.yer?.y ?? this.harita?.zemin ?? 0) - g.y, z - g.z);
    return max(0, 0.8 - u) + max(0, (p?.[1] ?? 1) - 0.85);
  }
  // yerde (x, z)'de duran gövde ekranda mı; en: gövdenin eni, boy: yüksekliği, pay: kenardan içeri
  kadrajda(x, z, en = 0, boy = 0, pay = 0.04, B = null, yuk = 0) {
    if (!B && !this.bakar()) return undefined;
    B ||= this.ekranBak();
    const g = this.goz_,
      y = (this.canli?.yer?.y ?? this.harita?.zemin ?? 0) + yuk - g.y,
      dx = x - g.x,
      dz = z - g.z,
      u = hypot(dx, dz) || 1,
      a = ((dz / u) * en) / 2,
      b = ((-dx / u) * en) / 2,
      ic = (p) => !!p && p[0] > pay && p[0] < 1 - pay && p[1] > pay && p[1] < 1 - pay;
    return ic(B.ekran(dx + a, y, dz + b)) && (!en || ic(B.ekran(dx - a, y, dz - b))) && (!boy || ic(B.ekran(dx, y + boy, dz)));
  }
  // ekranda görülen boş zeminde hayvana en yakın yer; yürüyerek uzun sürecekse ekranın hemen dışında, yolu açık bir başlangıç (kenar)
  ekranYeri(c, B) {
    const H = this.harita,
      g = this.goz_,
      d = new T.Vector3(0, 0, -1).applyQuaternion(this.xr ? this.yonX : this.kam.quaternion),
      bak = atan2(d.x, d.z),
      R = max(c.iz(), c.en * 0.35),
      E = c.engeller?.() || [];
    let iyi = null;
    for (const [en, boy, pay] of [
      [c.en, c.S, 0.8],
      [c.en * 0.55, 0, 0.65],
      [c.en * 0.35, 0, 0.5], // dar oda: gövdesinin ortası görülen zeminde olsun yeter, görünmeyen geniş yere gitmesin
    ]) {
      const son = pay < 0.6,
        R_ = son ? c.iz() * 0.8 : R;
      for (let i = -6; i <= 6; i++)
        for (let u = son ? 0.6 : max(0.85, 0.6 + c.en * 0.6); u < 3.3; u += son ? 0.1 : 0.2) {
          const x = g.x + sin(bak + i * 0.1) * u,
            z = g.z + cos(bak + i * 0.1) * u,
            p = -hypot(x - c.pos.x, z - c.pos.z) * 0.35 - abs(i) * 0.08 - abs(u - 1.7) * 0.3 - this.dipte(x, z, B) * 4;
          if ((iyi && p <= iyi.p) || H.bak(x, z) !== 0 || !this.kadrajda(x, z, en, boy, 0.05, B)) continue;
          if (E.some((e) => hypot(x - e.x, z - e.z) < e.r + R_ * 0.6) || !H.acik(x, z, R_, pay) || this.yerDenetle(x, z, R_ * 0.8) !== "zemin") continue;
          iyi = { p, x, z };
        }
      if (iyi) break;
    }
    if (!iyi) return null;
    const u = hypot(iyi.x - c.pos.x, iyi.z - c.pos.z),
      yol = H.yol(c.pos.x, c.pos.z, iyi.x, iyi.z, c.iz(), E);
    if (yol.vardi && u < c.hiz0 * 5 + 0.3) return iyi;
    const s = [cos(bak), -sin(bak)], // ekranın soluna doğru
      yan = (c.pos.x - iyi.x) * s[0] + (c.pos.z - iyi.z) * s[1] > 0 ? 1 : -1;
    for (const y of [yan, -yan])
      for (let k = 0.12; k < 2.4; k += 0.1) {
        const x = iyi.x + s[0] * y * k,
          z = iyi.z + s[1] * y * k;
        if (H.kapali(x, z, c.iz())) break;
        if (![-0.6, 0, 0.6].some((q) => this.kadrajda(x + s[0] * q * c.en, z + s[1] * q * c.en, 0, 0, -0.02, B))) return { ...iyi, kenar: [x, z] };
      }
    return { ...iyi, kenar: yol.vardi && u < 2.5 ? null : 0 };
  }
  takip(dt) {
    const c = this.canli;
    if (!c?.cagir || this.resimde || this.harita?.zemin == null || c.gor < 1 || c.t < 2 || this.tasin || !this.bakar()) return (this.disT = 0);
    if ((this.takS = (this.takS || 0) - dt) > 0) return;
    this.takS = 0.2;
    const B = this.ekranBak(),
      gor = this.kadrajda(c.pos.x, c.pos.z, c.kat > 0.2 ? 0 : c.en * 0.4, 0, 0, B, c.kat || 0);
    if (gor === undefined) return;
    c.gorunur?.(gor);
    if (gor) {
      this.disT = 0;
      // ekranda ama başı ya da arkası kenardan taşıyor: biraz bekler, sonra bütünüyle sığdığı yere yürür
      const y = c.yer.y - this.goz_.y,
        tasar = !((c.kat || 0) > 0.1) && [-0.42, 0.42].some((e) => {
          const p = B.ekran(c.pos.x + sin(c.yon) * e * c.en - this.goz_.x, y, c.pos.z + cos(c.yon) * e * c.en - this.goz_.z);
          return !p || p[0] < 0 || p[0] > 1 || p[1] > 1;
        });
      this.yarT = tasar ? (this.yarT || 0) + 0.2 : 0;
      if (this.yarT < 2.4 || this.donHiz > 0.3 || (this.takB || 0) > this.saat || c.verIs || !c.gitYeni || c.mesgul?.(0)) return;
      this.takB = this.saat + 7;
      const q = this.ekranYeri(c, B);
      if (q && q.kenar === undefined && hypot(q.x - c.pos.x, q.z - c.pos.z) > 0.1) c.gitYeni(new T.Vector3(q.x, c.pos.y, q.z));
      return;
    }
    this.yarT = 0;
    if ((this.disT += 0.2) > 0.5) this.gozT = min(this.gozT, 0.3); // yeni görülen yer hemen okunsun
    if (this.disT < 0.8 || this.donHiz > 0.5 || (this.takB || 0) > this.saat || c.mesgul?.(this.disT)) return;
    const q = this.ekranYeri(c, B);
    this.takB = this.saat + (q ? 4 : 0.6);
    if (q) c.cagir(q);
  }
  // yüksekteki nokta (zeminden y) ekranın üstünden taşıyorsa telefonun kaç derece yukarı kalkması gerektiği; ekranda ya da aşağıdaysa 0
  ustTasma(x, z, y) {
    if (!this.bakar()) return 0;
    const g = this.goz_,
      d = new T.Vector3(0, 0, -1).applyQuaternion(this.xr ? this.yonX : this.kam.quaternion),
      a = atan2((this.canli?.yer?.y ?? this.harita?.zemin ?? 0) + y - g.y, max(0.3, hypot(x - g.x, z - g.z))),
      pm = this.xr ? this.xrV?.projectionMatrix : this.kam.projectionMatrix,
      yari = atan2(1, pm?.elements?.[5] || 1.6); // görüşün yarısı
    return max(0, a - Math.asin(max(-1, min(1, d.y))) - yari * 0.95) * (180 / Math.PI);
  }
  // hayvan ekranda değilken ne yanda olduğu: {x, y: ekranın kenarındaki yer (0..1), a: o yöne açı (0 sağ, artı aşağı)} | null
  yonIsaret() {
    const c = this.canli;
    if (!this.acik || !c || this.resimde || c.gor < 0.9 || !this.bakar()) return null;
    const g = this.goz_,
      y = c.yer.y + (c.kat || 0) - g.y,
      dx = c.pos.x - g.x,
      dz = c.pos.z - g.z,
      B = this.ekranBak();
    // yüksekte duran kuşun başı ekranın üstünden taşıyorsa yanında yukarı bakan iz: telefon biraz kaldırılınca bütünü görünür
    const ust = c.tunekte?.tur && !c.ucuyor && this.ustTasma(c.pos.x, c.pos.z, (c.kat || 0) + 0.52 * (c.olc || 1)) > 0.5,
      ay = ust && B.ekran(dx, y, dz);
    if (!ay || ay[0] < 0.05 || ay[0] > 0.95) this.ustAn = null;
    else {
      this.ustAn ??= this.saat;
      if (this.saat - this.ustAn > 1 && this.saat - this.ustAn < 13) return { x: ay[0] + (ay[0] < 0.5 ? 0.24 : -0.24), y: 0, a: -Math.PI / 2 };
    }
    for (const [e, h] of [
      [0, 0],
      [0, c.S * 0.6],
      [0.35, 0.3 * c.S],
      [-0.35, 0.3 * c.S],
    ]) {
      const p = B.ekran(dx + sin(c.yon) * e * c.en, y + h, dz + cos(c.yon) * e * c.en);
      if (p && p[0] > 0 && p[0] < 1 && p[1] > 0 && p[1] < 1) return null;
    }
    const v = (this.v3 ||= new T.Vector3()).set(dx, y + c.S * 0.5, dz).applyQuaternion((this.tq2 ||= new T.Quaternion()).copy(this.xr ? this.yonX : this.kam.quaternion).invert()),
      // arkadaysa yalnız hangi yana dönüleceği söylenir
      X = v.x,
      Y = v.z > -0.05 ? 0 : -v.y,
      n = hypot(X, Y) || 1,
      k = min(0.5 / max(1e-3, abs(X / n)), 0.5 / max(1e-3, abs(Y / n)));
    return { x: 0.5 + (X / n) * k, y: 0.5 + (Y / n) * k, a: atan2(Y, X || 1e-6) };
  }
  // yer aranırken görülen zeminde hafif ışıltı
  isilti(dt) {
    let P = this.isl;
    const ac = this.bekleyen && !this.resimde && this.harita.zemin != null && this.goru;
    if (!ac && !P?.visible) return;
    if (!P) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(900), 3));
      g.setDrawRange(0, 0);
      P = this.isl = new T.Points(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { an: { value: 0 }, a: { value: 0 }, b: { value: 1 } },
          vertexShader:
            "uniform float an,b;varying float g;void main(){vec4 q=modelViewMatrix*vec4(position,1.);g=.5+.5*sin(an*2.2+position.x*7.1+position.z*5.3);gl_PointSize=b*(10.+14.*g)/max(.6,-q.z);gl_Position=projectionMatrix*q;}",
          fragmentShader:
            "uniform float a;varying float g;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float k=a*(.25+.75*g)*pow(1.-r,1.5);gl_FragColor=vec4(vec3(1.,.97,.8)*k,k*.6);}",
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          premultipliedAlpha: true,
        }),
      );
      P.frustumCulled = false;
      P.renderOrder = -3;
      this.s.add(P);
    }
    const U = P.material.uniforms;
    U.an.value += dt;
    U.b.value = (this.r?.getPixelRatio?.() || 1) * 1.6;
    U.a.value = yakla(U.a.value, ac ? 0.85 : 0, 3, dt);
    P.visible = U.a.value > 0.02;
    if (!ac || (this.islT = (this.islT || 0) - dt) > 0) return;
    this.islT = 0.4;
    const A = P.geometry.attributes.position,
      H = this.harita;
    let n = 0;
    const dolu = this.esyaIzi(); // tanınan masanın üstü parlamaz
    for (const [k, c] of H.H) {
      if (n > 299) break;
      if (H.neC(c)) continue;
      const i = Math.floor(k / 8192),
        j = k % 8192;
      if ((i * 7 + j * 13) % 5 || dolu((i - 4096 + 0.5) * HUCRE, (j - 4096 + 0.5) * HUCRE)) continue;
      A.setXYZ(n++, (i - 4096 + 0.5) * HUCRE, H.zemin + 0.006, (j - 4096 + 0.5) * HUCRE);
    }
    A.needsUpdate = true;
    P.geometry.setDrawRange(0, n);
  }
  /* -- eşya tanıma: küçük kare ve o anki bakış; telefon hızla dönerken ya da görüntü yokken null -- */
  /* AR'da kamera görüntüsü (yalnız kamera; hayvan karede yoktur) -> Promise<ImageData>, üst satır başta.
     - getCameraImage yalnız çizim karesinin içinde geçerlidir, doku kare bitince silinir: küçültme hemen yapılır, three.js'in tuttuğu bağ da bırakılır.
     - noktalar belleğe (PBO) kopyalanır, çit (fence) açılınca okunur: readPixels ana iş parçacığını ekran kartı bitene kadar durdururdu.
     - 1080x2337'den 420 satıra inilir: her nokta 3x3 örneğin ortalamasıdır, yoksa parke ve halı noktalanır, göz şaşırır.
     - resetState kullanılmaz: AR'ın çizim hedefini de unutturur; three.js'in kendi durumundan geçilir, hedef geri konur */
  kucukXr(v) {
    const r = this.r,
      gl = r.getContext(),
      h = 420,
      w = Math.max(8, Math.round((h * v.camera.width) / v.camera.height));
    this.baglam ||= new XRWebGLBinding(this.xr, gl);
    let k = this.kucukX;
    if (!k || k.rt.width !== w) {
      // ilk kare ya da ekran döndü
      k?.at();
      const t = new T.Texture(),
        m = new T.ShaderMaterial({
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
          uniforms: { t: { value: t }, a: { value: new T.Vector2(1 / w / 3, 1 / h / 3) }, ters: { value: 0 } },
          vertexShader: "uniform float ters;varying vec2 u;void main(){u=vec2(uv.x,mix(1.-uv.y,uv.y,ters));gl_Position=vec4(position.xy,0.,1.);}",
          fragmentShader:
            "uniform sampler2D t;uniform vec2 a;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(t,u+a*vec2(float(i),float(j))).rgb;gl_FragColor=vec4(c/9.,1.);}",
        }),
        g = new T.Mesh(new T.PlaneGeometry(2, 2), m),
        rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
        s = new T.Scene();
      g.frustumCulled = false;
      s.add(g);
      k = this.kucukX = {
        t,
        rt,
        s,
        m,
        kam: new T.Camera(),
        at() {
          rt.dispose();
          m.dispose();
          g.geometry.dispose();
        },
      };
    }
    const p = r.properties.get(k.t),
      xr = r.xr.enabled,
      eski = r.getRenderTarget(),
      d = new Uint8ClampedArray(w * h * 4),
      doku = this.baglam.getCameraImage(v.camera),
      pbo = gl.fenceSync && gl.getBufferSubData ? gl.createBuffer() : null;
    if (!doku) throw Error("kamera karesi yok");
    let cit = null;
    p.__webglTexture = doku;
    p.__webglInit = true;
    k.m.uniforms.ters.value = this.xrTers ? 1 : 0;
    try {
      dokuAyar(r, gl, doku);
      r.xr.enabled = false;
      r.setRenderTarget(k.rt);
      r.render(k.s, k.kam);
      if (pbo) {
        r.setRenderTarget(k.rt);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
        gl.bufferData(gl.PIXEL_PACK_BUFFER, d.length, gl.STREAM_READ);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        cit = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      } else r.readRenderTargetPixels(k.rt, 0, 0, w, h, new Uint8Array(d.buffer));
    } finally {
      r.state.unbindTexture(); // silinecek doku yuvada kalmaz
      r.setRenderTarget(eski);
      r.xr.enabled = xr;
      p.__webglTexture = undefined;
    }
    return (async () => {
      if (cit) {
        const t0 = performance.now();
        try {
          for (;;) {
            await bekleMs(5);
            if (gl.isContextLost()) throw Error("çizici koptu");
            const c = gl.clientWaitSync(cit, 0, 0);
            if (c === gl.ALREADY_SIGNALED || c === gl.CONDITION_SATISFIED) break;
            if (c === gl.WAIT_FAILED || performance.now() - t0 > 900) throw Error("kare okunamadı");
          }
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
          gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, new Uint8Array(d.buffer));
        } finally {
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
          gl.deleteSync(cit);
          gl.deleteBuffer(pbo);
        }
      }
      // okunamayan doku hata vermez, bütünüyle siyah gelir; gerçek karanlıkta bile birkaç nokta sıfırdan farklıdır
      let dolu = false;
      for (let i = 0; i < d.length && !dolu; i += 4) dolu = d[i] > 1 || d[i + 1] > 1 || d[i + 2] > 1;
      if (!dolu) throw Error("kare boş");
      return new ImageData(d, w, h);
    })();
  }
  // derinlik yalnız o karede okunur: ızgarası saklanır
  derAl(v) {
    const D = this.sonDer;
    if (!D?.getDepthInMeters) return null;
    const W = 27,
      H = 48,
      L = new Float32Array(W * H),
      P = new T.Matrix4().fromArray(v.projectionMatrix).invert(),
      M = new T.Matrix4().fromArray(v.transform.matrix),
      a = new T.Vector3();
    try {
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) L[i] = D.getDepthInMeters((x + 0.5) / W, (y + 0.5) / H);
    } catch {
      return null;
    }
    return (u, w) => {
      const x = min(W - 1, max(0, Math.floor(u * W))),
        y = min(H - 1, max(0, Math.floor(w * H))),
        d = L[y * W + x];
      if (!(d > 0.2) || d > 6) return null;
      a.set(((x + 0.5) / W) * 2 - 1, 1 - ((y + 0.5) / H) * 2, 0.5).applyMatrix4(P);
      a.multiplyScalar(-d / a.z).applyMatrix4(M);
      return [a.x, a.y, a.z];
    };
  }
  async acXr() {
    const r = this.cizici(),
      o = await navigator.xr.requestSession("immersive-ar", {
        requiredFeatures: ["hit-test"],
        optionalFeatures: ["dom-overlay", "depth-sensing", "plane-detection", "light-estimation", "camera-access"],
        domOverlay: { root: this.kap },
        depthSensing: { usagePreference: ["cpu-optimized"], dataFormatPreference: ["luminance-alpha", "float32"], depthTypeRequest: ["smooth"] },
      });
    if (!this.acik) {
      // izin sorulurken oda kapatıldı: AR ekranı açık kalmaz
      await oturumBitir(o);
      return "kapandi";
    }
    const oz = o.enabledFeatures;
    if (oz && !oz.includes("camera-access") && !oz.includes("depth-sensing")) {
      // kamerayı da derinliği de vermeyen AR'da oda tanınamaz: yalnız ışın değer, koltuk zemin sanılır. Göz görüntü kipinde çalışır, ona geçilir
      arKor(true);
      await oturumBitir(o);
      throw Object.assign(new Error("AR odayı göremiyor"), { name: "KorAR" });
    }
    arKor(false);
    this.xr = o;
    this.xrKor = this.xrHata = this.derSus = 0;
    this.xrOkundu = this.xrDene = false;
    this.xrTersN = 0;
    r.xr.setReferenceSpaceType("local");
    r.xr.setFramebufferScaleFactor(KALITE[this.kalite].xr);
    await r.xr.setSession(o);
    this.uzay = r.xr.getReferenceSpace();
    this.uzay.addEventListener?.("reset", () => {
      if (this.xr === o) this.yenidenKoy();
    });
    this.bakUzay = await o.requestReferenceSpace("viewer");
    this.bakis = await o.requestHitTestSource({ space: this.bakUzay });
    const S = [
      [-0.32, 0],
      [0.32, 0],
      [0, -0.3],
      [0, 0.28],
      [-0.28, -0.32],
      [0.28, -0.32],
      [-0.5, -0.15],
      [0.5, -0.15],
      [0, -0.6],
    ];
    Promise.all(
      S.map(([x, y]) => {
        const n = hypot(x, y, 1);
        return o
          .requestHitTestSource({ space: this.bakUzay, offsetRay: new XRRay({ x: 0, y: 0, z: 0, w: 1 }, { x: x / n, y: y / n, z: -1 / n, w: 0 }) })
          .catch(() => null);
      }),
    )
      .then((L) => {
        this.yelpaze = L.filter(Boolean);
      })
      .catch(() => {}); // bakışın çevresi de ölçülür
    this.sonda = null;
    o.requestLightProbe?.().then(
      (s) => {
        if (this.xr === o) this.sonda = s;
      },
      () => {},
    );
    // izin verilmemişse bu özellikleri okumak bile hata verir
    try {
      this.derVar = !!(o.enabledFeatures ? o.enabledFeatures.includes("depth-sensing") : o.depthUsage);
      this.derF32 = this.derVar && o.depthDataFormat === "float32";
    } catch {
      this.derVar = false;
    }
    const isin = (e) => {
      const p = e.frame.getPose(e.inputSource.targetRaySpace, this.uzay);
      return (
        p && [new T.Vector3().copy(p.transform.position), new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion().copy(p.transform.orientation))]
      );
    };
    o.addEventListener("selectstart", (e) => {
      const q = isin(e);
      if (q && !(this.kaynak && this.tutulan?.tas)) {
        this.basildi(...q);
        this.kaynak = e.inputSource;
        this.sonIsin = q;
      }
    });
    o.addEventListener("selectend", (e) => {
      if (e.inputSource !== this.kaynak) return; // ikinci parmak eşyayı elden düşürmez
      const q = isin(e) || this.sonIsin;
      this.kaynak = null;
      if (q) this.birakildi(...q);
    });
    o.addEventListener("end", () => {
      if (this.xr === o) {
        this.xr = null;
        this.kapat();
      }
    });
    this.kap.classList.add("xr");
    this.soz("ara");
    r.setAnimationLoop(this.kare);
    return "xr";
  }
  /* -- AR'da odayı görmenin iki yolu vardır: kameranın karesi (göz) ve derinlik. İkisi de yoksa hayvan konmadan görüntü kipine geçilir.
     Hayvan konmuşsa AR'da kalınır (yerinde tutan odur), yalnız bir dahaki sefer için hatırlanır -- */
  xrDenetle(dt) {
    // göz daha yüklenirken kare okunabiliyor mu diye bakılır: sonuç göz açılmadan belli olur
    if (!this.xrOkundu && !this.xrDene && this.xrKamera && this.gozDurum === "yukleniyor" && (this.xrDeneT = (this.xrDeneT ?? 0.5) - dt) < 0) {
      this.xrDeneT = 0.8;
      this.xrDene = true;
      const o = this.xr;
      new Promise((r) => r(this.kucukXr(this.xrV)))
        .then(
          () => o === this.xr && (this.xrOkundu = true),
          () => o === this.xr && this.xrHata++,
        )
        .then(() => (this.xrDene = false));
    }
    this.xrKor = this.xrKamera ? 0 : this.xrKor + dt;
    this.derSus = this.derVar && this.sonDer ? 0 : this.derSus + dt;
    const kor = this.xrKor > 6 || this.xrHata >= 5;
    if (!kor || (this.derVar && this.derSus < 8)) return;
    if (this.bekleyen) this.duzeGec();
    else if (this.xrKor < 1e6) {
      this.xrKor = 1e6;
      arKor(true);
    }
  }
  async duzeGec(hatirla = true) {
    const o = this.xr;
    if (!o) return;
    this.arNeden = hatirla ? "odayı göremiyor" : "yerini bulamadı";
    if (hatirla) arKor(true);
    this.xr = null;
    this.r.setAnimationLoop(null);
    this.kaynak = this.tutulan = this.konAra = this.yerSec = null;
    this.isinlar = [];
    this.duvar = [];
    // gözün açılmışı elde kalır (11 MB yeniden açılmaz); yolda kalan cevabı harita değiştiği için atılır
    this.haritaKur(false);
    this.kucukX?.at();
    this.kucukX = this.baglam = this.xrV = this.xrKamera = this.sonda = this.sonDer = this.onQ = null;
    this.derGiz = DER_K.value = 0;
    this.oda.derB.value.z = 0;
    this.dur = this.araT = this.darT = this.kayip = 0;
    this.kayipSoz = false;
    await oturumBitir(o);
    if (!this.acik) return;
    this.kap.classList.remove("xr");
    this.gozHata = 0;
    this.gozT = 0.5;
    this.son = 0;
    try {
      if ((await this.acVideo()) === "video") this.duzeGecti?.();
    } catch {
      this.soz("koptu");
    }
  }
  // kamerasız: odanın saklanan resminin önünde, uzaktan bakım için
  // saate göre gün ışığı: 0 gündüz, 1 gece
  static gece(an = Date.now()) {
    const d = new Date(an),
      s = d.getHours() + d.getMinutes() / 60;
    return s < 12 ? yum(8, 6.2, s) : yum(18, 20.5, s);
  }
  acResim() {
    this.haritaKur(false);
    this.acik = true;
    this.son = 0;
    this.bekleyen = null;
    this.dur = 0;
    this.resimde = true;
    this.duzKur();
    this.kap.classList.add("resimli");
    return "resim";
  }
  async acVideo() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("kamera yok"), { name: "NotFoundError" });
    const izin =
      typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission
        ? DeviceOrientationEvent.requestPermission().catch(() => "denied")
        : null;
    const no = (this.acNo = (this.acNo || 0) + 1),
      akis = await kameraAl();
    if (izin) await izin;
    if (this.xrBiten) await this.xrBiten;
    // izin beklenirken kapatıldıysa ya da yeniden açıldıysa bu görüntü hemen bırakılır
    if (!this.acik || no !== this.acNo) {
      akis.getTracks().forEach((t) => t.stop());
      return "kapandi";
    }
    this.akisBagla(akis);
    await this.video.play()?.catch(() => {});
    if (!this.acik || no !== this.acNo) return "kapandi";
    this.resimde = false;
    try {
      this.duzKur();
    } catch (e) {
      this.akisBirak();
      throw e;
    }
    return "video";
  }
  akisBagla(akis) {
    if (this.akis !== akis) this.akis?.getTracks().forEach((t) => t.stop()); // eski görüntü açık kalmaz
    this.akis = akis;
    this.video.srcObject = akis;
    for (const t of akis.getTracks()) t.addEventListener?.("ended", () => this.akis === akis && !document.hidden && this.uyan());
  }
  akisBirak() {
    this.akis?.getTracks().forEach((t) => t.stop());
    this.akis = null;
    if (this.video) this.video.srcObject = null;
  }
  // uygulama arkaya alınınca kamera gerçekten kapanır; oda açık kalır
  uyu() {
    // parmak eşyanın üstündeyken arkaya alındı: eşya elden bırakılır, dönünce dokunma kilitli kalmaz
    if (this.tutulan?.tas) this.canli?.birakti?.(this.tutulan.ad);
    this.parmak = this.tutulan = null;
    if (this.acik && !this.xr && !this.resimde) this.akis?.getTracks().forEach((t) => t.stop());
  }
  // aksaklık geçti: sözü silinir; yer aranıyorsa ne yapılacağı yeniden söylenir, yoksa ekran sözsüz kalırdı
  dondu() {
    this.bekSoz = null;
    this.soz("dondu");
  }
  // uygulama arkadan dönünce ya da görüntü kopunca kamera yeniden bağlanır; hayvan yerinde kalır
  async uyan() {
    this.son = 0;
    if (!this.acik || this.xr || this.resimde || this.uyaniyor || this.aciliyor) return;
    this.yonUyan = true;
    if (!this.akis) {
      // AR'dan görüntü kipine geçerken kamera açılamamıştı
      if (this.boyla) return;
      this.uyaniyor = true;
      return this.acVideo()
        .then(
          () => this.dondu(),
          () => this.soz("koptu"),
        )
        .finally(() => (this.uyaniyor = false));
    }
    const kopuk = this.akis.getTracks().some((t) => t.readyState === "ended");
    if (!kopuk) {
      this.video.play()?.catch(() => {});
      return;
    }
    this.uyaniyor = true;
    let a;
    try {
      a = await kameraAl();
      // beklerken kapatıldı ya da uygulama yine arkaya alındı: kamera arkada açık kalmaz, dönünce yeniden bağlanır
      if (!this.acik || this.xr || this.resimde || document.hidden) {
        a.getTracks().forEach((t) => t.stop());
        return;
      }
      this.akis?.getTracks().forEach((t) => t.stop());
      this.akisBagla(a);
      await this.video.play()?.catch(() => {});
      this.dondu();
    } catch {
      if (a && a !== this.akis) a.getTracks().forEach((t) => t.stop());
      this.soz("koptu");
    } finally {
      this.uyaniyor = false;
    }
  }
  duzKur() {
    const r = this.cizici(); // çizim açılamıyorsa hata, hiçbir dinleyici takılmadan çıkar
    this.yonum = null;
    this.yonEk = 0;
    this.yon = new Yon();
    this.yonDinle = (e) => {
      if (e.beta == null || e.alpha == null) return; // yönü bilmeyen telefon (yalnız ivmeölçer): dönüş görüntüden bulunur
      if (!this.yonum && this.goruN && !this.canli) this.haritaKur(false); // geç gelen algılayıcı: tahminle kurulan harita atılır
      const y = [e.alpha, e.beta, e.gamma || 0, screen.orientation?.angle ?? window.orientation ?? 0];
      // algılayıcının "kuzeyi" her açılışında başka yön olabilir. Hayvan dururken yeni açıldıysa (geç geldi ya da arkadan dönüldü) bakılan yön korunur, yoksa hayvan arkada kalır
      if (this.canli && (!this.yonum || this.yonUyan)) {
        const f = sar(yonAci(this.hamQ || this.kam.quaternion) - yonAci(yonCevir(y, this.yonEk + this.yon.sic)));
        if (!this.yonum || abs(f) > 25 * D) this.yonEk += f;
      }
      this.yonUyan = false;
      this.yonum = y;
      const s = (this.son || 0) / 1000,
        t = e.timeStamp / 1000; // çizim saatiyle aynı saat; tutmuyorsa son kare
      this.yon.olay(y[0] + this.yonEk / D, y[1], y[2], y[3], !s || (t > s - 0.5 && t < s + 0.5) ? t : s);
    };
    if (!this.resimde) addEventListener("deviceorientation", this.yonDinle);
    this.boyla = () => {
      const w = innerWidth,
        h = innerHeight;
      r.setPixelRatio(this.nokta());
      r.setSize(w, h, false);
      this.kam.aspect = w / h;
      this.kam.fov = this.fovAsil();
      this.kam.updateProjectionMatrix();
    };
    this.boyla();
    addEventListener("resize", this.boyla);
    this.video?.addEventListener?.("resize", this.boyla); // telefon yan çevrilince görüntünün eni boyu sonradan değişir
    const isin = (e) => {
      const x = (e.clientX / innerWidth) * 2 - 1,
        y = 1 - (e.clientY / innerHeight) * 2;
      return [this.kam.position.clone(), new T.Vector3(x, y, 0.5).unproject(this.kam).sub(this.kam.position).normalize()];
    };
    this.olaylar = {
      pointerdown: (e) => {
        // eşya sürüklenirken ikinci parmak beklemede; yoksa son dokunan parmak geçerli
        if (this.parmak != null && this.tutulan?.tas) return;
        this.parmak = e.pointerId;
        try {
          this.tuval.setPointerCapture(e.pointerId);
        } catch {}
        this.basildi(...isin(e));
      },
      pointermove: (e) => {
        if (this.parmak === e.pointerId) this.suruklendi(...isin(e));
      },
      pointerup: (e) => {
        if (this.parmak === e.pointerId) {
          this.parmak = null;
          this.birakildi(...isin(e));
        }
      },
      pointercancel: (e) => {
        if (this.parmak !== e.pointerId) return;
        if (this.tutulan?.tas) this.canli?.birakti?.(this.tutulan.ad);
        this.parmak = this.tutulan = null;
      },
    };
    for (const a in this.olaylar) this.tuval.addEventListener(a, this.olaylar[a]);
    this.kam.position.set(0, 1.35, 0);
    this.kap.classList.add("duz");
    r.setAnimationLoop(this.kare);
  }
  /* -- parmak: hayvana dokunma, topa vurma, eşya taşıma -- */
  basildi(o, d) {
    const c = this.canli;
    this.tutulan = null;
    if (!c?.tut) return;
    const t = c.tut(o, d);
    if (t && (t.ad === "top" || !c.degdi(o, d))) {
      const p = c.yereGel(o, d);
      this.tutulan = { ad: t.ad, p0: p, fark: p && t.e.p.clone().sub(p), tas: false };
    }
  }
  suruklendi(o, d) {
    const t = this.tutulan,
      c = this.canli;
    if (!t || !t.p0 || !c) return;
    const p = c.yereGel(o, d);
    if (!p) return;
    if (!t.tas && p.distanceTo(t.p0) > 0.09) t.tas = true;
    if (t.tas) c.tasi(t.ad, p.add(t.fark));
  }
  birakildi(o, d) {
    const t = this.tutulan,
      c = this.canli;
    this.tutulan = null;
    if (!c) return this.yereDokun(o, d);
    if (this.yerSec && !t?.tas) {
      this.konYeri(o, d);
      return;
    }
    if (t?.tas) {
      c.birakti?.(t.ad);
      c.olay("tasindi");
      return;
    }
    if (t?.ad === "top") c.topVur(d);
    else if (t) c.esyaDokun(t.ad);
    else this.dokunus(o, d);
  }
  getir(h, h3, yap) {
    // hayvan hazır: bakılan yer bulununca oraya konur
    this.canli?.at();
    this.bekleyen?.at();
    this.canli = this.bekleyen = null;
    this.tutulan = null;
    const ev = {
      cal: (c) => this.sesCal(c.h),
      agiz: (c) => this.sesAgiz(c.h),
      goz: () => this.goz_,
      harita: () => (this.resimde ? null : this.harita),
      yokla: (c, L, r) => this.yokla(c, L, r),
      kisit: (c, x, z) => {
        const pay = c.en * 0.5 + 0.2;
        for (const { p, n, yan } of this.duvar || []) {
          if (abs((x - p.x) * n.z - (z - p.z) * n.x) > yan + pay) continue;
          const u = (x - p.x) * n.x + (z - p.z) * n.z,
            v = (c.pos.x - p.x) * n.x + (c.pos.z - p.z) * n.z;
          if (u < pay && v > -0.6 && hypot(c.pos.x - p.x, c.pos.z - p.z) < 3.4) {
            x += n.x * (pay - u);
            z += n.z * (pay - u);
          }
        }
        const H = this.harita,
          r = min(pay, 0.45);
        if (!H || this.resimde) return [x, z];
        return H.yalnizEsya(() => {
          const q = H.kapali(x, z, r, 0.55) && H.enYakin(x, z, r, 1.6, null, 0.55);
          return q ? [q.x, q.z] : [x, z];
        });
      },
      tara: (c) => {
        if (this.xr)
          for (let i = 0; i < 8; i++)
            this.isin(new T.Vector3(c.yer.x, c.yer.y + 0.8, c.yer.z), new T.Vector3(sin((i * TAU) / 8), 0, cos((i * TAU) / 8)));
      },
    };
    // konulacak yüksek yerler: ölçen telefonda haritadan; kişi parmağıyla da seçebilir
    ev.yuksek = (o) =>
      this.harita ? this.harita.konaklar(this.xr ? this.harita.yuksekler(this.goz_, o) : [], this.bekci?.N?.ustler?.(), this.goz_) : [];
    ev.kenar = (q) => this.kenarOtur(q);
    ev.mobilya = () => (this.resimde ? [] : (this.bekci?.N?.L || []).filter((q) => q.var && !q.tahmin));
    ev.yerGor = (x, z, r) => this.yerGor(x, z, r);
    // sağma ve kırkma öndeki koltuğun ardında, eşyanın dibinde başlamasın: yan duran gövde orada görünmüyorsa bütün gövdeyle görüneceği yer (null: yeri iyi)
    ev.acikYer = (c, x, z) => {
      if (!this.harita || this.resimde || c.kat > 0.1) return null;
      const g = this.govdeGor(x, z, atan2(this.goz_.x - x, this.goz_.z - z) + PI / 2, c.en, c.gen);
      return this.yerDenetle(x, z, max(0.08, c.en * 0.28)) !== "esya" && (g === null || g > 0.75) ? null : this.gizliYer(c);
    };
    ev.govdeGor = (x, z, yon, en, gen) => this.govdeGor(x, z, yon, en, gen);
    ev.onAcik = (a, b, x, z, r) => this.onAcik(a, b, x, z, r);
    ev.yerDenetle = (x, z, r) => this.yerDenetle(x, z, r);
    ev.gorulenYer = (c, x, z) => this.gorulenYer(c, x, z);
    ev.kadraj = (x, z, en, boy) => (this.resimde || !this.harita ? undefined : this.kadrajda(x, z, en, boy));
    ev.ustTasma = (x, z, y) => (this.resimde || !this.harita ? 0 : this.ustTasma(x, z, y));
    ev.yerSec = (f) => {
      this.yerSec = f;
    };
    ev.kip = () => (this.xr ? "olcen" : this.resimde ? "resim" : "video");
    ev.kisit2 = (x, z, r) => {
      for (const { p, n, yan, arka } of this.duvar || []) {
        const u = (x - p.x) * n.x + (z - p.z) * n.z;
        if (u < r && u > -arka && abs((x - p.x) * n.z - (z - p.z) * n.x) < yan + r) {
          x += n.x * (r - u);
          z += n.z * (r - u);
        }
      }
      const H = this.harita;
      if (!H || this.resimde) return [x, z];
      return H.yalnizEsya(() => {
        // göz açıkken eşya yalnız görülmüş zemine konur: sehpanın arkasında kalan yere konan kap sehpanın üstünde duruyor sanılır
        if (this.goru && this.gozDurum === "acik") {
          if (H.acik(x, z, r)) return [x, z];
          for (const pay of (this.acikYok ?? 0) > this.saat ? [] : [0.85, 0.6]) {
            const q = H.enYakin(x, z, r, 1.6, (X, Z) => H.acik(X, Z, r, pay));
            if (q) return [q.x, q.z];
          }
          if (!(this.acikYok > this.saat)) this.acikYok = this.saat + 0.7;
        }
        const q = H.kapali(x, z, r) && H.enYakin(x, z, r, 1.2);
        return q ? [q.x, q.z] : [x, z];
      });
    };
    const c = (this.bekleyen = yap ? yap(h, h3, this.oda, ev) : new Canli(h, h3, this.oda, ev));
    this.isit(c);
    this.getirAn = performance.now();
    this.konTani = this.taniK = null;
    this.dur = this.bekT = this.araT = 0;
    this.gezi = null;
    this.bekSoz = this.tasin = null;
    this.denSay = this.disT = this.takB = this.yarT = this.gizB = 0;
    this.cikDene = -99;
  }
  // telefon odadaki yerini unuttu: ölçü baştan başlar, hayvan eşyalarıyla yeniden önümüze gelir
  yenidenKoy() {
    const c = this.canli,
      y = this.yelpaze;
    this.haritaKur(true);
    this.yelpaze = y;
    this.duvar = [];
    this.tutulan = this.yerSec = this.konAra = this.cik = null;
    if (!c) return;
    c.kaldir?.();
    c.kok.removeFromParent();
    this.canli = null;
    this.bekleyen = c;
    this.dur = this.araT = this.darT = 0;
    this.soz("ara");
  }
  koy(c, p, yon) {
    this.isik.hemen = 1;
    c.pos.copy(p);
    c.yer.copy(p);
    c.yon = yon ?? atan2(this.goz_.x - p.x, this.goz_.z - p.z);
    this.dokunAra = null;
    this.s.add(c.kok);
    if (c.esyaKok) this.s.add(c.esyaKok);
    c.konum?.(p, c.yon);
    this.canli = c;
    this.bekleyen = null;
    this.konTani = `${this.konDokun ? "dokunulan yere" : "kendiliğinden"}, ${((performance.now() - (this.getirAn || 0)) / 1000).toFixed(0)} saniyede geldi`;
    this.derEl = this.konDokun;
    this.konDokun = this.taniT = 0;
    c.basla(c.gel());
    this.soz("var");
  }
  dokunus(o, d) {
    const c = this.canli;
    if (!c || !this.acik) return;
    if (c.degdi(o, d)) {
      c.dokun();
      return;
    }
    if (d.y > -0.05) {
      // yukarıya dokunuldu: kartal oraya konar
      if (c.yereKon) {
        this.yerSec = (q) => c.yereKon(q);
        this.konYeri(o, d);
      }
      return;
    }
    const t = (c.yer.y - o.y) / d.y;
    if (t < 0.2 || t > 6) return;
    const p = o.clone().addScaledVector(d, t);
    c.gitYeni(p);
  }
  /* -- parmakla gösterilen yüksek yer -- */
  konYeri(o, d) {
    const f = this.yerSec;
    this.yerSec = null;
    if (!f) return;
    if (this.xr) {
      this.konAra = { f, o: o.clone(), d: d.clone(), q: this.isin(o, d), t: 0 };
      return;
    }
    f(this.konGor(o, d));
  }
  // ölçen telefon: ışın yüzeye değer, sonra o yüzeyin üstü yukarıdan yoklanır
  konOlc(dt) {
    const a = this.konAra,
      H = this.harita;
    if (!a) return;
    a.t += dt;
    if (!a.p) {
      if (!a.q.bitti && a.t < 1) return;
      if (a.q.uzak == null) {
        this.konAra = null;
        a.f(null);
        return;
      }
      a.p = a.o.clone().addScaledVector(a.d, a.q.uzak);
      a.L = [];
      const y = H.zemin + 2.35,
        u = hypot(a.d.x, a.d.z) || 1;
      for (const e of [-0.02, 0.02, 0.05, 0.1])
        for (const s of [-0.16, -0.08, 0, 0.08, 0.16]) {
          const x = a.p.x + (a.d.x * e - a.d.z * s) / u,
            z = a.p.z + (a.d.z * e + a.d.x * s) / u;
          a.L.push(this.isin(new T.Vector3(x, y, z), new T.Vector3(0, -1, 0)));
        }
      a.t = 0;
      return;
    }
    if (!a.L.every((q) => q.bitti) && a.t < 1) return;
    this.konAra = null;
    const h = a.p.y - H.zemin,
      S = H.yuksekler(this.goz_, { en: 12, alt: 0.3, ust: 2.3 })
        .filter((q) => hypot(q.x - a.p.x, q.z - a.p.z) < 0.4 && q.y > h - 0.12)
        .sort((p, q) => hypot(p.x - a.p.x, p.z - a.p.z) - hypot(q.x - a.p.x, q.z - a.p.z));
    if (S[0]) return a.f(S[0]);
    // tek nokta da yeter: üstü bulunduysa oraya, bulunamadıysa değdiği yere
    const y = a.L.filter((q) => q.uzak != null)
      .map((q) => 2.35 - q.uzak)
      .filter((q) => q > h - 0.05 && q > 0.25)
      .sort((p, q) => p - q);
    if (h < 0.2 && !y.length) return a.f(null);
    a.f({ x: a.p.x, z: a.p.z, y: y.length ? y[Math.floor(y.length / 2)] : h, yon: atan2(-a.d.x, -a.d.z), ince: true });
  }
  // o noktadaki zemin görüntüde gerçekten zemin mi (öndeki koltuk örtmüyor mu): true | false | undefined (şu an kadrajda değil)
  yerGor(x, z, r = 0.1) {
    const G = this.goru;
    if (!G?.ekran) return undefined;
    const g = G.goz || this.goz_,
      y = (G.zemin ?? this.harita?.zemin ?? 0) - g.y;
    let n = 0,
      t = 0;
    for (let i = 0; i < 9; i++) {
      const u = i && r,
        p = G.ekran(x + sin(i * 0.785) * u - g.x, y, z + cos(i * 0.785) * u - g.z);
      if (!p || p[0] < 0 || p[0] >= 1 || p[1] < 0 || p[1] >= 1) continue;
      t++;
      if (G.S[Math.floor(p[1] * G.h) * G.w + Math.floor(p[0] * G.w)] === 1) n++;
    }
    return t < 5 ? undefined : n >= t * 0.85;
  }
  // hayvandan kişiye doğru inen yolda göz kararsızlaşıp (ya da eşya görüp) renk değişiyorsa ötesi öndeki koltuk ya da masadır, zemin sanılsa da: true = aynı zemin
  onAcik(ex, ez, x, z, r = 0.1) {
    const G = this.goru;
    if (!G?.ekran || !G.R) return true;
    const g = G.goz || this.goz_,
      y = (G.zemin ?? this.harita?.zemin ?? 0) - g.y,
      a = G.ekran(ex - g.x, y, ez - g.z),
      b = G.ekran(x - g.x, y, z - g.z);
    if (!a || !b || b[1] < a[1] + 0.02 || b[0] < 0 || b[0] >= 1 || a[0] < 0 || a[0] >= 1 || a[1] < 0) return true;
    const kis = (v, n) => max(0, min(n - 1, Math.floor(v * n))),
      renk = (p) => {
        const m = [0, 0, 0];
        for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) for (let c = 0; c < 3; c++) m[c] += G.R[(kis(p[1] + i * 0.02, G.h) * G.w + kis(p[0] + k * 0.03, G.w)) * 3 + c] / 9;
        return m;
      };
    // eşyanın kişiye bakan kenarı da, bir karış önü de aynı zemin olmalı; beş sıra bakılır
    r += 0.14;
    let gecti = 0;
    const o = G.ekran(x - g.x + ((g.x - x) * r) / (hypot(g.x - x, g.z - z) || 1), y, z - g.z + ((g.z - z) * r) / (hypot(g.x - x, g.z - z) || 1)) || b;
    for (const k of [-0.1, -0.05, 0, 0.05, 0.1]) {
      let m = 0;
      for (let i = 0; i <= 40; i++) {
        const j = kis(a[1] + ((o[1] - a[1]) * i) / 40, G.h) * G.w + kis(a[0] + k + ((o[0] - a[0]) * i) / 40, G.w);
        if (G.S[j] > 2 || (G.S[j] === 1 && G.G[j] < 195)) m = 1;
      }
      gecti += m;
    }
    if (!gecti) return true;
    const A = renk(a),
      B = renk([o[0], min(0.98, o[1])]),
      p = (A[0] + A[1] + A[2] - B[0] - B[1] - B[2]) / 3;
    return hypot(p * 0.7, A[0] - B[0] - p, A[1] - B[1] - p, A[2] - B[2] - p) < 18;
  }
  // sanılan konma yerinin görüntüdeki üst kenara oturan yüksekliği (zeminden). dönüş: yükseklik; null: bakıldı, kenar yok; undefined: şu an görünmüyor
  kenarOtur(q) {
    const G = this.goru,
      no = { tv: 8, dolap: 7, koltuk: 3, sirt: 3, kol: 3, masa: 6 }[q.tur];
    if (!G?.ekran || no == null) return undefined;
    const g = G.goz || this.goz_,
      z = G.zemin ?? this.harita?.zemin ?? 0,
      // göz eşyanın üstünü görüyorsa (masa, alçak dolap) görüntüdeki üst kenar arkadakidir
      ar = q.arka && g.y - z > q.y + 0.2 ? q.arka : 0,
      dx = q.x - ar * sin(q.yon) - g.x,
      dz = q.z - ar * cos(q.yon) - g.z,
      p = G.ekran(dx, z + q.y - g.y, dz);
    if (!p || p[0] < 0.06 || p[0] > 0.94 || p[1] < 0.05 || p[1] > 0.95) return undefined;
    const v = ustKenar(G, no, p[0], p[1]);
    if (v == null) return null;
    let d = G.isin(p[0], v);
    // etiket kabadır: aynı yerdeki gerçek kenar çizgisi varsa ona oturur
    const e = new T.Vector3(d.x, d.y, d.z).multiplyScalar(2).add(this.goz_).project(this.kam),
      K = !this.xr && abs(e.x) < 0.9 && abs(e.y) < 0.9 && this.kucukKare(150);
    if (K) {
      const k = kenarBul(K.px, K.w, K.h, (e.x + 1) / 2, (1 - e.y) / 2, 0.022);
      if (k) d = this.isin2((e.x + 1) / 2, k.v);
    }
    return g.y - z + (d.y / (hypot(d.x, d.z) || 1e-6)) * hypot(dx, dz);
  }
  // ölçemeyen telefon ya da odanın resmi: dokunulan yerin yakınındaki yatay kenar bulunur, uzaklık yerdeki engelden kestirilir
  konGor(o, d) {
    // tanınan bir eşyanın üstüne dokunulduysa yeri bellidir
    let bil = null;
    for (const q of !this.resimde && this.harita ? this.harita.konaklar([], this.bekci?.N?.ustler?.(), o) : []) {
      const b = new T.Vector3(q.x - o.x, q.y + (this.harita.zemin ?? 0) - o.y, q.z - o.z).normalize().angleTo(d);
      if (b < 0.16 && (!bil || b < bil.b)) bil = { b, q };
    }
    if (bil) {
      const y = this.kenarOtur(bil.q);
      if (y != null && abs(y - bil.q.y) < 0.35) return { ...bil.q, y };
    }
    const v = new T.Vector3().copy(o).add(d).project(this.kam),
      u = [(v.x + 1) / 2, (1 - v.y) / 2],
      K = this.kucukKare(150);
    let w = u[1],
      ince = true,
      guc = 0;
    if (K) {
      const e = kenarBul(K.px, K.w, K.h, u[0], u[1]);
      if (e) {
        w = e.v;
        guc = e.guc;
      } else return null; // düz duvar, boşluk: konacak kenar yok
    }
    const q = this.isin2(u[0], w),
      yt = hypot(q.x, q.z) || 1e-6,
      a = atan2(q.x, q.z),
      H = this.harita;
    let r = 2.3;
    if (!this.resimde && H)
      for (let i = 0.9; i < 3.8; i += 0.06)
        if (H.bak(o.x + sin(a) * i, o.z + cos(a) * i) === 1) {
          r = i + 0.08;
          break;
        }
    if (!this.resimde && this.maske) {
      // o yöndeki zeminin görüntüde bittiği yer: mobilyanın dibi
      const m = this.maske,
        x = min(m.w - 1, Math.floor(u[0] * m.w));
      let y = m.h - 1;
      while (y > 0 && !m.K[y * m.w + x]) y--;
      let bos = 0,
        dip = y;
      for (; y > 0 && bos < 4; y--) m.K[y * m.w + x] ? ((dip = y), (bos = 0)) : bos++;
      const e = this.isin2(u[0], dip / m.h),
        t = e.y < -0.12 ? (-o.y / e.y) * hypot(e.x, e.z) : 9;
      if (dip > w * m.h && t > 1.1 && t < 4.5) r = t + 0.12;
    }
    const eg = q.y / yt;
    let y = o.y + eg * r;
    if (y > 2.2) r = max(1, (2.2 - o.y) / eg);
    if (y < 0.3 && eg < 0) r = max(1, (0.3 - o.y) / eg);
    y = min(2.35, max(0.28, o.y + eg * r));
    return { x: o.x + sin(a) * r, z: o.z + cos(a) * r, y, yon: a + PI, ince, guc };
  }
  // ekranda görünen kare küçültülmüş: video ya da odanın resmi
  kucukKare(W) {
    const k = this.resimde ? this.odaFoto : this.video,
      gw = k?.videoWidth || k?.naturalWidth,
      gh = k?.videoHeight || k?.naturalHeight;
    if (!gw || !gh) return null;
    const H = Math.round((W * innerHeight) / innerWidth),
      c = (this.orta ||= document.createElement("canvas"));
    c.width = W;
    c.height = H;
    try {
      const x = c.getContext("2d", { willReadFrequently: true }),
        o = max(W / gw, H / gh);
      x.drawImage(k, (W - gw * o) / 2, (H - gh * o) / 2, gw * o, gh * o);
      const p = x.getImageData(0, 0, W, H);
      return p?.data && p.width === W ? { px: p.data, w: W, h: H } : null;
    } catch {
      return null;
    }
  }
  /* -- odayı yoklama: telefon ölçebiliyorsa her yöne bakış yollar; duvar ve masa kenarı önceden görülür -- */
  *yokla(c, L, ist) {
    const pay = c.en * 0.5 + 0.06,
      HR = this.resimde ? null : this.harita,
      r = c.iz(),
      B = !c.ucus && HR && this.bakar() ? this.ekranBak() : null,
      ic = B && this.kadrajda(c.pos.x, c.pos.z, 0, 0, 0.02, B),
      git = (y) => {
        if (!HR) return ist;
        let b = 0;
        for (let u = 0.1; u <= ist + 0.001; u += 0.08) {
          const x = c.pos.x + sin(y) * u,
            z = c.pos.z + cos(y) * u;
          if (HR.kapali(x, z, r) || (HR.bak(x, z) === 0.5 && HR.karanlik(x, z))) break;
          if (ic && !this.kadrajda(x, z, c.en * 0.4, 0, 0.02, B)) break; // çocuğun gördüğü yerde kalır
          b = u;
        }
        return b;
      };
    if (!this.xr) {
      let e = { yon: L[0], bos: 0 };
      for (const y of L) {
        const b = git(y);
        if (b > e.bos + 0.05) e = { yon: y, bos: min(ist, b) };
        if (e.bos > ist * 0.75) break;
      }
      return e;
    }
    let iyi = { yon: L[0], bos: 0 };
    for (const y of L.slice(0, 6)) {
      const d = new T.Vector3(sin(y), 0, cos(y)),
        S = [this.isin(c.pos.clone().add(new T.Vector3(0, max(0.08, c.S * 0.5), 0)), d)];
      const n = 3;
      for (let i = 1; i <= n; i++)
        S.push(
          this.isin(
            c.pos
              .clone()
              .addScaledVector(d, (ist * i) / n)
              .add(new T.Vector3(0, 0.35, 0)),
            new T.Vector3(0, -1, 0),
          ),
        );
      const son = c.t + 0.7;
      yield () => S.every((q) => q.bitti) || c.t > son;
      let bos = ist;
      if (S[0].uzak != null) bos = min(bos, S[0].uzak - pay);
      if (!c.ucus)
        for (let i = 1; i <= n; i++)
          if (S[i].bitti && (S[i].uzak == null || abs(S[i].uzak - 0.35) > 0.09)) {
            bos = min(bos, (ist * (i - 1)) / n);
            break;
          }
      bos = min(bos, git(y));
      if (bos > iyi.bos) iyi = { yon: y, bos: max(0, bos) };
      if (bos > ist * 0.75) break;
    }
    return iyi;
  }
  isin(o, d) {
    const q = { bitti: false, uzak: null };
    try {
      this.xr
        .requestHitTestSource({ space: this.uzay, offsetRay: new XRRay({ x: o.x, y: o.y, z: o.z, w: 1 }, { x: d.x, y: d.y, z: d.z, w: 0 }) })
        .then(
          (k) => this.isinlar.push({ k, q, o, n: 0 }),
          () => {
            q.bitti = true;
          },
        );
    } catch {
      q.bitti = true;
    }
    return q;
  }
  kare(an, cer) {
    if (!this.acik) return;
    const gecen = this.son ? (an - this.son) / 1000 : 0.016,
      dt = min(0.05, gecen), // hareketin adımı: hayvan sıçramasın
      ds = min(0.25, gecen); // gerçek süre: saniyede 20 kareden yavaş telefonda bekleme süreleri uzamasın, telefonun dönüşü olduğundan hızlı sanılmasın
    this.fps = this.fps ? this.fps + (1 / max(0.004, gecen) - this.fps) * 0.04 : 30;
    if ((this.taniT = (this.taniT || 0) - ds) < 0) ((this.taniT = 1), this.taniYaz());
    if (this.son && this.canli?.gor >= 1) this.hizOlc(an - this.son);
    this.son = an;
    const v = new T.Vector3();
    if (this.xr && cer) {
      const p = cer.getViewerPose(this.uzay);
      // izleme kopunca hayvan durduğu yerde yaşar; uzun sürerse ne yapılacağı söylenir
      this.kayip = p ? 0 : (this.kayip || 0) + ds;
      // AR yerini hiç bulamıyorsa (düz, loş zemin) hayvan beklerken görüntü kipine geçilir; bir dahaki sefer AR yine denenir
      if (this.kayip > 12 && this.bekleyen) return void this.duzeGec(false);
      if (this.kayip > 2 && !this.kayipSoz) {
        this.kayipSoz = true;
        this.soz("kayip");
      } else if (p && this.kayipSoz) {
        this.kayipSoz = false;
        this.dondu();
      }
      if (p) {
        this.goz_.copy(p.transform.position);
        (this.yonX ||= new T.Quaternion()).copy(p.transform.orientation);
        this.derinlik(cer, p);
        this.xrV = p.views[0];
        this.derGizli(ds);
        this.xrKamera = !!this.xrV.camera;
        this.donOlc(this.yonX, ds);
        this.gozBak(ds);
        this.xrDenetle(ds);
        if (!this.xr) return; // görüntü kipine geçildi
        if ((this.isT = (this.isT || 0) - dt) < 0) {
          this.isT = 0.3;
          this.isikXr(cer);
        }
      }
      this.isinlar = this.isinlar.filter((i) => {
        let R;
        try {
          R = cer.getHitTestResults(i.k);
        } catch {
          i.q.bitti = true;
          return false;
        }
        const e = R[0]?.getPose(this.uzay);
        if (e) {
          i.q.uzak = v.copy(e.transform.position).distanceTo(i.o);
          this.yuzey(e.transform);
        }
        if (e || ++i.n > 3) {
          i.q.bitti = true;
          i.k.cancel();
          return false;
        }
        return true;
      });
      if (p) this.olc(cer, p, ds);
      this.konOlc(ds);
      if (this.bekleyen && p) this.ara(cer, ds);
    } else if (!this.xr) {
      this.yonle(ds);
      this.fovUy(ds);
      this.donOlc(this.kam.quaternion, ds);
      if (!this.resimde) {
        this.gorus(ds);
        this.yerGotur(ds);
        this.gozBak(ds);
      }
      if (this.bekleyen) this.duzAra(ds);
    }
    if (this.kaynak && this.xr && cer && this.tutulan) {
      const p = cer.getPose(this.kaynak.targetRaySpace, this.uzay);
      if (p) {
        this.sonIsin = [
          new T.Vector3().copy(p.transform.position),
          new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion().copy(p.transform.orientation)),
        ];
        this.suruklendi(...this.sonIsin);
      }
    }
    if (this.canli?.ev && this.xr) {
      const e = this.canli.ev,
        u = hypot(this.goz_.x - e.x, this.goz_.z - e.z);
      this.uzakta = u > 4.6 ? (this.uzakta || 0) + dt : 0;
      if (this.uzakta > 2.5 && this.uzakta - dt <= 2.5) this.soz("uzak");
    }
    if (this.canli) {
      if (this.xr && this.harita.zemin != null) this.canli.zeminle(this.harita.zemin, dt);
      this.canli.guncelle(dt);
      this.engelden(this.canli, dt);
      this.duvardan(this.canli, dt);
      this.canli.yurut(dt);
      this.tasi(this.canli, dt);
      this.takip(dt);
      this.isik.izle(this.canli);
    }
    if (!this.derVar || !this.xr) this.ortGor();
    const G = this.r.shadowMap,
      ara = KALITE[this.kalite].ara;
    G.autoUpdate = ara < 2;
    // gölge haritası yeni boyuyla kurulduğu karede hemen çizilir, yoksa gölge bir an kaybolur
    if (ara > 1 && ((this.golgeN = ((this.golgeN || 0) + 1) % ara) === 0 || this.golgeYeni)) G.needsUpdate = true;
    this.golgeYeni = 0;
    this.isilti(dt);
    this.r.render(this.s, this.kam);
    // eşya, hayvan konmadan da tanınır: yer seçilirken dolu yer bilinir, kartal gelince konacağı yer hazırdır
    if (!this.resimde && this.bekci) {
      const q = this.xr ? this.yonX : this.kam.quaternion;
      if (q) {
        this.donOlc(q, ds);
        this.bekci.isle(this.goru);
        if (this.canli && this.nesneBek) {
          this.nesneBek = false;
          this.harita.nesneKoy(this.bekci.N.engeller());
        }
      }
    }
    if ((this.supT = (this.supT || 0) + dt) > 4) {
      this.supT = 0;
      this.supur();
    }
    if (this.fotoIste) {
      const f = this.fotoIste;
      this.fotoIste = null;
      try {
        f(this.xr ? this.fotoXr(cer) : this.fotoDuz());
      } catch {
        f(null);
      }
    }
  }
  /* -- teşhis: kullanıcının "Büyükler için"de okuyup bize yazabileceği kısa, gerçek durum. Yalnız telefonda kalır -- */
  taniYaz() {
    if (this.resimde) return;
    const g = this.goru,
      V = this.video,
      z = this.gozDurum,
      L = this.akis?.getVideoTracks?.()[0]?.label,
      G = globalThis.petroomGoz,
      T_ = (this.taniK ||= { oran: 0, kare: 0, goru: null });
    if (g && g !== T_.goru) ((T_.goru = g), T_.kare++, (T_.oran = max(T_.oran, g.oran || 0)));
    // her parça "Büyükler için"de ayrı satırdır: kısa, ekran görüntüsünden okunur
    const m = [
      this.xr ? `Kamera: AR (görüntü ${this.xrKamera ? (this.xrOkundu ? "var" : "okunamadı") : "yok"}, derinlik ${this.derVar && this.sonDer ? "var" : "yok"})` : "Kamera: düz görüntü" + (this.arNeden || arKor() ? ` (AR olmadı: ${this.arNeden || "odayı göremiyor"})` : ""),
      this.xr ? "" : `Yön sensörü: ${this.yonum ? "var" : "yok"}`,
      z === "acik" ? `Oda tanıma: ${this.gozcu?.ms ? "çalışıyor, " + Math.round(this.gozcu.ms) + " ms" : "hazır"}` : z === "yukleniyor" ? `Oda tanıma: iniyor, %${Math.round(100 * (this.gozYol || 0))}` : `Oda tanıma: çalışmıyor${G?.neden ? " (" + String(G.neden).slice(0, 60) + ")" : ""}`,
      `Zemin: ${T_.oran > 0.04 ? `görüldü, %${Math.round(100 * T_.oran)}` : this.xr && this.harita?.zemin != null ? "ölçüldü" : "görülmedi"}`,
      this.konTani ? `Hayvan: ${this.konTani}` : this.bekleyen ? `Hayvan: ${Math.round((performance.now() - (this.getirAn || 0)) / 1000)} saniyedir yer arıyor` : "",
      this.xr || !V?.videoWidth ? "" : `Video: ${V.videoWidth}x${V.videoHeight}${LENS.exec(L || "") ? ", lens " + LENS.exec(L)[1] : ""}, açı ${Math.round(this.kam.fov)}`,
      `Ekran: ${innerWidth}x${innerHeight}, saniyede ${Math.round(this.fps || 0)} kare`,
    ];
    this.taniSoz = m.filter(Boolean).join(" · ");
    this.taniAn = Date.now();
    try {
      localStorage.setItem("petroomTani", JSON.stringify({ an: this.taniAn, soz: this.taniSoz }));
    } catch {}
  }
  donOlc(q, dt) {
    this.donHiz = yakla(this.donHiz || 0, dt ? q.angleTo((this.onQ ||= q.clone())) / dt : 0, 8, dt);
    this.onQ.copy(q);
  }
  /* -- fotoğraf: kameranın görüntüsü ile hayvan tek resimde; yalnızca telefonda kalır -- */
  foto() {
    if (!this.acik || !this.canli) return Promise.resolve(null);
    return new Promise((r) => {
      this.fotoIste = r;
      setTimeout(() => {
        if (this.fotoIste === r) ((this.fotoIste = null), r(null));
      }, 1500);
    });
  }
  // hayvanın ekrandaki yeri [0..1, 0..1]; görünmüyorsa null
  hayvanYeri() {
    const c = this.canli;
    if (!c || !(c.gor > 0.5)) return null;
    const k = this.xr ? this.r.xr.getCamera() : this.kam,
      v = new T.Vector3(c.pos.x, c.pos.y + (c.kat || 0) + (c.H || 0.5) * 0.55, c.pos.z).project(k);
    return v.z < 1 && abs(v.x) < 0.95 && abs(v.y) < 0.95 ? [(v.x + 1) / 2, (1 - v.y) / 2] : null;
  }
  // telefon AR'da kamera görüntüsünü veriyor mu
  fotoVar() {
    return !this.xr || !!this.xrKamera;
  }
  fotoDuz() {
    const c = document.createElement("canvas"),
      o = min(2, 1600 / max(innerWidth, innerHeight)),
      W = (c.width = Math.round(innerWidth * o)),
      H = (c.height = Math.round(innerHeight * o)),
      k = c.getContext("2d"),
      kapla = (g, w, h) => {
        const s = max(W / w, H / h);
        k.drawImage(g, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s);
      };
    k.fillStyle = "#10202b";
    k.fillRect?.(0, 0, W, H);
    if (this.resimde) {
      if (this.arka?.naturalWidth) kapla(this.arka, this.arka.naturalWidth, this.arka.naturalHeight);
      if (this.isik.gece > 0) {
        k.fillStyle = `rgba(13,22,58,${(0.5 * this.isik.gece).toFixed(2)})`;
        k.fillRect?.(0, 0, W, H);
      }
    } else if (this.video?.videoWidth) kapla(this.video, this.video.videoWidth, this.video.videoHeight);
    k.drawImage(this.tuval, 0, 0, W, H);
    return c;
  }
  fotoXr(cer) {
    const v = cer.getViewerPose(this.uzay)?.views[0],
      q = v?.camera;
    if (!q) return null;
    const r = this.r;
    this.baglam ||= new XRWebGLBinding(this.xr, r.getContext());
    const w = min(1080, q.width),
      px = this.fotoCiz(this.baglam.getCameraImage(q), v, w, Math.round((w * q.height) / q.width)),
      c = document.createElement("canvas");
    c.width = px.w;
    c.height = px.h;
    const k = c.getContext("2d"),
      D = k.createImageData(px.w, px.h),
      s = px.w * 4;
    for (let y = 0; y < px.h; y++) D.data.set(px.d.subarray((px.h - 1 - y) * s, (px.h - y) * s), y * s);
    for (let i = 3; i < D.data.length; i += 4) D.data[i] = 255;
    k.putImageData(D, 0, 0);
    return c;
  }
  // doku: WebGL kamera görüntüsü; üstüne sahne çizilir, pikseller okunur (alttan üste)
  fotoCiz(doku, v, w, h) {
    const r = this.r,
      t = new T.Texture(),
      p = r.properties.get(t),
      rt = new T.WebGLRenderTarget(w, h),
      kam = new T.Camera(),
      m = new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { t: { value: t }, ters: { value: this.xrTers ? 1 : 0 } },
        vertexShader: "uniform float ters;varying vec2 u;void main(){u=vec2(uv.x,mix(uv.y,1.-uv.y,ters));gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: "uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}",
      }),
      g = new T.Mesh(new T.PlaneGeometry(2, 2), m),
      s = new T.Scene(),
      xr = r.xr.enabled,
      ot = r.autoClear,
      B = this.oda.derB.value,
      bx = B.x,
      by = B.y,
      eski = r.getRenderTarget(),
      d = new Uint8Array(w * h * 4);
    p.__webglTexture = doku;
    p.__webglInit = true;
    rt.isXRRenderTarget = true; // renkler ekrandaki gibi yazılsın
    rt.texture.colorSpace = T.SRGBColorSpace;
    g.frustumCulled = false;
    s.add(g);
    kam.matrixAutoUpdate = false;
    kam.matrix.fromArray(v.transform.matrix);
    kam.matrixWorld.copy(kam.matrix);
    kam.matrixWorldInverse.copy(kam.matrix).invert();
    kam.matrixWorldAutoUpdate = false;
    kam.projectionMatrix.fromArray(v.projectionMatrix);
    kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
    try {
      dokuAyar(r, r.getContext(), doku);
      r.xr.enabled = false;
      B.x = w;
      B.y = h;
      r.setRenderTarget(rt);
      r.autoClear = false;
      r.clear();
      r.render(s, kam);
      r.render(this.s, kam);
      r.readRenderTargetPixels(rt, 0, 0, w, h, d);
    } finally {
      B.x = bx;
      B.y = by;
      r.state.unbindTexture();
      r.autoClear = ot;
      r.setRenderTarget(eski);
      r.xr.enabled = xr;
      p.__webglTexture = undefined;
      rt.dispose();
      m.dispose();
      g.geometry.dispose();
    }
    return { d, w, h };
  }
  // ölçülen yüzey: yatayı zemin olabilir, diki duvar ya da mobilyadır
  yuzey(tr) {
    const n = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion().copy(tr.orientation)),
      p = tr.position,
      H = this.harita,
      u = hypot(p.x - this.goz_.x, p.y - this.goz_.y, p.z - this.goz_.z);
    if (n.y > 0.85) {
      H.yataySay(p.y);
      H.ustSay(p.x, p.y, p.z, 1.5);
      this.zeminOyla(p);
    }
    if (H.zemin != null) {
      const h = p.y - H.zemin;
      if (abs(n.y) < 0.5 && h > 0.05 && h < 1.9) H.engelKoy(p.x, p.z, 2, max(h, 0.3));
      else H.nokta(p.x, p.y, p.z, u);
    }
    this.duvarEkle(tr);
  }
  /* -- odayı sürekli ölçer: bakış yelpazesi, derinlik görüntüsü ve telefonun bulduğu düzlemler haritaya yazılır -- */
  olc(cer, p, dt) {
    const H = this.harita;
    this.saat += dt;
    if ((this.itT -= dt) < 0) {
      this.itT = 0.09;
      for (const k of this.yelpaze) {
        let e;
        try {
          e = cer.getHitTestResults(k)[0]?.getPose(this.uzay);
        } catch {}
        if (e) this.yuzey(e.transform);
      }
    }
    if ((this.olcT -= dt) > 0) return;
    this.olcT = 0.14;
    const D = this.sonDer,
      G = p.views[0];
    if (D?.getDepthInMeters && G.projectionMatrix) {
      const P = (this.tersP ||= new T.Matrix4()),
        M = (this.gorM ||= new T.Matrix4()),
        v = new T.Vector3();
      P.fromArray(G.projectionMatrix).invert();
      M.fromArray(G.transform.matrix);
      const kay = Math.random(),
        L = [];
      for (let j = 0; j < 17; j++)
        for (let i = 0; i < 13; i++) {
          const x = (i + 0.2 + 0.6 * kay) / 13,
            y = (j + 0.2 + 0.6 * (1 - kay)) / 17;
          let d;
          try {
            d = D.getDepthInMeters(x, y);
          } catch {
            continue;
          }
          if (!(d > 0.2) || d > 5.5) continue;
          v.set(x * 2 - 1, 1 - y * 2, 0.5).applyMatrix4(P);
          v.multiplyScalar(-d / v.z);
          const u = v.length();
          v.applyMatrix4(M);
          L.push([v.x, v.y, v.z, u, i, j]);
        }
      // yatay yüzey: komşusuyla aynı yükseklikteki noktalar
      for (let q = 1; q < L.length; q++) {
        const a = L[q],
          b = L[q - 1];
        if (a[5] === b[5] && abs(a[1] - b[1]) < 0.012 * (1 + a[3]) && hypot(a[0] - b[0], a[2] - b[2]) > 0.03) H.yataySay(a[1], 0.5);
      }
      if (H.zemin != null) {
        for (const a of L) H.nokta(a[0], a[1], a[2], a[3]);
        // yüksek yatay yüzey (masa, dolap): alt alta iki noktanın yüksekliği aynıdır; öndeki bir şeyin üst kenarı (televizyon): üstünde birden uzaklaşır
        const I = new Map(L.map((a) => [a[4] * 32 + a[5], a]));
        for (const a of L) {
          if (a[1] - H.zemin < 0.25 && a[5] < 2) continue;
          const b = I.get(a[4] * 32 + a[5] - 1);
          if (b && abs(a[1] - b[1]) < 0.02 && hypot(a[0] - b[0], a[2] - b[2]) > 0.05 && hypot(a[0] - b[0], a[2] - b[2]) < 0.6) {
            H.ustSay(a[0], a[1], a[2], 0.6);
            H.ustSay(b[0], b[1], b[2], 0.6);
          } else if (a[3] < 4.6 && (!b || b[3] - a[3] > 0.1 + a[3] * 0.03) && a[5] > 0) {
            const X = (a[4] + 0.2 + 0.6 * kay) / 13,
              da = D.getDepthInMeters(X, (a[5] + 0.2 + 0.6 * (1 - kay)) / 17);
            let y0 = (a[5] - 1 + 0.2 + 0.6 * (1 - kay)) / 17,
              y1 = (a[5] + 0.2 + 0.6 * (1 - kay)) / 17,
              de = da;
            for (let q = 0; q < 6; q++) {
              const m = (y0 + y1) / 2,
                d = D.getDepthInMeters(X, m);
              if (d > 0.2 && abs(d - de) < 0.035 + de * 0.02) ((y1 = m), (de = d));
              else y0 = m;
            }
            v.set(X * 2 - 1, 1 - y1 * 2, 0.5).applyMatrix4(P);
            v.multiplyScalar(-de / v.z);
            v.applyMatrix4(M);
            H.ustSay(v.x, v.y, v.z, 0.7);
          }
        }
      }
    }
    // görülen engellerin üstü yukarıdan yoklanır
    if (H.zemin != null && (this.ustT = (this.ustT || 0) - 1) < 0 && this.isinlar.length < 12) {
      this.ustT = 1;
      for (const [x, z] of H.ustAday(this.goz_)) this.isin(new T.Vector3(x, H.zemin + 2.35, z), new T.Vector3(0, -1, 0));
    }
    try {
      for (const d of cer.detectedPlanes || []) {
        const e = cer.getPose(d.planeSpace, this.uzay);
        if (!e || this.gorulen?.get(d) === d.lastChangedTime) continue;
        (this.gorulen ||= new WeakMap()).set(d, d.lastChangedTime);
        if (d.orientation === "horizontal") {
          const y = e.transform.position.y;
          H.yataySay(y, min(12, d.polygon.length * 1.5));
          if (H.zemin != null && y - H.zemin > 0.3) {
            const M = new T.Matrix4().fromArray(e.transform.matrix),
              V = d.polygon.map((q) => new T.Vector3(q.x, q.y, q.z).applyMatrix4(M)),
              B = new T.Box3().setFromPoints(V);
            for (let x = B.min.x; x <= B.max.x; x += 0.07)
              for (let z = B.min.z; z <= B.max.z; z += 0.07) {
                let ic = false;
                for (let i = 0, j = V.length - 1; i < V.length; j = i++)
                  if (V[i].z > z !== V[j].z > z && x < ((V[j].x - V[i].x) * (z - V[i].z)) / (V[j].z - V[i].z) + V[i].x) ic = !ic;
                if (ic) H.ustSay(x, y, z, 3);
              }
          }
        } else if (H.zemin != null) {
          const M = new T.Matrix4().fromArray(e.transform.matrix),
            V = d.polygon.map((q) => new T.Vector3(q.x, q.y, q.z).applyMatrix4(M));
          for (let i = 0; i < V.length; i++) {
            const a = V[i],
              b = V[(i + 1) % V.length],
              n = Math.ceil(hypot(a.x - b.x, a.z - b.z) / 0.07);
            for (let j = 0; j <= n; j++) H.engelKoy(a.x + ((b.x - a.x) * j) / (n || 1), a.z + ((b.z - a.z) * j) / (n || 1), 4, 1.5);
          }
        }
      }
    } catch {}
    H.zeminBul(this.goz_.y);
  }
  /* -- ölçemeyen telefon: zemin görüntüdeki renginden, kişinin adımları yerdeki desenden bulunur -- */
  isin2(u, v) {
    const d = (this.y2 ||= new T.Vector3());
    d.set(u * 2 - 1, 1 - v * 2, 0.5)
      .applyMatrix4(this.kam.projectionMatrixInverse)
      .applyQuaternion(this.kam.quaternion)
      .normalize();
    return { x: d.x, y: d.y, z: d.z };
  }
  gorus(dt) {
    this.saat += dt;
    const V = this.video;
    if (!(this.canli || this.bekleyen) || !V || V.readyState < 2 || !V.videoWidth) return;
    const izle = (this.izT -= dt) < 0,
      gor = (this.gorT -= dt) < 0;
    if (!izle && !gor) return;
    const W = 84,
      H = Math.round((W * innerHeight) / innerWidth / 2) * 2,
      c = (this.kucuk ||= document.createElement("canvas"));
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    const k = c.getContext("2d", { willReadFrequently: true }),
      o = max(W / V.videoWidth, H / V.videoHeight),
      a = V.videoWidth * o,
      b = V.videoHeight * o;
    let px;
    try {
      k.drawImage(V, (W - a) / 2, (H - b) / 2, a, b);
      px = k.getImageData(0, 0, W, H);
    } catch {
      return;
    }
    if (!px?.data || px.width !== W) return;
    px = px.data;
    const isin = (u, v) => this.isin2(u, v),
      g = this.goz_;
    if (gor) this.isikGor(px, W, H);
    if (gor && (this.keskT = (this.keskT ?? 1) - 1) < 0) {
      this.keskT = this.canli ? 9 : 1;
      this.keskinOlc();
    }
    if (gor) {
      this.gorT = 0.3;
      const iyi = (s) => {
        if (!s || s[0] < 0.05 || s[0] > 0.95 || s[1] < 0.05 || s[1] > 0.96) return false;
        if (!this.model) return true;
        let l = 0,
          m = 0,
          n = 0;
        const x = Math.round(s[0] * W),
          y = Math.round(s[1] * H);
        for (let q = -2; q <= 2; q++)
          for (let e = -2; e <= 2; e++) {
            const i = (min(H - 1, max(0, y + q)) * W + min(W - 1, max(0, x + e))) * 4,
              t = px[i] + px[i + 1] + px[i + 2] + 30;
            l += (t - 30) / 75;
            m += (255 * (px[i] - px[i + 1])) / t / 25;
            n += (255 * (px[i + 1] - px[i + 2])) / t / 25;
          }
        return abs(l - this.model.m[0]) < 60 && hypot(m - this.model.m[1], n - this.model.m[2]) < 16;
      };
      const e = this.canli,
        ay = e && this.ekran(e.pos.x - g.x, -g.y, e.pos.z - g.z),
        gozlu = this.goru && this.gozDurum === "acik",
        th = this.tohum && this.ekran(this.tohum[0] - g.x, -g.y, this.tohum[1] - g.z),
        // göz açıkken zemin onundur; açılamadıysa parmakla gösterilen yerin rengi yayılır
        t =
          gozlu || this.bekleyen
            ? null
            : [!this.model && th, ay && [ay[0], min(0.95, ay[1] + 0.05)], [0.5, 0.9], [0.2, 0.9], [0.8, 0.9], [0.5, 0.7]].find(iyi);
      if (gozlu) {
        this.maske = this.goruMaske(42, H >> 1);
        if (this.maske.oran > 0.05) this.renkOgren(px, W, H, this.maske);
      } else if (t && this.isin2(t[0], t[1]).y < -0.12) {
        const m = zeminGor(px, W, H, t, this.model);
        this.maske = m;
        if (m.oran > 0.04) {
          this.model = m.model;
          zeminSer(m, this.harita, isin, g, this.saat);
        }
      }
    }
    if (izle) {
      this.izT = this.izci.hizli() ? 0.05 : 0.1;
      const G = new Float32Array(W * H);
      for (let i = 0; i < G.length; i++) G[i] = (px[i * 4] + 2 * px[i * 4 + 1] + px[i * 4 + 2]) / 4;
      esitle(G, W);
      const m = this.maske,
        s = !this.yonum && this.sanal,
        K = { g: G, w: W, h: H },
        o = (this.izYer ||= { x: g.x, z: g.z, an: this.saat - 0.1 });
      if (s) this.sanalDon(this.doner.bak(K), H);
      else if (this.yonum && (this.fovS?.b ?? 0) < 2.5) this.fovOlc(this.doner.bak(K), H);
      const e = (this.se ||= new T.Euler()),
        q = s ? (this.izQ ||= new T.Quaternion()).setFromEuler(e.set(s.x, s.y, s.z, "YXZ")) : this.hamQ || this.kam.quaternion,
        r = this.izci.adim(
          K,
          { q: [q.x, q.y, q.z, q.w], fov: this.kam.fov, en: innerWidth / innerHeight, y: g.y, x: o.x, z: o.z, dt: this.saat - o.an, serbest: !!s, an: this.son / 1000, yon: this.yon, don: s && this.doner },
          m && ((u, v) => m.K[Math.floor(v * m.h) * m.w + Math.floor(u * m.w)]),
        );
      o.an = this.saat;
      if (r && (r.yerBul || hypot(r.x - o.x, r.z - o.z) < 0.5)) {
        ((o.x = r.x), (o.z = r.z));
        if (r.yerBul) this.bulAn = this.saat; // yeri yeniden bulundu: hayvan yerine sıçramadan, süzülerek döner
        if (s) {
          // yürüyüş dönüş sanılmasın: duruşun bütünü yerdeki köşelerden düzeltilir
          e.setFromQuaternion(q.set(...r.q), "YXZ");
          ((s.kx += e.x - s.x), (s.ky += e.y - s.y), (s.kz += e.z - s.z));
          ((s.x = e.x), (s.y = e.y), (s.z = e.z));
        }
      }
    }
  }
  // kişinin yeri her karede akar: iki ölçü arasında son hızla sürer
  yerGotur(dt) {
    const o = this.izYer,
      p = this.kam.position;
    if (!o) return;
    const V = this.izci.hiz || [0, 0],
      t = min(0.15, this.saat - o.an);
    const k = this.saat - this.bulAn < 0.7 ? 6 : 18;
    p.x = yakla(p.x, o.x + V[0] * t, k, dt);
    p.z = yakla(p.z, o.z + V[1] * t, k, dt);
    this.kam.updateMatrixWorld();
    this.goz_.copy(p);
  }
  // odanın ışığı: ortalama parlaklık ve renk; bakılan her yönün aydınlığı akılda tutulur, ışık en aydınlık yandan (pencere, lamba) gelir
  isikGor(px, W, H) {
    let r = 0,
      g = 0,
      b = 0,
      n = 0;
    const B = (this.isikYon ||= new Float32Array(16).fill(-1)),
      T_ = new Float32Array(16),
      S = new Float32Array(16),
      d = new T.Vector3(),
      P = [0, 0, 0]; // parlak yerlerin rengi: beyaz duvar, perde, lamba ışığın rengini gösterir
    let tepe = 0,
      ust = 0;
    // görüntünün en koyu yüzde ikisi: gerçek siyah değildir, çoğu odada biraz da renklidir
    const KR = [],
      kara = [0, 0, 0];
    for (let i = 0; i < W * H; i += 5) KR.push(i);
    const kl = (i) => px[i * 4] + 2 * px[i * 4 + 1] + px[i * 4 + 2];
    KR.sort((a, b) => kl(a) - kl(b));
    const kn = max(4, Math.round(KR.length * 0.02));
    for (let j = 0; j < kn; j++) for (let c = 0; c < 3; c++) kara[c] += px[KR[j] * 4 + c] / kn / 255;
    for (let y = 1; y < H; y += 3)
      for (let x = 1; x < W; x += 3) {
        const i = (y * W + x) * 4,
          l = (px[i] + px[i + 1] + px[i + 2]) / 765;
        r += px[i];
        g += px[i + 1];
        b += px[i + 2];
        n++;
        if (px[i] < 251) {
          const k = l ** 3;
          for (let c = 0; c < 3; c++) P[c] += px[i + c] * k;
        }
        // parlak yer ışığın kendisidir: doygun nokta çok sayılır; yerdeki parlama sayılmaz
        if ((x + y) % 2) continue;
        const q = this.isin2(x / W, y / H);
        if (q.y < -0.25) continue;
        const a = (Math.floor((atan2(q.x, q.z) / TAU) * 16) + 16) % 16,
          w = l ** 4;
        T_[a] += w;
        S[a]++;
        tepe += w;
        ust += w * max(0, q.y);
      }
    if (!n) return;
    for (let a = 0; a < 16; a++) if (S[a] > 3) B[a] = B[a] < 0 ? T_[a] / S[a] : B[a] + (T_[a] / S[a] - B[a]) * 0.25;
    let o = 0,
      m = 0;
    for (const v of B) if (v >= 0) ((o += v), m++);
    o /= m || 1;
    let en = 0,
      top = 0;
    B.forEach((v, a) => {
      if (v < 0) return;
      const e = max(0, v - o);
      en = max(en, e);
      top += e;
      d.x += sin(((a + 0.5) / 16) * TAU) * e;
      d.z += cos(((a + 0.5) / 16) * TAU) * e;
    });
    const guv = m > 1 ? min(1, (en / (o + 0.03)) * 0.8) * min(1, top / (o + 0.05)) : 0, // ışığın yanı ne kadar belli
      u = hypot(d.x, d.z) || 1,
      yat = 0.62 * guv,
      l = (r + g + b) / 3 / n,
      c = this.canli,
      G = this.goz_,
      ay = c && this.ekran(c.pos.x - G.x, c.pos.y - G.y, c.pos.z - G.z);
    // hayvanın altındaki yerin rengi: kamera görüntüsünde hayvan yoktur, zemin olduğu gibi görünür
    let zem = null;
    if (ay && ay[0] > 0.05 && ay[0] < 0.95 && ay[1] > 0.05 && ay[1] < 0.97) {
      const x0 = Math.round(ay[0] * W),
        y0 = Math.round(ay[1] * H);
      zem = [0, 0, 0];
      let k = 0;
      for (let y = max(0, y0 - 2); y <= min(H - 1, y0 + 3); y++)
        for (let x = max(0, x0 - 4); x <= min(W - 1, x0 + 4); x++, k++) for (let q = 0; q < 3; q++) zem[q] += px[(y * W + x) * 4 + q];
      zem = zem.map((v) => v / k);
    }
    this.isik.olc(
      l,
      r / n,
      g / n,
      b / n,
      new T.Vector3(
        0.12 * (1 - guv) + (d.x / u) * yat,
        0.95 - 0.2 * guv * (1 - min(1, (ust / (tepe + 1e-4)) * 2)),
        0.16 * (1 - guv) + (d.z / u) * yat,
      ).normalize(),
      { zem, sert: 0.2 + 0.7 * guv, parlak: P, kara },
    );
  }
  // WebXR ışık ölçümü: gücü, rengi ve yönü telefon verir
  isikXr(cer) {
    if (!this.sonda) return;
    let e;
    try {
      e = cer.getLightEstimate(this.sonda);
    } catch {
      this.sonda = null;
    }
    if (!e) return;
    const p = e.primaryLightIntensity,
      d = e.primaryLightDirection,
      s = e.sphericalHarmonicsCoefficients,
      c = [0, 1, 2].map((i) => max(0.02, (s?.[i] || 0) * 0.886 + (p ? [p.x, p.y, p.z][i] * 0.25 : 0))),
      l = (c[0] + c[1] + c[2]) / 3;
    this.isik.olc(
      max(10, min(210, 150 * l ** 0.6)),
      ...c.map((v) => v * 100),
      d && d.y > 0.15 ? new T.Vector3(d.x * 0.6, max(0.6, d.y), d.z * 0.6).normalize() : null,
      // ana ışık çevreden ne kadar güçlüyse gölge o kadar belirgin
      { sert: p && s ? min(0.95, 0.15 + (0.6 * (p.x + p.y + p.z)) / (0.3 + 3 * (abs(s[0]) + abs(s[1]) + abs(s[2])))) : 0.5 },
    );
  }
  ekran(x, y, z) {
    const v = (this.v2 ||= new T.Vector3());
    v.set(x, y, z).applyQuaternion((this.tq ||= new T.Quaternion()).copy(this.kam.quaternion).invert());
    if (v.z > -0.05) return null;
    v.applyMatrix4(this.kam.projectionMatrix);
    return [(v.x + 1) / 2, (1 - v.y) / 2];
  }
  duzAra(dt) {
    const c = this.bekleyen;
    if (this.resimde) {
      if ((this.dur += dt) > 0.7) {
        const p = this.duzYer();
        this.olcekKoy(c, this.boyUydur(c, p.x, p.z).s);
        this.koy(c, p);
      }
      return;
    }
    // zemin gerçekten görülmeden konmaz
    if (this.gozDurum === "acik" && (this.dur += dt) > 0.3) {
      this.dur = 0;
      const p = this.donHiz < 1.2 && this.konSec();
      if (p) {
        this.olcekKoy(c, p.s);
        return this.koy(c, new T.Vector3(p.x, 0, p.z), p.yon);
      }
    }
    this.bekleSoz(dt);
  }
  // harita sonradan öğrenince hayvan eşyanın içinde kalmışsa boş yere çıkar
  engelden(c, dt) {
    const H = this.harita;
    if (!H || this.resimde || c.ucus || c.katKilit || c.suda || c.isYer) return; // sağılırken itilmez: ayakları kayıyor, tabure geride kalıyordu
    if ((this.cikT = (this.cikT || 0) - dt) < 0) {
      // dönerken burnu ve arkası geniş yay çizer: yarım saniye sonra gelecekleri yere şimdiden bakılır
      const don = min(1, abs(c.w) * 0.5) * Math.sign(c.w),
        k = c.h3.kutu,
        o = c.olc || 1,
        L = [[0, c.iz() * 0.55, c.iz(), 0]];
      this.cikT = abs(don) > 0.05 ? 0.08 : 0.25;
      this.cik = null;
      this.cikDon = 0;
      // gövdenin ortası, burnu ve arkası ayrı ayrı bakılır
      if (!c.uykuda)
        for (const z of [k.max.z * 0.8 * o, k.min.z * 0.75 * o]) {
          L.push([z, c.gen * 0.16, c.gen * 0.22, 0]);
          if (abs(don) > 0.05) L.push([z, c.gen * 0.16, c.gen * 0.22, don / 2], [z, c.gen * 0.16, c.gen * 0.22, don]);
        }
      let en = 0;
      for (const [u, r, r2, a] of L) {
        const x = c.pos.x + sin(c.yon + a) * u,
          z = c.pos.z + cos(c.yon + a) * u;
        if (!H.kapali(x, z, r)) continue;
        if (a) this.cikDon = 1;
        // önce görünen zemine açılır: öndeki koltuğun ardına itilmez
        const e = H.enYakin(x, z, r2, u ? 0.5 : 1, (X, Z) => this.yerGor(X, Z, 0.05) !== false) || H.enYakin(x, z, r2, u ? 0.9 : 1.8);
        if (!e) continue;
        const d = hypot(e.x - x, e.z - z);
        // yalnız burnu ya da kuyruğu eşyaya yakınsa kişinin dibine itilmez: orada tepeden yalnız sırtı görünür
        if (u && this.goz_) {
          const dx = c.pos.x - this.goz_.x,
            dz = c.pos.z - this.goz_.z;
          if (hypot(dx, dz) < 0.75 + c.en * 0.6 && dx * (e.x - x) + dz * (e.z - z) < 0) continue;
        }
        if (d > en) ((en = d), (this.cik = { x: c.pos.x + e.x - x, z: c.pos.z + e.z - z }));
      }
    }
    if (this.cikDon) c.w *= 1 - min(1, 6 * dt); // yer açılana kadar ağır döner
    const q = this.cik;
    if (q) {
      const x = q.x - c.pos.x,
        z = q.z - c.pos.z,
        u = hypot(x, z);
      if (u < 0.03) this.cik = null;
      else {
        const s = min(u, 0.55 * dt);
        c.pos.x += (x / u) * s;
        c.pos.z += (z / u) * s;
      }
    }
  }
  // görülen dik yüzeyler akılda kalır; gezen ya da uçan hayvan onlardan uzaklaşır
  duvarEkle(tr) {
    const n = new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion().copy(tr.orientation));
    if (abs(n.y) > 0.4) return;
    n.y = 0;
    n.normalize();
    const p = new T.Vector3().copy(tr.position),
      L = (this.duvar ||= []);
    const i = L.findIndex((d) => d.n.dot(n) > 0.94 && abs(d.p.clone().sub(p).dot(n)) < 0.15 && d.p.distanceTo(p) < 0.8);
    if (i >= 0) L.splice(i, 1);
    // ışının değdiği dik yüz göğüs hizasından yüksekse duvar ya da dolaptır, yanlara uzanır; alçaksa masa, koltuk yüzü olabilir:
    // yalnız değdiği yerin çevresi sayılır (2 m'lik duvar sanılınca hayvan masanın önüne, kişinin dibine kayıyordu)
    const yuksek = this.harita?.zemin != null && p.y - this.harita.zemin > 1.25;
    L.push({ p, n, yan: yuksek ? 1.3 : 0.3, arka: yuksek ? 0.6 : 0.2 });
    if (L.length > 24) L.shift();
  }
  // yüzden bu kadar itilince görülen boş yere mi varır? Koltuğun arkasında duran hayvan koltuğun yüzünden öne, koltuğun içinden geçirilmez
  itilir(c, n, d, u) {
    const H = this.harita;
    if (c.ucus || !H || this.resimde) return true;
    const x = c.pos.x + n.x * d,
      z = c.pos.z + n.z * d,
      r = c.iz() * 0.7;
    if (H.kapali(x, z, r)) return false;
    if (u < 0 && H.bak(x, z) !== 0) return false;
    // dolap ile öndeki koltuğun arasında: itilince koltuğun arkasında görünmez olacaksa yerinde kalır
    const v = this.govdeGor(x, z, c.yon, c.en, c.gen);
    return v === null || v > 0.75 || v >= (this.govdeGor(c.pos.x, c.pos.z, c.yon, c.en, c.gen) ?? 0);
  }
  duvardan(c, dt) {
    if (c.duvarsiz) return; // yüksek yere konmuş ya da oraya uçuyor: yolu kendisi hesaplar
    const pay = c.en * (c.ucus ? 0.5 : 0.3) + 0.05,
      v = new T.Vector3();
    for (const { p, n, yan, arka } of this.duvar || []) {
      v.copy(c.pos).sub(p);
      v.y = 0;
      const u = v.dot(n);
      if (u > pay + 0.5 || u < -arka || v.addScaledVector(n, -u).length() > yan + c.gen * 0.5) continue;
      if (u < pay && this.itilir(c, n, pay - u, u)) c.pos.addScaledVector(n, (pay - u) * min(1, dt * 7));
      if (c.ucus && sin(c.yon) * n.x + cos(c.yon) * n.z < -0.1) c.yon += Math.sign(sar(atan2(n.x, n.z) - c.yon)) * 4 * dt * yum(pay + 0.5, pay, u);
    }
  }
  ara(cer, dt) {
    // bakılan yer zemine indirilir; orada eşya varsa en yakın boş yere konur
    const c = this.bekleyen,
      H = this.harita,
      e = cer.getHitTestResults(this.bakis)[0]?.getPose(this.uzay);
    if (e) this.yuzey(e.transform);
    this.araT = (this.araT || 0) + dt;
    // göz yüksekliğinin en az 90 cm altı: masa zemin olmaz. Uzun süre daha alçağı görülmezse kişi oturuyordur
    H.altSinir = this.araT < 14 ? 0.9 : 0.65;
    // telefonun gezdiği yönler (15 derecelik dilimler)
    const bk = new T.Vector3(0, 0, -1).applyQuaternion(this.yonX);
    if (this.araT <= dt * 1.5 || !this.gezi) this.gezi = new Set();
    this.gezi.add(Math.round(atan2(bk.x, bk.z) / (15 * D)) + ":" + Math.round(Math.asin(bk.y) / (15 * D)));
    const z = H.zemin,
      T_ = this.dokunAra;
    if (T_ && ((T_.t += dt), T_.q.bitti || T_.t > 1)) {
      // parmakla gösterilen yer: ölçüldüyse yüksekliği de oradan
      this.dokunAra = null;
      const u = T_.q.uzak,
        y = u != null ? T_.o.y + T_.d.y * u : (z ?? g0(this.goz_));
      if (T_.d.y < -0.12 && this.goz_.y - y > 0.35) {
        const t = (y - T_.o.y) / T_.d.y;
        for (let i = 0; i < 20; i++) H.yataySay(y);
        H.gozOy(y, 12);
        H.zemin = y;
        H.guven = 20;
        this.dokunKon(T_.o.x + T_.d.x * t, T_.o.z + T_.d.z * t);
        return;
      }
      this.bekSoz = null;
    }
    // kamerayı görebilen telefonda son söz gözündür: zemini hem ölçü hem göz görmeden konmaz
    if (this.xrKamera && this.gozDurum !== "yok" && !(this.gozDurum === "yukleniyor" && this.araT > 25)) {
      const p = z != null && H.gozlu && this.gozDurum === "acik" && (this.dur += dt) > 0.4 ? ((this.dur = 0), this.konSec()) : null;
      if (p) (this.olcekKoy(c, p.s), this.koy(c, new T.Vector3(p.x, z, p.z), p.yon));
      else this.bekleSoz(dt);
      return;
    }
    // ne göz ne derinlik: ışının değdiği her yatay yüzey (koltuk, masa) zemin sanılır, yalnız gösterilen yere konur
    if (!this.derVar || this.derSus > 8) {
      this.bekleSoz(dt);
      return;
    }
    // göz yokken karar ölçüye kalır: telefon biraz gezmeden, birkaç yüzey görülmeden konmaz; koltuk, yatak yüksekliğinde (göze 1.15 m'den yakın) daha uzun beklenir
    const yakin = z != null && this.goz_.y - z < 1.15;
    if (z == null || H.guven < 14 || this.araT < (yakin ? 7 : 2.5) || (this.gezi.size < 3 && this.araT < 12)) {
      this.dur = 0;
      this.bekleSoz(dt);
      if (this.araT > 22) {
        this.araT = 0;
        this.soz("yerYok");
      }
      return;
    }
    const d = new T.Vector3(0, 0, -1).applyQuaternion(this.yonX),
      g = this.goz_;
    let p = null;
    if (d.y < -0.1) {
      const t = (z - g.y) / d.y;
      p = g.clone().addScaledVector(d, t);
    } else if (e) {
      p = new T.Vector3().copy(e.transform.position);
      p.y = z;
    }
    if (!p) {
      this.dur = 0;
      return;
    }
    const u = hypot(p.x - g.x, p.z - g.z),
      en = 3.4,
      yk = 1;
    if (u > en || u < yk) {
      const k = (u > en ? en : yk) / max(0.01, u);
      p.x = g.x + (p.x - g.x) * k;
      p.z = g.z + (p.z - g.z) * k;
    }
    if (this.dur && p.distanceTo(this.aday) > 0.3) this.dur = 0;
    this.aday = p;
    this.dur += dt;
    if (this.dur < 0.5) return;
    // en büyük boydan başlanır; ölçülmüş boş zeminde sığdığı ve ekrana sığdığı yer aranır, bir süre sonra kenarı ölçülmemiş yere de razı olunur (ortası hep görülmüş olmalı). Yatağın arkasında kalan yer seçilmez
    const { en: E, gen: G, S } = this.tamBoy(c),
      B = this.ekranBak(),
      rahat = this.darT > 2;
    let q = null,
      s = 1;
    for (s of this.olcekler(c)) {
      const r = max(G * 0.5, E * (rahat ? 0.3 : 0.45)) * s + 0.05;
      q = H.enYakin(
        p.x,
        p.z,
        r,
        rahat ? 2.4 : 1.7,
        (X, Z) =>
          (rahat ? H.bak(X, Z) === 0 && H.acik(X, Z, r, 0.25) : H.acik(X, Z, r, 0.4)) &&
          (this.darT > 5 || (H.duzMu(g.x, g.z, X, Z, 0.04) && this.ekranaSigar(B, X, Z, E * s, S * s))),
      );
      if (q) break;
    }
    if (!q) {
      this.darT = (this.darT || 0) + this.dur;
      this.dur = 0;
      this.soz(this.darT > 12 ? "yerYok" : "dar");
      if (this.darT > 12) this.darT = 6;
      return;
    }
    this.darT = 0;
    p.x = q.x;
    p.z = q.z;
    p.y = z;
    this.olcekKoy(c, s);
    this.koy(c, p);
  }
  derinlik(cer, p) {
    if (!this.derVar) return;
    let d;
    try {
      d = cer.getDepthInformation(p.views[0]);
    } catch {
      this.derVar = false;
      return;
    }
    const U = this.oda;
    this.sonDer = d;
    if (!d) {
      U.derB.value.z = 0;
      return;
    }
    let t = U.der.value;
    U.derG.value = 1;
    if (t.image.width !== d.width || t.image.height !== d.height || t.format !== T.RGFormat) {
      t.dispose();
      t = U.der.value = new T.DataTexture(new Uint8Array(d.width * d.height * 2), d.width, d.height, T.RGFormat);
      t.minFilter = t.magFilter = T.NearestFilter;
      t.unpackAlignment = 1;
    }
    // ölçümün küçük titremesi karelere yayılır, gerçek değişiklik hemen geçer. Bazı telefonlar ondalık metre verir: binde bire çevrilir
    const n = d.width * d.height,
      A = this.derF32
        ? Uint16Array.from(new Float32Array(d.data, 0, n), (a) => (a > 0 ? min(65535, a * d.rawValueToMeters * 1000) : 0))
        : new Uint16Array(d.data, 0, n),
      B = new Uint16Array(t.image.data.buffer);
    for (let i = 0; i < A.length; i++) {
      const a = A[i],
        f = a - B[i];
      B[i] = a && f * 10 < a && -f * 10 < a ? B[i] + f * 0.45 : a;
    }
    t.needsUpdate = true;
    U.derM.value.fromArray(d.normDepthBufferFromNormView.matrix);
    const g = this.r.xr.getCamera().cameras[0]?.viewport;
    U.derB.value.set(g?.z || innerWidth, g?.w || innerHeight, this.derF32 ? 0.001 : d.rawValueToMeters);
  }
  // ölçülen derinlik hayvanın bütün gövdesini örtüyorsa (öndeki masanın içinde, arkasında) çocuk hiçbir şey görmez:
  // önce görünen zemine çıkar; öyle bir yer yoksa eşya onu örtmez, görününceye dek üstüne çizilir
  derGizli(ds) {
    const c = this.canli,
      D = this.sonDer;
    if (!D?.getDepthInMeters || !c || c.gor < 1 || c.gizli || c.ucuyor || this.tasin || !this.bakar()) {
      this.derGiz = 0;
      if (!c || c.ucuyor) DER_K.value = 0;
      return;
    }
    if ((this.derGizT = (this.derGizT || 0) - ds) > 0) return;
    this.derGizT = 0.25;
    const B = this.ekranBak(),
      g = this.goz_,
      on = new T.Vector3(0, 0, -1).applyQuaternion(this.yonX);
    let n = 0,
      t = 0;
    for (const a of [-0.35, 0, 0.35])
      for (const h of [0.25, 0.55, 0.85]) {
        const x = c.pos.x + sin(c.yon) * a * c.en - g.x,
          y = c.pos.y + (c.kat || 0) + h * c.S - g.y,
          z = c.pos.z + cos(c.yon) * a * c.en - g.z,
          p = B.ekran(x, y, z);
        if (!p || p[0] < 0 || p[0] >= 1 || p[1] < 0 || p[1] >= 1) continue;
        let d = 0;
        try {
          d = D.getDepthInMeters(p[0], p[1]);
        } catch {}
        if (!(d > 0.15)) continue;
        t++;
        if (x * on.x + y * on.y + z * on.z - d > 0.12 + 0.03 * d) n++;
      }
    if (t < 5) return;
    if (n < t * 0.5) ((this.derGiz = 0), (DER_K.value = 0));
    else if (n >= t * 0.85) {
      const k = this.derEl ? 0.5 : 1.5; // parmağın gösterdiği yerde çocuk onu hemen bekler
      this.derGiz = (this.derGiz || 0) + 0.25;
      if (this.derGiz === k) this.gizliCik(c);
      if (this.derGiz >= k * 2) DER_K.value = 1;
    }
  }
  // derinlik ölçemeyen telefon: gözün gördüğü eşya, arkasında kalan hayvanı örter
  ortGor() {
    const g = this.goru,
      U = this.oda,
      B = U.derB.value;
    B.z = 0;
    U.derG.value = 1;
    if (!g || !this.canli || this.resimde || this.saat - g.an > 30) return;
    if (this.canli.isYer && this.sagKor === this.canli.isYer) return;
    // eşyanın üstüne konan ya da ona uçan kuşun önünde bir şey yoktur; arkadaki dolap onu silmesin
    if (this.canli.tunekte?.tur || (this.canli.ucuyor && this.canli.konQ?.tur)) return;
    const v = this.xr && this.xrV,
      q = v ? this.yonX : this.kam.quaternion,
      a = (this.v3 ||= new T.Vector3()),
      TP = v ? (this.tp ||= new T.Matrix4()).fromArray(v.projectionMatrix).invert() : this.kam.projectionMatrixInverse,
      K = [];
    // ekranın dört köşesi, gözün baktığı karede nereye düşüyor
    for (const [x, y] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      a.set(x, y, 0.5).applyMatrix4(TP).applyQuaternion(q);
      const p = g.ekran(a.x, a.y, a.z);
      if (!p) return;
      K.push(p);
    }
    kareden(K, U.derM.value);
    a.set(0, 0, -1).applyQuaternion(q);
    let O = this.ort;
    if (!O || O.g !== g) O = this.ort = { g, eski: O?.g, eski2: O?.eski, an: this.saat, f: null };
    // yeni bakışın kenarı eskisinden biraz başkadır: birinden öbürüne üçte bir saniyede geçilir, kenar titremez
    const gec = O.eski ? min(1, (this.saat - O.an) / 0.35) : 1;
    U.derG.value = gec;
    const H = this.harita,
      hu = hypot(this.canli.pos.x - g.goz.x, this.canli.pos.z - g.goz.z);
    if (!O.f || O.f.dot(a) < 0.998 || abs(hu - O.hu) > 0.12) {
      const hv = H?.bak && !(this.canli.kat > 0.1) ? { u: hu, yer: (x, z) => H.bak(x, z), ust: H.bak(this.canli.pos.x, this.canli.pos.z) === 0 && this.yerDenetle(this.canli.pos.x, this.canli.pos.z, 0.08) === "esya" } : null;
      O.hu = hu;
      let t = U.der.value;
      if (t.image.width !== g.w || t.image.height !== g.h || t.format !== T.RGBAFormat) {
        t.dispose();
        t = U.der.value = new T.DataTexture(new Uint8Array(g.w * g.h * 4), g.w, g.h, T.RGBAFormat);
        t.minFilter = t.magFilter = T.NearestFilter;
      }
      O.f = (O.f || new T.Vector3()).copy(a);
      const P = new Uint16Array(t.image.data.buffer),
        Y = ortDerin(g, O.eski, a, new Uint16Array(g.w * g.h), hv),
        E = gec < 1 && ortDerin(O.eski, O.eski2, a, new Uint16Array(O.eski.w * O.eski.h), hv);
      for (let i = 0; i < Y.length; i++) {
        P[2 * i] = P[2 * i + 1] = Y[i];
        if (!E) continue;
        const d = g.isin(((i % g.w) + 0.5) / g.w, (Math.floor(i / g.w) + 0.5) / g.h),
          p = O.eski.ekran(d.x, d.y, d.z);
        if (p && p[0] >= 0 && p[1] >= 0 && p[0] < 1 && p[1] < 1) P[2 * i + 1] = E[Math.floor(p[1] * O.eski.h) * O.eski.w + Math.floor(p[0] * O.eski.w)];
      }
      t.needsUpdate = true;
    }
    const e = this.r.xr?.getCamera?.()?.cameras?.[0]?.viewport,
      c = this.r.domElement;
    B.set((v && e?.z) || c?.width || innerWidth, (v && e?.w) || c?.height || innerHeight, 0.001);
  }
  yonle(dt) {
    // telefonun duruşu: kamera görüntüsünün baktığı yön
    const q = this.kam.quaternion,
      y = this.yonum;
    if (y) {
      const b = (this.hamQ ||= new T.Quaternion()).fromArray(this.yon.al(this.son / 1000, dt)),
        i = this.izci?.duz,
        // görüntünün bulduğu düzeltme birden değil, akarak işlenir
        z = i && (this.duzG = this.duzG ? this.duzG.map((v, j) => yakla(v, i[j], this.saat - this.bulAn < 0.7 ? 6 : 18, dt)) : [...i]);
      this.yonFark = b.angleTo((this.sq ||= new T.Quaternion()).fromArray(this.yon.L.at(-1)[1]));
      // algılayıcının hatası yerdeki köşelerden düzeltilir
      q.copy(b);
      if (z) {
        q.premultiply((this.sq ||= new T.Quaternion()).setFromAxisAngle(new T.Vector3(0, 1, 0), z[0]));
        q.multiply(this.sq.setFromEuler((this.se ||= new T.Euler()).set(z[1], 0, z[2], "XYZ")));
      }
    } else {
      // algılayıcı yok: eğim gözden, dönüş görüntüdeki kaymadan
      const s = (this.sanal ||= { x: -24 * D, y: 0, z: 0, kx: -24 * D, ky: 0, kz: 0 }),
        h = (this.sq ||= new T.Quaternion()).setFromEuler((this.se ||= new T.Euler()).set(s.x, s.y, s.z, "YXZ"));
      q.slerp(h, this.resimde || !this.goruN ? 1 : min(1, dt * (this.saat - this.bulAn < 0.7 ? 6 : 14)));
    }
    this.kam.updateMatrixWorld();
    this.goz_.copy(this.kam.position);
  }
  // telefon dönünce görüntü ne kadar kayıyor: görüş açısı bundan ölçülür (derece, dikey) -> this.fovS = {a, b, n}
  fovOlc({ dx, dy, yeni }, H) {
    const q = this.kam.quaternion,
      F = (this.fovS ||= { a: 0, b: 0, n: 0, q: null });
    if (this.yonFark > 0.03 || (!F.q && !yeni)) {
      // telefonun duruşu daha oturmadı ya da hızlı dönüyor: anahtar kare baştan seçilir
      F.q = this.doner.A = null;
      return;
    }
    if (F.q && this.donHiz < 0.5) {
      const d = new T.Vector3(0, 0, -1).applyQuaternion(F.q).applyQuaternion(q.clone().invert()),
        x = d.x / -d.z,
        y = -d.y / -d.z,
        u = hypot(x, y);
      if (u > 0.05 && hypot(dx, dy) > 3) {
        F.a += (dx * x + dy * y) / (H / 2);
        F.b += u * u;
        F.n++;
      }
    }
    if (yeni || !F.q) F.q = q.clone();
  }
  /* ölçülen görüş açısı kameraya TEK buradan işlenir: hayvan konmadan önce hızlı, konduktan sonra gözle fark edilmeyecek kadar yavaş */
  fovUy(dt) {
    const f = !this.xr && innerWidth < innerHeight && this.fovAsil() > 55 && fovSez(this.fovS);
    if (!f) return;
    const e = f - this.kam.fov,
      a = (this.canli ? 0.08 : 6) * dt;
    if (abs(e) < 0.05) return;
    this.fovD = this.kam.fov += max(-a, min(a, e));
    this.kam.updateProjectionMatrix();
  }
  // kx, ky, kz: anahtar karenin duruşu; x, y, z: şimdiki
  sanalDon({ dx, dy, da, yeni }, H) {
    const s = this.sanal;
    if (!s || this.resimde) return;
    const k = (2 * Math.tan((this.kam.fov * D) / 2)) / H;
    s.x = max(-1.45, min(0.9, s.kx + Math.atan(dy * k)));
    s.y = s.ky + Math.atan(dx * k) / max(0.35, cos((s.x + s.kx) / 2));
    s.z = max(-0.5, min(0.5, s.kz + da));
    if (yeni) ((s.kx = s.x), (s.ky = s.y), (s.kz = s.z));
  }
  duzYer() {
    const d = new T.Vector3(0, 0, -1).applyQuaternion(this.kam.quaternion),
      y = this.kam.position.y;
    const c = this.bekleyen;
    let r = d.y < -0.12 ? (y * hypot(d.x, d.z)) / -d.y : 2.3;
    r = max(0.9 + c.S * 0.5, min(3.2, r));
    if (c.asil) r = max(r, 1.5 + c.en * 0.9);
    const a = atan2(d.x, d.z);
    return new T.Vector3(sin(a) * r, 0, cos(a) * r);
  }
  kapat() {
    if (!this.acik) return;
    this.taniYaz();
    this.acik = false;
    this.r?.setAnimationLoop(null);
    const o = this.xr;
    this.xr = null;
    this.xrBiten = o && oturumBitir(o); // hemen yeniden açılırsa görüntü kipi bunu bekler
    this.akisBirak();
    removeEventListener("deviceorientation", this.yonDinle);
    this.gorulen = null;
    this.araT = this.darT = this.kayip = 0;
    this.kayipSoz = false;
    this.odaFoto = null;
    removeEventListener("resize", this.boyla);
    this.video?.removeEventListener?.("resize", this.boyla);
    this.boyla = null;
    for (const a in this.olaylar) this.tuval.removeEventListener(a, this.olaylar[a]);
    this.olaylar = {};
    this.tutulan = this.kaynak = this.parmak = null;
    this.resimde = false;
    this.isik.gece = 0;
    this.isik.olc(140, 1, 1, 1);
    this.isikYon = null;
    this.arka = this.baglam = this.xrKamera = this.sonda = null;
    this.gozKapat();
    this.goru = this.sanal = this.tohum = this.dokunAra = this.gozTuval = null;
    if (this.isl) this.isl.visible = false;
    this.kucukX?.at();
    this.bekci = this.kucukX = this.xrV = this.onQ = null;
    this.kap.classList.remove("xr", "duz", "resimli");
    this.canli?.at();
    this.bekleyen?.at();
    this.canli = this.bekleyen = null;
    if (this.r) this.supur();
    this.yerSec = this.konAra = null;
    this.isinlar = [];
    this.duvar = [];
    this.yelpaze = [];
    this.sonDer = this.izYer = this.hamQ = this.cik = this.maske = null;
    this.derGiz = DER_K.value = 0;
    this.oda.derB.value.z = 0;
    this.ort = null;
    this.bitti?.();
  }
}
