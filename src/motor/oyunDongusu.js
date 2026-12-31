import {
  GUN_SURESI_SANIYE,
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
  OYUNCU_KRALLIK_ID,
  tarihBilgisiAl,
} from '../sabitler/krallikVerileri.js';
import {
  BINA_TANIMLARI,
  GONULLU_YENILENME,
  MAKS_GONULLU_HAVUZU,
  yerlesimIstatistikleriniSenkronla,
} from '../veri/binaVerileri.js';
import {
  BIRLIK_SIRASI,
  BIRLIK_TANIMLARI,
  KISLA_GUNLUK_TALIM_ORANI,
  ORDU_YAKINLIK_MESAFESI,
  birlikBakimiHesapla,
  birlikToplamiHesapla,
  bosBirlikSeviyeleri,
  garnizonOtomatikTerfiEt,
  seviyeDagiliminiSenkronla,
} from '../veri/birlikVerileri.js';
import {
  KUSATMA_TETIK_MESAFESI,
  ORDU_CARPISMA_MESAFESI,
} from '../veri/savasVerileri.js';
import { HANEDAN_TICARET_ALTIN } from '../veri/kralKisilikleri.js';
import {
  HAYDUT_KOY_VERGI_CEZASI,
  MADEN_TIPLERI,
  MEVSIM_ETKILERI,
  askerMaliyetIndirimiHesapla,
  kisilikVerisiAl,
} from '../veri/kisilikVerileri.js';
import {
  XP_ODULLERI,
  hukumdarTecrubeEkle,
  yetenekAcikMi,
} from '../veri/yetenekVerileri.js';
import { KUSATMA_SILAH_TANIMLARI } from '../veri/kusatmaSilahVerileri.js';
import { altinVeInsaatSesiCal } from '../servisler/sesMotoru.js';
import { araziOnbellegiOlustur } from './cizimMotoru.js';
import {
  araziTuruGetir,
  enYakinKaraNoktasiBul,
  karaYoluBul,
} from './haritaUretici.js';
import { yzGunlukEkonomiVeInsaatIlerlet } from './yzSehirYonetici.js';
import {
  beyGunlukTakviye,
  beyOrdulariniGuncelle,
  yeniDerebeyiAta,
} from './beyYonetici.js';
import { kervanlariGuncelle } from './kervanMotoru.js';
import {
  haydutGunlukUretimi,
  haydutKampiTemizle,
  haydutKamplariniGuncelle,
  koyHaydutEtkisindeMi,
} from './haydutMotoru.js';
import {
  istilaAktifMi,
  istilaGunlukKontrol,
  istilaZaferKontrolEt,
  karaOrduHareketGuncelle,
  ortakCepheKontrolEt,
} from './istilaMotoru.js';

/**
 * Zafer veya yenilgi koşullarını kontrol eder.
 */
export function oyunSonuKontrolEt(durum) {
  if (!durum || durum.oyunSonuGorulduMu) return null;

  const tumYerlesimler = durum.harita.yerlesimler;
  const tumBaskentler = tumYerlesimler.filter((y) => y.tur === 'sehir');
  const yedekBaskentler =
    tumBaskentler.length > 0
      ? tumBaskentler
      : tumYerlesimler.filter((y) => y.tur === 'kale');
  const oyuncuYerlesimleri = tumYerlesimler.filter(
    (y) => y.krallikId === OYUNCU_KRALLIK_ID
  );
  const oyuncuBaskentleri = yedekBaskentler.filter(
    (y) => y.krallikId === OYUNCU_KRALLIK_ID
  );
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);

  const zaferEsigi = Math.ceil(tumYerlesimler.length * 0.8);
  if (
    (yedekBaskentler.length > 0 &&
      oyuncuBaskentleri.length === yedekBaskentler.length) ||
    oyuncuYerlesimleri.length >= zaferEsigi
  ) {
    return 'zafer';
  }

  if (
    oyuncuYerlesimleri.length === 0 &&
    (!oyuncuOrdusu || oyuncuOrdusu.askerSayisi <= 0)
  ) {
    return 'yenilgi';
  }

  return null;
}

let bildirimSayaci = 1;
let karsilasmaSayaci = 1;
let afisSayaci = 1;

function bildirimEkle(durum, tur, baslik, mesaj) {
  if (!durum.bekleyenBildirimler) {
    durum.bekleyenBildirimler = [];
  }
  durum.bekleyenBildirimler.push({
    id: `bld_${Date.now()}_${bildirimSayaci++}`,
    tur,
    baslik,
    mesaj,
  });
}

function afisEkle(durum, tur, baslik, altMetin, odakYerlesimId = null) {
  if (!durum.bekleyenAfisler) {
    durum.bekleyenAfisler = [];
  }
  durum.bekleyenAfisler.push({
    id: `afs_${Date.now()}_${afisSayaci++}`,
    tur,
    baslik,
    altMetin,
    odakYerlesimId,
  });
}

/**
 * Yerleşim türüne ve Sur seviyesine göre kuşatma süresini (oyun günü) döndürür:
 * - Köy: 3 gün
 * - Kale: 4 gün + her Sur seviyesi için +1 gün
 * - Şehir: 5 gün + her Sur seviyesi için +1 gün
 */
export function kusatmaSuresiHesapla(yerlesim) {
  const surSeviyesi = yerlesim?.binaSeviyeleri?.sur || 0;
  if (yerlesim?.tur === 'sehir') return 5 + surSeviyesi;
  if (yerlesim?.tur === 'kale') return 4 + surSeviyesi;
  return 3;
}

/**
 * Kuşatmayı Kırma (Yardım Savaşı): oyuncunun ordusu ile yerleşimin garnizonu
 * aynı tarafta omuz omuza kuşatan düşman ordusuna karşı savaşır.
 */
export function karsilasmaOlusturKusatmaKirma(yardimOrdusu, yerlesim, dusmanOrdusu, harita = null) {
  if (!yardimOrdusu || !yerlesim || !dusmanOrdusu) return null;
  if (yardimOrdusu.krallikId === dusmanOrdusu.krallikId) return null;
  yerlesimIstatistikleriniSenkronla(yerlesim);

  const garnizon = yerlesim.garnizonBirlikleri || { piyade: 0, okcu: 0, suvari: 0 };
  const orduBirlik = yardimOrdusu.birlikler || { piyade: 0, okcu: 0, suvari: 0 };
  const birlesik = {};
  for (const tur of BIRLIK_SIRASI) {
    birlesik[tur] = (orduBirlik[tur] || 0) + (garnizon[tur] || 0);
  }

  const gSev = seviyeDagiliminiSenkronla(garnizon, yerlesim.birlikSeviyeleri);
  const oSev = seviyeDagiliminiSenkronla(orduBirlik, yardimOrdusu.birlikSeviyeleri);
  const birlesikSev = bosBirlikSeviyeleri();
  for (const tur of BIRLIK_SIRASI) {
    birlesikSev[tur] = {
      1: (gSev[tur]?.[1] || 0) + (oSev[tur]?.[1] || 0),
      2: (gSev[tur]?.[2] || 0) + (oSev[tur]?.[2] || 0),
      3: (gSev[tur]?.[3] || 0) + (oSev[tur]?.[3] || 0),
    };
  }

  const araziTuru = harita ? araziTuruGetir(harita, yerlesim.x, yerlesim.y) : araziTuruGetir(yerlesim.x, yerlesim.y);
  return {
    id: `svs_kirma_${Date.now()}_${karsilasmaSayaci++}`,
    kusatmaMi: false,
    yardimSavasiMi: true,
    kusatmaKirildiMi: false,
    kusatmaYerlesimId: yerlesim.id,
    yardimOrduId: yardimOrdusu.id,
    yardimGarnizon: { ...garnizon },
    yardimOrduBaslangic: { ...orduBirlik },
    baslik: `${yerlesim.ad} Kuşatmasını Kırma`,
    araziTuru,
    carpismakonumu: { x: yerlesim.x, y: yerlesim.y },
    oyuncuKrallikId: yardimOrdusu.krallikId,
    dusmanKrallikId: dusmanOrdusu.krallikId,
    oyuncuBirlikleri: birlesik,
    dusmanBirlikleri: { ...(dusmanOrdusu.birlikler || { piyade: 0, okcu: 0, suvari: 0 }) },
    oyuncuBirlikSeviyeleri: birlesikSev,
    dusmanBirlikSeviyeleri: seviyeDagiliminiSenkronla(dusmanOrdusu.birlikler, dusmanOrdusu.birlikSeviyeleri),
    oyuncuBonuslari: { ...(yardimOrdusu.bonuslar || { saldiri: 0, savunma: 0 }) },
    dusmanBonuslari: { ...(dusmanOrdusu.bonuslar || { saldiri: 0, savunma: 0 }) },
    surSavunmaBonusu: 0,
    oyuncuBaslangicMorali: Math.min(100, (yardimOrdusu.moral ?? 100) + 10),
    yerlesimId: yerlesim.id,
    yerlesimAdi: yerlesim.ad,
    yerlesimTuru: yerlesim.tur,
    dusmanOrduId: dusmanOrdusu.id,
  };
}

/**
 * Bir ordudan belirli sayıda askeri orantılı olarak düşürür (asla negatif veya artış yapmaz).
 */
function ordudanAskerDus(ordu, dusulecekToplam) {
  const mevcut = birlikToplamiHesapla(ordu.birlikler);
  const gercekDusum = Math.max(0, Math.min(mevcut, Math.round(dusulecekToplam)));
  if (gercekDusum === 0) return 0;

  let kalan = gercekDusum;
  for (const tur of BIRLIK_SIRASI) {
    if (kalan <= 0) break;
    const adet = ordu.birlikler?.[tur] || 0;
    const dusen = Math.min(adet, Math.max(0, Math.round((adet / Math.max(1, mevcut)) * gercekDusum)));
    ordu.birlikler[tur] = adet - dusen;
    kalan -= dusen;
  }
  for (const tur of BIRLIK_SIRASI) {
    if (kalan <= 0) break;
    const adet = ordu.birlikler?.[tur] || 0;
    const dusen = Math.min(adet, kalan);
    ordu.birlikler[tur] = adet - dusen;
    kalan -= dusen;
  }
  ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
  ordu.birlikSeviyeleri = seviyeDagiliminiSenkronla(ordu.birlikler, ordu.birlikSeviyeleri);
  return gercekDusum;
}

export const DOST_KATILIM_MESAFESI = 250;

/**
 * Savaş noktasına 250px mesafedeki tüm dost derebeyleri ve müttefik ordularını
 * 2D savaş sahnesine oyuncunun tarafında birleştirir.
 */
export function yakindakiDostlariBirlestir(karsilasma, durum, merkezX, merkezY, haricOrduId = null) {
  if (!karsilasma || !durum?.ordular) return karsilasma;

  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  const katilanlar = [];
  const uyeSet = new Set(durum.birlesikOrdu?.aktif ? durum.birlesikOrdu.uyeIdler || [] : []);

  for (const ordu of durum.ordular) {
    if (ordu.askerSayisi <= 0) continue;
    if (ordu.id === haricOrduId || ordu.id === oyuncuOrdusu?.id) continue;

    const ayniKrallik = ordu.krallikId === OYUNCU_KRALLIK_ID;
    const dipStatu = durum.diplomasiDurumu?.[ordu.krallikId]?.statu || 'Tarafsız';
    const muttefikMi =
      dipStatu === 'Müttefik' || dipStatu === 'Hanedan İttifakı';
    if (!ayniKrallik && !muttefikMi) continue;

    const mes = Math.hypot(ordu.x - merkezX, ordu.y - merkezY);
    if (mes > DOST_KATILIM_MESAFESI && !uyeSet.has(ordu.id)) continue;

    const ob = ordu.birlikler || { piyade: 0, okcu: 0, suvari: 0 };
    for (const tur of BIRLIK_SIRASI) {
      karsilasma.oyuncuBirlikleri[tur] =
        (karsilasma.oyuncuBirlikleri[tur] || 0) + (ob[tur] || 0);
    }

    const oSev = seviyeDagiliminiSenkronla(ob, ordu.birlikSeviyeleri);
    if (!karsilasma.oyuncuBirlikSeviyeleri) {
      karsilasma.oyuncuBirlikSeviyeleri = seviyeDagiliminiSenkronla(karsilasma.oyuncuBirlikleri);
    } else {
      for (const tur of BIRLIK_SIRASI) {
        if (!karsilasma.oyuncuBirlikSeviyeleri[tur]) {
          karsilasma.oyuncuBirlikSeviyeleri[tur] = { 1: 0, 2: 0, 3: 0 };
        }
        for (const s of [1, 2, 3]) {
          karsilasma.oyuncuBirlikSeviyeleri[tur][s] =
            (karsilasma.oyuncuBirlikSeviyeleri[tur][s] || 0) + (oSev[tur]?.[s] || 0);
        }
      }
    }

    const baslangicKopya = {};
    for (const tur of BIRLIK_SIRASI) {
      baslangicKopya[tur] = ob[tur] || 0;
    }
    katilanlar.push({
      id: ordu.id,
      ad: ordu.ad,
      krallikId: ordu.krallikId,
      baslangic: baslangicKopya,
    });
  }

  if (katilanlar.length > 0) {
    if (!karsilasma.anaOrduBaslangic) {
      const anaBas = {};
      for (const tur of BIRLIK_SIRASI) {
        anaBas[tur] = oyuncuOrdusu?.birlikler?.[tur] || 0;
      }
      karsilasma.anaOrduBaslangic = anaBas;
    }
    karsilasma.katilanDostOrdular = katilanlar;
  }
  return karsilasma;
}

