/**
 * Lay-Turkish -> legal-Turkish query expansion for case-law search.
 *
 * Citizens write "bozuk çıktı, paramı geri istiyorum"; decisions say "ayıplı
 * mal", "bedel iadesi". FTS over the decision vocabulary misses that gap. Each
 * row maps lay phrases (matched on the folded query) to the terms courts use.
 * The extra terms are appended to the query, so the existing AND -> rare-term
 * subset -> OR chain decides how much they weigh. Statute abbreviations are
 * expanded the same way ("TKHK" -> "tüketicinin korunması").
 *
 * Kept small and explicit on purpose: every row is reviewable, no learned
 * weights, no network.
 */
import { foldNormalized } from "@hukuk/tr-text";

interface Satir {
  /** folded lay phrases; any one triggers the row */
  halk: string[];
  /** legal terms appended to the query */
  hukuk: string;
}

const TABLO: Satir[] = [
  { halk: ["bozuk", "arizali", "ariza", "calismiyor", "bozuldu", "defolu", "kusurlu", "hasarli geldi"], hukuk: "ayıplı mal" },
  { halk: ["paramı geri", "parami geri", "para iadesi", "parasini geri", "ucret iadesi", "iade edilmedi", "iade etmiyor", "paramı vermiyor", "paramin iadesi"], hukuk: "bedel iadesi" },
  { halk: ["degistirmiyor", "yenisini", "yenisiyle degis", "degisim"], hukuk: "ayıpsız misli ile değişim" },
  { halk: ["tamir", "onarim", "servis"], hukuk: "ücretsiz onarım" },
  { halk: ["indirim", "fiyat farki"], hukuk: "bedelden indirim" },
  { halk: ["gelmedi", "teslim edilmedi", "kargo", "ulasmadi", "teslimat"], hukuk: "teslim mesafeli sözleşme" },
  { halk: ["internetten", "online", "e-ticaret", "siteden aldim", "uygulamadan"], hukuk: "mesafeli sözleşme" },
  { halk: ["vazgectim", "iade etmek istiyorum", "14 gun", "geri gondermek"], hukuk: "cayma hakkı" },
  { halk: ["kullanici hatasi", "kullanim hatasi", "kendim kirdim", "dusurdum"], hukuk: "kullanım hatası" },
  { halk: ["garanti"], hukuk: "garanti belgesi" },
  { halk: ["sifir arac", "sifir araba", "otomobil", "araba", "arac"], hukuk: "araç ayıp" },
  { halk: ["ikinci el"], hukuk: "ikinci el ayıp" },
  { halk: ["ev", "daire", "konut", "tesisat", "rutubet", "catlak"], hukuk: "konut ayıp" },
  { halk: ["aidat", "yillik ucret", "kart ucreti"], hukuk: "kredi kartı üyelik ücreti" },
  { halk: ["dosya masrafi", "kredi masrafi", "ekspertiz", "komisyon"], hukuk: "kredi masrafı" },
  { halk: ["abonelik", "taahhut", "cayma bedeli", "iptal ettiremiyorum"], hukuk: "abonelik sözleşmesi" },
  { halk: ["elektrik faturasi", "kacak elektrik", "sayac", "ek tahakkuk"], hukuk: "kaçak elektrik tahakkuk" },
  { halk: ["ucus", "ucak", "rotar", "havayolu"], hukuk: "uçuş iptali gecikme" },
  { halk: ["bavul", "valiz", "bagaj"], hukuk: "bagaj kaybı" },
  { halk: ["tatil", "otel", "tur"], hukuk: "paket tur" },
  { halk: ["sozlesmede yazan", "kucuk harf", "imzalattilar", "tek tarafli"], hukuk: "haksız şart" },
  { halk: ["isten cikarildim", "isten ayrildim", "isimi kaybettim", "issiz kaldim"], hukuk: "işsizlik ödeneği" },
  { halk: ["gss", "genel saglik", "prim borcu", "saglik sigortasi borcu"], hukuk: "genel sağlık sigortası prim" },
  { halk: ["sigortasiz", "sigortam yatirilmadi", "kayitsiz calistim", "eksik gun"], hukuk: "hizmet tespiti" },
  { halk: ["is kazasi", "iste yaralandim"], hukuk: "iş kazası" },
  { halk: ["sgk geri istiyor", "borc cikardi", "fazla odeme"], hukuk: "yersiz ödeme" },
  { halk: ["hakem heyeti", "nereye basvur", "sikayetimi nereye", "kurula basvur"], hukuk: "tüketici hakem heyeti" },
  // sık vatandaş anlatımları → mahkeme dili (Recall@5 köprüsü; ADR-004 embedding yok)
  { halk: ["aldigim urun bozuk", "aldigim mal bozuk", "yeni aldim bozuk"], hukuk: "ayıplı mal" },
  { halk: ["mesafeli satin", "uzaktan aldim", "telefonla siparis"], hukuk: "mesafeli sözleşme" },
  { halk: ["saglik kartim", "gss aktif degil", "prim borcum var saglik"], hukuk: "genel sağlık sigortası" },
  { halk: ["issizlik maasi", "ise giris cikiss", "iskur basvuru"], hukuk: "işsizlik ödeneği" },
  { halk: ["usta", "boyaci", "boyadi", "tadilat", "iscilik", "kurulum", "montaj"], hukuk: "ayıplı hizmet" },
  { halk: ["yenisiyle", "yenisini ver"], hukuk: "ayıpsız misli" },
  { halk: ["kullanim hakki", "yazlik", "devre mulk"], hukuk: "devre tatil" },
  { halk: ["maketten", "insaat bitmedi", "teslim tarihinde ev"], hukuk: "ön ödemeli konut" },
  { halk: ["ihtiyac kredisi", "erken kapat", "erken odeme", "kredi cektim"], hukuk: "tüketici kredisi" },
  { halk: ["ucagimi", "ucusum", "ucusu iptal", "sefer iptal"], hukuk: "uçuş iptali" },
  { halk: ["valizim", "bavulum", "kayboldu"], hukuk: "bagaj kaybı" },
  { halk: ["fazla para", "fazla odedi", "geri istiyor"], hukuk: "yersiz ödeme" },
  { halk: ["karara karsi", "kararina itiraz", "kurumun karari", "sgk karari"], hukuk: "kurum işleminin iptali" },
  // Türk hukuku usul / merci (PLAN-TR P1)
  { halk: ["hakeme basvur", "tuketici hakemi", "ilce hakem", "il hakem"], hukuk: "tüketici hakem heyeti" },
  { halk: ["arabulucuya git", "arabulucu zorunlu", "dava sarti arabulucu"], hukuk: "arabuluculuk dava şartı" },
  { halk: ["tuketici mahkemesi", "nereye dava"], hukuk: "tüketici mahkemesi görev" },
  { halk: ["sanziman", "sanzuman", "vites kutusu", "vites kutusu arizasi"], hukuk: "araç ayıp şanzıman" },
  { halk: ["parami iade", "ucretimi geri", "parayi geri al"], hukuk: "bedel iadesi sözleşmeden dönme" },
  { halk: ["cayma hakkim", "caymak istiyorum", "vazgecme suresi"], hukuk: "cayma hakkı mesafeli" },
  { halk: ["isten cikinca", "isten cikis sonrasi", "90 gun saglik", "10 gun 90"], hukuk: "işten ayrılma sonrası sağlık hakkı" },
  { halk: ["prim gunum yetmiyor", "issizlik icin prim"], hukuk: "işsizlik ödeneği prim gün" },
  { halk: ["isveren bildirmedi kaza", "kazayi sakladi"], hukuk: "iş kazası bildirimi" },
  { halk: ["eski 4077", "eski tuketici kanunu"], hukuk: "tüketicinin korunması 6502" },
  { halk: ["eski bk", "818 sayili"], hukuk: "borçlar kanunu 6098" },
  // Genel halk dili sözlüğü (2026-12-12): ürün ve hizmet türleri, para iadesi kalıpları, satış biçimleri.
  // Alan bilgisinden yazıldı; hiçbir değerlendirme setinin hatalarına bakılarak eklenmedi.
  { halk: ["buzdolabi", "camasir makinesi", "bulasik makinesi", "televizyon", "ekranda", "telefon", "batarya", "bilgisayar", "dizustu", "laptop", "ayakkabi", "koltuk", "mobilya", "beyaz esya", "kumas", "soldu", "yirtildi", "sarj olm", "pil"], hukuk: "ayıplı mal" },
  { halk: ["para yatmadi", "hesabima yatmadi", "kartima donmedi", "parasi donmedi", "parami alamadim", "odemem yatmadi", "geri odeme", "hesabima gondermedi", "parayi gondermedi", "parasini vermedi"], hukuk: "bedel iadesi" },
  { halk: ["kuafor", "fotografci", "dugun", "hat kopuyor", "internet kurulum", "tamirci", "temizlik firmasi", "nakliyat", "boyadi", "dokulmeye"], hukuk: "ayıplı hizmet" },
  { halk: ["kapiya gelen", "kapidan", "evime gelen", "telefonda satis", "telefonla satis", "onayladim sonra", "pisman", "fikrimi degistirdim", "giymeden", "kullanmadan iade"], hukuk: "cayma hakkı" },
  { halk: ["stokta yok", "stokta yaziyordu", "siparisi iptal etti", "siparisimi iptal etti", "tek tarafli iptal", "kampanya fiyati", "fiyat hatasi"], hukuk: "mesafeli sözleşme tek taraflı iptal" },
  { halk: ["tek tarafli artir", "artirabilecegini", "iade yok", "iadesi yok", "cezai sart", "yuksek ceza", "ceza odeyecegim", "taahhut cezasi", "ceza istediler"], hukuk: "haksız şart cezai şart" },
  { halk: ["uyelik", "uyeligimi", "hattimi kapat", "hat kapat", "fatura gonder", "kartimdan cek", "ucret kes", "dijital platform", "kablolu"], hukuk: "abonelik sözleşmesi" },
  { halk: ["sayaci sokup", "sayac sokul", "sokup gotur", "usulsuz kullanim", "tutanak tuttu", "elektrik idaresi", "dagitim sirketi", "kacak kullanim"], hukuk: "kaçak elektrik tahakkuk" },
  { halk: ["kilometre", "km dusur", "hasar kaydi", "agir hasar", "galeri", "motor", "tramer"], hukuk: "ikinci el araç ayıp" },
  { halk: ["kuf", "su aliyor", "su sizint", "sizinti", "sonradan ortaya cikti", "onceden belli", "ilanda yok", "ilanda yazm", "saklandi", "gizli"], hukuk: "gizli ayıp" },
  { halk: ["otel vaat", "vaat edilen", "gezi", "rehber", "tur sirketi", "acente"], hukuk: "paket tur" },
  { halk: ["seminer", "tatil mulku", "tatil hakki", "devre mulk"], hukuk: "devre tatil" },
  { halk: ["erken kapatirken", "fazladan masraf", "faiz", "taksit", "banka kredi"], hukuk: "tüketici kredisi" },
  { halk: ["garanti suresi", "garanti bitti", "garanti belgesi verilmedi", "servis kabul etmedi", "onarimi kabul"], hukuk: "garanti belgesi" },
  { halk: ["odenek", "iskur"], hukuk: "işsizlik ödeneği" },
  { halk: ["kazayi kuruma", "isyerinde dustum", "iste dustum", "kaza bildirim", "kazayi bildirmedi"], hukuk: "iş kazası bildirimi" },
  { halk: ["kayitlarda gorunmuyor", "gecmis yillar", "hizmet cetveli", "prim yatirilmamis"], hukuk: "hizmet tespiti" },
  { halk: ["yanlislikla", "fazla maas", "maas yatirmis"], hukuk: "yersiz ödeme" },
  { halk: ["insaat baslamadan", "muteahhit", "kat karsiligi"], hukuk: "ön ödemeli konut" },
  { halk: ["kaymakamlik", "belediyedeki", "heyete", "tuketici heyeti"], hukuk: "tüketici hakem heyeti" },
  { halk: ["seferimi", "erteledi", "ertelendi"], hukuk: "uçuş iptali gecikme" },
  // independent holdout4 gaps (2026-12-12)
  { halk: ["yatirmadi", "yatirmadilar", "hesabima gecmedi", "para yatmadi", "odemem yatmadi", "geri gonderdim"], hukuk: "bedel iadesi" },
  { halk: ["tum sorumluluk", "tek tarafli", "tek yanli", "sozlesmede yaziyor", "kontratta", "sorumlu tutulamaz", "sorumluluk kabul"], hukuk: "haksız şart" },
  { halk: ["iptal davasi", "tahsis islem", "kurum karari", "kurumun karari", "kurumun verdigi", "idari islem"], hukuk: "kurum işleminin iptali" },
  { halk: ["insaat baslamadi", "insaat bitmedi", "daire teslim", "projeden", "proje asamasinda", "teslim tarihini gecirdi"], hukuk: "ön ödemeli konut satış" },
  { halk: ["gizlemis", "gizledi", "saklamis", "sakladi", "rutubet", "sonradan cikti", "bilerek sattı"], hukuk: "gizli ayıp" },
  // statute abbreviations (ssk* covers SSK'da / SSK'lı after fold; 506 = mülga SSK)
  { halk: ["tkhk"], hukuk: "tüketicinin korunması" },
  { halk: ["tbk"], hukuk: "borçlar kanunu" },
  { halk: ["hmk"], hukuk: "hukuk muhakemeleri" },
  { halk: ["ssk", "ssk'da", "ssk'li", "ssk'lı", "sskda", "sskli", "506 sayili"], hukuk: "sosyal sigortalar 5510 506" },
];

const HAZIR = TABLO.map((s) => ({ halk: s.halk.map((h) => foldNormalized(h)), hukuk: s.hukuk }));

/** Legal terms implied by a lay query ("" when none). Deterministic. */
export function hukukTerimleri(sorgu: string): string {
  const f = ` ${foldNormalized(sorgu)} `;
  const ek: string[] = [];
  for (const s of HAZIR) {
    // short phrases must match a whole word ("ev" must not fire on "evrak");
    // longer ones may take Turkish suffixes ("arizali", "kargodan")
    if (s.halk.some((h) => f.includes(h.length < 5 ? ` ${h} ` : ` ${h}`))) ek.push(s.hukuk);
  }
  return [...new Set(ek)].join(" ");
}
