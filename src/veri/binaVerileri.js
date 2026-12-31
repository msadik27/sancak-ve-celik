import { birlikToplamiHesapla } from './birlikVerileri.js';

export const MAKS_BINA_SEVIYESI = 3;

export const TEMEL_GARNIZON_KAPASITESI = {
  sehir: 220,
  kale: 240,
  koy: 80,
};

export const MAKS_GONULLU_HAVUZU = {
  koy: 15,
  kale: 25,
  sehir: 40,
};

export const GONULLU_YENILENME = {
  koy: 2,
  kale: 3,
  sehir: 5,
};

// Kale saldırılarında sur seviyesine göre savunan tarafa verilen doğrudan hasar azaltma (%)
export const KALE_SUR_HASAR_AZALTMA = {
  0: 25,
  1: 35,
  2: 48,
  3: 60,
};

export const BINA_SIRASI = ['pazar_ciftlik', 'kisla', 'sur', 'demircilik'];

export const BINA_TANIMLARI = {
  pazar_ciftlik: {
    id: 'pazar_ciftlik',
    ad: 'Pazar / Çiftlik',
    aciklama: 'Günlük altın vergisi gelirini ve yerel erzak üretimini artırır.',
    seviyeler: [
      {
        seviye: 1,
        altinMaliyeti: 110,
        insaGunu: 6,
        ekAltin: 12,
        ekErzak: 8,
        etkiMetni: '+12 Altın/gün, +8 Erzak/gün',
      },
      {
        seviye: 2,
        altinMaliyeti: 200,
        insaGunu: 12,
        ekAltin: 26,
        ekErzak: 18,
        etkiMetni: '+26 Altın/gün, +18 Erzak/gün',
      },
      {
        seviye: 3,
        altinMaliyeti: 320,
        insaGunu: 20,
        ekAltin: 44,
        ekErzak: 30,
        etkiMetni: '+44 Altın/gün, +30 Erzak/gün',
      },
    ],
  },
  kisla: {
    id: 'kisla',
    ad: 'Kışla',
    aciklama: 'Asker yetiştirme hızını artırır ve üst seviye birliklerin kilidini açar.',
    seviyeler: [
      {
        seviye: 1,
        altinMaliyeti: 120,
        insaGunu: 6,
        egitimHizi: 1.0,
        acilanBirlik: 'Piyade',
        etkiMetni: 'Piyade eğitimi açılır (1.0x hız)',
      },
      {
        seviye: 2,
        altinMaliyeti: 220,
        insaGunu: 12,
        egitimHizi: 1.5,
        acilanBirlik: 'Okçu',
        etkiMetni: 'Okçu açılır (%50 hızlı eğitim)',
      },
      {
        seviye: 3,
        altinMaliyeti: 350,
        insaGunu: 20,
        egitimHizi: 2.0,
        acilanBirlik: 'Süvari',
        etkiMetni: 'Süvari açılır (%100 hızlı eğitim)',
      },
    ],
  },
  sur: {
    id: 'sur',
    ad: 'Sur / Tahkimat',
    aciklama: 'Yerleşimin savunma bonusunu ve maksimum garnizon kapasitesini artırır.',
    seviyeler: [
      {
        seviye: 1,
        altinMaliyeti: 130,
        insaGunu: 6,
        savunmaBonusu: 15,
        ekKapasite: 60,
        etkiMetni: '+%15 Savunma, +60 Garnizon Kapasitesi',
      },
      {
        seviye: 2,
        altinMaliyeti: 230,
        insaGunu: 12,
        savunmaBonusu: 35,
        ekKapasite: 130,
        etkiMetni: '+%35 Savunma, +130 Garnizon Kapasitesi',
      },
      {
        seviye: 3,
        altinMaliyeti: 360,
        insaGunu: 20,
        savunmaBonusu: 60,
        ekKapasite: 220,
        etkiMetni: '+%60 Savunma, +220 Garnizon Kapasitesi',
      },
    ],
  },
  demircilik: {
    id: 'demircilik',
    ad: 'Demircilik',
    aciklama: 'Yetiştirilen birliklerin saldırı ve zırh (savunma) gücüne kalıcı bonus verir.',
    seviyeler: [
      {
        seviye: 1,
        altinMaliyeti: 140,
        insaGunu: 6,
        saldiriBonusu: 2,
        savunmaBonusu: 2,
        etkiMetni: '+2 Saldırı, +2 Savunma (Zırh)',
      },
      {
        seviye: 2,
        altinMaliyeti: 240,
        insaGunu: 12,
        saldiriBonusu: 5,
        savunmaBonusu: 4,
        etkiMetni: '+5 Saldırı, +4 Savunma (Zırh)',
      },
      {
        seviye: 3,
        altinMaliyeti: 380,
        insaGunu: 20,
        saldiriBonusu: 9,
        savunmaBonusu: 7,
        etkiMetni: '+9 Saldırı, +7 Savunma (Zırh)',
      },
    ],
  },
};