/**
 * Kuşatma süresi sıfıra indiğinde gerçekçi otomatik fetih ve kayıp hesabı yapar.
 * - Savunan garnizon en az %35-%70 arası zorunlu kayıp verdirir (Sur seviyesine göre).
 * - Fetheden YZ ordusuna savunanın askerleri ASLA eklenmez.
 * - Fetheden YZ ordusu ele geçirdiği yere 5-10 askerlik garnizonu KENDİ ordusundan bırakır.
 * - Fetih sonrası 1 oyun günü toparlanma beklemesine girer.
 */
export function yzKusatmaSonuclandir(durum, yer, ordu) {
  if (!yer || !ordu) return null;
  yerlesimIstatistikleriniSenkronla(yer);

  const surSeviyesi = yer.binaSeviyeleri?.sur || 0;
  const eskiGarnizon = Math.max(1, yer.garnizon || 0);
  // Zorunlu gerçekçi kayıp oranı: Sur 0 -> %35, Sur 1 -> %46, Sur 2 -> %58, Sur 3 -> %70
  const oranHaritasi = { 0: 0.35, 1: 0.46, 2: 0.58, 3: 0.7 };
  const tabanOran = oranHaritasi[surSeviyesi] ?? 0.35;
  const minKayip = Math.max(1, Math.round(eskiGarnizon * tabanOran));
  const maksKayip = Math.max(minKayip, Math.round(eskiGarnizon * Math.min(0.75, tabanOran + 0.12)));
  const gercekKayip = ordudanAskerDus(ordu, minKayip + Math.round((maksKayip - minKayip) * 0.45));

  yer.kusatmaDurumu = null;
  ordu.kusatmaHedefYerlesimId = null;
  ordu.toparlanmaGunu = 1; // 1 oyun günü toparlanma / dinlenme beklemesi
  ordu.rotaNoktalari = [];
  ordu.hedefNokta = null;

  // Saldıran ordu ağır kayıp verip çöktüyse kuşatma başarısız olur
  if (ordu.askerSayisi < 12) {
    const idx = durum.ordular.indexOf(ordu);
    if (idx !== -1) durum.ordular.splice(idx, 1);
    if (ordu.krallikId !== KARA_ORDU_KRALLIK_ID) {
      durum.yapayZekaYenidenDogus[ordu.krallikId] = 14;
    } else {
      istilaZaferKontrolEt(durum, { afisEkle, bildirimEkle });
    }
    if (yer.krallikId === OYUNCU_KRALLIK_ID) {
      afisEkle(
        durum,
        'fetih',
        `${yer.ad} Kuşatmadan Kurtuldu!`,
        `Garnizonumuz düşman ordusunu püskürttü (${gercekKayip} düşman kaybı).`,
        yer.id
      );
    }
    return { fethedildiMi: false, saldiranKayip: gercekKayip, birakilanGarnizon: 0 };
  }

  // Fetheden YZ ordusu ele geçirdiği yeri tutmak için KENDİ ordusundan 5-10 asker bırakır
  const hedefBirakilan = Math.min(
    Math.max(5, Math.min(10, yer.tur === 'koy' ? 6 : 10)),
    Math.max(0, ordu.askerSayisi - 6)
  );
  const oncekiPiyade = ordu.birlikler?.piyade || 0;
  const oncekiOkcu = ordu.birlikler?.okcu || 0;
  const oncekiSuvari = ordu.birlikler?.suvari || 0;

  const birakilan = ordudanAskerDus(ordu, hedefBirakilan);
  const gP = Math.min(oncekiPiyade - (ordu.birlikler?.piyade || 0), birakilan);
  const gO = Math.min(oncekiOkcu - (ordu.birlikler?.okcu || 0), Math.max(0, birakilan - gP));
  const gS = Math.max(0, birakilan - gP - gO);

  const oyuncuKaybiMi = yer.krallikId === OYUNCU_KRALLIK_ID;
  yer.oncekiKrallikId = yer.krallikId;
  yer.krallikId = ordu.krallikId;
  yer.sadakat = 80;
  yer.vergiMuafiyetGun = 0;
  yer.aktifInsaat = null;
  yer.egitimKuyrugu = [];
  yer.garnizonBirlikleri = {
    piyade: Math.max(0, gP),
    okcu: Math.max(0, gO),
    suvari: Math.max(0, gS),
  };
  yer.birlikSeviyeleri = seviyeDagiliminiSenkronla(yer.garnizonBirlikleri);
  yerlesimIstatistikleriniSenkronla(yer);

  // Mevsim rengiyle arazi önbelleğini yenile
  durum.araziTuvali = araziOnbellegiOlustur(durum.harita, durum.sonAraziMevsimi || 'Bahar');
  catismaEfektiEkle(durum, yer.x, yer.y, 7.5);
  // Fetheden YZ krallığına yeni kale/şehir için Derebeyi ata
  yeniDerebeyiAta(durum, yer, ordu.krallikId, null);

  // Kara Ordu ilk yerleşimini ele geçirdiyse Ortak Cephe'yi anında tetikle
  if (ordu.krallikId === KARA_ORDU_KRALLIK_ID) {
    ortakCepheKontrolEt(durum, { afisEkle, bildirimEkle });
  }

  if (oyuncuKaybiMi) {
    oyuncuOrdusuBonuslariniGuncelle(durum);
    const dusmanAdi = KRALLIK_HARITASI[ordu.krallikId]?.ad || 'düşman';
    afisEkle(
      durum,
      'kayip',
      'Yerleşim Düştü!',
      `${yer.ad} kuşatma sonunda ${dusmanAdi} eline geçti (Düşman kaybı: -${gercekKayip}).`,
      yer.id
    );
    bildirimEkle(
      durum,
      'uyari',
      'Yerleşim Kaybedildi!',
      `${yer.ad}, ${dusmanAdi} sancağı altına geçti (Düşman -${gercekKayip} kayıp verdi).`
    );
  }

  return {
    fethedildiMi: true,
    saldiranKayip: gercekKayip,
    birakilanGarnizon: birakilan,
    kalanSaldiran: ordu.askerSayisi,
    kalanSuvari: oncekiSuvari,
  };
}

export function catismaEfektiEkle(durum, x, y, sure = 6.0) {
  if (!durum.catismaEfektleri) durum.catismaEfektleri = [];
  const mevcut = durum.catismaEfektleri.find((e) => Math.hypot(e.x - x, e.y - y) < 28);
  if (mevcut) {
    mevcut.kalan = Math.max(mevcut.kalan, sure);
    mevcut.sure = Math.max(mevcut.sure, sure);
    return;
  }
  durum.catismaEfektleri.push({ x, y, sure, kalan: sure });
}

function yapayZekaDurumunuHazirla(durum) {
  if (!durum.yapayZekaEkonomileri) durum.yapayZekaEkonomileri = {};
  if (!durum.yapayZekaIliskileri) durum.yapayZekaIliskileri = {};
  if (!durum.haritaTozlari) durum.haritaTozlari = [];
  if (!durum.catismaEfektleri) durum.catismaEfektleri = [];

  const yzKralliklar = Object.keys(KRALLIK_HARITASI).filter(
    (id) => id !== OYUNCU_KRALLIK_ID && id !== KARA_ORDU_KRALLIK_ID
  );

  for (const id of yzKralliklar) {
    if (!durum.yapayZekaEkonomileri[id]) {
      durum.yapayZekaEkonomileri[id] = { altin: 280, erzak: 320, sonAskerGunu: 0 };
    }
  }

  for (let i = 0; i < yzKralliklar.length; i++) {
    for (let j = i + 1; j < yzKralliklar.length; j++) {
      const a = yzKralliklar[i];
      const b = yzKralliklar[j];
      const anahtar = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (!durum.yapayZekaIliskileri[anahtar]) {
        durum.yapayZekaIliskileri[anahtar] = 'Barış';
      }
    }
  }
}

function yzIliskiAnahtari(a, b) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function gerekliGarnizonEsigi(yerlesim) {
  return yerlesim?.tur === 'kale' ? 35 : 15;
}

export function karsilasmaOlusturOrdu(oyuncuOrdusu, dusmanOrdusu, harita = null) {
  if (!oyuncuOrdusu || !dusmanOrdusu) return null;
  // Dost ateşi kilidi: aynı krallığın orduları asla çarpışamaz
  if (oyuncuOrdusu.krallikId === dusmanOrdusu.krallikId) return null;
  const dusmanKrallik = KRALLIK_HARITASI[dusmanOrdusu.krallikId];
  const cx = (oyuncuOrdusu.x + dusmanOrdusu.x) / 2;
  const cy = (oyuncuOrdusu.y + dusmanOrdusu.y) / 2;
  const araziTuru = harita ? araziTuruGetir(harita, cx, cy) : araziTuruGetir(cx, cy);
  return {
    id: `svs_${Date.now()}_${karsilasmaSayaci++}`,
    kusatmaMi: false,
    baslik: `${dusmanKrallik?.ad || 'Düşman'} ile Meydan Muharebesi`,
    araziTuru,
    carpismakonumu: { x: Math.round(cx), y: Math.round(cy) },
    oyuncuKrallikId: oyuncuOrdusu.krallikId,
    dusmanKrallikId: dusmanOrdusu.krallikId,
    oyuncuBirlikleri: { ...oyuncuOrdusu.birlikler },
    dusmanBirlikleri: { ...dusmanOrdusu.birlikler },
    oyuncuBirlikSeviyeleri: seviyeDagiliminiSenkronla(
      oyuncuOrdusu.birlikler,
      oyuncuOrdusu.birlikSeviyeleri
    ),
    dusmanBirlikSeviyeleri: seviyeDagiliminiSenkronla(
      dusmanOrdusu.birlikler,
      dusmanOrdusu.birlikSeviyeleri
    ),
    oyuncuBonuslari: { ...(oyuncuOrdusu.bonuslar || { saldiri: 0, savunma: 0 }) },
    dusmanBonuslari: { ...(dusmanOrdusu.bonuslar || { saldiri: 0, savunma: 0 }) },
    surSavunmaBonusu: 0,
    oyuncuBaslangicMorali: oyuncuOrdusu.moral ?? 100,
    yerlesimId: null,
    yerlesimAdi: null,
    yerlesimTuru: null,
    dusmanOrduId: dusmanOrdusu.id,
  };
}

export const KALE_KAPI_CANLARI = {
  0: 200,
  1: 450,
  2: 750,
  3: 1200,
};

