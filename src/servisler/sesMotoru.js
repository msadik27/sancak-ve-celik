const SES_TERCIH_ANAHTARI = 'sancak_ve_celik_ses_acik';

let sesBaglami = null;
let anaKazancDugumu = null;
let sikistiriciDugumu = null;
let gurultuTamponu = null;

let sonKilicSesiMs = 0;
let sonOkSesiMs = 0;
let sonKocbasiSesiMs = 0;
let sonMancinikSesiMs = 0;
let sonOrduEmirSesiMs = 0;

function simdiMsAl() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function guvenliOku(anahtar) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(anahtar);
  } catch {
    return null;
  }
}

export function sesAcikMi() {
  const deger = guvenliOku(SES_TERCIH_ANAHTARI);
  return deger !== '0';
}

export function sesDurumuAyarla(acikMi) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SES_TERCIH_ANAHTARI, acikMi ? '1' : '0');
    if (anaKazancDugumu && sesBaglami) {
      anaKazancDugumu.gain.setValueAtTime(acikMi ? 0.92 : 0.0001, sesBaglami.currentTime);
    }
  } catch {
    // localStorage kapalıysa sessizce yoksay
  }
}

export function sesBaglamiCalisiyorMu() {
  return Boolean(sesBaglami && sesBaglami.state === 'running');
}

function anaCikisHazirla(ctx) {
  if (anaKazancDugumu && sikistiriciDugumu) {
    return anaKazancDugumu;
  }
  // Büyük 2D kuşatma savaşlarında üst üste binen seslerin cızırtı/clipping yapmasını önleyen limiter
  sikistiriciDugumu = ctx.createDynamicsCompressor();
  sikistiriciDugumu.threshold.setValueAtTime(-14, ctx.currentTime);
  sikistiriciDugumu.knee.setValueAtTime(18, ctx.currentTime);
  sikistiriciDugumu.ratio.setValueAtTime(6, ctx.currentTime);
  sikistiriciDugumu.attack.setValueAtTime(0.003, ctx.currentTime);
  sikistiriciDugumu.release.setValueAtTime(0.18, ctx.currentTime);

  anaKazancDugumu = ctx.createGain();
  anaKazancDugumu.gain.setValueAtTime(sesAcikMi() ? 0.92 : 0.0001, ctx.currentTime);

  anaKazancDugumu.connect(sikistiriciDugumu);
  sikistiriciDugumu.connect(ctx.destination);
  return anaKazancDugumu;
}

function baglamAl(zorlaHazirla = false) {
  if (!zorlaHazirla && !sesAcikMi()) return null;
  if (
    !zorlaHazirla &&
    typeof document !== 'undefined' &&
    document.hidden
  ) {
    return null;
  }
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sesBaglami) {
      sesBaglami = new AudioCtx();
      anaCikisHazirla(sesBaglami);
    }
    if (sesBaglami.state === 'suspended') {
      sesBaglami.resume().catch(() => {});
    }
    return sesBaglami;
  } catch {
    return null;
  }
}

function cikisAl(ctx) {
  return anaCikisHazirla(ctx);
}

/**
 * Kaynak bittiğinde Web Audio düğümlerini grafikten temizler (uzun seferlerde bellek sızıntısını önler).
 */
function bitinceTemizle(kaynak, ...dugumler) {
  try {
    kaynak.onended = () => {
      for (const d of [kaynak, ...dugumler]) {
        try {
          if (d && typeof d.disconnect === 'function') d.disconnect();
        } catch {
          // Yoksay
        }
      }
    };
  } catch {
    // Yoksay
  }
}

/**
 * Kullanıcı etkileşiminde Web Audio bağlamını güvenle uyandırır (autoplay kilidini açar).
 */
