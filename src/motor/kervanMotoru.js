import {
  KRALLIK_HARITASI,
  OYUNCU_KRALLIK_ID,
} from '../sabitler/krallikVerileri.js';
import {
  KERVAN_KORUMA_ONUR_ODULU,
  KERVAN_YAGMA_ONUR_CEZASI,
  kisilikVerisiAl,
  onurDegistir,
} from '../veri/kisilikVerileri.js';
import {
  KRAL_KISILIKLERI,
  kervanYagmalayabilirMi,
} from '../veri/kralKisilikleri.js';
import { karaYoluBul } from './haritaUretici.js';

let kervanSayaci = 1;
export const MAKS_KERVAN_SAYISI = 6;
export const KERVAN_HIZI = 11;
export const KERVAN_TEMAS_MESAFESI = 28;

export function kervanOlustur(harita, kaynakYer, hedefYer) {
  const rota = karaYoluBul(
    harita,
    { x: kaynakYer.x, y: kaynakYer.y },
    { x: hedefYer.x, y: hedefYer.y },
    true
  );
  const deger = 55 + Math.floor(Math.random() * 40);
  return {
    id: `krv_${Date.now()}_${kervanSayaci++}`,
    ad: `${KRALLIK_HARITASI[kaynakYer.krallikId]?.ad || 'Diyar'} Kervanı`,
    kaynakKrallikId: kaynakYer.krallikId,
    hedefKrallikId: hedefYer.krallikId,
    kaynakYerlesimId: kaynakYer.id,
    hedefYerlesimId: hedefYer.id,
    x: kaynakYer.x,
    y: kaynakYer.y,
    yonX: 1,
    yonY: 0,
    altinDegeri: deger,
    erzakDegeri: 45 + Math.floor(Math.random() * 30),
    rotaNoktalari: rota,
    karsilasmaBekleme: 0,
  };
}

export function baslangicKervanlariOlustur(harita) {
  const kervanlar = [];
  const sehirler = (harita?.yerlesimler || []).filter(
    (y) => y.tur === 'sehir' || y.tur === 'kale'
  );
  if (sehirler.length < 2) return kervanlar;

  for (let i = 0; i < Math.min(4, sehirler.length); i++) {
    const kaynak = sehirler[i];
    const hedef = sehirler[(i + 1) % sehirler.length];
    if (kaynak.id === hedef.id) continue;
    kervanlar.push(kervanOlustur(harita, kaynak, hedef));
  }
  return kervanlar;
}

export function kervanYagmalaOyuncu(durum, kervan, bildirimEkle) {
  const idx = (durum.kervanlar || []).findIndex((k) => k.id === kervan.id);
  if (idx !== -1) durum.kervanlar.splice(idx, 1);

  const kisilik = kisilikVerisiAl(durum.oyuncuKisilik);
  const altin = Math.round((kervan.altinDegeri * 1.45) * kisilik.yagmaCarpani);
  const erzak = Math.round(kervan.erzakDegeri * kisilik.yagmaCarpani);
  durum.kaynaklar.altin += altin;
  durum.kaynaklar.erzak += erzak;

  onurDegistir(durum, KERVAN_YAGMA_ONUR_CEZASI);

  // Kervan sahibi krallıkla ilişki bozulur
  const sahipId = kervan.kaynakKrallikId;
  if (sahipId && sahipId !== OYUNCU_KRALLIK_ID && durum.diplomasiDurumu?.[sahipId]) {
    durum.diplomasiDurumu[sahipId].iliski = Math.max(
      -100,
      durum.diplomasiDurumu[sahipId].iliski - 18
    );
  }

  // Onurlu kişilikle yağma yapılırsa ordu morali geçici olarak düşer ve onurlu krallar tepki verir
  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  if (durum.oyuncuKisilik === 'onurlu') {
    if (oyuncuOrdusu) {
      oyuncuOrdusu.moral = Math.max(25, (oyuncuOrdusu.moral ?? 100) - 15);
    }
    for (const [kId, profil] of Object.entries(KRAL_KISILIKLERI)) {
      if (profil.kisilik.includes('Onurlu') && durum.diplomasiDurumu?.[kId]) {
        durum.diplomasiDurumu[kId].iliski = Math.max(
          -100,
          durum.diplomasiDurumu[kId].iliski - 12
        );
      }
    }
  }

  if (bildirimEkle) {
    bildirimEkle(
      durum,
      'uyari',
      'Kervan Yağmalandı!',
      `+${altin} Altın, +${erzak} Erzak ganimet alındı (${KERVAN_YAGMA_ONUR_CEZASI} Onur).`
    );
  }
  return { altin, erzak, onurDegisimi: KERVAN_YAGMA_ONUR_CEZASI };
}

