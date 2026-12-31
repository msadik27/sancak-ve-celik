/**
 * Deterministik rastgele sayı üreteci (Mulberry32)
 */
export function tohumluRastgele(tohum) {
  let t = tohum >>> 0;
  return function rastgele() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function solmaEgrisi(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function dogrusalGecis(a, b, t) {
  return a + (b - a) * t;
}

/**
 * 2B gradyan gürültüsü ve çok oktavlı FBM (Fraktal Brownian Hareket) üreteci
 */
export function gurultuOlustur(tohum) {
  const rastgele = tohumluRastgele(tohum);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    p[i] = i;
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    const gecici = p[i];
    p[i] = p[j];
    p[j] = gecici;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255];
  }

  const gradyanX = new Float32Array(8);
  const gradyanY = new Float32Array(8);
  for (let i = 0; i < 8; i++) {
    const aci = (i / 8) * Math.PI * 2;
    gradyanX[i] = Math.cos(aci);
    gradyanY[i] = Math.sin(aci);
  }

  function gradyanCarpim(hash, x, y) {
    const idx = hash & 7;
    return gradyanX[idx] * x + gradyanY[idx] * y;
  }

  function gurultu2B(x, y) {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = solmaEgrisi(xf);
    const v = solmaEgrisi(yf);

    const aa = perm[perm[xi] + yi];
    const ab = perm[perm[xi] + yi + 1];
    const ba = perm[perm[xi + 1] + yi];
    const bb = perm[perm[xi + 1] + yi + 1];

    const x1 = dogrusalGecis(gradyanCarpim(aa, xf, yf), gradyanCarpim(ba, xf - 1, yf), u);
    const x2 = dogrusalGecis(
      gradyanCarpim(ab, xf, yf - 1),
      gradyanCarpim(bb, xf - 1, yf - 1),
      u
    );
    return dogrusalGecis(x1, x2, v);
  }

  function fbm2B(x, y, oktav = 4, lakunarite = 2.0, kazanc = 0.5) {
    let toplam = 0;
    let genlik = 0.5;
    let frekans = 1.0;
    let maksimum = 0;
    for (let i = 0; i < oktav; i++) {
      toplam += gurultu2B(x * frekans, y * frekans) * genlik;
      maksimum += genlik;
      frekans *= lakunarite;
      genlik *= kazanc;
    }
    // [-1, 1] aralığından yaklaşık [0, 1] aralığına normalize et
    const ham = toplam / maksimum;
    return Math.max(0, Math.min(1, ham * 0.65 + 0.5));
  }

  return { gurultu2B, fbm2B };
}
