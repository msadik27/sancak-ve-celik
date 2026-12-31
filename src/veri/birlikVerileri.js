export const GARNIZON_BAKIM_CARPANI = 0.5;
export const ORDU_YAKINLIK_MESAFESI = 85;
export const TEMEL_BIRLIK_SIRASI = ['piyade', 'okcu', 'suvari'];
export const OZEL_BIRLIK_SIRASI = ['atliOkcu', 'kuzeyBaltacisi', 'agirSovalye'];
export const BIRLIK_SIRASI = [...TEMEL_BIRLIK_SIRASI, ...OZEL_BIRLIK_SIRASI];

export const BIRLIK_SEVIYE_ADLARI = {
  1: 'Acemi',
  2: 'Kıdemli',
  3: 'Elit',
};

export const TERFI_MALIYETLERI = {
  1: 15, // Sv 1 -> Sv 2
  2: 30, // Sv 2 -> Sv 3
};

export const KISLA_GUNLUK_TALIM_ORANI = {
  0: 0,
  1: 3,
  2: 5,
  3: 8,
};

export function seviyeGucCarpani(seviye = 1) {
  const s = Math.max(1, Math.min(3, Math.round(seviye)));
  return 1 + (s - 1) * 0.2; // Sv 1: 1.0x, Sv 2: 1.2x, Sv 3: 1.4x (+%20/seviye)
}

export function bosBirlikSeviyeleri() {
  return {
    piyade: { 1: 0, 2: 0, 3: 0 },
    okcu: { 1: 0, 2: 0, 3: 0 },
    suvari: { 1: 0, 2: 0, 3: 0 },
    atliOkcu: { 1: 0, 2: 0, 3: 0 },
    kuzeyBaltacisi: { 1: 0, 2: 0, 3: 0 },
    agirSovalye: { 1: 0, 2: 0, 3: 0 },
  };
}

/**
 * Birlik sayıları ile seviye kırılımını ({1, 2, 3}) her zaman senkron tutar.
 */
export function seviyeDagiliminiSenkronla(birlikler, mevcutSeviyeler = null) {
  const sonuc = bosBirlikSeviyeleri();
  for (const tur of BIRLIK_SIRASI) {
    const hedefToplam = Math.max(0, Math.round(birlikler?.[tur] || 0));
    const kaynak = mevcutSeviyeler?.[tur] || {};
    let s1 = Math.max(0, Math.round(kaynak[1] || 0));
    let s2 = Math.max(0, Math.round(kaynak[2] || 0));
    let s3 = Math.max(0, Math.round(kaynak[3] || 0));
    let mevcutToplam = s1 + s2 + s3;

    if (mevcutToplam < hedefToplam) {
      s1 += hedefToplam - mevcutToplam;
    } else if (mevcutToplam > hedefToplam) {
      let fazla = mevcutToplam - hedefToplam;
      const dus1 = Math.min(s1, fazla);
      s1 -= dus1;
      fazla -= dus1;
      const dus2 = Math.min(s2, fazla);
      s2 -= dus2;
      fazla -= dus2;
      s3 = Math.max(0, s3 - fazla);
    }

    sonuc[tur] = { 1: s1, 2: s2, 3: s3 };
  }
  return sonuc;
}

/**
 * Belirli tür ve seviyedeki askerleri bir üst seviyeye terfi ettirir.
 */
export function birlikTerfiEt(birlikler, mevcutSeviyeler, tur, kaynakSeviye, adet = 1) {
  const senkron = seviyeDagiliminiSenkronla(birlikler, mevcutSeviyeler);
  if (kaynakSeviye !== 1 && kaynakSeviye !== 2) {
    return { guncelSeviyeler: senkron, terfiSayisi: 0 };
  }
  const mevcutAdet = senkron[tur]?.[kaynakSeviye] || 0;
  const terfiSayisi = Math.max(0, Math.min(mevcutAdet, Math.round(adet)));
  if (terfiSayisi > 0) {
    senkron[tur][kaynakSeviye] -= terfiSayisi;
    senkron[tur][kaynakSeviye + 1] += terfiSayisi;
  }
  return { guncelSeviyeler: senkron, terfiSayisi };
}

/**
 * Otomatik talim için garnizondaki düşük seviyeli birliklerden en fazla `maksAdet` tanesini terfi ettirir.
 */