export function kervanKoruOyuncu(durum, kervan, bildirimEkle) {
  kervan.karsilasmaBekleme = 14;
  const dostMu =
    kervan.kaynakKrallikId === OYUNCU_KRALLIK_ID ||
    durum.diplomasiDurumu?.[kervan.kaynakKrallikId]?.statu === 'Müttefik' ||
    durum.diplomasiDurumu?.[kervan.kaynakKrallikId]?.statu === 'Hanedan İttifakı';
  const onurKazanci = dostMu ? KERVAN_KORUMA_ONUR_ODULU : 5;
  onurDegistir(durum, onurKazanci);

  if (
    kervan.kaynakKrallikId !== OYUNCU_KRALLIK_ID &&
    durum.diplomasiDurumu?.[kervan.kaynakKrallikId]
  ) {
    durum.diplomasiDurumu[kervan.kaynakKrallikId].iliski = Math.min(
      100,
      durum.diplomasiDurumu[kervan.kaynakKrallikId].iliski + 6
    );
  }

  if (bildirimEkle) {
    bildirimEkle(
      durum,
      'egitim',
      'Kervana Yol Verildi',
      `${kervan.ad} güvenle yoluna devam etti (+${onurKazanci} Onur).`
    );
  }
  return { onurKazanci };
}