export function varsayilanBinaSeviyeleri() {
  return {
    pazar_ciftlik: 0,
    kisla: 0,
    sur: 0,
    demircilik: 0,
  };
}

export function binaSeviyeVerisiAl(binaId, seviye) {
  const tanim = BINA_TANIMLARI[binaId];
  if (!tanim || seviye < 1 || seviye > MAKS_BINA_SEVIYESI) return null;
  return tanim.seviyeler[seviye - 1];
}

export function yerlesimDegerleriniHesapla(yerlesim) {
  const seviyeler = yerlesim.binaSeviyeleri || varsayilanBinaSeviyeleri();

  const pazarVerisi = binaSeviyeVerisiAl('pazar_ciftlik', seviyeler.pazar_ciftlik || 0);
  const kislaVerisi = binaSeviyeVerisiAl('kisla', seviyeler.kisla || 0);
  const surVerisi = binaSeviyeVerisiAl('sur', seviyeler.sur || 0);
  const demircilikVerisi = binaSeviyeVerisiAl('demircilik', seviyeler.demircilik || 0);

  const temelAltin = yerlesim.temelAltin ?? yerlesim.gunlukAltin ?? 0;
  const temelErzak = yerlesim.temelErzak ?? yerlesim.gunlukErzak ?? 0;
  const temelKapasite = TEMEL_GARNIZON_KAPASITESI[yerlesim.tur] || 80;
  const surSeviyesi = seviyeler.sur || 0;
  const kaleHasarAzaltma =
    yerlesim.tur === 'kale' || yerlesim.tur === 'sehir'
      ? KALE_SUR_HASAR_AZALTMA[surSeviyesi] ?? 25
      : 0;

  return {
    gunlukAltin: temelAltin + (pazarVerisi ? pazarVerisi.ekAltin : 0),
    gunlukErzak: temelErzak + (pazarVerisi ? pazarVerisi.ekErzak : 0),
    maksGarnizon: temelKapasite + (surVerisi ? surVerisi.ekKapasite : 0),
    savunmaBonusu: surVerisi ? surVerisi.savunmaBonusu : 0,
    kaleHasarAzaltma,
    kislaSeviyesi: seviyeler.kisla || 0,
    egitimHizi: kislaVerisi ? kislaVerisi.egitimHizi : 0,
    demircilikBonusu: {
      saldiri: demircilikVerisi ? demircilikVerisi.saldiriBonusu : 0,
      savunma: demircilikVerisi ? demircilikVerisi.savunmaBonusu : 0,
    },
  };
}

export function yerlesimIstatistikleriniSenkronla(yerlesim) {
  if (!yerlesim) return yerlesim;
  if (!yerlesim.binaSeviyeleri) {
    yerlesim.binaSeviyeleri = varsayilanBinaSeviyeleri();
  }
  const degerler = yerlesimDegerleriniHesapla(yerlesim);
  yerlesim.gunlukAltin = degerler.gunlukAltin;
  yerlesim.gunlukErzak = degerler.gunlukErzak;
  yerlesim.maksGarnizon = degerler.maksGarnizon;
  yerlesim.savunmaBonusu = degerler.savunmaBonusu;
  yerlesim.kaleHasarAzaltma = degerler.kaleHasarAzaltma;
  yerlesim.kislaSeviyesi = degerler.kislaSeviyesi;
  yerlesim.egitimHizi = degerler.egitimHizi;
  yerlesim.demircilikBonusu = degerler.demircilikBonusu;
  yerlesim.garnizon = birlikToplamiHesapla(yerlesim.garnizonBirlikleri);
  if (typeof yerlesim.sadakat !== 'number') {
    yerlesim.sadakat = 100;
  }
  if (typeof yerlesim.vergiMuafiyetGun !== 'number') {
    yerlesim.vergiMuafiyetGun = 0;
  }
  const maksGonullu = MAKS_GONULLU_HAVUZU[yerlesim.tur] || 15;
  yerlesim.maksGonullu = maksGonullu;
  if (typeof yerlesim.gonulluHavuzu !== 'number') {
    yerlesim.gonulluHavuzu = maksGonullu;
  } else {
    yerlesim.gonulluHavuzu = Math.max(0, Math.min(maksGonullu, yerlesim.gonulluHavuzu));
  }
  return yerlesim;
}
