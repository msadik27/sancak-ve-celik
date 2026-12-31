export const ARMA_TANIMLARI = {
  kuzey_beyligi: {
    id: 'kuzey_beyligi',
    ad: 'Altın Çift Başlı Kartal',
    anaRenk: '#1f4e78',
    ikinciRenk: '#122f4a',
    vurguRenk: '#f3d27a',
    kenarRenk: '#e5a934',
  },
  kizil_sancak: {
    id: 'kizil_sancak',
    ad: 'Kızıl Aslan',
    anaRenk: '#9e2a2b',
    ikinciRenk: '#6b1819',
    vurguRenk: '#f6d178',
    kenarRenk: '#d99b26',
  },
  altin_ovakent: {
    id: 'altin_ovakent',
    ad: 'Altın Güneş',
    anaRenk: '#b57c1e',
    ikinciRenk: '#7c510d',
    vurguRenk: '#fff3c4',
    kenarRenk: '#f3d27a',
  },
  demir_kale: {
    id: 'demir_kale',
    ad: 'Gümüş Geyik',
    anaRenk: '#475569',
    ikinciRenk: '#293548',
    vurguRenk: '#e2e8f0',
    kenarRenk: '#cbd5e1',
  },
  bati_birligi: {
    id: 'bati_birligi',
    ad: 'Siyah Kuzgun',
    anaRenk: '#2f6b4f',
    ikinciRenk: '#1c4230',
    vurguRenk: '#18181b',
    kenarRenk: '#cbd5e1',
  },
  kara_ordu: {
    id: 'kara_ordu',
    ad: 'Kızıl Kurt ve Kara Kılıçlar',
    anaRenk: '#141416',
    ikinciRenk: '#3f0d12',
    vurguRenk: '#dc2626',
    kenarRenk: '#b91c1c',
  },
};

export function armaBilgisiAl(krallikId) {
  return ARMA_TANIMLARI[krallikId] || ARMA_TANIMLARI.kuzey_beyligi;
}

/**
 * Canvas üzerinde verilen (cx, cy) merkezine boyut x boyut ölçeğinde
 * iki tonlu Orta Çağ kalkan arması ve merkez sembolü çizer.
 */
