import {
  HARITA_GENISLIK,
  HARITA_YUKSEKLIK,
  IZGARA_BOYUTU,
  IZGARA_SATIR,
  IZGARA_SUTUN,
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
  OYUNCU_KRALLIK_ID,
} from '../sabitler/krallikVerileri.js';
import { yerlesimIstatistikleriniSenkronla } from '../veri/binaVerileri.js';
import {
  birlikToplamiHesapla,
  bosBirlikSeviyeleri,
  seviyeDagiliminiSenkronla,
} from '../veri/birlikVerileri.js';
import { onurDegistir } from '../veri/kisilikVerileri.js';
import { hukumdarTecrubeEkle } from '../veri/yetenekVerileri.js';
import { istilaBorazaniCal, zaferSesiCal } from '../servisler/sesMotoru.js';
import { enYakinKaraNoktasiBul, karaYoluBul } from './haritaUretici.js';

// 1 Yıl = 60 Gün (4 mevsim x 15 gün) -> 2. Yıl, Kış 1. Gün = 106. Gün
export const ISTILA_UYARI_GUNU = 106;
export const ISTILA_TOPRAK_ORANI_ESIGI = 0.5;
export const ISTILA_TAKVIM_HAZIRLIK_GUNU = 15; // 106 + 15 = 121 (3. Yıl, Bahar 1. Gün)
export const ISTILA_TOPRAK_HAZIRLIK_GUNU = 6; // %50 toprakta hızlı final krizi
export const ISTILA_ORDU_SAYISI = 4;

export const ISTILA_ZAFER_ODULLERI = {
  altin: 1000,
  nufuz: 100,
  onur: 50,
  tecrube: 200,
};

let karaOrduSayaci = 1;

export function varsayilanIstilaDurumu() {
  return {
    uyariVerildiMi: false,
    istilaBasladiMi: false,
    ortakCepheKurulduMu: false,
    istilaPuskurtulduMu: false,
    tetikNedeni: null,
    uyariGunu: ISTILA_UYARI_GUNU,
    baslangicGunu: ISTILA_UYARI_GUNU + ISTILA_TAKVIM_HAZIRLIK_GUNU,
    olceklenenToplamGuc: 0,
  };
}

export function istilaAktifMi(durum) {
  const ist = durum?.istilaDurumu;
  return Boolean(ist?.istilaBasladiMi && !ist?.istilaPuskurtulduMu);
}

/**
 * Oyuncunun ve diğer krallıkların sahadaki toplam ordu + derebeyi gücünü hesaplar;
 * en güçlü krallığın (genellikle oyuncunun) gücüne göre ölçeklenmiş Kara Ordu toplam gücünü döndürür.
 */
export function karaOrduHedefGucuHesapla(durumVeyaSayi) {
  if (typeof durumVeyaSayi === 'number') {
    return Math.max(250, Math.round(durumVeyaSayi * 1.35));
  }
  const ordular = durumVeyaSayi?.ordular || [];
  const krallikGucleri = new Map();

  for (const ordu of ordular) {
    if (!ordu || ordu.askerSayisi <= 0 || ordu.krallikId === KARA_ORDU_KRALLIK_ID) {
      continue;
    }
    krallikGucleri.set(
      ordu.krallikId,
      (krallikGucleri.get(ordu.krallikId) || 0) + (ordu.askerSayisi || 0)
    );
  }

  const oyuncuToplamGuc = krallikGucleri.get(OYUNCU_KRALLIK_ID) || 0;
  let enGucluKrallikGucu = oyuncuToplamGuc;
  for (const guc of krallikGucleri.values()) {
    if (guc > enGucluKrallikGucu) {
      enGucluKrallikGucu = guc;
    }
  }

  return Math.max(250, Math.round(enGucluKrallikGucu * 1.35));
}

/**
 * Ana kıtanın doğu sınırında yürüyüşe uygun 4 farklı giriş noktası bulur.
 */
