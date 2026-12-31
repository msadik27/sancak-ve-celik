import { seviyeAtlamaSesiCal } from '../servisler/sesMotoru.js';

export const XP_ODULLERI = {
  meydanSavasi: 30,
  haydutKampi: 30,
  kaleSehirFethi: 60,
  binaTamamlama: 20,
  diplomasiAnlasma: 25,
  evlilik: 25,
};

export function gerekenXpHesapla(seviye = 1) {
  const s = Math.max(1, Math.floor(seviye));
  return 100 + (s - 1) * 75; // 1→2: 100, 2→3: 175, 3→4: 250...
}

export const YETENEK_KOLLARI = [
  {
    id: 'savasci',
    ad: 'Savaşçı',
    altBaslik: 'Savaş ve Kuşatma Ustalığı',
    renk: '#9e2a2b',
    acikRenk: '#f6dede',
    kenarlik: '#dc2626',
    yetenekler: [
      {
        id: 'demir_disiplin',
        kol: 'savasci',
        kademe: 1,
        oncekiId: null,
        ad: 'Demir Disiplin',
        aciklama: 'Tüm birliklerin 2D savaş alanındaki saldırı ve savunma gücü +%10 artar.',
      },
      {
        id: 'kusatma_ustasi',
        kol: 'savasci',
        kademe: 2,
        oncekiId: 'demir_disiplin',
        ad: 'Kuşatma Ustası',
        aciklama: 'Kale kapısına verilen hasar +%25 artar; kuşatma kampında düşman erzağı 1.5x hızlı tükenir.',
      },
      {
        id: 'efsanevi_komutan',
        kol: 'savasci',
        kademe: 3,
        oncekiId: 'kusatma_ustasi',
        ad: 'Efsanevi Komutan',
        aciklama: 'Savaş başında ordu morali +15 yüksek başlar ve savaş sonrası terfi ihtimali +%15 artar.',
      },
    ],
  },
  {
    id: 'ekonomist',
    ad: 'Ekonomist',
    altBaslik: 'Hazine, Mimari ve Lojistik',
    renk: '#825711',
    acikRenk: '#f9eed7',
    kenarlik: '#b57c1e',
    yetenekler: [
      {
        id: 'verimli_vergi',
        kol: 'ekonomist',
        kademe: 1,
        oncekiId: null,
        ad: 'Verimli Vergi',
        aciklama: 'Tüm yerleşimlerin günlük altın vergisi ve maden gelirleri +%15 artar.',
      },
      {
        id: 'usta_mimar',
        kol: 'ekonomist',
        kademe: 2,
        oncekiId: 'verimli_vergi',
        ad: 'Usta Mimar',
        aciklama: 'Tüm bina inşa maliyetleri -%20 azalır ve inşa süreleri 1 gün kısalır (min. 1 gün).',
      },
      {
        id: 'lojistik_dehasi',
        kol: 'ekonomist',
        kademe: 3,
        oncekiId: 'usta_mimar',
        ad: 'Lojistik Dehası',
        aciklama: 'Orduların günlük altın maaşı ve erzak tüketimi -%20 azalır; kış hız cezası yarıya iner.',
      },
    ],
  },
  {
    id: 'diplomat',
    ad: 'Diplomat',
    altBaslik: 'Elçilik, Yönetim ve İttifaklar',
    renk: '#1f4e78',
    acikRenk: '#dce7f2',
    kenarlik: '#4338ca',
    yetenekler: [
      {
        id: 'etkili_elciler',
        kol: 'diplomat',
        kademe: 1,
        oncekiId: null,
        ad: 'Etkili Elçiler',
        aciklama: 'Tüm yapay zeka krallarla yapılan olumlu görüşmelerde ilişki artışı +%25 yükselir.',
      },
      {
        id: 'adil_yonetim',
        kol: 'diplomat',
        kademe: 2,
        oncekiId: 'etkili_elciler',
        ad: 'Adil Yönetim',
        aciklama: 'Yeni fethedilen kalelerin başlangıç sadakati %50 olur ve günlük sadakat artışı hızlanır.',
      },
      {
        id: 'buyuk_ittifak',
        kol: 'diplomat',
        kademe: 3,
        oncekiId: 'adil_yonetim',
        ad: 'Büyük İttifak',
        aciklama: 'Eşten takviye bekleme süresi yarıya iner (8 gün) ve koalisyon eşiği %55’e yükselir.',
      },
    ],
  },
];

export const TUM_YETENEKLER = Object.fromEntries(
  YETENEK_KOLLARI.flatMap((kol) => kol.yetenekler.map((y) => [y.id, y]))
);

export function yetenekAcikMi(acikYetenekler, yetenekId) {
  return Array.isArray(acikYetenekler) && acikYetenekler.includes(yetenekId);
}

export function yetenekAcilabilirMi(acikYetenekler, yetenekId, yetenekPuani) {
  if ((yetenekPuani || 0) <= 0) return false;
  const yetenek = TUM_YETENEKLER[yetenekId];
  if (!yetenek) return false;
  if (yetenekAcikMi(acikYetenekler, yetenekId)) return false;
  if (yetenek.oncekiId && !yetenekAcikMi(acikYetenekler, yetenek.oncekiId)) {
    return false;
  }
  return true;
}

/**
 * Hükümdara XP ekler; gerekirse bir veya birden fazla seviye atlatır.
 */
export function hukumdarTecrubeEkle(durum, miktar, bildirimEkle = null) {
  if (!durum || !miktar || miktar <= 0) return { seviyeAtladiMi: false, kazanilanSeviye: 0 };
  if (typeof durum.hukumdarSeviye !== 'number') durum.hukumdarSeviye = 1;
  if (typeof durum.hukumdarTecrube !== 'number') durum.hukumdarTecrube = 0;
  if (typeof durum.yetenekPuani !== 'number') durum.yetenekPuani = 0;

  durum.hukumdarTecrube += Math.round(miktar);
  let kazanilanSeviye = 0;

  while (durum.hukumdarTecrube >= gerekenXpHesapla(durum.hukumdarSeviye)) {
    durum.hukumdarTecrube -= gerekenXpHesapla(durum.hukumdarSeviye);
    durum.hukumdarSeviye += 1;
    durum.yetenekPuani += 1;
    kazanilanSeviye += 1;
  }

  if (kazanilanSeviye > 0) {
    seviyeAtlamaSesiCal();
    if (typeof bildirimEkle === 'function') {
      bildirimEkle(
        durum,
        'insaat',
        'Hükümdar Seviye Atladı!',
        `Seviye ${durum.hukumdarSeviye} oldunuz (+${kazanilanSeviye} Yetenek Puanı).`
      );
    }
  }

  return {
    seviyeAtladiMi: kazanilanSeviye > 0,
    kazanilanSeviye,
    yeniSeviye: durum.hukumdarSeviye,
    yeniTecrube: durum.hukumdarTecrube,
  };
}
