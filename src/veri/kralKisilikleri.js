export const EVLILIK_CEYIZ_BEDELI = 300;
export const TAKVIYE_BEKLEME_GUN = 15;
export const HANEDAN_TICARET_ALTIN = 15;

export const DIPLOMATIK_STATULER = [
  'Savaşta',
  'Tarafsız',
  'Saldırmazlık Paktı',
  'Müttefik',
  'Hanedan İttifakı',
];

export const STATU_STILLERI = {
  Savaşta: {
    yaziRengi: '#991b1b',
    arkaPlan: '#fee2e2',
    kenarlik: '#dc2626',
  },
  Tarafsız: {
    yaziRengi: '#4a3a2a',
    arkaPlan: '#ede4cf',
    kenarlik: '#b8a586',
  },
  'Saldırmazlık Paktı': {
    yaziRengi: '#163756',
    arkaPlan: '#dce7f2',
    kenarlik: '#1f4e78',
  },
  Müttefik: {
    yaziRengi: '#1e4835',
    arkaPlan: '#dfeee6',
    kenarlik: '#2f6b4f',
  },
  'Hanedan İttifakı': {
    yaziRengi: '#78480a',
    arkaPlan: '#fef3c7',
    kenarlik: '#d99b26',
  },
};

export const KRAL_KISILIKLERI = {
  kizil_sancak: {
    krallikId: 'kizil_sancak',
    hukumdarAdi: 'Alparslan Sungur',
    unvan: 'Kızıl Sancak Beyi',
    cinsiyet: 'erkek',
    kisilik: 'Kibirli ve Savaşçı',
    ozet: 'Güce ve cesarete saygı duyar, zayıflığı küçümser. Tehditlere kılıçla karşılık verir; ancak güçlü ordularla veya cömert haraçlarla uzlaşabilir.',
    baslangicIliski: -20,
    baslangicStatu: 'Tarafsız',
    acilisSelami:
      'Sancaklarımız rüzgârda kan rengi dalgalanır. Huzuruma ne maksatla elçi gönderdin?',
  },
  altin_ovakent: {
    krallikId: 'altin_ovakent',
    hukumdarAdi: 'Melike Leyla Hatun',
    unvan: 'Ovakent Hâkimi',
    cinsiyet: 'kadin',
    kisilik: 'Tüccar ve Çıkarcı',
    ozet: 'Altın, ticaret kervanları ve kârlı anlaşmalar her şeyden önce gelir. Cömert altın teklifleriyle pakt ve ittifak kurmaya açıktır.',
    baslangicIliski: 15,
    baslangicStatu: 'Tarafsız',
    acilisSelami:
      'Ovakent pazarlarında barış altınla tartılır. Hazineye ve ticarete fayda getirecek her söze kulağımız açıktır.',
  },
  demir_kale: {
    krallikId: 'demir_kale',
    hukumdarAdi: 'Uluç Timurtaş',
    unvan: 'Demir Kale Muhafızı',
    cinsiyet: 'erkek',
    kisilik: 'Onurlu ve Tedbirli',
    ozet: 'Sözüne sadıktır, ihaneti asla unutmaz. Saygılı ve adil diplomasiye olumlu yaklaşır; zorbalığa karşı surlarını kapatır.',
    baslangicIliski: 5,
    baslangicStatu: 'Tarafsız',
    acilisSelami:
      'Demir Kale dosta kalkan, düşmana örstür. Sözünüz mertçe ise buyurun, dinliyorum.',
  },
  bati_birligi: {
    krallikId: 'bati_birligi',
    hukumdarAdi: 'Begüm Defne Hatun',
    unvan: 'Batı Kıyıları Hâkimi',
    cinsiyet: 'kadin',
    kisilik: 'Kurnaz ve Fırsatçı',
    ozet: 'Rüzgâr ne yönden eserse yelkenini oraya çevirir. Güçlüden çekinir, zayıf düşenden taviz koparmayı sever.',
    baslangicIliski: -5,
    baslangicStatu: 'Tarafsız',
    acilisSelami:
      'Batı kıyılarında sular sık değişir. Bakalım mektubunuz hangi rüzgârı getirmiş?',
  },
};

export const YABANCI_KRALLIK_SIRASI = [
  'kizil_sancak',
  'altin_ovakent',
  'demir_kale',
  'bati_birligi',
];

