import React, { useEffect, useRef } from 'react';
import {
  GUN_SURESI_SANIYE,
  HARITA_GENISLIK,
  HARITA_YUKSEKLIK,
  KAMERA_MAKS_OLCEK,
  KAMERA_MIN_OLCEK,
} from '../sabitler/krallikVerileri.js';
import { bolgeSahibiBul, sahneyiCiz } from '../motor/cizimMotoru.js';
import { enYakinKaraNoktasiBul, karaYoluBul } from '../motor/haritaUretici.js';
import { orduYerlesimeYakinMi, oyunuGuncelle } from '../motor/oyunDongusu.js';
import { orduHareketSesiCal } from '../servisler/sesMotoru.js';
import { KRALLIK_HARITASI, OYUNCU_KRALLIK_ID } from '../sabitler/krallikVerileri.js';
import { KRAL_KISILIKLERI } from '../veri/kralKisilikleri.js';

function aralikta(deger, alt, ust) {
  return Math.max(alt, Math.min(ust, deger));
}

function ekranToDunya(ekranX, ekranY, genislik, yukseklik, kamera) {
  return {
    x: (ekranX - genislik / 2) / kamera.olcek + kamera.x,
    y: (ekranY - yukseklik / 2) / kamera.olcek + kamera.y,
  };
}

function yerlesimBul(yerlesimler, dunyaX, dunyaY) {
  for (let i = yerlesimler.length - 1; i >= 0; i--) {
    const y = yerlesimler[i];
    const yaricap = y.tur === 'sehir' ? 36 : y.tur === 'kale' ? 30 : 22;
    if (Math.hypot(dunyaX - y.x, dunyaY - y.y) <= yaricap) {
      return y;
    }
  }
  return null;
}

function oyuncuOrdusuBul(ordular, dunyaX, dunyaY) {
  const ordu = ordular.find((o) => o.oyuncuOrdusuMu);
  if (!ordu) return null;
  if (Math.hypot(dunyaX - ordu.x, dunyaY - ordu.y) <= 24) {
    return ordu;
  }
  return null;
}

function paraliAskerKampiBul(kamplar, dunyaX, dunyaY) {
  for (const k of kamplar || []) {
    if (Math.hypot(dunyaX - k.x, dunyaY - k.y) <= 28) return k;
  }
  return null;
}

function dusmanOrdusuBul(ordular, dunyaX, dunyaY) {
  let enYakin = null;
  let enKisa = 31;
  for (let i = ordular.length - 1; i >= 0; i--) {
    const o = ordular[i];
    if (o.oyuncuOrdusuMu || o.krallikId === OYUNCU_KRALLIK_ID || o.askerSayisi <= 0) {
      continue;
    }
    const m = Math.hypot(dunyaX - o.x, dunyaY - o.y);
    if (m <= enKisa) {
      enKisa = m;
      enYakin = o;
    }
  }
  return enYakin;
}

function kamerayiSinirla(kamera, genislik, yukseklik) {
  const yariG = genislik / (2 * kamera.olcek);
  const yariY = yukseklik / (2 * kamera.olcek);
  const pay = 140;

  if (HARITA_GENISLIK <= yariG * 2) {
    kamera.x = HARITA_GENISLIK / 2;
  } else {
    kamera.x = aralikta(kamera.x, Math.max(0, yariG - pay), Math.min(HARITA_GENISLIK, HARITA_GENISLIK - yariG + pay));
  }

  if (HARITA_YUKSEKLIK <= yariY * 2) {
    kamera.y = HARITA_YUKSEKLIK / 2;
  } else {
    kamera.y = aralikta(kamera.y, Math.max(0, yariY - pay), Math.min(HARITA_YUKSEKLIK, HARITA_YUKSEKLIK - yariY + pay));
  }
}