export function karsilasmaOlusturKusatma(oyuncuOrdusu, yerlesim, harita = null) {
  if (!oyuncuOrdusu || !yerlesim) return null;
  // Dost ateşi kilidi: aynı krallığın yerleşimine kuşatma açılamaz
  if (oyuncuOrdusu.krallikId === yerlesim.krallikId) return null;
  yerlesimIstatistikleriniSenkronla(yerlesim);
  const garnizon = yerlesim.garnizonBirlikleri || {
    piyade: yerlesim.garnizon || 0,
    okcu: 0,
    suvari: 0,
  };
  const surSeviyesi = yerlesim.binaSeviyeleri?.sur || 0;
  const surluMu = yerlesim.tur === 'kale' || yerlesim.tur === 'sehir';
  const kapiMaksCani = surluMu
    ? KALE_KAPI_CANLARI[surSeviyesi] ?? 200
    : 160;
  const araziTuru = harita
    ? araziTuruGetir(harita, yerlesim.x, yerlesim.y)
    : araziTuruGetir(yerlesim.x, yerlesim.y);
  return {
    id: `svs_${Date.now()}_${karsilasmaSayaci++}`,
    kusatmaMi: true,
    baslik: surluMu
      ? `${yerlesim.ad} Kuşatması`
      : `${yerlesim.ad} Baskını`,
    araziTuru,
    carpismakonumu: { x: yerlesim.x, y: yerlesim.y },
    oyuncuKrallikId: oyuncuOrdusu.krallikId,
    dusmanKrallikId: yerlesim.krallikId,
    oyuncuBirlikleri: { ...oyuncuOrdusu.birlikler },
    dusmanBirlikleri: { ...garnizon },
    oyuncuBirlikSeviyeleri: seviyeDagiliminiSenkronla(
      oyuncuOrdusu.birlikler,
      oyuncuOrdusu.birlikSeviyeleri
    ),
    dusmanBirlikSeviyeleri: seviyeDagiliminiSenkronla(
      garnizon,
      yerlesim.birlikSeviyeleri
    ),
    oyuncuBonuslari: { ...(oyuncuOrdusu.bonuslar || { saldiri: 0, savunma: 0 }) },
    dusmanBonuslari: { saldiri: 0, savunma: 0 },
    surSeviyesi,
    kapiMaksCani,
    surSavunmaBonusu: yerlesim.savunmaBonusu || 0,
    kaleHasarAzaltma: yerlesim.kaleHasarAzaltma || 0,
    oyuncuBaslangicMorali: oyuncuOrdusu.moral ?? 100,
    yerlesimId: yerlesim.id,
    yerlesimAdi: yerlesim.ad,
    yerlesimTuru: yerlesim.tur,
    dusmanOrduId: null,
  };
}

/**
 * Oyuncunun ana ordusunun verilen yerleşime birlik aktarımı / doğrudan kuşatma için yakınlığını döndürür.
 */
export function orduYerlesimeYakinMi(ordu, yerlesim) {
  if (!ordu || !yerlesim) return false;
  return Math.hypot(ordu.x - yerlesim.x, ordu.y - yerlesim.y) <= ORDU_YAKINLIK_MESAFESI;
}

/**
 * Oyuncunun tüm yerleşimlerindeki Demircilik bonuslarının toplamını ana orduya uygular.
 */
export function oyuncuOrdusuBonuslariniGuncelle(durum) {
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  if (!oyuncuOrdusu) return { saldiri: 0, savunma: 0 };

  let toplamSaldiri = 0;
  let toplamSavunma = 0;
  for (const yer of durum.harita.yerlesimler) {
    if (yer.krallikId !== OYUNCU_KRALLIK_ID) continue;
    yerlesimIstatistikleriniSenkronla(yer);
    toplamSaldiri += yer.demircilikBonusu?.saldiri || 0;
    toplamSavunma += yer.demircilikBonusu?.savunma || 0;
  }

  oyuncuOrdusu.bonuslar = {
    saldiri: toplamSaldiri,
    savunma: toplamSavunma,
  };
  return oyuncuOrdusu.bonuslar;
}

/**
 * Oyuncu krallığının günlük dinamik ekonomi ve birlik özetini hesaplar.
 */
export function ekonomiOzetiHesapla(durum) {
  const oyuncuYerlesimleri = durum.harita.yerlesimler.filter(
    (y) => y.krallikId === OYUNCU_KRALLIK_ID
  );
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  const kisilik = kisilikVerisiAl(durum.oyuncuKisilik);
  const mevsimAdi = tarihBilgisiAl(durum.toplamGun || 1).mevsim;
  const mevsimEtkisi = MEVSIM_ETKILERI[mevsimAdi] || MEVSIM_ETKILERI.Bahar;

  let brutAltinGeliri = 0;
  let yerlesimErzakUretimi = 0;
  let garnizonToplami = 0;
  let toplamGarnizonAltinGideri = 0;
  let toplamGarnizonErzakTuketimi = 0;
  let haydutKaybi = 0;

  for (const yer of oyuncuYerlesimleri) {
    yerlesimIstatistikleriniSenkronla(yer);
    if (!((yer.vergiMuafiyetGun || 0) > 0)) {
      let vergi = yer.gunlukAltin;
      if (koyHaydutEtkisindeMi(yer, durum.haydutKamplari)) {
        const kesinti = Math.round(vergi * HAYDUT_KOY_VERGI_CEZASI);
        vergi -= kesinti;
        haydutKaybi += kesinti;
      }
      brutAltinGeliri += vergi;
    }
    yerlesimErzakUretimi += yer.gunlukErzak;
    garnizonToplami += yer.garnizon;

    const garnizonBakim = birlikBakimiHesapla(yer.garnizonBirlikleri, true);
    toplamGarnizonAltinGideri += garnizonBakim.altinGideri;
    toplamGarnizonErzakTuketimi += garnizonBakim.erzakTuketimi;
  }

  // Stratejik Altın Madeni geliri (+25/gün)
  const madenGeliri = (durum.harita?.madenler || []).reduce((top, m) => {
    if (m.krallikId === OYUNCU_KRALLIK_ID && m.tur === 'altin') {
      return top + (MADEN_TIPLERI.altin?.gunlukAltin || 25);
    }
    return top;
  }, 0);
  brutAltinGeliri += madenGeliri;

  // Ekonomist Kademe 1: Verimli Vergi (+%15 vergi & maden geliri)
  const verimliVergiBonusu = yetenekAcikMi(durum.acikYetenekler, 'verimli_vergi')
    ? Math.round(brutAltinGeliri * 0.15)
    : 0;
  brutAltinGeliri += verimliVergiBonusu;

  // Kurnaz kişilik ticaret bonusu (+%20)
  const ticaretBonusu =
    kisilik.ticaretCarpani > 1
      ? Math.round(brutAltinGeliri * (kisilik.ticaretCarpani - 1) * 0.5)
      : 0;
  brutAltinGeliri += ticaretBonusu;

  const orduBirlikleri = oyuncuOrdusu?.birlikler || { piyade: 0, okcu: 0, suvari: 0 };
  const orduAskerSayisi = birlikToplamiHesapla(orduBirlikleri);
  if (oyuncuOrdusu) {
    oyuncuOrdusu.askerSayisi = orduAskerSayisi;
  }

  const orduBakim = birlikBakimiHesapla(orduBirlikleri, false);

  // Ekonomist Kademe 3: Lojistik Dehası (-%20 maaş & erzak tüketimi, kış hız cezası yarıya iner)
  const lojistikYetenekCarpani = yetenekAcikMi(durum.acikYetenekler, 'lojistik_dehasi')
    ? 0.8
    : 1.0;
  const altinGideri = Math.round(
    (orduBakim.altinGideri + toplamGarnizonAltinGideri) * lojistikYetenekCarpani
  );
  const hamErzakTuketimi = orduBakim.erzakTuketimi + toplamGarnizonErzakTuketimi;
  const orduErzakTuketimi = Math.round(
    hamErzakTuketimi * mevsimEtkisi.erzakTuketimCarpani * lojistikYetenekCarpani
  );
  const etkinMevsimHareket =
    mevsimAdi === 'Kış' && lojistikYetenekCarpani < 1 ? 0.9 : mevsimEtkisi.hareketCarpani;

  const hanedanTicaretGeliri = durum.hanedanDurumu?.evliMi
    ? HANEDAN_TICARET_ALTIN
    : 0;
  brutAltinGeliri += hanedanTicaretGeliri;

  const netAltin = brutAltinGeliri - altinGideri;
  const netErzak = yerlesimErzakUretimi - orduErzakTuketimi;
  const askerIndirimi = askerMaliyetIndirimiHesapla(
    durum.harita?.madenler,
    OYUNCU_KRALLIK_ID
  );

  return {
    brutAltinGeliri,
    madenGeliri,
    ticaretBonusu,
    haydutKaybi,
    hanedanTicaretGeliri,
    altinGideri,
    netAltin,
    gunlukAltinGeliri: netAltin,
    yerlesimErzakUretimi,
    orduErzakTuketimi,
    netErzak,
    mevsim: mevsimAdi,
    mevsimHareketCarpani: etkinMevsimHareket,
    mevsimErzakCarpani: mevsimEtkisi.erzakTuketimCarpani,
    askerIndirimi,
    lojistikCarpani: orduBakim.lojistikCarpani || 1.0,
    garnizonToplami,
    orduAskerSayisi,
    orduBirlikleri: { ...orduBirlikleri },
    toplamAsker: garnizonToplami + orduAskerSayisi,
  };
}

function ordulariGuncelle(durum, etkinDt) {
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);

  // Takip edilen düşman ordusu hareket ettikçe rotayı sık güncelle
  if (oyuncuOrdusu?.takipEdilenOrduId) {
    const hedefOrdu = durum.ordular.find(
      (o) =>
        o.id === oyuncuOrdusu.takipEdilenOrduId &&
        !o.oyuncuOrdusuMu &&
        o.askerSayisi > 0
    );
    if (!hedefOrdu) {
      oyuncuOrdusu.takipEdilenOrduId = null;
      oyuncuOrdusu.saldiriHedefiOrduId = null;
    } else {
      const aradakiMesafe = Math.hypot(
        hedefOrdu.x - oyuncuOrdusu.x,
        hedefOrdu.y - oyuncuOrdusu.y
      );
      oyuncuOrdusu.takipSayaci = (oyuncuOrdusu.takipSayaci || 0) - etkinDt;
      if (aradakiMesafe <= 130) {
        // Son yaklaşmada kıyı ötelemesine takılmadan doğrudan hedef ordunun koordinatına kilitlen
        oyuncuOrdusu.rotaNoktalari = [{ x: hedefOrdu.x, y: hedefOrdu.y }];
        oyuncuOrdusu.hedefNokta = { x: hedefOrdu.x, y: hedefOrdu.y };
      } else if (oyuncuOrdusu.takipSayaci <= 0 || !oyuncuOrdusu.rotaNoktalari?.length) {
        oyuncuOrdusu.takipSayaci = 0.2;
        const rota = karaYoluBul(
          durum.harita,
          { x: oyuncuOrdusu.x, y: oyuncuOrdusu.y },
          { x: hedefOrdu.x, y: hedefOrdu.y }
        );
        if (rota.length > 0) {
          rota[rota.length - 1] = { x: hedefOrdu.x, y: hedefOrdu.y };
        }
        oyuncuOrdusu.rotaNoktalari = rota;
        oyuncuOrdusu.hedefNokta = rota[rota.length - 1] || {
          x: hedefOrdu.x,
          y: hedefOrdu.y,
        };
      }
    }
  }

  const mevsimAdi = tarihBilgisiAl(durum.toplamGun || 1).mevsim;
  const hamMevsimHiz =
    (MEVSIM_ETKILERI[mevsimAdi] || MEVSIM_ETKILERI.Bahar).hareketCarpani;
  const mevsimHareketCarpani =
    mevsimAdi === 'Kış' && yetenekAcikMi(durum.acikYetenekler, 'lojistik_dehasi')
      ? 0.9
      : hamMevsimHiz;
  durum.mevsimHareketCarpani = mevsimHareketCarpani;

  for (const ordu of durum.ordular) {
    if (!ordu.rotaNoktalari || ordu.rotaNoktalari.length === 0) continue;

    // Düşman ordusunu kovalayan oyuncu ordusuna hafif yakalama ivmesi (+%15)
    const takipCarpani =
      ordu.oyuncuOrdusuMu && ordu.takipEdilenOrduId ? 1.15 : 1.0;
    let kalanHareket = ordu.hiz * takipCarpani * mevsimHareketCarpani * etkinDt;
    while (kalanHareket > 0 && ordu.rotaNoktalari.length > 0) {
      const hedef = ordu.rotaNoktalari[0];
      const dx = hedef.x - ordu.x;
      const dy = hedef.y - ordu.y;
      const uzaklik = Math.hypot(dx, dy);

      if (uzaklik <= kalanHareket) {
        ordu.x = hedef.x;
        ordu.y = hedef.y;
        kalanHareket -= uzaklik;
        ordu.rotaNoktalari.shift();
      } else {
        ordu.yonX = dx / uzaklik;
        ordu.yonY = dy / uzaklik;
        ordu.x += ordu.yonX * kalanHareket;
        ordu.y += ordu.yonY * kalanHareket;
        kalanHareket = 0;
      }
    }

    // Hareket eden ordunun arkasında hafif toz parçacığı
    ordu.tozSayaci = (ordu.tozSayaci || 0) - etkinDt;
    if (ordu.tozSayaci <= 0 && durum.haritaTozlari && durum.haritaTozlari.length < 110) {
      ordu.tozSayaci = 0.24 + Math.random() * 0.14;
      durum.haritaTozlari.push({
        x: ordu.x - (ordu.yonX || 0) * 12 + (Math.random() - 0.5) * 8,
        y: ordu.y - (ordu.yonY || 0) * 12 + 8 + (Math.random() - 0.5) * 5,
        r: 2.5 + Math.random() * 2.5,
        omur: 1.0,
        maksOmur: 1.0,
      });
    }

    if (ordu.rotaNoktalari.length === 0) {
      ordu.hedefNokta = null;
    }
  }
}

