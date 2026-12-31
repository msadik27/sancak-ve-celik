export const OYUNCU_KISILIKLERI = {
  onurlu: {
    id: 'onurlu',
    ad: 'Onurlu (Adil)',
    kisaAd: 'Onurlu',
    baslangicOnuru: 50,
    renk: '#1f4e78',
    arkaPlan: '#dce7f2',
    ozet: 'Yerleşim sadakati hızlı artar (+5/gün), onurlu krallarla diplomasi kolaylaşır.',
    sadakatBonusu: 5,
    ticaretCarpani: 1.0,
    diplomasiIndirimi: 0,
    yagmaCarpani: 1.0,
    dusmanMoralKaybiCarpani: 1.0,
  },
  kurnaz: {
    id: 'kurnaz',
    ad: 'Kurnaz (Tüccar)',
    kisaAd: 'Kurnaz',
    baslangicOnuru: 0,
    renk: '#825711',
    arkaPlan: '#f9eed7',
    ozet: 'Ticaret ve kervan gelirleri +%20 artar, diplomasi teklif maliyeti -%15 düşer.',
    sadakatBonusu: 0,
    ticaretCarpani: 1.2,
    diplomasiIndirimi: 0.15,
    yagmaCarpani: 1.0,
    dusmanMoralKaybiCarpani: 1.0,
  },
  acimasiz: {
    id: 'acimasiz',
    ad: 'Acımasız (Fatih)',
    kisaAd: 'Acımasız',
    baslangicOnuru: -30,
    renk: '#9e2a2b',
    arkaPlan: '#f6dede',
    ozet: 'Yağma ganimeti +%30 artar, düşmanların savaşta moral kaybı +%15 hızlanır.',
    sadakatBonusu: 0,
    ticaretCarpani: 1.0,
    diplomasiIndirimi: 0,
    yagmaCarpani: 1.3,
    dusmanMoralKaybiCarpani: 1.15,
  },
};

export const KISILIK_SIRASI = ['onurlu', 'kurnaz', 'acimasiz'];

export function kisilikVerisiAl(kisilikId) {
  return OYUNCU_KISILIKLERI[kisilikId] || OYUNCU_KISILIKLERI.onurlu;
}

export function onurEtiketiAl(onur) {
  if (onur >= 60) return { ad: 'Şanlı', renk: '#1f4e78', arkaPlan: '#dce7f2' };
  if (onur >= 20) return { ad: 'Onurlu', renk: '#2f6b4f', arkaPlan: '#dfeee6' };
  if (onur > -20) return { ad: 'Nötr', renk: '#5c4632', arkaPlan: '#efe6d2' };
  if (onur > -60) return { ad: 'Şüpheli', renk: '#92400e', arkaPlan: '#fef3c7' };
  return { ad: 'Zalim', renk: '#991b1b', arkaPlan: '#fee2e2' };
}

export function onurDegistir(durum, miktar) {
  const mevcut = typeof durum.onurPuani === 'number' ? durum.onurPuani : 0;
  durum.onurPuani = Math.max(-100, Math.min(100, Math.round(mevcut + miktar)));
  return durum.onurPuani;
}

export const MEVSIM_ETKILERI = {
  Bahar: {
    ad: 'Bahar',
    hareketCarpani: 1.0,
    erzakTuketimCarpani: 1.0,
    etiket: 'Normal Hız & Erzak',
    renk: '#2f6b4f',
  },
  Yaz: {
    ad: 'Yaz',
    hareketCarpani: 1.0,
    erzakTuketimCarpani: 1.0,
    etiket: 'Normal Hız & Erzak',
    renk: '#825711',
  },
  Sonbahar: {
    ad: 'Sonbahar',
    hareketCarpani: 0.96,
    erzakTuketimCarpani: 1.05,
    etiket: 'Hasat & Serin Rüzgar',
    renk: '#9a3412',
  },
  Kış: {
    ad: 'Kış',
    hareketCarpani: 0.8,
    erzakTuketimCarpani: 1.25,
    etiket: 'Hız -%20, Erzak +%25',
    renk: '#1f4e78',
  },
};

export const MADEN_TIPLERI = {
  altin: {
    id: 'altin',
    ad: 'Altın Madeni',
    kisaAd: 'Altın',
    gunlukAltin: 25,
    askerIndirimi: 0,
    renk: '#d99b26',
    acikRenk: '#fef3c7',
    ozet: 'Günlük +25 Altın hazine geliri',
  },
  demir: {
    id: 'demir',
    ad: 'Demir Ocağı',
    kisaAd: 'Demir',
    gunlukAltin: 0,
    askerIndirimi: 0.15,
    renk: '#475569',
    acikRenk: '#e2e8f0',
    ozet: 'Asker üretim maliyetinde -%15 indirim',
  },
};

export const BEY_EMIRLERI = [
  {
    id: 'kaleyi_savun',
    ad: 'Kaleyi Savun',
    aciklama: 'Kaleyi ve yakın köyleri düşman akınlarına karşı korur.',
  },
  {
    id: 'devriye',
    ad: 'Bölgede Devriye Gez',
    aciklama: 'Topraklarda devriye gezer ve haydut kamplarını temizler.',
  },
  {
    id: 'eslik_et',
    ad: 'Orduma Eşlik Et',
    aciklama: 'Ana ordunun yanında yürür ve seferlerde destek verir.',
  },
];

export const KERVAN_YAGMA_ONUR_CEZASI = -20;
export const HAYDUT_TEMIZLEME_ONUR_ODULU = 10;
export const KERVAN_KORUMA_ONUR_ODULU = 10;
export const HAYDUT_KOY_VERGI_CEZASI = 0.3;
export const HAYDUT_ETKI_MESAFESI = 230;

export function surluYerlesimMi(yerlesim) {
  return yerlesim?.tur === 'sehir' || yerlesim?.tur === 'kale';
}

export function askerMaliyetIndirimiHesapla(madenler, krallikId) {
  if (!Array.isArray(madenler) || !krallikId) return 0;
  const demirVarMi = madenler.some(
    (m) => m.tur === 'demir' && m.krallikId === krallikId
  );
  return demirVarMi ? 0.15 : 0;
}
