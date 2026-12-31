import {
  DENIZ_SEVIYESI,
  HARITA_GENISLIK,
  HARITA_YUKSEKLIK,
  IZGARA_BOYUTU,
  IZGARA_SATIR,
  IZGARA_SUTUN,
  KRALLIK_TANIMLARI,
} from '../sabitler/krallikVerileri.js';
import {
  varsayilanBinaSeviyeleri,
  yerlesimIstatistikleriniSenkronla,
} from '../veri/binaVerileri.js';
import { gurultuOlustur, tohumluRastgele } from './gurultu.js';

function mesafe(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function aralikta(deger, alt, ust) {
  return Math.max(alt, Math.min(ust, deger));
}

function tamSayiAraligi(rastgele, alt, ust) {
  return Math.floor(rastgele() * (ust - alt + 1)) + alt;
}

function sec(rastgele, liste) {
  return liste[Math.floor(rastgele() * liste.length)];
}

function karistir(rastgele, liste) {
  const kopya = [...liste];
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    const gecici = kopya[i];
    kopya[i] = kopya[j];
    kopya[j] = gecici;
  }
  return kopya;
}

function chaikinYumusat(noktalar, tekrar = 2) {
  if (noktalar.length < 3) return noktalar;
  let sonuc = noktalar;
  for (let t = 0; t < tekrar; t++) {
    const yeni = [sonuc[0]];
    for (let i = 0; i < sonuc.length - 1; i++) {
      const p0 = sonuc[i];
      const p1 = sonuc[i + 1];
      yeni.push({
        x: p0.x * 0.75 + p1.x * 0.25,
        y: p0.y * 0.75 + p1.y * 0.25,
      });
      yeni.push({
        x: p0.x * 0.25 + p1.x * 0.75,
        y: p0.y * 0.25 + p1.y * 0.75,
      });
    }
    yeni.push(sonuc[sonuc.length - 1]);
    sonuc = yeni;
  }
  return sonuc;
}

/**
 * Bilineer enterpolasyon ile herhangi bir (x, y) noktasının yüksekliğini döndürür.
 */
export function yukseklikAl(harita, x, y) {
  const gx = aralikta(x / IZGARA_BOYUTU, 0, IZGARA_SUTUN - 1.001);
  const gy = aralikta(y / IZGARA_BOYUTU, 0, IZGARA_SATIR - 1.001);
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;

  const y00 = harita.yukseklikIzgarasi[iy * IZGARA_SUTUN + ix];
  const y10 = harita.yukseklikIzgarasi[iy * IZGARA_SUTUN + ix + 1];
  const y01 = harita.yukseklikIzgarasi[(iy + 1) * IZGARA_SUTUN + ix];
  const y11 = harita.yukseklikIzgarasi[(iy + 1) * IZGARA_SUTUN + ix + 1];

  const ust = y00 * (1 - fx) + y10 * fx;
  const alt = y01 * (1 - fx) + y11 * fx;
  return ust * (1 - fy) + alt * fy;
}

export function nemAl(harita, x, y) {
  const ix = aralikta(Math.floor(x / IZGARA_BOYUTU), 0, IZGARA_SUTUN - 1);
  const iy = aralikta(Math.floor(y / IZGARA_BOYUTU), 0, IZGARA_SATIR - 1);
  return harita.nemIzgarasi[iy * IZGARA_SUTUN + ix];
}

export function karaMi(harita, x, y) {
  if (x < 0 || y < 0 || x >= HARITA_GENISLIK || y >= HARITA_YUKSEKLIK) return false;
  return yukseklikAl(harita, x, y) >= DENIZ_SEVIYESI;
}

let sonAktifHarita = null;

/**
 * Verilen dünya koordinatının (x, y) savaş arazi türünü tespit eder.
 * Hem araziTuruGetir(harita, x, y) hem de araziTuruGetir(x, y) çağrısını destekler.
 */
export function araziTuruGetir(haritaVeyaX, xVeyaY, yOpsiyonel) {
  let harita;
  let x;
  let y;
  if (haritaVeyaX && typeof haritaVeyaX === 'object' && haritaVeyaX.yukseklikIzgarasi) {
    harita = haritaVeyaX;
    x = Number(xVeyaY) || 0;
    y = Number(yOpsiyonel) || 0;
  } else {
    harita = sonAktifHarita;
    x = Number(haritaVeyaX) || 0;
    y = Number(xVeyaY) || 0;
  }

  if (!harita) return 'acik_ova';

  const enlem = aralikta(y / HARITA_YUKSEKLIK, 0, 1);
  const h = yukseklikAl(harita, x, y);
  const n = nemAl(harita, x, y);
  const dogalEnlem = enlem + (n - 0.5) * 0.14;

  let enYakinOrman = Infinity;
  let yakinOrmanSayisi = 0;
  for (const orman of harita.ormanlar || []) {
    const m = mesafe(x, y, orman.x, orman.y);
    if (m < enYakinOrman) enYakinOrman = m;
    if (m <= 95) yakinOrmanSayisi += 1;
  }

  let enYakinDag = Infinity;
  for (const dag of harita.daglar || []) {
    const m = mesafe(x, y, dag.x, dag.y);
    if (m < enYakinDag) enYakinDag = m;
  }

  if (enYakinOrman <= 48 && dogalEnlem >= 0.3 && enYakinOrman < enYakinDag) {
    return 'orman';
  }
  if (dogalEnlem < 0.32) {
    return 'karli_yayla';
  }
  if (enYakinDag <= 74 || h >= 0.57) {
    return 'tepe';
  }
  if (enYakinOrman <= 68 || (yakinOrmanSayisi >= 2 && n >= 0.48)) {
    return 'orman';
  }
  if (dogalEnlem > 0.66) {
    return 'bozkir';
  }
  return 'acik_ova';
}

export function anaKitadaMi(harita, x, y) {
  const ix = aralikta(Math.floor(x / IZGARA_BOYUTU), 0, IZGARA_SUTUN - 1);
  const iy = aralikta(Math.floor(y / IZGARA_BOYUTU), 0, IZGARA_SATIR - 1);
  return harita.anaKitaMaskesi[iy * IZGARA_SUTUN + ix] === 1;
}

/**
 * Verilen nokta denizdeyse veya ana kıta dışındaysa en yakın ana kıta kıyı noktasını bulur.
 */