function yapayZekaOrdulariniGuncelle(durum, etkinDt) {
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  const ortakCepheAktif =
    Boolean(durum.istilaDurumu?.ortakCepheKurulduMu) && istilaAktifMi(durum);

  for (const ordu of durum.ordular) {
    if (
      ordu.oyuncuOrdusuMu ||
      ordu.beyOrdusuMu ||
      ordu.krallikId === KARA_ORDU_KRALLIK_ID
    ) {
      continue;
    }
    // Aktif kuşatma veya fetih sonrası toparlanma beklerken hareket etme
    if (ordu.kusatmaHedefYerlesimId || (ordu.toparlanmaGunu || 0) > 0) {
      ordu.rotaNoktalari = [];
      ordu.hedefNokta = null;
      continue;
    }

    const dipStatu = durum.diplomasiDurumu?.[ordu.krallikId]?.statu || 'Tarafsız';
    const esKralligiMi =
      Boolean(durum.hanedanDurumu?.evliMi) &&
      durum.hanedanDurumu.esKrallikId === ordu.krallikId;
    const koalisyonMu = Boolean(durum.koalisyonAktifMi) && !esKralligiMi;

    // Eş krallığı oyuncuya asla saldırmaz
    if (!esKralligiMi &&
      (dipStatu === 'Savaşta' || koalisyonMu) &&
      oyuncuOrdusu &&
      oyuncuOrdusu.askerSayisi > 0 &&
      !(oyuncuOrdusu.dokunulmazlikSuresi > 0)
    ) {
      const mes = Math.hypot(oyuncuOrdusu.x - ordu.x, oyuncuOrdusu.y - ordu.y);
      const algilamaMesafesi = koalisyonMu ? 260 : 175;
      if (mes <= algilamaMesafesi && ordu.askerSayisi >= oyuncuOrdusu.askerSayisi * 0.55) {
        ordu.takipSayaci = (ordu.takipSayaci || 0) - etkinDt;
        if (ordu.takipSayaci <= 0) {
          ordu.takipSayaci = 0.65;
          const rota = karaYoluBul(
            durum.harita,
            { x: ordu.x, y: ordu.y },
            { x: oyuncuOrdusu.x, y: oyuncuOrdusu.y }
          );
          ordu.rotaNoktalari = rota;
          ordu.hedefNokta = rota[rota.length - 1] || null;
        }
        continue;
      }
    }

    if (ordu.rotaNoktalari && ordu.rotaNoktalari.length > 0) continue;

    ordu.beklemeSuresi -= etkinDt;
    if (ordu.beklemeSuresi > 0) continue;

    // 1.5) Ortak Cephe aktifse YZ orduları öncelikle Kara Ordu işgal bölgelerine ve tümenlerine yönelir
    if (ortakCepheAktif && ordu.askerSayisi >= 38) {
      const karaYerlesimler = durum.harita.yerlesimler
        .filter((y) => y.krallikId === KARA_ORDU_KRALLIK_ID && !y.kusatmaDurumu)
        .sort(
          (a, b) =>
            Math.hypot(a.x - ordu.x, a.y - ordu.y) -
            Math.hypot(b.x - ordu.x, b.y - ordu.y)
        );
      if (karaYerlesimler.length > 0) {
        const hedefYer = karaYerlesimler[0];
        const rota = karaYoluBul(
          durum.harita,
          { x: ordu.x, y: ordu.y },
          { x: hedefYer.x + 26, y: hedefYer.y - 6 }
        );
        ordu.rotaNoktalari = rota;
        ordu.hedefNokta = rota[rota.length - 1] || null;
        ordu.hedefYerlesimId = hedefYer.id;
        ordu.beklemeSuresi = 1.2;
        continue;
      }

      const karaOrdular = durum.ordular
        .filter((k) => k.krallikId === KARA_ORDU_KRALLIK_ID && k.askerSayisi > 0)
        .sort(
          (a, b) =>
            Math.hypot(a.x - ordu.x, a.y - ordu.y) -
            Math.hypot(b.x - ordu.x, b.y - ordu.y)
        );
      if (karaOrdular.length > 0 && ordu.askerSayisi >= karaOrdular[0].askerSayisi * 0.55) {
        const hedefKara = karaOrdular[0];
        const rota = karaYoluBul(
          durum.harita,
          { x: ordu.x, y: ordu.y },
          { x: hedefKara.x, y: hedefKara.y }
        );
        ordu.rotaNoktalari = rota;
        ordu.hedefNokta = rota[rota.length - 1] || null;
        ordu.beklemeSuresi = 1.4;
        continue;
      }
    }

    // 2) Savaşta veya koalisyondaysa oyuncunun savunmasız (garnizonu az) yerleşimine saldır
    if (!esKralligiMi && (dipStatu === 'Savaşta' || koalisyonMu) && ordu.askerSayisi >= 42) {
      const savunmasizlar = durum.harita.yerlesimler
        .filter((y) => y.krallikId === OYUNCU_KRALLIK_ID)
        .filter((y) => koalisyonMu || ordu.askerSayisi >= y.garnizon * 1.15)
        .sort((a, b) => {
          const skorA = a.garnizon * 4 + Math.hypot(a.x - ordu.x, a.y - ordu.y) * 0.35;
          const skorB = b.garnizon * 4 + Math.hypot(b.x - ordu.x, b.y - ordu.y) * 0.35;
          return skorA - skorB;
        });

      if (savunmasizlar.length > 0) {
        const hedefYer = savunmasizlar[0];
        const rota = karaYoluBul(
          durum.harita,
          { x: ordu.x, y: ordu.y },
          { x: hedefYer.x + 28, y: hedefYer.y - 6 }
        );
        ordu.rotaNoktalari = rota;
        ordu.hedefNokta = rota[rota.length - 1] || null;
        ordu.hedefYerlesimId = hedefYer.id;
        ordu.beklemeSuresi = koalisyonMu ? 1.4 : 2.2 + Math.random() * 1.5;
        continue;
      }
    }

    // 3) Koalisyon yoksa savaşta olduğu başka bir YZ krallığının yerleşimine ilerle
    if (!koalisyonMu && durum.yapayZekaIliskileri) {
      const dusmanYZler = Object.keys(KRALLIK_HARITASI).filter((id) => {
        if (
          id === OYUNCU_KRALLIK_ID ||
          id === KARA_ORDU_KRALLIK_ID ||
          id === ordu.krallikId
        ) {
          return false;
        }
        return durum.yapayZekaIliskileri[yzIliskiAnahtari(ordu.krallikId, id)] === 'Savaşta';
      });
      if (dusmanYZler.length > 0 && ordu.askerSayisi >= 55 && Math.random() < 0.6) {
        const hedefler = durum.harita.yerlesimler.filter((y) =>
          dusmanYZler.includes(y.krallikId)
        );
        if (hedefler.length > 0) {
          hedefler.sort(
            (a, b) =>
              Math.hypot(a.x - ordu.x, a.y - ordu.y) -
              Math.hypot(b.x - ordu.x, b.y - ordu.y)
          );
          const hedefYer = hedefler[0];
          const rota = karaYoluBul(
            durum.harita,
            { x: ordu.x, y: ordu.y },
            { x: hedefYer.x + 30, y: hedefYer.y - 6 }
          );
          ordu.rotaNoktalari = rota;
          ordu.hedefNokta = rota[rota.length - 1] || null;
          ordu.hedefYerlesimId = hedefYer.id;
          ordu.beklemeSuresi = 2.0 + Math.random() * 2.0;
          continue;
        }
      }
    }

    // 4) Normal kendi topraklarında devriye
    const kendiYerlesimleri = durum.harita.yerlesimler.filter(
      (y) => y.krallikId === ordu.krallikId
    );
    if (kendiYerlesimleri.length === 0) continue;

    const adaylar = kendiYerlesimleri.filter((y) => {
      const m = Math.hypot(y.x - ordu.x, y.y - ordu.y);
      return y.id !== ordu.hedefYerlesimId && m > 36;
    });
    const havuz = adaylar.length > 0 ? adaylar : kendiYerlesimleri;
    const secilen = havuz[Math.floor(Math.random() * havuz.length)];

    const hedefX = secilen.x + (secilen.tur === 'kale' ? 42 : 34);
    const hedefY = secilen.y - 10;
    const rota = karaYoluBul(durum.harita, { x: ordu.x, y: ordu.y }, { x: hedefX, y: hedefY });
    ordu.rotaNoktalari = rota;
    ordu.hedefNokta = rota[rota.length - 1] || null;
    ordu.hedefYerlesimId = secilen.id;
    ordu.beklemeSuresi = 2.0 + Math.random() * 2.5;
  }
}

export function yikilanKralliklariKontrolEt(durum) {
  if (!durum.yikilanKralliklar) durum.yikilanKralliklar = {};
  if (!durum.bekleyenKronikOlaylari) durum.bekleyenKronikOlaylari = [];

  const yzKralliklar = Object.keys(KRALLIK_HARITASI).filter(
    (id) => id !== OYUNCU_KRALLIK_ID && id !== KARA_ORDU_KRALLIK_ID
  );
  const yeniYikilanlar = [];

  for (const id of yzKralliklar) {
    if (durum.yikilanKralliklar[id]) continue;
    const yerlesimVarMi = durum.harita.yerlesimler.some((y) => y.krallikId === id);
    if (yerlesimVarMi) continue;

    const krallik = KRALLIK_HARITASI[id];
    const yil = Math.floor(Math.max(0, (durum.toplamGun || 1) - 1) / 60) + 1;
    durum.yikilanKralliklar[id] = {
      krallikId: id,
      ad: krallik?.ad || id,
      yil,
      gun: durum.toplamGun || 1,
    };

    // Haritada kalan son başıboş orduları dağıt / sil
    durum.ordular = durum.ordular.filter((o) => o.krallikId !== id);
    if (durum.yapayZekaYenidenDogus) {
      delete durum.yapayZekaYenidenDogus[id];
    }

    afisEkle(
      durum,
      'koalisyon',
      `${krallik?.ad || id} Tarihe Karıştı!`,
      `${yil}. Yıl itibarıyla son toprağını kaybeden krallığın sancağı indirildi ve orduları dağıldı.`
    );
    bildirimEkle(
      durum,
      'uyari',
      'Krallık Çöktü!',
      `${krallik?.ad || id} son yerleşimini kaybetti ve tarihe karıştı.`
    );
    durum.bekleyenKronikOlaylari.push({
      kategori: 'krallik_yikildi',
      baslik: `${krallik?.ad || id} Tarihe Karıştı`,
      detayMetni: `${krallik?.ad || id}, ${yil}. Yıl itibarıyla son kalesini kaybederek dağıldı. Haritadaki kalan birlikleri teslim oldu ve sancağı indirildi.`,
    });
    yeniYikilanlar.push(id);
  }

  return yeniYikilanlar;
}