function doguGirisNoktalariBul(harita) {
  const enlemOranlari = [0.2, 0.34, 0.48, 0.63];
  const noktalar = [];

  for (const oran of enlemOranlari) {
    const hedefIy = Math.max(4, Math.min(IZGARA_SATIR - 5, Math.round(IZGARA_SATIR * oran)));
    let bulunan = null;

    for (let ix = IZGARA_SUTUN - 4; ix >= Math.floor(IZGARA_SUTUN * 0.5); ix--) {
      for (let dy = 0; dy <= 14; dy++) {
        for (const isaret of [1, -1]) {
          const iy = hedefIy + dy * isaret;
          if (iy < 3 || iy >= IZGARA_SATIR - 3) continue;
          if (harita.anaKitaMaskesi?.[iy * IZGARA_SUTUN + ix] === 1) {
            const icIx = Math.max(4, ix - 3);
            const wx = icIx * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
            const wy = iy * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
            bulunan = enYakinKaraNoktasiBul(harita, wx, wy);
            break;
          }
        }
        if (bulunan) break;
      }
      if (bulunan) break;
    }

    if (!bulunan) {
      bulunan = enYakinKaraNoktasiBul(
        harita,
        HARITA_GENISLIK - 220,
        Math.round(HARITA_YUKSEKLIK * oran)
      );
    }
    noktalar.push(bulunan);
  }

  return noktalar;
}

/**
 * Seviye 2 ve Seviye 3 elit ağırlıklı birlik seviye dağılımı üretir.
 */
function elitSeviyeDagilimiOlustur(birlikler) {
  const sev = bosBirlikSeviyeleri();
  for (const [tur, adet] of Object.entries(birlikler || {})) {
    const toplam = Math.max(0, Math.round(adet || 0));
    if (toplam <= 0 || !sev[tur]) continue;
    const s3 = Math.round(toplam * 0.48);
    const s2 = Math.round(toplam * 0.44);
    const s1 = Math.max(0, toplam - s2 - s3);
    sev[tur] = { 1: s1, 2: s2, 3: s3 };
  }
  return seviyeDagiliminiSenkronla(birlikler, sev);
}

/**
 * Verilen toplam asker sayısını ağırlıklı olarak Elit Piyade, Atlı Okçu ve Ağır Şövalye
 * birliklerine tam sayı kaybı olmadan paylaştırır.
 */
function elitBirlikDagilimiUret(hedefAsker, oranlar) {
  const guvenliHedef = Math.max(20, Math.round(hedefAsker));
  const piyade = Math.round(guvenliHedef * oranlar.piyade);
  const atliOkcu = Math.round(guvenliHedef * oranlar.atliOkcu);
  const agirSovalye = Math.round(guvenliHedef * oranlar.agirSovalye);
  const kuzeyBaltacisi = Math.round(guvenliHedef * (oranlar.kuzeyBaltacisi || 0));
  const kalan = Math.max(
    0,
    guvenliHedef - piyade - atliOkcu - agirSovalye - kuzeyBaltacisi
  );

  const birlikler = {
    piyade,
    okcu: 0,
    suvari: kalan,
    atliOkcu,
    kuzeyBaltacisi,
    agirSovalye,
  };
  // Yuvarlama farkı varsa piyadeye ekle/çıkar ki toplam tam hedefe eşit olsun
  const fark = guvenliHedef - birlikToplamiHesapla(birlikler);
  if (fark !== 0) {
    birlikler.piyade = Math.max(1, birlikler.piyade + fark);
  }
  return birlikler;
}

/**
 * Haritanın doğu sınırından toplam gücü Math.max(250, Math.round(enGucluGuc * 1.35)) olan
 * 4 istilacı Kara Ordu tümenini oluşturur.
 */