export function enYakinKaraNoktasiBul(harita, x, y) {
  const temizX = aralikta(x, 30, HARITA_GENISLIK - 30);
  const temizY = aralikta(y, 30, HARITA_YUKSEKLIK - 30);
  if (anaKitadaMi(harita, temizX, temizY) && yukseklikAl(harita, temizX, temizY) >= DENIZ_SEVIYESI + 0.015) {
    return { x: temizX, y: temizY };
  }

  const merkezIx = aralikta(Math.floor(temizX / IZGARA_BOYUTU), 0, IZGARA_SUTUN - 1);
  const merkezIy = aralikta(Math.floor(temizY / IZGARA_BOYUTU), 0, IZGARA_SATIR - 1);

  let enIyiX = harita.kitaMerkezi.x;
  let enIyiY = harita.kitaMerkezi.y;
  let enIyiMesafeKare = Infinity;

  for (let yaricap = 1; yaricap <= 90; yaricap++) {
    let bulundu = false;
    const minX = Math.max(2, merkezIx - yaricap);
    const maksX = Math.min(IZGARA_SUTUN - 3, merkezIx + yaricap);
    const minY = Math.max(2, merkezIy - yaricap);
    const maksY = Math.min(IZGARA_SATIR - 3, merkezIy + yaricap);

    for (let iy = minY; iy <= maksY; iy++) {
      for (let ix = minX; ix <= maksX; ix++) {
        if (iy !== minY && iy !== maksY && ix !== minX && ix !== maksX) continue;
        const idx = iy * IZGARA_SUTUN + ix;
        if (
          harita.anaKitaMaskesi[idx] === 1 &&
          harita.yukseklikIzgarasi[idx] >= DENIZ_SEVIYESI + 0.025
        ) {
          const wx = ix * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
          const wy = iy * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
          const dx = wx - temizX;
          const dy = wy - temizY;
          const m2 = dx * dx + dy * dy;
          if (m2 < enIyiMesafeKare) {
            enIyiMesafeKare = m2;
            enIyiX = wx;
            enIyiY = wy;
            bulundu = true;
          }
        }
      }
    }
    if (bulundu) break;
  }

  return { x: enIyiX, y: enIyiY };
}

function hatTamamenKaraMi(harita, ax, ay, bx, by, adimUzunlugu = 14) {
  const toplamMesafe = mesafe(ax, ay, bx, by);
  const adimSayisi = Math.max(1, Math.ceil(toplamMesafe / adimUzunlugu));
  for (let i = 1; i < adimSayisi; i++) {
    const t = i / adimSayisi;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    if (yukseklikAl(harita, x, y) < DENIZ_SEVIYESI + 0.008) {
      return false;
    }
  }
  return true;
}

/**
 * Kara üzerinde A* ile doğal rota bulur (120x80 seyrek ızgara + string-pulling sadeleştirme).
 */
export function karaYoluBul(harita, baslangic, bitis, yumusat = false) {
  const guvenliBitis = enYakinKaraNoktasiBul(harita, bitis.x, bitis.y);
  const mes = mesafe(baslangic.x, baslangic.y, guvenliBitis.x, guvenliBitis.y);
  if (mes < 8) return [guvenliBitis];

  if (hatTamamenKaraMi(harita, baslangic.x, baslangic.y, guvenliBitis.x, guvenliBitis.y)) {
    return [guvenliBitis];
  }

  const seyrekBoyut = 20;
  const sutun = Math.floor(HARITA_GENISLIK / seyrekBoyut); // 120
  const satir = Math.floor(HARITA_YUKSEKLIK / seyrekBoyut); // 80
  const toplam = sutun * satir;

  const basX = aralikta(Math.floor(baslangic.x / seyrekBoyut), 0, sutun - 1);
  const basY = aralikta(Math.floor(baslangic.y / seyrekBoyut), 0, satir - 1);
  const bitX = aralikta(Math.floor(guvenliBitis.x / seyrekBoyut), 0, sutun - 1);
  const bitY = aralikta(Math.floor(guvenliBitis.y / seyrekBoyut), 0, satir - 1);

  const basIdx = basY * sutun + basX;
  const bitIdx = bitY * sutun + bitX;

  const gSkor = new Float32Array(toplam);
  const fSkor = new Float32Array(toplam);
  const onceki = new Int32Array(toplam);
  const kapali = new Uint8Array(toplam);
  const acikMi = new Uint8Array(toplam);

  gSkor.fill(Infinity);
  fSkor.fill(Infinity);
  onceki.fill(-1);

  // Basit ikili yığın (min-heap) ile hızlı A*
  const yigin = [];
  function yiginaEkle(idx, f) {
    yigin.push({ idx, f });
    let i = yigin.length - 1;
    while (i > 0) {
      const ebeveyn = (i - 1) >> 1;
      if (yigin[ebeveyn].f <= yigin[i].f) break;
      const g = yigin[ebeveyn];
      yigin[ebeveyn] = yigin[i];
      yigin[i] = g;
      i = ebeveyn;
    }
  }

  function yigindanCikar() {
    const enKucuk = yigin[0];
    const son = yigin.pop();
    if (yigin.length > 0) {
      yigin[0] = son;
      let i = 0;
      const uzunluk = yigin.length;
      while (true) {
        let hedef = i;
        const sol = (i << 1) + 1;
        const sag = sol + 1;
        if (sol < uzunluk && yigin[sol].f < yigin[hedef].f) hedef = sol;
        if (sag < uzunluk && yigin[sag].f < yigin[hedef].f) hedef = sag;
        if (hedef === i) break;
        const g = yigin[i];
        yigin[i] = yigin[hedef];
        yigin[hedef] = g;
        i = hedef;
      }
    }
    return enKucuk;
  }

  gSkor[basIdx] = 0;
  fSkor[basIdx] = Math.hypot(bitX - basX, bitY - basY);
  yiginaEkle(basIdx, fSkor[basIdx]);
  acikMi[basIdx] = 1;

  const yonler = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  let ulasildi = false;
  let iterasyon = 0;
  const maksIterasyon = 6500;

  while (yigin.length > 0 && iterasyon < maksIterasyon) {
    iterasyon++;
    const mevcut = yigindanCikar();
    const cur = mevcut.idx;
    if (kapali[cur]) continue;
    if (cur === bitIdx) {
      ulasildi = true;
      break;
    }
    kapali[cur] = 1;

    const cx = cur % sutun;
    const cy = Math.floor(cur / sutun);

    for (let k = 0; k < 8; k++) {
      const nx = cx + yonler[k][0];
      const ny = cy + yonler[k][1];
      if (nx < 0 || ny < 0 || nx >= sutun || ny >= satir) continue;
      const nIdx = ny * sutun + nx;
      if (kapali[nIdx]) continue;

      const wx = nx * seyrekBoyut + seyrekBoyut * 0.5;
      const wy = ny * seyrekBoyut + seyrekBoyut * 0.5;
      const h = yukseklikAl(harita, wx, wy);

      // Deniz hücreleri yüksek maliyetli (zorunlu olmadıkça geçilmez), yüksek dağlar hafif yavaş
      let araziMaliyeti = 1.0;
      if (h < DENIZ_SEVIYESI + 0.008) {
        araziMaliyeti = 18.0;
      } else if (h > 0.68) {
        araziMaliyeti = 1.65;
      } else if (h < DENIZ_SEVIYESI + 0.03) {
        araziMaliyeti = 1.15;
      }

      const yeniG = gSkor[cur] + yonler[k][2] * araziMaliyeti;
      if (yeniG < gSkor[nIdx]) {
        onceki[nIdx] = cur;
        gSkor[nIdx] = yeniG;
        const tahmin = Math.hypot(bitX - nx, bitY - ny);
        fSkor[nIdx] = yeniG + tahmin;
        yiginaEkle(nIdx, fSkor[nIdx]);
        acikMi[nIdx] = 1;
      }
    }
  }

  if (!ulasildi) {
    return [guvenliBitis];
  }

  const hamYol = [];
  let cur = bitIdx;
  while (cur !== -1 && cur !== basIdx) {
    const cx = cur % sutun;
    const cy = Math.floor(cur / sutun);
    hamYol.push({
      x: cx * seyrekBoyut + seyrekBoyut * 0.5,
      y: cy * seyrekBoyut + seyrekBoyut * 0.5,
    });
    cur = onceki[cur];
  }
  hamYol.reverse();
  if (hamYol.length === 0) return [guvenliBitis];
  hamYol[hamYol.length - 1] = guvenliBitis;

  // Görüş hattı (string-pulling) ile gereksiz kırıkları temizle
  const tamYol = [baslangic, ...hamYol];
  const sadelestirilmis = [];
  let i = 0;
  while (i < tamYol.length - 1) {
    let enUzak = i + 1;
    for (let j = tamYol.length - 1; j > i + 1; j--) {
      if (hatTamamenKaraMi(harita, tamYol[i].x, tamYol[i].y, tamYol[j].x, tamYol[j].y, 12)) {
        enUzak = j;
        break;
      }
    }
    sadelestirilmis.push(tamYol[enUzak]);
    i = enUzak;
  }

  if (yumusat && sadelestirilmis.length >= 2) {
    return chaikinYumusat([baslangic, ...sadelestirilmis], 2).slice(1);
  }
  return sadelestirilmis;
}