export function sesMotorunuHazirla() {
  const ctx = baglamAl(true);
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Safari / Chromium ilk jest kilidi için 1 örneklik sessiz tampon tetiklemesi
    const tampon = ctx.createBuffer(1, 1, ctx.sampleRate);
    const kaynak = ctx.createBufferSource();
    kaynak.buffer = tampon;
    kaynak.connect(ctx.destination);
    kaynak.start(0);
    bitinceTemizle(kaynak);
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

function gurultuTamponuAl(ctx) {
  if (gurultuTamponu && gurultuTamponu.sampleRate === ctx.sampleRate) {
    return gurultuTamponu;
  }
  const uzunluk = Math.floor(ctx.sampleRate * 0.4);
  const tampon = ctx.createBuffer(1, uzunluk, ctx.sampleRate);
  const kanal = tampon.getChannelData(0);
  for (let i = 0; i < uzunluk; i++) {
    kanal[i] = Math.random() * 2 - 1;
  }
  gurultuTamponu = tampon;
  return tampon;
}

/**
 * Kısa, tok parşömen/ahşap arayüz tıklaması (çıtırtısız yumuşak zarf).
 */
export function arayuzTiklamasiCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const osilator = ctx.createOscillator();
    const kazanc = ctx.createGain();
    osilator.type = 'triangle';
    osilator.frequency.setValueAtTime(300, simdi);
    osilator.frequency.exponentialRampToValueAtTime(115, simdi + 0.044);

    kazanc.gain.setValueAtTime(0.0001, simdi);
    kazanc.gain.linearRampToValueAtTime(0.065, simdi + 0.004);
    kazanc.gain.exponentialRampToValueAtTime(0.0008, simdi + 0.048);

    osilator.connect(kazanc);
    kazanc.connect(cikisAl(ctx));
    bitinceTemizle(osilator, kazanc);
    osilator.start(simdi);
    osilator.stop(simdi + 0.052);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Bina tamamlandı, inşaat/eğitim veya altın çınlaması.
 */
export function altinVeInsaatSesiCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const notalar = [988, 1318];
    notalar.forEach((frekans, i) => {
      const baslangic = simdi + i * 0.075;
      const osilator = ctx.createOscillator();
      const kazanc = ctx.createGain();
      osilator.type = 'sine';
      osilator.frequency.setValueAtTime(frekans, baslangic);

      kazanc.gain.setValueAtTime(0.0008, baslangic);
      kazanc.gain.linearRampToValueAtTime(0.07, baslangic + 0.015);
      kazanc.gain.exponentialRampToValueAtTime(0.0008, baslangic + 0.22);

      osilator.connect(kazanc);
      kazanc.connect(cikis);
      bitinceTemizle(osilator, kazanc);
      osilator.start(baslangic);
      osilator.stop(baslangic + 0.24);
    });
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * 5+ asker aynı anda Elit (Seviye 3) rütbesine ulaştığında çalan kısa terfi tınısı.
 */
export function terfiTiniCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const notalar = [523.25, 659.25, 783.99, 1046.5];
    notalar.forEach((frekans, i) => {
      const baslangic = simdi + i * 0.065;
      const osilator = ctx.createOscillator();
      const kazanc = ctx.createGain();
      osilator.type = 'triangle';
      osilator.frequency.setValueAtTime(frekans, baslangic);

      kazanc.gain.setValueAtTime(0.0008, baslangic);
      kazanc.gain.linearRampToValueAtTime(0.08, baslangic + 0.015);
      kazanc.gain.exponentialRampToValueAtTime(0.0008, baslangic + 0.28);

      osilator.connect(kazanc);
      kazanc.connect(cikis);
      bitinceTemizle(osilator, kazanc);
      osilator.start(baslangic);
      osilator.stop(baslangic + 0.3);
    });
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Hükümdar seviye atladığında çalan kısa yükselen akor tınısı.
 */
export function seviyeAtlamaSesiCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const notalar = [440, 554.37, 659.25, 880];
    notalar.forEach((frekans, i) => {
      const baslangic = simdi + i * 0.08;
      const osilator = ctx.createOscillator();
      const kazanc = ctx.createGain();
      osilator.type = 'sine';
      osilator.frequency.setValueAtTime(frekans, baslangic);

      kazanc.gain.setValueAtTime(0.0008, baslangic);
      kazanc.gain.linearRampToValueAtTime(0.09, baslangic + 0.02);
      kazanc.gain.exponentialRampToValueAtTime(0.0008, baslangic + 0.35);

      osilator.connect(kazanc);
      kazanc.connect(cikis);
      bitinceTemizle(osilator, kazanc);
      osilator.start(baslangic);
      osilator.stop(baslangic + 0.37);
    });
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Koçbaşı kapı darbesi: düşük frekanslı tok ahşap/kapı çarpma sesi.
 */
export function kocbasiDarbeSesiCal() {
  if (!sesAcikMi()) return;
  const simdiMs = simdiMsAl();
  if (simdiMs - sonKocbasiSesiMs < 240) return;
  sonKocbasiSesiMs = simdiMs;

  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const osilator = ctx.createOscillator();
    const kazanc = ctx.createGain();
    osilator.type = 'triangle';
    osilator.frequency.setValueAtTime(98, simdi);
    osilator.frequency.exponentialRampToValueAtTime(36, simdi + 0.24);

    kazanc.gain.setValueAtTime(0.001, simdi);
    kazanc.gain.linearRampToValueAtTime(0.17, simdi + 0.006);
    kazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.26);

    osilator.connect(kazanc);
    kazanc.connect(cikis);
    bitinceTemizle(osilator, kazanc);
    osilator.start(simdi);
    osilator.stop(simdi + 0.28);

    const kaynak = ctx.createBufferSource();
    kaynak.buffer = gurultuTamponuAl(ctx);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(320, simdi);
    const gKazanc = ctx.createGain();
    gKazanc.gain.setValueAtTime(0.001, simdi);
    gKazanc.gain.linearRampToValueAtTime(0.11, simdi + 0.005);
    gKazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.14);
    kaynak.connect(filtre);
    filtre.connect(gKazanc);
    gKazanc.connect(cikis);
    bitinceTemizle(kaynak, filtre, gKazanc);
    kaynak.start(simdi);
    kaynak.stop(simdi + 0.16);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Mancınık atış sesi: kısa gerilme/fırlatma vınlaması.
 */
