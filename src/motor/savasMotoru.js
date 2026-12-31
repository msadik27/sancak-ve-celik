import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import {
  kilicCarpismasiCal,
  kocbasiDarbeSesiCal,
  mancinikAtisSesiCal,
  mancinikCarpmaSesiCal,
  okAtisiSesiCal,
} from '../servisler/sesMotoru.js';
import { KUSATMA_SILAH_TANIMLARI } from '../veri/kusatmaSilahVerileri.js';
import {
  araziBilgisiAl,
  araziHizCarpaniAl,
  araziSavunmaCarpaniAl,
} from '../veri/araziVerileri.js';
import {
  BIRLIK_SIRASI,
  birlikToplamiHesapla,
  bonusluIstatistikHesapla,
  seviyeDagiliminiSenkronla,
  seviyeGucCarpani,
} from '../veri/birlikVerileri.js';
import { kisilikVerisiAl } from '../veri/kisilikVerileri.js';
import { yetenekAcikMi } from '../veri/yetenekVerileri.js';
import {
  BOZGUN_MORAL_ESIGI,
  DIZILIS_TANIMLARI,
  SAVAS_GENISLIK,
  SAVAS_YUKSEKLIK,
  TAS_KAGIT_MAKAS,
  ganimetHesapla,
} from '../veri/savasVerileri.js';

const SUR_HATTI_X = 885;
const KAPI_UST_Y = 275;
const KAPI_ALT_Y = 425;

function aralikta(deger, alt, ust) {
  return Math.max(alt, Math.min(ust, deger));
}

function dagitY(indeks, adet, ustY, altY) {
  if (adet <= 1) return (ustY + altY) / 2;
  return ustY + (indeks / (adet - 1)) * (altY - ustY);
}

function birlikKopyala(birlikler) {
  const sonuc = { toplam: 0 };
  for (const tur of BIRLIK_SIRASI) {
    const adet = Math.max(0, Math.round(birlikler?.[tur] || 0));
    sonuc[tur] = adet;
    sonuc.toplam += adet;
  }
  return sonuc;
}

function izgaraOlustur(birimler, xBas, sutunAralik, ustY, altY, sutunSayisi) {
  const adet = birimler.length;
  if (adet === 0) return;
  const satirSayisi = Math.ceil(adet / sutunSayisi);

  for (let i = 0; i < adet; i++) {
    const sutun = Math.floor(i / satirSayisi);
    const satir = i % satirSayisi;
    const buSutundakiAdet = Math.min(satirSayisi, adet - sutun * satirSayisi);
    const x = xBas + sutun * sutunAralik;
    const y = dagitY(satir, buSutundakiAdet, ustY, altY);
    birimler[i].x = x;
    birimler[i].y = y;
    birimler[i].siperX = x;
    birimler[i].siperY = y;
    birimler[i].kanatHedefi = null;
  }
}

function olcekliBirimlerUret(
  taraf,
  birlikler,
  bonuslar,
  askerOlcegi,
  surSavunmaBonusu,
  araziTuru,
  sayacRef,
  birlikSeviyeleri = null,
  acikYetenekler = null
) {
  const birimler = [];
  const surCarpani = taraf === 'dusman' && surSavunmaBonusu > 0 ? 1 + surSavunmaBonusu / 100 : 1;
  const arazi = araziBilgisiAl(araziTuru);
  const senkronSeviyeler = seviyeDagiliminiSenkronla(birlikler, birlikSeviyeleri);
  const demirDisiplinCarpani =
    taraf === 'oyuncu' && yetenekAcikMi(acikYetenekler, 'demir_disiplin') ? 1.1 : 1.0;

  for (const tur of BIRLIK_SIRASI) {
    const toplamAsker = Math.max(0, Math.round(birlikler?.[tur] || 0));
    if (toplamAsker === 0) continue;

    const birimSayisi = Math.max(1, Math.ceil(toplamAsker / askerOlcegi));
    const istatistik = bonusluIstatistikHesapla(tur, bonuslar);
    const sev = senkronSeviyeler[tur] || { 1: toplamAsker, 2: 0, 3: 0 };
    const s3Esik = Math.round((sev[3] / Math.max(1, toplamAsker)) * birimSayisi);
    const s2Esik =
      s3Esik + Math.round((sev[2] / Math.max(1, toplamAsker)) * birimSayisi);
    let dagitilan = 0;

    for (let i = 0; i < birimSayisi; i++) {
      const kalanBirim = birimSayisi - i;
      const temsilAsker =
        kalanBirim === 1
          ? toplamAsker - dagitilan
          : Math.min(askerOlcegi, toplamAsker - dagitilan);
      dagitilan += temsilAsker;

      const seviye = i < s3Esik ? 3 : i < s2Esik ? 2 : 1;
      const rutbeCarpani = seviyeGucCarpani(seviye);

      // Birim hızlarını 1200x700 piksel savaş alanına ve arazi çarpanına göre ölçekle
      const hizBaz =
        tur === 'suvari'
          ? istatistik.hiz * 20.5
          : tur === 'okcu'
          ? istatistik.hiz * 14.5
          : istatistik.hiz * 15.2;
      const alanHizi = hizBaz * araziHizCarpaniAl(araziTuru, tur);

      const savasMenzili =
        tur === 'okcu'
          ? istatistik.menzil * 2.0 * arazi.carpanlar.okcuMenzil
          : istatistik.menzil;

      const maksCan =
        istatistik.can *
        rutbeCarpani *
        (0.65 + (temsilAsker / askerOlcegi) * 0.35);

      birimler.push({
        id: `br_${taraf}_${tur}_${sayacRef.deger++}`,
        taraf,
        tur,
        seviye,
        temsilAsker,
        maksTemsilAsker: temsilAsker,
        x: taraf === 'oyuncu' ? 280 : 920,
        y: SAVAS_YUKSEKLIK / 2,
        vx: 0,
        vy: 0,
        aci: taraf === 'oyuncu' ? 0 : Math.PI,
        bazSaldiri: istatistik.saldiri * rutbeCarpani * demirDisiplinCarpani,
        bazSavunma:
          istatistik.savunma *
          rutbeCarpani *
          demirDisiplinCarpani *
          surCarpani *
          araziSavunmaCarpaniAl(araziTuru, tur),
        hiz: alanHizi,
        savasMenzili,
        maksCan,
        can: maksCan,
        saldiriBekleme: Math.random() * 0.35,
        ilkHucumHazir: tur === 'suvari',
        yavaslamaSuresi: 0,
        vurulmaParlamasi: 0,
        oldurmeSayisi: 0,
        bozgundaMi: false,
        hayattaMi: true,
        siperX: taraf === 'oyuncu' ? 280 : 920,
        siperY: SAVAS_YUKSEKLIK / 2,
        kanatHedefi: null,
        kanatUlasildiMi: false,
      });
    }
  }

  return birimler;
}

function dusmanDizilisiniUygula(birimler, kusatmaMi, kusatmaTuru = null) {
  const piyadeler = birimler.filter((b) => b.tur === 'piyade');
  const okcular = birimler.filter((b) => b.tur === 'okcu');
  const suvariler = birimler.filter((b) => b.tur === 'suvari');

  if (kusatmaMi && kusatmaTuru === 'kale') {
    // Savunan okçular doğrudan sur üstünde konumlanır (+%25 menzil, -%50 alınan hasar)
    izgaraOlustur(okcular, 896, 18, 92, 608, 2);
    for (const okcu of okcular) {
      okcu.surUstundeMi = true;
      okcu.savasMenzili *= 1.25;
    }
    // Savunan piyadeler kapının hemen arkasında barikat kurar
    izgaraOlustur(piyadeler, 942, 22, 265, 435, 2);
    izgaraOlustur(suvariler, 1020, 24, 210, 490, 2);
  } else if (kusatmaMi) {
    // Köy baskını: ahşap çit arkasında savunma
    izgaraOlustur(piyadeler, 912, 22, 245, 455, 2);
    izgaraOlustur(okcular, 965, 22, 165, 535, 2);
    izgaraOlustur(suvariler, 1030, 24, 220, 480, 2);
  } else {
    izgaraOlustur(piyadeler, 835, 24, 175, 525, 2);
    izgaraOlustur(okcular, 935, 24, 185, 515, 2);

    const ust = suvariler.slice(0, Math.ceil(suvariler.length / 2));
    const alt = suvariler.slice(Math.ceil(suvariler.length / 2));
    izgaraOlustur(ust, 905, 24, 88, 165, 2);
    izgaraOlustur(alt, 905, 24, 535, 612, 2);
  }
}

/**
 * Hazırlık aşamasında oyuncu dizilişini anında uygular.
 */
export function dizilisUygula(savasDurumu, dizilisId) {
  const tanim = DIZILIS_TANIMLARI[dizilisId] || DIZILIS_TANIMLARI.kalkan_duvari;
  savasDurumu.dizilisId = tanim.id;

  const oyuncular = savasDurumu.birimler.filter((b) => b.taraf === 'oyuncu');
  const piyadeler = oyuncular.filter((b) => b.tur === 'piyade' || b.tur === 'kuzeyBaltacisi');
  const okcular = oyuncular.filter((b) => b.tur === 'okcu');
  const suvariler = oyuncular.filter(
    (b) => b.tur === 'suvari' || b.tur === 'agirSovalye' || b.tur === 'atliOkcu'
  );

  for (const b of oyuncular) {
    b.aci = 0;
    b.kanatHedefi = null;
    b.kanatUlasildiMi = false;
  }

  if (tanim.id === 'kalkan_duvari') {
    izgaraOlustur(piyadeler, 340, -22, 175, 525, 2);
    izgaraOlustur(okcular, 252, -22, 185, 515, 2);
    izgaraOlustur(suvariler, 165, -24, 260, 440, 2);
  } else if (tanim.id === 'kanat_kusatmasi') {
    izgaraOlustur(piyadeler, 332, -22, 235, 465, 2);
    izgaraOlustur(okcular, 238, -22, 245, 455, 2);

    const ust = suvariler.slice(0, Math.ceil(suvariler.length / 2));
    const alt = suvariler.slice(Math.ceil(suvariler.length / 2));
    izgaraOlustur(ust, 295, -26, 76, 142, 2);
    izgaraOlustur(alt, 295, -26, 558, 624, 2);
    for (const s of ust) {
      s.kanatHedefi = { x: 830, y: 92 };
    }
    for (const s of alt) {
      s.kanatHedefi = { x: 830, y: 608 };
    }
  } else if (tanim.id === 'okcu_yagmuru') {
    izgaraOlustur(okcular, 262, -22, 108, 592, 2);
    izgaraOlustur(piyadeler, 355, -22, 145, 555, 2);

    const ust = suvariler.slice(0, Math.ceil(suvariler.length / 2));
    const alt = suvariler.slice(Math.ceil(suvariler.length / 2));
    izgaraOlustur(ust, 190, -24, 108, 168, 2);
    izgaraOlustur(alt, 190, -24, 532, 592, 2);
  }
}

function oyuncuBirimEmriAl(savasDurumu, tur) {
  if (tur === 'piyade' || tur === 'kuzeyBaltacisi') {
    return savasDurumu.piyadeEmri || 'hucum';
  }
  if (tur === 'okcu') return savasDurumu.okcuEmri || 'hucum';
  if (tur === 'suvari' || tur === 'atliOkcu' || tur === 'agirSovalye') {
    return savasDurumu.suvariEmri || 'hucum';
  }
  return 'hucum';
}

/**
 * Seçili birlik grubuna ('tumu', 'piyade', 'okcu', 'suvari') emir atar.
 */
export function birlikEmriAta(savasDurumu, grupId, emirId) {
  if (!savasDurumu) return;
  const turler =
    grupId === 'tumu' ? ['piyade', 'okcu', 'suvari'] : [grupId];

  for (const tur of turler) {
    if (tur === 'piyade') savasDurumu.piyadeEmri = emirId;
    else if (tur === 'okcu') savasDurumu.okcuEmri = emirId;
    else if (tur === 'suvari') savasDurumu.suvariEmri = emirId;
  }

  if (emirId === 'savunma') {
    for (const b of savasDurumu.birimler) {
      if (
        b.taraf === 'oyuncu' &&
        b.hayattaMi &&
        !b.bozgundaMi &&
        turler.includes(b.tur)
      ) {
        b.siperX = aralikta(b.x, 45, SAVAS_GENISLIK - 65);
        b.siperY = aralikta(b.y, 40, SAVAS_YUKSEKLIK - 40);
      }
    }
  }

  if (emirId !== 'geri_cekil') {
    savasDurumu.geriCekilmeBasladi = false;
    savasDurumu.geriCekilmeSuresi = 0;
  }
}