/**
 * BFS ile en büyük bağlantılı kara parçasını bulur.
 */
function anaKitayiBul(yukseklikIzgarasi) {
  const ziyaret = new Uint8Array(IZGARA_SUTUN * IZGARA_SATIR);
  let enBuyukBilesen = [];

  const kuyruk = new Int32Array(IZGARA_SUTUN * IZGARA_SATIR);

  for (let iy = 1; iy < IZGARA_SATIR - 1; iy++) {
    for (let ix = 1; ix < IZGARA_SUTUN - 1; ix++) {
      const basIdx = iy * IZGARA_SUTUN + ix;
      if (ziyaret[basIdx] || yukseklikIzgarasi[basIdx] < DENIZ_SEVIYESI) continue;

      let bas = 0;
      let son = 0;
      kuyruk[son++] = basIdx;
      ziyaret[basIdx] = 1;
      const bilesen = [];

      while (bas < son) {
        const cur = kuyruk[bas++];
        bilesen.push(cur);
        const cx = cur % IZGARA_SUTUN;
        const cy = Math.floor(cur / IZGARA_SUTUN);

        const komsular = [cur - 1, cur + 1, cur - IZGARA_SUTUN, cur + IZGARA_SUTUN];
        if (cx > 0 && !ziyaret[komsular[0]] && yukseklikIzgarasi[komsular[0]] >= DENIZ_SEVIYESI) {
          ziyaret[komsular[0]] = 1;
          kuyruk[son++] = komsular[0];
        }
        if (
          cx < IZGARA_SUTUN - 1 &&
          !ziyaret[komsular[1]] &&
          yukseklikIzgarasi[komsular[1]] >= DENIZ_SEVIYESI
        ) {
          ziyaret[komsular[1]] = 1;
          kuyruk[son++] = komsular[1];
        }
        if (cy > 0 && !ziyaret[komsular[2]] && yukseklikIzgarasi[komsular[2]] >= DENIZ_SEVIYESI) {
          ziyaret[komsular[2]] = 1;
          kuyruk[son++] = komsular[2];
        }
        if (
          cy < IZGARA_SATIR - 1 &&
          !ziyaret[komsular[3]] &&
          yukseklikIzgarasi[komsular[3]] >= DENIZ_SEVIYESI
        ) {
          ziyaret[komsular[3]] = 1;
          kuyruk[son++] = komsular[3];
        }
      }

      if (bilesen.length > enBuyukBilesen.length) {
        enBuyukBilesen = bilesen;
      }
    }
  }

  const anaKitaMaskesi = new Uint8Array(IZGARA_SUTUN * IZGARA_SATIR);
  let toplamX = 0;
  let toplamY = 0;
  for (let i = 0; i < enBuyukBilesen.length; i++) {
    const idx = enBuyukBilesen[i];
    anaKitaMaskesi[idx] = 1;
    toplamX += (idx % IZGARA_SUTUN) * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
    toplamY += Math.floor(idx / IZGARA_SUTUN) * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
  }

  const sayi = Math.max(1, enBuyukBilesen.length);
  return {
    anaKitaMaskesi,
    kitaMerkezi: {
      x: toplamX / sayi,
      y: toplamY / sayi,
    },
    karaHucreSayisi: enBuyukBilesen.length,
  };
}

function nehirleriUret(harita, rastgele) {
  const adaylar = [];
  for (let iy = 12; iy < IZGARA_SATIR - 12; iy += 3) {
    for (let ix = 12; ix < IZGARA_SUTUN - 12; ix += 3) {
      const idx = iy * IZGARA_SUTUN + ix;
      if (harita.anaKitaMaskesi[idx] === 1 && harita.yukseklikIzgarasi[idx] > 0.62) {
        adaylar.push({
          x: ix * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5,
          y: iy * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5,
          h: harita.yukseklikIzgarasi[idx],
        });
      }
    }
  }

  adaylar.sort((a, b) => b.h - a.h);
  const nehirler = [];
  const hedefNehir = tamSayiAraligi(rastgele, 3, 5);
  const karisikUst = karistir(rastgele, adaylar.slice(0, Math.min(adaylar.length, 60)));

  for (const kaynak of karisikUst) {
    if (nehirler.length >= hedefNehir) break;
    let cokYakin = false;
    for (const mevcut of nehirler) {
      if (mesafe(kaynak.x, kaynak.y, mevcut.noktalar[0].x, mevcut.noktalar[0].y) < 350) {
        cokYakin = true;
        break;
      }
    }
    if (cokYakin) continue;

    const noktalar = [{ x: kaynak.x, y: kaynak.y }];
    let cx = kaynak.x;
    let cy = kaynak.y;
    let yonX = 0;
    let yonY = 0;
    let denizeUlasti = false;

    for (let adim = 0; adim < 95; adim++) {
      const mevcutH = yukseklikAl(harita, cx, cy);
      if (mevcutH < DENIZ_SEVIYESI - 0.01) {
        denizeUlasti = true;
        break;
      }

      let enIyiX = cx;
      let enIyiY = cy;
      let enDusukSkor = mevcutH;

      for (let k = 0; k < 12; k++) {
        const aci = (k / 12) * Math.PI * 2 + (rastgele() - 0.5) * 0.25;
        const adimMes = 22;
        const tx = cx + Math.cos(aci) * adimMes;
        const ty = cy + Math.sin(aci) * adimMes;
        if (tx < 20 || ty < 20 || tx > HARITA_GENISLIK - 20 || ty > HARITA_YUKSEKLIK - 20) continue;

        const th = yukseklikAl(harita, tx, ty);
        // Hafif momentum ve kıvrım ekle
        const momentumKatkisi = (Math.cos(aci) * yonX + Math.sin(aci) * yonY) * 0.015;
        const skor = th - momentumKatkisi + (rastgele() - 0.5) * 0.012;
        if (skor < enDusukSkor) {
          enDusukSkor = skor;
          enIyiX = tx;
          enIyiY = ty;
        }
      }

      if (mesafe(cx, cy, enIyiX, enIyiY) < 4) {
        // Çukurda takılı kalmasın: kıyıya doğru küçük bir itki
        const aci = Math.atan2(harita.kitaMerkezi.y - cy, harita.kitaMerkezi.x - cx) + Math.PI;
        enIyiX = cx + Math.cos(aci) * 20;
        enIyiY = cy + Math.sin(aci) * 20;
      }

      yonX = (enIyiX - cx) / 22;
      yonY = (enIyiY - cy) / 22;
      cx = enIyiX;
      cy = enIyiY;
      noktalar.push({ x: cx, y: cy });
    }

    if (denizeUlasti && noktalar.length >= 7) {
      nehirler.push({
        id: `nehir_${nehirler.length + 1}`,
        noktalar: chaikinYumusat(noktalar, 2),
      });
    }
  }

  return nehirler;
}

