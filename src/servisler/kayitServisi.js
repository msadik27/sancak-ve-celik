import {
  OYUNCU_KRALLIK_ID,
  tarihMetniOlustur,
} from '../sabitler/krallikVerileri.js';
import { varsayilanIstilaDurumu } from '../motor/istilaMotoru.js';

const ANAHTAR_ONEKI = 'sancak_ve_celik_kayit_';

export const KAYIT_YUVALARI = [
  { id: 'otomatik', baslik: 'Otomatik Kayıt', otomatikMi: true },
  { id: 'yuva_1', baslik: 'Kayıt Yuvası 1', otomatikMi: false },
  { id: 'yuva_2', baslik: 'Kayıt Yuvası 2', otomatikMi: false },
  { id: 'yuva_3', baslik: 'Kayıt Yuvası 3', otomatikMi: false },
];

function tarihSaatBiçimle(tarihNesnesi) {
  try {
    return tarihNesnesi.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return tarihNesnesi.toISOString();
  }
}

function derinKopya(veri) {
  return JSON.parse(JSON.stringify(veri));
}

/**
 * Oyun durumunu localStorage içine serileştirerek kaydeder.
 * Arazi Float32Array verisi yerine deterministik haritaTohumu saklanır.
 */
export function oyunuKaydet(yuvaId, durum) {
  if (!yuvaId || !durum || !durum.harita) return null;

  try {
    const simdi = new Date();
    const krallikAdi = durum.oyuncuKrallikAdi || 'Kuzey Beyliği';
    const oyuncuYerlesimSayisi = durum.harita.yerlesimler.filter(
      (y) => y.krallikId === OYUNCU_KRALLIK_ID
    ).length;

    const temizKronik = (durum.kronikKayitlari || []).map((k) => ({
      ...k,
      yukleniyorMu: false,
      metin:
        k.metin && k.metin.trim().length > 0
          ? k.metin
          : `${k.tarih} gününde ${k.baslik} olayı vakayiname defterine işlendi.`,
    }));

    const veri = {
      surum: 1,
      haritaTohumu: durum.harita.tohum,
      oyuncuKrallikAdi: krallikAdi,
      oyuncuHukumdar: derinKopya(
        durum.oyuncuHukumdar || {
          ad: 'Mehmet',
          cinsiyet: 'erkek',
          unvan: 'Kral',
          tamAd: 'Kral Mehmet',
        }
      ),
      oyuncuKisilik: durum.oyuncuKisilik || 'onurlu',
      onurPuani: typeof durum.onurPuani === 'number' ? durum.onurPuani : 50,
      hukumdarSeviye: durum.hukumdarSeviye || 1,
      hukumdarTecrube: durum.hukumdarTecrube || 0,
      yetenekPuani: durum.yetenekPuani || 0,
      acikYetenekler: derinKopya(durum.acikYetenekler || []),
      nufuzPuani: typeof durum.nufuzPuani === 'number' ? durum.nufuzPuani : 45,
      birlesikOrdu: derinKopya(
        durum.birlesikOrdu || { aktif: false, uyum: 100, uyeIdler: [] }
      ),
      beyEmri: durum.beyEmri || 'kaleyi_savun',
      madenler: derinKopya(durum.harita?.madenler || []),
      paraliAskerKamplari: derinKopya(durum.harita?.paraliAskerKamplari || []),
      kervanlar: derinKopya(durum.kervanlar || []),
      haydutKamplari: derinKopya(durum.haydutKamplari || []),
      oyuncuKusatmaKampi: durum.oyuncuKusatmaKampi
        ? derinKopya(durum.oyuncuKusatmaKampi)
        : null,
      istilaDurumu: derinKopya(durum.istilaDurumu || varsayilanIstilaDurumu()),
      yikilanKralliklar: derinKopya(durum.yikilanKralliklar || {}),
      toplamGun: durum.toplamGun,
      gunIciSure: durum.gunIciSure,
      kaynaklar: { ...durum.kaynaklar },
      yerlesimler: derinKopya(durum.harita.yerlesimler),
      ordular: derinKopya(durum.ordular),
      diplomasiDurumu: derinKopya(durum.diplomasiDurumu || {}),
      kronikKayitlari: temizKronik,
      savasGecmisi: derinKopya(durum.savasGecmisi || []),
      seferIstatistikleri: {
        kazanilanSavas: 0,
        kaybedilenSavas: 0,
        eleGecirilenKale: 0,
        eleGecirilenYerlesim: 0,
        yetistirilenAsker: 0,
        ...(durum.seferIstatistikleri || {}),
      },
      yapayZekaYenidenDogus: derinKopya(durum.yapayZekaYenidenDogus || {}),
      yapayZekaEkonomileri: derinKopya(durum.yapayZekaEkonomileri || {}),
      yapayZekaIliskileri: derinKopya(durum.yapayZekaIliskileri || {}),
      koalisyonAktifMi: Boolean(durum.koalisyonAktifMi),
      hanedanDurumu: derinKopya(
        durum.hanedanDurumu || {
          evliMi: false,
          esKrallikId: null,
          esAdi: null,
          evlilikGunu: null,
          sonTakviyeGunu: -15,
        }
      ),
      oyunSonuGorulduMu: Boolean(durum.oyunSonuGorulduMu),
      oyunSonuDurumu: durum.oyunSonuDurumu || null,
      kamera: {
        x: durum.kamera.x,
        y: durum.kamera.y,
        olcek: durum.kamera.olcek,
        hedefOlcek: durum.kamera.hedefOlcek,
      },
    };

    const ozet = {
      yuvaId,
      krallikAdi,
      oyunTarihi: tarihMetniOlustur(durum.toplamGun),
      toplamGun: durum.toplamGun,
      yerlesimSayisi: oyuncuYerlesimSayisi,
      altin: durum.kaynaklar.altin,
      erzak: durum.kaynaklar.erzak,
      kayitZamaniISO: simdi.toISOString(),
      kayitZamaniMetni: tarihSaatBiçimle(simdi),
    };

    window.localStorage.setItem(
      `${ANAHTAR_ONEKI}${yuvaId}`,
      JSON.stringify({ ozet, veri })
    );
    return ozet;
  } catch {
    return null;
  }
}

