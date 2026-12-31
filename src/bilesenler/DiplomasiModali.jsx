import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Crown,
  Heart,
  Loader2,
  Lock,
  ScrollText,
  Send,
  ShieldPlus,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import {
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
} from '../sabitler/krallikVerileri.js';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import {
  EVLILIK_CEYIZ_BEDELI,
  KRAL_KISILIKLERI,
  STATU_STILLERI,
  TAKVIYE_BEKLEME_GUN,
  YABANCI_KRALLIK_SIRASI,
  iliskiEtiketiAl,
} from '../veri/kralKisilikleri.js';

const HIZLI_TEKLIFLER = [
  'Aramızda saldırmazlık paktı imzalayalım ve sınırlarımızı koruyalım.',
  'Sana 150 altın sunuyorum, ortak düşmanlara karşı müttefik olalım.',
  'Barış yapalım, aramızdaki savaş son bulsun.',
  'Sınırlarımdan çekilmezsen ordunla birlikte yok olursun!',
];

function iliskiCubukRengi(puan) {
  if (puan >= 30) return '#2f6b4f';
  if (puan >= -15) return '#b57c1e';
  return '#9e2a2b';
}

export default function DiplomasiModali({
  acikMi,
  baslangicKrallikId,
  oyuncuKrallikAdi,
  diplomasiDurumu,
  hanedanDurumu,
  takviyeBeklemeGun = TAKVIYE_BEKLEME_GUN,
  yikilanKralliklar,
  istilaDurumu,
  toplamGun,
  harita,
  ordular,
  oyuncuKaynaklar,
  gonderiliyorMu,
  elciGonder,
  evlilikTeklifEt,
  takviyeOrduIste,
  kapat,
}) {
  const [seciliKrallikId, setSeciliKrallikId] = useState(
    baslangicKrallikId || YABANCI_KRALLIK_SIRASI[0]
  );
  const [mesajMetni, setMesajMetni] = useState('');
  const mesajAlaniSonuRef = useRef(null);

  useEffect(() => {
    if (
      baslangicKrallikId &&
      (YABANCI_KRALLIK_SIRASI.includes(baslangicKrallikId) ||
        baslangicKrallikId === KARA_ORDU_KRALLIK_ID)
    ) {
      setSeciliKrallikId(baslangicKrallikId);
    }
  }, [baslangicKrallikId, acikMi]);

  useEffect(() => {
    if (!acikMi) return undefined;
    function tusDinle(e) {
      if (e.key === 'Escape') kapat();
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [acikMi, kapat]);

  const seciliKayit = diplomasiDurumu?.[seciliKrallikId];
  useEffect(() => {
    if (mesajAlaniSonuRef.current) {
      mesajAlaniSonuRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [seciliKayit?.mesajlar?.length, gonderiliyorMu, seciliKrallikId]);

  if (!acikMi || !diplomasiDurumu) return null;

  const karaOrduGorunurMu = Boolean(
    istilaDurumu?.istilaBasladiMi && !istilaDurumu?.istilaPuskurtulduMu
  );
  const seciliKaraOrduMu = seciliKrallikId === KARA_ORDU_KRALLIK_ID;
  const KARA_ORDU_PROFILI = {
    hukumdarAdi: 'Kara Han',
    unvan: 'Doğu Bozkırlarının Büyük İstilacısı',
    kisilik: 'Acımasız ve Fetihçi',
    ozet: 'Elçileri kabul etmez, antlaşma imzalamaz; tüm diyarı yakıp yıkmaya ant içmiş istilacı horda.',
  };

  const seciliProfil = seciliKaraOrduMu
    ? KARA_ORDU_PROFILI
    : KRAL_KISILIKLERI[seciliKrallikId] || KRAL_KISILIKLERI[YABANCI_KRALLIK_SIRASI[0]];
  const seciliKrallik = KRALLIK_HARITASI[seciliKrallikId];
  const seciliStil = seciliKaraOrduMu
    ? STATU_STILLERI.Savaşta
    : STATU_STILLERI[seciliKayit?.statu] || STATU_STILLERI.Tarafsız;
  const aktifKrallikIdleri = YABANCI_KRALLIK_SIRASI.filter(
    (id) => !yikilanKralliklar?.[id]
  );
  const yikilanListe = YABANCI_KRALLIK_SIRASI.filter((id) =>
    Boolean(yikilanKralliklar?.[id])
  );
  const seciliYikildiMi = Boolean(yikilanKralliklar?.[seciliKrallikId]);
  const evliMi = Boolean(hanedanDurumu?.evliMi || hanedanDurumu?.esKrallikId);
  const seciliEvliMi = Boolean(seciliKayit?.esKrallikId);
  const seciliEsMi =
    !seciliKaraOrduMu &&
    ((evliMi && hanedanDurumu?.esKrallikId === seciliKrallikId) ||
      seciliKayit?.esKrallikId === 'kuzey_beyligi');
  const kalanTakviyeGunu = seciliEsMi
    ? Math.max(
        0,
        takviyeBeklemeGun - ((toplamGun || 1) - (hanedanDurumu.sonTakviyeGunu ?? -takviyeBeklemeGun))
      )
    : 0;
  const evlilikTeklifiMumkun =
    !seciliKaraOrduMu &&
    !evliMi &&
    !seciliEvliMi &&
    ((seciliKayit?.iliski ?? 0) >= 40 || oyuncuKaynaklar.altin >= EVLILIK_CEYIZ_BEDELI);

  function krallikGucuAl(krallikId) {
    const yerlesimler = harita.yerlesimler.filter((y) => y.krallikId === krallikId);
    const garnizon = yerlesimler.reduce((t, y) => t + (y.garnizon || 0), 0);
    const ordu = ordular
      .filter((o) => o.krallikId === krallikId)
      .reduce((t, o) => t + (o.askerSayisi || 0), 0);
    return {
      yerlesimSayisi: yerlesimler.length,
      toplamAsker: garnizon + ordu,
    };
  }

  const seciliGuc = krallikGucuAl(seciliKrallikId);
  const oyuncuGuc = krallikGucuAl('kuzey_beyligi');

  async function formGonder(e) {
    e.preventDefault();
    const temiz = mesajMetni.trim();
    if (!temiz || gonderiliyorMu) return;
    setMesajMetni('');
    await elciGonder(seciliKrallikId, temiz);
  }

  return (
    <div
      className="fixed inset-x-0 top-[54px] bottom-0 z-30 flex items-center justify-center bg-[#2b2118]/40 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Diplomasi Masası"
    >
      <div className="parsomen-panel flex h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        {/* Üst Başlık */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#d4c4a8] bg-[#f1e7d2] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#9c8462] bg-[#efe5cf] text-[#5c4632]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="baslik-yazi text-xl font-bold leading-tight text-[#2b2118]">
                Diplomasi Masası
              </h2>
              <div className="text-[11px] font-medium text-[#6b5842]">
                Diyar hükümdarlarıyla serbest metinle mektuplaşın, ittifak veya barış müzakere edin
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={kapat}
            aria-label="Diplomasi ekranını kapat"
            className="cursor-pointer rounded-md p-1.5 text-[#6b5842] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* İki Sütunlu Gövde */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[310px_1fr]">
          {/* Sol: Aktif, İstilacı ve Tarihe Karışan Krallıklar */}
          <aside className="flex flex-col gap-2 overflow-y-auto border-b border-[#d4c4a8] bg-[#ede2cb]/75 p-3 md:border-r md:border-b-0">
            {karaOrduGorunurMu && (() => {
              const karaGuc = krallikGucuAl(KARA_ORDU_KRALLIK_ID);
              const karaOrduSayisi = ordular.filter(
                (o) => o.krallikId === KARA_ORDU_KRALLIK_ID && o.askerSayisi > 0
              ).length;
              return (
                <button
                  type="button"
                  onClick={() => setSeciliKrallikId(KARA_ORDU_KRALLIK_ID)}
                  className={`cursor-pointer rounded-lg border-2 p-3 text-left transition-all ${
                    seciliKaraOrduMu
                      ? 'border-[#dc2626] bg-[#1f1215] text-[#fef2f2] shadow-lg'
                      : 'border-[#991b1b] bg-[#2a1518] text-[#fef2f2] hover:bg-[#1f1215]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <KrallikArmasi krallikId={KARA_ORDU_KRALLIK_ID} boyut={28} />
                      <div className="min-w-0">
                        <div className="baslik-yazi truncate text-sm font-bold text-[#fecaca]">
                          Kara Ordu
                        </div>
                        <div className="truncate text-[11px] font-medium text-[#fca5a5]">
                          Kara Han • İstilacı Horda
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#ef4444] bg-[#7f1d1d] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      <Lock className="h-2.5 w-2.5" />
                      Kilitli
                    </span>
                  </div>
                  <div className="mt-2 rounded border border-[#dc2626]/50 bg-black/35 px-2 py-1 text-[10px] font-bold text-[#fca5a5]">
                    Müzakere Reddedildi — Yalnızca Fetih İstiyorlar
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#e5d5d5] tabular-nums">
                    <span>{karaGuc.yerlesimSayisi} işgal • {karaOrduSayisi} tümen</span>
                    <span>{karaGuc.toplamAsker} asker</span>
                  </div>
                </button>
              );
            })()}

            {aktifKrallikIdleri.map((krallikId) => {
              const profil = KRAL_KISILIKLERI[krallikId];
              const krallik = KRALLIK_HARITASI[krallikId];
              const kayit = diplomasiDurumu[krallikId];
              const statuStil = STATU_STILLERI[kayit.statu] || STATU_STILLERI.Tarafsız;
              const guc = krallikGucuAl(krallikId);
              const seciliMi = seciliKrallikId === krallikId;
              const cubukYuzde = Math.round(((kayit.iliski + 100) / 200) * 100);

              return (
                <button
                  key={krallikId}
                  type="button"
                  onClick={() => setSeciliKrallikId(krallikId)}
                  className={`cursor-pointer rounded-lg border p-3 text-left transition-all ${
                    seciliMi
                      ? 'border-[#1f4e78] bg-[#faf5ea] shadow-md'
                      : 'border-[#d4c4a8] bg-[#f4ecdc]/80 hover:bg-[#faf5ea]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <KrallikArmasi krallikId={krallikId} boyut={28} />
                      <div className="min-w-0">
                        <div className="baslik-yazi truncate text-sm font-bold text-[#2b2118]">
                          {krallik.ad}
                        </div>
                        <div className="truncate text-[11px] font-medium text-[#5c4632]">
                          {profil.hukumdarAdi}
                        </div>
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        color: statuStil.yaziRengi,
                        backgroundColor: statuStil.arkaPlan,
                        borderColor: `${statuStil.kenarlik}66`,
                      }}
                    >
                      {kayit.statu}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-[#7a644b]">
                    <span>{profil.kisilik}</span>
                    {kayit.esKrallikId && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#fef3c7] px-1.5 py-0.5 text-[9.5px] font-bold text-[#92400e]">
                        <Heart className="h-2.5 w-2.5 fill-[#d99b26] text-[#92400e]" />
                        Evli (Eş: {kayit.esAdi || 'Hükümdar'})
                      </span>
                    )}
                  </div>

                  {/* İlişki Çubuğu */}
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-[10px] font-semibold tabular-nums">
                      <span className="text-[#6b5842]">
                        {iliskiEtiketiAl(kayit.iliski)}
                      </span>
                      <span style={{ color: iliskiCubukRengi(kayit.iliski) }}>
                        {kayit.iliski > 0 ? `+${kayit.iliski}` : kayit.iliski}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dcd0b8]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${cubukYuzde}%`,
                          backgroundColor: iliskiCubukRengi(kayit.iliski),
                        }}
                      />
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#6b5842] tabular-nums">
                    <span>{guc.yerlesimSayisi} yerleşim</span>
                    <span>{guc.toplamAsker} asker</span>
                  </div>
                </button>
              );
            })}

            {yikilanListe.length > 0 && (
              <div className="mt-2 border-t border-[#cbbba0] pt-2.5">
                <div className="mb-1.5 text-[10px] font-bold tracking-[0.1em] text-[#7a644b] uppercase">
                  Tarihe Karışan Krallıklar
                </div>
                <div className="space-y-1.5">
                  {yikilanListe.map((krallikId) => {
                    const krallik = KRALLIK_HARITASI[krallikId];
                    const kayitBilgi = yikilanKralliklar[krallikId];
                    return (
                      <div
                        key={krallikId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#cbbba0]/70 bg-[#e6dfd1]/75 p-2.5 opacity-65 grayscale"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <KrallikArmasi krallikId={krallikId} boyut={22} />
                          <div className="min-w-0">
                            <div className="baslik-yazi truncate text-xs font-bold text-[#3b2e22]">
                              {krallik?.ad}
                            </div>
                            <div className="text-[10px] text-[#6b5842]">
                              {KRAL_KISILIKLERI[krallikId]?.hukumdarAdi}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded bg-[#d4c4a8] px-1.5 py-0.5 text-[9.5px] font-bold text-[#4a3a2a]">
                          Yıkıldı — {kayitBilgi?.yil || 1}. Yıl
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>

          {/* Sağ: Seçili Kral ile Müzakere Masası */}
          <section className="flex min-h-0 flex-col bg-[#f7f1e3]">
            {/* Kral Başlığı */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4c4a8] px-4 py-3"
              style={{ backgroundColor: seciliKrallik?.acikRenk || '#efe6d2' }}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="baslik-yazi text-lg font-bold text-[#2b2118]">
                    {seciliProfil.hukumdarAdi}
                  </h3>
                  <span className="rounded bg-white/75 px-2 py-0.5 text-[10px] font-bold text-[#4a3a2a]">
                    {seciliProfil.kisilik}
                  </span>
                  <span
                    className="rounded border px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      color: seciliStil.yaziRengi,
                      backgroundColor: seciliStil.arkaPlan,
                      borderColor: `${seciliStil.kenarlik}66`,
                    }}
                  >
                    {seciliKaraOrduMu ? 'Savaşta (Ebedi)' : seciliKayit?.statu}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#4a3a2a]">
                  {seciliProfil.unvan} • {seciliProfil.ozet}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-3 rounded-md border border-[#2b2118]/15 bg-white/75 px-2.5 py-1.5 text-[11px] font-semibold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#163756]">
                    <Swords className="h-3.5 w-3.5" />
                    Siz: {oyuncuGuc.toplamAsker} / Onlar: {seciliGuc.toplamAsker}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#825711]">
                    <Coins className="h-3.5 w-3.5" />
                    {oyuncuKaynaklar.altin} A
                  </span>
                </div>

                {seciliKaraOrduMu ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#dc2626] bg-[#27090d] px-2.5 py-1.5 text-[11px] font-bold text-[#fecaca]">
                    <Lock className="h-3.5 w-3.5 text-[#f87171]" />
                    <span>Müzakere Reddedildi — Yalnızca Fetih İstiyorlar</span>
                  </span>
                ) : seciliYikildiMi ? (
                  <span className="rounded bg-[#d4c4a8] px-2.5 py-1 text-[11px] font-bold text-[#4a3a2a]">
                    Bu krallık tarihe karıştı
                  </span>
                ) : seciliEsMi ? (
                  <button
                    type="button"
                    disabled={kalanTakviyeGunu > 0}
                    onClick={() => takviyeOrduIste(seciliKrallikId)}
                    title="Eşinizin krallığından ücretsiz 10 Piyade, 5 Okçu, 5 Süvari takviye birliği çağırın."
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                      kalanTakviyeGunu > 0
                        ? 'cursor-not-allowed border-[#cbbba0] bg-[#e6dcc6] text-[#7a644b]'
                        : 'cursor-pointer border-[#b45309] bg-[#fef3c7] text-[#78480a] shadow-sm hover:bg-[#fde68a]'
                    }`}
                  >
                    <ShieldPlus className="h-3.5 w-3.5" />
                    <span>
                      {kalanTakviyeGunu > 0
                        ? `Takviye Ordu (${kalanTakviyeGunu}g)`
                        : 'Takviye Ordu İste'}
                    </span>
                  </button>
                ) : seciliEvliMi ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#d99b26] bg-[#fef3c7] px-2.5 py-1 text-[11px] font-bold text-[#78480a]">
                    <Heart className="h-3.5 w-3.5 fill-[#d99b26] text-[#92400e]" />
                    Evli (Eş: {seciliKayit.esAdi || 'Hükümdar'})
                  </span>
                ) : !evliMi ? (
                  <button
                    type="button"
                    disabled={gonderiliyorMu || !evlilikTeklifiMumkun}
                    onClick={() => evlilikTeklifEt(seciliKrallikId)}
                    title={
                      seciliKayit.iliski >= 40
                        ? 'İlişkiniz yüksek! Hanedan evliliği teklif edebilirsiniz.'
                        : `${EVLILIK_CEYIZ_BEDELI} altın çeyizle evlilik teklif edin.`
                    }
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                      evlilikTeklifiMumkun && !gonderiliyorMu
                        ? 'cursor-pointer border-[#b45309] bg-[#fef3c7] text-[#78480a] shadow-sm hover:bg-[#fde68a]'
                        : 'cursor-not-allowed border-[#cbbba0] bg-[#e6dcc6] text-[#7a644b]'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5 text-[#991b1b]" />
                    <span>Evlilik Teklif Et ({EVLILIK_CEYIZ_BEDELI} Altın)</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#d4c4a8] bg-white/70 px-2 py-1 text-[10.5px] font-semibold text-[#6b5842]">
                    <Heart className="h-3 w-3 text-[#991b1b]" />
                    Evli (Eş: {hanedanDurumu.esAdi})
                  </span>
                )}
              </div>
            </div>

            {/* Mektuplaşma Geçmişi */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {seciliKaraOrduMu ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border-2 border-[#991b1b] bg-[#1a1113] p-6 text-center text-[#fef2f2] shadow-inner">
                  <Skull className="h-12 w-12 text-[#ef4444]" />
                  <h4 className="baslik-yazi mt-3 text-xl font-bold text-[#fecaca]">
                    Müzakere Reddedildi — Yalnızca Fetih İstiyorlar
                  </h4>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#e5d5d5]">
                    Kara Han gönderilen tüm elçileri geri çevirdi. Kara Ordu ile barış,
                    saldırmazlık paktı, ticaret veya hanedan evliliği yapılamaz. Bu tehdidi
                    durdurmanın tek yolu istilacı tümenleri savaş meydanında ezmek ve işgal
                    ettikleri tüm yerleşimleri geri almaktır!
                  </p>
                </div>
              ) : (
                (seciliKayit?.mesajlar || []).map((mesaj) => {
                  const oyuncuMu = mesaj.gonderen === 'oyuncu';
                  return (
                    <div
                      key={mesaj.id}
                      className={`flex flex-col ${oyuncuMu ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                          oyuncuMu
                            ? 'border-[#163756]/35 bg-[#dce7f2] text-[#163756]'
                            : 'border-[#cbbba0] bg-[#fbf7ee] text-[#2b2118]'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3 text-[10px] font-semibold opacity-75">
                          <span>
                            {oyuncuMu
                              ? `${oyuncuKrallikAdi || 'Kuzey Beyliği'} Elçisi`
                              : seciliProfil.hukumdarAdi}
                          </span>
                          <span>{mesaj.tarih}</span>
                        </div>
                        <p className={oyuncuMu ? '' : 'baslik-yazi text-[13px]'}>
                          {mesaj.metin}
                        </p>

                        {/* Diplomatik Etki Rozetleri */}
                        {mesaj.etkiler && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#d8cab0] pt-1.5 text-[10px] font-bold">
                            <span
                              className={`rounded px-1.5 py-0.5 tabular-nums ${
                                mesaj.etkiler.iliskiDegisimi >= 0
                                  ? 'bg-[#dfeee6] text-[#1e4835]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              İlişki:{' '}
                              {mesaj.etkiler.iliskiDegisimi >= 0
                                ? `+${mesaj.etkiler.iliskiDegisimi}`
                                : mesaj.etkiler.iliskiDegisimi}
                            </span>
                            <span className="rounded bg-[#ede4cf] px-1.5 py-0.5 text-[#4a3a2a]">
                              Statü: {mesaj.etkiler.yeniStatu}
                            </span>
                            {mesaj.etkiler.altinTransferi !== 0 && (
                              <span
                                className={`rounded px-1.5 py-0.5 tabular-nums ${
                                  mesaj.etkiler.altinTransferi > 0
                                    ? 'bg-[#dfeee6] text-[#1e4835]'
                                    : 'bg-[#fdf4df] text-[#825711]'
                                }`}
                              >
                                Altın:{' '}
                                {mesaj.etkiler.altinTransferi > 0
                                  ? `+${mesaj.etkiler.altinTransferi}`
                                  : mesaj.etkiler.altinTransferi}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 rounded bg-[#e6dfd1] px-1.5 py-0.5 text-[#5c4632]">
                              <ScrollText className="h-2.5 w-2.5" />
                              Kraliyet Mührü
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {gonderiliyorMu && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#6b5842]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#b57c1e]" />
                  <span>Elçi huzurda yanıt bekliyor...</span>
                </div>
              )}
              <div ref={mesajAlaniSonuRef} />
            </div>

            {/* Hızlı Teklifler + Serbest Metin Gönderimi */}
            <form
              onSubmit={formGonder}
              className="shrink-0 border-t border-[#d4c4a8] bg-[#f1e7d2] p-3"
            >
              <div className="mb-2 flex flex-wrap gap-1.5">
                {HIZLI_TEKLIFLER.map((taslak) => (
                  <button
                    key={taslak}
                    type="button"
                    disabled={gonderiliyorMu || seciliKaraOrduMu || seciliYikildiMi}
                    onClick={() => setMesajMetni(taslak)}
                    className="cursor-pointer rounded-full border border-[#cbbba0] bg-[#faf5ea] px-2.5 py-0.5 text-[10.5px] font-medium text-[#4a3a2a] transition-colors hover:bg-[#e8dcc4] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {taslak.length > 42 ? `${taslak.slice(0, 42)}…` : taslak}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  value={mesajMetni}
                  onChange={(e) => setMesajMetni(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      formGonder(e);
                    }
                  }}
                  disabled={gonderiliyorMu || seciliYikildiMi || seciliKaraOrduMu}
                  placeholder={
                    seciliKaraOrduMu
                      ? 'Müzakere Reddedildi — Yalnızca Fetih İstiyorlar'
                      : seciliYikildiMi
                      ? 'Tarihe karışan bir krallığa elçi gönderilemez.'
                      : `${seciliProfil.hukumdarAdi} huzuruna gönderilecek mektubu yazın...`
                  }
                  className="flex-1 resize-none rounded-lg border border-[#cbbba0] bg-[#fffdf7] px-3 py-2 text-xs text-[#2b2118] outline-none placeholder:text-[#9c8b75] focus:border-[#1f4e78] disabled:bg-[#ede4cf]"
                />
                <button
                  type="submit"
                  disabled={
                    gonderiliyorMu ||
                    seciliYikildiMi ||
                    seciliKaraOrduMu ||
                    !mesajMetni.trim()
                  }
                  className="balmumu-buton flex h-[54px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-5 text-xs font-bold tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>Elçi Gönder</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
