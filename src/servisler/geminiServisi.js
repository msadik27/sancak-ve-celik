import {
  DIPLOMATIK_STATULER,
  yedekDiplomasiYanitiUret,
  yedekKronikMetniUret,
} from '../veri/kralKisilikleri.js';

// Güncel uyumlu flash modeller
const ADAY_FLASH_MODELLERI = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
];

let aktifModelOnbellegi = null;

function aralikta(deger, alt, ust) {
  return Math.max(alt, Math.min(ust, deger));
}

function envAnahtariAl() {
  const ham = (import.meta.env?.VITE_GEMINI_API_KEY || '').trim();
  if (!ham || ham.toLowerCase().includes('buraya_gemini')) return '';
  return ham;
}

function statuNormalizeEt(hamStatu, varsayilan) {
  if (!hamStatu || typeof hamStatu !== 'string') return varsayilan;
  if (DIPLOMATIK_STATULER.includes(hamStatu)) return hamStatu;

  const kucuk = hamStatu.toLocaleLowerCase('tr-TR');
  if (kucuk.includes('hanedan')) return 'Hanedan İttifakı';
  if (kucuk.includes('savaş') || kucuk.includes('savas')) return 'Savaşta';
  if (kucuk.includes('müttefik') || kucuk.includes('muttefik')) return 'Müttefik';
  if (kucuk.includes('pakt') || kucuk.includes('saldırmaz') || kucuk.includes('saldirmaz')) {
    return 'Saldırmazlık Paktı';
  }
  if (kucuk.includes('tarafsız') || kucuk.includes('tarafsiz')) return 'Tarafsız';
  return varsayilan;
}

function diplomasiYanitiniDogrula(hamVeri, baglam) {
  const oyuncuZatenEvli = Boolean(
    baglam.hanedanDurumu?.evliMi || baglam.hanedanDurumu?.esKrallikId
  );
  const hedefZatenEvli = Boolean(baglam.hedefKralEsKrallikId);
  const evlilikYasak = oyuncuZatenEvli || hedefZatenEvli;
  let evlilikKabulEdildiMi = Boolean(hamVeri?.evlilikKabulEdildiMi) && !evlilikYasak;
  const evlilikTeklifiGerekliAltin = aralikta(
    Math.round(Number(hamVeri?.evlilikTeklifiGerekliAltin) || 0),
    0,
    500
  );

  let iliskiDegisimi = aralikta(
    Math.round(Number(hamVeri?.iliskiDegisimi) || 0),
    -40,
    evlilikKabulEdildiMi ? 100 : 35
  );
  let yeniStatu = statuNormalizeEt(hamVeri?.yeniStatu, baglam.mevcutStatu);
  let anlasmaKabulEdildiMi = Boolean(hamVeri?.anlasmaKabulEdildiMi);

  if (evlilikKabulEdildiMi) {
    yeniStatu = 'Hanedan İttifakı';
    iliskiDegisimi = Math.max(0, 100 - baglam.mevcutIliski);
    anlasmaKabulEdildiMi = true;
  } else if (
    iliskiDegisimi > 0 &&
    Array.isArray(baglam.acikYetenekler) &&
    baglam.acikYetenekler.includes('etkili_elciler')
  ) {
    iliskiDegisimi = aralikta(Math.round(iliskiDegisimi * 1.25), -40, 40);
  }

  let altinTransferi = Math.round(Number(hamVeri?.altinTransferi) || 0);
  if (!anlasmaKabulEdildiMi && altinTransferi > 0) {
    altinTransferi = 0;
  }
  altinTransferi = aralikta(altinTransferi, -Math.max(0, baglam.oyuncuAltin), 250);

  let cevapMetni =
    typeof hamVeri?.cevapMetni === 'string' && hamVeri.cevapMetni.trim().length > 0
      ? hamVeri.cevapMetni.trim()
      : yedekDiplomasiYanitiUret(baglam).cevapMetni;

  // Taraflardan biri zaten evliyken API yanlışlıkla evlilik kabul ettiyse zorla reddet
  if (Boolean(hamVeri?.evlilikKabulEdildiMi) && evlilikYasak) {
    evlilikKabulEdildiMi = false;
    anlasmaKabulEdildiMi = false;
    if (altinTransferi < 0) altinTransferi = 0;
    cevapMetni = hedefZatenEvli
      ? `Ben zaten ${baglam.hedefKralEsAdi || 'bir başka hükümdar'} ile evliyim.`
      : `Zaten ${baglam.hanedanDurumu?.esAdi || 'bir başka hükümdar'} ile evlisiniz; yeni bir izdivaç mümkün değildir.`;
  }

  return {
    cevapMetni,
    iliskiDegisimi,
    yeniStatu,
    altinTransferi,
    anlasmaKabulEdildiMi,
    evlilikKabulEdildiMi,
    evlilikTeklifiGerekliAltin,
  };
}