export function karaOrduOlustur(harita, durumVeyaGuc = null) {
  const girisler = doguGirisNoktalariBul(harita);
  const hedefToplamGuc = karaOrduHedefGucuHesapla(durumVeyaGuc);

  const sablonlar = [
    {
      ad: 'Kara Ordu — Büyük Han Ordusu',
      pay: 0.34,
      hiz: 14.2,
      oranlar: { piyade: 0.36, atliOkcu: 0.3, agirSovalye: 0.24, kuzeyBaltacisi: 0.05 },
      bonuslar: { saldiri: 4, savunma: 3 },
    },
    {
      ad: 'Kara Ordu — Kuzey Akıncı Tümeni',
      pay: 0.22,
      hiz: 15.0,
      oranlar: { piyade: 0.34, atliOkcu: 0.34, agirSovalye: 0.2, kuzeyBaltacisi: 0.07 },
      bonuslar: { saldiri: 3, savunma: 2 },
    },
    {
      ad: 'Kara Ordu — Merkez Zırhlı Tümeni',
      pay: 0.22,
      hiz: 14.6,
      oranlar: { piyade: 0.38, atliOkcu: 0.26, agirSovalye: 0.28, kuzeyBaltacisi: 0.04 },
      bonuslar: { saldiri: 3, savunma: 3 },
    },
    {
      ad: 'Kara Ordu — Güney Akıncı Tümeni',
      pay: 0.22,
      hiz: 15.2,
      oranlar: { piyade: 0.32, atliOkcu: 0.38, agirSovalye: 0.22, kuzeyBaltacisi: 0.03 },
      bonuslar: { saldiri: 3, savunma: 2 },
    },
  ];

  // 4 ordunun toplam asker sayısı hedefToplamGuc değerine birebir eşit olsun
  const hamSayilar = sablonlar.map((s) => Math.max(40, Math.round(hedefToplamGuc * s.pay)));
  const simdikiToplam = hamSayilar.reduce((t, s) => t + s, 0);
  hamSayilar[0] = Math.max(40, hamSayilar[0] + (hedefToplamGuc - simdikiToplam));

  return sablonlar.map((sablon, idx) => {
    const nokta = girisler[idx] || girisler[0];
    const birlikler = elitBirlikDagilimiUret(hamSayilar[idx], sablon.oranlar);
    const askerSayisi = birlikToplamiHesapla(birlikler);
    return {
      id: `kara_ordu_${Date.now()}_${idx}_${karaOrduSayaci++}`,
      ad: sablon.ad,
      krallikId: KARA_ORDU_KRALLIK_ID,
      oyuncuOrdusuMu: false,
      beyOrdusuMu: false,
      karaOrduMu: true,
      x: nokta.x,
      y: nokta.y,
      yonX: -1,
      yonY: 0,
      askerSayisi,
      birlikler,
      birlikSeviyeleri: elitSeviyeDagilimiOlustur(birlikler),
      bonuslar: { ...sablon.bonuslar },
      hiz: sablon.hiz,
      moral: 100,
      rotaNoktalari: [],
      hedefNokta: null,
      hedefYerlesimId: null,
      beklemeSuresi: 0.35 + idx * 0.3,
    };
  });
}

/**
 * Kara Ordu haritada ilk yerleşimi ele geçirdiğinde diğer krallıkların
 * Ortak Cephe tepkisini tetikler.
 */