export function kervanlariGuncelle(durum, etkinDt, bildirimEkle) {
  if (!Array.isArray(durum.kervanlar)) {
    durum.kervanlar = baslangicKervanlariOlustur(durum.harita);
  }

  const sehirler = (durum.harita?.yerlesimler || []).filter((y) => y.tur === 'sehir');
  const aktifSehirler = sehirler.filter(
    (s) => !durum.yikilanKralliklar?.[s.krallikId]
  );

  // Eksik kervan varsa yeni ticaret seferi başlat
  if (durum.kervanlar.length < MAKS_KERVAN_SAYISI && aktifSehirler.length >= 2) {
    durum.kervanUretimSayaci = (durum.kervanUretimSayaci || 0) - etkinDt;
    if (durum.kervanUretimSayaci <= 0) {
      durum.kervanUretimSayaci = 6.5;
      const kaynak = aktifSehirler[Math.floor(Math.random() * aktifSehirler.length)];
      const digerleri = aktifSehirler.filter((s) => s.id !== kaynak.id);
      if (digerleri.length > 0) {
        const hedef = digerleri[Math.floor(Math.random() * digerleri.length)];
        durum.kervanlar.push(kervanOlustur(durum.harita, kaynak, hedef));
      }
    }
  }

  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  const mevsimCarpani = durum.mevsimHareketCarpani || 1.0;
  let karsilasilanKervan = null;

  for (let i = durum.kervanlar.length - 1; i >= 0; i--) {
    const kervan = durum.kervanlar[i];
    if (kervan.karsilasmaBekleme > 0) {
      kervan.karsilasmaBekleme = Math.max(0, kervan.karsilasmaBekleme - etkinDt);
    }

    // Rota boyunca hareket
    if (kervan.rotaNoktalari && kervan.rotaNoktalari.length > 0) {
      let kalan = KERVAN_HIZI * mevsimCarpani * etkinDt;
      while (kalan > 0 && kervan.rotaNoktalari.length > 0) {
        const hedef = kervan.rotaNoktalari[0];
        const dx = hedef.x - kervan.x;
        const dy = hedef.y - kervan.y;
        const u = Math.hypot(dx, dy);
        if (u <= kalan) {
          kervan.x = hedef.x;
          kervan.y = hedef.y;
          kalan -= u;
          kervan.rotaNoktalari.shift();
        } else {
          kervan.yonX = dx / u;
          kervan.yonY = dy / u;
          kervan.x += kervan.yonX * kalan;
          kervan.y += kervan.yonY * kalan;
          kalan = 0;
        }
      }
    }

    // Hedef şehre ulaştıysa her iki krallığa da ticaret altını kazandır
    if (!kervan.rotaNoktalari || kervan.rotaNoktalari.length === 0) {
      const kisilik = kisilikVerisiAl(durum.oyuncuKisilik);
      const odul = kervan.altinDegeri;

      for (const kId of [kervan.kaynakKrallikId, kervan.hedefKrallikId]) {
        if (kId === OYUNCU_KRALLIK_ID) {
          const oyuncuOdulu = Math.round(odul * kisilik.ticaretCarpani);
          durum.kaynaklar.altin += oyuncuOdulu;
          if (bildirimEkle) {
            bildirimEkle(
              durum,
              'insaat',
              'Ticaret Kervanı Ulaştı',
              `${kervan.ad} ticaretini tamamladı (+${oyuncuOdulu} Altın).`
            );
          }
        } else if (durum.yapayZekaEkonomileri?.[kId]) {
          durum.yapayZekaEkonomileri[kId].altin += odul;
        }
      }
      durum.kervanlar.splice(i, 1);
      continue;
    }

    // Oyuncu ordusu yabancı kervana temas ettiyse seçim kartı aç
    // (Oyuncu aktif bir düşman ordusu veya kuşatma saldırı emrindeyken yürüyüşünü bölme!)
    const aktifSaldiriEmriVar = Boolean(
      oyuncuOrdusu?.saldiriHedefiOrduId ||
        oyuncuOrdusu?.takipEdilenOrduId ||
        oyuncuOrdusu?.saldiriHedefiYerlesimId
    );
    if (
      !karsilasilanKervan &&
      !aktifSaldiriEmriVar &&
      oyuncuOrdusu &&
      oyuncuOrdusu.askerSayisi > 0 &&
      kervan.kaynakKrallikId !== OYUNCU_KRALLIK_ID &&
      kervan.karsilasmaBekleme <= 0 &&
      Math.hypot(oyuncuOrdusu.x - kervan.x, oyuncuOrdusu.y - kervan.y) <=
        KERVAN_TEMAS_MESAFESI
    ) {
      durum.oyunHizi = 0;
      oyuncuOrdusu.rotaNoktalari = [];
      oyuncuOrdusu.hedefNokta = null;
      karsilasilanKervan = kervan;
      continue;
    }

    // YZ onur kuralı: yalnızca Kurnaz / Savaşçı krallar (ve beyleri) düşman kervan yağmalar!
    for (const ordu of durum.ordular) {
      if (ordu.oyuncuOrdusuMu || ordu.askerSayisi < 25) continue;
      if (ordu.krallikId === kervan.kaynakKrallikId) continue;
      if (!kervanYagmalayabilirMi(ordu.krallikId)) continue; // Onurlu / Tedbirli ASLA yağmalamaz

      if (Math.hypot(ordu.x - kervan.x, ordu.y - kervan.y) <= 24) {
        const yagmaAltin = Math.round(kervan.altinDegeri * 1.1);
        if (durum.yapayZekaEkonomileri?.[ordu.krallikId]) {
          durum.yapayZekaEkonomileri[ordu.krallikId].altin += yagmaAltin;
        }
        if (kervan.kaynakKrallikId === OYUNCU_KRALLIK_ID && bildirimEkle) {
          bildirimEkle(
            durum,
            'uyari',
            'Kervanımız Baskına Uğradı!',
            `${KRALLIK_HARITASI[ordu.krallikId]?.ad || 'Bir düşman'} kuvvetleri kervanımızı yağmaladı.`
          );
        }
        durum.kervanlar.splice(i, 1);
        break;
      }
    }
  }

  return karsilasilanKervan;
}