/**
 * YZ onur kuralı: Onurlu / Tedbirli krallar ve beyler asla kervan yağmalamaz;
 * yalnızca Kurnaz / Savaşçı krallar düşman kervanlarına baskın yapar.
 */
export function kervanYagmalayabilirMi(krallikId) {
  const kisilik = KRAL_KISILIKLERI[krallikId]?.kisilik || '';
  if (kisilik.includes('Onurlu') || kisilik.includes('Tedbirli')) {
    return false;
  }
  return kisilik.includes('Kurnaz') || kisilik.includes('Savaşçı');
}

export function iliskiEtiketiAl(puan) {
  if (puan >= 60) return 'Sarsılmaz Dost';
  if (puan >= 25) return 'Dostane';
  if (puan >= -15) return 'Temkinli';
  if (puan >= -50) return 'Gergin';
  return 'Kanlı Düşman';
}

export function baslangicDiplomasiDurumuOlustur() {
  const durum = {};
  for (const krallikId of YABANCI_KRALLIK_SIRASI) {
    const profil = KRAL_KISILIKLERI[krallikId];
    durum[krallikId] = {
      krallikId,
      iliski: profil.baslangicIliski,
      statu: profil.baslangicStatu,
      esKrallikId: null,
      esAdi: null,
      okunmamisVarMi: false,
      mesajlar: [
        {
          id: `msg_bas_${krallikId}`,
          gonderen: 'kral',
          metin: profil.acilisSelami,
          tarih: '1. Yıl - Bahar, 1. Gün',
          kaynak: null,
          etkiler: null,
        },
      ],
    };
  }
  return durum;
}

export function baslangicKronikKayitlariOlustur(oyuncuKrallikAdi = 'Kuzey Beyliği') {
  const ad = (oyuncuKrallikAdi || 'Kuzey Beyliği').trim() || 'Kuzey Beyliği';
  return [
    {
      id: 'krn_kurulus',
      tarih: '1. Yıl - Bahar, 1. Gün',
      kategori: 'kurulus',
      baslik: 'Diyarda Yeni Çağ',
      metin: `Beş kadim krallığın sancakları diyarın dört bir yanında dalgalanmaya başladı. ${ad} ordusunu başkenti önünde toplarken, gözler sınır boylarındaki kalelere ve tahtın kaderini belirleyecek elçilik mektuplarına çevrildi.`,
      kaynak: 'yedek',
      yukleniyorMu: false,
    },
  ];
}

function aralikta(deger, alt, ust) {
  return Math.max(alt, Math.min(ust, deger));
}

function metindenAltinCikar(metin) {
  const eslesme = metin.match(/(\d{1,5})\s*(altın|altin|akçe|akce|sikke)/i);
  return eslesme ? Math.min(500, parseInt(eslesme[1], 10)) : 0;
}

function sablonSec(liste, indeks) {
  if (!liste || liste.length === 0) return '';
  return liste[Math.abs(indeks) % liste.length];
}

/**
 * Yerel diplomasi motoru: anahtar kelimeler, altın teklifi, güç dengesi ve
 * hükümdar kişiliğine göre çeşitli ve tutarlı Orta Çağ yanıtları üretir.
 */