export function ortakCepheKontrolEt(durum, yardimcilar = {}) {
  const { afisEkle, bildirimEkle } = yardimcilar;
  if (!durum?.istilaDurumu?.istilaBasladiMi) return false;
  if (durum.istilaDurumu.ortakCepheKurulduMu) return false;

  const isgalSayisi = (durum.harita?.yerlesimler || []).filter(
    (y) => y.krallikId === KARA_ORDU_KRALLIK_ID
  ).length;
  if (isgalSayisi < 1) return false;

  durum.istilaDurumu.ortakCepheKurulduMu = true;

  const eskiKoalisyon = Boolean(durum.koalisyonAktifMi);
  durum.koalisyonAktifMi = false;

  if (durum.yapayZekaIliskileri) {
    for (const anahtar of Object.keys(durum.yapayZekaIliskileri)) {
      durum.yapayZekaIliskileri[anahtar] = 'Barış';
    }
  }

  const yasayanYZler = Object.keys(KRALLIK_HARITASI).filter(
    (id) =>
      id !== OYUNCU_KRALLIK_ID &&
      id !== KARA_ORDU_KRALLIK_ID &&
      !durum.yikilanKralliklar?.[id] &&
      durum.harita.yerlesimler.some((y) => y.krallikId === id)
  );

  for (const id of yasayanYZler) {
    const kayit = durum.diplomasiDurumu?.[id];
    if (!kayit) continue;
    kayit.iliski = Math.max(-100, Math.min(100, (kayit.iliski || 0) + 25));
    if (kayit.statu === 'Savaşta' && (eskiKoalisyon || kayit.iliski >= -15)) {
      kayit.statu = 'Tarafsız';
    }
    if (Array.isArray(kayit.mesajlar)) {
      kayit.mesajlar.push({
        id: `msg_ortak_cephe_${Date.now()}_${id}`,
        gonderen: 'kral',
        metin:
          'Kara Ordu sınırlarımızı ateşe verdi! Eski çekişmeleri bir kenara bırakıp bu ortak düşmana karşı dayanışma gösterme vaktidir (+25 İlişki).',
        tarih: `${durum.toplamGun}. Gün`,
        kaynak: 'yerel',
        etkiler: {
          iliskiDegisimi: 25,
          yeniStatu: kayit.statu,
          altinTransferi: 0,
          anlasmaKabulEdildiMi: true,
        },
      });
    }

    for (const ordu of durum.ordular || []) {
      if (ordu.krallikId === id && !ordu.kusatmaHedefYerlesimId) {
        ordu.rotaNoktalari = [];
        ordu.hedefNokta = null;
        ordu.beklemeSuresi = 0.2;
      }
    }
  }

  if (afisEkle) {
    afisEkle(
      durum,
      'fetih',
      'Ortak Düşmana Karşı Dayanışma!',
      `${
        eskiKoalisyon ? 'Koalisyon dağıldı! ' : ''
      }Tüm krallıklar aralarındaki savaşı durdurup Kara Ordu'ya karşı cephe aldı (+25 İlişki).`
    );
  }
  if (bildirimEkle) {
    bildirimEkle(
      durum,
      'insaat',
      'Ortak Cephe Kuruldu',
      'Krallıklar iç savaşları durdurdu; tüm hükümdarlarla ilişkiniz +25 arttı.'
    );
  }

  if (!durum.bekleyenKronikOlaylari) durum.bekleyenKronikOlaylari = [];
  durum.bekleyenKronikOlaylari.push({
    kategori: 'ittifak',
    baslik: 'Ortak Düşmana Karşı Büyük Dayanışma',
    detayMetni:
      'Kara Ordu doğudaki ilk yerleşimi düşürünce diyarın krallıkları aralarındaki savaşları durdurdu; tüm sancaklar büyük istilayı durdurmak üzere ortak cephede buluştu.',
  });

  return true;
}

/**
 * Tüm Kara Ordu birlikleri yok edilip işgal edilen tüm yerleşimler geri alındığında
 * istila krizini bitirir ve büyük zafer ödüllerini verir.
 */
