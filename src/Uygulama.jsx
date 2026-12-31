import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BASLANGIC_KAYNAKLARI,
  GUN_SURESI_SANIYE,
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
  OYUNCU_KRALLIK_ID,
  tarihBilgisiAl,
  tarihMetniOlustur,
} from './sabitler/krallikVerileri.js';
import {
  binaSeviyeVerisiAl,
  yerlesimIstatistikleriniSenkronla,
} from './veri/binaVerileri.js';
import {
  BIRLIK_SIRASI,
  BIRLIK_TANIMLARI,
  TERFI_MALIYETLERI,
  birlikTerfiEt,
  birlikToplamiHesapla,
  egitimSuresiHesapla,
  seviyeDagiliminiSenkronla,
  terfiListesiUygula,
} from './veri/birlikVerileri.js';
import {
  EVLILIK_CEYIZ_BEDELI,
  KRAL_KISILIKLERI,
  TAKVIYE_BEKLEME_GUN,
  YABANCI_KRALLIK_SIRASI,
  baslangicDiplomasiDurumuOlustur,
  baslangicKronikKayitlariOlustur,
} from './veri/kralKisilikleri.js';
import {
  askerMaliyetIndirimiHesapla,
  kisilikVerisiAl,
  onurDegistir,
} from './veri/kisilikVerileri.js';
import {
  XP_ODULLERI,
  hukumdarTecrubeEkle,
  yetenekAcikMi,
  yetenekAcilabilirMi,
} from './veri/yetenekVerileri.js';
import YetenekAgaciModali from './bilesenler/YetenekAgaciModali.jsx';
import KusatmaKampiPaneli from './bilesenler/KusatmaKampiPaneli.jsx';
import ParaliAskerModali from './bilesenler/ParaliAskerModali.jsx';
import {
  KUSATMA_SILAH_TANIMLARI,
  kusatmaSilahSuresiHesapla,
  varsayilanKusatmaSilahlari,
} from './veri/kusatmaSilahVerileri.js';
import {
  DEREBEYI_CAGIRMA_NUFUZ,
  ORDU_UYUM_YENILEME_NUFUZ,
  oyuncuBeyEmriAyarla,
  yeniDerebeyiAta,
} from './motor/beyYonetici.js';
import OrduKurModali from './bilesenler/OrduKurModali.jsx';
import {
  baslangicKervanlariOlustur,
  kervanKoruOyuncu,
  kervanYagmalaOyuncu,
} from './motor/kervanMotoru.js';
import { baslangicHaydutKamplariOlustur } from './motor/haydutMotoru.js';
import {
  istilaAktifMi,
  istilaOnUyariKontrolEt,
  istilaZaferKontrolEt,
  ortakCepheKontrolEt,
  varsayilanIstilaDurumu,
} from './motor/istilaMotoru.js';
import {
  diplomasiMesajiGonder,
  kronikKaydiUret,
} from './servisler/geminiServisi.js';
import {
  enSonKaydiBul,
  kayitSil,
  kayitVerisiYukle,
  oyunuKaydet,
} from './servisler/kayitServisi.js';
import {
  altinVeInsaatSesiCal,
  arayuzTiklamasiCal,
  orduHareketSesiCal,
  sesAcikMi,
  sesBaglamiCalisiyorMu,
  sesDurumuAyarla,
  sesMotorunuHazirla,
  terfiTiniCal,
  yenilgiSesiCal,
  zaferSesiCal,
} from './servisler/sesMotoru.js';
import { araziOnbellegiOlustur } from './motor/cizimMotoru.js';
import {
  baslangicOrdulariOlustur,
  enYakinKaraNoktasiBul,
  haritaUret,
  karaYoluBul,
} from './motor/haritaUretici.js';
import {
  catismaEfektiEkle,
  ekonomiOzetiHesapla,
  karsilasmaOlusturKusatma,
  karsilasmaOlusturOrdu,
  koalisyonKontrolEt,
  orduYerlesimeYakinMi,
  oyunSonuKontrolEt,
  oyuncuOrdusuBonuslariniGuncelle,
  yakindakiDostlariBirlestir,
  yikilanKralliklariKontrolEt,
} from './motor/oyunDongusu.js';
import BildirimKutusu from './bilesenler/BildirimKutusu.jsx';
import DiplomasiModali from './bilesenler/DiplomasiModali.jsx';
import DiyarKronigiModali from './bilesenler/DiyarKronigiModali.jsx';
import DugunModali from './bilesenler/DugunModali.jsx';
import DunyaHaritasi from './bilesenler/DunyaHaritasi.jsx';
import GirisEkrani from './bilesenler/GirisEkrani.jsx';
import HaritaLejanti from './bilesenler/HaritaLejanti.jsx';
import KayitModali from './bilesenler/KayitModali.jsx';
import KontrolIpucu from './bilesenler/KontrolIpucu.jsx';
import OrduPaneli from './bilesenler/OrduPaneli.jsx';
import OyunSonuEkrani from './bilesenler/OyunSonuEkrani.jsx';
import SancakAfisi from './bilesenler/SancakAfisi.jsx';
import SavasEkrani from './bilesenler/SavasEkrani.jsx';
import SavasSonucModali from './bilesenler/SavasSonucModali.jsx';
import SolMenuCubugu from './bilesenler/SolMenuCubugu.jsx';
import UstBar from './bilesenler/UstBar.jsx';
import YerlesimPaneli from './bilesenler/YerlesimPaneli.jsx';
import YonetimModali from './bilesenler/YonetimModali.jsx';

function bosIstatistikler() {
  return {
    kazanilanSavas: 0,
    kaybedilenSavas: 0,
    eleGecirilenKale: 0,
    eleGecirilenYerlesim: 0,
    yetistirilenAsker: 0,
  };
}

function yeniOyunDurumuOlustur(
  tohum = Date.now(),
  oyuncuKrallikAdi = 'Kuzey Beyliği',
  baslangicHizi = 0,
  oyuncuHukumdar = {
    ad: 'Mehmet',
    cinsiyet: 'erkek',
    unvan: 'Kral',
    tamAd: 'Kral Mehmet',
  },
  oyuncuKisilik = 'onurlu'
) {
  const temizAd = (oyuncuKrallikAdi || 'Kuzey Beyliği').trim() || 'Kuzey Beyliği';
  KRALLIK_HARITASI[OYUNCU_KRALLIK_ID].ad = temizAd;
  const kisilikBilgi = kisilikVerisiAl(oyuncuKisilik);

  const harita = haritaUret(tohum);
  const ordular = baslangicOrdulariOlustur(harita, harita.yerlesimler, tohum);
  const araziTuvali = araziOnbellegiOlustur(harita, 'Bahar');
  const oyuncuBaskenti =
    harita.yerlesimler.find(
      (y) => y.krallikId === OYUNCU_KRALLIK_ID && y.tur === 'sehir'
    ) ||
    harita.yerlesimler.find(
      (y) => y.krallikId === OYUNCU_KRALLIK_ID && y.tur === 'kale'
    );

  for (const ordu of ordular) {
    ordu.moral = 100;
    ordu.dokunulmazlikSuresi = 0;
    ordu.takipEdilenOrduId = null;
    ordu.saldiriHedefiYerlesimId = null;
  }

  const durum = {
    harita,
    ordular,
    araziTuvali,
    sonAraziMevsimi: 'Bahar',
    oyuncuKrallikAdi: temizAd,
    oyuncuHukumdar,
    oyuncuKisilik: kisilikBilgi.id,
    onurPuani: kisilikBilgi.baslangicOnuru,
    hukumdarSeviye: 1,
    hukumdarTecrube: 0,
    yetenekPuani: 0,
    acikYetenekler: [],
    nufuzPuani: 45,
    birlesikOrdu: { aktif: false, uyum: 100, uyeIdler: [] },
    oyuncuKusatmaKampi: null,
    beyEmri: 'kaleyi_savun',
    kervanlar: baslangicKervanlariOlustur(harita),
    haydutKamplari: baslangicHaydutKamplariOlustur(harita),
    istilaDurumu: varsayilanIstilaDurumu(),
    yikilanKralliklar: {},
    bekleyenKronikOlaylari: [],
    oyunHizi: baslangicHizi,
    toplamGun: 1,
    gunIciSure: 0,
    kaynaklar: { ...BASLANGIC_KAYNAKLARI },
    gunlukOzet: null,
    seciliYerlesimId: null,
    yonetimYerlesimId: null,
    uzerindekiYerlesimId: null,
    orduKomutModu: false,
    hedefEfekti: null,
    savasAktifMi: false,
    savasGecmisi: [],
    seferIstatistikleri: bosIstatistikler(),
    yapayZekaYenidenDogus: {},
    yapayZekaEkonomileri: {},
    yapayZekaIliskileri: {},
    koalisyonAktifMi: false,
    hanedanDurumu: {
      evliMi: false,
      esKrallikId: null,
      esAdi: null,
      evlilikGunu: null,
      sonTakviyeGunu: -TAKVIYE_BEKLEME_GUN,
    },
    haritaTozlari: [],
    catismaEfektleri: [],
    bekleyenAfisler: [],
    diplomasiDurumu: baslangicDiplomasiDurumuOlustur(),
    kronikKayitlari: baslangicKronikKayitlariOlustur(temizAd),
    oyunSonuGorulduMu: false,
    oyunSonuDurumu: null,
    bekleyenBildirimler: [],
    kamera: {
      x: oyuncuBaskenti ? oyuncuBaskenti.x : harita.kitaMerkezi.x,
      y: oyuncuBaskenti ? oyuncuBaskenti.y : harita.kitaMerkezi.y,
      olcek: 0.92,
      hedefOlcek: 0.92,
      odakEkranX: null,
      odakEkranY: null,
    },
  };

  oyuncuOrdusuBonuslariniGuncelle(durum);
  durum.gunlukOzet = ekonomiOzetiHesapla(durum);
  return durum;
}

function kayittanDurumKur(veri) {
  const temizAd = (veri.oyuncuKrallikAdi || 'Kuzey Beyliği').trim() || 'Kuzey Beyliği';
  KRALLIK_HARITASI[OYUNCU_KRALLIK_ID].ad = temizAd;

  const harita = haritaUret(veri.haritaTohumu);
  if (Array.isArray(veri.yerlesimler) && veri.yerlesimler.length > 0) {
    harita.yerlesimler = veri.yerlesimler.map((y) => {
      const kopya = { ...y };
      yerlesimIstatistikleriniSenkronla(kopya);
      return kopya;
    });
  }
  if (Array.isArray(veri.madenler)) {
    harita.madenler = veri.madenler.map((m) => ({ ...m }));
  }
  if (Array.isArray(veri.paraliAskerKamplari)) {
    harita.paraliAskerKamplari = veri.paraliAskerKamplari.map((k) => ({ ...k }));
  }

  const kayitliMevsim = tarihBilgisiAl(veri.toplamGun || 1).mevsim;
  const araziTuvali = araziOnbellegiOlustur(harita, kayitliMevsim);
  const ordular = (veri.ordular || []).map((o) => ({
    ...o,
    birlikler: { ...(o.birlikler || { piyade: 0, okcu: 0, suvari: 0 }) },
    bonuslar: { ...(o.bonuslar || { saldiri: 0, savunma: 0 }) },
    rotaNoktalari: Array.isArray(o.rotaNoktalari) ? [...o.rotaNoktalari] : [],
  }));

  const durum = {
    harita,
    ordular,
    araziTuvali,
    sonAraziMevsimi: kayitliMevsim,
    oyuncuKrallikAdi: temizAd,
    oyuncuHukumdar: veri.oyuncuHukumdar || {
      ad: 'Mehmet',
      cinsiyet: 'erkek',
      unvan: 'Kral',
      tamAd: 'Kral Mehmet',
    },
    oyuncuKisilik: veri.oyuncuKisilik || 'onurlu',
    onurPuani:
      typeof veri.onurPuani === 'number'
        ? veri.onurPuani
        : kisilikVerisiAl(veri.oyuncuKisilik || 'onurlu').baslangicOnuru,
    hukumdarSeviye: veri.hukumdarSeviye || 1,
    hukumdarTecrube: veri.hukumdarTecrube || 0,
    yetenekPuani: veri.yetenekPuani || 0,
    acikYetenekler: Array.isArray(veri.acikYetenekler)
      ? [...veri.acikYetenekler]
      : [],
    nufuzPuani: typeof veri.nufuzPuani === 'number' ? veri.nufuzPuani : 45,
    birlesikOrdu: veri.birlesikOrdu
      ? {
          aktif: Boolean(veri.birlesikOrdu.aktif),
          uyum: typeof veri.birlesikOrdu.uyum === 'number' ? veri.birlesikOrdu.uyum : 100,
          uyeIdler: Array.isArray(veri.birlesikOrdu.uyeIdler)
            ? [...veri.birlesikOrdu.uyeIdler]
            : [],
        }
      : { aktif: false, uyum: 100, uyeIdler: [] },
    oyuncuKusatmaKampi: veri.oyuncuKusatmaKampi
      ? {
          ...veri.oyuncuKusatmaKampi,
          silahlar: {
            ...varsayilanKusatmaSilahlari(),
            ...(veri.oyuncuKusatmaKampi.silahlar || {}),
          },
        }
      : null,
    beyEmri: veri.beyEmri || 'kaleyi_savun',
    kervanlar: Array.isArray(veri.kervanlar)
      ? veri.kervanlar.map((k) => ({ ...k }))
      : baslangicKervanlariOlustur(harita),
    haydutKamplari: Array.isArray(veri.haydutKamplari)
      ? veri.haydutKamplari.map((k) => ({ ...k }))
      : baslangicHaydutKamplariOlustur(harita),
    istilaDurumu: {
      ...varsayilanIstilaDurumu(),
      ...(veri.istilaDurumu || {}),
    },
    yikilanKralliklar: { ...(veri.yikilanKralliklar || {}) },
    bekleyenKronikOlaylari: [],
    oyunHizi: 1,
    toplamGun: veri.toplamGun || 1,
    gunIciSure: veri.gunIciSure || 0,
    kaynaklar: {
      altin: veri.kaynaklar?.altin ?? BASLANGIC_KAYNAKLARI.altin,
      erzak: veri.kaynaklar?.erzak ?? BASLANGIC_KAYNAKLARI.erzak,
    },
    gunlukOzet: null,
    seciliYerlesimId: null,
    yonetimYerlesimId: null,
    uzerindekiYerlesimId: null,
    orduKomutModu: false,
    hedefEfekti: null,
    savasAktifMi: false,
    savasGecmisi: Array.isArray(veri.savasGecmisi) ? [...veri.savasGecmisi] : [],
    seferIstatistikleri: { ...bosIstatistikler(), ...(veri.seferIstatistikleri || {}) },
    yapayZekaYenidenDogus: { ...(veri.yapayZekaYenidenDogus || {}) },
    yapayZekaEkonomileri: { ...(veri.yapayZekaEkonomileri || {}) },
    yapayZekaIliskileri: { ...(veri.yapayZekaIliskileri || {}) },
    koalisyonAktifMi: Boolean(veri.koalisyonAktifMi),
    hanedanDurumu: {
      evliMi: false,
      esKrallikId: null,
      esAdi: null,
      evlilikGunu: null,
      sonTakviyeGunu: -TAKVIYE_BEKLEME_GUN,
      ...(veri.hanedanDurumu || {}),
    },
    haritaTozlari: [],
    catismaEfektleri: [],
    bekleyenAfisler: [],
    diplomasiDurumu: (() => {
      const dip = veri.diplomasiDurumu || baslangicDiplomasiDurumuOlustur();
      for (const kId of Object.keys(dip)) {
        if (typeof dip[kId].esKrallikId === 'undefined') dip[kId].esKrallikId = null;
        if (typeof dip[kId].esAdi === 'undefined') dip[kId].esAdi = null;
      }
      if (veri.hanedanDurumu?.evliMi && veri.hanedanDurumu.esKrallikId && dip[veri.hanedanDurumu.esKrallikId]) {
        dip[veri.hanedanDurumu.esKrallikId].esKrallikId = OYUNCU_KRALLIK_ID;
        dip[veri.hanedanDurumu.esKrallikId].esAdi = veri.oyuncuHukumdar?.tamAd || 'Kral Mehmet';
      }
      return dip;
    })(),
    kronikKayitlari:
      Array.isArray(veri.kronikKayitlari) && veri.kronikKayitlari.length > 0
        ? veri.kronikKayitlari.map((k) => ({ ...k, yukleniyorMu: false }))
        : baslangicKronikKayitlariOlustur(),
    oyunSonuGorulduMu: Boolean(veri.oyunSonuGorulduMu),
    oyunSonuDurumu: veri.oyunSonuDurumu || null,
    bekleyenBildirimler: [],
    kamera: {
      x: veri.kamera?.x ?? harita.kitaMerkezi.x,
      y: veri.kamera?.y ?? harita.kitaMerkezi.y,
      olcek: veri.kamera?.olcek ?? 0.92,
      hedefOlcek: veri.kamera?.hedefOlcek ?? 0.92,
      odakEkranX: null,
      odakEkranY: null,
    },
  };

  oyuncuOrdusuBonuslariniGuncelle(durum);
  durum.gunlukOzet = ekonomiOzetiHesapla(durum);
  return durum;
}

