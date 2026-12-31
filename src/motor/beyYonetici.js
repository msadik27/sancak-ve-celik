import {
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
  OYUNCU_KRALLIK_ID,
} from '../sabitler/krallikVerileri.js';
import { birlikToplamiHesapla } from '../veri/birlikVerileri.js';
import { HAYDUT_TEMIZLEME_ONUR_ODULU, onurDegistir } from '../veri/kisilikVerileri.js';
import { enYakinKaraNoktasiBul, karaYoluBul } from './haritaUretici.js';

export const DEREBEYI_AD_HAVUZU = [
  'Turgut Bey',
  'Sungur Bey',
  'Aydoğdu Bey',
  'Saltuk Bey',
  'Gökhan Bey',
  'Alp Bey',
  'Baysungur Bey',
  'Çaka Bey',
  'Danişmend Bey',
  'Ertuğrul Bey',
  'Gökbörü Bey',
  'İlteriş Bey',
  'Kutalmış Bey',
  'Oğuzhan Bey',
  'Savcı Bey',
  'Yavlak Bey',
];

export const DEREBEYI_CAGIRMA_NUFUZ = 20;
export const ORDU_UYUM_YENILEME_NUFUZ = 10;

let derebeyiSayaci = 1;

/**
 * Kale veya Şehir fethinden sonra o yerleşimi yönetecek ve savunacak
 * yeni bir Derebeyi (Vasal) ve ordusu atar (hem oyuncu hem YZ için).
 */
export function yeniDerebeyiAta(durum, yerlesim, krallikId, bildirimEkle = null) {
  if (!durum || !yerlesim || !krallikId) return null;
  if (krallikId === KARA_ORDU_KRALLIK_ID) return null;
  if (yerlesim.tur !== 'kale' && yerlesim.tur !== 'sehir') return null;

  // Aynı yerleşimde zaten aktif derebeyi varsa tekrar oluşturma
  const mevcut = (durum.ordular || []).find(
    (o) =>
      o.beyOrdusuMu &&
      o.krallikId === krallikId &&
      o.evYerlesimId === yerlesim.id &&
      o.askerSayisi > 0
  );
  if (mevcut) return mevcut;

  const kullanilanlar = new Set((durum.ordular || []).map((o) => o.ad));
  const adayAd =
    DEREBEYI_AD_HAVUZU.find((ad) => !kullanilanlar.has(ad)) ||
    `${KRALLIK_HARITASI[krallikId]?.ad || 'Diyar'} Beyi ${derebeyiSayaci}`;

  const nokta = enYakinKaraNoktasiBul(
    durum.harita,
    yerlesim.x - 42,
    yerlesim.y + 18
  );
  const yeniOrdu = {
    id: `derebeyi_${krallikId}_${Date.now()}_${derebeyiSayaci++}`,
    ad: adayAd,
    krallikId,
    oyuncuOrdusuMu: false,
    beyOrdusuMu: true,
    orduTuru: 'bey',
    evYerlesimId: yerlesim.id,
    birlesikOrduUyesiMi: false,
    emir: 'kaleyi_savun',
    x: nokta.x,
    y: nokta.y,
    yonX: 1,
    yonY: 0,
    askerSayisi: 36,
    birlikler: { piyade: 22, okcu: 10, suvari: 4 },
    bonuslar: { saldiri: 0, savunma: 0 },
    hiz: krallikId === OYUNCU_KRALLIK_ID ? 14 : 12.5,
    rotaNoktalari: [],
    hedefNokta: null,
    hedefYerlesimId: yerlesim.id,
    beklemeSuresi: 1.5,
    moral: 100,
  };
  durum.ordular.push(yeniOrdu);

  if (krallikId === OYUNCU_KRALLIK_ID && bildirimEkle) {
    bildirimEkle(
      durum,
      'egitim',
      'Yeni Derebeyi Atandı!',
      `${adayAd}, ${yerlesim.ad} yönetimi için sancağınız altına katıldı.`
    );
  }
  return yeniOrdu;
}

export function oyuncuBeyOrdusuBul(durum) {
  return (durum?.ordular || []).find(
    (o) => o.beyOrdusuMu && o.krallikId === OYUNCU_KRALLIK_ID && o.askerSayisi > 0
  );
}

export function oyuncuBeyEmriAyarla(durum, yeniEmir) {
  const bey = oyuncuBeyOrdusuBul(durum);
  durum.beyEmri = yeniEmir;
  if (bey) {
    bey.emir = yeniEmir;
    bey.rotaNoktalari = [];
    bey.hedefNokta = null;
    bey.beklemeSuresi = 0;
  }
  return bey;
}

/**
 * Hem oyuncunun hem YZ krallıkların Kale Beyi (Vasal) ordularını yönetir.
 */