export function koalisyonKontrolEt(durum) {
  if (durum.koalisyonAktifMi) return;
  // Kara Ordu istilası ve Ortak Cephe sürerken oyuncuya karşı yeni koalisyon kurulmaz
  if (durum.istilaDurumu?.ortakCepheKurulduMu && istilaAktifMi(durum)) return;
  const tum = durum.harita.yerlesimler;
  if (tum.length === 0) return;
  const oyuncuSayisi = tum.filter((y) => y.krallikId === OYUNCU_KRALLIK_ID).length;
  // Diplomat Kademe 3: Büyük İttifak koalisyon eşiğini %40'tan %55'e çıkarır
  const koalisyonEsigi = yetenekAcikMi(durum.acikYetenekler, 'buyuk_ittifak')
    ? 0.55
    : 0.4;
  if (oyuncuSayisi / tum.length < koalisyonEsigi) return;

  durum.koalisyonAktifMi = true;

  // Tüm YZ krallıkları kendi aralarındaki savaşları durdurup oyuncuya karşı birleşir
  for (const anahtar of Object.keys(durum.yapayZekaIliskileri || {})) {
    durum.yapayZekaIliskileri[anahtar] = 'Barış';
  }
  const kalanYZler = Object.keys(KRALLIK_HARITASI).filter((id) => {
    if (id === OYUNCU_KRALLIK_ID || id === KARA_ORDU_KRALLIK_ID) return false;
    if (durum.hanedanDurumu?.evliMi && durum.hanedanDurumu.esKrallikId === id) {
      return false;
    }
    return tum.some((y) => y.krallikId === id);
  });

  for (const id of kalanYZler) {
    if (durum.diplomasiDurumu?.[id]) {
      durum.diplomasiDurumu[id].statu = 'Savaşta';
      durum.diplomasiDurumu[id].iliski = Math.max(-100, durum.diplomasiDurumu[id].iliski - 40);
      durum.diplomasiDurumu[id].mesajlar?.push({
        id: `msg_koa_${Date.now()}_${id}`,
        gonderen: 'kral',
        metin:
          'Yükselişin tüm diyarı tehdit ediyor! Kalan tahtlar aralarındaki husumeti unuttu; sana karşı Büyük Koalisyon kurduk!',
        tarih: `${durum.toplamGun}. Gün`,
        kaynak: null,
        etkiler: null,
      });
    }
    const yzOrdu = durum.ordular.find((o) => o.krallikId === id);
    if (yzOrdu) {
      yzOrdu.beklemeSuresi = 0;
      yzOrdu.rotaNoktalari = [];
    }
  }

  afisEkle(
    durum,
    'koalisyon',
    'Koalisyon Kuruldu!',
    'Kalan tüm krallıklar aralarındaki savaşı durdurup sana karşı birleşti.'
  );
  bildirimEkle(
    durum,
    'uyari',
    'Büyük Tehdit: Koalisyon!',
    'Yerleşimlerin %40’ını ele geçirdin; tüm rakipler koordineli saldırı başlatıyor.'
  );
}

function yapayZekaGunlukEkonomiVeAskerBasimi(durum) {
  yapayZekaDurumunuHazirla(durum);
  yzGunlukEkonomiVeInsaatIlerlet(durum);

  const yzKralliklar = Object.keys(KRALLIK_HARITASI).filter(
    (id) =>
      id !== OYUNCU_KRALLIK_ID &&
      id !== KARA_ORDU_KRALLIK_ID &&
      !durum.yikilanKralliklar?.[id]
  );

  for (const krallikId of yzKralliklar) {
    const yerlesimler = durum.harita.yerlesimler.filter((y) => y.krallikId === krallikId);
    if (yerlesimler.length === 0) continue;

    const eko = durum.yapayZekaEkonomileri[krallikId];
    const ordu = durum.ordular.find((o) => o.krallikId === krallikId);
    const kale = yerlesimler.find((y) => y.tur === 'kale') || yerlesimler[0];
    const kaleTavan = kale.tur === 'kale' ? 165 : 75;
    const orduTavan = durum.koalisyonAktifMi ? 210 : 165;

    // Düzenli olarak Piyade, Okçu ve Süvari basımı (inşaat bütçesini tüketmeden)
    if (eko.altin >= 175 && durum.toplamGun - (eko.sonAskerGunu || 0) >= 3) {
      eko.altin -= 65;
      eko.sonAskerGunu = durum.toplamGun;
      const yeniP = 3;
      const yeniO = 2;
      const yeniS = 1;

      if (ordu && ordu.askerSayisi < orduTavan) {
        if (!ordu.birlikler) ordu.birlikler = { piyade: 0, okcu: 0, suvari: 0 };
        ordu.birlikler.piyade += yeniP;
        ordu.birlikler.okcu += yeniO;
        ordu.birlikler.suvari += yeniS;
        ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
      } else if (kale.garnizon < kaleTavan) {
        if (!kale.garnizonBirlikleri) {
          kale.garnizonBirlikleri = { piyade: 0, okcu: 0, suvari: 0 };
        }
        kale.garnizonBirlikleri.piyade += yeniP;
        kale.garnizonBirlikleri.okcu += yeniO;
        kale.garnizonBirlikleri.suvari += yeniS;
        yerlesimIstatistikleriniSenkronla(kale);
      }
    }
  }

  // Koalisyon veya Ortak Cephe yoksa her 5 günde bir iki YZ krallık arasında sınır savaşı kıvılcımı
  const ortakCepheAktif =
    Boolean(durum.istilaDurumu?.ortakCepheKurulduMu) && istilaAktifMi(durum);
  if (
    !durum.koalisyonAktifMi &&
    !ortakCepheAktif &&
    durum.toplamGun >= 4 &&
    durum.toplamGun % 5 === 0
  ) {
    const canliYZ = yzKralliklar.filter((id) =>
      durum.harita.yerlesimler.some((y) => y.krallikId === id)
    );
    if (canliYZ.length >= 2) {
      const a = canliYZ[Math.floor(Math.random() * canliYZ.length)];
      const digerleri = canliYZ.filter((id) => id !== a);
      const b = digerleri[Math.floor(Math.random() * digerleri.length)];
      const anahtar = yzIliskiAnahtari(a, b);
      if (durum.yapayZekaIliskileri[anahtar] !== 'Savaşta') {
        durum.yapayZekaIliskileri[anahtar] = 'Savaşta';
        bildirimEkle(
          durum,
          'egitim',
          'Diyarda Yeni Çatışma',
          `${KRALLIK_HARITASI[a]?.ad} ile ${KRALLIK_HARITASI[b]?.ad} arasında savaş çıktı.`
        );
      }
    }
  }
}

function sadakatVeIsyanlariGuncelle(durum) {
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  let haritaDegisti = false;

  for (const yer of durum.harita.yerlesimler) {
    if (yer.krallikId !== OYUNCU_KRALLIK_ID) continue;

    if ((yer.vergiMuafiyetGun || 0) > 0) {
      yer.vergiMuafiyetGun = Math.max(0, yer.vergiMuafiyetGun - 1);
    }

    const mevcutSadakat = typeof yer.sadakat === 'number' ? yer.sadakat : 100;
    const orduYakin = orduYerlesimeYakinMi(oyuncuOrdusu, yer) ? 25 : 0;
    const etkinGarnizon = (yer.garnizon || 0) + orduYakin;
    const esik = gerekliGarnizonEsigi(yer);

    if (etkinGarnizon >= esik) {
      if (mevcutSadakat < 100) {
        const kisilikBonus = kisilikVerisiAl(durum.oyuncuKisilik).sadakatBonusu || 0;
        const adilYonetimBonus = yetenekAcikMi(durum.acikYetenekler, 'adil_yonetim')
          ? 4
          : 0;
        yer.sadakat = Math.min(100, mevcutSadakat + 6 + kisilikBonus + adilYonetimBonus);
      }
      continue;
    }

    // Yetersiz garnizon: sadakat düşer
    const dusus = durum.kaynaklar.erzak <= 0 || durum.koalisyonAktifMi ? 12 : 9;
    yer.sadakat = Math.max(0, mevcutSadakat - dusus);

    if (yer.sadakat <= 0) {
      const yeniSahipId =
        yer.oncekiKrallikId && yer.oncekiKrallikId !== OYUNCU_KRALLIK_ID
          ? yer.oncekiKrallikId
          : 'kizil_sancak';
      const eskiAd = KRALLIK_HARITASI[yeniSahipId]?.ad || 'Eski Krallık';

      yer.krallikId = yeniSahipId;
      yer.sadakat = 85;
      yer.vergiMuafiyetGun = 0;
      yer.aktifInsaat = null;
      yer.egitimKuyrugu = [];
      yer.garnizonBirlikleri =
        yer.tur === 'kale'
          ? { piyade: 30, okcu: 14, suvari: 6 }
          : { piyade: 16, okcu: 6, suvari: 0 };
      yerlesimIstatistikleriniSenkronla(yer);
      catismaEfektiEkle(durum, yer.x, yer.y, 8.0);
      haritaDegisti = true;

      afisEkle(
        durum,
        'isyan',
        'İsyan Çıktı!',
        `${yer.ad} düşük sadakat nedeniyle isyan edip ${eskiAd} sancağına döndü.`
      );
      bildirimEkle(
        durum,
        'uyari',
        `${yer.ad} İsyan Etti!`,
        `Garnizon yetersiz kaldığı için yerleşim ${eskiAd} kontrolüne geçti.`
      );
    }
  }

  if (haritaDegisti) {
    oyuncuOrdusuBonuslariniGuncelle(durum);
    durum.araziTuvali = araziOnbellegiOlustur(durum.harita);
  }
}

function firarCezasiniUygula(durum) {
  const erzakBitti = durum.kaynaklar.erzak <= 0;
  const hazineEksi = durum.kaynaklar.altin < 0;
  if (!erzakBitti && !hazineEksi) return;

  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  if (!oyuncuOrdusu || oyuncuOrdusu.askerSayisi <= 0) return;

  const oran = erzakBitti && hazineEksi ? 0.1 : 0.06;
  const toplamFirar = Math.max(
    2,
    Math.min(18, Math.round(oyuncuOrdusu.askerSayisi * oran))
  );
  let kalan = toplamFirar;
  for (const tur of ['piyade', 'okcu', 'suvari']) {
    if (kalan <= 0) break;
    const mevcut = oyuncuOrdusu.birlikler[tur] || 0;
    const giden = Math.min(mevcut, kalan);
    oyuncuOrdusu.birlikler[tur] = mevcut - giden;
    kalan -= giden;
  }
  const gercekFirar = toplamFirar - kalan;
  oyuncuOrdusu.askerSayisi = birlikToplamiHesapla(oyuncuOrdusu.birlikler);
  oyuncuOrdusu.moral = Math.max(
    25,
    (oyuncuOrdusu.moral ?? 100) - (erzakBitti && hazineEksi ? 14 : 9)
  );

  if (gercekFirar > 0) {
    const sebep =
      erzakBitti && hazineEksi
        ? 'Erzak tükendi ve hazine eksiye düştü'
        : erzakBitti
        ? 'Erzak tükendi'
        : 'Hazine eksiye düştü';
    bildirimEkle(
      durum,
      'uyari',
      'Orduda Firar!',
      `${sebep}! ${gercekFirar} asker firar etti, moral %${oyuncuOrdusu.moral}.`
    );
  }
}

