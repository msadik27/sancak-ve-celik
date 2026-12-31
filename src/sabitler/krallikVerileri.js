export const HARITA_GENISLIK = 3200;
export const HARITA_YUKSEKLIK = 2200;
export const IZGARA_BOYUTU = 10;
export const IZGARA_SUTUN = HARITA_GENISLIK / IZGARA_BOYUTU; // 320
export const IZGARA_SATIR = HARITA_YUKSEKLIK / IZGARA_BOYUTU; // 220
export const DENIZ_SEVIYESI = 0.35;

export const KAMERA_MIN_OLCEK = 0.35;
export const KAMERA_MAKS_OLCEK = 2.0;

export const GUN_SURESI_SANIYE = 12.0; // 1x hızda 1 oyun günü = 12s, 2x = 6s, 3x = 4s
export const MEVSIM_GUN_SAYISI = 15;
export const MEVSIMLER = ['Bahar', 'Yaz', 'Sonbahar', 'Kış'];

export const BASLANGIC_KAYNAKLARI = {
  altin: 450,
  erzak: 600,
};

export const KRALLIK_TANIMLARI = [
  {
    id: 'kuzey_beyligi',
    ad: 'Kuzey Beyliği',
    oyuncuMu: true,
    renk: '#1f4e78',
    acikRenk: '#dce7f2',
    koyuRenk: '#163756',
    arma: 'yildiz',
    tercihAcisi: -Math.PI / 2,
    beyAdi: 'Karahan Bey',
    sehirHavuzu: ['Bozkurt Başşehri', 'Kuzeypayitaht', 'Akdoğan Şehri'],
    baskentHavuzu: ['Bozkurt Hisarı', 'Kuzeykale', 'Akdoğan Kalesi', 'Buzkaya Hisarı'],
    koyHavuzu: ['Akçapınar', 'Karadere', 'Çamlıbel', 'Buzluköy', 'Karyayla', 'Gökçebelen', 'Soğuksu'],
  },
  {
    id: 'kizil_sancak',
    ad: 'Kızıl Sancak',
    oyuncuMu: false,
    renk: '#9e2a2b',
    acikRenk: '#f6dede',
    koyuRenk: '#6f1b1c',
    arma: 'kilic',
    tercihAcisi: Math.PI * 0.22,
    beyAdi: 'Demir Bey',
    sehirHavuzu: ['Albayrak Şehri', 'Kızılpayitaht', 'Sancakbaşı'],
    baskentHavuzu: ['Albayrak Kalesi', 'Kızılhisar', 'Sancaktepe', 'Kızılburç Kalesi'],
    koyHavuzu: ['Kızılgüney', 'Çakmaklı', 'Koruköy', 'Ateşova', 'Kızılpınar', 'Alkaya', 'Kızılgeçit'],
  },
  {
    id: 'altin_ovakent',
    ad: 'Altın Ovakent',
    oyuncuMu: false,
    renk: '#b57c1e',
    acikRenk: '#f9eed7',
    koyuRenk: '#825711',
    arma: 'gunes',
    tercihAcisi: Math.PI * 0.68,
    beyAdi: 'Sarıca Bey',
    sehirHavuzu: ['Altınkent', 'Ovapayitaht', 'Güneşşehri'],
    baskentHavuzu: ['Altınbaşak Kalesi', 'Ovakent Hisarı', 'Güneşkale', 'Sarıburç Hisarı'],
    koyHavuzu: ['Sarıova', 'Bereketli', 'Başaklı', 'Değirmenköy', 'Buğdaylı', 'Altınoluk', 'Güneşyamaç'],
  },
  {
    id: 'demir_kale',
    ad: 'Demir Kale',
    oyuncuMu: false,
    renk: '#475569',
    acikRenk: '#e4e9ef',
    koyuRenk: '#2d3748',
    arma: 'kalkan',
    tercihAcisi: -Math.PI * 0.15,
    beyAdi: 'Turgut Bey',
    sehirHavuzu: ['Demirpayitaht', 'Çelikşehri', 'Örskent'],
    baskentHavuzu: ['Demirhisar', 'Çelikkale', 'Örskale', 'Karaburç Kalesi'],
    koyHavuzu: ['Çeliktaş', 'Madenköy', 'Kayabaşı', 'Bakırpınar', 'Taşlıbel', 'Demirgeçit', 'Bozkaya'],
  },
  {
    id: 'bati_birligi',
    ad: 'Batı Birliği',
    oyuncuMu: false,
    renk: '#2f6b4f',
    acikRenk: '#dfeee6',
    koyuRenk: '#1e4835',
    arma: 'agac',
    tercihAcisi: Math.PI * 0.98,
    beyAdi: 'Yelken Bey',
    sehirHavuzu: ['Yeşilyurt Şehri', 'Limankent', 'Zümrütpayitaht'],
    baskentHavuzu: ['Yeşilyurt Kalesi', 'Batıkale', 'Zümrüthisar', 'Lodos Kalesi'],
    koyHavuzu: ['Kıyıbeyi', 'Meşeli', 'Yelkenköy', 'Gölpınar', 'Defneova', 'Çınarlı', 'Meltemköy'],
  },
];

export const KARA_ORDU_KRALLIK_ID = 'kara_ordu';

export const KARA_ORDU_TANIMI = {
  id: KARA_ORDU_KRALLIK_ID,
  ad: 'Kara Ordu',
  oyuncuMu: false,
  istilaciMi: true,
  renk: '#1c1917',
  acikRenk: '#fee2e2',
  koyuRenk: '#09090b',
  arma: 'kilic',
  beyAdi: 'Kara Noyan',
};

export const KRALLIK_HARITASI = {
  ...Object.fromEntries(KRALLIK_TANIMLARI.map((krallik) => [krallik.id, krallik])),
  [KARA_ORDU_KRALLIK_ID]: KARA_ORDU_TANIMI,
};

export const OYUNCU_KRALLIK_ID = 'kuzey_beyligi';

export function tarihBilgisiAl(toplamGun) {
  const guvenliGun = Math.max(1, Math.floor(toplamGun));
  const yilGunu = MEVSIM_GUN_SAYISI * MEVSIMLER.length;
  const sifirIndeks = guvenliGun - 1;
  const yil = Math.floor(sifirIndeks / yilGunu) + 1;
  const yilIcinde = sifirIndeks % yilGunu;
  const mevsimIndeks = Math.floor(yilIcinde / MEVSIM_GUN_SAYISI);
  const mevsimGunu = (yilIcinde % MEVSIM_GUN_SAYISI) + 1;
  const mevsim = MEVSIMLER[mevsimIndeks];
  return {
    yil,
    mevsim,
    mevsimGunu,
    metin: `${yil}. Yıl - ${mevsim}, ${mevsimGunu}. Gün`,
  };
}

export function tarihMetniOlustur(toplamGun) {
  return tarihBilgisiAl(toplamGun).metin;
}
