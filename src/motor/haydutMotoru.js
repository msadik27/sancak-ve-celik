import { OYUNCU_KRALLIK_ID } from '../sabitler/krallikVerileri.js';
import { birlikToplamiHesapla } from '../veri/birlikVerileri.js';
import {
  HAYDUT_ETKI_MESAFESI,
  HAYDUT_TEMIZLEME_ONUR_ODULU,
  kisilikVerisiAl,
  onurDegistir,
} from '../veri/kisilikVerileri.js';
import { anaKitadaMi } from './haritaUretici.js';

let haydutSayaci = 1;
export const MAKS_HAYDUT_KAMPI = 6;
export const HAYDUT_TEMAS_MESAFESI = 30;

const KAMP_ADLARI = [
  'Kızıl Çalı Kampı',
  'Kara Mağara Sığınağı',
  'Kurt Deresi İni',
  'Gölge Orman Kampı',
  'Taşlı Geçit Çetesi',
  'Sisli Tepe Haydutları',
  'Bozkurt Çukuru',
  'Demir Vadi Eşkıyaları',
];

export function haydutKampiUret(harita, mevcutKamplar = []) {
  const yerlesimler = harita?.yerlesimler || [];
  const ormanlar = harita?.ormanlar || [];
  const daglar = harita?.daglar || [];
  const kaynaklar = [...ormanlar, ...daglar];
  if (kaynaklar.length === 0) return null;

  for (let deneme = 0; deneme < 60; deneme++) {
    const baz = kaynaklar[Math.floor(Math.random() * kaynaklar.length)];
    const x = Math.round(baz.x + (Math.random() - 0.5) * 44);
    const y = Math.round(baz.y + (Math.random() - 0.5) * 44);
    if (!anaKitadaMi(harita, x, y)) continue;
    if (yerlesimler.some((yer) => Math.hypot(yer.x - x, yer.y - y) < 88)) continue;
    if (mevcutKamplar.some((k) => Math.hypot(k.x - x, k.y - y) < 220)) continue;

    return {
      id: `hyt_${Date.now()}_${haydutSayaci++}`,
      ad: KAMP_ADLARI[Math.floor(Math.random() * KAMP_ADLARI.length)],
      x,
      y,
      askerSayisi: 18 + Math.floor(Math.random() * 18),
      ganimet: 60 + Math.floor(Math.random() * 55),
    };
  }
  return null;
}

export function baslangicHaydutKamplariOlustur(harita) {
  const kamplar = [];
  for (let i = 0; i < 3; i++) {
    const k = haydutKampiUret(harita, kamplar);
    if (k) kamplar.push(k);
  }
  return kamplar;
}

/**
 * Bir köyün yakınında aktif haydut kampı varsa vergi cezası uygulanır.
 */
export function koyHaydutEtkisindeMi(yerlesim, haydutKamplari) {
  if (!yerlesim || yerlesim.tur !== 'koy' || !Array.isArray(haydutKamplari)) {
    return false;
  }
  return haydutKamplari.some(
    (k) => Math.hypot(k.x - yerlesim.x, k.y - yerlesim.y) <= HAYDUT_ETKI_MESAFESI
  );
}

export function haydutKampiTemizle(durum, kamp, ordu, bildirimEkle) {
  const idx = (durum.haydutKamplari || []).findIndex((k) => k.id === kamp.id);
  if (idx !== -1) durum.haydutKamplari.splice(idx, 1);

  const kisilik = kisilikVerisiAl(durum.oyuncuKisilik);
  const ganimet = Math.round(kamp.ganimet * kisilik.yagmaCarpani);
  durum.kaynaklar.altin += ganimet;
  onurDegistir(durum, HAYDUT_TEMIZLEME_ONUR_ODULU);

  // Hafif çatışma kaybı (küçük ve adil)
  if (ordu && ordu.birlikler) {
    const kayip = Math.min(4, Math.max(1, Math.round(kamp.askerSayisi * 0.14)));
    const onceP = ordu.birlikler.piyade || 0;
    ordu.birlikler.piyade = Math.max(1, onceP - kayip);
    ordu.askerSayisi = birlikToplamiHesapla(ordu.birlikler);
  }

  // Çevredeki oyuncu köylerine sadakat bonusu (+10%)
  for (const yer of durum.harita?.yerlesimler || []) {
    if (
      yer.krallikId === OYUNCU_KRALLIK_ID &&
      Math.hypot(yer.x - kamp.x, yer.y - kamp.y) <= HAYDUT_ETKI_MESAFESI + 60
    ) {
      yer.sadakat = Math.min(100, (yer.sadakat ?? 100) + 10);
    }
  }

  if (bildirimEkle) {
    bildirimEkle(
      durum,
      'egitim',
      'Haydut Kampı Temizlendi!',
      `${kamp.ad} dağıtıldı (+${ganimet} Altın, +${HAYDUT_TEMIZLEME_ONUR_ODULU} Onur, çevre köylerde +%10 sadakat).`
    );
  }
  return { ganimet, onurKazanci: HAYDUT_TEMIZLEME_ONUR_ODULU };
}

export function haydutKamplariniGuncelle(durum, bildirimEkle) {
  if (!Array.isArray(durum.haydutKamplari)) {
    durum.haydutKamplari = baslangicHaydutKamplariOlustur(durum.harita);
  }

  const oyuncuOrdusu = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  if (!oyuncuOrdusu || oyuncuOrdusu.askerSayisi <= 0) return;

  for (let i = durum.haydutKamplari.length - 1; i >= 0; i--) {
    const kamp = durum.haydutKamplari[i];
    if (Math.hypot(oyuncuOrdusu.x - kamp.x, oyuncuOrdusu.y - kamp.y) <= HAYDUT_TEMAS_MESAFESI) {
      haydutKampiTemizle(durum, kamp, oyuncuOrdusu, bildirimEkle);
    }
  }
}

export function haydutGunlukUretimi(durum) {
  if (!Array.isArray(durum.haydutKamplari)) {
    durum.haydutKamplari = baslangicHaydutKamplariOlustur(durum.harita);
  }
  if (durum.haydutKamplari.length >= MAKS_HAYDUT_KAMPI) return;
  if (durum.toplamGun % 6 === 0) {
    const yeni = haydutKampiUret(durum.harita, durum.haydutKamplari);
    if (yeni) durum.haydutKamplari.push(yeni);
  }
}
