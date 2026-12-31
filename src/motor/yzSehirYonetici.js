import {
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
  OYUNCU_KRALLIK_ID,
} from '../sabitler/krallikVerileri.js';
import {
  MAKS_BINA_SEVIYESI,
  binaSeviyeVerisiAl,
  varsayilanBinaSeviyeleri,
  yerlesimIstatistikleriniSenkronla,
} from '../veri/binaVerileri.js';
import { birlikBakimiHesapla } from '../veri/birlikVerileri.js';
import { KRAL_KISILIKLERI } from '../veri/kralKisilikleri.js';

export const YZ_GUVENLIK_PAYI_ALTIN = 100;
export const YZ_INSAAT_KONTROL_ARALIGI_GUN = 3;

/**
 * Hükümdar kişiliğine göre bina geliştirme öncelik sırasını döndürür.
 */
export function yzBinaOnceligiGetir(krallikId) {
  const kisilik = KRAL_KISILIKLERI[krallikId]?.kisilik || '';
  if (kisilik.includes('Savaşçı') || kisilik.includes('Kibirli')) {
    return ['kisla', 'demircilik', 'sur', 'pazar_ciftlik'];
  }
  if (kisilik.includes('Tüccar') || kisilik.includes('Çıkarcı')) {
    return ['pazar_ciftlik', 'kisla', 'sur', 'demircilik'];
  }
  if (kisilik.includes('Tedbirli') || kisilik.includes('Onurlu')) {
    return ['sur', 'kisla', 'demircilik', 'pazar_ciftlik'];
  }
  return ['pazar_ciftlik', 'sur', 'kisla', 'demircilik'];
}

/**
 * Bir yerleşimde kişilik önceliğine ve hazine güvenlik payına göre
 * yükseltilebilecek en uygun binayı seçer.
 */
export function yzSonrakiBinaSec(yerlesim, krallikId, mevcutAltin) {
  if (!yerlesim || yerlesim.aktifInsaat) return null;
  if (!yerlesim.binaSeviyeleri) {
    yerlesim.binaSeviyeleri = varsayilanBinaSeviyeleri();
  }

  const oncelikSirasi = yzBinaOnceligiGetir(krallikId);
  for (const binaId of oncelikSirasi) {
    const mevcutSeviye = yerlesim.binaSeviyeleri[binaId] || 0;
    if (mevcutSeviye >= MAKS_BINA_SEVIYESI) continue;

    const hedefSeviye = mevcutSeviye + 1;
    const seviyeVerisi = binaSeviyeVerisiAl(binaId, hedefSeviye);
    if (!seviyeVerisi) continue;

    // Hazinede en az 100 altın güvenlik payı kalmalı
    if (mevcutAltin - seviyeVerisi.altinMaliyeti >= YZ_GUVENLIK_PAYI_ALTIN) {
      return {
        binaId,
        hedefSeviye,
        altinMaliyeti: seviyeVerisi.altinMaliyeti,
        insaGunu: seviyeVerisi.insaGunu,
      };
    }
  }

  return null;
}

/**
 * Her oyun günü sonunda tüm aktif YZ krallıklarının:
 * - Vergi toplaması ve ordu/garnizon bakım giderini ödemesi
 * - Devam eden inşaat kuyruklarını ilerletip tamamlaması
 * - Her 3 oyun gününde bir yeni bina yükseltmesi başlatması
 * işlemlerini yürütür.
 */
export function yzGunlukEkonomiVeInsaatIlerlet(durum) {
  if (!durum.yapayZekaEkonomileri) durum.yapayZekaEkonomileri = {};

  const yzKralliklar = Object.keys(KRALLIK_HARITASI).filter(
    (id) =>
      id !== OYUNCU_KRALLIK_ID &&
      id !== KARA_ORDU_KRALLIK_ID &&
      !durum.yikilanKralliklar?.[id]
  );
  const insaatKontrolGunuMu =
    (durum.toplamGun || 1) % YZ_INSAAT_KONTROL_ARALIGI_GUN === 0;

  for (const krallikId of yzKralliklar) {
    const yerlesimler = durum.harita.yerlesimler.filter(
      (y) => y.krallikId === krallikId
    );
    if (yerlesimler.length === 0) continue;

    if (!durum.yapayZekaEkonomileri[krallikId]) {
      durum.yapayZekaEkonomileri[krallikId] = {
        altin: 280,
        erzak: 320,
        sonAskerGunu: 0,
      };
    }
    const eko = durum.yapayZekaEkonomileri[krallikId];

    // 1) Günlük vergi geliri ve bakım gideri (oyuncuyla aynı kurallar)
    let brutGelir = 0;
    let garnizonBakimGideri = 0;
    for (const yer of yerlesimler) {
      yerlesimIstatistikleriniSenkronla(yer);
      brutGelir += yer.gunlukAltin;
      garnizonBakimGideri += birlikBakimiHesapla(yer.garnizonBirlikleri, true).altinGideri;
    }

    const ordu = durum.ordular.find((o) => o.krallikId === krallikId);
    const orduBakimGideri = ordu
      ? birlikBakimiHesapla(ordu.birlikler, false).altinGideri
      : 0;

    const netAltin = Math.round(brutGelir - garnizonBakimGideri - orduBakimGideri);
    eko.altin = Math.max(0, eko.altin + netAltin);

    // 2) Devam eden inşaatları ilerlet
    for (const yer of yerlesimler) {
      if (!yer.aktifInsaat) continue;
      yer.aktifInsaat.kalanGun -= 1;
      if (yer.aktifInsaat.kalanGun <= 0) {
        const { binaId, hedefSeviye } = yer.aktifInsaat;
        if (!yer.binaSeviyeleri) {
          yer.binaSeviyeleri = varsayilanBinaSeviyeleri();
        }
        yer.binaSeviyeleri[binaId] = hedefSeviye;
        yer.aktifInsaat = null;
        yerlesimIstatistikleriniSenkronla(yer);
      }
    }

    // 3) Her 3 oyun gününde bir yeni bina yükseltmesi başlat (şehir -> kale -> köy öncelikli)
    if (insaatKontrolGunuMu) {
      const siraPuani = (tur) => (tur === 'sehir' ? 0 : tur === 'kale' ? 1 : 2);
      const siraliYerlesimler = [...yerlesimler].sort(
        (a, b) => siraPuani(a.tur) - siraPuani(b.tur)
      );

      for (const yer of siraliYerlesimler) {
        if (yer.aktifInsaat) continue;
        const plan = yzSonrakiBinaSec(yer, krallikId, eko.altin);
        if (!plan) continue;

        eko.altin -= plan.altinMaliyeti;
        yer.aktifInsaat = {
          binaId: plan.binaId,
          hedefSeviye: plan.hedefSeviye,
          toplamGun: plan.insaGunu,
          kalanGun: plan.insaGunu,
        };
      }
    }
  }
}