export default function DunyaHaritasi({
  durumRef,
  gunIlerlemeRef,
  gunDegistiBildir,
  zamaniBaslat,
  savasTetikle,
  kervanTetikle,
  yerlesimSec,
  orduSec,
  orduyaSaldir,
  kampSec,
  komutModuDegistir,
  yakinlastirmaBildir,
}) {
  const tuvalRef = useRef(null);
  const ipucuRef = useRef(null);

  useEffect(() => {
    const tuval = tuvalRef.current;
    if (!tuval) return;
    const ctx = tuval.getContext('2d');

    let ekranGenislik = window.innerWidth;
    let ekranYukseklik = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function boyutlandir() {
      ekranGenislik = window.innerWidth;
      ekranYukseklik = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      tuval.width = Math.round(ekranGenislik * dpr);
      tuval.height = Math.round(ekranYukseklik * dpr);
      tuval.style.width = `${ekranGenislik}px`;
      tuval.style.height = `${ekranYukseklik}px`;
      kamerayiSinirla(durumRef.current.kamera, ekranGenislik, ekranYukseklik);
    }

    boyutlandir();
    window.addEventListener('resize', boyutlandir);

    const basiliTuslar = new Set();
    let suruklemeAktif = false;
    let suruklemeMesafesi = 0;
    let sonFareX = 0;
    let sonFareY = 0;
    let sonBildirilenYuzde = Math.round(durumRef.current.kamera.olcek * 100);
    let oncekiYakinlikDurumu = null;

    function orduyaEmirVer(
      hedefX,
      hedefY,
      hedefYerlesimId = null,
      takipEdilenOrduId = null,
      saldiriHedefiYerlesimId = null
    ) {
      const durum = durumRef.current;
      const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
      if (!oyuncuOrdusu) return;

      const guvenliHedef = enYakinKaraNoktasiBul(durum.harita, hedefX, hedefY);
      const rota = karaYoluBul(
        durum.harita,
        { x: oyuncuOrdusu.x, y: oyuncuOrdusu.y },
        guvenliHedef
      );
      oyuncuOrdusu.rotaNoktalari = rota;
      oyuncuOrdusu.hedefNokta = rota[rota.length - 1] || guvenliHedef;
      oyuncuOrdusu.hedefYerlesimId = hedefYerlesimId;
      oyuncuOrdusu.takipEdilenOrduId = takipEdilenOrduId;
      oyuncuOrdusu.saldiriHedefiOrduId = takipEdilenOrduId;
      oyuncuOrdusu.takipSayaci = 0.18;
      oyuncuOrdusu.saldiriHedefiYerlesimId = saldiriHedefiYerlesimId;
      if (takipEdilenOrduId) {
        oyuncuOrdusu.dokunulmazlikSuresi = 0;
      }

      durum.hedefEfekti = {
        x: oyuncuOrdusu.hedefNokta.x,
        y: oyuncuOrdusu.hedefNokta.y,
        sure: 0.65,
        kalan: 0.65,
      };
      orduHareketSesiCal();
    }

    function fareAsagi(e) {
      if (e.button === 0 || e.button === 1) {
        suruklemeAktif = true;
        suruklemeMesafesi = 0;
        sonFareX = e.clientX;
        sonFareY = e.clientY;
        if (e.button === 1) e.preventDefault();
      }
    }

    function fareHareket(e) {
      const durum = durumRef.current;
      if (suruklemeAktif) {
        const dx = e.clientX - sonFareX;
        const dy = e.clientY - sonFareY;
        sonFareX = e.clientX;
        sonFareY = e.clientY;
        suruklemeMesafesi += Math.hypot(dx, dy);

        durum.kamera.x -= dx / durum.kamera.olcek;
        durum.kamera.y -= dy / durum.kamera.olcek;
        kamerayiSinirla(durum.kamera, ekranGenislik, ekranYukseklik);
        tuval.style.cursor = 'grabbing';
        return;
      }

      const dunya = ekranToDunya(
        e.clientX,
        e.clientY,
        ekranGenislik,
        ekranYukseklik,
        durum.kamera
      );
      const uzerindekiDusmanOrdu = dusmanOrdusuBul(durum.ordular, dunya.x, dunya.y);
      const uzerindekiYer = yerlesimBul(durum.harita.yerlesimler, dunya.x, dunya.y);
      const bolgeYer = uzerindekiYer || bolgeSahibiBul(durum.harita, dunya.x, dunya.y);
      const uzerindekiOrdu = oyuncuOrdusuBul(durum.ordular, dunya.x, dunya.y);
      durum.uzerindekiYerlesimId = uzerindekiYer ? uzerindekiYer.id : null;
      durum.uzerindekiOrduId = uzerindekiDusmanOrdu ? uzerindekiDusmanOrdu.id : null;

      // DOM tabanlı keskin hover ipucu (re-render tetiklemez)
      const ipucuEl = ipucuRef.current;
      if (ipucuEl) {
        if (uzerindekiDusmanOrdu) {
          const k = KRALLIK_HARITASI[uzerindekiDusmanOrdu.krallikId];
          const statu =
            uzerindekiDusmanOrdu.krallikId === 'kara_ordu'
              ? 'İstilacı'
              : durum.diplomasiDurumu?.[uzerindekiDusmanOrdu.krallikId]?.statu || 'Tarafsız';
          ipucuEl.textContent = `Ordu: ${uzerindekiDusmanOrdu.ad} (${uzerindekiDusmanOrdu.askerSayisi} Asker • ${
            k?.ad || ''
          } • ${statu}) — Sol Tık: Bilgi/Saldır • Sağ Tık: Yakala`;
          ipucuEl.style.display = 'block';
          const sol = Math.min(ekranGenislik - 320, e.clientX + 14);
          const ust = Math.max(60, e.clientY + 14);
          ipucuEl.style.left = `${sol}px`;
          ipucuEl.style.top = `${ust}px`;
        } else if (bolgeYer) {
          const k = KRALLIK_HARITASI[bolgeYer.krallikId];
          const kralAdi =
            bolgeYer.krallikId === OYUNCU_KRALLIK_ID
              ? durum.oyuncuHukumdar?.tamAd || 'Kral Mehmet'
              : KRAL_KISILIKLERI[bolgeYer.krallikId]?.hukumdarAdi || '';
          const krallikAdi =
            bolgeYer.krallikId === OYUNCU_KRALLIK_ID
              ? durum.oyuncuKrallikAdi || k?.ad || ''
              : k?.ad || '';
          ipucuEl.textContent = `Bölge: ${bolgeYer.ad} | Hakim: ${krallikAdi}${
            kralAdi ? ` (${kralAdi})` : ''
          }`;
          ipucuEl.style.display = 'block';
          const sol = Math.min(ekranGenislik - 280, e.clientX + 14);
          const ust = Math.max(60, e.clientY + 14);
          ipucuEl.style.left = `${sol}px`;
          ipucuEl.style.top = `${ust}px`;
        } else {
          ipucuEl.style.display = 'none';
        }
      }

      if (durum.orduKomutModu) {
        tuval.style.cursor = 'crosshair';
      } else if (uzerindekiOrdu || uzerindekiDusmanOrdu || uzerindekiYer) {
        tuval.style.cursor = 'pointer';
      } else {
        tuval.style.cursor = 'grab';
      }
    }

    function fareYukari(e) {
      if (!suruklemeAktif) return;
      suruklemeAktif = false;
      tuval.style.cursor = durumRef.current.orduKomutModu ? 'crosshair' : 'grab';

      // Sürükleme değilse sol tıklama işlemini yürüt
      if (e.button === 0 && suruklemeMesafesi < 6) {
        const durum = durumRef.current;
        const dunya = ekranToDunya(
          e.clientX,
          e.clientY,
          ekranGenislik,
          ekranYukseklik,
          durum.kamera
        );
        const tiklananOrdu = oyuncuOrdusuBul(durum.ordular, dunya.x, dunya.y);
        const tiklananDusmanOrdu = dusmanOrdusuBul(durum.ordular, dunya.x, dunya.y);
        const tiklananYer = yerlesimBul(durum.harita.yerlesimler, dunya.x, dunya.y);

        if (tiklananOrdu && !durum.orduKomutModu) {
          durum.orduKomutModu = true;
          komutModuDegistir(true);
          return;
        }

        // Düşman ordusu yerleşimin yanında dursa bile öncelikle ordu tıklamasını yakala!
        if (tiklananDusmanOrdu) {
          if (durum.orduKomutModu) {
            durum.orduKomutModu = false;
            komutModuDegistir(false);
            if (orduyaSaldir) {
              orduyaSaldir(tiklananDusmanOrdu);
            } else {
              orduyaEmirVer(
                tiklananDusmanOrdu.x,
                tiklananDusmanOrdu.y,
                null,
                tiklananDusmanOrdu.id,
                null
              );
              if (durum.oyunHizi === 0 && zamaniBaslat) zamaniBaslat();
            }
            return;
          }
          if (orduSec) {
            orduSec(tiklananDusmanOrdu.id);
          }
          return;
        }

        const tiklananKamp = paraliAskerKampiBul(
          durum.harita?.paraliAskerKamplari,
          dunya.x,
          dunya.y
        );
        if (tiklananKamp && kampSec) {
          kampSec(tiklananKamp.id);
          return;
        }

        if (tiklananYer) {
          if (durum.orduKomutModu) {
            orduyaEmirVer(
              tiklananYer.x + (tiklananYer.tur === 'kale' ? 42 : 34),
              tiklananYer.y - 10,
              tiklananYer.id
            );
            durum.orduKomutModu = false;
            komutModuDegistir(false);
            if (durum.oyunHizi === 0 && zamaniBaslat) zamaniBaslat();
          }
          durum.seciliOrduId = null;
          durum.seciliYerlesimId = tiklananYer.id;
          yerlesimSec(tiklananYer.id);
          return;
        }

        if (durum.orduKomutModu) {
          orduyaEmirVer(dunya.x, dunya.y, null, null, null);
          durum.orduKomutModu = false;
          komutModuDegistir(false);
          if (durum.oyunHizi === 0 && zamaniBaslat) zamaniBaslat();
          return;
        }

        // Boş alana sol tık: seçili panelleri kapat
        if (durum.seciliYerlesimId) {
          durum.seciliYerlesimId = null;
          yerlesimSec(null);
        }
        if (durum.seciliOrduId && orduSec) {
          durum.seciliOrduId = null;
          orduSec(null);
        }
      }
    }

    function fareDisari() {
      suruklemeAktif = false;
      durumRef.current.uzerindekiYerlesimId = null;
      if (ipucuRef.current) ipucuRef.current.style.display = 'none';
    }

    function sagTik(e) {
      e.preventDefault();
      const durum = durumRef.current;
      const dunya = ekranToDunya(
        e.clientX,
        e.clientY,
        ekranGenislik,
        ekranYukseklik,
        durum.kamera
      );
      const tiklananDusmanOrdu = dusmanOrdusuBul(durum.ordular, dunya.x, dunya.y);
      const tiklananYer = yerlesimBul(durum.harita.yerlesimler, dunya.x, dunya.y);
      if (tiklananDusmanOrdu) {
        const dipStatu =
          tiklananDusmanOrdu.krallikId === 'kara_ordu'
            ? 'Savaşta'
            : durum.diplomasiDurumu?.[tiklananDusmanOrdu.krallikId]?.statu || 'Tarafsız';
        const esMi =
          Boolean(durum.hanedanDurumu?.evliMi) &&
          durum.hanedanDurumu.esKrallikId === tiklananDusmanOrdu.krallikId;
        if (
          esMi ||
          dipStatu === 'Müttefik' ||
          dipStatu === 'Saldırmazlık Paktı' ||
          dipStatu === 'Hanedan İttifakı'
        ) {
          // Antlaşmalı bir orduya sağ tıklandığında yanlışlıkla antlaşma bozmak yerine Ordu Panelini aç
          if (orduSec) orduSec(tiklananDusmanOrdu.id);
        } else if (orduyaSaldir) {
          orduyaSaldir(tiklananDusmanOrdu);
        } else {
          orduyaEmirVer(
            tiklananDusmanOrdu.x,
            tiklananDusmanOrdu.y,
            null,
            tiklananDusmanOrdu.id,
            null
          );
          if (durum.oyunHizi === 0 && zamaniBaslat) zamaniBaslat();
        }
      } else if (tiklananYer) {
        orduyaEmirVer(
          tiklananYer.x + (tiklananYer.tur === 'kale' ? 42 : 34),
          tiklananYer.y - 10,
          tiklananYer.id,
          null,
          null
        );
        if (durum.oyunHizi === 0 && zamaniBaslat) zamaniBaslat();
      } else {
        orduyaEmirVer(dunya.x, dunya.y, null, null, null);
        if (durum.oyunHizi === 0 && zamaniBaslat) zamaniBaslat();
      }
      if (durum.orduKomutModu) {
        durum.orduKomutModu = false;
        komutModuDegistir(false);
      }
    }

    function ciftTik(e) {
      e.preventDefault();
      const durum = durumRef.current;
      if (durum.savasAktifMi) return;

      const dunya = ekranToDunya(
        e.clientX,
        e.clientY,
        ekranGenislik,
        ekranYukseklik,
        durum.kamera
      );

      // Oyun duraklatılmışsa otomatik olarak zamanı başlat (1x veya son seçili hız)
      if (durum.oyunHizi === 0 && zamaniBaslat) {
        zamaniBaslat();
      }

      const tiklananDusmanOrdu = dusmanOrdusuBul(durum.ordular, dunya.x, dunya.y);
      const tiklananYer = yerlesimBul(durum.harita.yerlesimler, dunya.x, dunya.y);
      if (tiklananDusmanOrdu && orduyaSaldir) {
        orduyaSaldir(tiklananDusmanOrdu);
      } else if (tiklananDusmanOrdu) {
        orduyaEmirVer(
          tiklananDusmanOrdu.x,
          tiklananDusmanOrdu.y,
          null,
          tiklananDusmanOrdu.id,
          null
        );
      } else if (tiklananYer) {
        orduyaEmirVer(
          tiklananYer.x + (tiklananYer.tur === 'sehir' ? 48 : tiklananYer.tur === 'kale' ? 42 : 34),
          tiklananYer.y - 10,
          tiklananYer.id,
          null,
          null
        );
      } else {
        orduyaEmirVer(dunya.x, dunya.y, null, null, null);
      }

      // Belirgin hedef dalgası (ripple)
      durum.hedefEfekti = {
        x: dunya.x,
        y: dunya.y,
        sure: 0.9,
        kalan: 0.9,
      };
      if (durum.orduKomutModu) {
        durum.orduKomutModu = false;
        komutModuDegistir(false);
      }
    }

    function tekerlek(e) {
      e.preventDefault();
      const durum = durumRef.current;
      const carpan = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      durum.kamera.hedefOlcek = aralikta(
        durum.kamera.hedefOlcek * carpan,
        KAMERA_MIN_OLCEK,
        KAMERA_MAKS_OLCEK
      );
      durum.kamera.odakEkranX = e.clientX;
      durum.kamera.odakEkranY = e.clientY;
    }

    function tusAsagi(e) {
      const etiket = e.target?.tagName?.toLowerCase();
      if (etiket === 'input' || etiket === 'textarea' || etiket === 'select') {
        return;
      }
      const k = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)
      ) {
        basiliTuslar.add(k);
      } else if (k === 'escape' && durumRef.current.orduKomutModu) {
        durumRef.current.orduKomutModu = false;
        komutModuDegistir(false);
      }
    }

    function tusYukari(e) {
      basiliTuslar.delete(e.key.toLowerCase());
    }

    function pencereBulanik() {
      basiliTuslar.clear();
      suruklemeAktif = false;
    }

    tuval.addEventListener('mousedown', fareAsagi);
    window.addEventListener('mousemove', fareHareket);
    window.addEventListener('mouseup', fareYukari);
    tuval.addEventListener('mouseleave', fareDisari);
    tuval.addEventListener('contextmenu', sagTik);
    tuval.addEventListener('dblclick', ciftTik);
    tuval.addEventListener('wheel', tekerlek, { passive: false });
    window.addEventListener('keydown', tusAsagi);
    window.addEventListener('keyup', tusYukari);
    window.addEventListener('blur', pencereBulanik);

    let animasyonId = 0;
    let oncekiZaman = performance.now();

    function kare(simdi) {
      const gercekDt = Math.min(0.05, Math.max(0.001, (simdi - oncekiZaman) / 1000));
      oncekiZaman = simdi;
      const durum = durumRef.current;

      // Akıcı yakınlaştırma (fare imlecinin altındaki dünya noktasını korur)
      const fark = durum.kamera.hedefOlcek - durum.kamera.olcek;
      if (Math.abs(fark) > 0.001) {
        const odakX = durum.kamera.odakEkranX ?? ekranGenislik / 2;
        const odakY = durum.kamera.odakEkranY ?? ekranYukseklik / 2;
        const oncekiDunya = ekranToDunya(odakX, odakY, ekranGenislik, ekranYukseklik, durum.kamera);

        durum.kamera.olcek += fark * Math.min(1, gercekDt * 12);
        const yeniDunya = ekranToDunya(odakX, odakY, ekranGenislik, ekranYukseklik, durum.kamera);
        durum.kamera.x += oncekiDunya.x - yeniDunya.x;
        durum.kamera.y += oncekiDunya.y - yeniDunya.y;
        kamerayiSinirla(durum.kamera, ekranGenislik, ekranYukseklik);

        const yuzde = Math.round(durum.kamera.olcek * 100);
        if (yuzde !== sonBildirilenYuzde) {
          sonBildirilenYuzde = yuzde;
          yakinlastirmaBildir(yuzde);
        }
      }

      // WASD / yön tuşları ile kamera hareketi (oyun duraklatılsa da çalışır)
      let hareketX = 0;
      let hareketY = 0;
      if (basiliTuslar.has('w') || basiliTuslar.has('arrowup')) hareketY -= 1;
      if (basiliTuslar.has('s') || basiliTuslar.has('arrowdown')) hareketY += 1;
      if (basiliTuslar.has('a') || basiliTuslar.has('arrowleft')) hareketX -= 1;
      if (basiliTuslar.has('d') || basiliTuslar.has('arrowright')) hareketX += 1;

      if (hareketX !== 0 || hareketY !== 0) {
        const uzunluk = Math.hypot(hareketX, hareketY);
        const kameraHizi = 520 / durum.kamera.olcek;
        durum.kamera.x += (hareketX / uzunluk) * kameraHizi * gercekDt;
        durum.kamera.y += (hareketY / uzunluk) * kameraHizi * gercekDt;
        kamerayiSinirla(durum.kamera, ekranGenislik, ekranYukseklik);
      }

  // Simülasyonu güncelle
      const {
        gunDegisti,
        tetiklenenKarsilasma,
        karsilasilanKervan,
        otomatikKayitGerekli,
      } = oyunuGuncelle(durum, gercekDt);
      if (tetiklenenKarsilasma) {
        savasTetikle(tetiklenenKarsilasma);
      }
      if (karsilasilanKervan && kervanTetikle) {
        kervanTetikle(karsilasilanKervan);
      }
      let yakinlikDegisti = false;
      if (durum.yonetimYerlesimId || durum.seciliYerlesimId) {
        const takipEdilenYer = durum.harita.yerlesimler.find(
          (y) => y.id === (durum.yonetimYerlesimId || durum.seciliYerlesimId)
        );
        const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
        const yakinMi = orduYerlesimeYakinMi(oyuncuOrdusu, takipEdilenYer);
        if (oncekiYakinlikDurumu !== null && oncekiYakinlikDurumu !== yakinMi) {
          yakinlikDegisti = true;
        }
        oncekiYakinlikDurumu = yakinMi;
      } else {
        oncekiYakinlikDurumu = null;
      }

      if (gunDegisti || yakinlikDegisti) {
        gunDegistiBildir(Boolean(otomatikKayitGerekli));
      }

      // Gün ilerleme çubuğunu React state'i tetiklemeden doğrudan DOM üzerinden güncelle
      if (gunIlerlemeRef.current) {
        const yuzde = Math.min(100, (durum.gunIciSure / GUN_SURESI_SANIYE) * 100);
        gunIlerlemeRef.current.style.width = `${yuzde.toFixed(1)}%`;
      }

      // Sahneyi çiz
      sahneyiCiz(ctx, ekranGenislik, ekranYukseklik, dpr, durum, simdi / 1000);

      animasyonId = requestAnimationFrame(kare);
    }

    animasyonId = requestAnimationFrame(kare);

    return () => {
      cancelAnimationFrame(animasyonId);
      window.removeEventListener('resize', boyutlandir);
      tuval.removeEventListener('mousedown', fareAsagi);
      window.removeEventListener('mousemove', fareHareket);
      window.removeEventListener('mouseup', fareYukari);
      tuval.removeEventListener('mouseleave', fareDisari);
      tuval.removeEventListener('contextmenu', sagTik);
      tuval.removeEventListener('dblclick', ciftTik);
      tuval.removeEventListener('wheel', tekerlek);
      window.removeEventListener('keydown', tusAsagi);
      window.removeEventListener('keyup', tusYukari);
      window.removeEventListener('blur', pencereBulanik);
    };
  }, [durumRef, gunDegistiBildir, gunIlerlemeRef, kampSec, kervanTetikle, komutModuDegistir, orduSec, orduyaSaldir, savasTetikle, yakinlastirmaBildir, yerlesimSec, zamaniBaslat]);

  return (
    <>
      <canvas
        ref={tuvalRef}
        className="fixed inset-0 block h-screen w-screen touch-none"
        style={{ cursor: 'grab' }}
        aria-label="Sancak ve Çelik 2D Orta Çağ Strateji Haritası"
      />
      <div
        ref={ipucuRef}
        className="pointer-events-none fixed z-30 hidden rounded-md border border-[#d99b26]/70 bg-[#1c1612]/90 px-2.5 py-1 text-[11px] font-semibold text-[#fff9eb] shadow-lg backdrop-blur-[2px]"
      />
    </>
  );
}