async function geminiJsonCagir(apiAnahtari, prompt, responseSchema, sicaklik = 0.7) {
  const adaylar = [];
  if (aktifModelOnbellegi) adaylar.push(aktifModelOnbellegi);
  for (const m of ADAY_FLASH_MODELLERI) {
    if (!adaylar.includes(m)) adaylar.push(m);
  }

  let sonHata = null;
  for (const modelAdi of adaylar) {
    const kontrolcu = new AbortController();
    const zamanlayici = setTimeout(() => kontrolcu.abort(), 8500);
    try {
      const ucNokta = `https://generativelanguage.googleapis.com/v1beta/models/${modelAdi}:generateContent?key=${encodeURIComponent(
        apiAnahtari
      )}`;
      const yanit = await fetch(ucNokta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: kontrolcu.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: sicaklik,
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      });

      clearTimeout(zamanlayici);

      if (!yanit.ok) {
        sonHata = new Error(`HTTP ${yanit.status}`);
        continue;
      }

      const govde = await yanit.json();
      const hamMetin = govde?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!hamMetin) {
        sonHata = new Error('Boş yanıt');
        continue;
      }

      const ayristirilmis = JSON.parse(hamMetin);
      aktifModelOnbellegi = modelAdi;
      return { veri: ayristirilmis, model: modelAdi };
    } catch (hata) {
      clearTimeout(zamanlayici);
      sonHata = hata;
    }
  }

  throw sonHata || new Error('Bağlantı sağlanamadı');
}

/**
 * Serbest metinli diplomasi mesajını sessizce .env içindeki Gemini API anahtarıyla,
 * anahtar yoksa veya bağlantı kurulamazsa yerel diplomasi motoruyla yanıtlar.
 */
export async function diplomasiMesajiGonder(baglam) {
  // Tek eşlilik kilidi: API çağrısından önce yerel güvenlik kontrolü
  const evlilikKelimeleri =
    /evlen|evlilik|izdivaç|izdivac|nikâh|nikah|eşim ol|esim ol|hayatını birleştir|hayatini birlestir|hanedan bağı|hanedan bagi|çeyiz|ceyiz|düğün|dugun/;
  const oyuncuEvli = Boolean(
    baglam.hanedanDurumu?.evliMi || baglam.hanedanDurumu?.esKrallikId
  );
  const hedefEvli = Boolean(baglam.hedefKralEsKrallikId);
  if (
    (oyuncuEvli || hedefEvli) &&
    (baglam.butonEvlilikTeklifiMi ||
      evlilikKelimeleri.test((baglam.oyuncuMesaji || '').toLocaleLowerCase('tr-TR')))
  ) {
    return {
      ...yedekDiplomasiYanitiUret(baglam),
      evlilikKabulEdildiMi: false,
      kaynak: 'yerel',
      model: null,
    };
  }

  const apiAnahtari = envAnahtariAl();
  if (!apiAnahtari) {
    return {
      ...yedekDiplomasiYanitiUret(baglam),
      kaynak: 'yerel',
      model: null,
    };
  }

  const oyuncuKrallik = baglam.oyuncuKrallikAdi || 'Kuzey Beyliği';
  const hukumdarMetni = baglam.oyuncuHukumdar
    ? `${baglam.oyuncuHukumdar.tamAd} (Cinsiyet: ${
        baglam.oyuncuHukumdar.cinsiyet === 'kadin' ? 'Kadın' : 'Erkek'
      }, Unvan: ${baglam.oyuncuHukumdar.unvan})`
    : oyuncuKrallik;
  const gecmisSatirlari = (baglam.sonMesajlar || [])
    .slice(-3)
    .map((m) =>
      m.gonderen === 'oyuncu'
        ? `- ${hukumdarMetni} Elçisi: "${m.metin}"`
        : `- ${baglam.kralProfili.hukumdarAdi}: "${m.metin}"`
    )
    .join('\n');

  const prompt = `Sen "Sancak ve Çelik" adlı 2D Orta Çağ strateji oyununda bir krallığın hükümdarısın.
Karakterin: ${baglam.kralProfili.hukumdarAdi} (${baglam.kralProfili.unvan}, Cinsiyet: ${
    baglam.kralProfili.cinsiyet === 'kadin' ? 'Kadın' : 'Erkek'
  }, Krallık: ${baglam.krallikAdi})
Kişilik özelliğin: ${baglam.kralProfili.kisilik}
Kişilik özeti: ${baglam.kralProfili.ozet}

Karşındaki oyuncu hükümdarı: ${hukumdarMetni} — hitabını oyuncunun cinsiyetine ve unvanına göre uygun yap.

Mevcut oyun durumu:
- ${oyuncuKrallik} (oyuncu) ile diplomatik statü: ${baglam.mevcutStatu}
- İlişki puanı (-100 ile +100 arası): ${baglam.mevcutIliski}
- Oyuncu evlilik durumu: ${
    baglam.hanedanDurumu?.evliMi
      ? `Evli (Eşi: ${baglam.hanedanDurumu.esAdi})`
      : 'Bekâr'
  }
- ${oyuncuKrallik} gücü: ${baglam.oyuncuAsker} toplam asker, ${baglam.oyuncuYerlesimSayisi} yerleşim, ${baglam.oyuncuAltin} altın
- Senin krallığının gücü: ${baglam.kralAsker} toplam asker, ${baglam.kralYerlesimSayisi} yerleşim, yaklaşık ${baglam.kralTahminiAltin} altın
${baglam.sonSavasOzeti ? `- Son savaş bilgisi: ${baglam.sonSavasOzeti}` : ''}

Son diplomasi yazışmaları:
${gecmisSatirlari || '- (Henüz yazışma yok)'}

${oyuncuKrallik} elçisinin yeni mektubu:
"${baglam.oyuncuMesaji}"

Kurallar:
1. "cevapMetni": Yalnızca Türkçe, Orta Çağ hükümdar üslubuyla, 1-3 cümlelik etkileyici ve kişiliğine uygun bir yanıt yaz.
2. "iliskiDegisimi": -40 ile +35 arası tam sayı (evlilik kabul edildiyse yüksek olabilir).
3. "yeniStatu": Sadece şu beşinden biri olsun: "Savaşta", "Tarafsız", "Saldırmazlık Paktı", "Müttefik", "Hanedan İttifakı".
4. "altinTransferi": Oyuncu sana altın ödüyorsa NEGATİF tam sayı (örneğin -300), sen oyuncuya haraç ödüyorsan POZİTİF tam sayı (örneğin 100), altın alışverişi yoksa 0. Oyuncunun mevcut altını ${baglam.oyuncuAltin}; bundan fazla altın vaat ederse anlaşmayı reddet ve 0 döndür.
5. "anlasmaKabulEdildiMi": Oyuncunun teklif ettiği anlaşma/pakt/ittifak/barış/haraç/evlilik kabul edildiyse true, aksi halde false.
6. "evlilikKabulEdildiMi": Oyuncu evlilik/izdivaç teklif ettiyse; oyuncu zaten evli DEĞİLSE ve ilişki puanı >= +40 veya >= 300 altın çeyiz teklif ettiyse true döndür (yeniStatu "Hanedan İttifakı" olsun). Aksi halde false döndür.
7. "evlilikTeklifiGerekliAltin": Evlilik teklifi düşük ilişki nedeniyle reddedildiyse 300, diğer durumlarda 0 döndür.`;

  const sema = {
    type: 'OBJECT',
    properties: {
      cevapMetni: { type: 'STRING' },
      iliskiDegisimi: { type: 'INTEGER' },
      yeniStatu: { type: 'STRING', enum: DIPLOMATIK_STATULER },
      altinTransferi: { type: 'INTEGER' },
      anlasmaKabulEdildiMi: { type: 'BOOLEAN' },
      evlilikKabulEdildiMi: { type: 'BOOLEAN' },
      evlilikTeklifiGerekliAltin: { type: 'INTEGER' },
    },
    required: [
      'cevapMetni',
      'iliskiDegisimi',
      'yeniStatu',
      'altinTransferi',
      'anlasmaKabulEdildiMi',
      'evlilikKabulEdildiMi',
      'evlilikTeklifiGerekliAltin',
    ],
  };

  try {
    const { veri, model } = await geminiJsonCagir(apiAnahtari, prompt, sema, 0.75);
    return {
      ...diplomasiYanitiniDogrula(veri, baglam),
      kaynak: 'gemini',
      model,
    };
  } catch {
    return {
      ...yedekDiplomasiYanitiUret(baglam),
      kaynak: 'yerel',
      model: null,
    };
  }
}

