export const SAVAS_GENISLIK = 1200;
export const SAVAS_YUKSEKLIK = 700;

export const ORDU_CARPISMA_MESAFESI = 30;
export const KUSATMA_TETIK_MESAFESI = 56;
export const BOZGUN_MORAL_ESIGI = 15;

export const DIZILIS_SIRASI = ['kalkan_duvari', 'kanat_kusatmasi', 'okcu_yagmuru'];

export const DIZILIS_TANIMLARI = {
  kalkan_duvari: {
    id: 'kalkan_duvari',
    ad: 'Kalkan Duvarı',
    kisaEtki: '+%20 Piyade Savunması',
    aciklama:
      'Piyadeler önde sıkı kalkan hattı kurar (+%20 savunma), okçular hemen arkada, süvariler merkez geride konuşlanır.',
    piyadeSavunmaCarpani: 1.2,
    okcuAtisHiziCarpani: 1.0,
    kanatHucumu: false,
  },
  kanat_kusatmasi: {
    id: 'kanat_kusatmasi',
    ad: 'Kanat Kuşatması',
    kisaEtki: 'Kanatlardan Kuşatma',
    aciklama:
      'Piyadeler merkezde düşmanı tutarken süvariler üst ve alt kanatlardan geniş açıyla düşman gerisine sarkar.',
    piyadeSavunmaCarpani: 1.0,
    okcuAtisHiziCarpani: 1.0,
    kanatHucumu: true,
  },
  okcu_yagmuru: {
    id: 'okcu_yagmuru',
    ad: 'Okçu Yağmuru',
    kisaEtki: '+%15 Okçu Atış Hızı',
    aciklama:
      'Okçular geniş cepheye yayılır (+%15 atış hızı), piyadeler onları koruyacak şekilde ön siperde durur.',
    piyadeSavunmaCarpani: 1.0,
    okcuAtisHiziCarpani: 1.15,
    kanatHucumu: false,
  },
};

export const HEDEF_GRUP_SIRASI = ['tumu', 'piyade', 'okcu', 'suvari'];

export const HEDEF_GRUP_TANIMLARI = {
  tumu: { id: 'tumu', ad: 'Tümü', kisayol: '1' },
  piyade: { id: 'piyade', ad: 'Piyade', kisayol: '2' },
  okcu: { id: 'okcu', ad: 'Okçu', kisayol: '3' },
  suvari: { id: 'suvari', ad: 'Süvari', kisayol: '4' },
};

export const EMIR_SIRASI = ['hucum', 'savunma', 'geri_cekil'];

export const EMIR_TANIMLARI = {
  hucum: {
    id: 'hucum',
    ad: 'Hücum',
    kisaAd: 'Hücum',
    aciklama: 'Seçili birlikler en yakın düşmana (süvariler öncelikle okçulara) agresifçe saldırır.',
  },
  savunma: {
    id: 'savunma',
    ad: 'Hattı Koru / Savunma',
    kisaAd: 'Savunma',
    aciklama: 'Seçili birlikler bulunduğu yerde sabit kalıp savunma pozisyonu alır (+%18 savunma; okçular kıpırdamadan ateş eder).',
  },
  geri_cekil: {
    id: 'geri_cekil',
    ad: 'Geri Çekil',
    kisaAd: 'Çekil',
    aciklama: 'Seçili birlikler sol harita kenarına güvenli mesafeye çekilir. Tüm ordu çekilirse muharebeden çıkılır.',
  },
};

export const TAS_KAGIT_MAKAS = {
  suvariOkcuyaHasar: 1.65,
  suvariIlkHucumCarpani: 2.15,
  piyadeSuvariyeHasar: 1.35,
  piyadeSuvariYavaslatma: 0.52,
  okcuPiyadeyeHasar: 1.3,
};

export function ganimetHesapla(karsilasma, dusmanToplamKayip, oyuncuKazandiMi) {
  if (!oyuncuKazandiMi) {
    return { altin: 0, erzak: 0 };
  }
  const kayip = Math.max(0, Math.round(dusmanToplamKayip || 0));
  if (karsilasma?.kusatmaMi) {
    if (karsilasma.yerlesimTuru === 'kale') {
      return {
        altin: 175 + Math.round(kayip * 1.1),
        erzak: 95 + Math.round(kayip * 0.7),
      };
    }
    return {
      altin: 85 + Math.round(kayip * 0.9),
      erzak: 55 + Math.round(kayip * 0.6),
    };
  }
  return {
    altin: 45 + Math.round(kayip * 0.85),
    erzak: 25 + Math.round(kayip * 0.55),
  };
}