export function beyOrdulariniGuncelle(durum, etkinDt, yardimcilar = {}) {
  const { bildirimEkle, haydutKampiTemizle } = yardimcilar;
  const ordular = durum.ordular || [];
  const yerlesimler = durum.harita?.yerlesimler || [];
  const haydutlar = durum.haydutKamplari || [];

  for (const bey of ordular) {
    if (!bey.beyOrdusuMu || bey.askerSayisi <= 0) continue;

    const krallikId = bey.krallikId;
    const oyuncuBeyiMi = krallikId === OYUNCU_KRALLIK_ID;
    const anaOrdu = ordular.find(
      (o) => !o.beyOrdusuMu && o.krallikId === krallikId && o.askerSayisi > 0
    );
    const kale =
      (bey.evYerlesimId && yerlesimler.find((y) => y.id === bey.evYerlesimId && y.krallikId === krallikId)) ||
      yerlesimler.find((y) => y.krallikId === krallikId && y.tur === 'kale') ||
      yerlesimler.find((y) => y.krallikId === krallikId && y.tur === 'sehir');
    if (!kale && !anaOrdu) continue;

    const birlesikUyesiMi =
      oyuncuBeyiMi &&
      Boolean(durum.birlesikOrdu?.aktif) &&
      Array.isArray(durum.birlesikOrdu?.uyeIdler) &&
      durum.birlesikOrdu.uyeIdler.includes(bey.id);
    const emir = birlesikUyesiMi
      ? 'eslik_et'
      : oyuncuBeyiMi
      ? durum.beyEmri || bey.emir || 'kaleyi_savun'
      : 'yapay_zeka';
    bey.emir = emir;

    // 1) Oyuncunun Kale Beyi: Orduma Eşlik Et
    if (oyuncuBeyiMi && emir === 'eslik_et' && anaOrdu) {
      const mes = Math.hypot(anaOrdu.x - bey.x, anaOrdu.y - bey.y);
      if (mes > 58) {
        bey.takipSayaci = (bey.takipSayaci || 0) - etkinDt;
        if (bey.takipSayaci <= 0 || !bey.rotaNoktalari?.length) {
          bey.takipSayaci = 0.7;
          const hedef = enYakinKaraNoktasiBul(
            durum.harita,
            anaOrdu.x - 32,
            anaOrdu.y + 22
          );
          bey.rotaNoktalari = karaYoluBul(durum.harita, { x: bey.x, y: bey.y }, hedef);
          bey.hedefNokta = bey.rotaNoktalari[bey.rotaNoktalari.length - 1] || hedef;
        }
      } else {
        bey.rotaNoktalari = [];
        bey.hedefNokta = null;
      }
      continue;
    }

    // 2) Oyuncunun Kale Beyi: Bölgede Devriye Gez (Haydutları Temizle)
    if (oyuncuBeyiMi && emir === 'devriye') {
      const yakinKamp = haydutlar
        .map((k) => ({ kamp: k, mes: Math.hypot(k.x - bey.x, k.y - bey.y) }))
        .sort((a, b) => a.mes - b.mes)[0];

      if (yakinKamp && yakinKamp.mes <= 38) {
        if (typeof haydutKampiTemizle === 'function') {
          haydutKampiTemizle(durum, yakinKamp.kamp, bey, true);
        } else {
          const idx = haydutlar.indexOf(yakinKamp.kamp);
          if (idx !== -1) haydutlar.splice(idx, 1);
          durum.kaynaklar.altin += yakinKamp.kamp.ganimet || 65;
          onurDegistir(durum, HAYDUT_TEMIZLEME_ONUR_ODULU);
          if (bildirimEkle) {
            bildirimEkle(
              durum,
              'egitim',
              'Bey Haydutları Temizledi!',
              `${bey.ad}, ${yakinKamp.kamp.ad} kampını dağıttı (+${HAYDUT_TEMIZLEME_ONUR_ODULU} Onur).`
            );
          }
        }
        bey.rotaNoktalari = [];
        continue;
      }

      if (yakinKamp && yakinKamp.mes <= 620) {
        if (!bey.rotaNoktalari?.length) {
          bey.rotaNoktalari = karaYoluBul(
            durum.harita,
            { x: bey.x, y: bey.y },
            { x: yakinKamp.kamp.x, y: yakinKamp.kamp.y }
          );
          bey.hedefNokta = bey.rotaNoktalari[bey.rotaNoktalari.length - 1] || null;
        }
        continue;
      }
    }

    // 3) Savunma refleksi (hem oyuncu `kaleyi_savun` hem YZ beyleri):
    //    Kalesine veya bağlı köylerine yaklaşan düşman ordusunu karşıla
    const kendiYerlesimler = yerlesimler.filter((y) => y.krallikId === krallikId);
    const tehditOrdular = ordular.filter((d) => {
      if (d.krallikId === krallikId || d.askerSayisi <= 0) return false;
      if (oyuncuBeyiMi) {
        const statu = durum.diplomasiDurumu?.[d.krallikId]?.statu || 'Tarafsız';
        const esMi =
          durum.hanedanDurumu?.evliMi && durum.hanedanDurumu.esKrallikId === d.krallikId;
        if (esMi) return false;
        return statu === 'Savaşta' || Boolean(durum.koalisyonAktifMi);
      }
      if (d.oyuncuOrdusuMu) {
        const statu = durum.diplomasiDurumu?.[krallikId]?.statu || 'Tarafsız';
        const esMi =
          durum.hanedanDurumu?.evliMi && durum.hanedanDurumu.esKrallikId === krallikId;
        return !esMi && (statu === 'Savaşta' || Boolean(durum.koalisyonAktifMi));
      }
      return false;
    });

    let enYakinTehdit = null;
    let enKisaMes = 290;
    for (const d of tehditOrdular) {
      for (const y of kendiYerlesimler) {
        const mesY = Math.hypot(d.x - y.x, d.y - y.y);
        if (mesY < enKisaMes) {
          enKisaMes = mesY;
          enYakinTehdit = d;
        }
      }
    }

    if (enYakinTehdit) {
      bey.takipSayaci = (bey.takipSayaci || 0) - etkinDt;
      if (bey.takipSayaci <= 0) {
        bey.takipSayaci = 0.85;
        bey.rotaNoktalari = karaYoluBul(
          durum.harita,
          { x: bey.x, y: bey.y },
          { x: enYakinTehdit.x, y: enYakinTehdit.y }
        );
        bey.hedefNokta = bey.rotaNoktalari[bey.rotaNoktalari.length - 1] || null;
      }
      continue;
    }

    // 4) YZ Bey: Kralı uzak sefere çıktıysa ona destek ver
    if (!oyuncuBeyiMi && anaOrdu && kale) {
      const kralUzaklik = Math.hypot(anaOrdu.x - kale.x, anaOrdu.y - kale.y);
      if (kralUzaklik > 460 && bey.askerSayisi >= 35) {
        bey.takipSayaci = (bey.takipSayaci || 0) - etkinDt;
        if (bey.takipSayaci <= 0) {
          bey.takipSayaci = 1.4;
          const hedef = enYakinKaraNoktasiBul(
            durum.harita,
            anaOrdu.x - 36,
            anaOrdu.y + 18
          );
          bey.rotaNoktalari = karaYoluBul(durum.harita, { x: bey.x, y: bey.y }, hedef);
          bey.hedefNokta = bey.rotaNoktalari[bey.rotaNoktalari.length - 1] || hedef;
        }
        continue;
      }
    }

    // 5) Varsayılan devriye (kale ve bağlı köyler çevresinde)
    if (bey.rotaNoktalari?.length > 0) continue;
    bey.beklemeSuresi = (bey.beklemeSuresi || 0) - etkinDt;
    if (bey.beklemeSuresi > 0) continue;

    if (kale && (emir === 'kaleyi_savun' || !oyuncuBeyiMi)) {
      const aci = Math.random() * Math.PI * 2;
      const r = 52 + Math.random() * 68;
      const nokta = enYakinKaraNoktasiBul(
        durum.harita,
        kale.x + Math.cos(aci) * r,
        kale.y + Math.sin(aci) * r
      );
      bey.rotaNoktalari = karaYoluBul(durum.harita, { x: bey.x, y: bey.y }, nokta);
      bey.hedefNokta = bey.rotaNoktalari[bey.rotaNoktalari.length - 1] || nokta;
      bey.beklemeSuresi = 2.2 + Math.random() * 2.0;
    } else if (kendiYerlesimler.length > 0) {
      const hedefYer =
        kendiYerlesimler[Math.floor(Math.random() * kendiYerlesimler.length)];
      const nokta = enYakinKaraNoktasiBul(
        durum.harita,
        hedefYer.x + 36,
        hedefYer.y + 16
      );
      bey.rotaNoktalari = karaYoluBul(durum.harita, { x: bey.x, y: bey.y }, nokta);
      bey.hedefNokta = bey.rotaNoktalari[bey.rotaNoktalari.length - 1] || nokta;
      bey.beklemeSuresi = 2.0 + Math.random() * 2.0;
    }
  }
}

/**
 * Tüm Kale Beyi / Derebeyi orduları kendi kalelerinin gelirinden zamanla
 * asker basıp ordularını büyütür (75 askere kadar).
 */
export function beyGunlukTakviye(durum) {
  if (durum.toplamGun % 4 !== 0) return;
  for (const bey of durum.ordular || []) {
    if (!bey.beyOrdusuMu || bey.askerSayisi <= 0 || bey.askerSayisi >= 75) continue;
    if (durum.yikilanKralliklar?.[bey.krallikId]) continue;
    bey.birlikler.piyade = (bey.birlikler.piyade || 0) + 2;
    bey.birlikler.okcu = (bey.birlikler.okcu || 0) + 1;
    bey.askerSayisi = birlikToplamiHesapla(bey.birlikler);
  }
}