export function istilaZaferKontrolEt(durum, yardimcilar = {}) {
  const { afisEkle, bildirimEkle } = yardimcilar;
  if (!durum?.istilaDurumu) return false;
  if (!durum.istilaDurumu.istilaBasladiMi || durum.istilaDurumu.istilaPuskurtulduMu) {
    return false;
  }

  const kalanIstilaciOrdu = (durum.ordular || []).filter(
    (o) => o.krallikId === KARA_ORDU_KRALLIK_ID && o.askerSayisi > 0
  ).length;
  const kalanIsgalYerlesimi = (durum.harita?.yerlesimler || []).filter(
    (y) => y.krallikId === KARA_ORDU_KRALLIK_ID
  ).length;

  if (kalanIstilaciOrdu > 0 || kalanIsgalYerlesimi > 0) {
    return false;
  }

  durum.istilaDurumu.istilaPuskurtulduMu = true;

  durum.kaynaklar.altin = (durum.kaynaklar.altin || 0) + ISTILA_ZAFER_ODULLERI.altin;
  durum.nufuzPuani = (durum.nufuzPuani || 0) + ISTILA_ZAFER_ODULLERI.nufuz;
  onurDegistir(durum, ISTILA_ZAFER_ODULLERI.onur);
  hukumdarTecrubeEkle(durum, ISTILA_ZAFER_ODULLERI.tecrube, bildirimEkle || null);

  zaferSesiCal();

  if (afisEkle) {
    afisEkle(
      durum,
      'fetih',
      'Büyük İstila Püskürtüldü! Diyarın Kurtarıcısı!',
      'Kara Ordu tamamen yok edildi! (+1000 Altın, +100 Nüfuz, +50 Onur, +200 XP)'
    );
  }
  if (bildirimEkle) {
    bildirimEkle(
      durum,
      'insaat',
      'Diyarın Kurtarıcısı!',
      '+1000 Altın, +100 Nüfuz, +50 Onur ve +200 Hükümdar XP kazandınız!'
    );
  }

  if (!durum.bekleyenKronikOlaylari) durum.bekleyenKronikOlaylari = [];
  const hukumdarAdi =
    durum.oyuncuHukumdar?.tamAd || durum.oyuncuKrallikAdi || 'Kuzey Hükümdarı';
  durum.bekleyenKronikOlaylari.push({
    kategori: 'savas_zafer',
    baslik: 'Büyük İstila Püskürtüldü — Diyarın Kurtarıcısı!',
    detayMetni: `Doğudan kopup gelen Kara Ordu'nun son sancağı da devrildi ve işgal altındaki tüm topraklar özgürlüğüne kavuştu. ${hukumdarAdi}, diyar tarihine "Diyarın Kurtarıcısı" unvanıyla altın harflerle kazındı.`,
  });

  return true;
}

/**
 * Dinamik ön uyarı tetiklemesini (%50 toprak VEYA 2. Yıl Kış 1. Gün) kontrol eder.
 * Fetih anında veya gün sonunda güvenle çağrılabilir.
 */
export function istilaOnUyariKontrolEt(durum, yardimcilar = {}) {
  const { afisEkle, bildirimEkle } = yardimcilar;
  if (!durum.istilaDurumu) {
    durum.istilaDurumu = varsayilanIstilaDurumu();
  }
  const ist = durum.istilaDurumu;
  if (ist.uyariVerildiMi) return false;

  const gun = durum.toplamGun || 1;
  const tumYerlesimler = durum.harita?.yerlesimler || [];
  const oyuncuSayisi = tumYerlesimler.filter(
    (y) => y.krallikId === OYUNCU_KRALLIK_ID
  ).length;
  const toprakOrani =
    tumYerlesimler.length > 0 ? oyuncuSayisi / tumYerlesimler.length : 0;

  const toprakTetiklediMi = toprakOrani >= ISTILA_TOPRAK_ORANI_ESIGI;
  const takvimTetiklediMi = gun >= ISTILA_UYARI_GUNU;

  if (!toprakTetiklediMi && !takvimTetiklediMi) {
    return false;
  }

  const hazirlikSuresi = toprakTetiklediMi
    ? ISTILA_TOPRAK_HAZIRLIK_GUNU
    : ISTILA_TAKVIM_HAZIRLIK_GUNU;

  ist.uyariVerildiMi = true;
  ist.tetikNedeni = toprakTetiklediMi ? 'toprak' : 'takvim';
  ist.uyariGunu = gun;
  ist.baslangicGunu = gun + hazirlikSuresi;

  if (afisEkle) {
    afisEkle(
      durum,
      'istila',
      'Doğudan Kara Dumanlar Yükseliyor!',
      `Sınır köylerinden gelen haberciler büyük bir istilacı ordunun yaklaştığını bildiriyor... (${hazirlikSuresi} Gün Kaldı)`
    );
  }
  if (bildirimEkle) {
    bildirimEkle(
      durum,
      'uyari',
      'Sınır Habercileri Ulaştı!',
      `Doğudan dev bir istilacı horda yaklaşıyor (${hazirlikSuresi} gün kaldı). Kalelerinizi tahkim edin!`
    );
  }
  if (!durum.bekleyenKronikOlaylari) durum.bekleyenKronikOlaylari = [];
  durum.bekleyenKronikOlaylari.push({
    kategori: 'savas_ilani',
    baslik: 'Doğudan Kara Dumanlar Yükseliyor',
    detayMetni: toprakTetiklediMi
      ? 'Yükselen imparatorluğun şöhreti doğu bozkırlarına ulaştığında ufukta kara dumanlar belirdi. Sınır habercileri, tüm diyarı ezmeye gelen Büyük Kara Ordu’nun harekete geçtiğini bildirdi.'
      : '2. Yılın kış rüzgarlarıyla birlikte doğu sınırındaki gözcüler ufukta bitmek bilmeyen kara dumanlar gördü. Yorgun haberciler, tüm diyarı yutmaya gelen Büyük Kara Ordu’nun yaklaştığını bildirdi.',
  });

  return true;
}