function bolgeTipiBul(yukseklik, nem) {
  if (yukseklik > 0.6) return 'Yayla';
  if (yukseklik < DENIZ_SEVIYESI + 0.08) return 'Kıyı';
  if (nem > 0.56) return 'Ormanlık';
  return 'Verimli Ova';
}

function yerlesimleriUret(harita, rastgele) {
  const yerlesimler = [];
  const karaAdaylari = [];

  // Kıyı yarımadaları, doğu ve güney uçları dahil tüm uygun ana kıta noktalarını tara
  for (let iy = 6; iy < IZGARA_SATIR - 6; iy += 2) {
    for (let ix = 6; ix < IZGARA_SUTUN - 6; ix += 2) {
      const idx = iy * IZGARA_SUTUN + ix;
      const h = harita.yukseklikIzgarasi[idx];
      if (harita.anaKitaMaskesi[idx] === 1 && h > DENIZ_SEVIYESI + 0.028 && h < 0.75) {
        const wx = ix * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
        const wy = iy * IZGARA_BOYUTU + IZGARA_BOYUTU * 0.5;
        const aci = Math.atan2(wy - harita.kitaMerkezi.y, wx - harita.kitaMerkezi.x);
        const merkezUzaklik = mesafe(wx, wy, harita.kitaMerkezi.x, harita.kitaMerkezi.y);
        karaAdaylari.push({ x: wx, y: wy, h, aci, merkezUzaklik });
      }
    }
  }

  function aciFarki(a, b) {
    let f = a - b;
    while (f > Math.PI) f -= Math.PI * 2;
    while (f < -Math.PI) f += Math.PI * 2;
    return Math.abs(f);
  }

  function enYakinYerlesimMesafesi(x, y, liste = yerlesimler) {
    let enKisa = Infinity;
    for (const mevcut of liste) {
      const m = mesafe(x, y, mevcut.x, mevcut.y);
      if (m < enKisa) enKisa = m;
    }
    return enKisa;
  }

  // 1) 5 Başkent Şehir yerleştir (her krallığa 1 Şehir)
  const sehirler = {};
  const krallikKaleleri = {};
  for (const krallik of KRALLIK_TANIMLARI) {
    let secilen = null;
    const mesafeEsikleri = [500, 440, 390, 340, 280];

    for (const minMesafe of mesafeEsikleri) {
      const skorlu = karaAdaylari
        .filter((aday) => enYakinYerlesimMesafesi(aday.x, aday.y) >= minMesafe)
        .map((aday) => {
          const fark = aciFarki(aday.aci, krallik.tercihAcisi);
          const mesafeTercihi = Math.abs(aday.merkezUzaklik - 620) / 620;
          const puan = fark * 2.0 + mesafeTercihi * 0.85 + rastgele() * 0.3;
          return { aday, puan };
        });

      if (skorlu.length > 0) {
        skorlu.sort((a, b) => a.puan - b.puan);
        secilen = skorlu[0].aday;
        break;
      }
    }

    if (!secilen) {
      secilen = { x: harita.kitaMerkezi.x, y: harita.kitaMerkezi.y, h: 0.5 };
    }

    const sehirAdi = sec(rastgele, krallik.sehirHavuzu || krallik.baskentHavuzu);
    const toplamGarnizon = tamSayiAraligi(rastgele, 90, 115);
    const piyadeSayisi = Math.round(toplamGarnizon * 0.58);
    const okcuSayisi = Math.round(toplamGarnizon * 0.3);
    const suvariSayisi = toplamGarnizon - piyadeSayisi - okcuSayisi;
    const temelAltin = tamSayiAraligi(rastgele, 54, 66);
    const temelErzak = tamSayiAraligi(rastgele, 14, 18);

    const sehirBinalari = varsayilanBinaSeviyeleri();
    sehirBinalari.sur = 1;
    sehirBinalari.pazar_ciftlik = 1;

    const sehir = {
      id: `sehir_${krallik.id}`,
      ad: sehirAdi,
      tur: 'sehir',
      krallikId: krallik.id,
      x: Math.round(secilen.x),
      y: Math.round(secilen.y),
      garnizon: toplamGarnizon,
      garnizonBirlikleri: {
        piyade: piyadeSayisi,
        okcu: okcuSayisi,
        suvari: suvariSayisi,
      },
      nufus: tamSayiAraligi(rastgele, 3150, 4450),
      temelAltin,
      temelErzak,
      gunlukAltin: temelAltin,
      gunlukErzak: temelErzak,
      bolgeTipi: bolgeTipiBul(secilen.h, nemAl(harita, secilen.x, secilen.y)),
      binaSeviyeleri: sehirBinalari,
      aktifInsaat: null,
      egitimKuyrugu: [],
      binalar: [],
    };
    yerlesimIstatistikleriniSenkronla(sehir);
    sehirler[krallik.id] = sehir;
    krallikKaleleri[krallik.id] = [];
    yerlesimler.push(sehir);
  }

  // 2) Her krallık için 2 Stratejik Kale yerleştir (toplam 10 kale: 1 iç cephe, 1 dış/kıyı sınır kalesi)
  for (const krallik of KRALLIK_TANIMLARI) {
    const sehir = sehirler[krallik.id];
    const kaleAdlari = karistir(rastgele, krallik.baskentHavuzu);

    for (let kIdx = 0; kIdx < 2; kIdx++) {
      let secilen = null;
      const esikler =
        kIdx === 0
          ? [
              { minSehir: 155, maksSehir: 360, minDiger: 150, maksAci: Math.PI * 0.42 },
              { minSehir: 130, maksSehir: 440, minDiger: 128, maksAci: Math.PI * 0.52 },
              { minSehir: 105, maksSehir: 540, minDiger: 108, maksAci: Math.PI },
            ]
          : [
              { minSehir: 180, maksSehir: 620, minDiger: 150, maksAci: Math.PI * 0.44 },
              { minSehir: 140, maksSehir: 720, minDiger: 126, maksAci: Math.PI * 0.55 },
              { minSehir: 105, maksSehir: 850, minDiger: 105, maksAci: Math.PI },
            ];

      for (const esik of esikler) {
        const uygunlar = karaAdaylari.filter((aday) => {
          const sehre = mesafe(aday.x, aday.y, sehir.x, sehir.y);
          if (sehre < esik.minSehir || sehre > esik.maksSehir) return false;
          if (aciFarki(aday.aci, krallik.tercihAcisi) > esik.maksAci) return false;
          // Başka bir krallığın başkentine kendi başkentinden daha yakın olmasın
          for (const digerKrallik of KRALLIK_TANIMLARI) {
            if (digerKrallik.id === krallik.id) continue;
            const dSehir = sehirler[digerKrallik.id];
            if (dSehir && mesafe(aday.x, aday.y, dSehir.x, dSehir.y) < sehre * 0.88) {
              return false;
            }
          }
          return enYakinYerlesimMesafesi(aday.x, aday.y) >= esik.minDiger;
        });

        if (uygunlar.length > 0) {
          if (kIdx === 0) {
            // İlk kale: kıta merkezine bakan stratejik savunma hattı
            uygunlar.sort(
              (a, b) =>
                mesafe(a.x, a.y, harita.kitaMerkezi.x, harita.kitaMerkezi.y) -
                mesafe(b.x, b.y, harita.kitaMerkezi.x, harita.kitaMerkezi.y)
            );
            secilen = uygunlar[Math.floor(rastgele() * Math.min(8, uygunlar.length))];
          } else {
            // İkinci kale: geniş boşlukları (doğu/güney/kıyı uçlarını) dolduran sınır hisarı
            uygunlar.sort(
              (a, b) =>
                enYakinYerlesimMesafesi(b.x, b.y) - enYakinYerlesimMesafesi(a.x, a.y)
            );
            secilen = uygunlar[Math.floor(rastgele() * Math.min(6, uygunlar.length))];
          }
          break;
        }
      }

      if (!secilen) {
        const yedekAdaylar = karaAdaylari
          .filter((aday) => enYakinYerlesimMesafesi(aday.x, aday.y) >= 98)
          .sort(
            (a, b) =>
              mesafe(a.x, a.y, sehir.x, sehir.y) - mesafe(b.x, b.y, sehir.x, sehir.y)
          );
        secilen = yedekAdaylar[0] || {
          x: sehir.x + (kIdx === 0 ? 145 : -145),
          y: sehir.y + 92,
          h: 0.52,
        };
      }

      const kaleAdi = kaleAdlari[kIdx] || `${krallik.ad} Hisarı ${kIdx + 1}`;
      const toplamGarnizon = tamSayiAraligi(rastgele, 105, 136);
      const piyadeSayisi = Math.round(toplamGarnizon * 0.6);
      const okcuSayisi = Math.round(toplamGarnizon * 0.3);
      const suvariSayisi = toplamGarnizon - piyadeSayisi - okcuSayisi;
      const temelAltin = tamSayiAraligi(rastgele, 24, 32);
      const temelErzak = tamSayiAraligi(rastgele, 10, 14);

      const kaleBinalari = varsayilanBinaSeviyeleri();
      kaleBinalari.sur = kIdx === 0 ? 2 : 1;
      kaleBinalari.kisla = 1;

      const kale = {
        id: kIdx === 0 ? `kale_${krallik.id}` : `kale_${krallik.id}_${kIdx + 1}`,
        ad: kaleAdi,
        tur: 'kale',
        krallikId: krallik.id,
        x: Math.round(secilen.x),
        y: Math.round(secilen.y),
        garnizon: toplamGarnizon,
        garnizonBirlikleri: {
          piyade: piyadeSayisi,
          okcu: okcuSayisi,
          suvari: suvariSayisi,
        },
        nufus: tamSayiAraligi(rastgele, 1400, 2050),
        temelAltin,
        temelErzak,
        gunlukAltin: temelAltin,
        gunlukErzak: temelErzak,
        bolgeTipi: bolgeTipiBul(secilen.h, nemAl(harita, secilen.x, secilen.y)),
        binaSeviyeleri: kaleBinalari,
        aktifInsaat: null,
        egitimKuyrugu: [],
        binalar: [],
      };
      yerlesimIstatistikleriniSenkronla(kale);
      krallikKaleleri[krallik.id].push(kale);
      yerlesimler.push(kale);
    }
  }

  // 3) Her krallık için 4 Köy yerleştir (toplam 20 köy -> genel toplam 35 yerleşim)
  // Doğu, güney ve kıyı bölgelerindeki geniş boşlukları aktif olarak doldurur.
  for (const krallik of KRALLIK_TANIMLARI) {
    const sehir = sehirler[krallik.id];
    const kaleler = krallikKaleleri[krallik.id];
    const koyAdlari = karistir(rastgele, krallik.koyHavuzu);
    const odaklar = [sehir, kaleler[0] || sehir, kaleler[1] || sehir, sehir];

    for (let k = 0; k < 4; k++) {
      const odak = odaklar[k];
      let secilen = null;
      const esikler = [
        { minOdak: 118, maksOdak: 460, minDiger: 126, maksAci: Math.PI * 0.45 },
        { minOdak: 105, maksOdak: 620, minDiger: 110, maksAci: Math.PI * 0.55 },
        { minOdak: 90, maksOdak: 820, minDiger: 94, maksAci: Math.PI },
      ];

      for (const esik of esikler) {
        const uygunlar = karaAdaylari.filter((aday) => {
          const mesOdak = mesafe(aday.x, aday.y, odak.x, odak.y);
          if (mesOdak < esik.minOdak || mesOdak > esik.maksOdak) return false;
          if (aciFarki(aday.aci, krallik.tercihAcisi) > esik.maksAci) return false;
          const kendiEnYakin = Math.min(
            mesafe(aday.x, aday.y, sehir.x, sehir.y),
            ...kaleler.map((kl) => mesafe(aday.x, aday.y, kl.x, kl.y))
          );
          for (const digerKrallik of KRALLIK_TANIMLARI) {
            if (digerKrallik.id === krallik.id) continue;
            const dSehir = sehirler[digerKrallik.id];
            if (dSehir && mesafe(aday.x, aday.y, dSehir.x, dSehir.y) < kendiEnYakin * 0.85) {
              return false;
            }
          }
          return enYakinYerlesimMesafesi(aday.x, aday.y) >= esik.minDiger;
        });

        if (uygunlar.length > 0) {
          // Boşluk doldurma ağırlıklı seçim: en yakın yerleşime uzaklığı büyük olan adayları öne al
          uygunlar.sort(
            (a, b) =>
              enYakinYerlesimMesafesi(b.x, b.y) - enYakinYerlesimMesafesi(a.x, a.y)
          );
          const havuzBoyu = Math.max(1, Math.min(10, Math.ceil(uygunlar.length * 0.25)));
          secilen = uygunlar[Math.floor(rastgele() * havuzBoyu)];
          break;
        }
      }

      if (!secilen) {
        // Kalan en geniş boşluktaki uygun noktayı seç
        const boslukAdaylari = karaAdaylari
          .filter((aday) => enYakinYerlesimMesafesi(aday.x, aday.y) >= 82)
          .sort(
            (a, b) =>
              enYakinYerlesimMesafesi(b.x, b.y) - enYakinYerlesimMesafesi(a.x, a.y)
          );
        secilen = boslukAdaylari[0] || {
          x: odak.x + (k % 2 === 0 ? 112 : -112),
          y: odak.y + 82,
          h: 0.45,
        };
      }

      const toplamGarnizon = tamSayiAraligi(rastgele, 24, 38);
      const piyadeSayisi = Math.round(toplamGarnizon * 0.74);
      const okcuSayisi = toplamGarnizon - piyadeSayisi;
      const temelAltin = tamSayiAraligi(rastgele, 12, 18);
      const temelErzak = tamSayiAraligi(rastgele, 15, 21);

      const koy = {
        id: `koy_${krallik.id}_${k + 1}`,
        ad: koyAdlari[k] || `${krallik.ad} Köyü ${k + 1}`,
        tur: 'koy',
        krallikId: krallik.id,
        x: Math.round(secilen.x),
        y: Math.round(secilen.y),
        garnizon: toplamGarnizon,
        garnizonBirlikleri: {
          piyade: piyadeSayisi,
          okcu: okcuSayisi,
          suvari: 0,
        },
        nufus: tamSayiAraligi(rastgele, 420, 780),
        temelAltin,
        temelErzak,
        gunlukAltin: temelAltin,
        gunlukErzak: temelErzak,
        bolgeTipi: bolgeTipiBul(secilen.h, nemAl(harita, secilen.x, secilen.y)),
        binaSeviyeleri: varsayilanBinaSeviyeleri(),
        aktifInsaat: null,
        egitimKuyrugu: [],
        binalar: [],
      };
      yerlesimIstatistikleriniSenkronla(koy);
      yerlesimler.push(koy);
    }
  }

  return yerlesimler;
}