function insaatVeEgitimleriIlerlet(durum) {
  const demirIndirimi = askerMaliyetIndirimiHesapla(
    durum.harita?.madenler,
    OYUNCU_KRALLIK_ID
  );

  for (const yer of durum.harita.yerlesimler) {
    if (yer.krallikId !== OYUNCU_KRALLIK_ID) continue;

    // 1) Aktif inşaatı ilerlet
    if (yer.aktifInsaat) {
      yer.aktifInsaat.kalanGun -= 1;
      if (yer.aktifInsaat.kalanGun <= 0) {
        const { binaId, hedefSeviye } = yer.aktifInsaat;
        yer.binaSeviyeleri[binaId] = hedefSeviye;
        yer.aktifInsaat = null;
        yerlesimIstatistikleriniSenkronla(yer);
        oyuncuOrdusuBonuslariniGuncelle(durum);

        const binaAdi = BINA_TANIMLARI[binaId]?.ad || 'Bina';
        altinVeInsaatSesiCal();
        hukumdarTecrubeEkle(durum, XP_ODULLERI.binaTamamlama, bildirimEkle);
        bildirimEkle(
          durum,
          'insaat',
          'İnşaat Tamamlandı',
          `${yer.ad}: ${binaAdi} Seviye ${hedefSeviye} tamamlandı (+${XP_ODULLERI.binaTamamlama} XP).`
        );
      }
    }

    // 2) Kışla eğitim kuyruğunun ilk emrini ilerlet
    if (yer.egitimKuyrugu && yer.egitimKuyrugu.length > 0) {
      const emir = yer.egitimKuyrugu[0];
      emir.kalanGun -= 1;
      if (emir.kalanGun <= 0) {
        yer.egitimKuyrugu.shift();
        yerlesimIstatistikleriniSenkronla(yer);
        const bosKapasite = Math.max(0, yer.maksGarnizon - yer.garnizon);
        const eklenen = Math.min(emir.adet, bosKapasite);

        if (!yer.garnizonBirlikleri) {
          yer.garnizonBirlikleri = { piyade: 0, okcu: 0, suvari: 0 };
        }
        yer.garnizonBirlikleri[emir.birlikTuru] =
          (yer.garnizonBirlikleri[emir.birlikTuru] || 0) + eklenen;
        yer.birlikSeviyeleri = seviyeDagiliminiSenkronla(
          yer.garnizonBirlikleri,
          yer.birlikSeviyeleri
        );
        yerlesimIstatistikleriniSenkronla(yer);

        const birlikAdi = BIRLIK_TANIMLARI[emir.birlikTuru]?.ad || 'Birlik';
        if (eklenen > 0) {
          if (durum.seferIstatistikleri) {
            durum.seferIstatistikleri.yetistirilenAsker =
              (durum.seferIstatistikleri.yetistirilenAsker || 0) + eklenen;
          }
          altinVeInsaatSesiCal();
          bildirimEkle(
            durum,
            'egitim',
            'Birlik Eğitimi Tamamlandı',
            `${yer.ad}: +${eklenen} ${birlikAdi} garnizona katıldı.`
          );
        }
      }
    }

    // 3) Garnizonda pasif talim ve otomatik seviye (rütbe) yükselmesi
    const kislaSeviyesi = yer.binaSeviyeleri?.kisla || 0;
    const gunlukTalim = KISLA_GUNLUK_TALIM_ORANI[kislaSeviyesi] || 0;
    yer.birlikSeviyeleri = seviyeDagiliminiSenkronla(
      yer.garnizonBirlikleri,
      yer.birlikSeviyeleri
    );
    const terfiAdayiVarMi = ['piyade', 'okcu', 'suvari'].some(
      (t) =>
        (yer.birlikSeviyeleri[t][1] || 0) > 0 ||
        (yer.birlikSeviyeleri[t][2] || 0) > 0
    );
    if (gunlukTalim > 0 && terfiAdayiVarMi) {
      yer.talimPuani = (yer.talimPuani || 0) + gunlukTalim;
      if (yer.talimPuani >= 100) {
        yer.talimPuani -= 100;
        const { guncelSeviyeler, rapor } = garnizonOtomatikTerfiEt(
          yer.garnizonBirlikleri,
          yer.birlikSeviyeleri,
          3
        );
        yer.birlikSeviyeleri = guncelSeviyeler;
        if (rapor.length > 0) {
          const ozet = rapor
            .map((r) => `${r.adet} ${BIRLIK_TANIMLARI[r.tur]?.ad} (Sv.${r.yeniSeviye})`)
            .join(', ');
          bildirimEkle(
            durum,
            'egitim',
            'Garnizon Talimi Tamamlandı!',
            `${yer.ad}: ${ozet} rütbe atladı.`
          );
        }
      }
    }

    // 4) Otomatik garnizon asker basma (güvenlik payı: 100 altın + yeterli Gönüllü)
    const oto = yer.otomatikTakviye;
    const mevcutGonullu = yer.gonulluHavuzu ?? (MAKS_GONULLU_HAVUZU[yer.tur] || 15);
    if (
      oto?.aktif &&
      kislaSeviyesi > 0 &&
      mevcutGonullu >= 1 &&
      (!yer.egitimKuyrugu || yer.egitimKuyrugu.length === 0) &&
      yer.garnizon < (oto.minAsker || 20) &&
      yer.garnizon < yer.maksGarnizon
    ) {
      const eksik = Math.min(
        (oto.minAsker || 20) - yer.garnizon,
        yer.maksGarnizon - yer.garnizon
      );
      const siparisAdet = Math.min(5, mevcutGonullu, Math.max(1, eksik));
      let birlikTuru = 'piyade';
      if (oto.dagilim === 'okcu' && kislaSeviyesi >= 2) {
        birlikTuru = 'okcu';
      } else if (oto.dagilim === 'dengeli' && kislaSeviyesi >= 2) {
        const pSay = yer.garnizonBirlikleri?.piyade || 0;
        const oSay = yer.garnizonBirlikleri?.okcu || 0;
        birlikTuru = oSay < pSay ? 'okcu' : 'piyade';
      }
      const tanim = BIRLIK_TANIMLARI[birlikTuru];
      const maliyet = Math.round(
        tanim.altinMaliyeti * siparisAdet * (1 - demirIndirimi)
      );
      if (durum.kaynaklar.altin - maliyet >= 100) {
        durum.kaynaklar.altin -= maliyet;
        yer.gonulluHavuzu = Math.max(0, mevcutGonullu - siparisAdet);
        const sure = Math.max(
          1,
          Math.ceil(
            (siparisAdet * tanim.birimEgitimYuku) /
              Math.max(0.5, yer.egitimHizi || 1)
          )
        );
        if (!yer.egitimKuyrugu) yer.egitimKuyrugu = [];
        yer.egitimKuyrugu.push({
          id: `oto_${Date.now()}_${bildirimSayaci++}`,
          birlikTuru,
          adet: siparisAdet,
          toplamGun: sure,
          kalanGun: sure,
          maliyet,
        });
      }
    }
  }
}

function yenilenKralliklariCanlandir(durum) {
  if (!durum.yapayZekaYenidenDogus) return;
  for (const [krallikId, kalanGun] of Object.entries(durum.yapayZekaYenidenDogus)) {
    if (durum.yikilanKralliklar?.[krallikId]) {
      delete durum.yapayZekaYenidenDogus[krallikId];
      continue;
    }
    const yeniKalan = kalanGun - 1;
    if (yeniKalan <= 0) {
      delete durum.yapayZekaYenidenDogus[krallikId];
      const yerlesimler = durum.harita.yerlesimler.filter((y) => y.krallikId === krallikId);
      if (yerlesimler.length === 0) continue;
      const merkez = yerlesimler.find((y) => y.tur === 'kale') || yerlesimler[0];
      const nokta = enYakinKaraNoktasiBul(durum.harita, merkez.x + 42, merkez.y - 10);
      const krallik = KRALLIK_HARITASI[krallikId];
      const toplam = 65 + Math.floor(Math.random() * 21);
      const piyade = Math.round(toplam * 0.55);
      const okcu = Math.round(toplam * 0.3);
      const suvari = toplam - piyade - okcu;

      durum.ordular.push({
        id: `ordu_${krallikId}_${Date.now()}`,
        ad: `${krallik?.ad || krallikId} Birliği`,
        krallikId,
        oyuncuOrdusuMu: false,
        x: nokta.x,
        y: nokta.y,
        yonX: 1,
        yonY: 0,
        askerSayisi: toplam,
        birlikler: { piyade, okcu, suvari },
        bonuslar: { saldiri: 0, savunma: 0 },
        hiz: 13,
        rotaNoktalari: [],
        hedefNokta: null,
        hedefYerlesimId: merkez.id,
        beklemeSuresi: 2.0,
      });
    } else {
      durum.yapayZekaYenidenDogus[krallikId] = yeniKalan;
    }
  }
}

/**
 * Tek bir karede oyun simülasyonunu ilerletir.
 */
