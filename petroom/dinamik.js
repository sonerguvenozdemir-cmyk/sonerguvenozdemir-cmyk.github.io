/* ---- hareket dinamiği: her türün hızı, ivmesi, dönüşü ve eklem sınırları tek yerde ----
   Ölçüler boydan bağımsızdır (Froude): hız ve dönüş hayvanın bacak boyuna göre açılır, yavru sık, büyük seyrek adım atar.
   fr: gezinti hızı / √(g·bacak) | ivme, fren: m/s² | don: yerinde dönme (rad/s · √bacak) | donS: dönüşün tam hıza varma süresi (sn · √bacak)
   yari: yürürken en küçük dönüş yarıçapı / gövde boyu | yat: dönüşte yana yatma payı | agr: dururken ağırlığı yana verme (bacak boyu)
   zip: en çok sıçrama (bacak boyu) | on: baş dönüşe gövdeden kaç derece önce bakar, onH: ne çabuk
   by, bd, bas: boynun eğilme, dönme ve başın eğilme sınırı (derece); kd: kuyruk */
export const DINAMIK = {
  kopek: { fr: 0.165, ivme: 1.5, fren: 2, don: 1.05, donS: 0.45, yari: 0.3, yat: 1.3, agr: 0.022, zip: 0.4, on: 32, onH: 6, by: [-45, 95], bd: 70, bas: [-45, 60], kd: 70 },
  inek: { fr: 0.13, ivme: 0.75, fren: 1.1, don: 0.72, donS: 0.8, yari: 0.42, yat: 0.8, agr: 0.02, zip: 0.16, on: 28, onH: 3.6, by: [-35, 110], bd: 55, bas: [-35, 45], kd: 75 },
  at: { fr: 0.155, ivme: 1.1, fren: 1.5, don: 0.74, donS: 0.7, yari: 0.4, yat: 1, agr: 0.018, zip: 0.25, on: 34, onH: 4.2, by: [-35, 115], bd: 65, bas: [-35, 45], kd: 70 },
  koyun: { fr: 0.145, ivme: 1.1, fren: 1.5, don: 0.84, donS: 0.6, yari: 0.35, yat: 0.9, agr: 0.02, zip: 0.3, on: 28, onH: 4.6, by: [-35, 105], bd: 60, bas: [-35, 50], kd: 70 },
  keci: { fr: 0.155, ivme: 1.5, fren: 1.9, don: 0.94, donS: 0.5, yari: 0.3, yat: 1.1, agr: 0.02, zip: 0.36, on: 30, onH: 5.4, by: [-40, 110], bd: 65, bas: [-35, 55], kd: 75 },
  tavsan: { ivme: 3, fren: 4.2, donS: 0.2, yari: 0.35, yat: 1.6, agr: 0, zip: 2, on: 24, onH: 7, by: [-40, 70], bd: 45, bas: [-40, 50], kd: 40 },
  geyik: { fr: 0.155, ivme: 1.4, fren: 1.9, don: 0.82, donS: 0.6, yari: 0.35, yat: 1.1, agr: 0.018, zip: 0.36, on: 34, onH: 5, by: [-35, 115], bd: 70, bas: [-35, 50], kd: 60 },
  fil: { fr: 0.13, ivme: 0.5, fren: 0.75, don: 0.54, donS: 1, yari: 0.5, yat: 0.6, agr: 0.022, zip: 0, on: 26, onH: 2.6, by: [-25, 45], bd: 40, bas: [-25, 35], kd: 60 },
  deve: { fr: 0.145, ivme: 0.65, fren: 0.95, don: 0.6, donS: 0.9, yari: 0.42, yat: 0.8, agr: 0.02, zip: 0.05, on: 34, onH: 3.2, by: [-40, 120], bd: 70, bas: [-35, 50], kd: 60 },
  zurafa: { fr: 0.145, ivme: 0.65, fren: 0.95, don: 0.58, donS: 0.95, yari: 0.45, yat: 0.8, agr: 0.016, zip: 0.05, on: 34, onH: 2.8, by: [-30, 120], bd: 60, bas: [-45, 50], kd: 60 },
  penguen: { ivme: 0.8, fren: 1.2, donS: 0.4, yari: 0.2, yat: 0.5, agr: 0, zip: 0.1, on: 0, onH: 5, by: [-50, 60], bd: 80, bas: [-50, 50], kd: 40 },
  tavuk: { fr: 0.155, ivme: 1.2, fren: 1.7, don: 1.05, donS: 0.3, yari: 0.25, yat: 0.6, agr: 0, zip: 0.3, on: 0, onH: 8, by: [-60, 130], bd: 110, bas: [-60, 80], kd: 40 },
  civciv: { fr: 0.155, ivme: 1.1, fren: 1.5, don: 1.05, donS: 0.3, yari: 0.25, yat: 0.6, agr: 0, zip: 0.3, on: 0, onH: 8, by: [-60, 130], bd: 110, bas: [-60, 80], kd: 40 },
  // kartalın ivme ve freni yerdeki yürüyüşü, uc* havadaki uçuşu içindir (yatma: rad, w başına)
  kartal: { ivme: 0.8, fren: 1.3, donS: 0.35, yari: 0.2, yat: 0, agr: 0, zip: 0.5, on: 0, onH: 5, by: [-70, 110], bd: 150, bas: [-60, 80], kd: 40, ucIvme: 2.3, ucFren: 1.7, ucDon: 3.3, ucYat: 0.32 },
};
const { max, min, abs, sqrt, sign } = Math;
// ev boyuna küçülen hayvanın gezinti hızı: √boy'un üstüne en çok üçte bir (gerçek yürüyüşün Froude sayısına yaklaşır)
export const evHiz = (o) => min(1.35, max(1, o ** -0.3));
// yumuşak sınır: sınırın son çeyreğine kadar aynen geçer, sonra yaslanır; hiç aşmaz
export const sinirla = (x, a, b) => {
  const s = x > 0 ? b : -a,
    u = abs(x),
    d = s * 0.75;
  return u <= d || !(s > 0) ? (s > 0 ? x : 0) : sign(x) * (d + (s - d) * Math.tanh((u - d) / (s - d)));
};
// hızı ve dönüşü ivme sınırı içinde hedefe götürür; kat: koşarken daha çok güç, acil: engel çıktı
export function sur(s, v, w, dt, kat = 1, acil = 1) {
  const d = s.dn,
    g = sqrt(max(1, kat)),
    k = min(1, dt * 12),
    dS = d.donS * sqrt(max(0.08, s.H)),
    aw = s.don0 / dS;
  if (s.t - (s.surT ?? -9) > dt * 1.5) s.av = s.aw = 0;
  s.surT = s.t;
  s.av += (max(-d.fren * g * acil, min(d.ivme * g, (v - s.v) * 5)) - s.av) * k;
  s.v = max(0, s.v + s.av * dt);
  s.aw += (max(-aw * acil, min(aw * acil, (w - s.w) * 7)) - s.aw) * min(1, dt * 18);
  s.w += s.aw * dt;
}
// kalan açıya göre dönme hızı: sona yaklaşırken yavaşlar, geçip geri dönmez
export const donHizi = (s, f, en) => {
  const aw = s.don0 / (s.dn.donS * sqrt(max(0.08, s.H)));
  return sign(f) * min(en, sqrt(1.1 * aw * abs(f)), abs(f) * 2.8);
};
// ölçüm aracı için: bu boydaki hayvanın aşmaması gereken değerler (koşu payıyla)
export const sinir = (id, s) => {
  const d = DINAMIK[id];
  return { iv: (s.ucus ? d.ucIvme : d.ivme) * 1.5, yv: (s.ucus ? d.ucFren : d.fren) * 2.2, w: s.don0 * 1.3, aw: (s.don0 / (d.donS * sqrt(max(0.08, s.H)))) * 1.3 };
};