function madenleriUret(harita, yerlesimler, rastgele) {
  const madenler = [];
  const tipler = ['altin', 'demir', 'altin', 'demir', 'altin', 'demir', 'altin', 'demir', 'altin', 'demir'];
  const adHavuzu = {
    altin: ['Sarıdamar Madeni', 'Güneş Ocağı', 'Altınpınar Madeni', 'Kraldamarı', 'Sarıkaya Madeni'],
    demir: ['Karataş Ocağı', 'Demirkaya Madeni', 'Örsdağı Ocağı', 'Çelikdamar', 'Bozdemir Ocağı'],
  };
  let altinIdx = 0;
  let demirIdx = 0;

  let deneme = 0;
  while (madenler.length < tipler.length && deneme < 3500) {
    deneme++;
    const x = 180 + rastgele() * (HARITA_GENISLIK - 360);
    const y = 180 + rastgele() * (HARITA_YUKSEKLIK - 360);
    if (!anaKitadaMi(harita, x, y)) continue;
    const h = yukseklikAl(harita, x, y);
    if (h < DENIZ_SEVIYESI + 0.06 || h > 0.72) continue;
    if (yerlesimler.some((yer) => mesafe(x, y, yer.x, yer.y) < 105)) continue;
    if (madenler.some((m) => mesafe(x, y, m.x, m.y) < 280)) continue;

    const tur = tipler[madenler.length];
    const ad = tur === 'altin' ? adHavuzu.altin[altinIdx++ % 5] : adHavuzu.demir[demirIdx++ % 5];
    madenler.push({
      id: `maden_${madenler.length + 1}`,
      ad,
      tur,
      krallikId: null,
      x: Math.round(x),
      y: Math.round(y),
      muhafizSayisi: tamSayiAraligi(rastgele, 16, 28),
    });
  }

  return madenler;
}