function araziDetaylariOlustur(araziTuru, kusatmaMi, rnd) {
  const detay = {
    otlar: [],
    agaclar: [],
    kayalar: [],
    karYiginlari: [],
    karTaneleri: [],
    catlaklar: [],
    tozZerrecikleri: [],
  };

  if (araziTuru === 'acik_ova') {
    for (let i = 0; i < 88; i++) {
      detay.otlar.push({
        x: 34 + rnd() * (SAVAS_GENISLIK - 68),
        y: 34 + rnd() * (SAVAS_YUKSEKLIK - 68),
        boy: 7 + rnd() * 7,
        faz: rnd() * Math.PI * 2,
        renk: rnd() > 0.45 ? '#557d3e' : '#6f9750',
      });
    }
  } else if (araziTuru === 'orman') {
    let deneme = 0;
    while (detay.agaclar.length < 22 && deneme < 600) {
      deneme++;
      const x = 68 + rnd() * (SAVAS_GENISLIK - 136);
      const y = 62 + rnd() * (SAVAS_YUKSEKLIK - 124);
      if (kusatmaMi && Math.abs(x - SUR_HATTI_X) < 72) continue;
      if (detay.agaclar.some((a) => Math.hypot(x - a.x, y - a.y) < 105)) continue;
      detay.agaclar.push({
        x,
        y,
        r: 30 + rnd() * 18,
        faz: rnd() * Math.PI * 2,
        ton: rnd(),
      });
    }
  } else if (araziTuru === 'tepe') {
    for (let i = 0; i < 24; i++) {
      const kenar = i % 4;
      let x = 50 + rnd() * (SAVAS_GENISLIK - 100);
      let y = 50 + rnd() * (SAVAS_YUKSEKLIK - 100);
      if (kenar === 0) y = 38 + rnd() * 95;
      else if (kenar === 1) y = SAVAS_YUKSEKLIK - 38 - rnd() * 95;
      else if (kenar === 2) x = 40 + rnd() * 120;
      else x = SAVAS_GENISLIK - 40 - rnd() * 120;

      if (kusatmaMi && Math.abs(x - SUR_HATTI_X) < 55) continue;
      detay.kayalar.push({
        x,
        y,
        r: 12 + rnd() * 16,
        aci: rnd() * Math.PI * 2,
      });
    }
  } else if (araziTuru === 'karli_yayla') {
    for (let i = 0; i < 26; i++) {
      detay.karYiginlari.push({
        x: 50 + rnd() * (SAVAS_GENISLIK - 100),
        y: 50 + rnd() * (SAVAS_YUKSEKLIK - 100),
        rx: 28 + rnd() * 52,
        ry: 10 + rnd() * 18,
        aci: (rnd() - 0.5) * 0.4,
      });
    }
    for (let i = 0; i < 95; i++) {
      detay.karTaneleri.push({
        x: rnd() * SAVAS_GENISLIK,
        y: rnd() * SAVAS_YUKSEKLIK,
        r: 1.5 + rnd() * 2.4,
        hizX: 24 + rnd() * 32,
        hizY: 42 + rnd() * 48,
        faz: rnd() * Math.PI * 2,
      });
    }
  } else if (araziTuru === 'bozkir') {
    for (let i = 0; i < 30; i++) {
      const x = 60 + rnd() * (SAVAS_GENISLIK - 120);
      const y = 60 + rnd() * (SAVAS_YUKSEKLIK - 120);
      const kollar = [];
      const kolSayisi = 3 + Math.floor(rnd() * 2);
      for (let k = 0; k < kolSayisi; k++) {
        const aci = (k / kolSayisi) * Math.PI * 2 + (rnd() - 0.5) * 0.6;
        const uz1 = 10 + rnd() * 18;
        const uz2 = uz1 + 10 + rnd() * 16;
        const sapma = (rnd() - 0.5) * 0.45;
        kollar.push([
          { x: Math.cos(aci) * uz1, y: Math.sin(aci) * uz1 },
          { x: Math.cos(aci + sapma) * uz2, y: Math.sin(aci + sapma) * uz2 },
        ]);
      }
      detay.catlaklar.push({ x, y, kollar });
    }
    for (let i = 0; i < 65; i++) {
      detay.tozZerrecikleri.push({
        x: rnd() * SAVAS_GENISLIK,
        y: rnd() * SAVAS_YUKSEKLIK,
        r: 1.2 + rnd() * 2.0,
        hizX: 55 + rnd() * 80,
        hizY: 8 + rnd() * 16,
        faz: rnd() * Math.PI * 2,
        uzunluk: 6 + rnd() * 12,
      });
    }
  }

  return detay;
}

/**
 * 2D savaş simülasyonu durumunu oluşturur.
 */
export function savasDurumuOlustur(
  karsilasma,
  baslangicDizilisi = 'kalkan_duvari',
  araziTuruParam = null
) {
  const araziBilgisi = araziBilgisiAl(araziTuruParam || karsilasma?.araziTuru);
  const araziTuru = araziBilgisi.id;
  const oyuncuBaslangic = birlikKopyala(karsilasma.oyuncuBirlikleri);
  const dusmanBaslangic = birlikKopyala(karsilasma.dusmanBirlikleri);
  const maksAsker = Math.max(oyuncuBaslangic.toplam, dusmanBaslangic.toplam, 1);
  const askerOlcegi =
    maksAsker <= 90 ? 1 : maksAsker <= 190 ? 2 : Math.ceil(maksAsker / 85);

  const sayacRef = { deger: 1 };
  const oyuncuBirimleri = olcekliBirimlerUret(
    'oyuncu',
    oyuncuBaslangic,
    karsilasma.oyuncuBonuslari || { saldiri: 0, savunma: 0 },
    askerOlcegi,
    0,
    araziTuru,
    sayacRef,
    karsilasma.oyuncuBirlikSeviyeleri || null,
    karsilasma.acikYetenekler || null
  );
  const dusmanBirimleri = olcekliBirimlerUret(
    'dusman',
    dusmanBaslangic,
    karsilasma.dusmanBonuslari || { saldiri: 0, savunma: 0 },
    askerOlcegi,
    karsilasma.kusatmaMi ? karsilasma.surSavunmaBonusu || 0 : 0,
    araziTuru,
    sayacRef,
    karsilasma.dusmanBirlikSeviyeleri || null
  );

  const kusatmaMi = Boolean(karsilasma.kusatmaMi);
  const kusatmaTuru = kusatmaMi ? karsilasma.yerlesimTuru || 'koy' : null;
  const surSeviyesi = karsilasma.surSeviyesi ?? 0;
  const kapiMaksCani = kusatmaMi
    ? karsilasma.kapiMaksCani ||
      (kusatmaTuru === 'kale' ? [200, 450, 750, 1200][surSeviyesi] ?? 200 : 160)
    : 0;

  dusmanDizilisiniUygula(dusmanBirimleri, kusatmaMi, kusatmaTuru);

  // Savaş alanı dekoratif lekeler ve arazi detayları (deterministik)
  const araziSusleri = [];
  let t = (karsilasma.id?.length || 7) * 997 + oyuncuBaslangic.toplam * 31;
  const rnd = () => {
    t = (t * 1664525 + 1013904223) >>> 0;
    return t / 4294967296;
  };
  for (let i = 0; i < 48; i++) {
    araziSusleri.push({
      x: 40 + rnd() * (SAVAS_GENISLIK - 80),
      y: 40 + rnd() * (SAVAS_YUKSEKLIK - 80),
      r: 8 + rnd() * 24,
      tur: rnd() > 0.3 ? 'cimen' : 'tas',
    });
  }
  const araziDetaylari = araziDetaylariOlustur(
    araziTuru,
    Boolean(karsilasma.kusatmaMi),
    rnd
  );

  const savasDurumu = {
    karsilasma,
    araziTuru,
    dizilisId: baslangicDizilisi,
    piyadeEmri: 'hucum',
    okcuEmri: 'hucum',
    suvariEmri: 'hucum',
    seciliBirlikGrubu: 'tumu',
    savasHizi: 1,
    askerOlcegi,
    gecenSure: 0,
    kapanisSayaci: 0,
    bittiMi: false,
    geriCekilmeBasladi: false,
    geriCekilmeSuresi: 0,
    kazanan: null,
    oyuncuBaslangic,
    dusmanBaslangic,
    oyuncuBaslangicMorali: Math.min(
      115,
      aralikta(karsilasma.oyuncuBaslangicMorali ?? 100, 35, 100) +
        (yetenekAcikMi(karsilasma.acikYetenekler, 'efsanevi_komutan') ? 15 : 0)
    ),
    oyuncuMoral: Math.min(
      115,
      aralikta(karsilasma.oyuncuBaslangicMorali ?? 100, 35, 100) +
        (yetenekAcikMi(karsilasma.acikYetenekler, 'efsanevi_komutan') ? 15 : 0)
    ),
    dusmanMoral: 100,
    oyuncuSonKayipSkoru: 0,
    dusmanSonKayipSkoru: 0,
    birimler: [...oyuncuBirimleri, ...dusmanBirimleri],
    oklar: [],
    kayalar: [],
    saplananOklar: [],
    kocbasi:
      kusatmaMi && karsilasma.kusatmaSilahlari?.kocbasi
        ? {
            aktif: true,
            x: 380,
            y: (KAPI_UST_Y + KAPI_ALT_Y) / 2,
            can: KUSATMA_SILAH_TANIMLARI.kocbasi.can,
            maksCan: KUSATMA_SILAH_TANIMLARI.kocbasi.can,
            bekleme: 0.4,
            vurusAnim: 0,
            durduMu: false,
          }
        : null,
    mancinik:
      kusatmaMi && karsilasma.kusatmaSilahlari?.mancinik
        ? {
            aktif: true,
            x: 118,
            y: (KAPI_UST_Y + KAPI_ALT_Y) / 2,
            bekleme: 1.6,
            kolAnim: 0,
          }
        : null,
    ekstraDusmanMoralCezasi: 0,
    parcaciklar: [],
    dusenIzleri: [],
    araziSusleri,
    araziDetaylari,
    kusatmaTuru,
    kapiMaksCani,
    kapiCani: kapiMaksCani,
    kapiKirildiMi: !kusatmaMi,
    kapiVurulmaParlamasi: 0,
    sarsintiSiddeti: 0,
    sonuc: null,
  };

  dizilisUygula(savasDurumu, baslangicDizilisi);
  return savasDurumu;
}

function kalanAskerleriHesapla(birimler, taraf, baslangic) {
  const kalan = {
    piyade: 0,
    okcu: 0,
    suvari: 0,
    atliOkcu: 0,
    kuzeyBaltacisi: 0,
    agirSovalye: 0,
  };
  for (const b of birimler) {
    if (b.taraf !== taraf || !b.hayattaMi) continue;
    const oran = aralikta(b.can / Math.max(1, b.maksCan), 0.15, 1);
    const hayattaSayi = Math.max(1, Math.round(b.temsilAsker * oran));
    kalan[b.tur] = (kalan[b.tur] || 0) + hayattaSayi;
  }

  kalan.piyade = Math.min(baslangic.piyade, kalan.piyade);
  kalan.okcu = Math.min(baslangic.okcu, kalan.okcu);
  kalan.suvari = Math.min(baslangic.suvari, kalan.suvari);
  kalan.toplam = kalan.piyade + kalan.okcu + kalan.suvari;
  return kalan;
}

function kayipHesapla(baslangic, kalan) {
  const piyade = Math.max(0, baslangic.piyade - kalan.piyade);
  const okcu = Math.max(0, baslangic.okcu - kalan.okcu);
  const suvari = Math.max(0, baslangic.suvari - kalan.suvari);
  return {
    piyade,
    okcu,
    suvari,
    toplam: piyade + okcu + suvari,
  };
}

export function savasCanliOzetiAl(savasDurumu) {
  let oyuncuAsker = 0;
  let dusmanAsker = 0;
  for (const b of savasDurumu.birimler) {
    if (!b.hayattaMi || b.bozgundaMi) continue;
    const miktar = Math.max(1, Math.round(b.temsilAsker * aralikta(b.can / b.maksCan, 0.2, 1)));
    if (b.taraf === 'oyuncu') oyuncuAsker += miktar;
    else dusmanAsker += miktar;
  }
  return {
    oyuncuAsker: Math.min(savasDurumu.oyuncuBaslangic.toplam, oyuncuAsker),
    dusmanAsker: Math.min(savasDurumu.dusmanBaslangic.toplam, dusmanAsker),
    oyuncuMoral: Math.round(savasDurumu.oyuncuMoral),
    dusmanMoral: Math.round(savasDurumu.dusmanMoral),
    bittiMi: savasDurumu.bittiMi,
  };
}