export function garnizonOtomatikTerfiEt(birlikler, mevcutSeviyeler, maksAdet = 3) {
  const senkron = seviyeDagiliminiSenkronla(birlikler, mevcutSeviyeler);
  let kalan = maksAdet;
  const rapor = [];

  for (const kaynakSeviye of [1, 2]) {
    if (kalan <= 0) break;
    for (const tur of BIRLIK_SIRASI) {
      if (kalan <= 0) break;
      const mevcut = senkron[tur][kaynakSeviye] || 0;
      if (mevcut <= 0) continue;
      const miktar = Math.min(mevcut, kalan);
      senkron[tur][kaynakSeviye] -= miktar;
      senkron[tur][kaynakSeviye + 1] += miktar;
      kalan -= miktar;
      rapor.push({ tur, adet: miktar, yeniSeviye: kaynakSeviye + 1 });
    }
  }

  return { guncelSeviyeler: senkron, rapor };
}

export function varsayilanOtomatikTakviye() {
  return {
    aktif: false,
    minAsker: 20,
    dagilim: 'dengeli', // 'dengeli' | 'piyade' | 'okcu'
  };
}

/**
 * Savaş sonrası terfi listesini ({ tur, kaynakSeviye, hedefSeviye, adet })
 * mevcut birlik seviyelerine güvenli şekilde uygular. Toplam asker sayısı ASLA değişmez.
 */
export function terfiListesiUygula(birlikler, mevcutSeviyeler, terfiEdenler = []) {
  const senkron = seviyeDagiliminiSenkronla(birlikler, mevcutSeviyeler);
  const uygulananlar = [];

  for (const kalem of terfiEdenler || []) {
    const { tur, kaynakSeviye, adet } = kalem || {};
    if (!BIRLIK_SIRASI.includes(tur)) continue;
    if (kaynakSeviye !== 1 && kaynakSeviye !== 2) continue;
    const mevcut = senkron[tur][kaynakSeviye] || 0;
    const gercekAdet = Math.max(0, Math.min(mevcut, Math.round(adet || 0)));
    if (gercekAdet <= 0) continue;

    senkron[tur][kaynakSeviye] -= gercekAdet;
    senkron[tur][kaynakSeviye + 1] += gercekAdet;
    uygulananlar.push({
      tur,
      kaynakSeviye,
      hedefSeviye: kaynakSeviye + 1,
      adet: gercekAdet,
    });
  }

  return { guncelSeviyeler: senkron, uygulananlar };
}

export const BIRLIK_TANIMLARI = {
  piyade: {
    id: 'piyade',
    ad: 'Piyade',
    rol: 'Yakın Dövüş • Ön Hat',
    aciklama:
      'Dengeli maliyetli, kalkan duvarıyla yüksek savunma sağlayan temel piyade birliği.',
    gerekliKislaSeviyesi: 1,
    altinMaliyeti: 18,
    birimEgitimYuku: 2.0,
    gunlukAltinBakimi: 0.16,
    gunlukErzakTuketimi: 0.18,
    istatistikler: {
      saldiri: 12,
      savunma: 18,
      hiz: 3.2,
      menzil: 28,
      can: 110,
    },
  },
  okcu: {
    id: 'okcu',
    ad: 'Okçu',
    rol: 'Menzilli Destek',
    aciklama:
      'Uzun menzilden yüksek hasar veren ancak yakın çatışmada savunması düşük okçu birliği.',
    gerekliKislaSeviyesi: 2,
    altinMaliyeti: 28,
    birimEgitimYuku: 3.0,
    gunlukAltinBakimi: 0.24,
    gunlukErzakTuketimi: 0.22,
    istatistikler: {
      saldiri: 17,
      savunma: 8,
      hiz: 3.6,
      menzil: 165,
      can: 85,
    },
  },
  suvari: {
    id: 'suvari',
    ad: 'Süvari',
    rol: 'Ağır Hücum Süvarisi',
    aciklama:
      'Yüksek hız ve yıkıcı hücum gücüne sahip, bakımı ve erzak tüketimi yüksek seçkin atlı birlik.',
    gerekliKislaSeviyesi: 3,
    altinMaliyeti: 48,
    birimEgitimYuku: 5.0,
    gunlukAltinBakimi: 0.45,
    gunlukErzakTuketimi: 0.42,
    istatistikler: {
      saldiri: 24,
      savunma: 14,
      hiz: 6.4,
      menzil: 34,
      can: 135,
    },
  },
  atliOkcu: {
    id: 'atliOkcu',
    ad: 'Bozkır Atlı Okçusu',
    rol: 'Bölgesel Elit • Vur-Kaç',
    ozelMi: true,
    aciklama:
      'Yüksek hızlı atlı okçu. Düşman yaklaştığında geri çekilip mesafe koruyarak ok atmaya devam eder.',
    gerekliKislaSeviyesi: 99,
    altinMaliyeti: 65,
    birimEgitimYuku: 0,
    gunlukAltinBakimi: 0.35,
    gunlukErzakTuketimi: 0.34,
    istatistikler: {
      saldiri: 19,
      savunma: 9,
      hiz: 5.8,
      menzil: 135,
      can: 95,
    },
  },
  kuzeyBaltacisi: {
    id: 'kuzeyBaltacisi',
    ad: 'Kuzey Baltacısı',
    rol: 'Bölgesel Elit • Kalkan/Kapı Kırıcı',
    ozelMi: true,
    aciklama:
      'Piyadelere +%25 ve kale kapısına +%40 ekstra hasar veren çift başlı baltalı kuzey savaşçısı.',
    gerekliKislaSeviyesi: 99,
    altinMaliyeti: 75,
    birimEgitimYuku: 0,
    gunlukAltinBakimi: 0.32,
    gunlukErzakTuketimi: 0.3,
    istatistikler: {
      saldiri: 25,
      savunma: 16,
      hiz: 3.4,
      menzil: 30,
      can: 130,
    },
  },
  agirSovalye: {
    id: 'agirSovalye',
    ad: 'Ağır Şövalye',
    rol: 'Bölgesel Elit • Zırhlı Hücum',
    ozelMi: true,
    aciklama:
      'Çok yüksek zırh, can ve yıkıcı hücum gücüne sahip seçkin şövalye; bakımı süvarinin 2 katıdır.',
    gerekliKislaSeviyesi: 99,
    altinMaliyeti: 115,
    birimEgitimYuku: 0,
    gunlukAltinBakimi: 0.9,
    gunlukErzakTuketimi: 0.84,
    istatistikler: {
      saldiri: 30,
      savunma: 24,
      hiz: 5.6,
      menzil: 34,
      can: 185,
    },
  },
};

