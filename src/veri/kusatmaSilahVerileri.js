export const KUSATMA_SILAH_SIRASI = ['kocbasi', 'mancinik'];

export const KUSATMA_SILAH_TANIMLARI = {
  kocbasi: {
    id: 'kocbasi',
    ad: 'Koçbaşı',
    altBaslik: 'Kapı Kırıcı',
    altinMaliyeti: 100,
    insaGunu: 2,
    maksAdet: 1,
    can: 350,
    okDirenci: 0.6,
    vurusAraligi: 2.0,
    kapiHasari: 110, // Piyade kapı hasarının (22) 5 katı
    aciklama:
      'Kale kapısına her 2 saniyede piyadelerin 5 katı ağır darbe vurur. Ahşap çatısı ok hasarını %60 azaltır.',
  },
  mancinik: {
    id: 'mancinik',
    ad: 'Mancınık',
    altBaslik: 'Sur ve Okçu Kırıcı',
    altinMaliyeti: 160,
    insaGunu: 3,
    maksAdet: 1,
    atisAraligi: 4.0,
    alanYaricapi: 68,
    alanHasari: 42,
    aciklama:
      'Geriden kavisli kaya fırlatarak sur üstündeki okçulara alan hasarı (AoE) verir ve düşman moralini sarsar.',
  },
};

export function varsayilanKusatmaSilahlari() {
  return {
    kocbasi: false,
    mancinik: false,
  };
}

export function kusatmaSilahSuresiHesapla(silahId, kusatmaUstasiVarMi = false) {
  const tanim = KUSATMA_SILAH_TANIMLARI[silahId];
  if (!tanim) return 2;
  return kusatmaUstasiVarMi ? Math.max(1, tanim.insaGunu - 1) : tanim.insaGunu;
}