export function savasSonucuHesapla(savasDurumu) {
  const oyuncuKalan = kalanAskerleriHesapla(
    savasDurumu.birimler,
    'oyuncu',
    savasDurumu.oyuncuBaslangic
  );
  const dusmanKalan = kalanAskerleriHesapla(
    savasDurumu.birimler,
    'dusman',
    savasDurumu.dusmanBaslangic
  );

  // Eğer geri çekilindiyse savaşta kaçarken ölenler dışındaki tüm birimler korunur
  const oyuncuKayiplari = kayipHesapla(savasDurumu.oyuncuBaslangic, oyuncuKalan);
  const dusmanKayiplari = kayipHesapla(savasDurumu.dusmanBaslangic, dusmanKalan);

  const kazanan = savasDurumu.kazanan || 'oyuncu';
  const oyuncuKazandiMi = kazanan === 'oyuncu';
  const dusmanKazandiMi = kazanan === 'dusman';
  const eleGecirildiMi = Boolean(oyuncuKazandiMi && savasDurumu.karsilasma.kusatmaMi);

  const oyuncuTerfi = terfiHesapla(
    savasDurumu.birimler.filter((b) => b.taraf === 'oyuncu'),
    oyuncuKalan,
    savasDurumu.karsilasma.oyuncuBirlikSeviyeleri,
    oyuncuKazandiMi ? 'zafer' : kazanan === 'geri_cekildi' ? 'cekildi' : 'yenilgi',
    false,
    Math.random,
    yetenekAcikMi(savasDurumu.karsilasma.acikYetenekler, 'efsanevi_komutan') ? 0.15 : 0
  );
  const dusmanTerfi = terfiHesapla(
    savasDurumu.birimler.filter((b) => b.taraf === 'dusman'),
    dusmanKalan,
    savasDurumu.karsilasma.dusmanBirlikSeviyeleri,
    dusmanKazandiMi ? 'zafer' : 'yenilgi',
    false
  );

  const hamGanimet = ganimetHesapla(
    savasDurumu.karsilasma,
    dusmanKayiplari.toplam,
    oyuncuKazandiMi
  );
  const yagmaCarpani = kisilikVerisiAl(
    savasDurumu.karsilasma?.oyuncuKisilik
  ).yagmaCarpani;
  const ganimet = {
    altin: Math.round((hamGanimet.altin || 0) * yagmaCarpani),
    erzak: Math.round((hamGanimet.erzak || 0) * yagmaCarpani),
  };

  return {
    kazanan,
    kusatmaMi: Boolean(savasDurumu.karsilasma.kusatmaMi),
    eleGecirildiMi,
    oyuncuBaslangic: { ...savasDurumu.oyuncuBaslangic },
    oyuncuKalan,
    oyuncuKayiplari,
    dusmanBaslangic: { ...savasDurumu.dusmanBaslangic },
    dusmanKalan,
    dusmanKayiplari,
    terfiEdenler: oyuncuTerfi.terfiEdenler,
    oyuncuTerfiEdenler: oyuncuTerfi.terfiEdenler,
    dusmanTerfiEdenler: dusmanTerfi.terfiEdenler,
    elitOlanToplam: oyuncuTerfi.elitOlanToplam,
    oyuncuSonMoral:
      kazanan === 'geri_cekildi'
        ? 38
        : oyuncuKazandiMi
        ? Math.max(55, Math.round(savasDurumu.oyuncuMoral))
        : 32,
    dusmanSonMoral: Math.round(savasDurumu.dusmanMoral),
    ganimet,
  };
}

function parcacikEkle(savasDurumu, x, y, renk, adet = 3, hiz = 45) {
  if (savasDurumu.parcaciklar.length > 220) return;
  for (let i = 0; i < adet; i++) {
    const aci = Math.random() * Math.PI * 2;
    const guc = (0.35 + Math.random() * 0.65) * hiz;
    savasDurumu.parcaciklar.push({
      x,
      y,
      vx: Math.cos(aci) * guc,
      vy: Math.sin(aci) * guc,
      r: 1.8 + Math.random() * 2.4,
      renk,
      omur: 0.25 + Math.random() * 0.28,
      maksOmur: 0.53,
    });
  }
}

function hedefSec(birim, dusmanlar) {
  let enIyi = null;
  let enIyiSkor = Infinity;

  for (const d of dusmanlar) {
    if (!d.hayattaMi || d.bozgundaMi) continue;
    const m = Math.hypot(d.x - birim.x, d.y - birim.y);
    let skor = m;
    // Süvariler okçuları tercih eder (taş-kağıt-makas)
    if (birim.tur === 'suvari' && d.tur === 'okcu') skor *= 0.42;
    if (birim.tur === 'okcu' && d.tur === 'piyade') skor *= 0.88;
    if (skor < enIyiSkor) {
      enIyiSkor = skor;
      enIyi = d;
    }
  }

  // Tüm düşmanlar bozgundaysa yine en yakındaki hayatta olana bak
  if (!enIyi) {
    for (const d of dusmanlar) {
      if (!d.hayattaMi) continue;
      const m = Math.hypot(d.x - birim.x, d.y - birim.y);
      if (m < enIyiSkor) {
        enIyiSkor = m;
        enIyi = d;
      }
    }
  }
  return enIyi;
}

function hasarUygula(savasDurumu, saldiran, hedef, bazHasar, okMu = false) {
  if (!hedef.hayattaMi) return;

  const dizilis = DIZILIS_TANIMLARI[savasDurumu.dizilisId] || DIZILIS_TANIMLARI.kalkan_duvari;
  let savunma = hedef.bazSavunma;

  if (hedef.taraf === 'oyuncu') {
    if (hedef.tur === 'piyade') {
      savunma *= dizilis.piyadeSavunmaCarpani;
    }
    if (oyuncuBirimEmriAl(savasDurumu, hedef.tur) === 'savunma') {
      savunma *= 1.18;
    }
  }

  let carpan = 1.0;
  if (!okMu && saldiran) {
    if (saldiran.tur === 'suvari' && hedef.tur === 'okcu') {
      carpan *= TAS_KAGIT_MAKAS.suvariOkcuyaHasar;
    }
    if (saldiran.tur === 'kuzeyBaltacisi' && hedef.tur === 'piyade') {
      carpan *= 1.25; // Kalkanlı piyadelere karşı +%25 ekstra hasar
    }
    if ((saldiran.tur === 'suvari' || saldiran.tur === 'agirSovalye') && saldiran.ilkHucumHazir) {
      const araziBilgisi = araziBilgisiAl(savasDurumu.araziTuru);
      carpan *=
        TAS_KAGIT_MAKAS.suvariIlkHucumCarpani *
        (saldiran.tur === 'agirSovalye' ? 1.2 : 1.0) *
        araziBilgisi.carpanlar.suvariHucumHasar;
      saldiran.ilkHucumHazir = false;
      savasDurumu.sarsintiSiddeti = Math.max(savasDurumu.sarsintiSiddeti || 0, 7.5);
      parcacikEkle(savasDurumu, hedef.x, hedef.y, '#d6c3a1', 9, 95);
      parcacikEkle(savasDurumu, hedef.x, hedef.y, '#fef08a', 5, 110);
    }
    if (saldiran.tur === 'piyade' && hedef.tur === 'suvari') {
      carpan *= TAS_KAGIT_MAKAS.piyadeSuvariyeHasar;
      hedef.yavaslamaSuresi = 1.8;
    }
  } else if (okMu && hedef.tur === 'piyade') {
    carpan *= TAS_KAGIT_MAKAS.okcuPiyadeyeHasar;
  }

  // Sur üzerindeki savunan okçular %50 daha az hasar alır
  if (hedef.surUstundeMi) {
    carpan *= 0.5;
  }

  // Kale saldırılarında savunan tarafa sur seviyesine göre %25 - %60 hasar azaltma
  if (
    hedef.taraf === 'dusman' &&
    savasDurumu.karsilasma.kusatmaMi &&
    savasDurumu.karsilasma.yerlesimTuru === 'kale'
  ) {
    const azaltma = aralikta(
      (savasDurumu.karsilasma.kaleHasarAzaltma ?? 25) / 100,
      0,
      0.6
    );
    carpan *= 1 - azaltma;
  }

  const saldiriGucu = saldiran ? saldiran.bazSaldiri : 16;
  const indirgeme = saldiriGucu / (saldiriGucu + savunma * 0.85);
  const netHasar = bazHasar * indirgeme * carpan;

  hedef.can -= netHasar;
  hedef.vurulmaParlamasi = 0.16;
  if (!okMu) {
    kilicCarpismasiCal();
    // Kılıç çarpışması sarı/beyaz kıvılcım parçacıkları
    parcacikEkle(savasDurumu, hedef.x, hedef.y, '#fef08a', 3, 88);
    parcacikEkle(savasDurumu, hedef.x, hedef.y, '#ffffff', 2, 72);
  }
  parcacikEkle(savasDurumu, hedef.x, hedef.y, okMu ? '#8b3a2b' : '#dc2626', 2, 42);

  if (hedef.can <= 0) {
    hedef.can = 0;
    hedef.hayattaMi = false;
    if (saldiran) {
      saldiran.oldurmeSayisi =
        (saldiran.oldurmeSayisi || 0) + Math.max(1, hedef.temsilAsker || 1);
    }
    const krallikId =
      hedef.taraf === 'oyuncu'
        ? savasDurumu.karsilasma.oyuncuKrallikId
        : savasDurumu.karsilasma.dusmanKrallikId;
    const renk = KRALLIK_HARITASI[krallikId]?.renk || '#5c4632';

    savasDurumu.dusenIzleri.push({
      x: hedef.x,
      y: hedef.y,
      tur: hedef.tur,
      renk,
      aci: hedef.aci + (Math.random() - 0.5) * 1.4,
    });
    parcacikEkle(savasDurumu, hedef.x, hedef.y, '#a48f70', 4, 52);

    if (hedef.taraf === 'oyuncu') {
      savasDurumu.oyuncuSonKayipSkoru += hedef.temsilAsker;
    } else {
      savasDurumu.dusmanSonKayipSkoru += hedef.temsilAsker;
    }
  }
}

/**
 * Gerçek zamanlı 2D savaş simülasyonunu tek kare ilerletir.
 */