export function yedekDiplomasiYanitiUret(baglam) {
  const {
    oyuncuKrallikAdi,
    oyuncuHukumdar,
    kralProfili,
    mevcutIliski,
    mevcutStatu,
    oyuncuAsker,
    kralAsker,
    oyuncuAltin,
    oyuncuMesaji,
    sonMesajlar,
    hanedanDurumu,
    hedefKralEsKrallikId,
    hedefKralEsAdi,
    butonEvlilikTeklifiMi,
  } = baglam;

  const oyuncuAd = (oyuncuKrallikAdi || 'Kuzey Beyliği').trim() || 'Kuzey Beyliği';
  const hukumdarHitap =
    oyuncuHukumdar?.tamAd ||
    (oyuncuHukumdar?.cinsiyet === 'kadin' ? 'Melike' : 'Kral');
  const kisaHitap =
    oyuncuHukumdar?.cinsiyet === 'kadin'
      ? `${oyuncuHukumdar?.unvan || 'Hatun'}ım`
      : `${oyuncuHukumdar?.unvan || 'Bey'}im`;
  const kucuk = (oyuncuMesaji || '').toLocaleLowerCase('tr-TR');
  const teklifEdilenAltin = metindenAltinCikar(kucuk);
  const gecerliAltin = Math.min(teklifEdilenAltin, Math.max(0, oyuncuAltin));
  const varyantIndeks = (sonMesajlar?.length || 0) + kucuk.length;

  const savasciMi = kralProfili.kisilik.includes('Savaşçı');
  const tuccarMi = kralProfili.kisilik.includes('Tüccar');
  const onurluMu = kralProfili.kisilik.includes('Onurlu');
  const kurnazMi = kralProfili.kisilik.includes('Kurnaz');
  const oyuncuOnurluMu = baglam.oyuncuKisilik === 'onurlu';

  const oyuncuBarizUstunMu = oyuncuAsker >= Math.max(1, kralAsker) * 1.4;

  const evlilikKelimeleri =
    /evlen|evlilik|izdivaç|izdivac|nikâh|nikah|eşim ol|esim ol|hayatını birleştir|hayatini birlestir|hanedan bağı|hanedan bagi|çeyiz|ceyiz|düğün|dugun/;
  const haracTalebi =
    /haraç ver|harac ver|altın öde|altin ode|kalemi geri|teslim et|teslim ol|çekilmezsen|cekilmezsen|boyun eğ|boyun eg/;
  const savasKelimeleri =
    /savaş|savas|yok ol|kuşat|kusat|tehdit|kılıç|kilic|kan dök|saldırı|saldiri|saldır(?!maz)|saldir(?!maz)|ez\b|ordunla/;
  const hakaretKelimeleri = /korkak|aciz|zavallı|zavalli|hain|rezil|alçak|alcak/;
  const ittifakKelimeleri =
    /ittifak|müttefik|muttefik|birleş|birles|omuz omuza|ortak düşman|birlik olalım/;
  const barisKelimeleri =
    /barış|baris|ateşkes|ateskes|sulh|kan dökülmesin|savaşı bitir|savasi bitir/;
  const paktKelimeleri =
    /saldırmazlık|saldirmazlik|pakt|sınır|sinir|güvence|guvence|anlaşma|anlasma|antlaşma|antlasma/;
  const ticaretKelimeleri =
    /ticaret|kervan|pazar|alışveriş|alisveris|erzak|yollar|mal|gümrük|gumruk/;
  const hediyeKelimeleri = /altın|altin|haraç|harac|hediye|sikke|akçe|akce|bağış|bagis/;

  let cevapMetni = '';
  let iliskiDegisimi = 2;
  let yeniStatu = mevcutStatu;
  let altinTransferi = 0;
  let anlasmaKabulEdildiMi = false;
  let evlilikKabulEdildiMi = false;
  let evlilikTeklifiGerekliAltin = 0;

  if (butonEvlilikTeklifiMi || evlilikKelimeleri.test(kucuk)) {
    const oyuncuEvliMi = Boolean(
      hanedanDurumu?.evliMi || hanedanDurumu?.esKrallikId
    );
    const hedefEvliMi = Boolean(hedefKralEsKrallikId);
    const buKralEsMi =
      oyuncuEvliMi && hanedanDurumu?.esKrallikId === kralProfili.krallikId;
    if (buKralEsMi) {
      iliskiDegisimi = 0;
      yeniStatu = 'Hanedan İttifakı';
      evlilikKabulEdildiMi = false;
      cevapMetni = `Ben zaten ${hedefKralEsAdi || hukumdarHitap} ile evliyim. Hanedanlarımız ebedi bir yeminle birleşmiştir.`;
    } else if (hedefEvliMi) {
      iliskiDegisimi = -6;
      evlilikKabulEdildiMi = false;
      cevapMetni = `Ben zaten ${hedefKralEsAdi || 'bir başka hükümdar'} ile evliyim; bu teklifi kabul etmem mümkün değildir.`;
    } else if (oyuncuEvliMi) {
      iliskiDegisimi = -8;
      evlilikKabulEdildiMi = false;
      cevapMetni = `Bu ne cüret ${hukumdarHitap}? Zaten ${hanedanDurumu?.esAdi || 'bir başka hükümdar'} ile evliyken bana nasıl izdivaç teklif edersin! Teklifin reddedilmiştir.`;
    } else if (mevcutIliski >= 40) {
      evlilikKabulEdildiMi = true;
      anlasmaKabulEdildiMi = true;
      yeniStatu = 'Hanedan İttifakı';
      iliskiDegisimi = Math.max(0, 100 - mevcutIliski);
      altinTransferi = gecerliAltin > 0 ? -Math.min(gecerliAltin, EVLILIK_CEYIZ_BEDELI) : 0;
      cevapMetni = `${kralProfili.hukumdarAdi} yüzünde asil bir tebessümle mührünü bastı: "${hukumdarHitap}, aramızdaki sarsılmaz dostluk bu kutlu birlikle taçlansın. İzdivaç teklifini kabul ediyorum!"`;
    } else if (
      (butonEvlilikTeklifiMi && oyuncuAltin >= EVLILIK_CEYIZ_BEDELI) ||
      gecerliAltin >= EVLILIK_CEYIZ_BEDELI
    ) {
      evlilikKabulEdildiMi = true;
      anlasmaKabulEdildiMi = true;
      yeniStatu = 'Hanedan İttifakı';
      iliskiDegisimi = Math.max(0, 100 - mevcutIliski);
      altinTransferi = -EVLILIK_CEYIZ_BEDELI;
      cevapMetni = `${kralProfili.hukumdarAdi} gönderilen ${EVLILIK_CEYIZ_BEDELI} altınlık görkemli çeyizi görünce razı oldu: "${hukumdarHitap}, bu cömert nişan hanedanlarımızı birleştirmeye yeter. Düğün hazırlıkları başlasın!"`;
    } else {
      evlilikTeklifiGerekliAltin = EVLILIK_CEYIZ_BEDELI;
      iliskiDegisimi = 2;
      cevapMetni = `Kraliyet izdivacı hafif alınacak bir iş değildir ${kisaHitap}. Bu birliği kabul etmem için ya aramızdaki ilişkiyi +40 seviyesine çıkar ya da ${EVLILIK_CEYIZ_BEDELI} altın çeyiz sun.`;
    }
  } else if (haracTalebi.test(kucuk)) {
    if (oyuncuBarizUstunMu && (kurnazMi || tuccarMi)) {
      const haraç = tuccarMi ? 85 : 55;
      iliskiDegisimi = -10;
      yeniStatu = mevcutStatu === 'Savaşta' ? 'Tarafsız' : 'Saldırmazlık Paktı';
      altinTransferi = haraç;
      anlasmaKabulEdildiMi = true;
      cevapMetni = sablonSec(
        [
          `Ordularının gölgesini görmezden gelemem ${oyuncuAd} hükümdarı. Gereksiz kan akmasın diye ${haraç} altın gönderiyorum; kılıçlar şimdilik kınında kalsın.`,
          `Akıllı bir hükümdar fırtınaya karşı direnmez. ${haraç} altın hazinemizden ayrıldı; lakin bu borcu unutmam.`,
        ],
        varyantIndeks
      );
    } else {
      iliskiDegisimi = savasciMi ? -30 : onurluMu ? -26 : -22;
      yeniStatu = 'Savaşta';
      cevapMetni = sablonSec(
        [
          `${kralProfili.hukumdarAdi} fermanını yere çaldı: "Benden haraç veya toprak istemek ne cüret! Gel de alabiliyorsan kılıçla al!"`,
          `Surlarımın ardında çelik ve onur vardır, korku değil. Bu tehdidin karşılığı ancak meydanda verilir; savaş başlamıştır!`,
        ],
        varyantIndeks
      );
    }
  } else if (savasKelimeleri.test(kucuk) || hakaretKelimeleri.test(kucuk)) {
    iliskiDegisimi = savasciMi ? -32 : onurluMu ? -28 : -24;
    yeniStatu = 'Savaşta';
    cevapMetni = sablonSec(
      [
        `${kralProfili.hukumdarAdi} mektubunu kılıç ucunda yırttı: "Bu küstahlığın bedelini meydanda ödeyeceksin! Sancaklarımı topla, savaşımız başlamıştır!"`,
        `Sözlerin sınırları aştı ${oyuncuAd}. ${kralProfili.unvan} olarak bu meydan okumayı cevapsız bırakamam; ordularım yola çıkıyor.`,
        `Onurumuza gölge düşüren bu satırlar kanla silinecektir. Kalkanlarınızı hazırlayın, borular savaş için çalıyor!`,
      ],
      varyantIndeks
    );
  } else if (ittifakKelimeleri.test(kucuk)) {
    const ittifakEsigi =
      tuccarMi && gecerliAltin >= 100
        ? -5
        : kurnazMi && oyuncuAsker > kralAsker
        ? 0
        : onurluMu
        ? 25
        : 20;

    if (teklifEdilenAltin > oyuncuAltin) {
      iliskiDegisimi = -6;
      cevapMetni = `Hazinenin kaldırmayacağı altınlardan söz etme elçi. Önce sözünün arkasını doldur, ittifakı ondan sonra konuşuruz.`;
    } else if (mevcutIliski >= ittifakEsigi || gecerliAltin >= 150) {
      iliskiDegisimi = gecerliAltin >= 100 ? 24 : 18;
      yeniStatu = 'Müttefik';
      altinTransferi = gecerliAltin > 0 ? -gecerliAltin : 0;
      anlasmaKabulEdildiMi = true;
      cevapMetni =
        altinTransferi < 0
          ? sablonSec(
              [
                `Teklifin hazinemizi ve onurumuzu memnun etti. ${Math.abs(altinTransferi)} altınlık jestin karşılığında kılıçlarımız artık aynı safta parlayacak; ittifakımız mübarek olsun!`,
                `Kervanlarımız ve sancaklarımız bundan böyle tek bayrak altında yürüyecektir. ${Math.abs(altinTransferi)} altın mühür bedeli olarak kabul edildi.`,
              ],
              varyantIndeks
            )
          : sablonSec(
              [
                `Ortak menfaatlerimiz ve gösterdiğin dostluk bu birliği kutsar. Artık diyarın en sarsılmaz müttefikleriyiz!`,
                `${oyuncuAd} ile omuz omuza durmak benim için de büyük bir kazançtır. Yeminimiz mühürlendi, dostluğumuz daim olsun.`,
              ],
              varyantIndeks
            );
    } else {
      iliskiDegisimi = 5;
      cevapMetni = sablonSec(
        [
          `İttifak ağır bir yemindir; henüz aramızda bu denli derin bir güven yok. Önce bir saldırmazlık paktıyla ya da cömert bir altın jestiyle niyetini kanıtla.`,
          `Sancaklarımızı birleştirmeden evvel birbirimizin sözünü sınamalıyız. Şimdilik ticaret ve sınır güvencesiyle yetinelim.`,
        ],
        varyantIndeks
      );
    }
  } else if (barisKelimeleri.test(kucuk)) {
    if (mevcutStatu === 'Savaşta') {
      if (gecerliAltin >= 80 || oyuncuAsker >= kralAsker * 0.9 || mevcutIliski >= -35) {
        iliskiDegisimi = gecerliAltin >= 80 ? 22 : 15;
        yeniStatu = 'Tarafsız';
        altinTransferi = gecerliAltin > 0 ? -gecerliAltin : 0;
        anlasmaKabulEdildiMi = true;
        cevapMetni = sablonSec(
          [
            `İki taraf da yeterince kan döktü. Barış şartların kabul edildi; kılıçlarımız kınına giriyor, lakin gözümüz sınırda olacak.`,
            `Köylerimiz yanmaya devam etsin istemem. Ateşkes mühürlendi ${oyuncuAd}; umarım bu sulh kalıcı olur.`,
          ],
          varyantIndeks
        );
      } else {
        iliskiDegisimi = -2;
        cevapMetni = `Henüz diz çökmüş değiliz. Barış istiyorsan ya kılıçtan güçlü bir tazminat sun ya da meydanda üstünlüğünü kanıtla.`;
      }
    } else {
      iliskiDegisimi = 8;
      yeniStatu = mevcutStatu === 'Tarafsız' && mevcutIliski >= 10 ? 'Saldırmazlık Paktı' : mevcutStatu;
      anlasmaKabulEdildiMi = yeniStatu !== mevcutStatu;
      cevapMetni = sablonSec(
        [
          `Aramızda zaten kılıç şakırtısı yok ${oyuncuAd}. Sulh niyetin divanımızda memnuniyetle karşılandı.`,
          `Barışı korumak her hükümdarın akıllı seçimidir. Sınır boylarımızdaki huzur daim olsun.`,
        ],
        varyantIndeks
      );
    }
  } else if (ticaretKelimeleri.test(kucuk)) {
    if (mevcutStatu === 'Savaşta') {
      iliskiDegisimi = -3;
      cevapMetni = `Savaş boruları çalarken kervanlar yol alamaz. Önce barış konuşalım, sonra ticareti tartarız.`;
    } else if (tuccarMi) {
      iliskiDegisimi = 16;
      altinTransferi = mevcutIliski >= 20 ? 30 : 0;
      anlasmaKabulEdildiMi = true;
      if (mevcutStatu === 'Tarafsız' && mevcutIliski + iliskiDegisimi >= 20) {
        yeniStatu = 'Saldırmazlık Paktı';
      }
      cevapMetni =
        altinTransferi > 0
          ? `İşte kulağıma en hoş gelen sözler! Kervan yollarını açtık; ilk gümrük payı olarak ${altinTransferi} altın hazinenize gönderildi.`
          : `Altın ve erzak akışı her iki tahtı da güçlendirir. ${oyuncuAd} tüccarları bundan böyle Ovakent pazarlarında güvenle alışveriş yapabilir.`;
    } else {
      iliskiDegisimi = 10;
      anlasmaKabulEdildiMi = true;
      cevapMetni = sablonSec(
        [
          `Kervanların geçmesi sınırlarımızı canlandırır. Tüccarlarınıza güvenli geçiş sözü veriyorum.`,
          `Pazarlarda dönen ticaret halkımızın refahını artırır. Bu teklifine sıcak bakıyorum.`,
        ],
        varyantIndeks
      );
    }
  } else if (paktKelimeleri.test(kucuk)) {
    if (mevcutStatu === 'Savaşta') {
      iliskiDegisimi = 2;
      cevapMetni = `Evvela aramızdaki savaşı bitirip barış yapalım; saldırmazlık paktını ondan sonra imzalarız.`;
    } else if (mevcutIliski >= -15 || gecerliAltin >= 60) {
      iliskiDegisimi = gecerliAltin >= 60 ? 18 : 12;
      yeniStatu = mevcutStatu === 'Müttefik' ? 'Müttefik' : 'Saldırmazlık Paktı';
      altinTransferi = gecerliAltin > 0 ? -gecerliAltin : 0;
      anlasmaKabulEdildiMi = true;
      cevapMetni =
        altinTransferi < 0
          ? `Altının sesi kılıç şakırtısından hoştur. ${Math.abs(altinTransferi)} altın karşılığında sınırlarımız güvende olacak; saldırmazlık paktımız hayırlı olsun.`
          : sablonSec(
              [
                `Sözün akılcı ve ölçülü. Sınır boylarımızda huzuru korumak adına saldırmazlık paktını kabul ediyorum.`,
                `İki krallık da bu anlaşmadan kazançlı çıkar. Mühürler basıldı, ordularımız birbirine dokunmayacaktır.`,
              ],
              varyantIndeks
            );
    } else {
      iliskiDegisimi = 3;
      cevapMetni = `Sözlerin kulağa hoş gelse de sana güvenmek için henüz erken. Biraz daha zaman ve samimiyet gerekir.`;
    }
  } else if (hediyeKelimeleri.test(kucuk) && teklifEdilenAltin > 0) {
    if (teklifEdilenAltin > oyuncuAltin) {
      iliskiDegisimi = -5;
      cevapMetni = `Hazinenin olmayan altını vaat etmekle dostluk kazanılmaz elçi.`;
    } else {
      iliskiDegisimi = tuccarMi ? 22 : kurnazMi ? 16 : 12;
      altinTransferi = -gecerliAltin;
      anlasmaKabulEdildiMi = true;
      cevapMetni = sablonSec(
        [
          `Gönderdiğin ${gecerliAltin} altınlık hediye divanımızda hoş karşılandı. Bu cömertliğin dostluğumuzu pekiştirecektir.`,
          `Hazinenin cömertliği gözümüzden kaçmadı. ${gecerliAltin} altın kabul edildi; mektubun artık daha sıcak karşılanacak.`,
        ],
        varyantIndeks
      );
    }
  } else {
    iliskiDegisimi = onurluMu ? 5 : 4;
    if (savasciMi) {
      cevapMetni = sablonSec(
        [
          `Sözlerin kulağıma ulaştı ${oyuncuAd}. Kılıcının keskinliği de dilin kadar güçlü müdür, zamanla göreceğiz.`,
          `Bizim divanda laf değil cesaret ve kararlılık konuşur. Somut bir teklifin varsa açıkça söyle.`,
          `Sancaklarım hazır, atlarım eyerli bekler. Barış mı ararsın, savaş mı, meramını netleştir.`,
        ],
        varyantIndeks
      );
    } else if (tuccarMi) {
      cevapMetni = sablonSec(
        [
          `Mektubunu okudum ${oyuncuAd}. Kervanlarımıza ve hazinemize fayda getirecek her öneriye kapım açıktır.`,
          `Zaman da altın kadar kıymetlidir. Ticaret ya da anlaşma teklifin varsa duymak isterim.`,
          `Pazarlarımızda dostluk da rekabet de kazançlıdır. Nasıl bir anlaşma istersin?`,
        ],
        varyantIndeks
      );
    } else if (onurluMu) {
      cevapMetni = sablonSec(
        [
          `Sözün mertçe ise dinlemeye hazırım ${oyuncuAd}. Demir Kale verdiği sözden asla dönmez.`,
          `Diyarın dengesi sabır ve adaletle korunur. Niyetini açıkça beyan edersen değerlendiririm.`,
          `Mektubun divanımızda okundu. Barıştan veya ortak düzenden yana isen kapımız açıktır.`,
        ],
        varyantIndeks
      );
    } else {
      cevapMetni = sablonSec(
        [
          `İlginç satırlar yazmışsın ${oyuncuAd}. Rüzgârın nereden eseceğini iyi takip edelim, elbet ortak bir yol bulunur.`,
          `Batı kıyılarında her mektup ikinci bir anlam taşır. Teklifini biraz daha açarsan ne kazanç sağlayacağını tartarım.`,
          `Şimdilik izlemedeyim ${kisaHitap}. Diyardaki güçler değiştikçe bizim sözümüz de şekillenir.`,
        ],
        varyantIndeks
      );
    }
  }

  if (evlilikKabulEdildiMi) {
    iliskiDegisimi = Math.max(0, 100 - mevcutIliski);
  } else {
    if (oyuncuOnurluMu && onurluMu && iliskiDegisimi > 0) {
      iliskiDegisimi = Math.min(35, iliskiDegisimi + 4);
    }
    // Diplomat Kademe 1: Etkili Elçiler (+%25 olumlu ilişki artışı)
    if (
      iliskiDegisimi > 0 &&
      Array.isArray(baglam.acikYetenekler) &&
      baglam.acikYetenekler.includes('etkili_elciler')
    ) {
      iliskiDegisimi = Math.min(40, Math.round(iliskiDegisimi * 1.25));
    }
  }

  return {
    cevapMetni,
    iliskiDegisimi: aralikta(iliskiDegisimi, -40, 100),
    yeniStatu,
    altinTransferi: aralikta(altinTransferi, -Math.max(0, oyuncuAltin), 250),
    anlasmaKabulEdildiMi,
    evlilikKabulEdildiMi,
    evlilikTeklifiGerekliAltin,
  };
}