function paraliAskerKamplariUret(harita, yerlesimler, rastgele) {
  const sablonlar = [
    {
      id: 'kamp_bozkir_otagi',
      ad: 'Bozkır Otağı',
      birlikTuru: 'atliOkcu',
      renk: '#0d9488',
      minEnlem: 0.62,
      maksEnlem: 0.86,
      stok: 8,
      maksStok: 8,
    },
    {
      id: 'kamp_kuzey_savasci',
      ad: 'Kuzey Savaşçı Kampı',
      birlikTuru: 'kuzeyBaltacisi',
      renk: '#38bdf8',
      minEnlem: 0.14,
      maksEnlem: 0.36,
      stok: 8,
      maksStok: 8,
    },
    {
      id: 'kamp_sovalye_loncasi',
      ad: 'Şövalye Loncası Kampı',
      birlikTuru: 'agirSovalye',
      renk: '#d99b26',
      minEnlem: 0.38,
      maksEnlem: 0.62,
      stok: 6,
      maksStok: 6,
    },
  ];

  const kamplar = [];
  for (const s of sablonlar) {
    let secilen = null;
    for (let deneme = 0; deneme < 600; deneme++) {
      const x = 220 + rastgele() * (HARITA_GENISLIK - 440);
      const y =
        (s.minEnlem + rastgele() * (s.maksEnlem - s.minEnlem)) * HARITA_YUKSEKLIK;
      if (!anaKitadaMi(harita, x, y)) continue;
      if (yerlesimler.some((yer) => mesafe(x, y, yer.x, yer.y) < 115)) continue;
      if (kamplar.some((k) => mesafe(x, y, k.x, k.y) < 280)) continue;
      secilen = { x: Math.round(x), y: Math.round(y) };
      break;
    }
    if (!secilen) {
      secilen = enYakinKaraNoktasiBul(
        harita,
        HARITA_GENISLIK * 0.5,
        HARITA_YUKSEKLIK * ((s.minEnlem + s.maksEnlem) / 2)
      );
    }
    kamplar.push({
      id: s.id,
      ad: s.ad,
      birlikTuru: s.birlikTuru,
      renk: s.renk,
      x: Math.round(secilen.x),
      y: Math.round(secilen.y),
      stok: s.stok,
      maksStok: s.maksStok,
    });
  }
  return kamplar;
}

