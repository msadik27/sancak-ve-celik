import {
  DENIZ_SEVIYESI,
  HARITA_GENISLIK,
  HARITA_YUKSEKLIK,
  IZGARA_BOYUTU,
  IZGARA_SATIR,
  IZGARA_SUTUN,
  KRALLIK_HARITASI,
  KRALLIK_TANIMLARI,
  tarihBilgisiAl,
} from '../sabitler/krallikVerileri.js';
import { canvasArmaCiz } from '../veri/armaCizici.js';
import { HAYDUT_ETKI_MESAFESI } from '../veri/kisilikVerileri.js';
import { KRAL_KISILIKLERI } from '../veri/kralKisilikleri.js';

function hizliKarma(x, y, tohum) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(tohum, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function yumusakRenk(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return Math.round(a + (b - a) * k);
}

function yuvarlakDikdortgen(ctx, x, y, genislik, yukseklik, yaricap) {
  const r = Math.min(yaricap, genislik / 2, yukseklik / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + genislik, y, x + genislik, y + yukseklik, r);
  ctx.arcTo(x + genislik, y + yukseklik, x, y + yukseklik, r);
  ctx.arcTo(x, y + yukseklik, x, y, r);
  ctx.arcTo(x, y, x + genislik, y, r);
  ctx.closePath();
}

function yumusakGecis(alt, ust, x) {
  const t = Math.max(0, Math.min(1, (x - alt) / (ust - alt)));
  return t * t * (3 - 2 * t);
}

function hextenRgb(hex) {
  const temiz = (hex || '#5c4632').replace('#', '');
  const deger = parseInt(temiz, 16);
  return {
    r: (deger >> 16) & 255,
    g: (deger >> 8) & 255,
    b: deger & 255,
  };
}

function pusulaGuluCiz(ctx, cx, cy, yaricap) {
  ctx.save();
  ctx.translate(cx, cy);

  // Parşömen madalyon zemini
  ctx.beginPath();
  ctx.arc(0, 0, yaricap * 1.48, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(244, 236, 217, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 55, 39, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Derece halkaları
  ctx.beginPath();
  ctx.arc(0, 0, yaricap * 1.12, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(84, 66, 48, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, yaricap * 0.94, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(84, 66, 48, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Küçük derece çentikleri
  for (let i = 0; i < 16; i++) {
    const aci = (i * Math.PI) / 8;
    const ic = i % 2 === 0 ? yaricap * 0.94 : yaricap * 1.01;
    ctx.beginPath();
    ctx.moveTo(Math.cos(aci) * ic, Math.sin(aci) * ic);
    ctx.lineTo(Math.cos(aci) * yaricap * 1.12, Math.sin(aci) * yaricap * 1.12);
    ctx.strokeStyle = 'rgba(72, 56, 40, 0.42)';
    ctx.lineWidth = i % 4 === 0 ? 1.4 : 0.9;
    ctx.stroke();
  }

  // Ara yön yıldız kolları (KD, GD, GB, KB)
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(Math.PI / 4 + (i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -yaricap * 0.78);
    ctx.lineTo(yaricap * 0.12, 0);
    ctx.lineTo(0, -yaricap * 0.12);
    ctx.closePath();
    ctx.fillStyle = 'rgba(138, 111, 78, 0.55)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -yaricap * 0.78);
    ctx.lineTo(-yaricap * 0.12, 0);
    ctx.lineTo(0, -yaricap * 0.12);
    ctx.closePath();
    ctx.fillStyle = 'rgba(248, 241, 224, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 56, 40, 0.58)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  // Ana yön yıldız kolları (K, D, G, B)
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -yaricap * 1.08);
    ctx.lineTo(yaricap * 0.18, 0);
    ctx.lineTo(0, -yaricap * 0.18);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? '#9e2a2b' : '#4a3a2a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43, 33, 24, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -yaricap * 1.08);
    ctx.lineTo(-yaricap * 0.18, 0);
    ctx.lineTo(0, -yaricap * 0.18);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? '#e6c267' : '#f4ecd9';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Merkez rozet
  ctx.beginPath();
  ctx.arc(0, 0, yaricap * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#c89b3c';
  ctx.fill();
  ctx.strokeStyle = '#3b2e22';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Kardinal harfler (K, G, D, B)
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7f1d1d';
  ctx.fillText('K', 0, -yaricap * 1.3);
  ctx.fillStyle = 'rgba(59, 46, 34, 0.85)';
  ctx.fillText('G', 0, yaricap * 1.31);
  ctx.fillText('D', yaricap * 1.3, 1);
  ctx.fillText('B', -yaricap * 1.3, 1);

  ctx.restore();
}

function dagCiz(ctx, dag) {
  const s = 14.5 * dag.olcek;
  const enlem = dag.y / HARITA_YUKSEKLIK;
  const karOrani = enlem < 0.34 ? 0.56 : enlem < 0.65 ? 0.42 : 0.28;
  ctx.save();
  ctx.translate(dag.x, dag.y);

  // Taban gölgesi
  ctx.beginPath();
  ctx.ellipse(2, s * 0.36, s * 1.32, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(48, 42, 34, 0.14)';
  ctx.fill();

  const zirveY = -s * 1.16;
  const solX = -s * 1.18;
  const sagX = s * 1.22;

  // Arka destek zirve
  if (dag.varyant >= 1) {
    const arkaTepeX = -s * 0.66;
    const arkaTepeY = -s * 0.78;
    ctx.beginPath();
    ctx.moveTo(-s * 1.62, s * 0.28);
    ctx.lineTo(arkaTepeX, arkaTepeY);
    ctx.lineTo(s * 0.18, s * 0.28);
    ctx.closePath();
    ctx.fillStyle = enlem < 0.35 ? '#b7c0c4' : '#c0b6a6';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(arkaTepeX, arkaTepeY);
    ctx.lineTo(-s * 0.52, s * 0.28);
    ctx.lineTo(s * 0.18, s * 0.28);
    ctx.closePath();
    ctx.fillStyle = 'rgba(62, 58, 56, 0.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 1.62, s * 0.28);
    ctx.lineTo(arkaTepeX, arkaTepeY);
    ctx.lineTo(s * 0.18, s * 0.28);
    ctx.strokeStyle = 'rgba(68, 58, 48, 0.68)';
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }

  // Küçük sağ yan zirve (varyant 2)
  if (dag.varyant === 2) {
    ctx.beginPath();
    ctx.moveTo(s * 0.15, s * 0.32);
    ctx.lineTo(s * 0.88, -s * 0.58);
    ctx.lineTo(s * 1.62, s * 0.32);
    ctx.closePath();
    ctx.fillStyle = enlem < 0.35 ? '#acb6ba' : '#b7ab99';
    ctx.fill();
    ctx.strokeStyle = 'rgba(68, 58, 48, 0.6)';
    ctx.lineWidth = 0.95;
    ctx.stroke();
  }

  // Ana dağ gövdesi - aydınlık sol yamaç
  ctx.beginPath();
  ctx.moveTo(solX, s * 0.36);
  ctx.lineTo(0, zirveY);
  ctx.lineTo(sagX, s * 0.36);
  ctx.closePath();
  ctx.fillStyle = enlem < 0.34 ? '#bcc6ca' : enlem > 0.68 ? '#c7b08e' : '#c2b9a7';
  ctx.fill();

  // Sağ yamaç gölge taraması
  ctx.beginPath();
  ctx.moveTo(0, zirveY);
  ctx.lineTo(s * 0.16, s * 0.36);
  ctx.lineTo(sagX, s * 0.36);
  ctx.closePath();
  ctx.fillStyle = 'rgba(54, 50, 48, 0.34)';
  ctx.fill();

  // Kar tepesi
  const karY = zirveY + (s * 0.36 - zirveY) * karOrani;
  const karGenislik = s * (0.28 + karOrani * 0.38);
  ctx.beginPath();
  ctx.moveTo(-karGenislik, karY);
  ctx.lineTo(0, zirveY);
  ctx.lineTo(karGenislik, karY);
  ctx.lineTo(karGenislik * 0.36, karY - s * 0.08);
  ctx.lineTo(s * 0.04, karY + s * 0.08);
  ctx.lineTo(-karGenislik * 0.32, karY - s * 0.06);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  // Kar tepesinin sağ yarısına hafif buz gölgesi
  ctx.beginPath();
  ctx.moveTo(0, zirveY);
  ctx.lineTo(karGenislik, karY);
  ctx.lineTo(karGenislik * 0.36, karY - s * 0.08);
  ctx.lineTo(s * 0.04, karY + s * 0.08);
  ctx.closePath();
  ctx.fillStyle = 'rgba(182, 200, 214, 0.45)';
  ctx.fill();

  // Mürekkep sırt çizgisi
  ctx.beginPath();
  ctx.moveTo(solX, s * 0.36);
  ctx.lineTo(0, zirveY);
  ctx.lineTo(sagX, s * 0.36);
  ctx.strokeStyle = 'rgba(62, 50, 38, 0.82)';
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // İç sırt hattı
  ctx.beginPath();
  ctx.moveTo(0, zirveY);
  ctx.lineTo(s * 0.14, s * 0.28);
  ctx.strokeStyle = 'rgba(62, 50, 38, 0.44)';
  ctx.lineWidth = 0.95;
  ctx.stroke();

  ctx.restore();
}

function camAgaciCiz(ctx, ax, ay, r, renk, golgeRenk) {
  // Taban gölgesi
  ctx.beginPath();
  ctx.ellipse(ax + 1.4, ay + r * 0.95, r * 0.72, r * 0.26, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(38, 48, 36, 0.18)';
  ctx.fill();

  // Gövde
  ctx.fillStyle = '#4e3b2b';
  ctx.fillRect(ax - 1.1, ay + r * 0.55, 2.2, r * 0.45);

  // Alt çam katı
  ctx.beginPath();
  ctx.moveTo(ax - r * 0.82, ay + r * 0.6);
  ctx.lineTo(ax, ay - r * 0.35);
  ctx.lineTo(ax + r * 0.82, ay + r * 0.6);
  ctx.closePath();
  ctx.fillStyle = golgeRenk;
  ctx.fill();
  ctx.strokeStyle = 'rgba(36, 54, 38, 0.65)';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Üst çam katı
  ctx.beginPath();
  ctx.moveTo(ax - r * 0.62, ay + r * 0.08);
  ctx.lineTo(ax, ay - r * 0.95);
  ctx.lineTo(ax + r * 0.62, ay + r * 0.08);
  ctx.closePath();
  ctx.fillStyle = renk;
  ctx.fill();
  ctx.stroke();
}

function ormanCiz(ctx, orman, mevsim = 'Bahar') {
  const s = 8.4 * orman.olcek;
  const enlem = orman.y / HARITA_YUKSEKLIK;
  const camMi = enlem < 0.36 || orman.varyant === 2;
  ctx.save();
  ctx.translate(orman.x, orman.y);

  const agacKonumlari =
    orman.varyant === 0
      ? [
          [-s * 0.95, s * 0.14, 0.9],
          [s * 0.88, s * 0.18, 0.88],
          [0, -s * 0.34, 1.05],
        ]
      : orman.varyant === 1
      ? [
          [-s * 0.78, -s * 0.14, 0.92],
          [s * 0.78, -s * 0.08, 0.92],
          [-s * 0.06, s * 0.42, 0.98],
        ]
      : [
          [-s * 0.98, s * 0.2, 0.82],
          [0, -s * 0.38, 1.02],
          [s * 0.96, s * 0.16, 0.86],
          [s * 0.1, s * 0.4, 0.84],
        ];

  for (let i = 0; i < agacKonumlari.length; i++) {
    const [ax, ay, olcek] = agacKonumlari[i];
    const r = s * 0.72 * olcek;
    if (camMi) {
      const camUst =
        mevsim === 'Kış'
          ? enlem < 0.68
            ? '#cbd5e1'
            : '#6f8f78'
          : mevsim === 'Sonbahar'
          ? i % 2 === 0
            ? '#5c7c4f'
            : '#7a7f46'
          : i % 2 === 0
          ? '#4c7c53'
          : '#5e8e62';
      const camAlt =
        mevsim === 'Kış'
          ? enlem < 0.68
            ? '#94a3b8'
            : '#4a6b54'
          : i % 2 === 0
          ? '#3a6242'
          : '#49734f';
      camAgaciCiz(ctx, ax, ay, r * 1.08, camUst, camAlt);
      continue;
    }

    // Gölge
    ctx.beginPath();
    ctx.ellipse(ax + 1.6, ay + r * 0.82, r * 0.88, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(42, 54, 34, 0.18)';
    ctx.fill();

    // Gövde
    ctx.beginPath();
    ctx.moveTo(ax, ay + r * 0.82);
    ctx.lineTo(ax, ay + r * 0.15);
    ctx.strokeStyle = '#533e2b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Yaprak tacı (biyom ve mevsime göre dinamik renk)
    const dolgu =
      mevsim === 'Sonbahar'
        ? i % 3 === 0
          ? '#c2652a'
          : i % 3 === 1
          ? '#d68c32'
          : '#a34a24'
        : mevsim === 'Kış'
        ? enlem < 0.65
          ? '#e2e8f0'
          : '#8c998d'
        : enlem > 0.68
        ? i % 2 === 0
          ? '#75914b'
          : '#8ca159'
        : olcek > 0.95
        ? '#4e7d49'
        : i % 2 === 0
        ? '#659458'
        : '#7da96a';

    ctx.beginPath();
    ctx.arc(ax, ay - r * 0.1, r, 0, Math.PI * 2);
    ctx.fillStyle = dolgu;
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 62, 36, 0.72)';
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Sol üst hafif güneş vurgusu
    ctx.beginPath();
    ctx.arc(ax - r * 0.28, ay - r * 0.32, r * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(218, 236, 188, 0.34)';
    ctx.fill();
  }

  ctx.restore();
}

function kopruCiz(ctx, kopru) {
  ctx.save();
  ctx.translate(kopru.x, kopru.y);
  ctx.rotate(kopru.aci);

  // Su üstü köprü gölgesi
  ctx.fillStyle = 'rgba(34, 56, 70, 0.34)';
  ctx.fillRect(-10, -4.5, 20, 12);

  // Kemerli taş döşeme
  ctx.fillStyle = '#ddd2bc';
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-10.5, -5.5, 21, 11);
  ctx.strokeRect(-10.5, -5.5, 21, 11);

  // İnce taş derz çizgileri
  ctx.strokeStyle = 'rgba(74, 59, 44, 0.45)';
  ctx.lineWidth = 0.8;
  for (const dx of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(dx, -5);
    ctx.lineTo(dx, 5);
    ctx.stroke();
  }

  // İki yanda kalın taş korkuluk duvarı ve başlıkları
  ctx.fillStyle = '#c4b69b';
  ctx.strokeStyle = '#3f3224';
  ctx.lineWidth = 1.0;
  ctx.fillRect(-11, -7.2, 22, 2.6);
  ctx.strokeRect(-11, -7.2, 22, 2.6);
  ctx.fillRect(-11, 4.6, 22, 2.6);
  ctx.strokeRect(-11, 4.6, 22, 2.6);

  ctx.restore();
}

function sinirKenarlariniCiz(ctx, harita, hucreBoyutu, sahipIzgarasi, sutun, satir, krallikIndeksiListesi) {
  const anahtarYap = (x, y) => `${x},${y}`;

  for (let kIdx = 0; kIdx < krallikIndeksiListesi.length; kIdx++) {
    const krallik = KRALLIK_HARITASI[krallikIndeksiListesi[kIdx]];
    if (!krallik) continue;
    const hedefId = kIdx + 1;

    // Kenarları topla (yalnızca kara üzerindeki krallık veya sahipsiz sınırları)
    const baslangicHaritasi = new Map();
    const kenarlar = [];

    function kenarEkle(x1, y1, x2, y2) {
      const kenar = { x1, y1, x2, y2, kullanildi: false };
      kenarlar.push(kenar);
      const a = anahtarYap(x1, y1);
      if (!baslangicHaritasi.has(a)) baslangicHaritasi.set(a, []);
      baslangicHaritasi.get(a).push(kenar);
    }

    function karaHucreMi(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= sutun || cy >= satir) return false;
      return sahipIzgarasi[cy * sutun + cx] !== 0;
    }

    for (let cy = 0; cy < satir; cy++) {
      for (let cx = 0; cx < sutun; cx++) {
        if (sahipIzgarasi[cy * sutun + cx] !== hedefId) continue;
        // Üst
        if (cy > 0 && sahipIzgarasi[(cy - 1) * sutun + cx] !== hedefId && karaHucreMi(cx, cy - 1)) {
          kenarEkle(cx, cy, cx + 1, cy);
        }
        // Sağ
        if (cx < sutun - 1 && sahipIzgarasi[cy * sutun + cx + 1] !== hedefId && karaHucreMi(cx + 1, cy)) {
          kenarEkle(cx + 1, cy, cx + 1, cy + 1);
        }
        // Alt
        if (cy < satir - 1 && sahipIzgarasi[(cy + 1) * sutun + cx] !== hedefId && karaHucreMi(cx, cy + 1)) {
          kenarEkle(cx + 1, cy + 1, cx, cy + 1);
        }
        // Sol
        if (cx > 0 && sahipIzgarasi[cy * sutun + cx - 1] !== hedefId && karaHucreMi(cx - 1, cy)) {
          kenarEkle(cx, cy + 1, cx, cy);
        }
      }
    }

    if (kenarlar.length === 0) continue;

    ctx.save();
    ctx.beginPath();

    for (const ilk of kenarlar) {
      if (ilk.kullanildi) continue;
      ilk.kullanildi = true;
      const zincir = [
        { x: ilk.x1 * hucreBoyutu, y: ilk.y1 * hucreBoyutu },
        { x: ilk.x2 * hucreBoyutu, y: ilk.y2 * hucreBoyutu },
      ];
      let curKey = anahtarYap(ilk.x2, ilk.y2);

      while (true) {
        const adaylar = baslangicHaritasi.get(curKey);
        if (!adaylar) break;
        const sonraki = adaylar.find((e) => !e.kullanildi);
        if (!sonraki) break;
        sonraki.kullanildi = true;
        zincir.push({ x: sonraki.x2 * hucreBoyutu, y: sonraki.y2 * hucreBoyutu });
        curKey = anahtarYap(sonraki.x2, sonraki.y2);
      }

      if (zincir.length < 2) continue;

      // Hafif Chaikin yumuşatması (köşeli ızgarayı organik sınıra dönüştürür)
      let yumusak = zincir;
      if (zincir.length >= 4) {
        const yeni = [zincir[0]];
        for (let i = 0; i < zincir.length - 1; i++) {
          const p0 = zincir[i];
          const p1 = zincir[i + 1];
          yeni.push({ x: p0.x * 0.72 + p1.x * 0.28, y: p0.y * 0.72 + p1.y * 0.28 });
          yeni.push({ x: p0.x * 0.28 + p1.x * 0.72, y: p0.y * 0.28 + p1.y * 0.72 });
        }
        yeni.push(zincir[zincir.length - 1]);
        yumusak = yeni;
      }

      ctx.moveTo(yumusak[0].x, yumusak[0].y);
      for (let i = 1; i < yumusak.length; i++) {
        ctx.lineTo(yumusak[i].x, yumusak[i].y);
      }
    }

    // Çift katmanlı belirgin sınır: dış koyu hat + iç canlı krallık rengi kesikli sınır
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(32, 24, 18, 0.56)';
    ctx.lineWidth = 5.4;
    ctx.globalAlpha = 0.78;
    ctx.stroke();

    ctx.setLineDash([10, 6]);
    ctx.strokeStyle = krallik.renk || krallik.koyuRenk;
    ctx.lineWidth = 3.1;
    ctx.globalAlpha = 0.96;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

/**
 * Verilen dünya koordinatının hangi yerleşimin/krallığın etki alanında olduğunu
 * Saf Voronoi (mesafe sınırı olmadan en yakın yerleşim) mantığıyla döndürür.
 */
export function bolgeSahibiBul(harita, dunyaX, dunyaY) {
  if (!harita) return null;
  const ix = Math.floor(dunyaX / IZGARA_BOYUTU);
  const iy = Math.floor(dunyaY / IZGARA_BOYUTU);
  if (ix < 0 || iy < 0 || ix >= IZGARA_SUTUN || iy >= IZGARA_SATIR) return null;
  if (harita.yukseklikIzgarasi[iy * IZGARA_SUTUN + ix] < DENIZ_SEVIYESI) return null;

  let enYakinYerlesim = null;
  let enKisaMesafe = Infinity;
  for (const yer of harita.yerlesimler || []) {
    const d = Math.hypot(dunyaX - yer.x, dunyaY - yer.y);
    if (d < enKisaMesafe) {
      enKisaMesafe = d;
      enYakinYerlesim = yer;
    }
  }
  return enYakinYerlesim;
}

function krallikBolgeleriniCiz(ctx, harita) {
  const hucreBoyutu = 10;
  const sutun = Math.floor(HARITA_GENISLIK / hucreBoyutu); // 320
  const satir = Math.floor(HARITA_YUKSEKLIK / hucreBoyutu); // 220
  const toplam = sutun * satir;

  const krallikIdListesi = KRALLIK_TANIMLARI.map((k) => k.id);
  if (harita.yerlesimler?.some((y) => y.krallikId === 'kara_ordu')) {
    krallikIdListesi.push('kara_ordu');
  }
  const idToNum = new Map();
  krallikIdListesi.forEach((id, i) => idToNum.set(id, i + 1));

  // Saf Voronoi: maksimum yarıçap/mesafe sınırı olmadan her kara hücresi en yakın yerleşimin krallığına atanır
  const hamSahip = new Uint8Array(toplam);

  for (let cy = 0; cy < satir; cy++) {
    const wy = cy * hucreBoyutu + hucreBoyutu * 0.5;
    const iy = Math.min(IZGARA_SATIR - 1, Math.floor(wy / IZGARA_BOYUTU));

    for (let cx = 0; cx < sutun; cx++) {
      const wx = cx * hucreBoyutu + hucreBoyutu * 0.5;
      const ix = Math.min(IZGARA_SUTUN - 1, Math.floor(wx / IZGARA_BOYUTU));
      // Kıyı yarımadaları ve köşeler dahil tüm kara hücrelerini kapsa (hafif kıyı taşmasıyla beyaz kenar kalmasın)
      const h = harita.yukseklikIzgarasi[iy * IZGARA_SUTUN + ix];
      if (h < DENIZ_SEVIYESI - 0.006 && harita.anaKitaMaskesi[iy * IZGARA_SUTUN + ix] !== 1) {
        continue;
      }

      let enYakinYerlesim = null;
      let enKisaMesafe = Infinity;
      for (const yer of harita.yerlesimler) {
        const d = Math.hypot(wx - yer.x, wy - yer.y);
        if (d < enKisaMesafe) {
          enKisaMesafe = d;
          enYakinYerlesim = yer;
        }
      }
      if (enYakinYerlesim) {
        hamSahip[cy * sutun + cx] = idToNum.get(enYakinYerlesim.krallikId) || 0;
      }
    }
  }

  // Tek geçiş çoğunluk yumuşatması (deniz hücrelerini karaya taşırmadan yalnızca kara hücrelerinde)
  const sahipIzgarasi = new Uint8Array(hamSahip);
  const sayac = new Uint8Array(krallikIdListesi.length + 1);
  for (let cy = 1; cy < satir - 1; cy++) {
    for (let cx = 1; cx < sutun - 1; cx++) {
      const idx = cy * sutun + cx;
      if (hamSahip[idx] === 0) continue;
      sayac.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const komsu = hamSahip[(cy + dy) * sutun + (cx + dx)];
          if (komsu > 0) sayac[komsu]++;
        }
      }
      let enCok = hamSahip[idx];
      let enBuyuk = sayac[enCok];
      for (let k = 1; k <= krallikIdListesi.length; k++) {
        if (sayac[k] > enBuyuk) {
          enBuyuk = sayac[k];
          enCok = k;
        }
      }
      sahipIzgarasi[idx] = enCok;
    }
  }

  // Deniz piksellerinin üzerine renk taşmaması için arazi yüksekliği maskeli piksel boyaması
  const bolgeG = 640;
  const bolgeY = 440;
  const bolgeTuval = document.createElement('canvas');
  bolgeTuval.width = bolgeG;
  bolgeTuval.height = bolgeY;
  const bctx = bolgeTuval.getContext('2d');
  const goruntu = bctx.createImageData(bolgeG, bolgeY);
  const veri = goruntu.data;
  const renkRgbListesi = krallikIdListesi.map((id) =>
    hextenRgb(KRALLIK_HARITASI[id]?.renk)
  );
  const hOlcekX = (IZGARA_SUTUN - 1) / bolgeG;
  const hOlcekY = (IZGARA_SATIR - 1) / bolgeY;

  for (let py = 0; py < bolgeY; py++) {
    const gy = py * hOlcekY;
    const iy0 = Math.min(IZGARA_SATIR - 2, Math.floor(gy));
    const fy = gy - iy0;
    const cy = Math.min(satir - 1, py >> 1);

    for (let px = 0; px < bolgeG; px++) {
      const gx = px * hOlcekX;
      const ix0 = Math.min(IZGARA_SUTUN - 2, Math.floor(gx));
      const fx = gx - ix0;

      const h00 = harita.yukseklikIzgarasi[iy0 * IZGARA_SUTUN + ix0];
      const h10 = harita.yukseklikIzgarasi[iy0 * IZGARA_SUTUN + ix0 + 1];
      const h01 = harita.yukseklikIzgarasi[(iy0 + 1) * IZGARA_SUTUN + ix0];
      const h11 = harita.yukseklikIzgarasi[(iy0 + 1) * IZGARA_SUTUN + ix0 + 1];
      const h = (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy;
      if (h < DENIZ_SEVIYESI) continue;

      const cx = Math.min(sutun - 1, px >> 1);
      let k = sahipIzgarasi[cy * sutun + cx];
      if (k === 0) {
        // Kıyı kenarı alt pikselinde en yakın yerleşimi doğrudan bul (sıfır sahipsiz kara garantisi)
        const wx = (px + 0.5) * (HARITA_GENISLIK / bolgeG);
        const wy = (py + 0.5) * (HARITA_YUKSEKLIK / bolgeY);
        let enYakin = null;
        let enKisa = Infinity;
        for (const yer of harita.yerlesimler) {
          const d = Math.hypot(wx - yer.x, wy - yer.y);
          if (d < enKisa) {
            enKisa = d;
            enYakin = yer;
          }
        }
        if (enYakin) k = idToNum.get(enYakin.krallikId) || 0;
      }
      if (k === 0) continue;

      const rgb = renkRgbListesi[k - 1];
      const p = (py * bolgeG + px) * 4;
      veri[p] = rgb.r;
      veri[p + 1] = rgb.g;
      veri[p + 2] = rgb.b;
      veri[p + 3] = 66; // ~%26 net pastel bölge dolgusu
    }
  }
  bctx.putImageData(goruntu, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bolgeTuval, 0, 0, HARITA_GENISLIK, HARITA_YUKSEKLIK);
  ctx.restore();

  // İnce kesikli sınır çizgileri
  sinirKenarlariniCiz(
    ctx,
    harita,
    hucreBoyutu,
    sahipIzgarasi,
    sutun,
    satir,
    krallikIdListesi
  );
}

/**
 * 3200x2200 boyutunda mevsime duyarlı offscreen arazi önbelleği oluşturur.
 */
export function araziOnbellegiOlustur(harita, mevsim = 'Bahar') {
  const tuval = document.createElement('canvas');
  tuval.width = HARITA_GENISLIK;
  tuval.height = HARITA_YUKSEKLIK;
  const ctx = tuval.getContext('2d');

  // 1) Piksel bazlı parşömen ve antik deniz tabanı (1280x880 keskin kıyı + yüksek FPS)
  const dusukG = 1280;
  const dusukY = 880;
  const miniTuval = document.createElement('canvas');
  miniTuval.width = dusukG;
  miniTuval.height = dusukY;
  const mctx = miniTuval.getContext('2d');
  const goruntu = mctx.createImageData(dusukG, dusukY);
  const veri = goruntu.data;

  const olcekX = (IZGARA_SUTUN - 1) / dusukG;
  const olcekY = (IZGARA_SATIR - 1) / dusukY;

  function bilineerYukseklik(px, py) {
    const gx = px * olcekX;
    const gy = py * olcekY;
    const ix0 = Math.min(IZGARA_SUTUN - 2, Math.floor(gx));
    const iy0 = Math.min(IZGARA_SATIR - 2, Math.floor(gy));
    const fx = gx - ix0;
    const fy = gy - iy0;

    const h00 = harita.yukseklikIzgarasi[iy0 * IZGARA_SUTUN + ix0];
    const h10 = harita.yukseklikIzgarasi[iy0 * IZGARA_SUTUN + ix0 + 1];
    const h01 = harita.yukseklikIzgarasi[(iy0 + 1) * IZGARA_SUTUN + ix0];
    const h11 = harita.yukseklikIzgarasi[(iy0 + 1) * IZGARA_SUTUN + ix0 + 1];
    return (h00 * (1 - fx) + h10 * fx) * (1 - fy) + (h01 * (1 - fx) + h11 * fx) * fy;
  }

  for (let py = 0; py < dusukY; py++) {
    const iy = Math.min(IZGARA_SATIR - 1, Math.floor(py * olcekY));
    const enlem = py / dusukY;

    for (let px = 0; px < dusukG; px++) {
      const ix = Math.min(IZGARA_SUTUN - 1, Math.floor(px * olcekX));
      const h = bilineerYukseklik(px, py);
      const n = harita.nemIzgarasi[iy * IZGARA_SUTUN + ix];
      const doku = (hizliKarma(px >> 1, py >> 1, harita.tohum) - 0.5) * 7;

      let r = 0;
      let g = 0;
      let b = 0;

      if (h < DENIZ_SEVIYESI) {
        // Derin mavi-turkuaz deniz + açık sığ su kıyı şeridi
        const derinlikT = Math.max(0, Math.min(1, h / DENIZ_SEVIYESI));
        if (derinlikT < 0.72) {
          const t = derinlikT / 0.72;
          r = yumusakRenk(91, 124, t);
          g = yumusakRenk(136, 169, t);
          b = yumusakRenk(158, 188, t);
        } else {
          const t = (derinlikT - 0.72) / 0.28;
          r = yumusakRenk(124, 188, t);
          g = yumusakRenk(169, 224, t);
          b = yumusakRenk(188, 227, t);
        }

        // Kıyı köpüğü eşiği ve dalga konturları
        if (h > DENIZ_SEVIYESI - 0.011) {
          r = yumusakRenk(r, 216, 0.7);
          g = yumusakRenk(g, 238, 0.7);
          b = yumusakRenk(b, 240, 0.7);
        } else {
          const dalga = Math.sin(px * 0.08 + py * 0.06) * 0.0022;
          if (
            (h + dalga > DENIZ_SEVIYESI - 0.036 && h + dalga < DENIZ_SEVIYESI - 0.03) ||
            (h - dalga > DENIZ_SEVIYESI - 0.075 && h - dalga < DENIZ_SEVIYESI - 0.069)
          ) {
            r += 22;
            g += 20;
            b += 18;
          }
        }
      } else {
        // Keskin koyu sepya kıyı mürekkep çizgisi
        const kiyiKenari =
          bilineerYukseklik(px - 1, py) < DENIZ_SEVIYESI ||
          bilineerYukseklik(px + 1, py) < DENIZ_SEVIYESI ||
          bilineerYukseklik(px, py - 1) < DENIZ_SEVIYESI ||
          bilineerYukseklik(px, py + 1) < DENIZ_SEVIYESI;

        if (kiyiKenari) {
          r = 77;
          g = 61;
          b = 46;
        } else {
          const karaT = Math.max(
            0,
            Math.min(1, (h - DENIZ_SEVIYESI) / (0.85 - DENIZ_SEVIYESI))
          );
          const dogalEnlem = enlem + (n - 0.5) * 0.14;
          const kuzeyAgirlik = 1 - yumusakGecis(0.24, 0.42, dogalEnlem);
          const guneyAgirlik = yumusakGecis(0.58, 0.78, dogalEnlem);
          const merkezAgirlik = Math.max(0, 1 - kuzeyAgirlik - guneyAgirlik);

          // Merkez: canlı yeşil ovalar ve verimli nehir/nem havzaları
          const nemT = Math.max(0, Math.min(1, (n - 0.35) / 0.45));
          let mR = yumusakRenk(194, 155, nemT);
          let mG = yumusakRenk(211, 194, nemT);
          let mB = yumusakRenk(160, 132, nemT);
          if (karaT > 0.42) {
            const tepeT = Math.min(1, (karaT - 0.42) / 0.45);
            mR = yumusakRenk(mR, 197, tepeT * 0.7);
            mG = yumusakRenk(mG, 213, tepeT * 0.5);
            mB = yumusakRenk(mB, 163, tepeT * 0.7);
          }

          // Kuzey: soğuk gri-beyaz karlı yaylalar ve serin bozkır
          const karT = yumusakGecis(0.22, 0.62, karaT + (0.32 - enlem) * 0.6);
          const kR = yumusakRenk(205, 241, karT);
          const kG = yumusakRenk(216, 245, karT);
          const kB = yumusakRenk(208, 245, karT);

          // Güney: sıcak sarı bozkır ve toprak tepeler
          const bozkirTepe = yumusakGecis(0.25, 0.72, karaT);
          const gR = yumusakRenk(228, 207, bozkirTepe);
          const gG = yumusakRenk(204, 167, bozkirTepe);
          const gB = yumusakRenk(148, 110, bozkirTepe);

          r = kR * kuzeyAgirlik + mR * merkezAgirlik + gR * guneyAgirlik;
          g = kG * kuzeyAgirlik + mG * merkezAgirlik + gG * guneyAgirlik;
          b = kB * kuzeyAgirlik + mB * merkezAgirlik + gB * guneyAgirlik;

          // Çok yüksek zirve alanlarında hafif karlı kaya dokusu
          if (karaT > 0.62) {
            const zirveT = yumusakGecis(0.62, 0.9, karaT);
            r = yumusakRenk(r, 240, zirveT * 0.55);
            g = yumusakRenk(g, 243, zirveT * 0.55);
            b = yumusakRenk(b, 244, zirveT * 0.55);
          }

          // Mevsimsel biyom renk değişimi
          if (mevsim === 'Sonbahar') {
            const sonbaharT = 0.28 + nemT * 0.2;
            r = yumusakRenk(r, 212, sonbaharT);
            g = yumusakRenk(g, 166, sonbaharT * 0.9);
            b = yumusakRenk(b, 108, sonbaharT * 0.9);
          } else if (mevsim === 'Kış' && enlem < 0.72) {
            const kisT = yumusakGecis(0.72, 0.22, enlem) * 0.85 + 0.12;
            r = yumusakRenk(r, 238, Math.min(0.82, kisT));
            g = yumusakRenk(g, 244, Math.min(0.82, kisT));
            b = yumusakRenk(b, 249, Math.min(0.82, kisT));
          }
        }
      }

      const idx = (py * dusukG + px) * 4;
      veri[idx] = Math.max(0, Math.min(255, r + doku));
      veri[idx + 1] = Math.max(0, Math.min(255, g + doku));
      veri[idx + 2] = Math.max(0, Math.min(255, b + doku * 0.9));
      veri[idx + 3] = 255;
    }
  }

  mctx.putImageData(goruntu, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(miniTuval, 0, 0, HARITA_GENISLIK, HARITA_YUKSEKLIK);

  // 2) Krallık sınırları: %12 opaklıkta bölge boyaması ve çift katmanlı sınır çizgileri
  krallikBolgeleriniCiz(ctx, harita);

  // 2.5) Başkent şehirlerin ve kalelerin etrafına ince taş yollar ve küçük tarla yamaları
  ctx.save();
  for (const yer of harita.yerlesimler) {
    if (yer.tur !== 'kale' && yer.tur !== 'sehir') continue;
    // Küçük tarla yamaları
    const yamalar = [
      { dx: -44, dy: 24, g: 24, y: 14, aci: -0.25, renk: 'rgba(196, 174, 96, 0.48)' },
      { dx: 36, dy: 26, g: 22, y: 13, aci: 0.2, renk: 'rgba(146, 178, 92, 0.44)' },
      { dx: -38, dy: -28, g: 20, y: 11, aci: 0.15, renk: 'rgba(186, 160, 88, 0.42)' },
    ];
    for (const ym of yamalar) {
      const tx = yer.x + ym.dx;
      const ty = yer.y + ym.dy;
      const ix = Math.min(IZGARA_SUTUN - 1, Math.max(0, Math.floor(tx / IZGARA_BOYUTU)));
      const iy = Math.min(IZGARA_SATIR - 1, Math.max(0, Math.floor(ty / IZGARA_BOYUTU)));
      if (harita.anaKitaMaskesi[iy * IZGARA_SUTUN + ix] !== 1) continue;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ym.aci);
      ctx.fillStyle = ym.renk;
      ctx.strokeStyle = 'rgba(104, 82, 52, 0.42)';
      ctx.lineWidth = 0.85;
      ctx.fillRect(-ym.g / 2, -ym.y / 2, ym.g, ym.y);
      ctx.strokeRect(-ym.g / 2, -ym.y / 2, ym.g, ym.y);
      // Tarla sürüm çizgileri
      for (let sy = -ym.y / 2 + 3.5; sy < ym.y / 2; sy += 3.5) {
        ctx.beginPath();
        ctx.moveTo(-ym.g / 2 + 1.5, sy);
        ctx.lineTo(ym.g / 2 - 1.5, sy);
        ctx.strokeStyle = 'rgba(116, 92, 56, 0.35)';
        ctx.stroke();
      }
      ctx.restore();
    }

    // İnce taş meydan/yol halkası
    ctx.beginPath();
    ctx.arc(yer.x, yer.y + 4, 28, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(162, 148, 124, 0.45)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // 3) Nehirler (verimli havza halesi + canlı mavi su + ışık yansıması)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const nehir of harita.nehirler) {
    const n = nehir.noktalar;
    for (let i = 0; i < n.length - 1; i++) {
      const t = i / Math.max(1, n.length - 1);
      const kalinlik = 1.8 + t * 3.8;

      // Hafif verimli nehir havzası yeşilliği
      ctx.beginPath();
      ctx.moveTo(n[i].x, n[i].y);
      ctx.lineTo(n[i + 1].x, n[i + 1].y);
      ctx.strokeStyle = 'rgba(130, 178, 110, 0.22)';
      ctx.lineWidth = kalinlik + 14;
      ctx.stroke();

      // Koyu kıyı yatağı
      ctx.beginPath();
      ctx.moveTo(n[i].x, n[i].y);
      ctx.lineTo(n[i + 1].x, n[i + 1].y);
      ctx.strokeStyle = 'rgba(53, 100, 125, 0.58)';
      ctx.lineWidth = kalinlik + 1.8;
      ctx.stroke();

      // Canlı mavi nehir gövdesi
      ctx.beginPath();
      ctx.moveTo(n[i].x, n[i].y);
      ctx.lineTo(n[i + 1].x, n[i + 1].y);
      ctx.strokeStyle = '#4d8cab';
      ctx.lineWidth = kalinlik;
      ctx.stroke();

      // İnce açık su parıltısı
      ctx.beginPath();
      ctx.moveTo(n[i].x, n[i].y);
      ctx.lineTo(n[i + 1].x, n[i + 1].y);
      ctx.strokeStyle = 'rgba(140, 195, 219, 0.72)';
      ctx.lineWidth = Math.max(0.8, kalinlik * 0.35);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4) İnce kesikli ticaret yolları
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const yol of harita.ticaretYollari) {
    const n = yol.noktalar;
    if (n.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(n[0].x, n[0].y);
    for (let i = 1; i < n.length; i++) {
      ctx.lineTo(n[i].x, n[i].y);
    }
    ctx.setLineDash(yol.onem === 'ana' ? [8, 6] : [5, 6]);
    ctx.strokeStyle =
      yol.onem === 'ana' ? 'rgba(92, 68, 44, 0.72)' : 'rgba(104, 78, 52, 0.52)';
    ctx.lineWidth = yol.onem === 'ana' ? 2.2 : 1.6;
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // 4.5) Ticaret yollarının nehirleri kestiği noktalarda taş köprü ikonları
  if (Array.isArray(harita.kopruler)) {
    for (const kopru of harita.kopruler) {
      kopruCiz(ctx, kopru);
    }
  }

  // 5) Dağ sıradağları ve orman kümeleri (y eksenine göre sıralı)
  const nesneler = [
    ...harita.daglar.map((d) => ({ tip: 'dag', y: d.y, veri: d })),
    ...harita.ormanlar.map((o) => ({ tip: 'orman', y: o.y, veri: o })),
  ].sort((a, b) => a.y - b.y);

  for (const n of nesneler) {
    if (n.tip === 'dag') dagCiz(ctx, n.veri);
    else ormanCiz(ctx, n.veri, mevsim);
  }

  // 6) Kartografik enlem/boylam çizgileri ve zarif pusula gülü
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 241, 224, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 240; x < HARITA_GENISLIK; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x, HARITA_YUKSEKLIK - 28);
    ctx.stroke();
  }
  for (let y = 200; y < HARITA_YUKSEKLIK; y += 200) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(HARITA_GENISLIK - 28, y);
    ctx.stroke();
  }
  ctx.restore();

  pusulaGuluCiz(ctx, 132, HARITA_YUKSEKLIK - 128, 44);

  // 7) Klasik Orta Çağ atlas çerçevesi (çift çizgi + alternatif koyu/açık ölçek şeridi)
  ctx.save();
  const cerceveDis = 14;
  const cerceveKalinlik = 10;
  ctx.fillStyle = '#ede3cc';
  ctx.fillRect(cerceveDis, cerceveDis, HARITA_GENISLIK - cerceveDis * 2, cerceveKalinlik);
  ctx.fillRect(
    cerceveDis,
    HARITA_YUKSEKLIK - cerceveDis - cerceveKalinlik,
    HARITA_GENISLIK - cerceveDis * 2,
    cerceveKalinlik
  );
  ctx.fillRect(cerceveDis, cerceveDis, cerceveKalinlik, HARITA_YUKSEKLIK - cerceveDis * 2);
  ctx.fillRect(
    HARITA_GENISLIK - cerceveDis - cerceveKalinlik,
    cerceveDis,
    cerceveKalinlik,
    HARITA_YUKSEKLIK - cerceveDis * 2
  );

  // Alternatif koyu şerit parçaları
  ctx.fillStyle = '#5a4531';
  const parcaBoyu = 120;
  for (let x = cerceveDis + cerceveKalinlik; x < HARITA_GENISLIK - cerceveDis - cerceveKalinlik; x += parcaBoyu * 2) {
    const g = Math.min(parcaBoyu, HARITA_GENISLIK - cerceveDis - cerceveKalinlik - x);
    ctx.fillRect(x, cerceveDis + 1.5, g, cerceveKalinlik - 3);
    ctx.fillRect(x, HARITA_YUKSEKLIK - cerceveDis - cerceveKalinlik + 1.5, g, cerceveKalinlik - 3);
  }
  for (let y = cerceveDis + cerceveKalinlik; y < HARITA_YUKSEKLIK - cerceveDis - cerceveKalinlik; y += parcaBoyu * 2) {
    const u = Math.min(parcaBoyu, HARITA_YUKSEKLIK - cerceveDis - cerceveKalinlik - y);
    ctx.fillRect(cerceveDis + 1.5, y, cerceveKalinlik - 3, u);
    ctx.fillRect(HARITA_GENISLIK - cerceveDis - cerceveKalinlik + 1.5, y, cerceveKalinlik - 3, u);
  }

  ctx.strokeStyle = 'rgba(59, 44, 30, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(
    cerceveDis,
    cerceveDis,
    HARITA_GENISLIK - cerceveDis * 2,
    HARITA_YUKSEKLIK - cerceveDis * 2
  );
  ctx.lineWidth = 1.4;
  ctx.strokeRect(
    cerceveDis + cerceveKalinlik,
    cerceveDis + cerceveKalinlik,
    HARITA_GENISLIK - (cerceveDis + cerceveKalinlik) * 2,
    HARITA_YUKSEKLIK - (cerceveDis + cerceveKalinlik) * 2
  );
  ctx.restore();

  return tuval;
}

function sancakBayragiCiz(ctx, x, y, genislik, yukseklik, renk, zamanSaniye, faz) {
  const dalga = Math.sin(zamanSaniye * 4.2 + faz) * 1.8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + genislik * 0.5, y + dalga * 0.6, x + genislik, y + dalga);
  ctx.lineTo(x + genislik * 0.78, y + yukseklik * 0.5 + dalga * 0.6);
  ctx.lineTo(x + genislik, y + yukseklik + dalga);
  ctx.quadraticCurveTo(x + genislik * 0.5, y + yukseklik + dalga * 0.5, x, y + yukseklik);
  ctx.closePath();
  ctx.fillStyle = renk;
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 0.85;
  ctx.stroke();
}

function ucgenSancakCiz(ctx, x, y, genislik, yukseklik, renk, zamanSaniye, faz) {
  const dalga = Math.sin(zamanSaniye * 4.8 + faz) * 1.9;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + genislik * 0.55, y + yukseklik * 0.16 + dalga * 0.7, x + genislik, y + yukseklik * 0.45 + dalga);
  ctx.quadraticCurveTo(x + genislik * 0.48, y + yukseklik * 0.85 + dalga * 0.5, x, y + yukseklik);
  ctx.closePath();
  ctx.fillStyle = renk;
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Sancak içi hafif altın şerit
  ctx.beginPath();
  ctx.moveTo(x + 1, y + yukseklik * 0.45);
  ctx.lineTo(x + genislik * 0.68, y + yukseklik * 0.46 + dalga * 0.7);
  ctx.strokeStyle = 'rgba(248, 224, 148, 0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function denizDalgalariCiz(ctx, harita, zamanSaniye) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 48; i++) {
    const wx = ((i * 397 + 90) % (HARITA_GENISLIK - 180)) + 90;
    const wy = ((i * 271 + 80) % (HARITA_YUKSEKLIK - 160)) + 80;
    const ix = Math.min(IZGARA_SUTUN - 1, Math.floor(wx / IZGARA_BOYUTU));
    const iy = Math.min(IZGARA_SATIR - 1, Math.floor(wy / IZGARA_BOYUTU));
    if (harita.yukseklikIzgarasi[iy * IZGARA_SUTUN + ix] >= DENIZ_SEVIYESI - 0.025) continue;

    const parilti = 0.22 + 0.34 * Math.max(0, Math.sin(zamanSaniye * 1.4 + i * 1.7));
    const kayma = Math.sin(zamanSaniye * 0.9 + i * 1.1) * 5;
    const gen = 11 + (i % 3) * 4;
    ctx.strokeStyle = `rgba(235, 248, 252, ${parilti.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(wx - gen + kayma, wy);
    ctx.quadraticCurveTo(wx - gen * 0.35 + kayma, wy - 3.5, wx + kayma, wy);
    ctx.quadraticCurveTo(wx + gen * 0.35 + kayma, wy - 3.5, wx + gen + kayma, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Kıyı açıklarında süzülen minik yelkenli tekneler
  let tekneSayisi = 0;
  for (let i = 0; i < 65 && tekneSayisi < 6; i++) {
    const tx = ((i * 313 + 150) % (HARITA_GENISLIK - 300)) + 150;
    const ty = ((i * 227 + 120) % (HARITA_YUKSEKLIK - 240)) + 120;
    const ix = Math.min(IZGARA_SUTUN - 1, Math.floor(tx / IZGARA_BOYUTU));
    const iy = Math.min(IZGARA_SATIR - 1, Math.floor(ty / IZGARA_BOYUTU));
    const h = harita.yukseklikIzgarasi[iy * IZGARA_SUTUN + ix];
    if (h >= DENIZ_SEVIYESI - 0.015 || h < DENIZ_SEVIYESI - 0.14) continue;
    tekneSayisi++;
    const salinimY = Math.sin(zamanSaniye * 2.1 + i) * 2.2;
    const kaymaX = Math.cos(zamanSaniye * 0.65 + i * 1.3) * 4.5;
    ctx.save();
    ctx.translate(tx + kaymaX, ty + salinimY);
    // Su gölgesi
    ctx.beginPath();
    ctx.ellipse(0, 4, 8.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(28, 56, 72, 0.25)';
    ctx.fill();
    // Ahşap gövde
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(5.5, 4);
    ctx.lineTo(-5.5, 4);
    ctx.closePath();
    ctx.fillStyle = '#6d4726';
    ctx.fill();
    ctx.strokeStyle = '#3b2410';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    // Direk
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -11);
    ctx.strokeStyle = '#4a301a';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Şişkin krem yelken
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.quadraticCurveTo(8, -5.5, 1, -1.5);
    ctx.lineTo(0, -1.5);
    ctx.closePath();
    ctx.fillStyle = '#faf3e0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 58, 42, 0.6)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }
}

function catismaEfektleriCiz(ctx, efektler, zamanSaniye) {
  if (!efektler || efektler.length === 0) return;
  for (const e of efektler) {
    const oran = Math.max(0, Math.min(1, e.kalan / Math.max(0.1, e.sure)));
    ctx.save();
    ctx.translate(e.x, e.y - 24);
    ctx.globalAlpha = Math.min(1, oran * 2.2);

    // Yükselen hafif duman halkaları
    for (let i = 0; i < 3; i++) {
      const dongu = (zamanSaniye * 0.9 + i * 0.33) % 1;
      const dy = -dongu * 26;
      const dx = Math.sin(zamanSaniye * 2 + i * 2) * 5;
      ctx.beginPath();
      ctx.arc(dx, dy, 4 + dongu * 8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(74, 68, 62, ${((1 - dongu) * 0.38).toFixed(2)})`;
      ctx.fill();
    }

    // Çapraz kılıç ikonu
    const sallanma = Math.sin(zamanSaniye * 9) * 0.14;
    for (const yon of [-1, 1]) {
      ctx.save();
      ctx.rotate(yon * (0.72 + sallanma));
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(0, -10);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = '#3b2e22';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Kabza
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(4, 4);
      ctx.strokeStyle = '#d99b26';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}

function yerlesimCiz(ctx, yerlesim, krallik, seciliMi, uzerindeMi, zamanSaniye) {
  ctx.save();
  ctx.translate(yerlesim.x, yerlesim.y);

  // Seçili veya üzerine gelinen yerleşim halkası
  if (seciliMi || uzerindeMi) {
    const r = yerlesim.tur === 'sehir' ? 38 : yerlesim.tur === 'kale' ? 32 : 23;
    ctx.beginPath();
    ctx.arc(0, 0, r + (seciliMi ? Math.sin(zamanSaniye * 4) * 1.6 : 0), 0, Math.PI * 2);
    ctx.fillStyle = seciliMi ? 'rgba(255, 248, 224, 0.35)' : 'rgba(255, 248, 224, 0.2)';
    ctx.fill();
    ctx.strokeStyle = seciliMi ? krallik.renk : 'rgba(43, 33, 24, 0.55)';
    ctx.lineWidth = seciliMi ? 2.6 : 1.6;
    ctx.setLineDash(seciliMi ? [] : [4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Zemin gölgesi
  ctx.beginPath();
  ctx.ellipse(
    0,
    10,
    yerlesim.tur === 'sehir' ? 28 : yerlesim.tur === 'kale' ? 22 : 15,
    yerlesim.tur === 'sehir' ? 11 : yerlesim.tur === 'kale' ? 9 : 6,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = 'rgba(43, 33, 24, 0.22)';
  ctx.fill();

  // Sur / Tahkimat seviyesi varsa tabanda ince taş çember (seviye arttıkça belirginleşir)
  const surSeviyesi = yerlesim.binaSeviyeleri?.sur || 0;
  if (surSeviyesi > 0) {
    const surR =
      (yerlesim.tur === 'sehir' ? 28 : yerlesim.tur === 'kale' ? 24 : 16) +
      surSeviyesi * 2.2;
    ctx.beginPath();
    ctx.arc(0, 2, surR, 0, Math.PI * 2);
    ctx.strokeStyle = surSeviyesi >= 2 ? 'rgba(54, 48, 42, 0.85)' : 'rgba(71, 64, 56, 0.68)';
    ctx.lineWidth = 1.8 + surSeviyesi * 0.9;
    ctx.stroke();

    if ((yerlesim.tur === 'kale' || yerlesim.tur === 'sehir') && surSeviyesi >= 2) {
      // Yüksek sur seviyesinde küçük köşe gözetleme kuleleri
      const acilar = [-Math.PI * 0.78, -Math.PI * 0.22, Math.PI * 0.22, Math.PI * 0.78];
      for (const a of acilar) {
        const tx = Math.cos(a) * surR;
        const ty = 2 + Math.sin(a) * surR;
        ctx.beginPath();
        ctx.arc(tx, ty, 3.0 + (surSeviyesi === 3 ? 0.8 : 0), 0, Math.PI * 2);
        ctx.fillStyle = '#d9cfbc';
        ctx.fill();
        ctx.strokeStyle = '#3b2e22';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  const faz = (yerlesim.x + yerlesim.y) * 0.03;

  if (yerlesim.tur === 'sehir') {
    const sehirOlcek = 1 + surSeviyesi * 0.06;
    ctx.save();
    ctx.scale(sehirOlcek, sehirOlcek);

    // Geniş surlu şehir duvarı
    ctx.beginPath();
    ctx.arc(0, 8, 25, Math.PI, 0, false);
    ctx.lineTo(25, 14);
    ctx.lineTo(-25, 14);
    ctx.closePath();
    ctx.fillStyle = '#d1c4ad';
    ctx.fill();
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Yan ev blokları
    for (const ex of [-17, 10]) {
      ctx.fillStyle = '#efe7d6';
      ctx.fillRect(ex, -5, 7, 16);
      ctx.strokeRect(ex, -5, 7, 16);
      ctx.beginPath();
      ctx.moveTo(ex - 1, -5);
      ctx.lineTo(ex + 3.5, -10.5);
      ctx.lineTo(ex + 8, -5);
      ctx.closePath();
      ctx.fillStyle = '#a47755';
      ctx.fill();
      ctx.stroke();
    }

    // Merkez saray / kubbeli payitaht
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(-10, -14, 20, 27);
    ctx.strokeRect(-10, -14, 20, 27);

    ctx.beginPath();
    ctx.arc(0, -14, 9.5, Math.PI, 0, false);
    ctx.closePath();
    ctx.fillStyle = krallik.renk;
    ctx.fill();
    ctx.stroke();

    // Altın alem/kubbe ucu
    ctx.beginPath();
    ctx.arc(0, -24.5, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#e5a934';
    ctx.fill();
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Çift kemerli şehir kapısı
    ctx.fillStyle = '#3b2e22';
    ctx.beginPath();
    ctx.arc(0, 7, 5, Math.PI, 0, false);
    ctx.lineTo(5, 13.5);
    ctx.lineTo(-5, 13.5);
    ctx.closePath();
    ctx.fill();

    // Şehir ana sancağı
    ctx.beginPath();
    ctx.moveTo(11, -14);
    ctx.lineTo(11, -39);
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ucgenSancakCiz(ctx, 11, -38.5, 18, 10, krallik.renk, zamanSaniye, faz);
    ctx.restore();

    canvasArmaCiz(ctx, yerlesim.krallikId, -32 - surSeviyesi * 2, -8, 22);
  } else if (yerlesim.tur === 'kale') {
    const kaleOlcek = 1 + surSeviyesi * 0.09;
    ctx.save();
    ctx.scale(kaleOlcek, kaleOlcek);

    // Dış mazgallı taş sur duvarı
    ctx.beginPath();
    ctx.arc(0, 7, 20, Math.PI, 0, false);
    ctx.lineTo(20, 12.5);
    ctx.lineTo(-20, 12.5);
    ctx.closePath();
    ctx.fillStyle = '#c8bca7';
    ctx.fill();
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Sur üstü mazgal dişleri
    ctx.fillStyle = '#d9cfbc';
    for (let mx = -18; mx <= 14; mx += 6.5) {
      ctx.fillRect(mx, -3.5, 4, 3.5);
      ctx.strokeRect(mx, -3.5, 4, 3.5);
    }

    // Yan kuleler ve konik çatılar
    const kuleler = [-15, 15];
    for (const kx of kuleler) {
      ctx.fillStyle = '#dfd5c3';
      ctx.fillRect(kx - 4.8, -11, 9.6, 22.5);
      ctx.strokeRect(kx - 4.8, -11, 9.6, 22.5);
      // Kule mazgalı
      ctx.fillStyle = '#b9ad97';
      ctx.fillRect(kx - 5.8, -14, 11.6, 4);
      ctx.strokeRect(kx - 5.8, -14, 11.6, 4);
      // Kule penceresi
      ctx.fillStyle = '#3b2e22';
      ctx.fillRect(kx - 1.1, -4, 2.2, 4.5);
    }

    // Ana burç gövdesi + ince taş derzleri
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(-10, -16, 20, 27.5);
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-10, -16, 20, 27.5);
    ctx.strokeStyle = 'rgba(74, 58, 42, 0.25)';
    ctx.lineWidth = 0.8;
    for (const dy of [-9, -3, 3]) {
      ctx.beginPath();
      ctx.moveTo(-9.5, dy);
      ctx.lineTo(9.5, dy);
      ctx.stroke();
    }

    // Burç üstü sivri krallık çatısı
    ctx.fillStyle = krallik.renk;
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-11.8, -16);
    ctx.lineTo(0, -25.5);
    ctx.lineTo(11.8, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kemerli demir kapı
    ctx.fillStyle = '#3b2e22';
    ctx.beginPath();
    ctx.arc(0, 6.2, 4.5, Math.PI, 0, false);
    ctx.lineTo(4.5, 11.5);
    ctx.lineTo(-4.5, 11.5);
    ctx.closePath();
    ctx.fill();

    // Gönder ve hafifçe dalgalanan üçgen sancak
    ctx.beginPath();
    ctx.moveTo(0, -25.5);
    ctx.lineTo(0, -40);
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ucgenSancakCiz(ctx, 0, -39.5, 17, 9.5, krallik.renk, zamanSaniye, faz);
    ctx.restore();

    // Kalenin yanında net okunabilir heraldik kalkan arması
    canvasArmaCiz(ctx, yerlesim.krallikId, -26 - surSeviyesi * 2, -6, 20);
  } else {
    // Küçük çatılı ev kümeli köy (3 ev + baca dumanı)
    // Arka küçük ev
    ctx.fillStyle = '#e7decb';
    ctx.fillRect(-5, -8, 9, 8.5);
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1.05;
    ctx.strokeRect(-5, -8, 9, 8.5);
    ctx.beginPath();
    ctx.moveTo(-6.2, -8);
    ctx.lineTo(-0.5, -14);
    ctx.lineTo(5.2, -8);
    ctx.closePath();
    ctx.fillStyle = '#8b6243';
    ctx.fill();
    ctx.stroke();

    // Sol ev
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(-13, -1, 10, 9.5);
    ctx.strokeRect(-13, -1, 10, 9.5);
    ctx.beginPath();
    ctx.moveTo(-14.5, -1);
    ctx.lineTo(-8, -8.5);
    ctx.lineTo(-1.5, -1);
    ctx.closePath();
    ctx.fillStyle = '#a47755';
    ctx.fill();
    ctx.stroke();

    // Sağ ana ev
    ctx.fillStyle = '#f6f0e3';
    ctx.fillRect(-0.5, -4, 12.5, 12.5);
    ctx.strokeRect(-0.5, -4, 12.5, 12.5);
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(5.75, -12.5);
    ctx.lineTo(13.5, -4);
    ctx.closePath();
    ctx.fillStyle = krallik.renk;
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();

    // Baca ve ince duman
    ctx.fillStyle = '#736555';
    ctx.fillRect(8.5, -13, 2.6, 5);
    const dumanDongu = (zamanSaniye * 0.5 + faz) % 1;
    ctx.beginPath();
    ctx.arc(9.8 + Math.sin(zamanSaniye * 2 + faz) * 2, -14 - dumanDongu * 8, 1.8 + dumanDongu * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(220, 214, 204, ${((1 - dumanDongu) * 0.48).toFixed(2)})`;
    ctx.fill();

    // Kapı ve pencere
    ctx.fillStyle = '#4a3a2a';
    ctx.fillRect(4.2, 2.8, 3, 5.7);

    // Küçük köy flaması
    ctx.beginPath();
    ctx.moveTo(-13, 8.5);
    ctx.lineTo(-13, -15.5);
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ucgenSancakCiz(ctx, -13, -15.5, 10.5, 6, krallik.renk, zamanSaniye, faz);
  }

  // İsim etiketi (koyu yarı-saydam kart + arma + sahip krallık/kral adı)
  const yazi = yerlesim.ad;
  const surluMu = yerlesim.tur === 'sehir' || yerlesim.tur === 'kale';
  const hukumdarAdi =
    KRAL_KISILIKLERI[yerlesim.krallikId]?.hukumdarAdi ||
    (yerlesim.krallikId === 'kuzey_beyligi' ? 'Sizin Toprağınız' : '');
  const altYazi = surluMu
    ? `${krallik.ad}${hukumdarAdi ? ` — ${hukumdarAdi}` : ''}`
    : '';

  ctx.font =
    yerlesim.tur === 'sehir'
      ? 'bold 12.6px Georgia, serif'
      : yerlesim.tur === 'kale'
      ? 'bold 11.8px Georgia, serif'
      : 'bold 10.5px "Segoe UI", sans-serif';
  const ustGen = ctx.measureText(yazi).width;

  ctx.font = '600 9.5px "Segoe UI", sans-serif';
  const altGen = altYazi ? ctx.measureText(altYazi).width : 0;

  const armaBoyut = surluMu ? 14 : 11;
  const icerikGen = Math.max(ustGen, altGen);
  const etiketG = Math.max(76, icerikGen + armaBoyut + 18);
  const etiketY = yerlesim.tur === 'sehir' ? 22 : yerlesim.tur === 'kale' ? 19 : 16;
  const etiketBoy = surluMu ? 31 : 19;

  yuvarlakDikdortgen(ctx, -etiketG / 2, etiketY - 1, etiketG, etiketBoy, 5);
  ctx.fillStyle = seciliMi
    ? 'rgba(24, 19, 15, 0.94)'
    : 'rgba(28, 22, 18, 0.82)';
  ctx.fill();
  ctx.strokeStyle = seciliMi ? '#f3d27a' : krallik.renk;
  ctx.lineWidth = seciliMi ? 2.0 : 1.4;
  ctx.stroke();

  // Sol tarafta krallık kalkan arması
  canvasArmaCiz(
    ctx,
    yerlesim.krallikId,
    -etiketG / 2 + 5 + armaBoyut / 2,
    etiketY - 1 + etiketBoy / 2,
    armaBoyut
  );

  const metinX = -etiketG / 2 + armaBoyut + 11;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // Üst satır: Yerleşim Adı (kalın krem/beyaz)
  ctx.font =
    yerlesim.tur === 'sehir'
      ? 'bold 12.6px Georgia, serif'
      : yerlesim.tur === 'kale'
      ? 'bold 11.8px Georgia, serif'
      : 'bold 10.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff9eb';
  ctx.fillText(yazi, metinX, surluMu ? etiketY + 8.5 : etiketY + etiketBoy / 2 - 0.5);

  // Alt satır (şehir & kale): Krallık — Kral Adı
  if (surluMu && altYazi) {
    ctx.font = '600 9.2px "Segoe UI", sans-serif';
    ctx.fillStyle = '#e5dcc7';
    ctx.fillText(altYazi, metinX, etiketY + 21.5);
  }

  // Aktif inşaat varsa küçük kehribar rozet
  if (yerlesim.aktifInsaat) {
    const rozetMetni = `${yerlesim.aktifInsaat.kalanGun}g`;
    ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
    const rozetG = Math.max(20, ctx.measureText(rozetMetni).width + 10);
    const rozetX = etiketG / 2 - rozetG * 0.45;
    const rozetY = etiketY - 8;
    yuvarlakDikdortgen(ctx, rozetX, rozetY, rozetG, 13, 6);
    ctx.fillStyle = '#b57c1e';
    ctx.fill();
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fffdf7';
    ctx.fillText(rozetMetni, rozetX + rozetG / 2, rozetY + 6.7);
  }

  // Aktif Kuşatma İlerleme Çubuğu ve acil uyarı rozeti
  if (yerlesim.kusatmaDurumu) {
    const ks = yerlesim.kusatmaDurumu;
    const cubukG = 72;
    const cubukY = yerlesim.tur === 'sehir' ? -56 : yerlesim.tur === 'kale' ? -52 : -34;
    const yuzde = Math.max(0, Math.min(100, ks.ilerlemeYuzdesi ?? 0));

    // Arka kutu
    yuvarlakDikdortgen(ctx, -cubukG / 2 - 4, cubukY - 14, cubukG + 8, 25, 4);
    ctx.fillStyle = 'rgba(28, 16, 14, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Kuşatma yazısı
    ctx.font = 'bold 8.8px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fca5a5';
    ctx.fillText(`⚔ Kuşatma: ${ks.kalanGun}g`, 0, cubukY - 6.5);

    // İlerleme çubuğu
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(-cubukG / 2, cubukY + 1, cubukG, 5.5);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-cubukG / 2, cubukY + 1, (cubukG * yuzde) / 100, 5.5);
  }

  ctx.restore();
}

function rotaCiz(ctx, ordu, krallik, zamanSaniye) {
  if (!ordu.rotaNoktalari || ordu.rotaNoktalari.length === 0) return;

  const oyuncuMu = ordu.oyuncuOrdusuMu;
  if (!oyuncuMu) return; // Kalabalık olmaması için yalnızca oyuncu ordusunun rotası çizilir

  const saldiriRotasiMi = Boolean(
    ordu.saldiriHedefiOrduId || ordu.saldiriHedefiYerlesimId
  );
  const cizgiRengi = saldiriRotasiMi ? '#b91c1c' : krallik.renk;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ordu.x, ordu.y);
  for (const nokta of ordu.rotaNoktalari) {
    ctx.lineTo(nokta.x, nokta.y);
  }

  // Yumuşak arka şerit
  ctx.strokeStyle = 'rgba(247, 241, 227, 0.72)';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Hareketli kesikli rota çizgisi
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -zamanSaniye * 34;
  ctx.strokeStyle = cizgiRengi;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.setLineDash([]);

  // Hedef nokta halkası ve işaretçi
  const hedef = ordu.rotaNoktalari[ordu.rotaNoktalari.length - 1];
  const nabiz = 9 + Math.sin(zamanSaniye * 6) * 2.5;

  ctx.beginPath();
  ctx.arc(hedef.x, hedef.y, nabiz, 0, Math.PI * 2);
  ctx.fillStyle = saldiriRotasiMi
    ? 'rgba(254, 226, 226, 0.45)'
    : 'rgba(255, 250, 236, 0.35)';
  ctx.fill();
  ctx.strokeStyle = cizgiRengi;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(hedef.x, hedef.y, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = cizgiRengi;
  ctx.fill();

  ctx.restore();
}

function hedefEfektiCiz(ctx, efekt, krallik) {
  if (!efekt || efekt.kalan <= 0) return;
  const ilerleme = 1 - efekt.kalan / efekt.sure;
  const yaricap = 8 + ilerleme * 28;
  const saydamlik = Math.max(0, 1 - ilerleme);

  ctx.save();
  ctx.globalAlpha = saydamlik * 0.85;
  ctx.beginPath();
  ctx.arc(efekt.x, efekt.y, yaricap, 0, Math.PI * 2);
  ctx.strokeStyle = krallik.renk;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function orduCiz(
  ctx,
  ordu,
  krallik,
  komutModuAktif,
  zamanSaniye,
  dipStatu,
  seciliVeyaHedefMi = false
) {
  const hareketliMi = ordu.rotaNoktalari && ordu.rotaNoktalari.length > 0;
  const salinim = hareketliMi ? Math.sin(zamanSaniye * 9.5 + ordu.x * 0.05) * 1.4 : 0;
  const karaOrduMu = ordu.krallikId === 'kara_ordu' || Boolean(ordu.karaOrduMu);

  ctx.save();
  ctx.translate(ordu.x, ordu.y + salinim);

  if (seciliVeyaHedefMi && !ordu.oyuncuOrdusuMu) {
    const hedefR = 23 + Math.sin(zamanSaniye * 8) * 2;
    ctx.beginPath();
    ctx.arc(0, 1, hedefR, 0, Math.PI * 2);
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (karaOrduMu) {
    ctx.scale(1.18, 1.18);

    // Kara Ordu etrafında koyu duman halkaları ve kızıl kıvılcım izleri
    for (let i = 0; i < 4; i++) {
      const faz = zamanSaniye * 2.2 + i * 1.57 + ordu.x * 0.02;
      const yukselme = (faz % 2.4) / 2.4;
      const dx = Math.sin(faz * 1.8) * (7 + i * 2.5);
      const dy = 6 - yukselme * 24;
      ctx.beginPath();
      ctx.arc(dx, dy, 4 + yukselme * 5.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(20, 16, 18, ${(0.34 * (1 - yukselme)).toFixed(2)})`;
      ctx.fill();
    }
    for (let k = 0; k < 3; k++) {
      const a = zamanSaniye * 3.8 + k * 2.1;
      const kx = Math.cos(a) * (13 + (k % 2) * 4);
      const ky = Math.sin(a * 1.3) * 8 - 4;
      ctx.beginPath();
      ctx.arc(kx, ky, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#f97316';
      ctx.fill();
    }
  }

  // Oyuncu ordusu seçim/komut halkası
  if (karaOrduMu) {
    ctx.beginPath();
    ctx.arc(0, 1, 20 + Math.sin(zamanSaniye * 6.5) * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(127, 29, 29, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (ordu.oyuncuOrdusuMu) {
    const halkaR = komutModuAktif ? 22 + Math.sin(zamanSaniye * 7) * 2.2 : 19;
    ctx.beginPath();
    ctx.arc(0, 2, halkaR, 0, Math.PI * 2);
    ctx.strokeStyle = komutModuAktif ? '#d97706' : 'rgba(217, 155, 38, 0.72)';
    ctx.lineWidth = komutModuAktif ? 2.8 : 1.8;
    ctx.stroke();
  } else if (dipStatu === 'Hanedan İttifakı') {
    ctx.beginPath();
    ctx.arc(0, 1, 19 + Math.sin(zamanSaniye * 4.5) * 0.9, 0, Math.PI * 2);
    ctx.strokeStyle = '#d99b26';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (dipStatu === 'Müttefik') {
    ctx.beginPath();
    ctx.arc(0, 1, 18, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(47, 107, 79, 0.8)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  } else if (dipStatu === 'Saldırmazlık Paktı') {
    ctx.beginPath();
    ctx.arc(0, 1, 18, 0, Math.PI * 2);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(31, 78, 120, 0.7)';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (dipStatu === 'Savaşta') {
    ctx.beginPath();
    ctx.arc(0, 1, 18.5 + Math.sin(zamanSaniye * 6) * 1.2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // Zemin gölgesi
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.28)';
  ctx.fill();

  // Çapraz mızrak direği
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(10, 10);
  ctx.moveTo(10, -14);
  ctx.lineTo(-10, 10);
  ctx.strokeStyle = '#5c4632';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Sancak / Kalkan rozeti (ana gövde)
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(13, -10);
  ctx.lineTo(11.5, 4);
  ctx.quadraticCurveTo(8, 11, 0, 14);
  ctx.quadraticCurveTo(-8, 11, -11.5, 4);
  ctx.lineTo(-13, -10);
  ctx.closePath();
  ctx.fillStyle = karaOrduMu ? '#141416' : krallik.renk;
  ctx.fill();
  ctx.strokeStyle = karaOrduMu
    ? '#dc2626'
    : ordu.oyuncuOrdusuMu
    ? '#f3d27a'
    : '#2b2118';
  ctx.lineWidth = karaOrduMu || ordu.oyuncuOrdusuMu ? 2.2 : 1.5;
  ctx.stroke();

  // Kalkan içi ince çerçeve
  ctx.beginPath();
  ctx.moveTo(0, -11.5);
  ctx.lineTo(9.5, -7.5);
  ctx.lineTo(8.5, 3);
  ctx.quadraticCurveTo(5.8, 8.2, 0, 10.6);
  ctx.quadraticCurveTo(-5.8, 8.2, -8.5, 3);
  ctx.lineTo(-9.5, -7.5);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Oyuncu ordusu için küçük üst taç/elmas simgesi
  if (ordu.oyuncuOrdusuMu) {
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(4.5, -18.5);
    ctx.lineTo(0, -14);
    ctx.lineTo(-4.5, -18.5);
    ctx.closePath();
    ctx.fillStyle = '#e5a934';
    ctx.fill();
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Asker sayısı yazısı
  ctx.font = 'bold 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fffdf7';
  ctx.fillText(String(ordu.askerSayisi), 0, 0.5);

  // Kale Beyi veya Kara Ordu rozeti
  if (karaOrduMu) {
    yuvarlakDikdortgen(ctx, -20, -26, 40, 10.5, 4);
    ctx.fillStyle = '#450a0a';
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 0.95;
    ctx.stroke();
    ctx.font = 'bold 6.8px "Segoe UI", sans-serif';
    ctx.fillStyle = '#fecaca';
    ctx.fillText('KARA ORDU', 0, -20.5);
  } else if (ordu.beyOrdusuMu) {
    yuvarlakDikdortgen(ctx, -14, -25, 28, 10.5, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.font = 'bold 7.2px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('BEY', 0, -19.5);
  }

  // Ordunun yanında net okunabilir heraldik kalkan arması
  canvasArmaCiz(ctx, ordu.krallikId, -18, -11, 16);

  ctx.restore();
}

function madenCiz(ctx, maden) {
  const altinMi = maden.tur === 'altin';
  ctx.save();
  ctx.translate(maden.x, maden.y);

  // Taban gölgesi
  ctx.beginPath();
  ctx.ellipse(0, 8, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.22)';
  ctx.fill();

  // Kaya ağzı
  ctx.beginPath();
  ctx.moveTo(-14, 7);
  ctx.lineTo(-9, -8);
  ctx.lineTo(0, -13);
  ctx.lineTo(10, -7);
  ctx.lineTo(14, 7);
  ctx.closePath();
  ctx.fillStyle = '#8b8378';
  ctx.fill();
  ctx.strokeStyle = '#3b2e22';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Maden tüneli
  ctx.beginPath();
  ctx.arc(0, 4, 5.5, Math.PI, 0, false);
  ctx.lineTo(5.5, 7);
  ctx.lineTo(-5.5, 7);
  ctx.closePath();
  ctx.fillStyle = '#26201a';
  ctx.fill();

  // Cevher parıltıları (altın veya demir)
  const renk = altinMi ? '#f0b429' : '#94a3b8';
  ctx.fillStyle = renk;
  for (const [cx, cy, r] of [
    [-7, -1, 2.5],
    [6, -2, 2.3],
    [1, -7, 2.2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2118';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  // Sahibi varsa heraldik arma
  if (maden.krallikId && KRALLIK_HARITASI[maden.krallikId]) {
    canvasArmaCiz(ctx, maden.krallikId, 13, -10, 14);
  }

  // Küçük isim etiketi
  ctx.font = 'bold 9px "Segoe UI", sans-serif';
  const gen = ctx.measureText(maden.ad).width + 10;
  yuvarlakDikdortgen(ctx, -gen / 2, 10, gen, 12.5, 3);
  ctx.fillStyle = altinMi ? 'rgba(254, 243, 199, 0.92)' : 'rgba(226, 232, 240, 0.92)';
  ctx.fill();
  ctx.strokeStyle = altinMi ? '#b45309' : '#475569';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2b2118';
  ctx.fillText(maden.ad, 0, 16.4);

  ctx.restore();
}

function kervanCiz(ctx, kervan, zamanSaniye) {
  const krallik = KRALLIK_HARITASI[kervan.kaynakKrallikId];
  const salinim = Math.sin(zamanSaniye * 7 + kervan.x * 0.05) * 0.9;
  ctx.save();
  ctx.translate(kervan.x, kervan.y + salinim);

  // Gölge
  ctx.beginPath();
  ctx.ellipse(0, 6, 10, 3.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.24)';
  ctx.fill();

  // Ahşap araba gövdesi
  ctx.fillStyle = '#8b5e34';
  ctx.strokeStyle = '#3b2410';
  ctx.lineWidth = 1;
  ctx.fillRect(-8, -1, 16, 5);
  ctx.strokeRect(-8, -1, 16, 5);

  // Bez tente
  ctx.beginPath();
  ctx.arc(0, -1, 6.5, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = '#faf3e0';
  ctx.fill();
  ctx.stroke();

  // Tekerlekler
  ctx.fillStyle = '#3b2410';
  ctx.beginPath();
  ctx.arc(-5, 5, 2.2, 0, Math.PI * 2);
  ctx.arc(5, 5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Küçük krallık flaması
  ctx.beginPath();
  ctx.moveTo(6, -1);
  ctx.lineTo(6, -11);
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = krallik?.renk || '#b57c1e';
  ctx.fillRect(6, -11, 6, 4);

  ctx.restore();
}

function paraliAskerKampiCiz(ctx, kamp, zamanSaniye) {
  ctx.save();
  ctx.translate(kamp.x, kamp.y);

  // Zemin gölgesi
  ctx.beginPath();
  ctx.ellipse(0, 10, 22, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.28)';
  ctx.fill();

  // Büyük paralı asker otağı / çadırı
  ctx.beginPath();
  ctx.moveTo(-17, 9);
  ctx.lineTo(-12, -6);
  ctx.lineTo(0, -15);
  ctx.lineTo(12, -6);
  ctx.lineTo(17, 9);
  ctx.closePath();
  ctx.fillStyle = '#e5dcc7';
  ctx.fill();
  ctx.strokeStyle = '#3b2e22';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Renkli çadır şeridi ve giriş
  ctx.fillStyle = kamp.renk || '#b57c1e';
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.lineTo(0, -15);
  ctx.lineTo(12, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2b1b14';
  ctx.beginPath();
  ctx.moveTo(-4, 9);
  ctx.lineTo(0, 0);
  ctx.lineTo(4, 9);
  ctx.closePath();
  ctx.fill();

  // Titreşen kamp ateşi
  const alev = 1 + Math.sin(zamanSaniye * 11 + kamp.x) * 0.18;
  ctx.beginPath();
  ctx.arc(17, 5, 3.6 * alev, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(234, 88, 12, 0.85)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(17, 4.5, 2 * alev, 0, Math.PI * 2);
  ctx.fillStyle = '#fde047';
  ctx.fill();

  // Kamp sancağı
  ctx.beginPath();
  ctx.moveTo(-16, 9);
  ctx.lineTo(-16, -21);
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ucgenSancakCiz(ctx, -16, -20.5, 13, 7, kamp.renk || '#d99b26', zamanSaniye, kamp.x * 0.02);

  // Koyu etiket + stok rozeti
  const yazi = `${kamp.ad} (${kamp.stok}/${kamp.maksStok})`;
  ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
  const gen = Math.max(82, ctx.measureText(yazi).width + 14);
  yuvarlakDikdortgen(ctx, -gen / 2, 13, gen, 15, 4);
  ctx.fillStyle = 'rgba(28, 22, 18, 0.86)';
  ctx.fill();
  ctx.strokeStyle = kamp.renk || '#d99b26';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(yazi, 0, 20.8);

  ctx.restore();
}

function haydutKampiCiz(ctx, kamp, zamanSaniye) {
  ctx.save();
  ctx.translate(kamp.x, kamp.y);

  // Hafif vergi cezası etki alanı halkası
  ctx.beginPath();
  ctx.arc(0, 0, HAYDUT_ETKI_MESAFESI, 0, Math.PI * 2);
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(153, 27, 27, 0.16)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.setLineDash([]);

  // Gölge
  ctx.beginPath();
  ctx.ellipse(0, 8, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.25)';
  ctx.fill();

  // Kırmızı çadır
  ctx.beginPath();
  ctx.moveTo(-12, 7);
  ctx.lineTo(-3, -10);
  ctx.lineTo(6, 7);
  ctx.closePath();
  ctx.fillStyle = '#991b1b';
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Çadır girişi
  ctx.beginPath();
  ctx.moveTo(-5.5, 7);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-0.5, 7);
  ctx.closePath();
  ctx.fillStyle = '#2b1b14';
  ctx.fill();

  // Titreşen kamp ateşi
  const alev = 1 + Math.sin(zamanSaniye * 14 + kamp.x) * 0.2;
  ctx.beginPath();
  ctx.arc(10, 5, 3.6 * alev, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(234, 88, 12, 0.85)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 4.5, 2 * alev, 0, Math.PI * 2);
  ctx.fillStyle = '#fde047';
  ctx.fill();

  // Etiket
  ctx.font = 'bold 9px "Segoe UI", sans-serif';
  const metin = `Haydut (${kamp.askerSayisi})`;
  const gen = ctx.measureText(metin).width + 10;
  yuvarlakDikdortgen(ctx, -gen / 2, 10, gen, 12.5, 3);
  ctx.fillStyle = 'rgba(254, 226, 226, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7f1d1d';
  ctx.fillText(metin, 0, 16.4);

  ctx.restore();
}

function karYagisiCiz(ctx, ekranGenislik, ekranYukseklik, zamanSaniye) {
  ctx.save();
  ctx.fillStyle = 'rgba(248, 250, 252, 0.68)';
  const adet = 55;
  for (let i = 0; i < adet; i++) {
    const hiz = 24 + (i % 5) * 9;
    const x =
      ((i * 197 + zamanSaniye * (14 + (i % 4) * 5)) % (ekranGenislik + 40)) - 20;
    const y = ((i * 131 + zamanSaniye * hiz) % (ekranYukseklik + 40)) - 20;
    const r = 1.4 + (i % 3) * 0.7;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Canlı oyun sahnesini her karede Canvas'a çizer.
 */
export function sahneyiCiz(ctx, ekranGenislik, ekranYukseklik, dpr, durum, zamanSaniye) {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Arka plan deniz rengi (harita kenarı dışına taşılırsa uyumlu görünür)
  ctx.fillStyle = '#5b889e';
  ctx.fillRect(0, 0, ekranGenislik, ekranYukseklik);

  // Kamera dönüşümü
  const { x: kamX, y: kamY, olcek } = durum.kamera;
  ctx.translate(ekranGenislik / 2, ekranYukseklik / 2);
  ctx.scale(olcek, olcek);
  ctx.translate(-kamX, -kamY);

  // 1) Önbelleğe alınmış parşömen arazi
  if (durum.araziTuvali) {
    ctx.drawImage(durum.araziTuvali, 0, 0);
  }

  // 1.5) Denizde yavaşça parlayan küçük dalga çizgileri
  if (durum.harita) {
    denizDalgalariCiz(ctx, durum.harita, zamanSaniye);
  }

  // 1.7) Hareket eden orduların arkasında hafif toz parçacıkları
  if (Array.isArray(durum.haritaTozlari)) {
    ctx.save();
    for (const toz of durum.haritaTozlari) {
      const a = Math.max(0, toz.omur / Math.max(0.1, toz.maksOmur));
      ctx.beginPath();
      ctx.arc(toz.x, toz.y, toz.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(218, 202, 174, ${(a * 0.48).toFixed(2)})`;
      ctx.fill();
    }
    ctx.restore();
  }

  // 2) Rotalar ve tıklama efekti
  for (const ordu of durum.ordular) {
    const krallik = KRALLIK_HARITASI[ordu.krallikId];
    if (krallik) {
      rotaCiz(ctx, ordu, krallik, zamanSaniye);
    }
  }
  if (durum.hedefEfekti) {
    const oyuncuKrallik = KRALLIK_TANIMLARI[0];
    hedefEfektiCiz(ctx, durum.hedefEfekti, oyuncuKrallik);
  }

  // 3) Yerleşimler (Kaleler ve Köyler)
  const esKrallikId = durum.hanedanDurumu?.evliMi
    ? durum.hanedanDurumu.esKrallikId
    : null;
  for (const yer of durum.harita.yerlesimler) {
    const krallik = KRALLIK_HARITASI[yer.krallikId];
    if (!krallik) continue;
    yerlesimCiz(
      ctx,
      yer,
      krallik,
      durum.seciliYerlesimId === yer.id,
      durum.uzerindekiYerlesimId === yer.id,
      zamanSaniye
    );
    // Eşin krallığının başkentinin yanında küçük altın kalp/taç ikonu
    if (
      esKrallikId &&
      yer.krallikId === esKrallikId &&
      (yer.tur === 'sehir' || yer.tur === 'kale')
    ) {
      const ix = yer.x + 26;
      const iy = yer.y - 24 + Math.sin(zamanSaniye * 3.5) * 1.4;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = '#d99b26';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Küçük altın kalp
      ctx.beginPath();
      ctx.moveTo(0, 4.2);
      ctx.bezierCurveTo(-5.8, 0.8, -5.8, -4.2, -2.5, -4.2);
      ctx.bezierCurveTo(-0.8, -4.2, 0, -2.8, 0, -2);
      ctx.bezierCurveTo(0, -2.8, 0.8, -4.2, 2.5, -4.2);
      ctx.bezierCurveTo(5.8, -4.2, 5.8, 0.8, 0, 4.2);
      ctx.closePath();
      ctx.fillStyle = '#d99b26';
      ctx.fill();
      ctx.strokeStyle = '#78480a';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3.4) Stratejik Madenler
  for (const maden of durum.harita?.madenler || []) {
    madenCiz(ctx, maden);
  }

  // 3.45) Paralı Asker Kampları
  for (const kamp of durum.harita?.paraliAskerKamplari || []) {
    paraliAskerKampiCiz(ctx, kamp, zamanSaniye);
  }

  // 3.5) Haydut Kampları
  for (const kamp of durum.haydutKamplari || []) {
    haydutKampiCiz(ctx, kamp, zamanSaniye);
  }

  // 3.6) Ticaret Kervanları
  for (const kervan of durum.kervanlar || []) {
    kervanCiz(ctx, kervan, zamanSaniye);
  }

  // 4) Ordular (oyuncu ordusu her zaman en üstte çizilir)
  const oyuncuOrdusuRef = durum.ordular.find((o) => o.oyuncuOrdusuMu);
  const siraliOrdular = [...durum.ordular].sort(
    (a, b) => (a.oyuncuOrdusuMu ? 1 : 0) - (b.oyuncuOrdusuMu ? 1 : 0)
  );
  for (const ordu of siraliOrdular) {
    const krallik = KRALLIK_HARITASI[ordu.krallikId];
    if (!krallik) continue;
    const dipStatu = ordu.oyuncuOrdusuMu
      ? null
      : durum.diplomasiDurumu?.[ordu.krallikId]?.statu || 'Tarafsız';
    const seciliVeyaHedefMi =
      durum.seciliOrduId === ordu.id ||
      durum.uzerindekiOrduId === ordu.id ||
      oyuncuOrdusuRef?.saldiriHedefiOrduId === ordu.id;
    orduCiz(
      ctx,
      ordu,
      krallik,
      durum.orduKomutModu,
      zamanSaniye,
      dipStatu,
      seciliVeyaHedefMi
    );
  }

  // 5) Kuşatma / çatışma olan bölgelerde çapraz kılıç ve duman efekti
  catismaEfektleriCiz(ctx, durum.catismaEfektleri, zamanSaniye);

  ctx.restore();

  // 6) Kış mevsiminde hafif kar yağışı animasyonu (ekran uzayında)
  const mevsim = tarihBilgisiAl(durum.toplamGun || 1).mevsim;
  if (mevsim === 'Kış') {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    karYagisiCiz(ctx, ekranGenislik, ekranYukseklik, zamanSaniye);
    ctx.restore();
  }
}
