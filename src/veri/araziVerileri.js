export const ARAZI_SIRASI = ['acik_ova', 'orman', 'tepe', 'karli_yayla', 'bozkir'];

export const ARAZI_TANIMLARI = {
  acik_ova: {
    id: 'acik_ova',
    ad: 'Açık Ova',
    aciklama:
      'Geniş çimenlik düzlükler süvari manevralarına ve yıkıcı mızrak hücumlarına tam elverişlidir.',
    rozetStil: {
      yazi: '#1e4835',
      arkaPlan: '#dfeee6',
      kenarlik: '#2f6b4f',
      disZemin: '#b5c79e',
    },
    carpanlar: {
      piyadeHiz: 1.0,
      okcuHiz: 1.0,
      suvariHiz: 1.2,
      piyadeSavunma: 1.0,
      okcuSavunma: 1.0,
      suvariSavunma: 1.0,
      okcuMenzil: 1.0,
      okcuHasar: 1.0,
      suvariHucumHasar: 1.2,
      moralKaybi: 1.0,
    },
    etkiler: [
      { metin: 'Süvari Hızı +%20', olumluMu: true },
      { metin: 'Süvari Hücumu +%20', olumluMu: true },
    ],
  },
  orman: {
    id: 'orman',
    ad: 'Orman',
    aciklama:
      'Sık ağaç örtüsü piyade ve okçulara doğal siper sağlarken süvari hücumlarını kırar.',
    rozetStil: {
      yazi: '#173a2b',
      arkaPlan: '#d5eadf',
      kenarlik: '#1e4835',
      disZemin: '#6d8764',
    },
    carpanlar: {
      piyadeHiz: 1.0,
      okcuHiz: 1.0,
      suvariHiz: 0.75,
      piyadeSavunma: 1.15,
      okcuSavunma: 1.15,
      suvariSavunma: 1.0,
      okcuMenzil: 1.0,
      okcuHasar: 1.0,
      suvariHucumHasar: 0.75,
      moralKaybi: 1.0,
    },
    etkiler: [
      { metin: 'Piyade Savunma +%15', olumluMu: true },
      { metin: 'Okçu Savunma +%15', olumluMu: true },
      { metin: 'Süvari Hızı -%25', olumluMu: false },
      { metin: 'Süvari Hücumu -%25', olumluMu: false },
    ],
  },
  tepe: {
    id: 'tepe',
    ad: 'Tepe / Dağ Eteği',
    aciklama:
      'Engebeli yamaçlar okçulara yüksek görüş ve menzil üstünlüğü verir, yakın dövüşçüleri yavaşlatır.',
    rozetStil: {
      yazi: '#2d3748',
      arkaPlan: '#e4e9ef',
      kenarlik: '#475569',
      disZemin: '#a9a296',
    },
    carpanlar: {
      piyadeHiz: 0.9,
      okcuHiz: 1.0,
      suvariHiz: 0.9,
      piyadeSavunma: 1.0,
      okcuSavunma: 1.0,
      suvariSavunma: 1.0,
      okcuMenzil: 1.2,
      okcuHasar: 1.1,
      suvariHucumHasar: 1.0,
      moralKaybi: 1.0,
    },
    etkiler: [
      { metin: 'Okçu Menzili +%20', olumluMu: true },
      { metin: 'Okçu Hasarı +%10', olumluMu: true },
      { metin: 'Yakın Dövüş Hızı -%10', olumluMu: false },
    ],
  },
  karli_yayla: {
    id: 'karli_yayla',
    ad: 'Karlı Yayla',
    aciklama:
      'Dondurucu rüzgâr ve derin kar örtüsü tüm birlikleri ağırlaştırır, safların moralini daha hızlı yıpratır.',
    rozetStil: {
      yazi: '#163756',
      arkaPlan: '#dcebf5',
      kenarlik: '#2b6cb0',
      disZemin: '#c2d1dc',
    },
    carpanlar: {
      piyadeHiz: 0.85,
      okcuHiz: 0.85,
      suvariHiz: 0.85,
      piyadeSavunma: 1.0,
      okcuSavunma: 1.0,
      suvariSavunma: 1.0,
      okcuMenzil: 1.0,
      okcuHasar: 1.0,
      suvariHucumHasar: 1.0,
      moralKaybi: 1.1,
    },
    etkiler: [
      { metin: 'Tüm Birlik Hızı -%15', olumluMu: false },
      { metin: 'Moral Kaybı +%10', olumluMu: false },
    ],
  },
  bozkir: {
    id: 'bozkir',
    ad: 'Bozkır',
    aciklama:
      'Sert ve açık bozkır zemini hızlı intikale ve uzun menzilli ok atışlarına olanak tanır.',
    rozetStil: {
      yazi: '#7c470c',
      arkaPlan: '#faeacc',
      kenarlik: '#b57c1e',
      disZemin: '#cbb07c',
    },
    carpanlar: {
      piyadeHiz: 1.1,
      okcuHiz: 1.1,
      suvariHiz: 1.1,
      piyadeSavunma: 1.0,
      okcuSavunma: 1.0,
      suvariSavunma: 1.0,
      okcuMenzil: 1.1,
      okcuHasar: 1.0,
      suvariHucumHasar: 1.0,
      moralKaybi: 1.0,
    },
    etkiler: [
      { metin: 'Tüm Birlik Hızı +%10', olumluMu: true },
      { metin: 'Okçu Menzili +%10', olumluMu: true },
    ],
  },
};

export function araziBilgisiAl(araziTuru) {
  return ARAZI_TANIMLARI[araziTuru] || ARAZI_TANIMLARI.acik_ova;
}

export function araziHizCarpaniAl(araziTuru, birlikTuru) {
  const c = araziBilgisiAl(araziTuru).carpanlar;
  if (birlikTuru === 'piyade') return c.piyadeHiz;
  if (birlikTuru === 'okcu') return c.okcuHiz;
  if (birlikTuru === 'suvari') return c.suvariHiz;
  return 1.0;
}

export function araziSavunmaCarpaniAl(araziTuru, birlikTuru) {
  const c = araziBilgisiAl(araziTuru).carpanlar;
  if (birlikTuru === 'piyade') return c.piyadeSavunma;
  if (birlikTuru === 'okcu') return c.okcuSavunma;
  if (birlikTuru === 'suvari') return c.suvariSavunma;
  return 1.0;
}