export function mancinikAtisSesiCal() {
  if (!sesAcikMi()) return;
  const simdiMs = simdiMsAl();
  if (simdiMs - sonMancinikSesiMs < 220) return;
  sonMancinikSesiMs = simdiMs;

  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const kaynak = ctx.createBufferSource();
    kaynak.buffer = gurultuTamponuAl(ctx);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'bandpass';
    filtre.frequency.setValueAtTime(220, simdi);
    filtre.frequency.exponentialRampToValueAtTime(620, simdi + 0.18);
    filtre.Q.setValueAtTime(1.8, simdi);
    const kazanc = ctx.createGain();
    kazanc.gain.setValueAtTime(0.001, simdi);
    kazanc.gain.linearRampToValueAtTime(0.09, simdi + 0.01);
    kazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.22);
    kaynak.connect(filtre);
    filtre.connect(kazanc);
    kazanc.connect(cikisAl(ctx));
    bitinceTemizle(kaynak, filtre, kazanc);
    kaynak.start(simdi);
    kaynak.stop(simdi + 0.24);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Mancınık kaya çarpma sesi: tok taş kırılma ve gürültü efekti.
 */
export function mancinikCarpmaSesiCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const osilator = ctx.createOscillator();
    const oKazanc = ctx.createGain();
    osilator.type = 'sine';
    osilator.frequency.setValueAtTime(84, simdi);
    osilator.frequency.exponentialRampToValueAtTime(28, simdi + 0.3);
    oKazanc.gain.setValueAtTime(0.001, simdi);
    oKazanc.gain.linearRampToValueAtTime(0.18, simdi + 0.006);
    oKazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.32);
    osilator.connect(oKazanc);
    oKazanc.connect(cikis);
    bitinceTemizle(osilator, oKazanc);
    osilator.start(simdi);
    osilator.stop(simdi + 0.34);

    const kaynak = ctx.createBufferSource();
    kaynak.buffer = gurultuTamponuAl(ctx);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(750, simdi);
    filtre.frequency.exponentialRampToValueAtTime(160, simdi + 0.28);
    const gKazanc = ctx.createGain();
    gKazanc.gain.setValueAtTime(0.001, simdi);
    gKazanc.gain.linearRampToValueAtTime(0.13, simdi + 0.006);
    gKazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.3);
    kaynak.connect(filtre);
    filtre.connect(gKazanc);
    gKazanc.connect(cikis);
    bitinceTemizle(kaynak, filtre, gKazanc);
    kaynak.start(simdi);
    kaynak.stop(simdi + 0.32);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Ordu hareket/saldırı emri için kısa savaş davulu vuruşu (throttle: 120ms).
 */
