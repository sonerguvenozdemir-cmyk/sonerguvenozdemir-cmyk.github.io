// Hayvanı paylaşma: hâli ve odanın küçük resmi bağlantının # bölümüne yazılır. Bu bölüm hiçbir sunucuya gitmez, yalnızca bağlantıyı açan görür.
import { Yasam, YEMEK, OYUNCAK } from "./yasam.js";
const { min, max, round } = Math,
  yuz = (x) => round(x * 1000),
  sayi = (x, a, b, y) => (Number.isFinite(x) ? min(b, max(a, x)) : y);
const b64 = (u) => {
    let s = "";
    for (const b of u) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  coz64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
export const SINIR = 2600; // resmin en çok kaç harf tuttuğu: uzun bağlantıyı bazı uygulamalar keser
export function paketle(ad, can, resim = "") {
  const c = can,
    d = [
      1,
      c.id,
      ad,
      Math.floor(c.dogum / 6e4),
      yuz(c.buyume),
      yuz(c.tok),
      yuz(c.su),
      yuz(c.nese),
      yuz(c.enerji),
      yuz(c.temiz),
      yuz(c.sevgi),
      c.kap.tur,
      yuz(c.kap.kalan),
      yuz(c.sukap),
      c.uyuyor ? 1 : 0,
      c.oyuncak.map((o) => OYUNCAK[c.id].indexOf(o)).join(""),
      Object.entries(c.yer).map(([k, v]) => [k, ...v.map(yuz)]),
      c.ortu ?? -1,
    ];
  const m = /^data:image\/(webp|jpeg);base64,(.+)$/.exec(resim);
  return (
    b64(new TextEncoder().encode(JSON.stringify(d))) +
    (m ? "." + (m[1] === "webp" ? "w" : "j") + m[2].replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "")
  );
}
// başkasından gelen bağlantıdır: her değer denetlenir, tanınmayan şey atılır
export function paketAc(t, an = Date.now()) {
  try {
    const [a, r] = String(t).split("."),
      d = JSON.parse(new TextDecoder().decode(coz64(a)));
    if (d[0] !== 1 || !Object.hasOwn(YEMEK, d[1])) return null;
    const id = d[1],
      k = (i, y) => sayi(d[i] / 1000, 0, 1, y),
      can = Yasam.yeni(id, an);
    can.dogum = sayi(d[3] * 6e4, an - 3650 * 864e5, an, an);
    can.buyume = k(4, 0);
    can.tok = k(5, 0.5);
    can.su = k(6, 0.5);
    can.nese = k(7, 0.5);
    can.enerji = k(8, 0.5);
    can.temiz = k(9, 1);
    can.sevgi = k(10, 0);
    can.kap = { tur: YEMEK[id].includes(d[11]) ? d[11] : YEMEK[id][0], kalan: k(12, 0) };
    can.sukap = k(13, 0);
    can.uyuyor = d[14] === 1;
    can.uyanikSon = 0;
    const o = [...String(d[15] ?? "")].map((i) => OYUNCAK[id][i]).filter(Boolean);
    if (o.length) can.oyuncak = [...new Set(o)];
    if (Array.isArray(d[16]))
      for (const [ad, x, z, y, a, ince] of d[16].slice(0, 12))
        if (["tun", "tunr"].includes(ad)) {
          // kartalın konduğu yüksek yer: sağ, ön, yükseklik, baktığı yön, ince kenar mı
          if ([x, z, y, a].every(Number.isFinite))
            can.yer[ad] = [sayi(x / 1000, -5, 5, 0), sayi(z / 1000, -5, 5, 0), sayi(y / 1000, 0.25, 2.4, 1), sayi(a / 1000, -7, 7, 0), ince ? 1 : 0];
        } else if (["kap", "su", "yatak", "top", "havuz", "basamak", "tunel", "kutuk"].includes(ad) && Number.isFinite(x) && Number.isFinite(z))
          can.yer[ad] = [sayi(x / 1000, -3, 3, 0), sayi(z / 1000, -3, 3, 0)];
    if ([0, 1, 2, 3].includes(d[17])) can.ortu = d[17];
    const resim =
      r && /^[wj][\w-]+$/.test(r) ? `data:image/${r[0] === "w" ? "webp" : "jpeg"};base64,${r.slice(1).replace(/-/g, "+").replace(/_/g, "/")}` : "";
    return {
      ad:
        String(d[2] ?? "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 24) || "Oda",
      can,
      resim,
    };
  } catch {
    return null;
  }
}