/**
 * Her oyun günü sonunda:
 * - Dinamik ön uyarı koşulunu (%50 toprak VEYA 2. Yıl, Kış 1. Gün) kontrol eder
 * - Başlangıç günü geldiğinde güce göre ölçeklenen 4 Kara Ordu tümenini sahaya sokar
 * - İşgal edilen kale ve şehirlerde yeni istilacı birlikler basar
 * - Ortak Cephe ve Zafer koşullarını kontrol eder
 */
export function istilaGunlukKontrol(durum, yardimcilar = {}) {
  const { afisEkle, bildirimEkle } = yardimcilar;
  if (!durum.istilaDurumu) {
    durum.istilaDurumu = varsayilanIstilaDurumu();
  }
  const ist = durum.istilaDurumu;
  const gun = durum.toplamGun || 1;

  // 1) Dinamik Ön Uyarı Kontrolü
  istilaOnUyariKontrolEt(durum, yardimcilar);

  // 2) İstilanın Başlaması: Güce göre ölçeklenmiş 4 Kara Ordu tümeni doğudan girer
  const hedefBaslangicGunu =
    ist.baslangicGunu || ISTILA_UYARI_GUNU + ISTILA_TAKVIM_HAZIRLIK_GUNU;
  if (ist.uyariVerildiMi && !ist.istilaBasladiMi && gun >= hedefBaslangicGunu) {
    ist.istilaBasladiMi = true;
    const yeniOrdular = karaOrduOlustur(durum.harita, durum);
    const toplamIstilaciAsker = yeniOrdular.reduce((t, o) => t + o.askerSayisi, 0);
    ist.olceklenenToplamGuc = toplamIstilaciAsker;
    durum.ordular.push(...yeniOrdular);
    istilaBorazaniCal();

    const odakNokta = yeniOrdular[0];
    if (afisEkle) {
      afisEkle(
        durum,
        'istila',
        'Büyük İstila Başladı — Kara Ordu Sınırda!',
        `Doğudan toplam ${toplamIstilaciAsker} elit askerden oluşan ${yeniOrdular.length} dev istilacı tümen diyara girdi!`
      );
    }
    if (bildirimEkle) {
      bildirimEkle(
        durum,
        'uyari',
        'Kara Ordu Diyara Girdi!',
        `Doğudan ${yeniOrdular.length} istilacı tümen (${toplamIstilaciAsker} asker) saldırıya geçti!`
      );
    }
    if (!durum.bekleyenKronikOlaylari) durum.bekleyenKronikOlaylari = [];
    durum.bekleyenKronikOlaylari.push({
      kategori: 'savas_ilani',
      baslik: 'Kara Ordu İstilası Başladı!',
      detayMetni: `Savaş borazanları doğu vadilerini titretti; Büyük Han Ordusu ve üç akıncı tümeni (${toplamIstilaciAsker} elit savaşçı) önlerine çıkan her kaleyi yakıp yıkmak üzere diyara adım attı.`,
    });
    if (odakNokta && durum.catismaEfektleri) {
      durum.catismaEfektleri.push({
        x: odakNokta.x,
        y: odakNokta.y,
        sure: 10,
        kalan: 10,
      });
    }
  }

  if (!ist.istilaBasladiMi || ist.istilaPuskurtulduMu) return;

  // 3) Ele geçirilen kale ve şehirlerde yeni istilacı birlik basımı
  const isgalYerlesimleri = (durum.harita?.yerlesimler || []).filter(
    (y) => y.krallikId === KARA_ORDU_KRALLIK_ID
  );
  const isgalKaleleri = isgalYerlesimleri.filter(
    (y) => y.tur === 'kale' || y.tur === 'sehir'
  );

  if (isgalKaleleri.length > 0 && gun % 4 === 0) {
    const aktifKaraOrdular = (durum.ordular || []).filter(
      (o) => o.krallikId === KARA_ORDU_KRALLIK_ID && o.askerSayisi > 0
    );

    for (const kale of isgalKaleleri) {
      if (!kale.garnizonBirlikleri) {
        kale.garnizonBirlikleri = { piyade: 16, okcu: 8, suvari: 6 };
      }
      if ((kale.garnizon || 0) < 105) {
        kale.garnizonBirlikleri.piyade = (kale.garnizonBirlikleri.piyade || 0) + 4;
        kale.garnizonBirlikleri.atliOkcu = (kale.garnizonBirlikleri.atliOkcu || 0) + 3;
        kale.garnizonBirlikleri.agirSovalye =
          (kale.garnizonBirlikleri.agirSovalye || 0) + 2;
        kale.birlikSeviyeleri = elitSeviyeDagilimiOlustur(kale.garnizonBirlikleri);
        yerlesimIstatistikleriniSenkronla(kale);
      }
    }

    if (aktifKaraOrdular.length < ISTILA_ORDU_SAYISI) {
      const kaynakKale = isgalKaleleri[0];
      const cikis = enYakinKaraNoktasiBul(
        durum.harita,
        kaynakKale.x - 36,
        kaynakKale.y + 14
      );
      const tumenBoyu = Math.max(
        95,
        Math.round(karaOrduHedefGucuHesapla(durum) * 0.2)
      );
      const birlikler = elitBirlikDagilimiUret(tumenBoyu, {
        piyade: 0.36,
        atliOkcu: 0.34,
        agirSovalye: 0.22,
        kuzeyBaltacisi: 0.04,
      });
      const yeniTumen = {
        id: `kara_ordu_takviye_${Date.now()}_${karaOrduSayaci++}`,
        ad: 'Kara Ordu — İstilacı Tümeni',
        krallikId: KARA_ORDU_KRALLIK_ID,
        oyuncuOrdusuMu: false,
        beyOrdusuMu: false,
        karaOrduMu: true,
        x: cikis.x,
        y: cikis.y,
        yonX: -1,
        yonY: 0,
        askerSayisi: birlikToplamiHesapla(birlikler),
        birlikler,
        birlikSeviyeleri: elitSeviyeDagilimiOlustur(birlikler),
        bonuslar: { saldiri: 3, savunma: 2 },
        hiz: 14.6,
        moral: 100,
        rotaNoktalari: [],
        hedefNokta: null,
        hedefYerlesimId: null,
        beklemeSuresi: 0.6,
      };
      durum.ordular.push(yeniTumen);
      if (bildirimEkle) {
        bildirimEkle(
          durum,
          'uyari',
          'Kara Ordu Yeni Tümen Çıkardı!',
          `${kaynakKale.ad} surlarından yeni bir istilacı tümen (${yeniTumen.askerSayisi} asker) sefere çıktı.`
        );
      }
    } else {
      for (const ordu of aktifKaraOrdular) {
        if (ordu.askerSayisi >= 320) continue;
        ordu.birlikler.piyade = (ordu.birlikler.piyade || 0) + 3;
        ordu.birlikler.atliOkcu = (ordu.birlikler.atliOkcu || 0) + 2;
        ordu.birlikler.agirSovalye = (ordu.birlikler.agirSovalye || 0) + 2;
        ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
        ordu.birlikSeviyeleri = elitSeviyeDagilimiOlustur(ordu.birlikler);
      }
    }
  }

  // 4) Ortak Cephe ve Zafer kontrolleri
  ortakCepheKontrolEt(durum, yardimcilar);
  istilaZaferKontrolEt(durum, yardimcilar);
}

