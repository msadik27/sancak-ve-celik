import React from 'react';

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

  // Kalkan dış silueti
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

  // İki tonlu heraldik desen (kalkan içine kırpılı)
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

  // Merkez sembol
  ctx.fillStyle = arma.vurguRenk;
  ctx.strokeStyle = arma.vurguRenk;
  if (krallikId === 'kuzey_beyligi') {
    // Altın Çift Başlı Kartal (stilize)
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
    // İki baş
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.4, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.2, -r * 0.4, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (krallikId === 'kizil_sancak') {
    // Altın Taçlı Aslan / Pençe Yıldızı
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
    // Parlak Altın Güneş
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
    // Gümüş Geyik Başı ve Boynuzları
    ctx.lineWidth = Math.max(1.1, r * 0.14);
    ctx.lineCap = 'round';
    // Boynuzlar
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
    // Geyik yüzü
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.1);
    ctx.lineTo(r * 0.24, -r * 0.1);
    ctx.lineTo(0, r * 0.52);
    ctx.closePath();
    ctx.fill();
  } else if (krallikId === 'kara_ordu') {
    ctx.lineWidth = Math.max(1.2, r * 0.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.52);
    ctx.lineTo(r * 0.55, -r * 0.5);
    ctx.moveTo(r * 0.55, r * 0.52);
    ctx.lineTo(-r * 0.55, -r * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.32);
    ctx.lineTo(-r * 0.34, -r * 0.56);
    ctx.lineTo(-r * 0.3, -r * 0.04);
    ctx.lineTo(0, r * 0.44);
    ctx.lineTo(r * 0.3, -r * 0.04);
    ctx.lineTo(r * 0.34, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-r * 0.12, -r * 0.08, Math.max(0.9, r * 0.08), 0, Math.PI * 2);
    ctx.arc(r * 0.12, -r * 0.08, Math.max(0.9, r * 0.08), 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Siyah Kuzgun (açık kanatlı)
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

  // Dış kalkan çerçevesi
  kalkanYolu();
  ctx.strokeStyle = arma.kenarRenk;
  ctx.lineWidth = Math.max(1.1, boyut * 0.09);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(28, 22, 16, 0.72)';
  ctx.lineWidth = Math.max(0.6, boyut * 0.035);
  ctx.stroke();

  ctx.restore();
}

/**
 * React arayüzünde (Üst Bar, Diplomasi, Yerleşim Paneli, Savaş Başlıkları)
 * kullanılan saf SVG Orta Çağ kalkan arması bileşeni.
 */
export function KrallikArmasi({ krallikId, boyut = 28, className = '' }) {
  const arma = armaBilgisiAl(krallikId);

  return (
    <svg
      width={boyut}
      height={boyut}
      viewBox="0 0 36 36"
      className={`shrink-0 ${className}`}
      aria-label={arma.ad}
      role="img"
    >
      <defs>
        <clipPath id={`kalkan-klip-${arma.id}`}>
          <path d="M18 3 L31 8 L29.5 21 C27 28 22 31.5 18 33 C14 31.5 9 28 6.5 21 L5 8 Z" />
        </clipPath>
      </defs>

      <path
        d="M18 3 L31 8 L29.5 21 C27 28 22 31.5 18 33 C14 31.5 9 28 6.5 21 L5 8 Z"
        fill={arma.anaRenk}
      />

      <g clipPath={`url(#kalkan-klip-${arma.id})`}>
        {arma.id === 'kuzey_beyligi' && (
          <>
            <rect x="18" y="0" width="20" height="36" fill={arma.ikinciRenk} />
            <path
              d="M18 14 L8 17 L12 23 L15 27 L18 23.5 L21 27 L24 23 L28 17 Z"
              fill={arma.vurguRenk}
            />
            <circle cx="14.5" cy="11.5" r="2.7" fill={arma.vurguRenk} />
            <circle cx="21.5" cy="11.5" r="2.7" fill={arma.vurguRenk} />
          </>
        )}
        {arma.id === 'kizil_sancak' && (
          <>
            <polygon points="0,8 36,24 36,36 0,18" fill={arma.ikinciRenk} />
            <path
              d="M11 14 L14.5 9 L18 13 L21.5 9 L25 14 L23.5 22 L18 27 L12.5 22 Z"
              fill={arma.vurguRenk}
            />
          </>
        )}
        {arma.id === 'altin_ovakent' && (
          <>
            <rect x="0" y="0" width="36" height="12" fill={arma.ikinciRenk} />
            <circle cx="18" cy="20" r="5.5" fill={arma.vurguRenk} />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((aci) => (
              <line
                key={aci}
                x1="18"
                y1="20"
                x2={18 + Math.cos((aci * Math.PI) / 180) * 10}
                y2={20 + Math.sin((aci * Math.PI) / 180) * 10}
                stroke={arma.vurguRenk}
                strokeWidth="2"
                strokeLinecap="round"
              />
            ))}
          </>
        )}
        {arma.id === 'demir_kale' && (
          <>
            <polygon points="0,20 18,10 36,20 36,36 0,36" fill={arma.ikinciRenk} />
            <path
              d="M16 15 L10 9 M13 12 L15 8.5 M20 15 L26 9 M23 12 L21 8.5"
              stroke={arma.vurguRenk}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <polygon points="13.5,15.5 22.5,15.5 18,26.5" fill={arma.vurguRenk} />
          </>
        )}
        {arma.id === 'bati_birligi' && (
          <>
            <rect x="0" y="23" width="36" height="14" fill={arma.ikinciRenk} />
            <path
              d="M18 9.5 L21 15.5 L28.5 13 L23.5 21 L18 26.5 L12.5 21 L7.5 13 L15 15.5 Z"
              fill={arma.vurguRenk}
            />
          </>
        )}
        {arma.id === 'kara_ordu' && (
          <>
            <polygon points="0,4 18,21 36,4 36,36 0,36" fill={arma.ikinciRenk} />
            <path
              d="M9 26 L27 9 M27 26 L9 9"
              stroke={arma.vurguRenk}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d="M18 12.5 L12.5 8.5 L13 17.5 L18 25.5 L23 17.5 L23.5 8.5 Z"
              fill={arma.vurguRenk}
            />
            <circle cx="15.8" cy="16.5" r="1.4" fill="#09090b" />
            <circle cx="20.2" cy="16.5" r="1.4" fill="#09090b" />
          </>
        )}
      </g>

      <path
        d="M18 3 L31 8 L29.5 21 C27 28 22 31.5 18 33 C14 31.5 9 28 6.5 21 L5 8 Z"
        fill="none"
        stroke={arma.kenarRenk}
        strokeWidth="2.3"
      />
      <path
        d="M18 3 L31 8 L29.5 21 C27 28 22 31.5 18 33 C14 31.5 9 28 6.5 21 L5 8 Z"
        fill="none"
        stroke="#2b2118"
        strokeWidth="0.9"
        strokeOpacity="0.6"
      />
    </svg>
  );
}