/**
 * Savaş ve önemli diplomatik olaylar için Orta Çağ vakayiname üslubunda 2-3 cümlelik kronik kaydı üretir.
 */
export async function kronikKaydiUret(olay) {
  const apiAnahtari = envAnahtariAl();
  if (!apiAnahtari) {
    return {
      metin: yedekKronikMetniUret(olay),
      kaynak: 'yerel',
    };
  }

  const prompt = `Sen "Sancak ve Çelik" adlı Orta Çağ strateji oyununun baş vakayinamecisisin.
Aşağıdaki olayı eski bir tarih kitabı / vakayiname üslubuyla, epik ama özlü biçimde TAM 2 veya 3 cümle olarak Türkçe yaz.

Tarih: ${olay.tarih}
Olay Başlığı: ${olay.baslik}
Olay Özeti: ${olay.detayMetni}

Örnek üslup: "2. Yıl, Kışın 12. Gününde Demir Kale surları önünde iki ordu çarpıştı. Kalkan duvarları ok yağmuru altında sarsılırken, gün batımında zafer sancağı göğe yükseldi."`;

  const sema = {
    type: 'OBJECT',
    properties: {
      kronikMetni: { type: 'STRING' },
    },
    required: ['kronikMetni'],
  };

  try {
    const { veri } = await geminiJsonCagir(apiAnahtari, prompt, sema, 0.8);
    const metin =
      typeof veri?.kronikMetni === 'string' && veri.kronikMetni.trim().length > 10
        ? veri.kronikMetni.trim()
        : yedekKronikMetniUret(olay);
    return { metin, kaynak: 'gemini' };
  } catch {
    return {
      metin: yedekKronikMetniUret(olay),
      kaynak: 'yerel',
    };
  }
}