export function canvasArmaCiz(ctx, krallikId, cx, cy, boyut = 20) {
  const arma = armaBilgisiAl(krallikId);
  const r = boyut * 0.5;

  ctx.save();
  ctx.translate(cx, cy);

  const kalkanYolu = () => {
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.lineTo(r * 0.92, -r * 0.68);
    ctx.lineTo(r * 0.84, r * 0.16);
    ctx.quadraticCurveTo(r * 0.55, r * 0.78, 0, r * 1.06);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.78, -r * 0.84, r * 0.16);
    ctx.lineTo(-r * 0.92, -r * 0.68);
    ctx.closePath();
  };

  kalkanYolu();
  ctx.fillStyle = arma.anaRenk;
  ctx.fill();

  ctx.save();
  kalkanYolu();
  ctx.clip();
  ctx.fillStyle = arma.ikinciRenk;
  if (krallikId === 'kuzey_beyligi') {
    ctx.fillRect(0, -r * 1.2, r * 1.2, r * 2.4);
  } else if (krallikId === 'kizil_sancak') {
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.6);
    ctx.lineTo(r, r * 0.6);
    ctx.lineTo(r, r * 1.1);
    ctx.lineTo(-r, -r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (krallikId === 'altin_ovakent') {
    ctx.fillRect(-r, -r * 1.1, r * 2, r * 0.68);
  } else if (krallikId === 'demir_kale') {
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.2);
    ctx.lineTo(0, -r * 0.4);
    ctx.lineTo(r, r * 0.2);
    ctx.lineTo(r, r * 1.2);
    ctx.lineTo(-r, r * 1.2);
    ctx.closePath();
    ctx.fill();
  } else if (krallikId === 'kara_ordu') {
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.9);
    ctx.lineTo(0, r * 0.2);
    ctx.lineTo(r, -r * 0.9);
    ctx.lineTo(r, r * 1.2);
    ctx.lineTo(-r, r * 1.2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(-r, r * 0.35, r * 2, r * 0.9);
  }

  ctx.fillStyle = arma.vurguRenk;
  ctx.strokeStyle = arma.vurguRenk;
  if (krallikId === 'kuzey_beyligi') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.28);
    ctx.lineTo(-r * 0.62, -r * 0.1);
    ctx.lineTo(-r * 0.38, r * 0.28);
    ctx.lineTo(-r * 0.18, r * 0.56);
    ctx.lineTo(0, r * 0.32);
    ctx.lineTo(r * 0.18, r * 0.56);
    ctx.lineTo(r * 0.38, r * 0.28);
    ctx.lineTo(r * 0.62, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.4, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.2, -r * 0.4, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (krallikId === 'kizil_sancak') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.2);
    ctx.lineTo(-r * 0.22, -r * 0.5);
    ctx.lineTo(0, -r * 0.25);
    ctx.lineTo(r * 0.22, -r * 0.5);
    ctx.lineTo(r * 0.42, -r * 0.2);
    ctx.lineTo(r * 0.35, r * 0.28);
    ctx.lineTo(0, r * 0.58);
    ctx.lineTo(-r * 0.35, r * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (krallikId === 'altin_ovakent') {
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.12);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.42, r * 0.08 + Math.sin(a) * r * 0.42);
      ctx.lineTo(Math.cos(a) * r * 0.68, r * 0.08 + Math.sin(a) * r * 0.68);
      ctx.stroke();
    }
  } else if (krallikId === 'demir_kale') {
    ctx.lineWidth = Math.max(1.1, r * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.08);
    ctx.lineTo(-r * 0.48, -r * 0.52);
    ctx.moveTo(-r * 0.32, -r * 0.32);
    ctx.lineTo(-r * 0.18, -r * 0.56);
    ctx.moveTo(r * 0.12, -r * 0.08);
    ctx.lineTo(r * 0.48, -r * 0.52);
    ctx.moveTo(r * 0.32, -r * 0.32);
    ctx.lineTo(r * 0.18, -r * 0.56);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.1);
    ctx.lineTo(r * 0.24, -r * 0.1);
    ctx.lineTo(0, r * 0.52);
    ctx.closePath();
    ctx.fill();
  } else if (krallikId === 'kara_ordu') {
    // Çapraz kızıl kılıçlar + kurt/kafatası silueti
    ctx.lineWidth = Math.max(1.2, r * 0.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.52);
    ctx.lineTo(r * 0.55, -r * 0.5);
    ctx.moveTo(r * 0.55, r * 0.52);
    ctx.lineTo(-r * 0.55, -r * 0.5);
    ctx.stroke();
    // Kızıl kurt/kafatası başı
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.32);
    ctx.lineTo(-r * 0.34, -r * 0.56);
    ctx.lineTo(-r * 0.3, -r * 0.04);
    ctx.lineTo(0, r * 0.44);
    ctx.lineTo(r * 0.3, -r * 0.04);
    ctx.lineTo(r * 0.34, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    // Koyu göz çukurları
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-r * 0.12, -r * 0.08, Math.max(0.9, r * 0.08), 0, Math.PI * 2);
    ctx.arc(r * 0.12, -r * 0.08, Math.max(0.9, r * 0.08), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.5);
    ctx.lineTo(r * 0.18, -r * 0.12);
    ctx.lineTo(r * 0.68, -r * 0.28);
    ctx.lineTo(r * 0.36, r * 0.26);
    ctx.lineTo(0, r * 0.56);
    ctx.lineTo(-r * 0.36, r * 0.26);
    ctx.lineTo(-r * 0.68, -r * 0.28);
    ctx.lineTo(-r * 0.18, -r * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  kalkanYolu();
  ctx.strokeStyle = arma.kenarRenk;
  ctx.lineWidth = Math.max(1.1, boyut * 0.09);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(28, 22, 16, 0.72)';
  ctx.lineWidth = Math.max(0.6, boyut * 0.035);
  ctx.stroke();

  ctx.restore();
}