export function orduHareketSesiCal() {
  if (!sesAcikMi()) return;
  const simdiMs = simdiMsAl();
  if (simdiMs - sonOrduEmirSesiMs < 120) return;
  sonOrduEmirSesiMs = simdiMs;

  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const osilator = ctx.createOscillator();
    const kazanc = ctx.createGain();
    osilator.type = 'sine';
    osilator.frequency.setValueAtTime(115, simdi);
    osilator.frequency.exponentialRampToValueAtTime(44, simdi + 0.2);

    kazanc.gain.setValueAtTime(0.001, simdi);
    kazanc.gain.linearRampToValueAtTime(0.14, simdi + 0.005);
    kazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.22);

    osilator.connect(kazanc);
    kazanc.connect(cikis);
    bitinceTemizle(osilator, kazanc);
    osilator.start(simdi);
    osilator.stop(simdi + 0.23);

    // Hafif deri vuruş dokusu
    const kaynak = ctx.createBufferSource();
    kaynak.buffer = gurultuTamponuAl(ctx);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(170, simdi);
    const gKazanc = ctx.createGain();
    gKazanc.gain.setValueAtTime(0.001, simdi);
    gKazanc.gain.linearRampToValueAtTime(0.08, simdi + 0.004);
    gKazanc.gain.exponentialRampToValueAtTime(0.001, simdi + 0.09);

    kaynak.connect(filtre);
    filtre.connect(gKazanc);
    gKazanc.connect(cikis);
    bitinceTemizle(kaynak, filtre, gKazanc);
    kaynak.start(simdi);
    kaynak.stop(simdi + 0.1);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * 2D savaşta kılıç çarpışması (throttle: 190ms).
 */
export function kilicCarpismasiCal() {
  if (!sesAcikMi()) return;
  const simdiMs = simdiMsAl();
  if (simdiMs - sonKilicSesiMs < 190) return;
  sonKilicSesiMs = simdiMs;

  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const osilator = ctx.createOscillator();
    const kazanc = ctx.createGain();
    osilator.type = 'triangle';
    const temel = 1500 + Math.random() * 450;
    osilator.frequency.setValueAtTime(temel, simdi);
    osilator.frequency.exponentialRampToValueAtTime(temel * 0.62, simdi + 0.07);

    kazanc.gain.setValueAtTime(0.0008, simdi);
    kazanc.gain.linearRampToValueAtTime(0.042, simdi + 0.003);
    kazanc.gain.exponentialRampToValueAtTime(0.0008, simdi + 0.075);

    osilator.connect(kazanc);
    kazanc.connect(cikis);
    bitinceTemizle(osilator, kazanc);
    osilator.start(simdi);
    osilator.stop(simdi + 0.08);

    const kaynak = ctx.createBufferSource();
    kaynak.buffer = gurultuTamponuAl(ctx);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'bandpass';
    filtre.frequency.setValueAtTime(2300, simdi);
    filtre.Q.setValueAtTime(2.5, simdi);
    const gKazanc = ctx.createGain();
    gKazanc.gain.setValueAtTime(0.0008, simdi);
    gKazanc.gain.linearRampToValueAtTime(0.04, simdi + 0.003);
    gKazanc.gain.exponentialRampToValueAtTime(0.0008, simdi + 0.06);

    kaynak.connect(filtre);
    filtre.connect(gKazanc);
    gKazanc.connect(cikis);
    bitinceTemizle(kaynak, filtre, gKazanc);
    kaynak.start(simdi);
    kaynak.stop(simdi + 0.065);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * 2D savaşta ok fırlatma vınlaması (throttle: 180ms).
 */
export function okAtisiSesiCal() {
  if (!sesAcikMi()) return;
  const simdiMs = simdiMsAl();
  if (simdiMs - sonOkSesiMs < 180) return;
  sonOkSesiMs = simdiMs;

  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const kaynak = ctx.createBufferSource();
    kaynak.buffer = gurultuTamponuAl(ctx);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'bandpass';
    filtre.frequency.setValueAtTime(1650, simdi);
    filtre.frequency.exponentialRampToValueAtTime(520, simdi + 0.1);
    filtre.Q.setValueAtTime(3.2, simdi);

    const kazanc = ctx.createGain();
    kazanc.gain.setValueAtTime(0.0008, simdi);
    kazanc.gain.linearRampToValueAtTime(0.044, simdi + 0.004);
    kazanc.gain.exponentialRampToValueAtTime(0.0008, simdi + 0.105);

    kaynak.connect(filtre);
    filtre.connect(kazanc);
    kazanc.connect(cikisAl(ctx));
    bitinceTemizle(kaynak, filtre, kazanc);
    kaynak.start(simdi);
    kaynak.stop(simdi + 0.11);
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Yükselen majör zafer akoru.
 */
export function zaferSesiCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const notalar = [261.63, 329.63, 392.0, 523.25];
    notalar.forEach((f, i) => {
      const t = simdi + i * 0.1;
      const osilator = ctx.createOscillator();
      const kazanc = ctx.createGain();
      osilator.type = 'triangle';
      osilator.frequency.setValueAtTime(f, t);

      kazanc.gain.setValueAtTime(0.0008, t);
      kazanc.gain.linearRampToValueAtTime(0.075, t + 0.025);
      kazanc.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);

      osilator.connect(kazanc);
      kazanc.connect(cikis);
      bitinceTemizle(osilator, kazanc);
      osilator.start(t);
      osilator.stop(t + 0.48);
    });
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Alçalan minör yenilgi akoru.
 */
export function yenilgiSesiCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);
    const notalar = [220.0, 174.61, 146.83, 110.0];
    notalar.forEach((f, i) => {
      const t = simdi + i * 0.14;
      const osilator = ctx.createOscillator();
      const kazanc = ctx.createGain();
      osilator.type = 'sine';
      osilator.frequency.setValueAtTime(f, t);

      kazanc.gain.setValueAtTime(0.0008, t);
      kazanc.gain.linearRampToValueAtTime(0.08, t + 0.03);
      kazanc.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);

      osilator.connect(kazanc);
      kazanc.connect(cikis);
      bitinceTemizle(osilator, kazanc);
      osilator.start(t);
      osilator.stop(t + 0.5);
    });
  } catch {
    // Ses hatası oyunu kesmez
  }
}