export function oyunuGuncelle(durum, gercekDt) {
  yapayZekaDurumunuHazirla(durum);

  // Toz ve çatışma efektlerini her karede yumuşakça sönümle
  if (durum.haritaTozlari) {
    for (let i = durum.haritaTozlari.length - 1; i >= 0; i--) {
      durum.haritaTozlari[i].omur -= gercekDt;
      durum.haritaTozlari[i].r += gercekDt * 4.5;
      if (durum.haritaTozlari[i].omur <= 0) {
        durum.haritaTozlari.splice(i, 1);
      }
    }
  }
  if (durum.catismaEfektleri) {
    for (let i = durum.catismaEfektleri.length - 1; i >= 0; i--) {
      durum.catismaEfektleri[i].kalan -= gercekDt;
      if (durum.catismaEfektleri[i].kalan <= 0) {
        durum.catismaEfektleri.splice(i, 1);
      }
    }
  }

  if (durum.hedefEfekti) {
    durum.hedefEfekti.kalan = Math.max(0, durum.hedefEfekti.kalan - gercekDt);
    if (durum.hedefEfekti.kalan === 0) {
      durum.hedefEfekti = null;
    }
  }

  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  if (oyuncuOrdusu && oyuncuOrdusu.dokunulmazlikSuresi > 0) {
    oyuncuOrdusu.dokunulmazlikSuresi = Math.max(
      0,
      oyuncuOrdusu.dokunulmazlikSuresi - gercekDt
    );
  }

  if (durum.oyunHizi === 0 || durum.savasAktifMi) {
    return {
      gunDegisti: false,
      tetiklenenKarsilasma: null,
      karsilasilanKervan: null,
    };
  }

  const etkinDt = gercekDt * durum.oyunHizi;

  ordulariGuncelle(durum, etkinDt);
  yapayZekaOrdulariniGuncelle(durum, etkinDt);
  karaOrduHareketGuncelle(durum, etkinDt);
  beyOrdulariniGuncelle(durum, etkinDt, {
    bildirimEkle,
    haydutKampiTemizle: (d, k, b) => {
      const s = haydutKampiTemizle(d, k, b, bildirimEkle);
      hukumdarTecrubeEkle(d, XP_ODULLERI.haydutKampi, bildirimEkle);
      return s;
    },
  });
  const oncekiHaydutSayisi = (durum.haydutKamplari || []).length;
  haydutKamplariniGuncelle(durum, bildirimEkle);
  if ((durum.haydutKamplari || []).length < oncekiHaydutSayisi) {
    hukumdarTecrubeEkle(
      durum,
      (oncekiHaydutSayisi - durum.haydutKamplari.length) * XP_ODULLERI.haydutKampi,
      bildirimEkle
    );
  }

  // Stratejik Maden ele geçirme kontrolü
  for (const maden of durum.harita?.madenler || []) {
    for (const ordu of durum.ordular) {
      if (ordu.askerSayisi <= 0 || maden.krallikId === ordu.krallikId) continue;
      if (ordu.beyOrdusuMu && ordu.krallikId !== OYUNCU_KRALLIK_ID) continue;
      if (Math.hypot(ordu.x - maden.x, ordu.y - maden.y) > 28) continue;

      const oncekiSahip = maden.krallikId;
      maden.krallikId = ordu.krallikId;
      if (maden.muhafizSayisi > 0) {
        const kayip = Math.min(
          Math.max(1, Math.round(maden.muhafizSayisi * 0.18)),
          Math.max(0, ordu.askerSayisi - 5)
        );
        if (kayip > 0 && ordu.birlikler) {
          ordu.birlikler.piyade = Math.max(1, (ordu.birlikler.piyade || 0) - kayip);
          ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
        }
        maden.muhafizSayisi = 0;
      }

      if (ordu.krallikId === OYUNCU_KRALLIK_ID) {
        const madenAdi = MADEN_TIPLERI[maden.tur]?.ad || 'Maden';
        bildirimEkle(
          durum,
          'insaat',
          `${madenAdi} Ele Geçirildi!`,
          `${maden.ad} artık krallığımızın kontrolünde (${MADEN_TIPLERI[maden.tur]?.ozet || ''}).`
        );
        catismaEfektiEkle(durum, maden.x, maden.y, 4.0);
      } else if (oncekiSahip === OYUNCU_KRALLIK_ID) {
        bildirimEkle(
          durum,
          'uyari',
          'Maden Kaybedildi!',
          `${maden.ad}, ${KRALLIK_HARITASI[ordu.krallikId]?.ad || 'düşman'} kuvvetlerine geçti.`
        );
      }
      break;
    }
  }

  const karsilasilanKervan = kervanlariGuncelle(durum, etkinDt, bildirimEkle);

  // Çarpışma ve kuşatma varış kontrolleri
  let tetiklenenKarsilasma = null;
  if (
    oyuncuOrdusu &&
    oyuncuOrdusu.askerSayisi > 0 &&
    (!(oyuncuOrdusu.dokunulmazlikSuresi > 0) || Boolean(oyuncuOrdusu.saldiriHedefiOrduId))
  ) {
    // 1) Düşman ordusu ile meydan savaşı teması (Dost ateşi, Müttefik, Saldırmazlık Paktı ve Hanedan İttifakı ASLA saldırmaz)
    for (const ordu of durum.ordular) {
      if (ordu.oyuncuOrdusuMu || ordu.askerSayisi <= 0) continue;
      if (ordu.krallikId === oyuncuOrdusu.krallikId) continue;
      if (
        durum.hanedanDurumu?.evliMi &&
        durum.hanedanDurumu.esKrallikId === ordu.krallikId
      ) {
        continue;
      }
      const kasitliHedefMi = oyuncuOrdusu.saldiriHedefiOrduId === ordu.id;
      const dipStatu = durum.diplomasiDurumu?.[ordu.krallikId]?.statu || 'Tarafsız';
      if (
        !kasitliHedefMi &&
        (dipStatu === 'Müttefik' ||
          dipStatu === 'Saldırmazlık Paktı' ||
          dipStatu === 'Hanedan İttifakı')
      ) {
        continue;
      }
      if (dipStatu === 'Hanedan İttifakı') continue;

      const temasEsigi = kasitliHedefMi
        ? ORDU_CARPISMA_MESAFESI + 8
        : ORDU_CARPISMA_MESAFESI;
      if (Math.hypot(ordu.x - oyuncuOrdusu.x, ordu.y - oyuncuOrdusu.y) <= temasEsigi) {
        durum.oyunHizi = 0;
        oyuncuOrdusu.rotaNoktalari = [];
        oyuncuOrdusu.hedefNokta = null;
        oyuncuOrdusu.takipEdilenOrduId = null;
        oyuncuOrdusu.saldiriHedefiOrduId = null;
        tetiklenenKarsilasma = karsilasmaOlusturOrdu(oyuncuOrdusu, ordu, durum.harita);
        if (tetiklenenKarsilasma) {
          tetiklenenKarsilasma.oyuncuKisilik = durum.oyuncuKisilik || 'onurlu';
          tetiklenenKarsilasma.acikYetenekler = [...(durum.acikYetenekler || [])];
          yakindakiDostlariBirlestir(
            tetiklenenKarsilasma,
            durum,
            (oyuncuOrdusu.x + ordu.x) / 2,
            (oyuncuOrdusu.y + ordu.y) / 2,
            oyuncuOrdusu.id
          );
          break;
        }
      }
    }

    // 2) Saldırı emri verilmiş düşman yerleşimine varış (kuşatma)
    if (!tetiklenenKarsilasma && oyuncuOrdusu.saldiriHedefiYerlesimId) {
      const hedefYer = durum.harita.yerlesimler.find(
        (y) =>
          y.id === oyuncuOrdusu.saldiriHedefiYerlesimId &&
          y.krallikId !== OYUNCU_KRALLIK_ID
      );
      if (!hedefYer) {
        oyuncuOrdusu.saldiriHedefiYerlesimId = null;
      } else if (
        Math.hypot(hedefYer.x - oyuncuOrdusu.x, hedefYer.y - oyuncuOrdusu.y) <=
        KUSATMA_TETIK_MESAFESI
      ) {
        durum.oyunHizi = 0;
        oyuncuOrdusu.rotaNoktalari = [];
        oyuncuOrdusu.hedefNokta = null;
        oyuncuOrdusu.saldiriHedefiYerlesimId = null;
        tetiklenenKarsilasma = karsilasmaOlusturKusatma(oyuncuOrdusu, hedefYer, durum.harita);
        if (tetiklenenKarsilasma) {
          tetiklenenKarsilasma.oyuncuKisilik = durum.oyuncuKisilik || 'onurlu';
          tetiklenenKarsilasma.acikYetenekler = [...(durum.acikYetenekler || [])];
          yakindakiDostlariBirlestir(
            tetiklenenKarsilasma,
            durum,
            yer.x,
            yer.y,
            yetisenDost.id
          );
        }
      }
    }
  }

  // 3) Kuşatmayı Kırma (Yardım Savaşı): Oyuncunun Ana Ordusu veya Kale Beyi kuşatma altındaki dost yerleşime ulaşırsa
  if (!tetiklenenKarsilasma) {
    const dostOrdular = durum.ordular.filter(
      (o) => o.krallikId === OYUNCU_KRALLIK_ID && o.askerSayisi > 0
    );
    for (const yer of durum.harita.yerlesimler) {
      if (yer.krallikId !== OYUNCU_KRALLIK_ID || !yer.kusatmaDurumu) continue;
      const kusatanOrdu = durum.ordular.find(
        (o) => o.id === yer.kusatmaDurumu.saldiranOrduId && o.askerSayisi > 0
      );
      if (!kusatanOrdu) {
        yer.kusatmaDurumu = null;
        continue;
      }
      const yetisenDost = dostOrdular.find(
        (o) =>
          !(o.dokunulmazlikSuresi > 0) &&
          Math.hypot(o.x - yer.x, o.y - yer.y) <= 88
      );
      if (yetisenDost) {
        durum.oyunHizi = 0;
        yetisenDost.rotaNoktalari = [];
        yetisenDost.hedefNokta = null;
        tetiklenenKarsilasma = karsilasmaOlusturKusatmaKirma(
          yetisenDost,
          yer,
          kusatanOrdu,
          durum.harita
        );
        if (tetiklenenKarsilasma) {
          tetiklenenKarsilasma.oyuncuKisilik = durum.oyuncuKisilik || 'onurlu';
          tetiklenenKarsilasma.acikYetenekler = [...(durum.acikYetenekler || [])];
          yakindakiDostlariBirlestir(
            tetiklenenKarsilasma,
            durum,
            yer.x,
            yer.y,
            yetisenDost.id
          );
        }
        break;
      }
    }
  }

  let gunDegisti = false;
  let otomatikKayitGerekli = false;
  if (!tetiklenenKarsilasma) {
    // 1) YZ - YZ ve Kara Ordu çarpışmaları
    for (let i = 0; i < durum.ordular.length; i++) {
      const a = durum.ordular[i];
      if (a.oyuncuOrdusuMu || a.askerSayisi <= 0) continue;
      for (let j = i + 1; j < durum.ordular.length; j++) {
        const b = durum.ordular[j];
        if (b.oyuncuOrdusuMu || b.askerSayisi <= 0 || a.krallikId === b.krallikId) continue;
        const karaTarafiVar =
          a.krallikId === KARA_ORDU_KRALLIK_ID || b.krallikId === KARA_ORDU_KRALLIK_ID;
        if (!karaTarafiVar) {
          if (durum.koalisyonAktifMi) continue;
          if (durum.istilaDurumu?.ortakCepheKurulduMu && istilaAktifMi(durum)) continue;
          const anahtar = yzIliskiAnahtari(a.krallikId, b.krallikId);
          if (durum.yapayZekaIliskileri?.[anahtar] !== 'Savaşta') continue;
        }
        if (Math.hypot(a.x - b.x, a.y - b.y) <= 32) {
          catismaEfektiEkle(durum, (a.x + b.x) / 2, (a.y + b.y) / 2, 6.5);
          const gucCarpaniA = a.krallikId === KARA_ORDU_KRALLIK_ID ? 1.18 : 1.0;
          const gucCarpaniB = b.krallikId === KARA_ORDU_KRALLIK_ID ? 1.18 : 1.0;
          const gucA = a.askerSayisi * gucCarpaniA * (0.9 + Math.random() * 0.2);
          const gucB = b.askerSayisi * gucCarpaniB * (0.9 + Math.random() * 0.2);
          const kazanan = gucA >= gucB ? a : b;
          const kaybeden = gucA >= gucB ? b : a;
          const kayip = Math.max(8, Math.round(kaybeden.askerSayisi * 0.35));
          ordudanAskerDus(kazanan, Math.min(kayip, Math.max(0, kazanan.askerSayisi - 20)));
          if (kazanan.birlikler) {
            kazanan.birlikSeviyeleri = garnizonOtomatikTerfiEt(
              kazanan.birlikler,
              kazanan.birlikSeviyeleri,
              Math.min(4, Math.max(1, Math.round(kazanan.askerSayisi * 0.08)))
            ).guncelSeviyeler;
          }
          const kayIdx = durum.ordular.indexOf(kaybeden);
          if (kayIdx !== -1) {
            durum.ordular.splice(kayIdx, 1);
            if (kaybeden.krallikId !== KARA_ORDU_KRALLIK_ID && !kaybeden.beyOrdusuMu) {
              durum.yapayZekaYenidenDogus[kaybeden.krallikId] = 14;
            }
            if (kaybeden.krallikId === KARA_ORDU_KRALLIK_ID) {
              istilaZaferKontrolEt(durum, { afisEkle, bildirimEkle });
            }
          }
          break;
        }
      }
    }

    // 2) YZ ordularının anında fethi kaldırıldı: yerleşime ulaşınca GERÇEK ZAMANLI KUŞATMA başlatılır
    for (const ordu of durum.ordular) {
      if (ordu.oyuncuOrdusuMu || ordu.askerSayisi <= 0) continue;
      if (ordu.kusatmaHedefYerlesimId || (ordu.toparlanmaGunu || 0) > 0) continue;
      const dipStatu = durum.diplomasiDurumu?.[ordu.krallikId]?.statu || 'Tarafsız';
      const esKralligiMi =
        Boolean(durum.hanedanDurumu?.evliMi) &&
        durum.hanedanDurumu.esKrallikId === ordu.krallikId;
      const oyuncuyaDusman =
        !esKralligiMi && (dipStatu === 'Savaşta' || Boolean(durum.koalisyonAktifMi));

      for (const yer of durum.harita.yerlesimler) {
        if (yer.krallikId === ordu.krallikId || yer.kusatmaDurumu) continue;
        const mes = Math.hypot(yer.x - ordu.x, yer.y - ordu.y);
        if (mes > 48) continue;

        const karaOrduSaldirisi =
          ordu.krallikId === KARA_ORDU_KRALLIK_ID ||
          yer.krallikId === KARA_ORDU_KRALLIK_ID;
        const saldirabilirMi = karaOrduSaldirisi
          ? true
          : yer.krallikId === OYUNCU_KRALLIK_ID
          ? oyuncuyaDusman
          : !durum.koalisyonAktifMi &&
            durum.yapayZekaIliskileri?.[yzIliskiAnahtari(ordu.krallikId, yer.krallikId)] === 'Savaşta';

        if (!saldirabilirMi || ordu.askerSayisi < 24) continue;

        const sure = kusatmaSuresiHesapla(yer);
        yer.kusatmaDurumu = {
          yerlesimId: yer.id,
          saldiranOrduId: ordu.id,
          saldiranKrallikId: ordu.krallikId,
          baslangicGun: durum.toplamGun,
          toplamGun: sure,
          kalanGun: sure,
          ilerlemeYuzdesi: 0,
        };
        ordu.kusatmaHedefYerlesimId = yer.id;
        ordu.rotaNoktalari = [];
        ordu.hedefNokta = null;
        catismaEfektiEkle(durum, yer.x, yer.y, sure * GUN_SURESI_SANIYE);

        if (yer.krallikId === OYUNCU_KRALLIK_ID) {
          const dusmanAdi = KRALLIK_HARITASI[ordu.krallikId]?.ad || 'Düşman';
          afisEkle(
            durum,
            ordu.krallikId === KARA_ORDU_KRALLIK_ID ? 'istila' : 'isyan',
            `${yer.ad} Kuşatma Altında! (${sure} Gün Kaldı)`,
            `${dusmanAdi} ordusu yerleşimi kuşattı! Kuşatmayı kırmak için tıklayıp oraya odaklanın.`,
            yer.id
          );
          bildirimEkle(
            durum,
            'uyari',
            `${yer.ad} Kuşatıldı!`,
            `${dusmanAdi} kuvvetleri kuşatma başlattı (${sure} gün kaldı).`
          );
        }
        break;
      }
    }

    durum.gunIciSure += etkinDt;

    while (durum.gunIciSure >= GUN_SURESI_SANIYE) {
      durum.gunIciSure -= GUN_SURESI_SANIYE;
      durum.toplamGun += 1;

      if (
        oyuncuOrdusu &&
        durum.kaynaklar.erzak > 0 &&
        durum.kaynaklar.altin >= 0 &&
        (oyuncuOrdusu.moral ?? 100) < 100
      ) {
        oyuncuOrdusu.moral = Math.min(100, (oyuncuOrdusu.moral ?? 100) + 10);
      }

      insaatVeEgitimleriIlerlet(durum);
      yapayZekaGunlukEkonomiVeAskerBasimi(durum);

      // YZ fetih sonrası toparlanma sayaçlarını azalt
      for (const ordu of durum.ordular) {
        if ((ordu.toparlanmaGunu || 0) > 0) {
          ordu.toparlanmaGunu = Math.max(0, ordu.toparlanmaGunu - 1);
        }
      }

      // Aktif kuşatmaları 1 oyun günü ilerlet
      for (const yer of durum.harita.yerlesimler) {
        const ks = yer.kusatmaDurumu;
        if (!ks) continue;
        const saldiran = durum.ordular.find(
          (o) => o.id === ks.saldiranOrduId && o.askerSayisi > 0
        );
        if (!saldiran) {
          yer.kusatmaDurumu = null;
          continue;
        }
        ks.kalanGun = Math.max(0, ks.kalanGun - 1);
        ks.ilerlemeYuzdesi = Math.min(
          100,
          Math.round(((ks.toplamGun - ks.kalanGun) / Math.max(1, ks.toplamGun)) * 100)
        );
        if (ks.kalanGun <= 0) {
          yzKusatmaSonuclandir(durum, yer, saldiran);
        } else if (yer.krallikId === OYUNCU_KRALLIK_ID) {
          catismaEfektiEkle(durum, yer.x, yer.y, GUN_SURESI_SANIYE * 1.4);
        }
      }

      beyGunlukTakviye(durum);
      haydutGunlukUretimi(durum);

      // Gönüllü Havuzu (Manpower): her 2 oyun gününde bir yenilenir
      if (durum.toplamGun % 2 === 0) {
        for (const yer of durum.harita.yerlesimler) {
          const maks = MAKS_GONULLU_HAVUZU[yer.tur] || 15;
          const artis = GONULLU_YENILENME[yer.tur] || 2;
          yer.maksGonullu = maks;
          yer.gonulluHavuzu = Math.min(maks, (yer.gonulluHavuzu ?? maks) + artis);
        }
      }

      // Paralı Asker Kampları: her 10 oyun gününde bir stok yenilenir (+2)
      if (durum.toplamGun % 10 === 0) {
        for (const kamp of durum.harita?.paraliAskerKamplari || []) {
          kamp.stok = Math.min(kamp.maksStok || 8, (kamp.stok || 0) + 2);
        }
      }

      // Zengin YZ orduları kamp yakınından geçerken birkaç özel birlik kiralayabilir
      for (const kamp of durum.harita?.paraliAskerKamplari || []) {
        if ((kamp.stok || 0) <= 0) continue;
        const tanim = BIRLIK_TANIMLARI[kamp.birlikTuru];
        if (!tanim) continue;
        for (const ordu of durum.ordular) {
          if (ordu.oyuncuOrdusuMu || ordu.krallikId === OYUNCU_KRALLIK_ID || ordu.askerSayisi <= 0) continue;
          if (Math.hypot(ordu.x - kamp.x, ordu.y - kamp.y) > 65) continue;
          const eko = durum.yapayZekaEkonomileri?.[ordu.krallikId];
          if (!eko || eko.altin < tanim.altinMaliyeti * 2 + 120) continue;
          const alinan = Math.min(2, kamp.stok);
          eko.altin -= alinan * tanim.altinMaliyeti;
          kamp.stok -= alinan;
          ordu.birlikler[kamp.birlikTuru] = (ordu.birlikler[kamp.birlikTuru] || 0) + alinan;
          ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
          break;
        }
      }

      // Günlük Nüfuz geliri ve Birleşik Ordu Uyum (Cohesion) tüketimi
      const surluSayisi = durum.harita.yerlesimler.filter(
        (y) =>
          y.krallikId === OYUNCU_KRALLIK_ID &&
          (y.tur === 'kale' || y.tur === 'sehir')
      ).length;
      durum.nufuzPuani = (durum.nufuzPuani || 0) + 2 + surluSayisi;

      if (durum.birlesikOrdu?.aktif) {
        durum.birlesikOrdu.uyum = Math.max(0, (durum.birlesikOrdu.uyum ?? 100) - 5);
        if (durum.birlesikOrdu.uyum <= 0) {
          durum.birlesikOrdu.aktif = false;
          durum.birlesikOrdu.uyeIdler = [];
          durum.birlesikOrdu.uyum = 100;
          bildirimEkle(
            durum,
            'uyari',
            'Birleşik Ordu Dağıldı!',
            'Ordu uyumu tükendiği için derebeyleri kendi kalelerine döndü.'
          );
        }
      }

      // Oyuncu Kuşatma Kampı (Abluka) günlük ilerleyişi
      if (durum.oyuncuKusatmaKampi) {
        const kamp = durum.oyuncuKusatmaKampi;
        const hedefYer = durum.harita.yerlesimler.find((y) => y.id === kamp.yerlesimId);
        if (!hedefYer || hedefYer.krallikId === OYUNCU_KRALLIK_ID) {
          durum.oyuncuKusatmaKampi = null;
        } else {
          // 1) Düşman erzak tüketimi (Kuşatma Ustası varsa 1.5x)
          const erzakCarpani = yetenekAcikMi(durum.acikYetenekler, 'kusatma_ustasi')
            ? 1.5
            : 1.0;
          kamp.erzak = Math.max(0, Math.round(kamp.erzak - 18 * erzakCarpani));
          if (kamp.erzak <= 0 && hedefYer.garnizon > 0) {
            const aclikKaybi = Math.max(2, Math.min(6, hedefYer.garnizon));
            if (hedefYer.garnizonBirlikleri?.piyade > 0) {
              const pDus = Math.min(hedefYer.garnizonBirlikleri.piyade, aclikKaybi);
              hedefYer.garnizonBirlikleri.piyade -= pDus;
              const kalanDus = aclikKaybi - pDus;
              if (kalanDus > 0 && hedefYer.garnizonBirlikleri?.okcu > 0) {
                hedefYer.garnizonBirlikleri.okcu = Math.max(
                  0,
                  hedefYer.garnizonBirlikleri.okcu - kalanDus
                );
              }
            } else if (hedefYer.garnizonBirlikleri?.okcu > 0) {
              hedefYer.garnizonBirlikleri.okcu = Math.max(
                0,
                hedefYer.garnizonBirlikleri.okcu - aclikKaybi
              );
            }
            yerlesimIstatistikleriniSenkronla(hedefYer);

            // Otomatik Teslim Olma: Erzak 0 ve garnizon başlangıcın %20'sinin altına indiğinde beyaz bayrak!
            const basGarnizon = Math.max(1, kamp.baslangicGarnizon || hedefYer.garnizon || 1);
            if (hedefYer.garnizon < basGarnizon * 0.2) {
              hedefYer.oncekiKrallikId = hedefYer.krallikId;
              hedefYer.krallikId = OYUNCU_KRALLIK_ID;
              hedefYer.sadakat = yetenekAcikMi(durum.acikYetenekler, 'adil_yonetim') ? 50 : 30;
              hedefYer.vergiMuafiyetGun = 5;
              hedefYer.aktifInsaat = null;
              hedefYer.egitimKuyrugu = [];
              hedefYer.garnizonBirlikleri = { piyade: 12, okcu: 4, suvari: 0 };
              yerlesimIstatistikleriniSenkronla(hedefYer);
              oyuncuOrdusuBonuslariniGuncelle(durum);
              durum.oyuncuKusatmaKampi = null;
              durum.nufuzPuani = (durum.nufuzPuani || 0) + 35;
              hukumdarTecrubeEkle(durum, XP_ODULLERI.kaleSehirFethi, bildirimEkle);
              yeniDerebeyiAta(durum, hedefYer, OYUNCU_KRALLIK_ID, bildirimEkle);
              durum.araziTuvali = araziOnbellegiOlustur(
                durum.harita,
                durum.sonAraziMevsimi || 'Bahar'
              );
              afisEkle(
                durum,
                'fetih',
                `${hedefYer.ad} Teslim Oldu!`,
                'Açlıktan tükenen garnizon beyaz bayrak çekti! (+60 XP, +35 Nüfuz)',
                hedefYer.id
              );
            }
          }
          // 2) Kuşatma silahı inşasını ilerlet
          if (durum.oyuncuKusatmaKampi && kamp.aktifInsaat) {
            kamp.aktifInsaat.kalanGun -= 1;
            if (kamp.aktifInsaat.kalanGun <= 0) {
              const bitenId = kamp.aktifInsaat.silahId;
              if (!kamp.silahlar) kamp.silahlar = { kocbasi: false, mancinik: false };
              kamp.silahlar[bitenId] = true;
              kamp.aktifInsaat = null;
              altinVeInsaatSesiCal();
              bildirimEkle(
                durum,
                'insaat',
                'Kuşatma Silahı Hazır!',
                `${hedefYer.ad} önünde ${KUSATMA_SILAH_TANIMLARI[bitenId]?.ad || bitenId} tamamlandı.`
              );
            }
          }
        }
      }
      sadakatVeIsyanlariGuncelle(durum);
      istilaGunlukKontrol(durum, { afisEkle, bildirimEkle });
      yikilanKralliklariKontrolEt(durum);
      koalisyonKontrolEt(durum);
      yenilenKralliklariCanlandir(durum);

      // Mevsim değiştiyse arazi önbelleğini yeni mevsime göre tazele
      const yeniMevsim = tarihBilgisiAl(durum.toplamGun).mevsim;
      if (durum.sonAraziMevsimi && durum.sonAraziMevsimi !== yeniMevsim) {
        durum.sonAraziMevsimi = yeniMevsim;
        durum.araziTuvali = araziOnbellegiOlustur(durum.harita, yeniMevsim);
        bildirimEkle(
          durum,
          'egitim',
          `${yeniMevsim} Mevsimi Başladı`,
          yeniMevsim === 'Kış'
            ? 'Kış bastırdı! Ordular -%20 yavaşladı ve erzak tüketimi +%25 arttı.'
            : `${MEVSIM_ETKILERI[yeniMevsim]?.etiket || 'Mevsim şartları değişti.'}`
        );
      } else if (!durum.sonAraziMevsimi) {
        durum.sonAraziMevsimi = yeniMevsim;
      }

      const ozet = ekonomiOzetiHesapla(durum);
      durum.kaynaklar.altin = Math.max(-500, durum.kaynaklar.altin + ozet.netAltin);
      durum.kaynaklar.erzak = Math.max(0, durum.kaynaklar.erzak + ozet.netErzak);
      firarCezasiniUygula(durum);
      durum.gunlukOzet = ekonomiOzetiHesapla(durum);
      gunDegisti = true;

      if (durum.toplamGun % 7 === 0) {
        otomatikKayitGerekli = true;
      }
    }
  }

  return {
    gunDegisti,
    tetiklenenKarsilasma,
    karsilasilanKervan,
    otomatikKayitGerekli,
  };
}