/**
 * Her karede Kara Ordu tümenlerinin hedef seçimini ve ilerleyişini yönetir.
 * Önce yakın köyleri, ardından kale ve şehirleri hedef alıp kuşatır.
 */
export function karaOrduHareketGuncelle(durum, etkinDt) {
  if (!istilaAktifMi(durum)) return;

  const karaOrdular = (durum.ordular || []).filter(
    (o) => o.krallikId === KARA_ORDU_KRALLIK_ID && o.askerSayisi > 0
  );
  if (karaOrdular.length === 0) return;

  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  const secilenHedefler = new Set(
    karaOrdular
      .map((o) => o.kusatmaHedefYerlesimId || o.hedefYerlesimId)
      .filter(Boolean)
  );

  for (const ordu of karaOrdular) {
    if (ordu.kusatmaHedefYerlesimId || (ordu.toparlanmaGunu || 0) > 0) {
      ordu.rotaNoktalari = [];
      ordu.hedefNokta = null;
      continue;
    }

    const yakinDusmanOrdu = (durum.ordular || []).find((d) => {
      if (d.askerSayisi <= 0 || d.krallikId === KARA_ORDU_KRALLIK_ID) return false;
      if (d.oyuncuOrdusuMu && (oyuncuOrdusu?.dokunulmazlikSuresi || 0) > 0) return false;
      const mes = Math.hypot(d.x - ordu.x, d.y - ordu.y);
      return mes <= 155 && ordu.askerSayisi >= d.askerSayisi * 0.7;
    });

    if (yakinDusmanOrdu) {
      ordu.takipSayaci = (ordu.takipSayaci || 0) - etkinDt;
      if (ordu.takipSayaci <= 0) {
        ordu.takipSayaci = 0.6;
        const rota = karaYoluBul(
          durum.harita,
          { x: ordu.x, y: ordu.y },
          { x: yakinDusmanOrdu.x, y: yakinDusmanOrdu.y }
        );
        ordu.rotaNoktalari = rota;
        ordu.hedefNokta = rota[rota.length - 1] || null;
      }
      continue;
    }

    if (ordu.hedefYerlesimId) {
      const mevcutHedef = durum.harita.yerlesimler.find(
        (y) => y.id === ordu.hedefYerlesimId
      );
      if (!mevcutHedef || mevcutHedef.krallikId === KARA_ORDU_KRALLIK_ID) {
        ordu.hedefYerlesimId = null;
        ordu.rotaNoktalari = [];
        ordu.hedefNokta = null;
      }
    }

    if (ordu.rotaNoktalari && ordu.rotaNoktalari.length > 0) continue;

    ordu.beklemeSuresi = (ordu.beklemeSuresi || 0) - etkinDt;
    if (ordu.beklemeSuresi > 0) continue;

    const adayYerlesimler = (durum.harita?.yerlesimler || []).filter(
      (y) => y.krallikId !== KARA_ORDU_KRALLIK_ID && !y.kusatmaDurumu
    );
    if (adayYerlesimler.length === 0) continue;

    const turAgirligi = (tur) => {
      if (tur === 'koy') return 0.68;
      if (tur === 'kale') return 1.0;
      return 1.12;
    };

    const sirali = [...adayYerlesimler].sort((a, b) => {
      const mesA = Math.hypot(a.x - ordu.x, a.y - ordu.y) * turAgirligi(a.tur);
      const mesB = Math.hypot(b.x - ordu.x, b.y - ordu.y) * turAgirligi(b.tur);
      const cakismaA = secilenHedefler.has(a.id) ? 260 : 0;
      const cakismaB = secilenHedefler.has(b.id) ? 260 : 0;
      return mesA + cakismaA - (mesB + cakismaB);
    });

    const hedefYer = sirali[0];
    secilenHedefler.add(hedefYer.id);

    const varis = enYakinKaraNoktasiBul(
      durum.harita,
      hedefYer.x + 24,
      hedefYer.y - 6
    );
    const rota = karaYoluBul(durum.harita, { x: ordu.x, y: ordu.y }, varis);
    ordu.rotaNoktalari = rota;
    ordu.hedefNokta = rota[rota.length - 1] || varis;
    ordu.hedefYerlesimId = hedefYer.id;
    ordu.beklemeSuresi = 0.9;
  }
}