/**
 * Kara Ordu istilası başladığında çalan düşük frekanslı, gerilimli savaş borazanı ve davul sesi.
 */
export function istilaBorazaniCal() {
  const ctx = baglamAl();
  if (!ctx) return;
  try {
    const simdi = ctx.currentTime;
    const cikis = cikisAl(ctx);

    // 1) Derin bakır savaş borazanı (çift detune sawtooth + lowpass filtre)
    [73.42, 74.1, 110.0].forEach((frekans, idx) => {
      const osilator = ctx.createOscillator();
      const filtre = ctx.createBiquadFilter();
      const kazanc = ctx.createGain();

      osilator.type = idx === 2 ? 'triangle' : 'sawtooth';
      osilator.frequency.setValueAtTime(frekans * 0.94, simdi);
      osilator.frequency.linearRampToValueAtTime(frekans, simdi + 0.25);
      osilator.frequency.linearRampToValueAtTime(frekans * 0.97, simdi + 1.45);

      filtre.type = 'lowpass';
      filtre.frequency.setValueAtTime(240, simdi);
      filtre.frequency.linearRampToValueAtTime(540, simdi + 0.45);
      filtre.frequency.exponentialRampToValueAtTime(190, simdi + 1.55);

      const tepeKazanc = idx === 2 ? 0.05 : 0.075;
      kazanc.gain.setValueAtTime(0.0008, simdi);
      kazanc.gain.linearRampToValueAtTime(tepeKazanc, simdi + 0.22);
      kazanc.gain.setValueAtTime(tepeKazanc, simdi + 0.95);
      kazanc.gain.exponentialRampToValueAtTime(0.0008, simdi + 1.6);

      osilator.connect(filtre);
      filtre.connect(kazanc);
      kazanc.connect(cikis);
      bitinceTemizle(osilator, filtre, kazanc);
      osilator.start(simdi);
      osilator.stop(simdi + 1.65);
    });

    // 2) İki ağır savaş davulu vuruşu
    [0, 0.42].forEach((gecikme) => {
      const t = simdi + gecikme;
      const davul = ctx.createOscillator();
      const dKazanc = ctx.createGain();
      davul.type = 'sine';
      davul.frequency.setValueAtTime(92, t);
      davul.frequency.exponentialRampToValueAtTime(32, t + 0.34);

      dKazanc.gain.setValueAtTime(0.001, t);
      dKazanc.gain.linearRampToValueAtTime(0.17, t + 0.006);
      dKazanc.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      davul.connect(dKazanc);
      dKazanc.connect(cikis);
      bitinceTemizle(davul, dKazanc);
      davul.start(t);
      davul.stop(t + 0.38);
    });
  } catch {
    // Ses hatası oyunu kesmez
  }
}
