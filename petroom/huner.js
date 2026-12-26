// Hayvanların verdiği ürünler ve gördüğü işler: her ad için s (Evcil) alan bir üreteç. Ürün, üreteç bitince değil alındığı anda s.urunVer(ad) ile sepete girer.
import { CIFTLIK, ESYA as E1 } from "./ciftlik.js";
import { KUMES, ESYA as E2 } from "./kumes.js";
import { YUKSEK, ESYA as E3 } from "./yuksek.js";
import { ISCI, ESYA as E4 } from "./isci.js";
import { KUCUK, ESYA as E5 } from "./kucuk.js";
export const HUNER_IS = { ...CIFTLIK, ...KUMES, ...YUKSEK, ...ISCI, ...KUCUK };
// ad: (r) => ({ kok: Group, kalan?(k) }) ; sepetteki ve düğmelerdeki resimler ikon.mjs ile bunlardan çizilir (yeni/e/<ad>.webp)
export const HUNER_ESYA = { ...E1, ...E2, ...E3, ...E4, ...E5 };