export function bosBirliklerOlustur() {
  return {
    piyade: 0,
    okcu: 0,
    suvari: 0,
    atliOkcu: 0,
    kuzeyBaltacisi: 0,
    agirSovalye: 0,
  };
}

export function birlikToplamiHesapla(birlikler) {
  if (!birlikler) return 0;
  return BIRLIK_SIRASI.reduce(
    (toplam, tur) => toplam + Math.max(0, Math.floor(birlikler[tur] || 0)),
    0
  );
}

export function lojistikCarpaniHesapla(askerSayisi) {
  if (askerSayisi > 280) return 1.85;
  if (askerSayisi > 180) return 1.55;
  if (askerSayisi > 100) return 1.25;
  return 1.0;
}

export function birlikBakimiHesapla(birlikler, garnizonMu = false) {
  if (!birlikler) {
    return { altinGideri: 0, erzakTuketimi: 0, lojistikCarpani: 1.0 };
  }
  const toplamAsker = birlikToplamiHesapla(birlikler);
  const lojistikCarpani = garnizonMu ? 1.0 : lojistikCarpaniHesapla(toplamAsker);
  const carpan = (garnizonMu ? GARNIZON_BAKIM_CARPANI : 1.0) * lojistikCarpani;
  let altinGideri = 0;
  let erzakTuketimi = 0;

  for (const tur of BIRLIK_SIRASI) {
    const adet = Math.max(0, birlikler[tur] || 0);
    const tanim = BIRLIK_TANIMLARI[tur];
    altinGideri += adet * tanim.gunlukAltinBakimi * carpan;
    erzakTuketimi += adet * tanim.gunlukErzakTuketimi * carpan;
  }

  return { altinGideri, erzakTuketimi, lojistikCarpani };
}

export function egitimSuresiHesapla(birlikTuru, adet, kislaHizi = 1.0) {
  const tanim = BIRLIK_TANIMLARI[birlikTuru];
  if (!tanim) return 1;
  return Math.max(1, Math.ceil((adet * tanim.birimEgitimYuku) / Math.max(0.5, kislaHizi)));
}

/**
 * Faz 3 (2D Taktiksel Savaş) için Demircilik bonusları uygulanmış birlik istatistikleri.
 */
export function bonusluIstatistikHesapla(
  birlikTuru,
  demircilikBonusu = { saldiri: 0, savunma: 0 }
) {
  const tanim = BIRLIK_TANIMLARI[birlikTuru];
  if (!tanim) {
    return { saldiri: 0, savunma: 0, hiz: 0, menzil: 0, can: 0 };
  }
  return {
    saldiri: tanim.istatistikler.saldiri + (demircilikBonusu.saldiri || 0),
    savunma: tanim.istatistikler.savunma + (demircilikBonusu.savunma || 0),
    hiz: tanim.istatistikler.hiz,
    menzil: tanim.istatistikler.menzil,
    can: tanim.istatistikler.can,
  };
}