function ticaretYollariniUret(harita, yerlesimler) {
  const yollar = [];
  const eklenenAnahtarlar = new Set();
  const komsulukSayisi = new Map();

  function dereceArtir(id) {
    komsulukSayisi.set(id, (komsulukSayisi.get(id) || 0) + 1);
  }

  function yolEkle(a, b, onem) {
    if (!a || !b || a.id === b.id) return false;
    const anahtar = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (eklenenAnahtarlar.has(anahtar)) return false;
    eklenenAnahtarlar.add(anahtar);
    dereceArtir(a.id);
    dereceArtir(b.id);

    const araNoktalar = karaYoluBul(harita, { x: a.x, y: a.y }, { x: b.x, y: b.y }, true);
    const noktalar = [{ x: a.x, y: a.y }, ...araNoktalar];
    yollar.push({
      id: `yol_${yollar.length + 1}`,
      baslangicId: a.id,
      bitisId: b.id,
      onem,
      noktalar,
    });
    return true;
  }

  // 1) Her yerleşimi kendisine en yakın 2–3 komşu yerleşime temiz şekilde bağla
  for (const y of yerlesimler) {
    const komsular = yerlesimler
      .filter((d) => d.id !== y.id)
      .map((d) => ({
        hedef: d,
        mes: mesafe(y.x, y.y, d.x, d.y),
        ayniKrallik: d.krallikId === y.krallikId,
      }))
      .sort((a, b) => {
        const skorA = a.mes * (a.ayniKrallik ? 0.92 : 1.05);
        const skorB = b.mes * (b.ayniKrallik ? 0.92 : 1.05);
        return skorA - skorB;
      });

    const hedefBag = y.tur === 'sehir' || y.tur === 'kale' ? 3 : 2;
    let eklenen = 0;
    for (const aday of komsular) {
      if (eklenen >= hedefBag) break;
      const d = aday.hedef;
      // Üçüncü bağlantıda çok uzak veya aşırı kalabalık kavşakları zorlama
      if (eklenen >= 2 && (aday.mes > 440 || (komsulukSayisi.get(d.id) || 0) >= 4)) {
        continue;
      }
      const anahtar = y.id < d.id ? `${y.id}|${d.id}` : `${d.id}|${y.id}`;
      const onem =
        (y.tur === 'sehir' || y.tur === 'kale') &&
        (d.tur === 'sehir' || d.tur === 'kale')
          ? 'ana'
          : y.krallikId === d.krallikId
          ? 'ic'
          : 'sinir';
      if (eklenenAnahtarlar.has(anahtar)) {
        eklenen++;
      } else if (yolEkle(y, d, onem)) {
        eklenen++;
      }
    }
  }

  // 2) Tüm yerleşim ağının tek parça bağlantılı olduğundan emin ol (bileşen birleştirme)
  if (yerlesimler.length > 1) {
    const ebeveyn = new Map(yerlesimler.map((y) => [y.id, y.id]));
    const kokBul = (id) => {
      let k = id;
      while (ebeveyn.get(k) !== k) k = ebeveyn.get(k);
      return k;
    };
    const birlestir = (a, b) => {
      const ka = kokBul(a);
      const kb = kokBul(b);
      if (ka !== kb) ebeveyn.set(ka, kb);
    };
    for (const yol of yollar) {
      birlestir(yol.baslangicId, yol.bitisId);
    }

    while (true) {
      const ilkKok = kokBul(yerlesimler[0].id);
      const ayriVar = yerlesimler.some((y) => kokBul(y.id) !== ilkKok);
      if (!ayriVar) break;

      let enIyiA = null;
      let enIyiB = null;
      let enKisa = Infinity;
      for (const a of yerlesimler) {
        for (const b of yerlesimler) {
          if (kokBul(a.id) === kokBul(b.id)) continue;
          const m = mesafe(a.x, a.y, b.x, b.y);
          if (m < enKisa) {
            enKisa = m;
            enIyiA = a;
            enIyiB = b;
          }
        }
      }
      if (enIyiA && enIyiB) {
        yolEkle(enIyiA, enIyiB, 'ana');
        birlestir(enIyiA.id, enIyiB.id);
      } else {
        break;
      }
    }
  }

  return yollar;
}

function kesisimBul(a, b, c, d) {
  const s1x = b.x - a.x;
  const s1y = b.y - a.y;
  const s2x = d.x - c.x;
  const s2y = d.y - c.y;
  const payda = -s2x * s1y + s1x * s2y;
  if (Math.abs(payda) < 1e-6) return null;

  const s = (-s1y * (a.x - c.x) + s1x * (a.y - c.y)) / payda;
  const t = (s2x * (a.y - c.y) - s2y * (a.x - c.x)) / payda;

  if (s >= 0 && s <= 1 && t >= 0 && t <= 1) {
    return {
      x: a.x + t * s1x,
      y: a.y + t * s1y,
      aci: Math.atan2(s1y, s1x),
    };
  }
  return null;
}

function kopruleriBul(nehirler, ticaretYollari, yerlesimler) {
  const kopruler = [];
  for (const yol of ticaretYollari) {
    const yn = yol.noktalar;
    for (let i = 0; i < yn.length - 1; i++) {
      const a = yn[i];
      const b = yn[i + 1];
      for (const nehir of nehirler) {
        const nn = nehir.noktalar;
        for (let j = 0; j < nn.length - 1; j++) {
          const kesisim = kesisimBul(a, b, nn[j], nn[j + 1]);
          if (!kesisim) continue;
          if (yerlesimler.some((y) => mesafe(kesisim.x, kesisim.y, y.x, y.y) < 34)) {
            continue;
          }
          if (kopruler.some((k) => mesafe(kesisim.x, kesisim.y, k.x, k.y) < 44)) {
            continue;
          }
          kopruler.push({
            x: kesisim.x,
            y: kesisim.y,
            aci: kesisim.aci,
            onem: yol.onem,
          });
        }
      }
    }
  }
  return kopruler;
}

function suslemeleriUret(harita, yerlesimler, rastgele) {
  const daglar = [];
  const ormanlar = [];

  function yerlesimeYakinMi(x, y, esik) {
    for (const yer of yerlesimler) {
      if (mesafe(x, y, yer.x, yer.y) < esik) return true;
    }
    return false;
  }

  // Dağ sıradağları (yüksek rakımlı alanlarda kümeler)
  let deneme = 0;
  while (daglar.length < 155 && deneme < 4500) {
    deneme++;
    const x = 130 + rastgele() * (HARITA_GENISLIK - 260);
    const y = 130 + rastgele() * (HARITA_YUKSEKLIK - 260);
    if (!anaKitadaMi(harita, x, y)) continue;
    const h = yukseklikAl(harita, x, y);
    if (h < 0.55) continue;
    if (yerlesimeYakinMi(x, y, 64)) continue;
    if (daglar.some((d) => mesafe(x, y, d.x, d.y) < 34)) continue;

    daglar.push({
      x,
      y,
      olcek: 0.78 + rastgele() * 0.62 + (h - 0.55) * 1.15,
      varyant: tamSayiAraligi(rastgele, 0, 2),
    });
  }

  // Ormanlar (nemli orta rakımlarda ağaç kümeleri)
  deneme = 0;
  while (ormanlar.length < 250 && deneme < 6000) {
    deneme++;
    const x = 100 + rastgele() * (HARITA_GENISLIK - 200);
    const y = 100 + rastgele() * (HARITA_YUKSEKLIK - 200);
    if (!anaKitadaMi(harita, x, y)) continue;
    const h = yukseklikAl(harita, x, y);
    const n = nemAl(harita, x, y);
    if (h < DENIZ_SEVIYESI + 0.035 || h > 0.62) continue;
    if (n < 0.42 && rastgele() > 0.28) continue;
    if (yerlesimeYakinMi(x, y, 56)) continue;
    if (daglar.some((d) => mesafe(x, y, d.x, d.y) < 33)) continue;
    if (ormanlar.some((o) => mesafe(x, y, o.x, o.y) < 28)) continue;

    ormanlar.push({
      x,
      y,
      olcek: 0.78 + rastgele() * 0.58,
      varyant: tamSayiAraligi(rastgele, 0, 2),
    });
  }

  // Güney/kuzey sıralaması (doğal derinlik hissi)
  daglar.sort((a, b) => a.y - b.y);
  ormanlar.sort((a, b) => a.y - b.y);

  return { daglar, ormanlar };
}

/**
 * 3200x2200 boyutunda prosedürel kıta haritası üretir.
 */