let emirSayaci = 1;
let mesajSayaci = 1;
let kronikSayaci = 1;

function aralikta(deger, alt, ust) {
  return Math.max(alt, Math.min(ust, deger));
}

export default function Uygulama() {
  const durumRef = useRef(null);
  if (!durumRef.current) {
    durumRef.current = yeniOyunDurumuOlustur(Date.now(), 'Kuzey Beyliği', 0);
  }

  const gunIlerlemeRef = useRef(null);
  const sonAktifHizRef = useRef(1);
  const bildirimZamanlayicilariRef = useRef(new Map());

  const [girisEkraniAcikMi, setGirisEkraniAcikMi] = useState(true);
  const [enSonKayit, setEnSonKayit] = useState(() => enSonKaydiBul());
  const [kayitModaliAcikMi, setKayitModaliAcikMi] = useState(false);
  const [oyunSonuGorunurMu, setOyunSonuGorunurMu] = useState(false);
  const [sesAcik, setSesAcik] = useState(() => sesAcikMi());

  const [bildirimler, setBildirimler] = useState([]);
  const [aktifAfis, setAktifAfis] = useState(null);
  const [dugunBilgisi, setDugunBilgisi] = useState(null);
  const afisZamanlayiciRef = useRef(null);
  const [aktifKarsilasma, setAktifKarsilasma] = useState(null);
  const [savasSonucu, setSavasSonucu] = useState(null);
  const [aktifKervan, setAktifKervan] = useState(null);
  const [yetenekAgaciAcikMi, setYetenekAgaciAcikMi] = useState(false);
  const [orduKurAcikMi, setOrduKurAcikMi] = useState(false);
  const [seciliKampId, setSeciliKampId] = useState(null);
  const [seciliOrduId, setSeciliOrduId] = useState(null);

  const [diplomasiAcikMi, setDiplomasiAcikMi] = useState(false);
  const [diplomasiBaslangicKrallikId, setDiplomasiBaslangicKrallikId] = useState(
    YABANCI_KRALLIK_SIRASI[0]
  );
  const [diplomasiGonderiliyorMu, setDiplomasiGonderiliyorMu] = useState(false);
  const [okunmamisDiplomasiVarMi, setOkunmamisDiplomasiVarMi] = useState(false);

  const [kronikAcikMi, setKronikAcikMi] = useState(false);
  const [okunmamisKronikVarMi, setOkunmamisKronikVarMi] = useState(false);

  const diplomasiAcikRef = useRef(false);
  const kronikAcikRef = useRef(false);
  const girisAcikRef = useRef(true);
  useEffect(() => {
    diplomasiAcikRef.current = diplomasiAcikMi;
  }, [diplomasiAcikMi]);
  useEffect(() => {
    kronikAcikRef.current = kronikAcikMi;
  }, [kronikAcikMi]);
  useEffect(() => {
    girisAcikRef.current = girisEkraniAcikMi;
  }, [girisEkraniAcikMi]);

  // Kullanıcı etkileşiminde Web Audio bağlamı tamamen running olana kadar dinle (tarayıcı autoplay kilidi)
  useEffect(() => {
    function dinleyicileriKaldir() {
      window.removeEventListener('click', sesHazirla);
      window.removeEventListener('pointerup', sesHazirla);
      window.removeEventListener('keydown', sesHazirla);
    }
    function sesHazirla() {
      sesMotorunuHazirla();
      if (sesBaglamiCalisiyorMu()) {
        dinleyicileriKaldir();
      }
    }
    window.addEventListener('click', sesHazirla);
    window.addEventListener('pointerup', sesHazirla);
    window.addEventListener('keydown', sesHazirla);
    return dinleyicileriKaldir;
  }, []);

  const [arayuzDurumu, setArayuzDurumu] = useState(() => ({
    toplamGun: durumRef.current.toplamGun,
    kaynaklar: { ...durumRef.current.kaynaklar },
    gunlukOzet: { ...durumRef.current.gunlukOzet },
    oyunHizi: durumRef.current.oyunHizi,
    oyuncuKrallikAdi: durumRef.current.oyuncuKrallikAdi,
    seciliYerlesimId: durumRef.current.seciliYerlesimId,
    yonetimYerlesimId: durumRef.current.yonetimYerlesimId,
    orduKomutModu: durumRef.current.orduKomutModu,
    yakinlastirmaYuzdesi: Math.round(durumRef.current.kamera.olcek * 100),
    haritaTohumu: durumRef.current.harita.tohum,
    revizyon: 0,
  }));

  const bildirimKapat = useCallback((id) => {
    const z = bildirimZamanlayicilariRef.current.get(id);
    if (z) {
      clearTimeout(z);
      bildirimZamanlayicilariRef.current.delete(id);
    }
    setBildirimler((onceki) => onceki.filter((b) => b.id !== id));
  }, []);

  const afisKapat = useCallback(() => {
    if (afisZamanlayiciRef.current) {
      clearTimeout(afisZamanlayiciRef.current);
      afisZamanlayiciRef.current = null;
    }
    setAktifAfis(null);
  }, []);

  const afisGoster = useCallback((afis) => {
    if (afisZamanlayiciRef.current) {
      clearTimeout(afisZamanlayiciRef.current);
    }
    setAktifAfis(afis);
    afisZamanlayiciRef.current = setTimeout(() => {
      setAktifAfis(null);
      afisZamanlayiciRef.current = null;
    }, 5500);
  }, []);

  const bekleyenBildirimleriBosalt = useCallback(() => {
    const d = durumRef.current;
    if (d.bekleyenAfisler && d.bekleyenAfisler.length > 0) {
      const sonAfis = d.bekleyenAfisler.splice(0, d.bekleyenAfisler.length).pop();
      if (sonAfis) {
        afisGoster(sonAfis);
      }
    }
    if (!d.bekleyenBildirimler || d.bekleyenBildirimler.length === 0) return;

    const yeniler = d.bekleyenBildirimler.splice(0, d.bekleyenBildirimler.length);
    setBildirimler((onceki) => [...onceki, ...yeniler].slice(-4));

    for (const b of yeniler) {
      const z = setTimeout(() => {
        bildirimKapat(b.id);
      }, 4500);
      bildirimZamanlayicilariRef.current.set(b.id, z);
    }
  }, [afisGoster, bildirimKapat]);

  useEffect(() => {
    const zamanlayicilar = bildirimZamanlayicilariRef.current;
    return () => {
      for (const z of zamanlayicilar.values()) {
        clearTimeout(z);
      }
      zamanlayicilar.clear();
    };
  }, []);

  const oyunSonuKontrolVeTetikle = useCallback(() => {
    const d = durumRef.current;
    if (girisAcikRef.current || d.savasAktifMi) return;
    const sonucTuru = oyunSonuKontrolEt(d);
    if (!sonucTuru) return;

    d.oyunHizi = 0;
    d.oyunSonuDurumu = sonucTuru;
    d.oyunSonuGorulduMu = true;
    d.yonetimYerlesimId = null;
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    setKayitModaliAcikMi(false);
    setOyunSonuGorunurMu(true);
    if (sonucTuru === 'zafer') zaferSesiCal();
    else yenilgiSesiCal();
  }, []);

  const arayuzuSenkronla = useCallback(
    (otomatikKayitGerekli = false) => {
      const d = durumRef.current;
      d.gunlukOzet = ekonomiOzetiHesapla(d);
      if (d.bekleyenKronikOlaylari && d.bekleyenKronikOlaylari.length > 0) {
        const olaylar = d.bekleyenKronikOlaylari.splice(0, d.bekleyenKronikOlaylari.length);
        for (const olay of olaylar) {
          const kayitId = `krn_${Date.now()}_${kronikSayaci++}`;
          const tarih = tarihMetniOlustur(d.toplamGun);
          d.kronikKayitlari.push({
            id: kayitId,
            tarih,
            kategori: olay.kategori || 'olay',
            baslik: olay.baslik,
            metin: olay.detayMetni || '',
            kaynak: 'yerel',
            yukleniyorMu: false,
          });
          if (!kronikAcikRef.current) setOkunmamisKronikVarMi(true);
        }
      }
      bekleyenBildirimleriBosalt();
      if (otomatikKayitGerekli && !girisAcikRef.current) {
        oyunuKaydet('otomatik', d);
        setEnSonKayit(enSonKaydiBul());
      }
      oyunSonuKontrolVeTetikle();
      setArayuzDurumu((onceki) => ({
        ...onceki,
        toplamGun: d.toplamGun,
        kaynaklar: { ...d.kaynaklar },
        gunlukOzet: { ...d.gunlukOzet },
        oyunHizi: d.oyunHizi,
        oyuncuKrallikAdi: d.oyuncuKrallikAdi,
        seciliYerlesimId: d.seciliYerlesimId,
        yonetimYerlesimId: d.yonetimYerlesimId,
        orduKomutModu: d.orduKomutModu,
        haritaTohumu: d.harita.tohum,
        revizyon: onceki.revizyon + 1,
      }));
    },
    [bekleyenBildirimleriBosalt, oyunSonuKontrolVeTetikle]
  );

  const kronikOlayiEkle = useCallback(
    (olay) => {
      const d = durumRef.current;
      const aktifTohum = d.harita.tohum;
      const kayitId = `krn_${Date.now()}_${kronikSayaci++}`;
      const yeniKayit = {
        id: kayitId,
        tarih: olay.tarih || tarihMetniOlustur(d.toplamGun),
        kategori: olay.kategori || 'olay',
        baslik: olay.baslik,
        metin: '',
        kaynak: 'yedek',
        yukleniyorMu: true,
      };
      d.kronikKayitlari.push(yeniKayit);
      if (!kronikAcikRef.current) {
        setOkunmamisKronikVarMi(true);
      }
      arayuzuSenkronla();

      kronikKaydiUret({ ...olay, tarih: yeniKayit.tarih }).then((yanit) => {
        if (durumRef.current.harita.tohum !== aktifTohum) return;
        const hedef = durumRef.current.kronikKayitlari.find((k) => k.id === kayitId);
        if (!hedef) return;
        hedef.metin = yanit.metin;
        hedef.kaynak = yanit.kaynak;
        hedef.yukleniyorMu = false;
        arayuzuSenkronla();
      });
    },
    [arayuzuSenkronla]
  );

  const sesDegistir = useCallback(() => {
    setSesAcik((onceki) => {
      const yeni = !onceki;
      sesDurumuAyarla(yeni);
      if (yeni) {
        sesMotorunuHazirla();
        arayuzTiklamasiCal();
      }
      return yeni;
    });
  }, []);

  const hizDegistir = useCallback((yeniHiz) => {
    arayuzTiklamasiCal();
    const d = durumRef.current;
    d.oyunHizi = yeniHiz;
    if (yeniHiz > 0) {
      sonAktifHizRef.current = yeniHiz;
    }
    setArayuzDurumu((onceki) => ({ ...onceki, oyunHizi: yeniHiz }));
  }, []);

  const diplomasiAc = useCallback((krallikId = null) => {
    arayuzTiklamasiCal();
    setKronikAcikMi(false);
    setKayitModaliAcikMi(false);
    durumRef.current.yonetimYerlesimId = null;
    if (
      krallikId &&
      (YABANCI_KRALLIK_SIRASI.includes(krallikId) ||
        krallikId === KARA_ORDU_KRALLIK_ID)
    ) {
      setDiplomasiBaslangicKrallikId(krallikId);
    }
    setOkunmamisDiplomasiVarMi(false);
    setDiplomasiAcikMi(true);
    setArayuzDurumu((onceki) => ({ ...onceki, yonetimYerlesimId: null }));
  }, []);

  const diplomasiKapat = useCallback(() => {
    arayuzTiklamasiCal();
    setDiplomasiAcikMi(false);
  }, []);

  const kronikAc = useCallback(() => {
    arayuzTiklamasiCal();
    setDiplomasiAcikMi(false);
    setKayitModaliAcikMi(false);
    durumRef.current.yonetimYerlesimId = null;
    setOkunmamisKronikVarMi(false);
    setKronikAcikMi(true);
    setArayuzDurumu((onceki) => ({ ...onceki, yonetimYerlesimId: null }));
  }, []);

  const kronikKapat = useCallback(() => {
    arayuzTiklamasiCal();
    setKronikAcikMi(false);
  }, []);

  const kayitAc = useCallback(() => {
    arayuzTiklamasiCal();
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    if (!girisAcikRef.current) {
      durumRef.current.oyunHizi = 0;
      setArayuzDurumu((onceki) => ({ ...onceki, oyunHizi: 0 }));
    }
    setKayitModaliAcikMi(true);
  }, []);

  const kayitKapat = useCallback(() => {
    arayuzTiklamasiCal();
    setKayitModaliAcikMi(false);
  }, []);

  const oyunuYuvaKaydet = useCallback((yuvaId) => {
    arayuzTiklamasiCal();
    const ozet = oyunuKaydet(yuvaId, durumRef.current);
    setEnSonKayit(enSonKaydiBul());
    return Boolean(ozet);
  }, []);

  const oyunuYuvaSil = useCallback((yuvaId) => {
    arayuzTiklamasiCal();
    kayitSil(yuvaId);
    setEnSonKayit(enSonKaydiBul());
  }, []);

  const oyunuYukleIslemi = useCallback((yuvaId) => {
    const veri = kayitVerisiYukle(yuvaId);
    if (!veri) return;
    arayuzTiklamasiCal();

    const yeniDurum = kayittanDurumKur(veri);
    durumRef.current = yeniDurum;
    sonAktifHizRef.current = 1;
    setAktifKarsilasma(null);
    setSavasSonucu(null);
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    setKayitModaliAcikMi(false);
    setOyunSonuGorunurMu(false);
    setGirisEkraniAcikMi(false);
    setOkunmamisDiplomasiVarMi(false);
    setOkunmamisKronikVarMi(false);
    setBildirimler([]);

    if (gunIlerlemeRef.current) {
      const yuzde = Math.min(100, (yeniDurum.gunIciSure / GUN_SURESI_SANIYE) * 100);
      gunIlerlemeRef.current.style.width = `${yuzde.toFixed(1)}%`;
    }

    setArayuzDurumu({
      toplamGun: yeniDurum.toplamGun,
      kaynaklar: { ...yeniDurum.kaynaklar },
      gunlukOzet: { ...yeniDurum.gunlukOzet },
      oyunHizi: yeniDurum.oyunHizi,
      oyuncuKrallikAdi: yeniDurum.oyuncuKrallikAdi,
      seciliYerlesimId: null,
      yonetimYerlesimId: null,
      orduKomutModu: false,
      yakinlastirmaYuzdesi: Math.round(yeniDurum.kamera.olcek * 100),
      haritaTohumu: yeniDurum.harita.tohum,
      revizyon: 0,
    });
  }, []);

  const yeniSeferBaslat = useCallback((krallikAdi, oyuncuHukumdar, oyuncuKisilik) => {
    arayuzTiklamasiCal();
    const yeniTohum = Date.now() ^ Math.floor(Math.random() * 0xffffff);
    const yeniDurum = yeniOyunDurumuOlustur(
      yeniTohum,
      krallikAdi || durumRef.current.oyuncuKrallikAdi || 'Kuzey Beyliği',
      1,
      oyuncuHukumdar ||
        durumRef.current.oyuncuHukumdar || {
          ad: 'Mehmet',
          cinsiyet: 'erkek',
          unvan: 'Kral',
          tamAd: 'Kral Mehmet',
        },
      oyuncuKisilik || durumRef.current.oyuncuKisilik || 'onurlu'
    );
    durumRef.current = yeniDurum;
    sonAktifHizRef.current = 1;
    setAktifKarsilasma(null);
    setSavasSonucu(null);
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    setKayitModaliAcikMi(false);
    setOyunSonuGorunurMu(false);
    setGirisEkraniAcikMi(false);
    setOkunmamisDiplomasiVarMi(false);
    setOkunmamisKronikVarMi(false);
    setBildirimler([]);
    for (const z of bildirimZamanlayicilariRef.current.values()) {
      clearTimeout(z);
    }
    bildirimZamanlayicilariRef.current.clear();

    if (gunIlerlemeRef.current) {
      gunIlerlemeRef.current.style.width = '0%';
    }
    setArayuzDurumu({
      toplamGun: yeniDurum.toplamGun,
      kaynaklar: { ...yeniDurum.kaynaklar },
      gunlukOzet: { ...yeniDurum.gunlukOzet },
      oyunHizi: yeniDurum.oyunHizi,
      oyuncuKrallikAdi: yeniDurum.oyuncuKrallikAdi,
      seciliYerlesimId: null,
      yonetimYerlesimId: null,
      orduKomutModu: false,
      yakinlastirmaYuzdesi: Math.round(yeniDurum.kamera.olcek * 100),
      haritaTohumu: yeniDurum.harita.tohum,
      revizyon: 0,
    });
  }, []);

  const girisEkraninaDon = useCallback(() => {
    arayuzTiklamasiCal();
    durumRef.current.oyunHizi = 0;
    setKayitModaliAcikMi(false);
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    setOyunSonuGorunurMu(false);
    setEnSonKayit(enSonKaydiBul());
    setGirisEkraniAcikMi(true);
    setArayuzDurumu((onceki) => ({ ...onceki, oyunHizi: 0 }));
  }, []);

  const elciGonder = useCallback(
    async (hedefKrallikId, mesajMetni, secenekler = {}) => {
      if (hedefKrallikId === KARA_ORDU_KRALLIK_ID) return;
      arayuzTiklamasiCal();
      const d = durumRef.current;
      const kayit = d.diplomasiDurumu?.[hedefKrallikId];
      const profil = KRAL_KISILIKLERI[hedefKrallikId];
      const krallik = KRALLIK_HARITASI[hedefKrallikId];
      if (!kayit || !profil || !krallik) return;

      const aktifTohum = d.harita.tohum;
      const tarih = tarihMetniOlustur(d.toplamGun);
      const sonMesajlar = kayit.mesajlar.slice(-3);

      kayit.mesajlar.push({
        id: `msg_${Date.now()}_${mesajSayaci++}`,
        gonderen: 'oyuncu',
        metin: mesajMetni,
        tarih,
        kaynak: null,
        etkiler: null,
      });

      const oyuncuYerlesimleri = d.harita.yerlesimler.filter(
        (y) => y.krallikId === OYUNCU_KRALLIK_ID
      );
      const kralYerlesimleri = d.harita.yerlesimler.filter(
        (y) => y.krallikId === hedefKrallikId
      );
      const oyuncuAsker =
        oyuncuYerlesimleri.reduce((t, y) => t + (y.garnizon || 0), 0) +
        d.ordular
          .filter((o) => o.oyuncuOrdusuMu)
          .reduce((t, o) => t + (o.askerSayisi || 0), 0);
      const kralAsker =
        kralYerlesimleri.reduce((t, y) => t + (y.garnizon || 0), 0) +
        d.ordular
          .filter((o) => o.krallikId === hedefKrallikId)
          .reduce((t, o) => t + (o.askerSayisi || 0), 0);

      const sonSavas = [...d.savasGecmisi]
        .reverse()
        .find((s) => s.dusmanKrallikId === hedefKrallikId);

        const baglam = {
          oyuncuKrallikAdi: d.oyuncuKrallikAdi,
          oyuncuHukumdar: d.oyuncuHukumdar,
          oyuncuKisilik: d.oyuncuKisilik || 'onurlu',
          acikYetenekler: [...(d.acikYetenekler || [])],
          kralProfili: profil,
        krallikAdi: krallik.ad,
        mevcutIliski: kayit.iliski,
        mevcutStatu: kayit.statu,
        hanedanDurumu: d.hanedanDurumu,
        hedefKralEsKrallikId: kayit.esKrallikId || null,
        hedefKralEsAdi: kayit.esAdi || null,
        butonEvlilikTeklifiMi: Boolean(secenekler.butonEvlilikTeklifiMi),
        oyuncuAsker,
        oyuncuAltin: d.kaynaklar.altin,
        oyuncuYerlesimSayisi: oyuncuYerlesimleri.length,
        kralAsker,
        kralTahminiAltin: 220 + kralYerlesimleri.length * 140,
        kralYerlesimSayisi: kralYerlesimleri.length,
        sonMesajlar,
        oyuncuMesaji: mesajMetni,
        sonSavasOzeti: sonSavas
          ? `${sonSavas.tarih} - ${sonSavas.baslik} (Kazanan: ${
              sonSavas.kazanan === 'oyuncu' ? d.oyuncuKrallikAdi : krallik.ad
            })`
          : '',
      };

      setDiplomasiGonderiliyorMu(true);
      arayuzuSenkronla();

      try {
        const yanit = await diplomasiMesajiGonder(baglam);
        if (durumRef.current.harita.tohum !== aktifTohum) return;

        const eskiStatu = kayit.statu;
        const eskiIliski = kayit.iliski;
        const oyuncuBekarMi =
          !d.hanedanDurumu?.evliMi && !d.hanedanDurumu?.esKrallikId;
        const hedefBekarMi = !kayit.esKrallikId;
        const evlilikGerceklestiMi =
          Boolean(yanit.evlilikKabulEdildiMi) && oyuncuBekarMi && hedefBekarMi;
        const yeniIliski = evlilikGerceklestiMi
          ? 100
          : aralikta(eskiIliski + yanit.iliskiDegisimi, -100, 100);
        const yeniStatu = evlilikGerceklestiMi
          ? 'Hanedan İttifakı'
          : yanit.yeniStatu || eskiStatu;

        const hamTransfer = Math.round(yanit.altinTransferi || 0);
        const indirimOrani =
          hamTransfer < 0
            ? kisilikVerisiAl(d.oyuncuKisilik).diplomasiIndirimi || 0
            : 0;
        const indirimliTransfer =
          hamTransfer < 0
            ? Math.round(hamTransfer * (1 - indirimOrani))
            : hamTransfer;
        const guvenliAltinTransferi = aralikta(
          indirimliTransfer,
          -Math.max(0, d.kaynaklar.altin),
          250
        );
        d.kaynaklar.altin = Math.max(0, d.kaynaklar.altin + guvenliAltinTransferi);
        if (guvenliAltinTransferi !== 0) {
          altinVeInsaatSesiCal();
        }

        kayit.iliski = yeniIliski;
        kayit.statu = yeniStatu;
        kayit.mesajlar.push({
          id: `msg_${Date.now()}_${mesajSayaci++}`,
          gonderen: 'kral',
          metin: yanit.cevapMetni,
          tarih: tarihMetniOlustur(d.toplamGun),
          kaynak: yanit.kaynak,
          etkiler: {
            iliskiDegisimi: evlilikGerceklestiMi ? 100 - eskiIliski : yanit.iliskiDegisimi,
            yeniStatu,
            altinTransferi: guvenliAltinTransferi,
            anlasmaKabulEdildiMi: yanit.anlasmaKabulEdildiMi,
          },
        });

        if (evlilikGerceklestiMi) {
          // Oyun zamanını durdur ve çift taraflı tek eşlilik kilidini uygula
          d.oyunHizi = 0;
          kayit.esKrallikId = OYUNCU_KRALLIK_ID;
          kayit.esAdi = d.oyuncuHukumdar?.tamAd || 'Kral Mehmet';
          d.hanedanDurumu = {
            evliMi: true,
            esKrallikId: hedefKrallikId,
            esAdi: profil.hukumdarAdi,
            evlilikGunu: d.toplamGun,
            sonTakviyeGunu: d.toplamGun - TAKVIYE_BEKLEME_GUN,
          };
          hukumdarTecrubeEkle(d, XP_ODULLERI.evlilik, (durum, tur, baslik, mesaj) => {
            if (!durum.bekleyenBildirimler) durum.bekleyenBildirimler = [];
            durum.bekleyenBildirimler.push({ id: `xp_evl_${Date.now()}`, tur, baslik, mesaj });
          });

          // Tüm oyuncu yerleşimlerinde sadakat +%15
          for (const yer of d.harita.yerlesimler) {
            if (yer.krallikId === OYUNCU_KRALLIK_ID) {
              yer.sadakat = Math.min(100, (yer.sadakat ?? 100) + 15);
            }
          }
          // Oyuncu ordusu morali +%15
          const oyuncuOrdusu = d.ordular.find((o) => o.oyuncuOrdusuMu);
          if (oyuncuOrdusu) {
            oyuncuOrdusu.moral = Math.min(100, (oyuncuOrdusu.moral ?? 100) + 15);
          }

          zaferSesiCal();
          setDiplomasiAcikMi(false);
          setDugunBilgisi({
            oyuncuKrallikId: OYUNCU_KRALLIK_ID,
            oyuncuKrallikAdi: d.oyuncuKrallikAdi,
            oyuncuHukumdarAdi: d.oyuncuHukumdar?.tamAd || 'Kral Mehmet',
            esKrallikId: hedefKrallikId,
            esAdi: profil.hukumdarAdi,
          });

          kronikOlayiEkle({
            tarih: tarihMetniOlustur(d.toplamGun),
            kategori: 'evlilik',
            baslik: `Kraliyet Düğünü: ${d.oyuncuHukumdar?.tamAd || d.oyuncuKrallikAdi} ve ${profil.hukumdarAdi}`,
            detayMetni: `${d.oyuncuKrallikAdi} hükümdarı ${d.oyuncuHukumdar?.tamAd || ''} ile ${krallik.ad} hükümdarı ${profil.hukumdarAdi} evlenerek Hanedan İttifakı kurdu. Diyarda şenlikler düzenlendi ve ortak hazine antlaşması imzalandı.`,
          });
          oyunuKaydet('otomatik', d);
          setEnSonKayit(enSonKaydiBul());
          return;
        }

        if (!diplomasiAcikRef.current) {
          setOkunmamisDiplomasiVarMi(true);
        }

        if (yeniStatu !== eskiStatu) {
          if (
            yeniStatu === 'Müttefik' ||
            yeniStatu === 'Saldırmazlık Paktı' ||
            (yeniStatu === 'Tarafsız' && eskiStatu === 'Savaşta')
          ) {
            hukumdarTecrubeEkle(
              d,
              XP_ODULLERI.diplomasiAnlasma,
              (durum, tur, baslik, mesaj) => {
                if (!durum.bekleyenBildirimler) durum.bekleyenBildirimler = [];
                durum.bekleyenBildirimler.push({
                  id: `xp_dip_${Date.now()}`,
                  tur,
                  baslik,
                  mesaj,
                });
              }
            );
          }
          let kategori = 'pakt';
          let baslik = `${krallik.ad} ile Antlaşma`;
          if (yeniStatu === 'Müttefik') {
            kategori = 'ittifak';
            baslik = `${krallik.ad} ile Kutlu İttifak`;
          } else if (yeniStatu === 'Savaşta') {
            kategori = 'savas_ilani';
            baslik = `${krallik.ad} ile Savaş İlanı`;
          } else if (yeniStatu === 'Saldırmazlık Paktı') {
            kategori = 'pakt';
            baslik = `${krallik.ad} ile Saldırmazlık Paktı`;
          } else if (yeniStatu === 'Tarafsız' && eskiStatu === 'Savaşta') {
            kategori = 'baris';
            baslik = `${krallik.ad} ile Barış Antlaşması`;
          }

          kronikOlayiEkle({
            tarih: tarihMetniOlustur(d.toplamGun),
            kategori,
            baslik,
            detayMetni: `${d.oyuncuKrallikAdi} ile ${krallik.ad} hükümdarı ${profil.hukumdarAdi} arasındaki diplomatik durum "${eskiStatu}" seviyesinden "${yeniStatu}" seviyesine geçti.${
              guvenliAltinTransferi !== 0
                ? ` Anlaşmada ${Math.abs(guvenliAltinTransferi)} altın el değiştirdi.`
                : ''
            }`,
          });
        }
      } finally {
        setDiplomasiGonderiliyorMu(false);
        arayuzuSenkronla();
      }
    },
    [arayuzuSenkronla, kronikOlayiEkle]
  );

  const evlilikTeklifEt = useCallback(
    async (hedefKrallikId) => {
      if (hedefKrallikId === KARA_ORDU_KRALLIK_ID) return;
      const profil = KRAL_KISILIKLERI[hedefKrallikId];
      if (!profil) return;
      const d = durumRef.current;
      const hedefKayit = d.diplomasiDurumu?.[hedefKrallikId];
      // Çift taraflı tek eşlilik kilidi: oyuncu veya hedef evliyse buton çağrısı da reddedilir
      if (d.hanedanDurumu?.evliMi || d.hanedanDurumu?.esKrallikId || hedefKayit?.esKrallikId) {
        return;
      }
      const mevcutIliski = hedefKayit?.iliski ?? 0;
      const metin =
        mevcutIliski >= 40
          ? `Saygıdeğer ${profil.hukumdarAdi}, hanedanlarımızı kutlu bir evlilikle birleştirmek için elçilerimle izdivaç teklif ediyorum.`
          : `Saygıdeğer ${profil.hukumdarAdi}, ${EVLILIK_CEYIZ_BEDELI} altın çeyizle hanedanlarımızı birleştirmek için resmi evlilik teklifinde bulunuyorum.`;
      await elciGonder(hedefKrallikId, metin, { butonEvlilikTeklifiMi: true });
    },
    [elciGonder]
  );

  const takviyeOrduIste = useCallback(
    (hedefKrallikId) => {
      const d = durumRef.current;
      if (!d.hanedanDurumu?.evliMi || d.hanedanDurumu.esKrallikId !== hedefKrallikId) {
        return;
      }
      const bekleme = yetenekAcikMi(d.acikYetenekler, 'buyuk_ittifak')
        ? 8
        : TAKVIYE_BEKLEME_GUN;
      const gecen = d.toplamGun - (d.hanedanDurumu.sonTakviyeGunu ?? -bekleme);
      if (gecen < bekleme) return;

      const baskent =
        d.harita.yerlesimler.find(
          (y) => y.krallikId === OYUNCU_KRALLIK_ID && y.tur === 'kale'
        ) || d.harita.yerlesimler.find((y) => y.krallikId === OYUNCU_KRALLIK_ID);
      if (!baskent) return;

      d.hanedanDurumu.sonTakviyeGunu = d.toplamGun;
      if (!baskent.garnizonBirlikleri) {
        baskent.garnizonBirlikleri = { piyade: 0, okcu: 0, suvari: 0 };
      }
      baskent.garnizonBirlikleri.piyade += 10;
      baskent.garnizonBirlikleri.okcu += 5;
      baskent.garnizonBirlikleri.suvari += 5;
      yerlesimIstatistikleriniSenkronla(baskent);

      altinVeInsaatSesiCal();
      afisGoster({
        id: `afs_takviye_${Date.now()}`,
        tur: 'fetih',
        baslik: 'Hanedan Takviyesi Ulaştı!',
        altMetin: `${d.hanedanDurumu.esAdi}, ${baskent.ad} garnizonuna 10 Piyade, 5 Okçu ve 5 Süvari gönderdi.`,
      });
      arayuzuSenkronla();
    },
    [afisGoster, arayuzuSenkronla]
  );

  const savasTetikle = useCallback((karsilasma) => {
    orduHareketSesiCal();
    const d = durumRef.current;
    d.savasAktifMi = true;
    d.oyunHizi = 0;
    d.yonetimYerlesimId = null;
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    setKayitModaliAcikMi(false);
    setSavasSonucu(null);
    setAktifKarsilasma(karsilasma);
    setArayuzDurumu((onceki) => ({
      ...onceki,
      oyunHizi: 0,
      yonetimYerlesimId: null,
      revizyon: onceki.revizyon + 1,
    }));
  }, []);

  const savasBitti = useCallback(
    (sonuc) => {
      const d = durumRef.current;
      const karsilasma = aktifKarsilasma;
      if (!karsilasma || !sonuc) return;

      if (sonuc.kazanan === 'oyuncu') {
        zaferSesiCal();
        d.seferIstatistikleri.kazanilanSavas += 1;
        d.nufuzPuani = (d.nufuzPuani || 0) + (sonuc.eleGecirildiMi ? 35 : 15);
        const xpMiktari = sonuc.eleGecirildiMi
          ? XP_ODULLERI.kaleSehirFethi
          : XP_ODULLERI.meydanSavasi;
        hukumdarTecrubeEkle(d, xpMiktari, (durum, tur, baslik, mesaj) => {
          if (!durum.bekleyenBildirimler) durum.bekleyenBildirimler = [];
          durum.bekleyenBildirimler.push({
            id: `xp_svs_${Date.now()}`,
            tur,
            baslik,
            mesaj,
          });
        });
        if (sonuc.eleGecirildiMi) {
          d.seferIstatistikleri.eleGecirilenYerlesim += 1;
          if (karsilasma.yerlesimTuru === 'kale') {
            d.seferIstatistikleri.eleGecirilenKale += 1;
          }
        }
      } else {
        yenilgiSesiCal();
        d.seferIstatistikleri.kaybedilenSavas += 1;
      }

      const oyuncuOrdusu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      const oyuncuYerlesimSayisi = d.harita.yerlesimler.filter(
        (y) => y.krallikId === OYUNCU_KRALLIK_ID
      ).length;

      // Kuşatmayı Kırma (Yardım Savaşı): kalan askerleri ordu ve garnizona ayrı geri döndür
      if (karsilasma.yardimSavasiMi && karsilasma.kusatmaYerlesimId) {
        const yer = d.harita.yerlesimler.find((y) => y.id === karsilasma.kusatmaYerlesimId);
        const yardimOrdusu = d.ordular.find((o) => o.id === karsilasma.yardimOrduId) || oyuncuOrdusu;
        const dusmanOrdu = karsilasma.dusmanOrduId
          ? d.ordular.find((o) => o.id === karsilasma.dusmanOrduId)
          : null;

        if (sonuc.kazanan === 'oyuncu' && yer) {
          yer.kusatmaDurumu = null;
          sonuc.kusatmaKirildiMi = true;
          if (dusmanOrdu) dusmanOrdu.kusatmaHedefYerlesimId = null;

          // Garnizon ile yardım ordusunu başlangıç oranlarına göre paylaştır
          const yeniGarnizon = { piyade: 0, okcu: 0, suvari: 0 };
          const yeniOrdu = { piyade: 0, okcu: 0, suvari: 0 };
          for (const tur of BIRLIK_SIRASI) {
            const gBas = karsilasma.yardimGarnizon?.[tur] || 0;
            const oBas = karsilasma.yardimOrduBaslangic?.[tur] || 0;
            const topBas = Math.max(1, gBas + oBas);
            const kalanTur = sonuc.oyuncuKalan?.[tur] || 0;
            yeniGarnizon[tur] = Math.min(kalanTur, Math.round((kalanTur * gBas) / topBas));
            yeniOrdu[tur] = Math.max(0, kalanTur - yeniGarnizon[tur]);
          }
          yer.garnizonBirlikleri = yeniGarnizon;
          yer.birlikSeviyeleri = seviyeDagiliminiSenkronla(yeniGarnizon, yer.birlikSeviyeleri);
          yerlesimIstatistikleriniSenkronla(yer);

          if (yardimOrdusu) {
            yardimOrdusu.birlikler = yeniOrdu;
            yardimOrdusu.askerSayisi = birlikToplamiHesapla(yeniOrdu);
            yardimOrdusu.birlikSeviyeleri = terfiListesiUygula(
              yeniOrdu,
              yardimOrdusu.birlikSeviyeleri,
              sonuc.oyuncuTerfiEdenler || sonuc.terfiEdenler || []
            ).guncelSeviyeler;
            yardimOrdusu.moral = sonuc.oyuncuSonMoral;
            yardimOrdusu.dokunulmazlikSuresi = 4.0;
          }
          if ((sonuc.elitOlanToplam || 0) >= 5) terfiTiniCal();
        } else if (yer && sonuc.kazanan !== 'oyuncu') {
          if (dusmanOrdu) {
            dusmanOrdu.kusatmaHedefYerlesimId = null;
          }
          yer.garnizonBirlikleri = { piyade: 0, okcu: 0, suvari: 0 };
          yerlesimIstatistikleriniSenkronla(yer);
        }
      } else if (oyuncuOrdusu) {
        if (
          Array.isArray(karsilasma.katilanDostOrdular) &&
          karsilasma.katilanDostOrdular.length > 0 &&
          karsilasma.anaOrduBaslangic
        ) {
          // Birleşik ordu / yakın dostlarla birlikte savaşıldı: her orduya orantılı dağıt
          const paylasilanOrdular = [
            { ordu: oyuncuOrdusu, bas: karsilasma.anaOrduBaslangic, anaMi: true },
            ...karsilasma.katilanDostOrdular.map((k) => ({
              ordu: d.ordular.find((o) => o.id === k.id),
              bas: k.baslangic,
              anaMi: false,
            })),
          ].filter((p) => p.ordu);

          for (const tur of BIRLIK_SIRASI) {
            const topBas = Math.max(
              1,
              paylasilanOrdular.reduce((t, p) => t + (p.bas[tur] || 0), 0)
            );
            let dagitilan = 0;
            const kalanTur = sonuc.oyuncuKalan?.[tur] || 0;
            paylasilanOrdular.forEach((p, idx) => {
              const pay =
                idx === paylasilanOrdular.length - 1
                  ? Math.max(0, kalanTur - dagitilan)
                  : Math.min(kalanTur - dagitilan, Math.round((kalanTur * (p.bas[tur] || 0)) / topBas));
              dagitilan += pay;
              p.ordu.birlikler[tur] = pay;
            });
          }

          for (const p of paylasilanOrdular) {
            p.ordu.askerSayisi = birlikToplamiHesapla(p.ordu.birlikler);
            p.ordu.birlikSeviyeleri = seviyeDagiliminiSenkronla(
              p.ordu.birlikler,
              p.ordu.birlikSeviyeleri
            );
          }
          oyuncuOrdusu.birlikSeviyeleri = terfiListesiUygula(
            oyuncuOrdusu.birlikler,
            oyuncuOrdusu.birlikSeviyeleri,
            sonuc.oyuncuTerfiEdenler || sonuc.terfiEdenler || []
          ).guncelSeviyeler;
        } else {
          const yeniBirlikler = {};
          for (const tur of BIRLIK_SIRASI) {
            yeniBirlikler[tur] = sonuc.oyuncuKalan?.[tur] || 0;
          }
          oyuncuOrdusu.birlikler = yeniBirlikler;
          oyuncuOrdusu.askerSayisi = birlikToplamiHesapla(oyuncuOrdusu.birlikler);
          const { guncelSeviyeler } = terfiListesiUygula(
            oyuncuOrdusu.birlikler,
            oyuncuOrdusu.birlikSeviyeleri,
            sonuc.oyuncuTerfiEdenler || sonuc.terfiEdenler || []
          );
          oyuncuOrdusu.birlikSeviyeleri = guncelSeviyeler;
        }
        if ((sonuc.elitOlanToplam || 0) >= 5) {
          terfiTiniCal();
        }
        oyuncuOrdusu.moral = sonuc.oyuncuSonMoral;
        oyuncuOrdusu.dokunulmazlikSuresi = 4.0;
        oyuncuOrdusu.rotaNoktalari = [];
        oyuncuOrdusu.hedefNokta = null;
        oyuncuOrdusu.takipEdilenOrduId = null;
        oyuncuOrdusu.saldiriHedefiOrduId = null;
        oyuncuOrdusu.saldiriHedefiYerlesimId = null;

        // Yalnızca oyuncunun hâlâ yerleşimi varsa sığınakta muhafızla toparlansın;
        // yerleşim kalmadıysa 0 olarak kalır ve Yenilgi koşulu tetiklenir.
        if (oyuncuOrdusu.askerSayisi === 0 && oyuncuYerlesimSayisi > 0) {
          const siginak =
            d.harita.yerlesimler.find(
              (y) => y.krallikId === OYUNCU_KRALLIK_ID && y.tur === 'kale'
            ) || d.harita.yerlesimler.find((y) => y.krallikId === OYUNCU_KRALLIK_ID);
          if (siginak) {
            const p = enYakinKaraNoktasiBul(d.harita, siginak.x + 42, siginak.y - 10);
            oyuncuOrdusu.x = p.x;
            oyuncuOrdusu.y = p.y;
          }
          oyuncuOrdusu.birlikler = { piyade: 12, okcu: 4, suvari: 0 };
          oyuncuOrdusu.askerSayisi = 16;
          oyuncuOrdusu.moral = 45;
        } else if (oyuncuOrdusu.askerSayisi > 0 && sonuc.kazanan !== 'oyuncu') {
          const dusmanOrdu = karsilasma.dusmanOrduId
            ? d.ordular.find((o) => o.id === karsilasma.dusmanOrduId)
            : null;
          const kacisRef =
            dusmanOrdu ||
            d.harita.yerlesimler.find((y) => y.id === karsilasma.yerlesimId);
          if (kacisRef) {
            const dx = oyuncuOrdusu.x - kacisRef.x;
            const dy = oyuncuOrdusu.y - kacisRef.y;
            const m = Math.max(1, Math.hypot(dx, dy));
            const guvenli = enYakinKaraNoktasiBul(
              d.harita,
              oyuncuOrdusu.x + (dx / m) * 60,
              oyuncuOrdusu.y + (dy / m) * 60
            );
            oyuncuOrdusu.x = guvenli.x;
            oyuncuOrdusu.y = guvenli.y;
          }
        }
      }

      d.kaynaklar.altin += sonuc.ganimet.altin || 0;
      d.kaynaklar.erzak += sonuc.ganimet.erzak || 0;

      if (!karsilasma.kusatmaMi && karsilasma.dusmanOrduId) {
        const dusmanIdx = d.ordular.findIndex((o) => o.id === karsilasma.dusmanOrduId);
        if (dusmanIdx !== -1) {
          const dusmanOrdu = d.ordular[dusmanIdx];
          if (sonuc.kazanan === 'oyuncu' || sonuc.dusmanKalan.toplam <= 0) {
            d.ordular.splice(dusmanIdx, 1);
            if (dusmanOrdu.krallikId !== KARA_ORDU_KRALLIK_ID && !dusmanOrdu.beyOrdusuMu) {
              d.yapayZekaYenidenDogus[dusmanOrdu.krallikId] = 20;
            }
          } else {
            const kalanDusman = {};
            for (const tur of BIRLIK_SIRASI) {
              kalanDusman[tur] = sonuc.dusmanKalan?.[tur] || 0;
            }
            dusmanOrdu.birlikler = kalanDusman;
            dusmanOrdu.askerSayisi = birlikToplamiHesapla(dusmanOrdu.birlikler);
            dusmanOrdu.birlikSeviyeleri = terfiListesiUygula(
              dusmanOrdu.birlikler,
              dusmanOrdu.birlikSeviyeleri,
              sonuc.dusmanTerfiEdenler || []
            ).guncelSeviyeler;
          }
        }
      }

      if (karsilasma.kusatmaMi && karsilasma.yerlesimId) {
        const yerlesim = d.harita.yerlesimler.find((y) => y.id === karsilasma.yerlesimId);
        if (yerlesim) {
          if (sonuc.kazanan === 'oyuncu') {
            yerlesim.oncekiKrallikId = yerlesim.krallikId;
            yerlesim.krallikId = OYUNCU_KRALLIK_ID;
            yerlesim.sadakat = yetenekAcikMi(d.acikYetenekler, 'adil_yonetim')
              ? 50
              : 30;
            yerlesim.vergiMuafiyetGun = 5;
            yerlesim.aktifInsaat = null;
            yerlesim.egitimKuyrugu = [];
            yerlesim.garnizonBirlikleri = { piyade: 14, okcu: 6, suvari: 0 };
            yerlesimIstatistikleriniSenkronla(yerlesim);
            oyuncuOrdusuBonuslariniGuncelle(d);
            d.araziTuvali = araziOnbellegiOlustur(d.harita, d.sonAraziMevsimi || 'Bahar');
            catismaEfektiEkle(d, yerlesim.x, yerlesim.y, 7.0);
            // Kale veya Şehir fethinde yeni bir Derebeyi (Vasal) ata!
            yeniDerebeyiAta(d, yerlesim, OYUNCU_KRALLIK_ID, (durum, tur, baslik, mesaj) => {
              if (!durum.bekleyenBildirimler) durum.bekleyenBildirimler = [];
              durum.bekleyenBildirimler.push({
                id: `bey_${Date.now()}`,
                tur,
                baslik,
                mesaj,
              });
            });
            yikilanKralliklariKontrolEt(d);
            if (d.bekleyenKronikOlaylari && d.bekleyenKronikOlaylari.length > 0) {
              const olaylar = d.bekleyenKronikOlaylari.splice(0, d.bekleyenKronikOlaylari.length);
              for (const olay of olaylar) {
                kronikOlayiEkle({
                  tarih: tarihMetniOlustur(d.toplamGun),
                  ...olay,
                });
              }
            }
            koalisyonKontrolEt(d);
            if (!d.bekleyenAfisler || d.bekleyenAfisler.length === 0) {
              afisGoster({
                id: `afs_fetih_${Date.now()}`,
                tur: 'fetih',
                baslik: `${yerlesim.ad} Fethedildi!`,
                altMetin:
                  'Yerleşim %30 sadakatle başladı ve 5 gün vergi vermeyecek. İsyanı önlemek için garnizon bırakın!',
              });
            }
          } else {
            const kalanGarnizon = {};
            for (const tur of BIRLIK_SIRASI) {
              kalanGarnizon[tur] = sonuc.dusmanKalan?.[tur] || 0;
            }
            yerlesim.garnizonBirlikleri = kalanGarnizon;
            yerlesimIstatistikleriniSenkronla(yerlesim);
          }
        }
      }

      // Kara Ordu'nun son ordusu veya son işgal yerleşimi düştüyse büyük zaferi anında tetikle
      const istilaYardimcilari = {
        afisEkle: (durum, tur, baslik, altMetin, odakYerlesimId = null) => {
          if (!durum.bekleyenAfisler) durum.bekleyenAfisler = [];
          durum.bekleyenAfisler.push({
            id: `afs_ist_${Date.now()}`,
            tur,
            baslik,
            altMetin,
            odakYerlesimId,
          });
        },
        bildirimEkle: (durum, tur, baslik, mesaj) => {
          if (!durum.bekleyenBildirimler) durum.bekleyenBildirimler = [];
          durum.bekleyenBildirimler.push({
            id: `bld_ist_${Date.now()}`,
            tur,
            baslik,
            mesaj,
          });
        },
      };
      ortakCepheKontrolEt(d, istilaYardimcilari);
      istilaOnUyariKontrolEt(d, istilaYardimcilari);
      if (istilaZaferKontrolEt(d, istilaYardimcilari) || (d.bekleyenKronikOlaylari && d.bekleyenKronikOlaylari.length > 0)) {
        if (d.bekleyenKronikOlaylari && d.bekleyenKronikOlaylari.length > 0) {
          const olaylar = d.bekleyenKronikOlaylari.splice(
            0,
            d.bekleyenKronikOlaylari.length
          );
          for (const olay of olaylar) {
            kronikOlayiEkle({
              tarih: tarihMetniOlustur(d.toplamGun),
              ...olay,
            });
          }
        }
      }

      const tarih = tarihMetniOlustur(d.toplamGun);
      const dusmanDip = d.diplomasiDurumu?.[karsilasma.dusmanKrallikId];
      const dusmanKrallik = KRALLIK_HARITASI[karsilasma.dusmanKrallikId];
      if (dusmanDip) {
        dusmanDip.statu = 'Savaşta';
        dusmanDip.iliski = aralikta(
          dusmanDip.iliski - (karsilasma.kusatmaMi ? 24 : 16),
          -100,
          100
        );
        dusmanDip.mesajlar.push({
          id: `msg_${Date.now()}_${mesajSayaci++}`,
          gonderen: 'kral',
          metin: sonuc.eleGecirildiMi
            ? `${karsilasma.yerlesimAdi} toprağımızı çaldınız! Bunun intikamını alacağımıza yemin ederim.`
            : `${karsilasma.baslik} kanımızı döktü; kılıçlarımız kınına girmeyecektir!`,
          tarih,
          kaynak: null,
          etkiler: null,
        });
        setOkunmamisDiplomasiVarMi(true);
      }

      d.savasGecmisi.push({
        id: karsilasma.id,
        tarih,
        toplamGun: d.toplamGun,
        baslik: karsilasma.baslik,
        araziTuru: karsilasma.araziTuru || 'acik_ova',
        kusatmaMi: karsilasma.kusatmaMi,
        eleGecirildiMi: sonuc.eleGecirildiMi,
        oyuncuKrallikId: karsilasma.oyuncuKrallikId,
        dusmanKrallikId: karsilasma.dusmanKrallikId,
        kazanan: sonuc.kazanan,
        oyuncuKayiplari: sonuc.oyuncuKayiplari.toplam,
        dusmanKayiplari: sonuc.dusmanKayiplari.toplam,
        ganimet: { ...sonuc.ganimet },
      });

      const kategori = sonuc.eleGecirildiMi
        ? 'kusatma_zafer'
        : sonuc.kazanan === 'oyuncu'
        ? 'savas_zafer'
        : sonuc.kazanan === 'geri_cekildi'
        ? 'geri_cekilme'
        : 'savas_yenilgi';
      kronikOlayiEkle({
        tarih,
        kategori,
        baslik: karsilasma.baslik,
        detayMetni: `${d.oyuncuKrallikAdi} (-${sonuc.oyuncuKayiplari.toplam} kayıp) ile ${
          dusmanKrallik?.ad || 'düşman'
        } (-${sonuc.dusmanKayiplari.toplam} kayıp) çarpıştı. Sonuç: ${
          sonuc.eleGecirildiMi
            ? `${karsilasma.yerlesimAdi} fethedildi.`
            : sonuc.kazanan === 'oyuncu'
            ? `${d.oyuncuKrallikAdi} zaferi.`
            : sonuc.kazanan === 'geri_cekildi'
            ? `${d.oyuncuKrallikAdi} geri çekildi.`
            : `${d.oyuncuKrallikAdi} yenildi.`
        }`,
      });

      // Savaş ve fetih sonrası sessiz otomatik kayıt
      oyunuKaydet('otomatik', d);
      setEnSonKayit(enSonKaydiBul());

      setSavasSonucu(sonuc);
      arayuzuSenkronla();
    },
    [aktifKarsilasma, arayuzuSenkronla, kronikOlayiEkle]
  );

  const savasSonucunuKapat = useCallback(() => {
    arayuzTiklamasiCal();
    const d = durumRef.current;
    d.savasAktifMi = false;
    setSavasSonucu(null);
    setAktifKarsilasma(null);
    arayuzuSenkronla();
  }, [arayuzuSenkronla]);

  const yerlesimSec = useCallback((yerlesimId) => {
    if (yerlesimId) {
      arayuzTiklamasiCal();
      durumRef.current.seciliOrduId = null;
      setSeciliOrduId(null);
    }
    durumRef.current.seciliYerlesimId = yerlesimId;
    setArayuzDurumu((onceki) => ({ ...onceki, seciliYerlesimId: yerlesimId }));
  }, []);

  const orduSec = useCallback((orduId) => {
    if (orduId) {
      arayuzTiklamasiCal();
      durumRef.current.seciliYerlesimId = null;
      setArayuzDurumu((onceki) => ({ ...onceki, seciliYerlesimId: null }));
    }
    durumRef.current.seciliOrduId = orduId;
    setSeciliOrduId(orduId);
  }, []);

  const orduyaSaldir = useCallback(
    (hedefOrdu) => {
      const d = durumRef.current;
      const anaOrdu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!anaOrdu || !hedefOrdu || hedefOrdu.krallikId === OYUNCU_KRALLIK_ID) return;
      if (
        d.hanedanDurumu?.evliMi &&
        d.hanedanDurumu.esKrallikId === hedefOrdu.krallikId
      ) {
        return;
      }

      orduHareketSesiCal();

      // Müttefik veya Saldırmazlık Paktı varsa antlaşmayı bozup savaşa geçir (-20 Onur)
      const dip = d.diplomasiDurumu?.[hedefOrdu.krallikId];
      if (dip && (dip.statu === 'Müttefik' || dip.statu === 'Saldırmazlık Paktı')) {
        const krallikAdi = KRALLIK_HARITASI[hedefOrdu.krallikId]?.ad || 'Komşu Krallık';
        dip.statu = 'Savaşta';
        dip.iliski = aralikta(dip.iliski - 35, -100, 100);
        onurDegistir(d, -20);
        kronikOlayiEkle({
          tarih: tarihMetniOlustur(d.toplamGun),
          kategori: 'savas_ilani',
          baslik: `${krallikAdi} ile Antlaşma Bozuldu`,
          detayMetni: `${d.oyuncuKrallikAdi}, ${hedefOrdu.ad} üzerine yürüyerek ${krallikAdi} ile olan antlaşmasını bozdu ve savaş ilan etti.`,
        });
      }

      anaOrdu.dokunulmazlikSuresi = 0;
      d.orduKomutModu = false;
      d.seciliOrduId = null;
      setSeciliOrduId(null);

      // Zaten temas mesafesindeyse anında 2D Meydan Muharebesini aç!
      if (Math.hypot(hedefOrdu.x - anaOrdu.x, hedefOrdu.y - anaOrdu.y) <= 58) {
        anaOrdu.rotaNoktalari = [];
        anaOrdu.hedefNokta = null;
        anaOrdu.takipEdilenOrduId = null;
        anaOrdu.saldiriHedefiOrduId = null;
        const karsilasma = karsilasmaOlusturOrdu(anaOrdu, hedefOrdu, d.harita);
        if (karsilasma) {
          karsilasma.oyuncuKisilik = d.oyuncuKisilik || 'onurlu';
          karsilasma.acikYetenekler = [...(d.acikYetenekler || [])];
          yakindakiDostlariBirlestir(
            karsilasma,
            d,
            (anaOrdu.x + hedefOrdu.x) / 2,
            (anaOrdu.y + hedefOrdu.y) / 2,
            anaOrdu.id
          );
          savasTetikle(karsilasma);
          return;
        }
      }

      // Uzaktaysa düşman ordusunu kilitli hedef olarak takip et ve oyun duraklatılmışsa başlat
      const guvenliHedef = enYakinKaraNoktasiBul(d.harita, hedefOrdu.x, hedefOrdu.y);
      const rota = karaYoluBul(
        d.harita,
        { x: anaOrdu.x, y: anaOrdu.y },
        guvenliHedef
      );
      anaOrdu.rotaNoktalari = rota;
      anaOrdu.hedefNokta = rota[rota.length - 1] || guvenliHedef;
      anaOrdu.hedefYerlesimId = null;
      anaOrdu.saldiriHedefiYerlesimId = null;
      anaOrdu.takipEdilenOrduId = hedefOrdu.id;
      anaOrdu.saldiriHedefiOrduId = hedefOrdu.id;
      anaOrdu.takipSayaci = 0.18;
      d.hedefEfekti = {
        x: hedefOrdu.x,
        y: hedefOrdu.y,
        sure: 0.75,
        kalan: 0.75,
      };
      if (d.oyunHizi === 0) {
        d.oyunHizi = sonAktifHizRef.current || 1;
      }
      arayuzuSenkronla();
    },
    [arayuzuSenkronla, kronikOlayiEkle, savasTetikle]
  );

  const yonetimAc = useCallback((yerlesimId) => {
    arayuzTiklamasiCal();
    const d = durumRef.current;
    const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
    if (!yer || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
    setDiplomasiAcikMi(false);
    setKronikAcikMi(false);
    setKayitModaliAcikMi(false);
    d.yonetimYerlesimId = yerlesimId;
    setArayuzDurumu((onceki) => ({
      ...onceki,
      yonetimYerlesimId: yerlesimId,
      revizyon: onceki.revizyon + 1,
    }));
  }, []);

  const yonetimKapat = useCallback(() => {
    arayuzTiklamasiCal();
    durumRef.current.yonetimYerlesimId = null;
    setArayuzDurumu((onceki) => ({ ...onceki, yonetimYerlesimId: null }));
  }, []);

  const komutModuDegistir = useCallback((aktifMi) => {
    if (aktifMi) arayuzTiklamasiCal();
    durumRef.current.orduKomutModu = aktifMi;
    setArayuzDurumu((onceki) => ({ ...onceki, orduKomutModu: aktifMi }));
  }, []);

  const yakinlastirmaBildir = useCallback((yuzde) => {
    setArayuzDurumu((onceki) => ({ ...onceki, yakinlastirmaYuzdesi: yuzde }));
  }, []);

  const orduyuBurayaGonder = useCallback((yerlesim) => {
    orduHareketSesiCal();
    const d = durumRef.current;
    const oyuncuOrdusu = d.ordular.find((o) => o.oyuncuOrdusuMu);
    if (!oyuncuOrdusu || !yerlesim) return;

    const guvenliHedef = enYakinKaraNoktasiBul(
      d.harita,
      yerlesim.x + (yerlesim.tur === 'kale' ? 42 : 34),
      yerlesim.y - 10
    );
    const rota = karaYoluBul(
      d.harita,
      { x: oyuncuOrdusu.x, y: oyuncuOrdusu.y },
      guvenliHedef
    );
    oyuncuOrdusu.rotaNoktalari = rota;
    oyuncuOrdusu.hedefNokta = rota[rota.length - 1] || guvenliHedef;
    oyuncuOrdusu.hedefYerlesimId = yerlesim.id;
    oyuncuOrdusu.takipEdilenOrduId = null;
    oyuncuOrdusu.saldiriHedefiOrduId = null;
    oyuncuOrdusu.saldiriHedefiYerlesimId = null;
    d.hedefEfekti = {
      x: oyuncuOrdusu.hedefNokta.x,
      y: oyuncuOrdusu.hedefNokta.y,
      sure: 0.65,
      kalan: 0.65,
    };
    d.orduKomutModu = false;
    setArayuzDurumu((onceki) => ({ ...onceki, orduKomutModu: false }));
  }, []);

  const yerlesimeSaldir = useCallback(
    (yerlesim) => {
      orduHareketSesiCal();
      const d = durumRef.current;
      const oyuncuOrdusu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!oyuncuOrdusu || !yerlesim || yerlesim.krallikId === OYUNCU_KRALLIK_ID) return;

      const dip = d.diplomasiDurumu?.[yerlesim.krallikId];
      if (dip && (dip.statu === 'Müttefik' || dip.statu === 'Saldırmazlık Paktı')) {
        const krallikAdi = KRALLIK_HARITASI[yerlesim.krallikId]?.ad || 'Komşu Krallık';
        dip.statu = 'Savaşta';
        dip.iliski = aralikta(dip.iliski - 35, -100, 100);
        kronikOlayiEkle({
          tarih: tarihMetniOlustur(d.toplamGun),
          kategori: 'savas_ilani',
          baslik: `${krallikAdi} ile Antlaşma Bozuldu`,
          detayMetni: `${d.oyuncuKrallikAdi}, ${yerlesim.ad} üzerine yürüyerek ${krallikAdi} ile olan antlaşmasını bozdu ve savaş ilan etti.`,
        });
      }

      if (orduYerlesimeYakinMi(oyuncuOrdusu, yerlesim)) {
        savasTetikle(karsilasmaOlusturKusatma(oyuncuOrdusu, yerlesim, d.harita));
        return;
      }

      const guvenliHedef = enYakinKaraNoktasiBul(
        d.harita,
        yerlesim.x + (yerlesim.tur === 'kale' ? 42 : 34),
        yerlesim.y - 10
      );
      const rota = karaYoluBul(
        d.harita,
        { x: oyuncuOrdusu.x, y: oyuncuOrdusu.y },
        guvenliHedef
      );
      oyuncuOrdusu.rotaNoktalari = rota;
      oyuncuOrdusu.hedefNokta = rota[rota.length - 1] || guvenliHedef;
      oyuncuOrdusu.hedefYerlesimId = yerlesim.id;
      oyuncuOrdusu.takipEdilenOrduId = null;
      oyuncuOrdusu.saldiriHedefiOrduId = null;
      oyuncuOrdusu.saldiriHedefiYerlesimId = yerlesim.id;
      d.hedefEfekti = {
        x: oyuncuOrdusu.hedefNokta.x,
        y: oyuncuOrdusu.hedefNokta.y,
        sure: 0.65,
        kalan: 0.65,
      };
      if (d.oyunHizi === 0) {
        d.oyunHizi = sonAktifHizRef.current || 1;
      }
      d.orduKomutModu = false;
      arayuzuSenkronla();
    },
    [arayuzuSenkronla, kronikOlayiEkle, savasTetikle]
  );

  const insaatBaslat = useCallback(
    (yerlesimId, binaId) => {
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      if (!yer || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
      if (yer.aktifInsaat) return;

      const mevcutSeviye = yer.binaSeviyeleri?.[binaId] || 0;
      const hedefSeviye = mevcutSeviye + 1;
      const seviyeVerisi = binaSeviyeVerisiAl(binaId, hedefSeviye);
      if (!seviyeVerisi) return;
      const ustaMimarVar = yetenekAcikMi(d.acikYetenekler, 'usta_mimar');
      const altinMaliyeti = ustaMimarVar
        ? Math.round(seviyeVerisi.altinMaliyeti * 0.8)
        : seviyeVerisi.altinMaliyeti;
      const insaGunu = ustaMimarVar
        ? Math.max(1, seviyeVerisi.insaGunu - 1)
        : seviyeVerisi.insaGunu;
      if (d.kaynaklar.altin < altinMaliyeti) return;

      altinVeInsaatSesiCal();
      d.kaynaklar.altin -= altinMaliyeti;
      yer.aktifInsaat = {
        binaId,
        hedefSeviye,
        toplamGun: insaGunu,
        kalanGun: insaGunu,
      };
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const birlikEgit = useCallback(
    (yerlesimId, birlikTuru, adet) => {
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      if (!yer || yer.krallikId !== OYUNCU_KRALLIK_ID) return;

      yerlesimIstatistikleriniSenkronla(yer);
      const tanim = BIRLIK_TANIMLARI[birlikTuru];
      if (!tanim) return;
      if ((yer.binaSeviyeleri?.kisla || 0) < tanim.gerekliKislaSeviyesi) return;

      const indirim = askerMaliyetIndirimiHesapla(
        d.harita?.madenler,
        OYUNCU_KRALLIK_ID
      );
      const maliyet = Math.round(tanim.altinMaliyeti * adet * (1 - indirim));
      if (d.kaynaklar.altin < maliyet) return;

      const mevcutGonullu = yer.gonulluHavuzu ?? 0;
      if (mevcutGonullu < adet) return;

      const kuyruktakiToplam = (yer.egitimKuyrugu || []).reduce(
        (t, emir) => t + emir.adet,
        0
      );
      if (yer.garnizon + kuyruktakiToplam + adet > yer.maksGarnizon) return;

      altinVeInsaatSesiCal();
      const sure = egitimSuresiHesapla(birlikTuru, adet, yer.egitimHizi || 1);
      d.kaynaklar.altin -= maliyet;
      yer.gonulluHavuzu = Math.max(0, mevcutGonullu - adet);
      if (!yer.egitimKuyrugu) yer.egitimKuyrugu = [];
      yer.egitimKuyrugu.push({
        id: `egr_${Date.now()}_${emirSayaci++}`,
        birlikTuru,
        adet,
        toplamGun: sure,
        kalanGun: sure,
        maliyet,
      });
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const birlikTerfi = useCallback(
    (yerlesimId, birlikTuru, kaynakSeviye, adet = 1) => {
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      if (!yer || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
      const birimMaliyet = TERFI_MALIYETLERI[kaynakSeviye] || 0;
      const toplamMaliyet = birimMaliyet * adet;
      if (birimMaliyet <= 0 || d.kaynaklar.altin < toplamMaliyet) return;

      const { guncelSeviyeler, terfiSayisi } = birlikTerfiEt(
        yer.garnizonBirlikleri,
        yer.birlikSeviyeleri,
        birlikTuru,
        kaynakSeviye,
        adet
      );
      if (terfiSayisi <= 0) return;

      altinVeInsaatSesiCal();
      d.kaynaklar.altin -= birimMaliyet * terfiSayisi;
      yer.birlikSeviyeleri = guncelSeviyeler;
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const otomatikTakviyeGuncelle = useCallback(
    (yerlesimId, yeniAyar) => {
      arayuzTiklamasiCal();
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      if (!yer || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
      yer.otomatikTakviye = {
        aktif: Boolean(yeniAyar.aktif),
        minAsker: Math.max(5, Math.min(yer.maksGarnizon || 120, Math.round(yeniAyar.minAsker || 20))),
        dagilim: ['dengeli', 'piyade', 'okcu'].includes(yeniAyar.dagilim)
          ? yeniAyar.dagilim
          : 'dengeli',
      };
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const egitimIptal = useCallback(
    (yerlesimId, emirId) => {
      arayuzTiklamasiCal();
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      if (!yer || yer.krallikId !== OYUNCU_KRALLIK_ID || !yer.egitimKuyrugu) return;

      const indeks = yer.egitimKuyrugu.findIndex((e) => e.id === emirId);
      if (indeks === -1) return;
      const [iptalEdilen] = yer.egitimKuyrugu.splice(indeks, 1);
      d.kaynaklar.altin += iptalEdilen.maliyet || 0;
      if (typeof yer.maksGonullu === 'number') {
        yer.gonulluHavuzu = Math.min(
          yer.maksGonullu,
          (yer.gonulluHavuzu ?? 0) + (iptalEdilen.adet || 0)
        );
      }
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const birlikAktar = useCallback(
    (yerlesimId, birlikTuru, yeniOrduAdedi) => {
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      const ordu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!yer || !ordu || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
      if (!orduYerlesimeYakinMi(ordu, yer)) return;

      yerlesimIstatistikleriniSenkronla(yer);
      const gAdet = yer.garnizonBirlikleri[birlikTuru] || 0;
      const oAdet = ordu.birlikler[birlikTuru] || 0;
      const havuz = gAdet + oAdet;
      const digerGarnizon = yer.garnizon - gAdet;
      const minOrdu = Math.max(0, havuz - (yer.maksGarnizon - digerGarnizon));
      const guvenliOrdu = Math.max(minOrdu, Math.min(havuz, Math.round(yeniOrduAdedi)));

      ordu.birlikler[birlikTuru] = guvenliOrdu;
      yer.garnizonBirlikleri[birlikTuru] = havuz - guvenliOrdu;
      ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
      yerlesimIstatistikleriniSenkronla(yer);
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const tumGarnizonuOrduyaAl = useCallback(
    (yerlesimId) => {
      arayuzTiklamasiCal();
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      const ordu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!yer || !ordu || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
      if (!orduYerlesimeYakinMi(ordu, yer)) return;

      for (const tur of BIRLIK_SIRASI) {
        const miktar = yer.garnizonBirlikleri[tur] || 0;
        ordu.birlikler[tur] = (ordu.birlikler[tur] || 0) + miktar;
        yer.garnizonBirlikleri[tur] = 0;
      }
      ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
      yerlesimIstatistikleriniSenkronla(yer);
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const kapasiteKadarGarnizonaBirak = useCallback(
    (yerlesimId) => {
      arayuzTiklamasiCal();
      const d = durumRef.current;
      const yer = d.harita.yerlesimler.find((y) => y.id === yerlesimId);
      const ordu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!yer || !ordu || yer.krallikId !== OYUNCU_KRALLIK_ID) return;
      if (!orduYerlesimeYakinMi(ordu, yer)) return;

      yerlesimIstatistikleriniSenkronla(yer);
      let bosYer = Math.max(0, yer.maksGarnizon - yer.garnizon);
      for (const tur of BIRLIK_SIRASI) {
        if (bosYer <= 0) break;
        const mevcut = ordu.birlikler[tur] || 0;
        const aktarilacak = Math.min(mevcut, bosYer);
        ordu.birlikler[tur] = mevcut - aktarilacak;
        yer.garnizonBirlikleri[tur] = (yer.garnizonBirlikleri[tur] || 0) + aktarilacak;
        bosYer -= aktarilacak;
      }
      ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
      yerlesimIstatistikleriniSenkronla(yer);
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const ordumaOdaklan = useCallback(() => {
    arayuzTiklamasiCal();
    const d = durumRef.current;
    const oyuncuOrdusu = d.ordular.find((o) => o.oyuncuOrdusuMu);
    if (!oyuncuOrdusu) return;
    d.kamera.x = oyuncuOrdusu.x;
    d.kamera.y = oyuncuOrdusu.y;
    d.kamera.hedefOlcek = 1.1;
    d.kamera.odakEkranX = window.innerWidth / 2;
    d.kamera.odakEkranY = window.innerHeight / 2;
  }, []);

  const kralligaOdaklan = useCallback((krallikId) => {
    arayuzTiklamasiCal();
    const d = durumRef.current;
    const baskent =
      d.harita.yerlesimler.find(
        (y) => y.krallikId === krallikId && y.tur === 'sehir'
      ) ||
      d.harita.yerlesimler.find(
        (y) => y.krallikId === krallikId && y.tur === 'kale'
      ) ||
      d.harita.yerlesimler.find((y) => y.krallikId === krallikId);
    if (!baskent) return;
    d.kamera.x = baskent.x;
    d.kamera.y = baskent.y;
    d.kamera.hedefOlcek = Math.max(0.85, d.kamera.hedefOlcek);
    d.kamera.odakEkranX = window.innerWidth / 2;
    d.kamera.odakEkranY = window.innerHeight / 2;
    d.seciliYerlesimId = baskent.id;
    setArayuzDurumu((onceki) => ({ ...onceki, seciliYerlesimId: baskent.id }));
  }, []);

  // Space tuşuyla Duraklat / Devam Ettir (giriş ekranı, yazı alanları ve savaş hariç)
  useEffect(() => {
    function klavyeDinle(e) {
      if (e.code !== 'Space') return;
      if (durumRef.current.savasAktifMi || girisAcikRef.current) return;
      const etiket = e.target?.tagName?.toLowerCase();
      if (etiket === 'input' || etiket === 'textarea' || etiket === 'select') return;
      e.preventDefault();
      const d = durumRef.current;
      const yeniHiz = d.oyunHizi === 0 ? sonAktifHizRef.current || 1 : 0;
      hizDegistir(yeniHiz);
    }

    window.addEventListener('keydown', klavyeDinle);
    return () => window.removeEventListener('keydown', klavyeDinle);
  }, [hizDegistir]);

  const oyuncuKrallik = KRALLIK_HARITASI[OYUNCU_KRALLIK_ID];
  const oyuncuOrdusu = durumRef.current.ordular.find((o) => o.oyuncuOrdusuMu);
  const oyuncuBeyi = durumRef.current.ordular.find(
    (o) => o.beyOrdusuMu && o.krallikId === OYUNCU_KRALLIK_ID
  );
  const seciliOrdu = seciliOrduId
    ? durumRef.current.ordular.find(
        (o) =>
          o.id === seciliOrduId &&
          !o.oyuncuOrdusuMu &&
          o.krallikId !== OYUNCU_KRALLIK_ID &&
          o.askerSayisi > 0
      ) || null
    : null;
  const seciliOrduDiplomasi = seciliOrdu
    ? durumRef.current.diplomasiDurumu?.[seciliOrdu.krallikId] || null
    : null;
  const seciliOrduCokYakinMi = Boolean(
    seciliOrdu &&
      oyuncuOrdusu &&
      Math.hypot(seciliOrdu.x - oyuncuOrdusu.x, seciliOrdu.y - oyuncuOrdusu.y) <= 58
  );
  const seciliYerlesim = arayuzDurumu.seciliYerlesimId
    ? durumRef.current.harita.yerlesimler.find(
        (y) => y.id === arayuzDurumu.seciliYerlesimId
      ) || null
    : null;
  const seciliDiplomasiKaydi =
    seciliYerlesim && seciliYerlesim.krallikId !== OYUNCU_KRALLIK_ID
      ? durumRef.current.diplomasiDurumu?.[seciliYerlesim.krallikId] || null
      : null;
  const yonetilenYerlesim = arayuzDurumu.yonetimYerlesimId
    ? durumRef.current.harita.yerlesimler.find(
        (y) => y.id === arayuzDurumu.yonetimYerlesimId
      ) || null
    : null;
  const seciliOrduYakinMi = orduYerlesimeYakinMi(oyuncuOrdusu, seciliYerlesim);
  const yonetimOrduYakinMi = orduYerlesimeYakinMi(oyuncuOrdusu, yonetilenYerlesim);

  const beyEmriDegistir = useCallback(
    (yeniEmir) => {
      arayuzTiklamasiCal();
      oyuncuBeyEmriAyarla(durumRef.current, yeniEmir);
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const kervanTetikle = useCallback((kervan) => {
    setAktifKervan(kervan);
  }, []);

  const kervanKarari = useCallback(
    (yagmalaMi) => {
      const d = durumRef.current;
      if (!aktifKervan) return;
      const bildirimEkleFn = (durum, tur, baslik, mesaj) => {
        if (!durum.bekleyenBildirimler) durum.bekleyenBildirimler = [];
        durum.bekleyenBildirimler.push({
          id: `krv_bld_${Date.now()}`,
          tur,
          baslik,
          mesaj,
        });
      };
      if (yagmalaMi) {
        kervanYagmalaOyuncu(d, aktifKervan, bildirimEkleFn);
      } else {
        kervanKoruOyuncu(d, aktifKervan, bildirimEkleFn);
      }
      setAktifKervan(null);
      d.oyunHizi = sonAktifHizRef.current || 1;
      arayuzuSenkronla();
    },
    [aktifKervan, arayuzuSenkronla]
  );

  const yetenekAc = useCallback(
    (yetenekId) => {
      const d = durumRef.current;
      if (!yetenekAcilabilirMi(d.acikYetenekler, yetenekId, d.yetenekPuani)) {
        return;
      }
      if (!Array.isArray(d.acikYetenekler)) d.acikYetenekler = [];
      d.acikYetenekler.push(yetenekId);
      d.yetenekPuani -= 1;
      altinVeInsaatSesiCal();
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const kusatmaKampiKur = useCallback(
    (yerlesim) => {
      if (!yerlesim || yerlesim.krallikId === OYUNCU_KRALLIK_ID) return;
      const d = durumRef.current;
      const surSev = yerlesim.binaSeviyeleri?.sur || 0;
      const maksErzak = 100 + surSev * 40;
      d.oyuncuKusatmaKampi = {
        yerlesimId: yerlesim.id,
        baslangicGarnizon: Math.max(1, yerlesim.garnizon || 1),
        erzak: maksErzak,
        maksErzak,
        silahlar: varsayilanKusatmaSilahlari(),
        aktifInsaat: null,
      };
      d.seciliYerlesimId = null;
      if (d.diplomasiDurumu?.[yerlesim.krallikId]) {
        d.diplomasiDurumu[yerlesim.krallikId].statu = 'Savaşta';
      }
      orduHareketSesiCal();
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const kusatmaSilahiInsaBaslat = useCallback(
    (silahId) => {
      const d = durumRef.current;
      const kamp = d.oyuncuKusatmaKampi;
      const tanim = KUSATMA_SILAH_TANIMLARI[silahId];
      if (!kamp || !tanim || kamp.aktifInsaat || kamp.silahlar?.[silahId]) return;
      if (d.kaynaklar.altin < tanim.altinMaliyeti) return;

      const ustaVar = yetenekAcikMi(d.acikYetenekler, 'kusatma_ustasi');
      const sure = kusatmaSilahSuresiHesapla(silahId, ustaVar);
      d.kaynaklar.altin -= tanim.altinMaliyeti;
      kamp.aktifInsaat = {
        silahId,
        toplamGun: sure,
        kalanGun: sure,
      };
      altinVeInsaatSesiCal();
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const ablukayiKaldir = useCallback(() => {
    arayuzTiklamasiCal();
    durumRef.current.oyuncuKusatmaKampi = null;
    arayuzuSenkronla();
  }, [arayuzuSenkronla]);

  const kusatmaKampindanSaldir = useCallback(() => {
    const d = durumRef.current;
    const kamp = d.oyuncuKusatmaKampi;
    const ordu = d.ordular.find((o) => o.oyuncuOrdusuMu);
    if (!kamp || !ordu) return;
    const yer = d.harita.yerlesimler.find((y) => y.id === kamp.yerlesimId);
    if (!yer || yer.krallikId === OYUNCU_KRALLIK_ID) {
      d.oyuncuKusatmaKampi = null;
      arayuzuSenkronla();
      return;
    }
    const karsilasma = karsilasmaOlusturKusatma(ordu, yer, d.harita);
    if (!karsilasma) return;
    karsilasma.oyuncuKisilik = d.oyuncuKisilik || 'onurlu';
    karsilasma.acikYetenekler = [...(d.acikYetenekler || [])];
    karsilasma.kusatmaSilahlari = {
      kocbasi: Boolean(kamp.silahlar?.kocbasi),
      mancinik: Boolean(kamp.silahlar?.mancinik),
    };
    yakindakiDostlariBirlestir(karsilasma, d, yer.x, yer.y, ordu.id);
    d.oyuncuKusatmaKampi = null;
    savasTetikle(karsilasma);
  }, [arayuzuSenkronla, savasTetikle]);

  const derebeyiCagir = useCallback(
    (beyId) => {
      const d = durumRef.current;
      if ((d.nufuzPuani || 0) < DEREBEYI_CAGIRMA_NUFUZ) return;
      if (!d.birlesikOrdu) d.birlesikOrdu = { aktif: false, uyum: 100, uyeIdler: [] };
      if (d.birlesikOrdu.uyeIdler.includes(beyId)) return;
      d.nufuzPuani -= DEREBEYI_CAGIRMA_NUFUZ;
      d.birlesikOrdu.aktif = true;
      d.birlesikOrdu.uyeIdler.push(beyId);
      d.birlesikOrdu.uyum = Math.min(100, (d.birlesikOrdu.uyum ?? 100) + 10);
      orduHareketSesiCal();
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const orduUyumArtir = useCallback(() => {
    const d = durumRef.current;
    if (!d.birlesikOrdu?.aktif || (d.nufuzPuani || 0) < ORDU_UYUM_YENILEME_NUFUZ) return;
    d.nufuzPuani -= ORDU_UYUM_YENILEME_NUFUZ;
    d.birlesikOrdu.uyum = Math.min(100, (d.birlesikOrdu.uyum ?? 0) + 25);
    altinVeInsaatSesiCal();
    arayuzuSenkronla();
  }, [arayuzuSenkronla]);

  const orduyuDagit = useCallback(() => {
    const d = durumRef.current;
    d.birlesikOrdu = { aktif: false, uyum: 100, uyeIdler: [] };
    arayuzTiklamasiCal();
    arayuzuSenkronla();
  }, [arayuzuSenkronla]);

  const paraliAskerKirala = useCallback(
    (kampId, adet) => {
      const d = durumRef.current;
      const kamp = (d.harita?.paraliAskerKamplari || []).find((k) => k.id === kampId);
      const ordu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!kamp || !ordu) return;
      const tanim = BIRLIK_TANIMLARI[kamp.birlikTuru];
      if (!tanim) return;
      const alinan = Math.max(0, Math.min(kamp.stok || 0, Math.round(adet)));
      const maliyet = alinan * tanim.altinMaliyeti;
      if (alinan <= 0 || d.kaynaklar.altin < maliyet) return;

      d.kaynaklar.altin -= maliyet;
      kamp.stok -= alinan;
      ordu.birlikler[kamp.birlikTuru] = (ordu.birlikler[kamp.birlikTuru] || 0) + alinan;
      ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
      ordu.birlikSeviyeleri = seviyeDagiliminiSenkronla(
        ordu.birlikler,
        ordu.birlikSeviyeleri
      );
      altinVeInsaatSesiCal();
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const orduyuKampaGonder = useCallback(
    (kamp) => {
      const d = durumRef.current;
      const ordu = d.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!ordu || !kamp) return;
      const hedef = enYakinKaraNoktasiBul(d.harita, kamp.x + 24, kamp.y + 8);
      ordu.rotaNoktalari = karaYoluBul(d.harita, { x: ordu.x, y: ordu.y }, hedef);
      ordu.hedefNokta = ordu.rotaNoktalari[ordu.rotaNoktalari.length - 1] || hedef;
      if (d.oyunHizi === 0) d.oyunHizi = sonAktifHizRef.current || 1;
      setSeciliKampId(null);
      orduHareketSesiCal();
      arayuzuSenkronla();
    },
    [arayuzuSenkronla]
  );

  const zamaniBaslat = useCallback(() => {
    const d = durumRef.current;
    if (d.oyunHizi > 0 || d.savasAktifMi) return;
    const yeniHiz = sonAktifHizRef.current || 1;
    d.oyunHizi = yeniHiz;
    setArayuzDurumu((onceki) => ({ ...onceki, oyunHizi: yeniHiz }));
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#5b889e]">
      <DunyaHaritasi
        durumRef={durumRef}
        gunIlerlemeRef={gunIlerlemeRef}
        gunDegistiBildir={arayuzuSenkronla}
        zamaniBaslat={zamaniBaslat}
        savasTetikle={savasTetikle}
        kervanTetikle={kervanTetikle}
        yerlesimSec={yerlesimSec}
        orduSec={orduSec}
        orduyaSaldir={orduyaSaldir}
        kampSec={(id) => {
          arayuzTiklamasiCal();
          setSeciliKampId(id);
        }}
        komutModuDegistir={komutModuDegistir}
        yakinlastirmaBildir={yakinlastirmaBildir}
      />

      {!girisEkraniAcikMi && (
        <>
          <UstBar
            krallik={oyuncuKrallik}
            krallikAdi={arayuzDurumu.oyuncuKrallikAdi}
            oyuncuHukumdar={durumRef.current.oyuncuHukumdar}
            oyuncuKisilik={durumRef.current.oyuncuKisilik}
            onurPuani={durumRef.current.onurPuani}
            hukumdarSeviye={durumRef.current.hukumdarSeviye || 1}
            yetenekPuani={durumRef.current.yetenekPuani || 0}
            yetenekAgaciAc={() => {
              arayuzTiklamasiCal();
              setYetenekAgaciAcikMi(true);
            }}
            nufuzPuani={durumRef.current.nufuzPuani ?? 45}
            toplamGun={arayuzDurumu.toplamGun}
            gunIlerlemeRef={gunIlerlemeRef}
            kaynaklar={arayuzDurumu.kaynaklar}
            gunlukOzet={arayuzDurumu.gunlukOzet}
            hanedanDurumu={durumRef.current.hanedanDurumu}
            oyunHizi={arayuzDurumu.oyunHizi}
            hizDegistir={hizDegistir}
            sesAcik={sesAcik}
            sesDegistir={sesDegistir}
            istilaTehdidi={(() => {
              const d = durumRef.current;
              const aktif = istilaAktifMi(d);
              if (!aktif) return { aktif: false, orduSayisi: 0, isgalSayisi: 0 };
              const karaOrdular = d.ordular.filter(
                (o) => o.krallikId === KARA_ORDU_KRALLIK_ID && o.askerSayisi > 0
              );
              const karaYerlesimler = d.harita.yerlesimler.filter(
                (y) => y.krallikId === KARA_ORDU_KRALLIK_ID
              );
              return {
                aktif: true,
                orduSayisi: karaOrdular.length,
                isgalSayisi: karaYerlesimler.length,
                odakla: () => {
                  const hedef = karaOrdular[0] || karaYerlesimler[0];
                  if (!hedef) return;
                  arayuzTiklamasiCal();
                  d.kamera.x = hedef.x;
                  d.kamera.y = hedef.y;
                  d.kamera.hedefOlcek = Math.max(0.9, d.kamera.hedefOlcek);
                  d.kamera.odakEkranX = window.innerWidth / 2;
                  d.kamera.odakEkranY = window.innerHeight / 2;
                },
              };
            })()}
          />

          <SolMenuCubugu
            diplomasiAc={() => diplomasiAc()}
            okunmamisDiplomasiVarMi={okunmamisDiplomasiVarMi}
            orduKurAc={() => {
              arayuzTiklamasiCal();
              setOrduKurAcikMi(true);
            }}
            birlesikOrduAktifMi={Boolean(durumRef.current.birlesikOrdu?.aktif)}
            nufuzPuani={durumRef.current.nufuzPuani ?? 45}
            beyEmri={durumRef.current.beyEmri}
            beyEmriDegistir={beyEmriDegistir}
            beyAskerSayisi={oyuncuBeyi?.askerSayisi || 0}
            kronikAc={kronikAc}
            okunmamisKronikVarMi={okunmamisKronikVarMi}
            kayitAc={kayitAc}
            oyunSonuDurumu={durumRef.current.oyunSonuDurumu}
            oyunSonuAc={() => setOyunSonuGorunurMu(true)}
          />

          {durumRef.current.oyuncuKusatmaKampi ? (
            <KusatmaKampiPaneli
              kamp={durumRef.current.oyuncuKusatmaKampi}
              yerlesim={durumRef.current.harita.yerlesimler.find(
                (y) => y.id === durumRef.current.oyuncuKusatmaKampi.yerlesimId
              )}
              kaynaklar={arayuzDurumu.kaynaklar}
              acikYetenekler={durumRef.current.acikYetenekler || []}
              silahInsaBaslat={kusatmaSilahiInsaBaslat}
              saldiriyaGec={kusatmaKampindanSaldir}
              ablukayiKaldir={ablukayiKaldir}
            />
          ) : seciliOrdu ? (
            <OrduPaneli
              ordu={seciliOrdu}
              diplomasiKaydi={seciliOrduDiplomasi}
              hanedanDurumu={durumRef.current.hanedanDurumu}
              orduCokYakinMi={seciliOrduCokYakinMi}
              kapat={() => orduSec(null)}
              orduyaSaldir={orduyaSaldir}
              diplomasiAc={diplomasiAc}
            />
          ) : (
            <YerlesimPaneli
              yerlesim={seciliYerlesim}
              haydutKamplari={durumRef.current.haydutKamplari}
              diplomasiKaydi={seciliDiplomasiKaydi}
              orduYakinMi={seciliOrduYakinMi}
              kapat={() => yerlesimSec(null)}
              orduyuBurayaGonder={orduyuBurayaGonder}
              yonetimAc={yonetimAc}
              yerlesimeSaldir={yerlesimeSaldir}
              kusatmaKampiKur={kusatmaKampiKur}
              diplomasiAc={diplomasiAc}
            />
          )}

          <YonetimModali
            yerlesim={yonetilenYerlesim}
            oyuncuOrdusu={oyuncuOrdusu}
            kaynaklar={arayuzDurumu.kaynaklar}
            orduYakinMi={yonetimOrduYakinMi}
            kapat={yonetimKapat}
            insaatBaslat={insaatBaslat}
            birlikEgit={birlikEgit}
            birlikTerfi={birlikTerfi}
            otomatikTakviyeGuncelle={otomatikTakviyeGuncelle}
            egitimIptal={egitimIptal}
            birlikAktar={birlikAktar}
            tumGarnizonuOrduyaAl={tumGarnizonuOrduyaAl}
            kapasiteKadarGarnizonaBirak={kapasiteKadarGarnizonaBirak}
            orduyuBurayaGonder={orduyuBurayaGonder}
          />

          <DiplomasiModali
            acikMi={diplomasiAcikMi}
            baslangicKrallikId={diplomasiBaslangicKrallikId}
            oyuncuKrallikAdi={arayuzDurumu.oyuncuKrallikAdi}
            diplomasiDurumu={durumRef.current.diplomasiDurumu}
            hanedanDurumu={durumRef.current.hanedanDurumu}
            takviyeBeklemeGun={
              yetenekAcikMi(durumRef.current.acikYetenekler, 'buyuk_ittifak')
                ? 8
                : TAKVIYE_BEKLEME_GUN
            }
            yikilanKralliklar={durumRef.current.yikilanKralliklar}
            istilaDurumu={durumRef.current.istilaDurumu}
            toplamGun={arayuzDurumu.toplamGun}
            harita={durumRef.current.harita}
            ordular={durumRef.current.ordular}
            oyuncuKaynaklar={arayuzDurumu.kaynaklar}
            gonderiliyorMu={diplomasiGonderiliyorMu}
            elciGonder={elciGonder}
            evlilikTeklifEt={evlilikTeklifEt}
            takviyeOrduIste={takviyeOrduIste}
            kapat={diplomasiKapat}
          />

          <DiyarKronigiModali
            acikMi={kronikAcikMi}
            kayitlar={durumRef.current.kronikKayitlari}
            kapat={kronikKapat}
          />

          <KontrolIpucu
            yakinlastirmaYuzdesi={arayuzDurumu.yakinlastirmaYuzdesi}
            orduKomutModu={arayuzDurumu.orduKomutModu}
            orduBirlikleri={oyuncuOrdusu?.birlikler}
            ordumaOdaklan={ordumaOdaklan}
          />

          <HaritaLejanti
            harita={durumRef.current.harita}
            oyuncuKrallikAdi={arayuzDurumu.oyuncuKrallikAdi}
            oyuncuHukumdar={durumRef.current.oyuncuHukumdar}
            yikilanKralliklar={durumRef.current.yikilanKralliklar}
            kralligaOdaklan={kralligaOdaklan}
          />

          <BildirimKutusu bildirimler={bildirimler} kapat={bildirimKapat} />
          <SancakAfisi
            afis={aktifAfis}
            kapat={afisKapat}
            tikla={(yerlesimId) => {
              const y = durumRef.current.harita.yerlesimler.find(
                (yer) => yer.id === yerlesimId
              );
              if (y) {
                durumRef.current.kamera.x = y.x;
                durumRef.current.kamera.y = y.y;
                durumRef.current.kamera.hedefOlcek = Math.max(
                  1.0,
                  durumRef.current.kamera.hedefOlcek
                );
                durumRef.current.kamera.odakEkranX = window.innerWidth / 2;
                durumRef.current.kamera.odakEkranY = window.innerHeight / 2;
                durumRef.current.seciliYerlesimId = y.id;
                arayuzuSenkronla();
              }
              afisKapat();
            }}
          />
          <DugunModali
            dugunBilgisi={dugunBilgisi}
            devamEt={() => {
              arayuzTiklamasiCal();
              setDugunBilgisi(null);
            }}
          />

          <YetenekAgaciModali
            acikMi={yetenekAgaciAcikMi}
            oyuncuHukumdar={durumRef.current.oyuncuHukumdar}
            oyuncuKrallikAdi={arayuzDurumu.oyuncuKrallikAdi}
            hukumdarSeviye={durumRef.current.hukumdarSeviye || 1}
            hukumdarTecrube={durumRef.current.hukumdarTecrube || 0}
            yetenekPuani={durumRef.current.yetenekPuani || 0}
            acikYetenekler={durumRef.current.acikYetenekler || []}
            yetenekAc={yetenekAc}
            kapat={() => {
              arayuzTiklamasiCal();
              setYetenekAgaciAcikMi(false);
            }}
          />

          <OrduKurModali
            acikMi={orduKurAcikMi}
            oyuncuOrdusu={oyuncuOrdusu}
            derebeyleri={durumRef.current.ordular.filter(
              (o) => o.beyOrdusuMu && o.krallikId === OYUNCU_KRALLIK_ID && o.askerSayisi > 0
            )}
            birlesikOrdu={durumRef.current.birlesikOrdu}
            nufuzPuani={durumRef.current.nufuzPuani ?? 45}
            derebeyiCagir={derebeyiCagir}
            uyumArtir={orduUyumArtir}
            orduyuDagit={orduyuDagit}
            kapat={() => {
              arayuzTiklamasiCal();
              setOrduKurAcikMi(false);
            }}
          />

          <ParaliAskerModali
            kamp={
              seciliKampId
                ? (durumRef.current.harita?.paraliAskerKamplari || []).find(
                    (k) => k.id === seciliKampId
                  ) || null
                : null
            }
            kaynaklar={arayuzDurumu.kaynaklar}
            orduYakinMi={(() => {
              const k = (durumRef.current.harita?.paraliAskerKamplari || []).find(
                (c) => c.id === seciliKampId
              );
              return Boolean(
                k && oyuncuOrdusu && Math.hypot(oyuncuOrdusu.x - k.x, oyuncuOrdusu.y - k.y) <= 110
              );
            })()}
            kirala={paraliAskerKirala}
            orduyuKampaGonder={orduyuKampaGonder}
            kapat={() => {
              arayuzTiklamasiCal();
              setSeciliKampId(null);
            }}
          />
        </>
      )}

      {girisEkraniAcikMi && (
        <GirisEkrani
          enSonKayit={enSonKayit}
          varsayilanKrallikAdi={arayuzDurumu.oyuncuKrallikAdi}
          devamEt={oyunuYukleIslemi}
          yeniSeferBaslat={yeniSeferBaslat}
          kayitlariAc={kayitAc}
        />
      )}

      <KayitModali
        acikMi={kayitModaliAcikMi}
        oyunIcindeMi={!girisEkraniAcikMi}
        kapat={kayitKapat}
        kaydet={oyunuYuvaKaydet}
        yukle={oyunuYukleIslemi}
        sil={oyunuYuvaSil}
        yeniHaritaUret={() => yeniSeferBaslat(durumRef.current.oyuncuKrallikAdi)}
        girisEkraninaDon={girisEkraninaDon}
      />

      {aktifKervan && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#2b2118]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticaret Kervanı Karşılaşması"
        >
          <div className="parsomen-panel w-full max-w-sm rounded-xl border p-5 text-[#2b2118] shadow-2xl">
            <div className="text-[10px] font-bold tracking-[0.14em] text-[#825711] uppercase">
              Ticaret Kervanı
            </div>
            <h3 className="baslik-yazi mt-0.5 text-lg font-bold">
              {aktifKervan.ad}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5c4632]">
              Yol üzerinde yüklü bir ticaret kervanına rastladın. Yağmalarsan{' '}
              <strong>
                ~{Math.round(aktifKervan.altinDegeri * 1.45)} Altın
              </strong>{' '}
              ve <strong>~{aktifKervan.erzakDegeri} Erzak</strong> ganimet
              alırsın ancak <strong>-20 Onur</strong> kaybedersin. Yol verirsen
              güven ve onur kazanırsın.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => kervanKarari(false)}
                className="cursor-pointer rounded-lg border border-[#1e4835] bg-[#2f6b4f] px-3 py-2 text-xs font-bold text-[#fff9eb] hover:bg-[#255740]"
              >
                Yol Ver / Koru (+Onur)
              </button>
              <button
                type="button"
                onClick={() => kervanKarari(true)}
                className="cursor-pointer rounded-lg border border-[#8f1d1d] bg-[#9e2a2b] px-3 py-2 text-xs font-bold text-[#fff9eb] hover:bg-[#821f20]"
              >
                Yağmala (-20 Onur)
              </button>
            </div>
          </div>
        </div>
      )}

      {aktifKarsilasma && !savasSonucu && (
        <SavasEkrani
          karsilasma={aktifKarsilasma}
          araziTuru={aktifKarsilasma.araziTuru}
          savasBitti={savasBitti}
        />
      )}

      {aktifKarsilasma && savasSonucu && (
        <SavasSonucModali
          karsilasma={aktifKarsilasma}
          sonuc={savasSonucu}
          haritayaDon={savasSonucunuKapat}
        />
      )}

      {oyunSonuGorunurMu && durumRef.current.oyunSonuDurumu && (
        <OyunSonuEkrani
          sonucTuru={durumRef.current.oyunSonuDurumu}
          krallikAdi={arayuzDurumu.oyuncuKrallikAdi}
          toplamGun={arayuzDurumu.toplamGun}
          istatistikler={durumRef.current.seferIstatistikleri}
          kronikKayitlari={durumRef.current.kronikKayitlari}
          yeniHaritadaBasla={() => yeniSeferBaslat(durumRef.current.oyuncuKrallikAdi)}
          haritayiIncele={() => {
            arayuzTiklamasiCal();
            setOyunSonuGorunurMu(false);
          }}
        />
      )}
    </main>
  );
}