export function savasAdimiGuncelle(savasDurumu, gercekDt) {
  if (savasDurumu.bittiMi) return;

  const dt = gercekDt * (savasDurumu.savasHizi || 1);
  savasDurumu.gecenSure += dt;
  savasDurumu.sarsintiSiddeti = Math.max(
    0,
    (savasDurumu.sarsintiSiddeti || 0) - gercekDt * 24
  );
  if (savasDurumu.kapiVurulmaParlamasi > 0) {
    savasDurumu.kapiVurulmaParlamasi = Math.max(
      0,
      savasDurumu.kapiVurulmaParlamasi - dt
    );
  }
  savasDurumu.oyuncuSonKayipSkoru = Math.max(0, savasDurumu.oyuncuSonKayipSkoru - dt * 5.2);
  savasDurumu.dusmanSonKayipSkoru = Math.max(0, savasDurumu.dusmanSonKayipSkoru - dt * 5.2);

  const oyuncuCanlilar = savasDurumu.birimler.filter((b) => b.taraf === 'oyuncu' && b.hayattaMi);
  const dusmanCanlilar = savasDurumu.birimler.filter((b) => b.taraf === 'dusman' && b.hayattaMi);

  const canliBozgunsuzOyuncular = oyuncuCanlilar.filter((b) => !b.bozgundaMi);
  const tumOrduCekiliyorMu =
    canliBozgunsuzOyuncular.length > 0 &&
    canliBozgunsuzOyuncular.every(
      (b) => oyuncuBirimEmriAl(savasDurumu, b.tur) === 'geri_cekil'
    );
  if (tumOrduCekiliyorMu) {
    savasDurumu.geriCekilmeBasladi = true;
    savasDurumu.geriCekilmeSuresi += dt;
  } else {
    savasDurumu.geriCekilmeBasladi = false;
    savasDurumu.geriCekilmeSuresi = 0;
  }

  // Moral güncellemesi (kayıp oranı + ani şok kaybı + sayıca ezilme)
  const oyuncuKayipOrani =
    1 -
    oyuncuCanlilar.filter((b) => !b.bozgundaMi).reduce((t, b) => t + b.temsilAsker, 0) /
      Math.max(1, savasDurumu.oyuncuBaslangic.toplam);
  const dusmanKayipOrani =
    1 -
    dusmanCanlilar.filter((b) => !b.bozgundaMi).reduce((t, b) => t + b.temsilAsker, 0) /
      Math.max(1, savasDurumu.dusmanBaslangic.toplam);

  const oyuncuGuc = Math.max(1, oyuncuCanlilar.length);
  const dusmanGuc = Math.max(1, dusmanCanlilar.length);

  const araziBilgisi = araziBilgisiAl(savasDurumu.araziTuru);
  const moralKayipCarpani = araziBilgisi.carpanlar.moralKaybi;

  const oCezasi =
    (oyuncuKayipOrani * 68 +
      (savasDurumu.oyuncuSonKayipSkoru / Math.max(1, savasDurumu.oyuncuBaslangic.toplam)) * 45 +
      (dusmanGuc > oyuncuGuc * 1.45 ? 10 : 0)) *
    moralKayipCarpani;
  const dusmanMoralKisilikCarpani = kisilikVerisiAl(
    savasDurumu.karsilasma?.oyuncuKisilik
  ).dusmanMoralKaybiCarpani;
  const dCezasi =
    (dusmanKayipOrani * 68 +
      (savasDurumu.dusmanSonKayipSkoru / Math.max(1, savasDurumu.dusmanBaslangic.toplam)) * 45 +
      (oyuncuGuc > dusmanGuc * 1.45 ? 10 : 0) +
      (savasDurumu.ekstraDusmanMoralCezasi || 0)) *
    moralKayipCarpani *
    dusmanMoralKisilikCarpani;

  const hedefOyuncuMoral = aralikta(savasDurumu.oyuncuBaslangicMorali - oCezasi, 0, 100);
  const hedefDusmanMoral = aralikta(100 - dCezasi, 0, 100);

  savasDurumu.oyuncuMoral += (hedefOyuncuMoral - savasDurumu.oyuncuMoral) * Math.min(1, dt * 2.2);
  savasDurumu.dusmanMoral += (hedefDusmanMoral - savasDurumu.dusmanMoral) * Math.min(1, dt * 2.2);

  if (savasDurumu.oyuncuMoral < BOZGUN_MORAL_ESIGI) {
    for (const b of oyuncuCanlilar) b.bozgundaMi = true;
  }
  if (savasDurumu.dusmanMoral < BOZGUN_MORAL_ESIGI) {
    for (const b of dusmanCanlilar) b.bozgundaMi = true;
  }

  const dizilis = DIZILIS_TANIMLARI[savasDurumu.dizilisId] || DIZILIS_TANIMLARI.kalkan_duvari;
  const birimler = savasDurumu.birimler;

  // Birim hareketleri ve saldırılar
  for (const b of birimler) {
    if (!b.hayattaMi) continue;
    if (b.vurulmaParlamasi > 0) b.vurulmaParlamasi = Math.max(0, b.vurulmaParlamasi - dt);
    if (b.yavaslamaSuresi > 0) b.yavaslamaSuresi = Math.max(0, b.yavaslamaSuresi - dt);
    if (b.saldiriBekleme > 0) b.saldiriBekleme = Math.max(0, b.saldiriBekleme - dt);

    const etkinHiz =
      b.hiz * (b.yavaslamaSuresi > 0 ? TAS_KAGIT_MAKAS.piyadeSuvariYavaslatma : 1);

    // Bozgun / geri çekilme koşusu
    if (b.bozgundaMi) {
      const kacisX = b.taraf === 'oyuncu' ? -55 : SAVAS_GENISLIK + 55;
      const dx = kacisX - b.x;
      const m = Math.max(1, Math.abs(dx));
      b.x += (dx / m) * etkinHiz * 1.25 * dt;
      b.aci = b.taraf === 'oyuncu' ? Math.PI : 0;
      continue;
    }

    const dusmanlar = b.taraf === 'oyuncu' ? dusmanCanlilar : oyuncuCanlilar;
    const hedef = hedefSec(b, dusmanlar);
    if (!hedef) continue;

    const birimEmri =
      b.taraf === 'oyuncu' ? oyuncuBirimEmriAl(savasDurumu, b.tur) : 'hucum';

    let hareketHedefX = hedef.x;
    let hareketHedefY = hedef.y;
    let sabitDur = false;

    // Taktiksel kısmi veya tam geri çekilme
    if (b.taraf === 'oyuncu' && birimEmri === 'geri_cekil') {
      const guvenliX = tumOrduCekiliyorMu
        ? 28
        : b.tur === 'okcu'
        ? 66
        : b.tur === 'suvari'
        ? 84
        : 100;
      if (b.x > guvenliX + 5) {
        const dx = guvenliX - b.x;
        const m = Math.max(1, Math.abs(dx));
        b.x += (dx / m) * etkinHiz * 1.18 * dt;
        b.aci = Math.PI;
        continue;
      }
      b.aci = 0;
      sabitDur = true;
    }

    // Kanat kuşatması süvarileri önce kanat hedefine koşar
    if (
      b.taraf === 'oyuncu' &&
      b.tur === 'suvari' &&
      b.kanatHedefi &&
      !b.kanatUlasildiMi &&
      birimEmri === 'hucum'
    ) {
      const kd = Math.hypot(b.kanatHedefi.x - b.x, b.kanatHedefi.y - b.y);
      if (kd < 52) {
        b.kanatUlasildiMi = true;
      } else {
        hareketHedefX = b.kanatHedefi.x;
        hareketHedefY = b.kanatHedefi.y;
      }
    }

    const hedefMesafe = Math.hypot(hedef.x - b.x, hedef.y - b.y);

    // Birlik bazlı "Hattı Koru / Savunma" emri
    if (b.taraf === 'oyuncu' && birimEmri === 'savunma') {
      if (b.tur === 'okcu') {
        sabitDur = true;
      } else {
        const siperMes = Math.hypot(b.x - b.siperX, b.y - b.siperY);
        const hedefSipereYakin = Math.hypot(hedef.x - b.siperX, hedef.y - b.siperY) <= 64;
        if (!(hedefMesafe <= 46 && hedefSipereYakin)) {
          if (siperMes > 6) {
            hareketHedefX = b.siperX;
            hareketHedefY = b.siperY;
          } else {
            sabitDur = true;
            b.aci = Math.atan2(hedef.y - b.y, hedef.x - b.x);
          }
        }
      }
    }

    // Kuşatmada savunan okçular sur arkasında sabit kalır
    if (savasDurumu.karsilasma.kusatmaMi && b.taraf === 'dusman' && b.tur === 'okcu') {
      sabitDur = true;
    }

    // Okçu ve Bozkır Atlı Okçusu saldırısı (+ Atlı Okçu vur-kaç / kite AI)
    if ((b.tur === 'okcu' || b.tur === 'atliOkcu') && hedefMesafe <= b.savasMenzili) {
      b.aci = Math.atan2(hedef.y - b.y, hedef.x - b.x);
      if (b.saldiriBekleme <= 0) {
        const atisCarpani =
          b.taraf === 'oyuncu' ? dizilis.okcuAtisHiziCarpani : 1.0;
        b.saldiriBekleme =
          ((b.tur === 'atliOkcu' ? 1.22 : 1.35) + Math.random() * 0.25) / atisCarpani;
        const sure = aralikta(hedefMesafe / 410, 0.28, 0.92);
        savasDurumu.oklar.push({
          basX: b.x,
          basY: b.y,
          bitX: hedef.x + (Math.random() - 0.5) * 18,
          bitY: hedef.y + (Math.random() - 0.5) * 18,
          hedefId: hedef.id,
          saldiran: b,
          taraf: b.taraf,
          sure,
          gecen: 0,
          yayYuksekligi: 26 + hedefMesafe * 0.12,
          hasar:
            (24 + b.bazSaldiri * 0.72) * araziBilgisi.carpanlar.okcuHasar,
        });
        okAtisiSesiCal();
      }
      // Bozkır Atlı Okçusu vur-kaç: düşman 110px içine yaklaşırsa mesafe koruyarak geri çekil!
      if (b.tur === 'atliOkcu' && hedefMesafe < 110 && !sabitDur) {
        const dx = b.x - hedef.x;
        const dy = b.y - hedef.y;
        const m = Math.max(1, Math.hypot(dx, dy));
        b.x = aralikta(b.x + (dx / m) * b.hiz * 0.85 * dt, 26, SAVAS_GENISLIK - 26);
        b.y = aralikta(b.y + (dy / m) * b.hiz * 0.85 * dt, 30, SAVAS_YUKSEKLIK - 30);
      }
      continue;
    }

    // Yakın dövüş saldırısı (kapı sağlamken saldıranlar önce kapıyı kırmak zorundadır)
    const kapiOnundeSaldir =
      savasDurumu.karsilasma.kusatmaMi &&
      !savasDurumu.kapiKirildiMi &&
      b.taraf === 'oyuncu' &&
      b.tur !== 'okcu' &&
      b.x < SUR_HATTI_X + 6;

    if (kapiOnundeSaldir) {
      const kapiMerkezX = SUR_HATTI_X - 10;
      const kapiMerkezY = aralikta(b.y, KAPI_UST_Y + 14, KAPI_ALT_Y - 14);
      const kapiMes = Math.hypot(kapiMerkezX - b.x, kapiMerkezY - b.y);
      if (kapiMes <= b.savasMenzili + 16) {
        b.aci = 0;
        if (b.saldiriBekleme <= 0) {
          b.saldiriBekleme = b.tur === 'suvari' ? 1.0 : 0.85;
          const kapiBazHasar =
            b.tur === 'suvari' || b.tur === 'agirSovalye'
              ? 28
              : b.tur === 'kuzeyBaltacisi'
              ? 22 * 1.4 // Kuzey Baltacısı Kale Kapısına +%40 ekstra hasar!
              : 22;
          const kusatmaUstasiCarpani = yetenekAcikMi(
            savasDurumu.karsilasma.acikYetenekler,
            'kusatma_ustasi'
          )
            ? 1.25
            : 1.0;
          const kapiHasari = kapiBazHasar * kusatmaUstasiCarpani;
          savasDurumu.kapiCani = Math.max(0, savasDurumu.kapiCani - kapiHasari);
          savasDurumu.kapiVurulmaParlamasi = 0.14;
          parcacikEkle(
            savasDurumu,
            SUR_HATTI_X,
            kapiMerkezY,
            savasDurumu.kusatmaTuru === 'kale' ? '#d6c7ad' : '#9c6f44',
            3,
            70
          );
          kilicCarpismasiCal();
          if (savasDurumu.kapiCani <= 0 && !savasDurumu.kapiKirildiMi) {
            savasDurumu.kapiKirildiMi = true;
            savasDurumu.sarsintiSiddeti = Math.max(savasDurumu.sarsintiSiddeti || 0, 11);
            for (let p = 0; p < 18; p++) {
              parcacikEkle(
                savasDurumu,
                SUR_HATTI_X,
                KAPI_UST_Y + Math.random() * (KAPI_ALT_Y - KAPI_UST_Y),
                p % 2 === 0 ? '#7a5230' : '#bfb49f',
                2,
                125
              );
            }
          }
        }
        continue;
      }
      hareketHedefX = kapiMerkezX;
      hareketHedefY = kapiMerkezY;
    } else if (b.tur !== 'okcu' && hedefMesafe <= b.savasMenzili + 4) {
      b.aci = Math.atan2(hedef.y - b.y, hedef.x - b.x);
      if (b.saldiriBekleme <= 0) {
        b.saldiriBekleme = b.tur === 'suvari' ? 1.05 : 0.85;
        const bazHasar = b.tur === 'suvari' ? 34 : 26;
        hasarUygula(savasDurumu, b, hedef, bazHasar, false);
      }
      continue;
    }

    if (!sabitDur) {
      // Kuşatmada saldıran yakın dövüşçüler sur kapısından (gedik) geçmeye yönelir
      if (
        savasDurumu.karsilasma.kusatmaMi &&
        b.taraf === 'oyuncu' &&
        b.x < SUR_HATTI_X - 6 &&
        hareketHedefX > SUR_HATTI_X - 10 &&
        (b.y < KAPI_UST_Y + 14 || b.y > KAPI_ALT_Y - 14)
      ) {
        hareketHedefX = SUR_HATTI_X + 12;
        hareketHedefY = aralikta(b.y, KAPI_UST_Y + 24, KAPI_ALT_Y - 24);
      }

      const dx = hareketHedefX - b.x;
      const dy = hareketHedefY - b.y;
      const m = Math.hypot(dx, dy);
      if (m > 2) {
        b.aci = Math.atan2(dy, dx);
        b.x += (dx / m) * etkinHiz * dt;
        b.y += (dy / m) * etkinHiz * dt;
      }

      // Kapı sağlamken veya surun üst/alt kanatlarında sur içinden geçmeyi engelle
      if (savasDurumu.karsilasma.kusatmaMi && b.taraf === 'oyuncu') {
        const kapiGecidiMi =
          savasDurumu.kapiKirildiMi &&
          b.y > KAPI_UST_Y + 10 &&
          b.y < KAPI_ALT_Y - 10;
        if (!kapiGecidiMi && b.x > SUR_HATTI_X - 14) {
          b.x = SUR_HATTI_X - 14;
        }
      }
    }
  }

  // Birimler arası yumuşak ayrışma (üst üste binmeyi önler)
  for (let i = 0; i < birimler.length; i++) {
    const a = birimler[i];
    if (!a.hayattaMi || a.bozgundaMi) continue;
    for (let j = i + 1; j < birimler.length; j++) {
      const b = birimler[j];
      if (!b.hayattaMi || b.bozgundaMi) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const m = Math.hypot(dx, dy);
      const minM = 17;
      if (m > 0.01 && m < minM) {
        const itki = (minM - m) * 0.25;
        const ux = dx / m;
        const uy = dy / m;
        a.x -= ux * itki;
        a.y -= uy * itki;
        b.x += ux * itki;
        b.y += uy * itki;
      }
    }
    a.x = aralikta(a.x, 22, SAVAS_GENISLIK - 22);
    a.y = aralikta(a.y, 26, SAVAS_YUKSEKLIK - 26);
  }

  // Okları güncelle
  for (let i = savasDurumu.oklar.length - 1; i >= 0; i--) {
    const ok = savasDurumu.oklar[i];
    ok.gecen += dt;
    if (ok.gecen >= ok.sure) {
      const hedefBirim = savasDurumu.birimler.find(
        (u) => u.id === ok.hedefId && u.hayattaMi
      );
      let isabet = false;
      if (hedefBirim && Math.hypot(hedefBirim.x - ok.bitX, hedefBirim.y - ok.bitY) < 34) {
        hasarUygula(savasDurumu, ok.saldiran, hedefBirim, ok.hasar, true);
        isabet = true;
      } else {
        // Yakındaki başka bir düşmana sekebilir
        const yakinDusman = savasDurumu.birimler.find(
          (u) =>
            u.hayattaMi &&
            u.taraf !== ok.taraf &&
            Math.hypot(u.x - ok.bitX, u.y - ok.bitY) < 28
        );
        if (yakinDusman) {
          hasarUygula(savasDurumu, ok.saldiran, yakinDusman, ok.hasar * 0.85, true);
          isabet = true;
        }
      }

      if (!isabet || Math.random() < 0.45) {
        if (savasDurumu.saplananOklar.length < 160) {
          savasDurumu.saplananOklar.push({
            x: ok.bitX,
            y: ok.bitY,
            aci: Math.atan2(ok.bitY - ok.basY, ok.bitX - ok.basX),
          });
        }
      }
      savasDurumu.oklar.splice(i, 1);
    }
  }

  // Koçbaşı (Kapı Kırıcı) güncellemesi
  const kb = savasDurumu.kocbasi;
  if (kb && kb.aktif && kb.can > 0 && savasDurumu.karsilasma?.kusatmaMi) {
    kb.vurusAnim = Math.max(0, kb.vurusAnim - dt * 4);
    if (savasDurumu.kapiKirildiMi) {
      kb.durduMu = true;
    } else {
      const hedefX = SUR_HATTI_X - 42;
      if (kb.x < hedefX) {
        kb.x = Math.min(hedefX, kb.x + 48 * dt);
        // Düşman okçularından hafif sekme (%60 dirençli)
        const yakinOk = savasDurumu.oklar.find(
          (ok) => ok.taraf === 'dusman' && Math.hypot(ok.bitX - kb.x, ok.bitY - kb.y) < 34
        );
        if (yakinOk) {
          kb.can = Math.max(0, kb.can - yakinOk.hasar * (1 - KUSATMA_SILAH_TANIMLARI.kocbasi.okDirenci) * dt * 2.5);
        }
      } else {
        kb.bekleme -= dt;
        if (kb.bekleme <= 0) {
          kb.bekleme = KUSATMA_SILAH_TANIMLARI.kocbasi.vurusAraligi;
          kb.vurusAnim = 1.0;
          const ustaCarpani = yetenekAcikMi(savasDurumu.karsilasma.acikYetenekler, 'kusatma_ustasi')
            ? 1.25
            : 1.0;
          const hasar = KUSATMA_SILAH_TANIMLARI.kocbasi.kapiHasari * ustaCarpani;
          savasDurumu.kapiCani = Math.max(0, savasDurumu.kapiCani - hasar);
          savasDurumu.kapiVurulmaParlamasi = 0.22;
          savasDurumu.sarsintiSiddeti = Math.max(savasDurumu.sarsintiSiddeti || 0, 8.5);
          kocbasiDarbeSesiCal();
          parcacikEkle(savasDurumu, SUR_HATTI_X, kb.y, '#9c6f44', 10, 105);
          parcacikEkle(savasDurumu, SUR_HATTI_X, kb.y, '#d6c7ad', 6, 85);
          if (savasDurumu.kapiCani <= 0 && !savasDurumu.kapiKirildiMi) {
            savasDurumu.kapiKirildiMi = true;
            savasDurumu.sarsintiSiddeti = Math.max(savasDurumu.sarsintiSiddeti || 0, 13);
            kb.durduMu = true;
          }
        }
      }
      if (kb.can <= 0) {
        kb.aktif = false;
        parcacikEkle(savasDurumu, kb.x, kb.y, '#78350f', 12, 95);
      }
    }
  }

  // Mancınık (Sur ve Okçu Kırıcı) güncellemesi
  const mc = savasDurumu.mancinik;
  if (mc && mc.aktif && savasDurumu.karsilasma?.kusatmaMi) {
    mc.kolAnim = Math.max(0, mc.kolAnim - dt * 2.5);
    mc.bekleme -= dt;
    if (mc.bekleme <= 0) {
      // Öncelik 1: Sur üstündeki savunma okçuları
      const surOkculari = savasDurumu.birimler.filter(
        (u) => u.hayattaMi && u.taraf === 'dusman' && u.surUstundeMi
      );
      const dusmanPiyadeler = savasDurumu.birimler.filter(
        (u) => u.hayattaMi && u.taraf === 'dusman'
      );
      let hedefNokta = null;
      if (surOkculari.length > 0) {
        const s = surOkculari[Math.floor(Math.random() * surOkculari.length)];
        hedefNokta = { x: s.x, y: s.y };
      } else if (!savasDurumu.kapiKirildiMi) {
        hedefNokta = { x: SUR_HATTI_X + 2, y: (KAPI_UST_Y + KAPI_ALT_Y) / 2 };
      } else if (dusmanPiyadeler.length > 0) {
        const s = dusmanPiyadeler[Math.floor(Math.random() * dusmanPiyadeler.length)];
        hedefNokta = { x: s.x, y: s.y };
      }

      if (hedefNokta) {
        mc.bekleme = KUSATMA_SILAH_TANIMLARI.mancinik.atisAraligi;
        mc.kolAnim = 1.0;
        mancinikAtisSesiCal();
        savasDurumu.kayalar.push({
          basX: mc.x + 8,
          basY: mc.y - 16,
          bitX: hedefNokta.x,
          bitY: hedefNokta.y,
          yayYuksekligi: 185,
          gecen: 0,
          sure: 1.15,
        });
      }
    }
  }

  // Uçuş halindeki Mancınık kaya mermileri
  if (Array.isArray(savasDurumu.kayalar)) {
    for (let i = savasDurumu.kayalar.length - 1; i >= 0; i--) {
      const kaya = savasDurumu.kayalar[i];
      kaya.gecen += dt;
      if (kaya.gecen >= kaya.sure) {
        const yaricap = KUSATMA_SILAH_TANIMLARI.mancinik.alanYaricapi;
        const bazHasar = KUSATMA_SILAH_TANIMLARI.mancinik.alanHasari;
        mancinikCarpmaSesiCal();
        savasDurumu.sarsintiSiddeti = Math.max(savasDurumu.sarsintiSiddeti || 0, 10.5);
        parcacikEkle(savasDurumu, kaya.bitX, kaya.bitY, '#9ca3af', 14, 125);
        parcacikEkle(savasDurumu, kaya.bitX, kaya.bitY, '#d6c7ad', 10, 95);
        savasDurumu.ekstraDusmanMoralCezasi = (savasDurumu.ekstraDusmanMoralCezasi || 0) + 4;

        // Alan hasarı (AoE)
        for (const u of savasDurumu.birimler) {
          if (!u.hayattaMi || u.taraf !== 'dusman') continue;
          const mes = Math.hypot(u.x - kaya.bitX, u.y - kaya.bitY);
          if (mes <= yaricap) {
            const k = 1 - (mes / yaricap) * 0.45;
            hasarUygula(savasDurumu, null, u, bazHasar * k, false);
          }
        }
        // Kapı yakınındaysa kapıya da hasar
        if (
          !savasDurumu.kapiKirildiMi &&
          Math.abs(kaya.bitX - SUR_HATTI_X) <= yaricap
        ) {
          const ustaCarpani = yetenekAcikMi(savasDurumu.karsilasma.acikYetenekler, 'kusatma_ustasi')
            ? 1.25
            : 1.0;
          savasDurumu.kapiCani = Math.max(0, savasDurumu.kapiCani - 48 * ustaCarpani);
          savasDurumu.kapiVurulmaParlamasi = 0.2;
          if (savasDurumu.kapiCani <= 0) {
            savasDurumu.kapiKirildiMi = true;
          }
        }
        savasDurumu.kayalar.splice(i, 1);
      }
    }
  }

  // Parçacıkları güncelle
  for (let i = savasDurumu.parcaciklar.length - 1; i >= 0; i--) {
    const p = savasDurumu.parcaciklar[i];
    p.omur -= dt;
    if (p.omur <= 0) {
      savasDurumu.parcaciklar.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }

  // Bitiş kontrolü
  const aktifOyuncuSayisi = savasDurumu.birimler.filter(
    (b) => b.taraf === 'oyuncu' && b.hayattaMi && !b.bozgundaMi
  ).length;
  const aktifDusmanSayisi = savasDurumu.birimler.filter(
    (b) => b.taraf === 'dusman' && b.hayattaMi && !b.bozgundaMi
  ).length;

  if (savasDurumu.geriCekilmeBasladi && savasDurumu.geriCekilmeSuresi >= 1.25) {
    savasDurumu.kazanan = 'geri_cekildi';
    savasDurumu.bittiMi = true;
    savasDurumu.sonuc = savasSonucuHesapla(savasDurumu);
    return;
  }

  if (aktifOyuncuSayisi === 0 || aktifDusmanSayisi === 0) {
    savasDurumu.kapanisSayaci += dt;
    if (savasDurumu.kapanisSayaci >= 0.85) {
      savasDurumu.kazanan =
        savasDurumu.geriCekilmeBasladi
          ? 'geri_cekildi'
          : aktifDusmanSayisi === 0 && aktifOyuncuSayisi > 0
          ? 'oyuncu'
          : 'dusman';
      savasDurumu.bittiMi = true;
      savasDurumu.sonuc = savasSonucuHesapla(savasDurumu);
    }
  }
}

/**
 * 2D savaş sahnesini Canvas'a çizer (1200x700 mantıksal alan, responsive ölçekleme).
 */
export function savasSahnesiniCiz(
  ctx,
  ekranGenislik,
  ekranYukseklik,
  dpr,
  savasDurumu,
  asama,
  zamanSaniye
) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const araziBilgisi = araziBilgisiAl(savasDurumu.araziTuru);
  const araziTuru = araziBilgisi.id;
  const detay = savasDurumu.araziDetaylari || {};

  // Dış çerçeve zemini (araziye uyumlu ton)
  ctx.fillStyle = araziBilgisi.rozetStil.disZemin || '#d3c7ad';
  ctx.fillRect(0, 0, ekranGenislik, ekranYukseklik);

  const olcek = Math.min(
    ekranGenislik / SAVAS_GENISLIK,
    ekranYukseklik / SAVAS_YUKSEKLIK
  );
  const offsetX = (ekranGenislik - SAVAS_GENISLIK * olcek) / 2;
  const offsetY = (ekranYukseklik - SAVAS_YUKSEKLIK * olcek) / 2;

  const sarsinti = savasDurumu.sarsintiSiddeti || 0;
  const shakeX = sarsinti > 0.1 ? (Math.sin(zamanSaniye * 73) * sarsinti) : 0;
  const shakeY = sarsinti > 0.1 ? (Math.cos(zamanSaniye * 61) * sarsinti * 0.7) : 0;

  ctx.translate(offsetX + shakeX, offsetY + shakeY);
  ctx.scale(olcek, olcek);

  // 1) Araziye göre dinamik muharebe alanı tabanı
  const zeminGradyan = ctx.createRadialGradient(
    SAVAS_GENISLIK / 2,
    SAVAS_YUKSEKLIK / 2,
    110,
    SAVAS_GENISLIK / 2,
    SAVAS_YUKSEKLIK / 2,
    760
  );
  if (araziTuru === 'acik_ova') {
    zeminGradyan.addColorStop(0, '#cfe0b4');
    zeminGradyan.addColorStop(1, '#b5cb95');
  } else if (araziTuru === 'orman') {
    zeminGradyan.addColorStop(0, '#95ae84');
    zeminGradyan.addColorStop(1, '#748f66');
  } else if (araziTuru === 'tepe') {
    zeminGradyan.addColorStop(0, '#d0c8b8');
    zeminGradyan.addColorStop(1, '#b2a898');
  } else if (araziTuru === 'karli_yayla') {
    zeminGradyan.addColorStop(0, '#eef4f8');
    zeminGradyan.addColorStop(1, '#d3e0ea');
  } else {
    zeminGradyan.addColorStop(0, '#ebd5a3');
    zeminGradyan.addColorStop(1, '#d3b377');
  }
  ctx.fillStyle = zeminGradyan;
  ctx.fillRect(0, 0, SAVAS_GENISLIK, SAVAS_YUKSEKLIK);

  // Araziye özel zemin katmanı
  if (araziTuru === 'acik_ova') {
    // Hafif kıvrımlı toprak patika
    ctx.save();
    ctx.strokeStyle = 'rgba(184, 158, 118, 0.34)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(0, SAVAS_YUKSEKLIK * 0.52);
    ctx.bezierCurveTo(
      360,
      SAVAS_YUKSEKLIK * 0.42,
      780,
      SAVAS_YUKSEKLIK * 0.62,
      SAVAS_GENISLIK,
      SAVAS_YUKSEKLIK * 0.48
    );
    ctx.stroke();

    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(156, 130, 92, 0.24)';
    ctx.stroke();
    ctx.restore();

    // Lekeler
    for (const sus of savasDurumu.araziSusleri) {
      ctx.beginPath();
      ctx.arc(sus.x, sus.y, sus.r, 0, Math.PI * 2);
      ctx.fillStyle =
        sus.tur === 'cimen'
          ? 'rgba(92, 130, 62, 0.14)'
          : 'rgba(150, 140, 108, 0.12)';
      ctx.fill();
    }

    // Rüzgârda hafif dalgalanan ot tutamları
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for (const ot of detay.otlar || []) {
      const ruzgar = Math.sin(zamanSaniye * 2.6 + ot.faz) * 3.2;
      ctx.strokeStyle = ot.renk;
      for (const egim of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(ot.x + egim * 0.5, ot.y);
        ctx.quadraticCurveTo(
          ot.x + egim * 0.8 + ruzgar * 0.45,
          ot.y - ot.boy * 0.55,
          ot.x + egim + ruzgar,
          ot.y - ot.boy
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (araziTuru === 'orman') {
    for (const sus of savasDurumu.araziSusleri) {
      ctx.beginPath();
      ctx.arc(sus.x, sus.y, sus.r * 1.2, 0, Math.PI * 2);
      ctx.fillStyle =
        sus.tur === 'cimen'
          ? 'rgba(42, 68, 38, 0.16)'
          : 'rgba(72, 62, 46, 0.13)';
      ctx.fill();
    }

    // Ağaç zemin gölgeleri ve gövdeleri (birimlerin altında)
    for (const agac of detay.agaclar || []) {
      ctx.beginPath();
      ctx.ellipse(agac.x + 8, agac.y + 8, agac.r * 1.05, agac.r * 0.88, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(26, 46, 24, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(agac.x, agac.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#4a3524';
      ctx.fill();
    }
  } else if (araziTuru === 'tepe') {
    // Ortaya doğru yükselen eşyükselti (topoğrafik) eğrileri
    ctx.save();
    const merkezX = 585;
    const merkezY = 350;
    for (let k = 6; k >= 1; k--) {
      const rx = 85 + k * 78;
      const ry = 54 + k * 46;
      ctx.beginPath();
      const adim = 48;
      for (let i = 0; i <= adim; i++) {
        const aci = (i / adim) * Math.PI * 2;
        const dalga =
          1 +
          Math.sin(aci * 3 + k * 0.9) * 0.08 +
          Math.cos(aci * 5 - k * 0.5) * 0.04;
        const px = merkezX + Math.cos(aci) * rx * dalga;
        const py = merkezY + Math.sin(aci) * ry * dalga;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(232, 224, 206, ${(7 - k) * 0.055})`;
      ctx.fill();
      ctx.strokeStyle =
        k % 2 === 0
          ? 'rgba(84, 72, 58, 0.34)'
          : 'rgba(104, 90, 72, 0.24)';
      ctx.setLineDash(k % 2 === 0 ? [] : [6, 5]);
      ctx.lineWidth = k % 2 === 0 ? 1.5 : 1.1;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Kenarlardaki kaya kümeleri
    for (const kaya of detay.kayalar || []) {
      ctx.save();
      ctx.translate(kaya.x, kaya.y);
      ctx.rotate(kaya.aci);
      ctx.beginPath();
      ctx.moveTo(-kaya.r, kaya.r * 0.2);
      ctx.lineTo(-kaya.r * 0.55, -kaya.r * 0.72);
      ctx.lineTo(kaya.r * 0.45, -kaya.r * 0.62);
      ctx.lineTo(kaya.r, kaya.r * 0.12);
      ctx.lineTo(kaya.r * 0.35, kaya.r * 0.68);
      ctx.lineTo(-kaya.r * 0.62, kaya.r * 0.65);
      ctx.closePath();
      ctx.fillStyle = '#8d8579';
      ctx.fill();
      ctx.strokeStyle = '#4e473e';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Üst aydınlık yüzey
      ctx.beginPath();
      ctx.moveTo(-kaya.r * 0.55, -kaya.r * 0.72);
      ctx.lineTo(kaya.r * 0.45, -kaya.r * 0.62);
      ctx.lineTo(0, -kaya.r * 0.05);
      ctx.closePath();
      ctx.fillStyle = 'rgba(220, 214, 202, 0.45)';
      ctx.fill();
      ctx.restore();
    }
  } else if (araziTuru === 'karli_yayla') {
    // Donmuş buz lekeleri
    for (const sus of savasDurumu.araziSusleri) {
      ctx.beginPath();
      ctx.arc(sus.x, sus.y, sus.r, 0, Math.PI * 2);
      ctx.fillStyle =
        sus.tur === 'cimen'
          ? 'rgba(182, 206, 224, 0.24)'
          : 'rgba(164, 184, 202, 0.16)';
      ctx.fill();
    }
    // Yumuşak kar yığınları
    for (const ky of detay.karYiginlari || []) {
      ctx.save();
      ctx.translate(ky.x, ky.y);
      ctx.rotate(ky.aci);
      ctx.beginPath();
      ctx.ellipse(0, 3, ky.rx, ky.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(148, 174, 198, 0.26)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, ky.rx * 0.94, ky.ry * 0.88, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(252, 254, 255, 0.78)';
      ctx.fill();
      ctx.restore();
    }
  } else if (araziTuru === 'bozkir') {
    for (const sus of savasDurumu.araziSusleri) {
      ctx.beginPath();
      ctx.arc(sus.x, sus.y, sus.r, 0, Math.PI * 2);
      ctx.fillStyle =
        sus.tur === 'cimen'
          ? 'rgba(176, 134, 72, 0.16)'
          : 'rgba(148, 114, 68, 0.13)';
      ctx.fill();
    }
    // Çatlak toprak detayları
    ctx.save();
    ctx.lineCap = 'round';
    for (const catlak of detay.catlaklar || []) {
      for (const [p1, p2] of catlak.kollar) {
        ctx.beginPath();
        ctx.moveTo(catlak.x, catlak.y);
        ctx.lineTo(catlak.x + p1.x, catlak.y + p1.y);
        ctx.lineTo(catlak.x + p2.x, catlak.y + p2.y);
        ctx.strokeStyle = 'rgba(120, 82, 38, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Kuşatma surları ve kırılabilir kale/köy kapısı
  if (savasDurumu.karsilasma.kusatmaMi) {
    const kaleMi = savasDurumu.kusatmaTuru === 'kale';
    ctx.save();
    // Sur zemini gölgesi
    ctx.fillStyle = 'rgba(43, 33, 24, 0.22)';
    ctx.fillRect(SUR_HATTI_X + 10, 30, 26, KAPI_UST_Y - 30);
    ctx.fillRect(SUR_HATTI_X + 10, KAPI_ALT_Y, 26, SAVAS_YUKSEKLIK - 30 - KAPI_ALT_Y);

    if (kaleMi) {
      // Kalın taş sur duvarı (üst ve alt kanat)
      ctx.fillStyle = '#bfb49f';
      ctx.strokeStyle = '#3d3126';
      ctx.lineWidth = 2.4;
      ctx.fillRect(SUR_HATTI_X - 8, 22, 32, KAPI_UST_Y - 22);
      ctx.strokeRect(SUR_HATTI_X - 8, 22, 32, KAPI_UST_Y - 22);
      ctx.fillRect(SUR_HATTI_X - 8, KAPI_ALT_Y, 32, SAVAS_YUKSEKLIK - 22 - KAPI_ALT_Y);
      ctx.strokeRect(SUR_HATTI_X - 8, KAPI_ALT_Y, 32, SAVAS_YUKSEKLIK - 22 - KAPI_ALT_Y);

      // Taş mazgal dişleri
      ctx.fillStyle = '#d9cfbc';
      for (let my = 32; my < KAPI_UST_Y - 12; my += 24) {
        ctx.fillRect(SUR_HATTI_X - 13, my, 7, 13);
        ctx.strokeRect(SUR_HATTI_X - 13, my, 7, 13);
      }
      for (let my = KAPI_ALT_Y + 14; my < SAVAS_YUKSEKLIK - 34; my += 24) {
        ctx.fillRect(SUR_HATTI_X - 13, my, 7, 13);
        ctx.strokeRect(SUR_HATTI_X - 13, my, 7, 13);
      }
    } else {
      // Köy ahşap çit / barikat
      ctx.fillStyle = '#8b6239';
      ctx.strokeStyle = '#3b2615';
      ctx.lineWidth = 1.8;
      ctx.fillRect(SUR_HATTI_X - 4, 48, 12, KAPI_UST_Y - 48);
      ctx.strokeRect(SUR_HATTI_X - 4, 48, 12, KAPI_UST_Y - 48);
      ctx.fillRect(SUR_HATTI_X - 4, KAPI_ALT_Y, 12, SAVAS_YUKSEKLIK - 48 - KAPI_ALT_Y);
      ctx.strokeRect(SUR_HATTI_X - 4, KAPI_ALT_Y, 12, SAVAS_YUKSEKLIK - 48 - KAPI_ALT_Y);
    }

    // Kapı gediği kule burçları
    const kuleYler = [KAPI_UST_Y - 10, KAPI_ALT_Y + 10];
    for (const ky of kuleYler) {
      ctx.beginPath();
      ctx.arc(SUR_HATTI_X + 8, ky, kaleMi ? 22 : 12, 0, Math.PI * 2);
      ctx.fillStyle = kaleMi ? '#d3c8b2' : '#9c7146';
      ctx.fill();
      ctx.stroke();
    }

    if (!savasDurumu.kapiKirildiMi) {
      const vurulduMu = savasDurumu.kapiVurulmaParlamasi > 0;
      // Sağlam Kale Kapısı / Köy Barikatı
      ctx.fillStyle = vurulduMu ? '#ef4444' : kaleMi ? '#6d4423' : '#8b5e34';
      ctx.strokeStyle = '#2b1b10';
      ctx.lineWidth = 2.4;
      ctx.fillRect(SUR_HATTI_X - 4, KAPI_UST_Y + 2, 16, KAPI_ALT_Y - KAPI_UST_Y - 4);
      ctx.strokeRect(SUR_HATTI_X - 4, KAPI_UST_Y + 2, 16, KAPI_ALT_Y - KAPI_UST_Y - 4);

      // Demir kuşaklar
      ctx.fillStyle = '#334155';
      for (const dy of [0.22, 0.5, 0.78]) {
        const yy = KAPI_UST_Y + (KAPI_ALT_Y - KAPI_UST_Y) * dy;
        ctx.fillRect(SUR_HATTI_X - 4, yy - 3, 16, 6);
      }

      // Canlı kapı can çubuğu
      const oran = aralikta(
        savasDurumu.kapiCani / Math.max(1, savasDurumu.kapiMaksCani),
        0,
        1
      );
      const cubukG = 86;
      const cubukX = SUR_HATTI_X - cubukG / 2 + 4;
      const cubukY = KAPI_UST_Y - 44;
      ctx.fillStyle = 'rgba(43, 33, 24, 0.85)';
      ctx.fillRect(cubukX - 1, cubukY - 1, cubukG + 2, 11);
      ctx.fillStyle = oran > 0.5 ? '#2f6b4f' : oran > 0.25 ? '#b57c1e' : '#b91c1c';
      ctx.fillRect(cubukX, cubukY, cubukG * oran, 9);

      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2b2118';
      ctx.fillText(
        `${kaleMi ? 'Kale Kapısı' : 'Ahşap Barikat'}: ${Math.round(savasDurumu.kapiCani)}/${savasDurumu.kapiMaksCani}`,
        SUR_HATTI_X + 4,
        cubukY - 6
      );
    } else {
      // Kırılmış kapı gediği ve enkaz izleri
      ctx.fillStyle = 'rgba(130, 102, 72, 0.26)';
      ctx.fillRect(SUR_HATTI_X - 8, KAPI_UST_Y, 28, KAPI_ALT_Y - KAPI_UST_Y);
      ctx.fillStyle = 'rgba(92, 60, 32, 0.55)';
      ctx.fillRect(SUR_HATTI_X - 16, KAPI_UST_Y + 6, 12, 8);
      ctx.fillRect(SUR_HATTI_X + 10, KAPI_ALT_Y - 16, 14, 9);
    }
    ctx.restore();
  }

  // Hazırlık aşamasında taktiksel diziliş rehber çizgileri
  if (asama === 'hazirlik') {
    ctx.save();
    ctx.strokeStyle = 'rgba(31, 78, 120, 0.35)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(410, 80);
    ctx.lineTo(410, SAVAS_YUKSEKLIK - 80);
    ctx.stroke();

    if (savasDurumu.dizilisId === 'kanat_kusatmasi') {
      ctx.strokeStyle = 'rgba(31, 78, 120, 0.45)';
      ctx.lineWidth = 2.6;
      // Üst kanat oku
      ctx.beginPath();
      ctx.moveTo(310, 108);
      ctx.quadraticCurveTo(580, 52, 825, 92);
      ctx.stroke();
      // Alt kanat oku
      ctx.beginPath();
      ctx.moveTo(310, 592);
      ctx.quadraticCurveTo(580, 648, 825, 608);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2) Düşen asker izleri
  for (const iz of savasDurumu.dusenIzleri) {
    ctx.save();
    ctx.translate(iz.x, iz.y);
    ctx.rotate(iz.aci);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = iz.renk;
    ctx.fillRect(-6, -4, 12, 8);
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1;
    ctx.strokeRect(-6, -4, 12, 8);
    ctx.restore();
  }

  // 3) Saplanan oklar
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 54, 36, 0.55)';
  ctx.lineWidth = 1.25;
  for (const ok of savasDurumu.saplananOklar) {
    ctx.beginPath();
    ctx.moveTo(ok.x - Math.cos(ok.aci) * 9, ok.y - Math.sin(ok.aci) * 9);
    ctx.lineTo(ok.x, ok.y);
    ctx.stroke();
  }
  ctx.restore();

  // 4) Canlı birimler
  const oyuncuRenk =
    KRALLIK_HARITASI[savasDurumu.karsilasma.oyuncuKrallikId]?.renk || '#1f4e78';
  const dusmanRenk =
    KRALLIK_HARITASI[savasDurumu.karsilasma.dusmanKrallikId]?.renk || '#9e2a2b';

  for (const b of savasDurumu.birimler) {
    if (!b.hayattaMi) continue;
    const renk = b.taraf === 'oyuncu' ? oyuncuRenk : dusmanRenk;
    const vuruldu = b.vurulmaParlamasi > 0;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Gölge
    ctx.beginPath();
    ctx.ellipse(0, 8, b.tur === 'suvari' ? 10 : 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 33, 24, 0.22)';
    ctx.fill();

    // Seçili birlik grubu halkası (oyuncu birimleri)
    const seciliGrup = savasDurumu.seciliBirlikGrubu || 'tumu';
    if (
      (asama === 'catisma' || asama === 'hazirlik') &&
      b.taraf === 'oyuncu' &&
      !b.bozgundaMi &&
      (seciliGrup === 'tumu' || seciliGrup === b.tur)
    ) {
      const tekilSecim = seciliGrup !== 'tumu';
      const secimR =
        (b.tur === 'suvari' ? 13.5 : 11) + Math.sin(zamanSaniye * 5) * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, secimR, 0, Math.PI * 2);
      ctx.fillStyle = tekilSecim
        ? 'rgba(250, 204, 21, 0.16)'
        : 'rgba(250, 204, 21, 0.07)';
      ctx.fill();
      ctx.strokeStyle = tekilSecim
        ? 'rgba(234, 179, 8, 0.88)'
        : 'rgba(217, 155, 38, 0.48)';
      ctx.lineWidth = tekilSecim ? 1.8 : 1.3;
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(b.aci);

    if (b.tur === 'piyade') {
      // Kare/kalkan piyade
      ctx.fillStyle = vuruldu ? '#ef4444' : renk;
      ctx.strokeStyle = vuruldu ? '#fef08a' : '#2b2118';
      ctx.lineWidth = vuruldu ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.roundRect(-7, -7, 14, 14, 3);
      ctx.fill();
      ctx.stroke();
      // Ön mızrak ucu
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(13, 0);
      ctx.strokeStyle = '#3b2e22';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (b.tur === 'okcu') {
      // Üçgen/yay okçu
      ctx.fillStyle = vuruldu ? '#ef4444' : renk;
      ctx.strokeStyle = vuruldu ? '#fef08a' : '#2b2118';
      ctx.lineWidth = vuruldu ? 2.3 : 1.3;
      ctx.beginPath();
      ctx.moveTo(8.5, 0);
      ctx.lineTo(-6.5, -6.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-6.5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Kavisli yay
      ctx.beginPath();
      ctx.arc(4.5, 0, 6.5, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.strokeStyle = '#5c4028';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (b.tur === 'kuzeyBaltacisi') {
      // Buz mavisi/gümüş kalın kalkan kare + çift başlı balta
      ctx.fillStyle = vuruldu ? '#ef4444' : '#38bdf8';
      ctx.strokeStyle = vuruldu ? '#fef08a' : '#e2e8f0';
      ctx.lineWidth = vuruldu ? 2.4 : 2.1;
      ctx.fillRect(-7.5, -7.5, 15, 15);
      ctx.strokeRect(-7.5, -7.5, 15, 15);
      // Çift başlı balta çizgisi
      ctx.beginPath();
      ctx.moveTo(-4, 5);
      ctx.lineTo(11, -5);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(9.5, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.tur === 'atliOkcu') {
      // Açık sarı/turkuaz süvari baklavası + yay detayı
      ctx.fillStyle = vuruldu ? '#ef4444' : '#14b8a6';
      ctx.strokeStyle = vuruldu ? '#fef08a' : '#fde047';
      ctx.lineWidth = vuruldu ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(0, -6.8);
      ctx.lineTo(-9, 0);
      ctx.lineTo(0, 6.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, 0, 5.2, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (b.tur === 'agirSovalye') {
      // Çift katmanlı zırhlı altın/beyaz baklava + ağır mızrak
      ctx.fillStyle = vuruldu ? '#ef4444' : renk;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(0, -9);
      ctx.lineTo(-11.5, 0);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(0, -5.5);
      ctx.lineTo(-7, 0);
      ctx.lineTo(0, 5.5);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(20, 0);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    } else {
      // Baklava/mızrak süvari
      ctx.fillStyle = vuruldu ? '#ef4444' : renk;
      ctx.strokeStyle = vuruldu ? '#fef08a' : '#f3d27a';
      ctx.lineWidth = vuruldu ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(0, -7.5);
      ctx.lineTo(-10, 0);
      ctx.lineTo(0, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Uzun süvari mızrağı
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(17, 0);
      ctx.strokeStyle = '#3b2e22';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();

    // Küçük hareketli sancak flaması (birlik üzerinde)
    const flamaFaz = b.x * 0.04 + b.y * 0.03;
    const flamaDalga = Math.sin(zamanSaniye * 6.5 + flamaFaz) * 1.4;
    const flamaYon = b.taraf === 'oyuncu' ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(-2, -6);
    ctx.lineTo(-2, -16);
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.lineTo(-2 + flamaYon * 7, -13.5 + flamaDalga);
    ctx.lineTo(-2, -11);
    ctx.closePath();
    ctx.fillStyle = renk;
    ctx.fill();

    // Anlık kırmızı hasar halkası
    if (vuruldu) {
      ctx.beginPath();
      ctx.arc(0, 0, b.tur === 'suvari' ? 14 : 11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.fill();
    }

    // Hasar almışsa ince can çubuğu
    if (b.can < b.maksCan * 0.96) {
      const oran = aralikta(b.can / b.maksCan, 0, 1);
      ctx.fillStyle = 'rgba(43, 33, 24, 0.55)';
      ctx.fillRect(-8, -14, 16, 3);
      ctx.fillStyle = oran > 0.45 ? '#2f6b4f' : '#b91c1c';
      ctx.fillRect(-8, -14, 16 * oran, 3);
    }

    // Seviye 2 (Gümüş) ve Seviye 3 (Altın) rütbe yıldızı
    if ((b.seviye || 1) >= 2) {
      ctx.save();
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = b.seviye >= 3 ? '#facc15' : '#e2e8f0';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      const yildiz = b.seviye >= 3 ? '★★' : '★';
      const yildizY = b.can < b.maksCan * 0.96 ? -19 : -13;
      ctx.strokeText(yildiz, 0, yildizY);
      ctx.fillText(yildiz, 0, yildizY);
      ctx.restore();
    }

    // Bozgun işareti
    if (b.bozgundaMi) {
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -16 + Math.sin(zamanSaniye * 14) * 1.5);
    }

    // Orman ağacı altındaysa hafif yaprak gölgesi düşür
    if (
      araziTuru === 'orman' &&
      (detay.agaclar || []).some(
        (agac) => Math.hypot(b.x - agac.x, b.y - agac.y) < agac.r * 0.98
      )
    ) {
      ctx.beginPath();
      ctx.arc(0, 0, b.tur === 'suvari' ? 11.5 : 9.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(18, 38, 20, 0.32)';
      ctx.fill();
    }

    ctx.restore();
  }

  // 5) Uçuş halindeki eğimli oklar
  for (const ok of savasDurumu.oklar) {
    const t = aralikta(ok.gecen / Math.max(0.01, ok.sure), 0, 1);
    const yerX = ok.basX + (ok.bitX - ok.basX) * t;
    const yerY = ok.basY + (ok.bitY - ok.basY) * t;
    const yukseklik = Math.sin(t * Math.PI) * ok.yayYuksekligi;
    const cizimY = yerY - yukseklik;

    const dt = 0.04;
    const t2 = Math.min(1, t + dt);
    const ileriX = ok.basX + (ok.bitX - ok.basX) * t2;
    const ileriY =
      ok.basY + (ok.bitY - ok.basY) * t2 - Math.sin(t2 * Math.PI) * ok.yayYuksekligi;
    const aci = Math.atan2(ileriY - cizimY, ileriX - yerX);

    // Okun arkasında ince beyaz uçuş izi (trail)
    const izBasT = Math.max(0, t - 0.14);
    const izAdim = 6;
    ctx.save();
    ctx.beginPath();
    for (let s = 0; s <= izAdim; s++) {
      const k = izBasT + ((t - izBasT) * s) / izAdim;
      const ix = ok.basX + (ok.bitX - ok.basX) * k;
      const iy =
        ok.basY + (ok.bitY - ok.basY) * k - Math.sin(k * Math.PI) * ok.yayYuksekligi;
      if (s === 0) ctx.moveTo(ix, iy);
      else ctx.lineTo(ix, iy);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // Gölge
    ctx.beginPath();
    ctx.arc(yerX, yerY, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 33, 24, 0.16)';
    ctx.fill();

    // Ok gövdesi
    ctx.save();
    ctx.translate(yerX, cizimY);
    ctx.rotate(aci);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(6, 0);
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Ok ucu
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(4, -2);
    ctx.lineTo(4, 2);
    ctx.closePath();
    ctx.fillStyle = '#5c4632';
    ctx.fill();
    ctx.restore();
  }

  // 6) Parçacıklar
  for (const p of savasDurumu.parcaciklar) {
    ctx.save();
    ctx.globalAlpha = aralikta(p.omur / p.maksOmur, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.renk;
    ctx.fill();
    ctx.restore();
  }

  // 6.5) Koçbaşı ve Mancınık çizimi (2D Kuşatma Silahları)
  if (savasDurumu.kocbasi && savasDurumu.kocbasi.aktif && savasDurumu.kocbasi.can > 0) {
    const kb = savasDurumu.kocbasi;
    const tepme = Math.sin(kb.vurusAnim * Math.PI) * 14;
    ctx.save();
    ctx.translate(kb.x + tepme, kb.y);
    // Gölge
    ctx.fillStyle = 'rgba(28, 20, 14, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tekerlekler
    ctx.fillStyle = '#3b2410';
    for (const wx of [-18, 16]) {
      ctx.beginPath();
      ctx.arc(wx, 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1208';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Demir uçlu kütük
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(-20, -2, 48, 8);
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(28, -5);
    ctx.lineTo(38, 2);
    ctx.lineTo(28, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();
    // Koruyucu eğimli ahşap çatı
    ctx.fillStyle = '#7c4d2b';
    ctx.strokeStyle = '#2b180a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.lineTo(-20, -16);
    ctx.lineTo(22, -16);
    ctx.lineTo(26, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Kendi küçük can çubuğu
    const oran = aralikta(kb.can / kb.maksCan, 0, 1);
    ctx.fillStyle = 'rgba(28, 22, 18, 0.72)';
    ctx.fillRect(-24, -26, 48, 5);
    ctx.fillStyle = oran > 0.45 ? '#2f6b4f' : '#ea580c';
    ctx.fillRect(-24, -26, 48 * oran, 5);
    ctx.restore();
  }

  if (savasDurumu.mancinik && savasDurumu.mancinik.aktif) {
    const mc = savasDurumu.mancinik;
    ctx.save();
    ctx.translate(mc.x, mc.y);
    // Gölge
    ctx.fillStyle = 'rgba(28, 20, 14, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ahşap taban çerçevesi
    ctx.fillStyle = '#7c4d2b';
    ctx.strokeStyle = '#2b180a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-24, -4, 48, 13);
    ctx.strokeRect(-24, -4, 48, 13);
    // Yan destek dikmesi
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(4, -22);
    ctx.lineTo(14, -4);
    ctx.strokeStyle = '#4a2e16';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // Hareketli fırlatma kolu
    const kolAci = -2.2 + mc.kolAnim * 1.9;
    ctx.save();
    ctx.translate(4, -18);
    ctx.rotate(kolAci);
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    // Kaya haznesi
    ctx.fillStyle = '#3b2410';
    ctx.beginPath();
    ctx.arc(30, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // Uçuş halindeki Mancınık kaya mermileri
  for (const kaya of savasDurumu.kayalar || []) {
    const t = aralikta(kaya.gecen / Math.max(0.01, kaya.sure), 0, 1);
    const yerX = kaya.basX + (kaya.bitX - kaya.basX) * t;
    const yerY = kaya.basY + (kaya.bitY - kaya.basY) * t;
    const yuk = Math.sin(t * Math.PI) * kaya.yayYuksekligi;
    // Zemin gölgesi
    ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(yerX, yerY, 8 + (1 - Math.sin(t * Math.PI)) * 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kaya gövdesi
    ctx.fillStyle = '#57534e';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(yerX, yerY - yuk, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 7) Araziye özel üst atmosfer katmanı
  if (araziTuru === 'orman') {
    for (const agac of detay.agaclar || []) {
      const salinim = Math.sin(zamanSaniye * 1.2 + agac.faz) * 1.4;
      ctx.beginPath();
      ctx.arc(agac.x + salinim, agac.y, agac.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(38, 74, 40, 0.40)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(24, 52, 26, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        agac.x - agac.r * 0.22 + salinim * 0.7,
        agac.y - agac.r * 0.2,
        agac.r * 0.62,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = 'rgba(64, 106, 60, 0.30)';
      ctx.fill();
    }
  } else if (araziTuru === 'karli_yayla') {
    ctx.save();
    for (const kar of detay.karTaneleri || []) {
      const x =
        ((kar.x + zamanSaniye * kar.hizX + Math.sin(zamanSaniye * 1.8 + kar.faz) * 14) %
          SAVAS_GENISLIK +
          SAVAS_GENISLIK) %
        SAVAS_GENISLIK;
      const y = (kar.y + zamanSaniye * kar.hizY) % SAVAS_YUKSEKLIK;
      ctx.beginPath();
      ctx.arc(x, y, kar.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 206, 226, 0.42)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.restore();
  } else if (araziTuru === 'bozkir') {
    ctx.save();
    for (const toz of detay.tozZerrecikleri || []) {
      const x = (toz.x + zamanSaniye * toz.hizX) % SAVAS_GENISLIK;
      const y =
        ((toz.y + zamanSaniye * toz.hizY + Math.sin(zamanSaniye * 2.2 + toz.faz) * 8) %
          SAVAS_YUKSEKLIK +
          SAVAS_YUKSEKLIK) %
        SAVAS_YUKSEKLIK;
      ctx.beginPath();
      ctx.moveTo(x - toz.uzunluk, y - 1);
      ctx.lineTo(x, y);
      ctx.strokeStyle = 'rgba(202, 166, 104, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, toz.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(232, 200, 140, 0.46)';
      ctx.fill();
    }
    ctx.restore();
  }

  // Dış kartografik sınır çizgisi
  ctx.strokeStyle = 'rgba(74, 58, 42, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, SAVAS_GENISLIK - 20, SAVAS_YUKSEKLIK - 20);
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, SAVAS_GENISLIK - 32, SAVAS_YUKSEKLIK - 32);

  ctx.restore();
}

/**
 * Savaşta hayatta kalan Seviye 1 ve Seviye 2 birlikler için tecrübe/terfi hesaplar.
 * - Kazanılan 2D Savaş:
 *   - Sv 1→2: öldürme >= 1 ise %50, değilse %20
 *   - Sv 2→3: öldürme >= 1 ise %25, değilse %10
 * - Otomatik Hesapla: yarı oranlar (%10 / %5)
 * - Geri Çekilme / Yenilgi: yalnızca öldürme >= 1 olanlar için %10
 */
export function terfiHesapla(
  tarafBirimleri = [],
  kalanBirlikler = {},
  mevcutSeviyeler = null,
  sonucTuru = 'zafer',
  otomatikMi = false,
  rastgele = Math.random,
  ekTerfiIhtimali = 0
) {
  const senkron = seviyeDagiliminiSenkronla(kalanBirlikler, mevcutSeviyeler);
  const ozetHarita = new Map();
  let elitOlanToplam = 0;

  function kayitEkle(tur, kaynakSeviye, adet) {
    if (adet <= 0) return;
    const anahtar = `${tur}|${kaynakSeviye}`;
    const mevcut = ozetHarita.get(anahtar);
    if (mevcut) mevcut.adet += adet;
    else {
      ozetHarita.set(anahtar, {
        tur,
        kaynakSeviye,
        hedefSeviye: kaynakSeviye + 1,
        adet,
      });
    }
    if (kaynakSeviye + 1 === 3) elitOlanToplam += adet;
  }

  if (otomatikMi) {
    const sv1Oran = Math.min(0.95, (sonucTuru === 'zafer' ? 0.1 : 0.04) + ekTerfiIhtimali);
    const sv2Oran = Math.min(0.95, (sonucTuru === 'zafer' ? 0.05 : 0.02) + ekTerfiIhtimali);
    for (const tur of BIRLIK_SIRASI) {
      const s1 = senkron[tur][1] || 0;
      const s2 = senkron[tur][2] || 0;
      let terfi1 = 0;
      let terfi2 = 0;
      for (let i = 0; i < s1; i++) {
        if (rastgele() < sv1Oran) terfi1++;
      }
      for (let i = 0; i < s2; i++) {
        if (rastgele() < sv2Oran) terfi2++;
      }
      senkron[tur][1] -= terfi1;
      senkron[tur][2] += terfi1;
      senkron[tur][2] -= terfi2;
      senkron[tur][3] += terfi2;
      kayitEkle(tur, 1, terfi1);
      kayitEkle(tur, 2, terfi2);
    }
  } else {
    const kalanHavuz = {
      piyade: { ...senkron.piyade },
      okcu: { ...senkron.okcu },
      suvari: { ...senkron.suvari },
    };

    for (const b of tarafBirimleri) {
      if (!b.hayattaMi) continue;
      const kaynakSeviye = b.seviye || 1;
      if (kaynakSeviye !== 1 && kaynakSeviye !== 2) continue;

      const oldurduMu = (b.oldurmeSayisi || 0) >= 1;
      let ihtimal = 0;
      if (sonucTuru === 'zafer') {
        if (kaynakSeviye === 1) ihtimal = Math.min(0.95, (oldurduMu ? 0.5 : 0.2) + ekTerfiIhtimali);
        else ihtimal = Math.min(0.95, (oldurduMu ? 0.25 : 0.1) + ekTerfiIhtimali);
      } else {
        ihtimal = oldurduMu ? Math.min(0.95, 0.1 + ekTerfiIhtimali) : 0;
      }
      if (ihtimal <= 0) continue;

      const tur = b.tur;
      const musait = kalanHavuz[tur]?.[kaynakSeviye] || 0;
      if (musait <= 0) continue;

      let terfiSayisi = 0;
      const adet = Math.min(musait, Math.max(1, Math.round(b.temsilAsker || 1)));
      for (let i = 0; i < adet; i++) {
        if (rastgele() < ihtimal) terfiSayisi++;
      }
      if (terfiSayisi > 0) {
        kalanHavuz[tur][kaynakSeviye] -= terfiSayisi;
        kayitEkle(tur, kaynakSeviye, terfiSayisi);
      }
    }
  }

  return {
    terfiEdenler: Array.from(ozetHarita.values()),
    elitOlanToplam,
  };
}

/**
 * Savaşı anlık olarak taş-kağıt-makas, arazi, Demircilik ve Sur bonuslarına göre hesaplar.
 */
export function otomatikSavasHesapla(karsilasma, araziTuruParam = null) {
  const oBas = birlikKopyala(karsilasma.oyuncuBirlikleri);
  const dBas = birlikKopyala(karsilasma.dusmanBirlikleri);

  const araziBilgisi = araziBilgisiAl(araziTuruParam || karsilasma?.araziTuru);
  const ac = araziBilgisi.carpanlar;

  const oBonus = karsilasma.oyuncuBonuslari || { saldiri: 0, savunma: 0 };
  const dBonus = karsilasma.dusmanBonuslari || { saldiri: 0, savunma: 0 };
  const surCarpani = karsilasma.kusatmaMi
    ? 1 + (karsilasma.surSavunmaBonusu || 0) / 100
    : 1;
  const kaleAzaltmaCarpani =
    karsilasma.kusatmaMi && karsilasma.yerlesimTuru === 'kale'
      ? 1 - aralikta((karsilasma.kaleHasarAzaltma ?? 25) / 100, 0, 0.6)
      : 1;

  function gucHesapla(b, bonus, savunmaCarpani) {
    const p = bonusluIstatistikHesapla('piyade', bonus);
    const o = bonusluIstatistikHesapla('okcu', bonus);
    const s = bonusluIstatistikHesapla('suvari', bonus);
    return (
      b.piyade *
        (p.saldiri * (0.85 + 0.15 * ac.piyadeHiz) +
          p.savunma * 0.85 * savunmaCarpani * ac.piyadeSavunma) +
      b.okcu *
        (o.saldiri * 1.15 * ac.okcuHasar * (0.82 + 0.18 * ac.okcuMenzil) +
          o.savunma * 0.65 * savunmaCarpani * ac.okcuSavunma) +
      b.suvari *
        (s.saldiri * 1.25 * (0.55 + 0.45 * ac.suvariHucumHasar) * (0.8 + 0.2 * ac.suvariHiz) +
          s.savunma * 0.8 * savunmaCarpani * ac.suvariSavunma)
    );
  }

  const oMoralCarpan = aralikta((karsilasma.oyuncuBaslangicMorali ?? 100) / 100, 0.6, 1.05);
  const oGuc = Math.max(1, gucHesapla(oBas, oBonus, 1) * oMoralCarpan * kaleAzaltmaCarpani);
  const dGuc = Math.max(1, gucHesapla(dBas, dBonus, surCarpani));

  const oyuncuKazandiMi = oGuc >= dGuc;
  const gucOrani = oyuncuKazandiMi ? dGuc / oGuc : oGuc / dGuc;

  const kazananKayipOrani = aralikta(0.12 + gucOrani * 0.42, 0.08, 0.62);
  const kaybedenKayipOrani = aralikta(0.68 + (1 - gucOrani) * 0.3, 0.62, 0.98);

  function kayipDagit(bas, oran) {
    const piyade = Math.min(bas.piyade, Math.round(bas.piyade * Math.min(1, oran * 1.05)));
    const okcu = Math.min(bas.okcu, Math.round(bas.okcu * Math.min(1, oran * 0.92)));
    const suvari = Math.min(bas.suvari, Math.round(bas.suvari * Math.min(1, oran * 0.98)));
    return {
      piyade,
      okcu,
      suvari,
      toplam: piyade + okcu + suvari,
    };
  }

  const oKayip = kayipDagit(oBas, oyuncuKazandiMi ? kazananKayipOrani : kaybedenKayipOrani);
  const dKayip = kayipDagit(dBas, oyuncuKazandiMi ? kaybedenKayipOrani : kazananKayipOrani);

  const oyuncuKalan = {
    piyade: oBas.piyade - oKayip.piyade,
    okcu: oBas.okcu - oKayip.okcu,
    suvari: oBas.suvari - oKayip.suvari,
    toplam: birlikToplamiHesapla({
      piyade: oBas.piyade - oKayip.piyade,
      okcu: oBas.okcu - oKayip.okcu,
      suvari: oBas.suvari - oKayip.suvari,
    }),
  };
  const dusmanKalan = {
    piyade: dBas.piyade - dKayip.piyade,
    okcu: dBas.okcu - dKayip.okcu,
    suvari: dBas.suvari - dKayip.suvari,
    toplam: birlikToplamiHesapla({
      piyade: dBas.piyade - dKayip.piyade,
      okcu: dBas.okcu - dKayip.okcu,
      suvari: dBas.suvari - dKayip.suvari,
    }),
  };

  const oyuncuTerfi = terfiHesapla(
    [],
    oyuncuKalan,
    karsilasma.oyuncuBirlikSeviyeleri,
    oyuncuKazandiMi ? 'zafer' : 'yenilgi',
    true,
    Math.random,
    yetenekAcikMi(karsilasma.acikYetenekler, 'efsanevi_komutan') ? 0.15 : 0
  );
  const dusmanTerfi = terfiHesapla(
    [],
    dusmanKalan,
    karsilasma.dusmanBirlikSeviyeleri,
    oyuncuKazandiMi ? 'yenilgi' : 'zafer',
    true
  );

  const hamOtoGanimet = ganimetHesapla(karsilasma, dKayip.toplam, oyuncuKazandiMi);
  const otoYagmaCarpani = kisilikVerisiAl(karsilasma?.oyuncuKisilik).yagmaCarpani;
  return {
    kazanan: oyuncuKazandiMi ? 'oyuncu' : 'dusman',
    kusatmaMi: Boolean(karsilasma.kusatmaMi),
    eleGecirildiMi: Boolean(oyuncuKazandiMi && karsilasma.kusatmaMi),
    oyuncuBaslangic: oBas,
    oyuncuKalan,
    oyuncuKayiplari: oKayip,
    dusmanBaslangic: dBas,
    dusmanKalan,
    dusmanKayiplari: dKayip,
    terfiEdenler: oyuncuTerfi.terfiEdenler,
    oyuncuTerfiEdenler: oyuncuTerfi.terfiEdenler,
    dusmanTerfiEdenler: dusmanTerfi.terfiEdenler,
    elitOlanToplam: oyuncuTerfi.elitOlanToplam,
    oyuncuSonMoral: oyuncuKazandiMi ? Math.max(60, Math.round(100 - kazananKayipOrani * 45)) : 32,
    dusmanSonMoral: oyuncuKazandiMi ? 12 : 76,
    ganimet: {
      altin: Math.round((hamOtoGanimet.altin || 0) * otoYagmaCarpani),
      erzak: Math.round((hamOtoGanimet.erzak || 0) * otoYagmaCarpani),
    },
  };
}