export function haritaUret(tohum = Date.now()) {
  const sayisalTohum = Number(tohum) & 0xffffffff;
  const rastgele = tohumluRastgele(sayisalTohum);
  const yukseklikGurultu = gurultuOlustur(sayisalTohum ^ 0x9e3779b9);
  const bukmeGurultu = gurultuOlustur(sayisalTohum ^ 0x85ebca6b);
  const nemGurultu = gurultuOlustur(sayisalTohum ^ 0xc2b2ae35);

  const yukseklikIzgarasi = new Float32Array(IZGARA_SUTUN * IZGARA_SATIR);
  const nemIzgarasi = new Float32Array(IZGARA_SUTUN * IZGARA_SATIR);

  const eksenKaymaX = (rastgele() - 0.5) * 0.1;
  const eksenKaymaY = (rastgele() - 0.5) * 0.08;
  const gurultuOlcek = 0.0017;

  for (let iy = 0; iy < IZGARA_SATIR; iy++) {
    for (let ix = 0; ix < IZGARA_SUTUN; ix++) {
      const wx = ix * IZGARA_BOYUTU;
      const wy = iy * IZGARA_BOYUTU;

      const nx = (wx / HARITA_GENISLIK) * 2 - 1 - eksenKaymaX;
      const ny = (wy / HARITA_YUKSEKLIK) * 2 - 1 - eksenKaymaY;

      // Hafif domain warping ile doğal koylar ve yarımadalar
      const bX = (bukmeGurultu.fbm2B(wx * 0.0011, wy * 0.0011, 3) - 0.5) * 320;
      const bY = (bukmeGurultu.fbm2B(wx * 0.0011 + 31.7, wy * 0.0011 + 17.3, 3) - 0.5) * 270;

      const arazi = yukseklikGurultu.fbm2B((wx + bX) * gurultuOlcek, (wy + bY) * gurultuOlcek, 5);
      const detay = yukseklikGurultu.fbm2B(wx * 0.0068, wy * 0.0068, 2);

      // Eliptik kenar düşüşü (kıta çerçevesi)
      const radyal = Math.sqrt(nx * nx * 0.96 + ny * ny * 1.12);
      const kenarDususu = Math.pow(aralikta(radyal, 0, 1.35), 2.15) * 0.6;

      const yukseklik = aralikta(arazi * 0.88 + detay * 0.14 + 0.15 - kenarDususu, 0, 1);
      const idx = iy * IZGARA_SUTUN + ix;
      yukseklikIzgarasi[idx] = yukseklik;
      nemIzgarasi[idx] = nemGurultu.fbm2B(wx * 0.0023 + 11.4, wy * 0.0023 + 5.9, 3);
    }
  }

  const { anaKitaMaskesi, kitaMerkezi, karaHucreSayisi } = anaKitayiBul(yukseklikIzgarasi);

  const harita = {
    tohum: sayisalTohum,
    genislik: HARITA_GENISLIK,
    yukseklik: HARITA_YUKSEKLIK,
    izgaraBoyutu: IZGARA_BOYUTU,
    yukseklikIzgarasi,
    nemIzgarasi,
    anaKitaMaskesi,
    kitaMerkezi,
    karaHucreSayisi,
    nehirler: [],
    yerlesimler: [],
    madenler: [],
    paraliAskerKamplari: [],
    ticaretYollari: [],
    kopruler: [],
    daglar: [],
    ormanlar: [],
  };

  harita.nehirler = nehirleriUret(harita, rastgele);
  harita.yerlesimler = yerlesimleriUret(harita, rastgele);
  harita.madenler = madenleriUret(harita, harita.yerlesimler, rastgele);
  harita.paraliAskerKamplari = paraliAskerKamplariUret(
    harita,
    harita.yerlesimler,
    rastgele
  );
  harita.ticaretYollari = ticaretYollariniUret(harita, harita.yerlesimler);
  harita.kopruler = kopruleriBul(harita.nehirler, harita.ticaretYollari, harita.yerlesimler);
  const { daglar, ormanlar } = suslemeleriUret(harita, harita.yerlesimler, rastgele);
  harita.daglar = daglar;
  harita.ormanlar = ormanlar;
  sonAktifHarita = harita;

  return harita;
}

/**
 * 5 krallığın başkentleri ve kaleleri yanında başlayan çift ordularını oluşturur:
 * 1) Ana Ordu (Hükümdar)  2) Kale Beyi Ordusu (Vasal)
 */
export function baslangicOrdulariOlustur(harita, yerlesimler, tohum = Date.now()) {
  const rastgele = tohumluRastgele((Number(tohum) ^ 0x517cc1b7) & 0xffffffff);
  const ordular = [];

  for (const krallik of KRALLIK_TANIMLARI) {
    const sehir =
      yerlesimler.find((y) => y.krallikId === krallik.id && y.tur === 'sehir') ||
      yerlesimler.find((y) => y.krallikId === krallik.id && y.tur === 'kale');
    const kale =
      yerlesimler.find((y) => y.krallikId === krallik.id && y.tur === 'kale') || sehir;
    if (!sehir) continue;

    const baslangicNoktasi = enYakinKaraNoktasiBul(harita, sehir.x + 48, sehir.y - 12);
    const oyuncuMu = krallik.oyuncuMu;
    const askerSayisi = oyuncuMu ? 120 : tamSayiAraligi(rastgele, 80, 110);
    const birlikler = oyuncuMu
      ? { piyade: 65, okcu: 35, suvari: 20 }
      : {
          piyade: Math.round(askerSayisi * 0.54),
          okcu: Math.round(askerSayisi * 0.29),
          suvari: askerSayisi - Math.round(askerSayisi * 0.54) - Math.round(askerSayisi * 0.29),
        };

    ordular.push({
      id: `ordu_${krallik.id}`,
      ad: oyuncuMu ? `${krallik.ad} Ana Ordusu` : `${krallik.ad} Ana Ordusu`,
      krallikId: krallik.id,
      oyuncuOrdusuMu: oyuncuMu,
      beyOrdusuMu: false,
      orduTuru: 'ana',
      x: baslangicNoktasi.x,
      y: baslangicNoktasi.y,
      yonX: 1,
      yonY: 0,
      askerSayisi,
      birlikler,
      bonuslar: {
        saldiri: 0,
        savunma: 0,
      },
      hiz: oyuncuMu ? 16 : 13,
      rotaNoktalari: [],
      hedefNokta: null,
      hedefYerlesimId: null,
      beklemeSuresi: oyuncuMu ? 0 : 1.0 + rastgele() * 2.5,
    });

    // Kale Beyi (Vasal) Ordusu
    const beyNoktasi = enYakinKaraNoktasiBul(
      harita,
      (kale?.x ?? sehir.x) - 44,
      (kale?.y ?? sehir.y) + 18
    );
    const beyAsker = oyuncuMu ? 60 : tamSayiAraligi(rastgele, 48, 68);
    const beyP = Math.round(beyAsker * 0.58);
    const beyO = Math.round(beyAsker * 0.27);
    const beyS = beyAsker - beyP - beyO;

    ordular.push({
      id: `bey_${krallik.id}`,
      ad: krallik.beyAdi || `${krallik.ad} Beyi`,
      krallikId: krallik.id,
      oyuncuOrdusuMu: false,
      beyOrdusuMu: true,
      orduTuru: 'bey',
      emir: 'kaleyi_savun',
      x: beyNoktasi.x,
      y: beyNoktasi.y,
      yonX: 1,
      yonY: 0,
      askerSayisi: beyAsker,
      birlikler: { piyade: beyP, okcu: beyO, suvari: beyS },
      bonuslar: { saldiri: 0, savunma: 0 },
      hiz: oyuncuMu ? 14 : 12.5,
      rotaNoktalari: [],
      hedefNokta: null,
      hedefYerlesimId: kale?.id || null,
      beklemeSuresi: 0.8 + rastgele() * 1.8,
      moral: 100,
    });
  }

  return ordular;
}