export function kayitYuvalariniListele() {
  return KAYIT_YUVALARI.map((yuva) => {
    try {
      const ham = window.localStorage.getItem(`${ANAHTAR_ONEKI}${yuva.id}`);
      if (!ham) {
        return { ...yuva, doluMu: false, ozet: null };
      }
      const ayristirilmis = JSON.parse(ham);
      if (!ayristirilmis?.ozet || !ayristirilmis?.veri) {
        return { ...yuva, doluMu: false, ozet: null };
      }
      return {
        ...yuva,
        doluMu: true,
        ozet: ayristirilmis.ozet,
      };
    } catch {
      return { ...yuva, doluMu: false, ozet: null };
    }
  });
}

export function enSonKaydiBul() {
  const yuvalar = kayitYuvalariniListele().filter((y) => y.doluMu && y.ozet);
  if (yuvalar.length === 0) return null;
  yuvalar.sort((a, b) =>
    String(b.ozet.kayitZamaniISO || '').localeCompare(
      String(a.ozet.kayitZamaniISO || '')
    )
  );
  return yuvalar[0];
}

export function kayitVerisiYukle(yuvaId) {
  try {
    const ham = window.localStorage.getItem(`${ANAHTAR_ONEKI}${yuvaId}`);
    if (!ham) return null;
    const ayristirilmis = JSON.parse(ham);
    return ayristirilmis?.veri || null;
  } catch {
    return null;
  }
}

export function kayitSil(yuvaId) {
  try {
    window.localStorage.removeItem(`${ANAHTAR_ONEKI}${yuvaId}`);
    return true;
  } catch {
    return false;
  }
}