/**
 * Yerel vakayiname motoru: önemli savaş ve diplomatik olaylar için
 * çeşitlendirilmiş 2-3 cümlelik Orta Çağ tarih kaydı üretir.
 */
export function yedekKronikMetniUret(olay) {
  const tarih = olay.tarih || 'Belirsiz Gün';
  const baslik = olay.baslik || 'Önemli Hadise';
  const detay = olay.detayMetni || '';
  const indeks = baslik.length + detay.length + tarih.length;

  if (olay.kategori === 'kusatma_zafer') {
    return sablonSec(
      [
        `${tarih} günü diyarın tarihine altın harflerle kazındı. ${baslik} sonunda surlar aşıldı ve zafer sancağı göğe yükseldi. ${detay} Bu fetih, krallıklar arasındaki güç dengesini derinden sarstı.`,
        `${tarih} şafağında burçlarda yükselen toz bulutu gün boyu dağılmadı. ${baslik} neticesinde savunmacıların direnci kırıldı ve şehir yeni hâkimine boyun eğdi. ${detay}`,
        `Vakayinamelere göre ${tarih} günü unutulmaz bir kuşatmaya sahne oldu. ${baslik} ile kapılar açılırken, düşen sancakların yerini yenileri aldı. ${detay}`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'savas_zafer') {
    return sablonSec(
      [
        `${tarih} şafağında çelikler çarpıştı ve savaş meydanı toz bulutuna büründü. ${baslik} sonunda üstünlük kurulup düşman safları dağıtıldı. ${detay}`,
        `${tarih} gününde iki ordu açık alanda karşı karşıya geldi. Ok yağmuru ve süvari hücumlarının ardından ${baslik} kesin bir zaferle neticelendi. ${detay}`,
        `Ozanların türkülerine konu olacak ${tarih} gününde ${baslik} gerçekleşti. Kalkan duvarları sarsıldı, fakat sonunda zafer boruları galip taraf için çaldı. ${detay}`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'savas_yenilgi' || olay.kategori === 'geri_cekilme') {
    return sablonSec(
      [
        `${tarih} gününde diyar kanlı bir sınamaya tanıklık etti. ${baslik} sırasında saflar sarsıldı ve ordular güçlükle geri çekildi. ${detay} Tarihçiler bu günü acı bir ders olarak kayda geçti.`,
        `${tarih} akşamına dek süren çatışmaların ardından ${baslik} ağır bir imtihanla sonuçlandı. ${detay} Hayatta kalan neferler yaralı sancaklarını koruyarak geriye sığındı.`,
        `Kızıl bir gün batımına sahne olan ${tarih} tarihinde ${baslik} yaşandı. ${detay} Divanda şimdi yeni bir toparlanma ve rövanş planı konuşulmaktadır.`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'ittifak') {
    return sablonSec(
      [
        `${tarih} tarihinde saraylardan mühürlü fermanlar gönderildi. ${baslik} ile iki hükümdar omuz omuza durmaya yemin etti. ${detay} Bu kutlu birlik, rakiplerin yüreğine korku saldı.`,
        `${tarih} gününde elçiler kılıçlarını aynı masada çaprazlayarak ant içti. ${baslik} neticesinde iki krallığın kaderi birleşti. ${detay}`,
        `Diyarın büyük meclislerinde yankılanan ${tarih} gününde ${baslik} ilan edildi. ${detay} Komşu tahtlar bu yeni ittifakın gölgesinde tedirginlikle bekleyişe geçti.`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'pakt' || olay.kategori === 'baris') {
    return sablonSec(
      [
        `${tarih} gününde elçiler mühürlerini parşömenlere bastı. ${baslik} neticesinde kılıçlar geçici olarak kınına girdi. ${detay}`,
        `Uzun süren pazarlıkların ardından ${tarih} tarihinde ${baslik} kabul edildi. ${detay} Sınır boylarındaki köylüler nihayet derin bir nefes aldı.`,
        `${tarih} şafağında sınır kalelerine beyaz flamalar çekildi. ${baslik} ile dökülen kanın durması ve ticaretin canlanması umut edildi. ${detay}`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'krallik_yikildi') {
    return sablonSec(
      [
        `${tarih} günü bir çağ kapandı. ${baslik} ile kadim sancaklar indi ve kalan birlikler dört bir yana dağıldı. ${detay}`,
        `Vakayinameciler ${tarih} tarihini kara mürekkeple kaydetti. ${baslik}; son burç da düşünce taht boş kaldı. ${detay}`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'evlilik') {
    return sablonSec(
      [
        `${tarih} günü tüm diyarda yedi gün yedi gece süren görkemli şenlikler düzenlendi. ${baslik} ile iki ulu hanedan altın mühürlü yeminle birleşti. ${detay}`,
        `Saray avlularına altın sırmalı halılar serildiği ${tarih} tarihinde ${baslik} tarihe altın harflerle yazıldı. ${detay} Ozanlar bu kutlu birliğin türküsünü dört bir yana yaydı.`,
        `${tarih} şafağında davullar savaş için değil düğün alayı için çalındı. ${baslik} neticesinde iki krallığın kaderi ve hazineleri kaynaştı. ${detay}`,
      ],
      indeks
    );
  }
  if (olay.kategori === 'savas_ilani') {
    return sablonSec(
      [
        `${tarih} gününde davullar çalındı ve elçiler geri çevrildi. ${baslik} ile diyarda yeni bir fırtına koptu. ${detay} Halk, ufukta beliren sancakların gölgesinde bekleyişe geçti.`,
        `Mühürler kırıldı ve ${tarih} tarihinde ${baslik} tüm diyara duyuruldu. ${detay} Demirci ocakları sabaha kadar söndürülmeden yeni mızraklar dövdü.`,
        `${tarih} günü saray avlusunda savaş boruları yankılandı. ${baslik} ile barış umutları dağılırken ordular sınır boylarına doğru yürüyüşe geçti. ${detay}`,
      ],
      indeks
    );
  }
  return `${tarih} gününde kayda değer bir hadise yaşandı: ${baslik}. ${detay}`;
}
