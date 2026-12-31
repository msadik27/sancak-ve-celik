import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Castle,
  Compass,
  Crosshair,
  Flag,
  Mountain,
  Play,
  Shield,
  Snowflake,
  Swords,
  Trees,
  Wind,
} from 'lucide-react';
import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import { araziBilgisiAl } from '../veri/araziVerileri.js';
import {
  birlikEmriAta,
  dizilisUygula,
  otomatikSavasHesapla,
  savasAdimiGuncelle,
  savasCanliOzetiAl,
  savasDurumuOlustur,
  savasSahnesiniCiz,
} from '../motor/savasMotoru.js';
import { arayuzTiklamasiCal } from '../servisler/sesMotoru.js';
import {
  DIZILIS_SIRASI,
  DIZILIS_TANIMLARI,
  EMIR_SIRASI,
  EMIR_TANIMLARI,
  HEDEF_GRUP_SIRASI,
  HEDEF_GRUP_TANIMLARI,
} from '../veri/savasVerileri.js';

function moralRenk(moral) {
  if (moral >= 55) return '#2f6b4f';
  if (moral >= 25) return '#b57c1e';
  return '#b91c1c';
}

function araziIkonuAl(araziTuru) {
  if (araziTuru === 'orman') return Trees;
  if (araziTuru === 'tepe') return Mountain;
  if (araziTuru === 'karli_yayla') return Snowflake;
  if (araziTuru === 'bozkir') return Wind;
  return Compass;
}

export default function SavasEkrani({ karsilasma, araziTuru, savasBitti }) {
  const tuvalRef = useRef(null);
  const savasRef = useRef(null);
  const asamaRef = useRef('karsilasma');
  const bittiBildirildiRef = useRef(false);

  const etkinAraziTuru = araziTuru || karsilasma?.araziTuru || 'acik_ova';
  const araziBilgisi = araziBilgisiAl(etkinAraziTuru);
  const AraziIkon = araziIkonuAl(araziBilgisi.id);

  if (!savasRef.current && karsilasma) {
    savasRef.current = savasDurumuOlustur(
      karsilasma,
      'kalkan_duvari',
      araziBilgisi.id
    );
  }

  const [asama, setAsama] = useState('karsilasma'); // 'karsilasma' | 'hazirlik' | 'catisma'
  const [seciliDizilis, setSeciliDizilis] = useState('kalkan_duvari');
  const [seciliGrup, setSeciliGrup] = useState('tumu');
  const [birlikEmirleri, setBirlikEmirleri] = useState({
    piyade: 'hucum',
    okcu: 'hucum',
    suvari: 'hucum',
  });
  const [savasHizi, setSavasHizi] = useState(1);
  const [canliOzet, setCanliOzet] = useState(() =>
    savasRef.current
      ? savasCanliOzetiAl(savasRef.current)
      : { oyuncuAsker: 0, dusmanAsker: 0, oyuncuMoral: 100, dusmanMoral: 100 }
  );

  useEffect(() => {
    asamaRef.current = asama;
  }, [asama]);

  useEffect(() => {
    if (asama !== 'catisma') return undefined;
    const kisayolHaritasi = {
      1: 'tumu',
      2: 'piyade',
      3: 'okcu',
      4: 'suvari',
    };
    function tusDinle(e) {
      const hedefGrup = kisayolHaritasi[e.key];
      if (!hedefGrup) return;
      const etiket = e.target?.tagName?.toLowerCase();
      if (etiket === 'input' || etiket === 'textarea' || etiket === 'select') return;
      e.preventDefault();
      setSeciliGrup(hedefGrup);
      if (savasRef.current) {
        savasRef.current.seciliBirlikGrubu = hedefGrup;
      }
      arayuzTiklamasiCal();
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [asama]);

  useEffect(() => {
    const tuval = tuvalRef.current;
    if (!tuval) return undefined;
    const ctx = tuval.getContext('2d');
    const kapsayici = tuval.parentElement;

    let g = kapsayici?.clientWidth || window.innerWidth;
    let y = kapsayici?.clientHeight || window.innerHeight - 160;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function boyutlandir() {
      g = kapsayici?.clientWidth || window.innerWidth;
      y = kapsayici?.clientHeight || window.innerHeight - 160;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      tuval.width = Math.max(1, Math.round(g * dpr));
      tuval.height = Math.max(1, Math.round(y * dpr));
      tuval.style.width = `${g}px`;
      tuval.style.height = `${y}px`;
    }

    boyutlandir();
    window.addEventListener('resize', boyutlandir);

    let animasyonId = 0;
    let onceki = performance.now();
    let ozetSayac = 0;

    function kare(simdi) {
      const dt = Math.min(0.04, Math.max(0.001, (simdi - onceki) / 1000));
      onceki = simdi;
      const durum = savasRef.current;

      if (durum) {
        if (asamaRef.current === 'catisma') {
          savasAdimiGuncelle(durum, dt);
          ozetSayac += dt;
          if (ozetSayac >= 0.12 || durum.bittiMi) {
            ozetSayac = 0;
            setCanliOzet(savasCanliOzetiAl(durum));
          }
          if (durum.bittiMi && !bittiBildirildiRef.current) {
            bittiBildirildiRef.current = true;
            savasBitti(durum.sonuc);
          }
        }
        savasSahnesiniCiz(ctx, g, y, dpr, durum, asamaRef.current, simdi / 1000);
      }

      animasyonId = requestAnimationFrame(kare);
    }

    animasyonId = requestAnimationFrame(kare);

    return () => {
      cancelAnimationFrame(animasyonId);
      window.removeEventListener('resize', boyutlandir);
    };
  }, [savasBitti]);

  if (!karsilasma || !savasRef.current) return null;

  const oyuncuKrallik = KRALLIK_HARITASI[karsilasma.oyuncuKrallikId];
  const dusmanKrallik = KRALLIK_HARITASI[karsilasma.dusmanKrallikId];

  function dizilisSec(id) {
    if (!savasRef.current) return;
    setSeciliDizilis(id);
    dizilisUygula(savasRef.current, id);
  }

  function grupSec(grupId) {
    setSeciliGrup(grupId);
    if (savasRef.current) {
      savasRef.current.seciliBirlikGrubu = grupId;
    }
    arayuzTiklamasiCal();
  }

  function emirVer(emirId) {
    if (!savasRef.current) return;
    birlikEmriAta(savasRef.current, seciliGrup, emirId);
    setBirlikEmirleri((onceki) => {
      if (seciliGrup === 'tumu') {
        return { piyade: emirId, okcu: emirId, suvari: emirId };
      }
      return { ...onceki, [seciliGrup]: emirId };
    });
    arayuzTiklamasiCal();
  }

  const seciliGrubunOrtakEmri =
    seciliGrup === 'tumu'
      ? birlikEmirleri.piyade === birlikEmirleri.okcu &&
        birlikEmirleri.okcu === birlikEmirleri.suvari
        ? birlikEmirleri.piyade
        : null
      : birlikEmirleri[seciliGrup];

  function hizDegistir(hiz) {
    setSavasHizi(hiz);
    if (savasRef.current) {
      savasRef.current.savasHizi = hiz;
    }
  }

  function otomatikBitir() {
    if (bittiBildirildiRef.current) return;
    bittiBildirildiRef.current = true;
    const sonuc = otomatikSavasHesapla(karsilasma, araziBilgisi.id);
    savasBitti(sonuc);
  }

  const oB = karsilasma.oyuncuBirlikleri;
  const dB = karsilasma.dusmanBirlikleri;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#d3c7ad] text-[#2b2118]"
      role="dialog"
      aria-modal="true"
      aria-label="2D Taktiksel Savaş Ekranı"
    >
      {/* Üst Savaş Barı (Canlı Asker ve Moral Çubukları) */}
      <header className="parsomen-panel flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5">
        {/* Oyuncu Tarafı */}
        <div className="flex min-w-[210px] flex-1 items-center gap-2.5">
          <KrallikArmasi krallikId={karsilasma.oyuncuKrallikId} boyut={36} />
          <div className="min-w-0 flex-1 max-w-[230px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="baslik-yazi truncate text-sm font-bold text-[#2b2118]">
                {oyuncuKrallik?.ad || 'Oyuncu'}
              </span>
              <span className="text-xs font-bold text-[#1f4e78] tabular-nums">
                {canliOzet.oyuncuAsker} Asker
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-[#bfb097] bg-[#e6dac3]">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${canliOzet.oyuncuMoral}%`,
                    backgroundColor: moralRenk(canliOzet.oyuncuMoral),
                  }}
                />
              </div>
              <span className="text-[11px] font-bold tabular-nums text-[#4a3a2a]">
                Moral %{canliOzet.oyuncuMoral}
              </span>
            </div>
          </div>
        </div>

        {/* Orta Başlık, Arazi Rozeti ve Hız */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5 text-sm font-bold baslik-yazi text-[#2b2118]">
            {karsilasma.kusatmaMi ? (
              <Castle className="h-4 w-4 text-[#9e2a2b]" />
            ) : (
              <Swords className="h-4 w-4 text-[#9e2a2b]" />
            )}
            <span>{karsilasma.baslik}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span
              title={araziBilgisi.aciklama}
              className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-bold"
              style={{
                color: araziBilgisi.rozetStil.yazi,
                backgroundColor: araziBilgisi.rozetStil.arkaPlan,
                borderColor: `${araziBilgisi.rozetStil.kenarlik}66`,
              }}
            >
              <AraziIkon className="h-3 w-3" />
              Arazi: {araziBilgisi.ad}
            </span>
            {karsilasma.kusatmaMi && (
              <span className="rounded bg-[#e6dcc4] px-2 py-0.5 text-[10px] font-semibold text-[#5c4632]">
                {karsilasma.yerlesimTuru === 'kale'
                  ? `Sur Sv.${karsilasma.surSeviyesi ?? 0} • Kapı ${karsilasma.kapiMaksCani ?? 200} Can`
                  : 'Ahşap Barikat'}
              </span>
            )}
            {karsilasma.kusatmaMi && karsilasma.surSavunmaBonusu > 0 && (
              <span className="rounded bg-[#e6dcc4] px-2 py-0.5 text-[10px] font-semibold text-[#5c4632]">
                Düşman Suru +%{karsilasma.surSavunmaBonusu}
              </span>
            )}
            {asama === 'catisma' && (
              <div className="flex items-center rounded border border-[#cbbba0] bg-[#e9dec7] p-0.5">
                {[1, 2].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => hizDegistir(h)}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-bold ${
                      savasHizi === h
                        ? 'bg-[#3b2e22] text-[#fff9eb]'
                        : 'text-[#4a3a2a] hover:bg-[#ded0b4]'
                    }`}
                  >
                    {h}x
                  </button>
                ))}
              </div>
            )}
          </div>
          {asama !== 'karsilasma' && (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {araziBilgisi.etkiler.map((etki) => (
                <span
                  key={etki.metin}
                  className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${
                    etki.olumluMu
                      ? 'border-[#2f6b4f]/40 bg-[#dfeee6] text-[#1e4835]'
                      : 'border-[#b91c1c]/40 bg-[#fee2e2] text-[#991b1b]'
                  }`}
                >
                  {etki.metin}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Düşman Tarafı */}
        <div className="flex min-w-[210px] flex-1 flex-row-reverse items-center gap-2.5">
          <KrallikArmasi krallikId={karsilasma.dusmanKrallikId} boyut={36} />
          <div className="min-w-0 flex-1 max-w-[230px]">
            <div className="flex flex-row-reverse items-baseline justify-between gap-2">
              <span className="baslik-yazi truncate text-sm font-bold text-[#2b2118]">
                {dusmanKrallik?.ad || 'Düşman'}
              </span>
              <span className="text-xs font-bold text-[#9e2a2b] tabular-nums">
                {canliOzet.dusmanAsker} Asker
              </span>
            </div>
            <div className="mt-1 flex flex-row-reverse items-center gap-2">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-[#bfb097] bg-[#e6dac3]">
                <div
                  className="ml-auto h-full transition-all duration-150"
                  style={{
                    width: `${canliOzet.dusmanMoral}%`,
                    backgroundColor: moralRenk(canliOzet.dusmanMoral),
                  }}
                />
              </div>
              <span className="text-[11px] font-bold tabular-nums text-[#4a3a2a]">
                Moral %{canliOzet.dusmanMoral}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Orta Alan: Canvas ve Karşılaşma Kartı */}
      <div className="relative flex-1 overflow-hidden">
        <canvas ref={tuvalRef} className="block h-full w-full" />

        {/* Aşama 1: Karşılaşma Seçimi */}
        {asama === 'karsilasma' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#2b2118]/35 p-4 backdrop-blur-[2px]">
            <div className="parsomen-panel w-full max-w-xl overflow-hidden rounded-xl border shadow-2xl">
              <div className="h-2 w-full bg-[#9e2a2b]" />
              <div className="p-5">
                <div className="text-center">
                  <div className="text-[11px] font-semibold tracking-[0.16em] text-[#7a644b] uppercase">
                    {karsilasma.kusatmaMi ? 'Kuşatma Başlangıcı' : 'Meydan Muharebesi'}
                  </div>
                  <h2 className="baslik-yazi mt-0.5 text-2xl font-bold text-[#2b2118]">
                    {karsilasma.baslik}
                  </h2>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Oyuncu kartı */}
                  <div
                    className="rounded-lg border p-3"
                    style={{
                      backgroundColor: oyuncuKrallik?.acikRenk || '#dce7f2',
                      borderColor: `${oyuncuKrallik?.renk || '#1f4e78'}50`,
                    }}
                  >
                    <div className="text-xs font-bold text-[#2b2118]">
                      {oyuncuKrallik?.ad}
                    </div>
                    <div className="mt-1 text-xl font-bold tabular-nums text-[#163756]">
                      {(oB.piyade || 0) + (oB.okcu || 0) + (oB.suvari || 0)} Asker
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-xs text-[#3b2e22] tabular-nums">
                      <div>Piyade: {oB.piyade || 0}</div>
                      <div>Okçu: {oB.okcu || 0}</div>
                      <div>Süvari: {oB.suvari || 0}</div>
                    </div>
                  </div>

                  {/* Düşman kartı */}
                  <div
                    className="rounded-lg border p-3"
                    style={{
                      backgroundColor: dusmanKrallik?.acikRenk || '#f6dede',
                      borderColor: `${dusmanKrallik?.renk || '#9e2a2b'}50`,
                    }}
                  >
                    <div className="text-xs font-bold text-[#2b2118]">
                      {dusmanKrallik?.ad}
                      {karsilasma.kusatmaMi ? ' (Garnizon)' : ''}
                    </div>
                    <div className="mt-1 text-xl font-bold tabular-nums text-[#6f1b1c]">
                      {(dB.piyade || 0) + (dB.okcu || 0) + (dB.suvari || 0)} Asker
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-xs text-[#3b2e22] tabular-nums">
                      <div>Piyade: {dB.piyade || 0}</div>
                      <div>Okçu: {dB.okcu || 0}</div>
                      <div>Süvari: {dB.suvari || 0}</div>
                    </div>
                    {karsilasma.kusatmaMi && (karsilasma.surSavunmaBonusu > 0 || karsilasma.kaleHasarAzaltma > 0) && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {karsilasma.surSavunmaBonusu > 0 && (
                          <span className="inline-block rounded bg-white/75 px-1.5 py-0.5 text-[10px] font-bold text-[#6f1b1c]">
                            Sur Bonusu: +%{karsilasma.surSavunmaBonusu} Savunma
                          </span>
                        )}
                        {karsilasma.yerlesimTuru === 'kale' && karsilasma.kaleHasarAzaltma > 0 && (
                          <span className="inline-block rounded bg-[#fee2e2]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#991b1b]">
                            Kale Koruma: -%{karsilasma.kaleHasarAzaltma} Hasar
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Muharebe Arazisi Bilgisi */}
                <div
                  className="mt-3 rounded-lg border px-3 py-2.5"
                  style={{
                    backgroundColor: araziBilgisi.rozetStil.arkaPlan,
                    borderColor: `${araziBilgisi.rozetStil.kenarlik}55`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-bold"
                      style={{ color: araziBilgisi.rozetStil.yazi }}
                    >
                      <AraziIkon className="h-4 w-4" />
                      Arazi: {araziBilgisi.ad}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {araziBilgisi.etkiler.map((etki) => (
                        <span
                          key={etki.metin}
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                            etki.olumluMu
                              ? 'border-[#2f6b4f]/40 bg-white/80 text-[#1e4835]'
                              : 'border-[#b91c1c]/40 bg-[#fee2e2]/90 text-[#991b1b]'
                          }`}
                        >
                          {etki.metin}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-[#3b2e22]">
                    {araziBilgisi.aciklama}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={otomatikBitir}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#9c8462] bg-[#efe5cf] px-4 py-2.5 text-sm font-bold text-[#2b2118] transition-colors hover:bg-[#e5d6b8]"
                  >
                    <Calculator className="h-4 w-4 text-[#5c4632]" />
                    <span>Otomatik Hesapla</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAsama('hazirlik')}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#163756] bg-[#1f4e78] px-4 py-2.5 text-sm font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#194063]"
                  >
                    <Swords className="h-4 w-4" />
                    <span>Meydana Çık</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Alt Taktiksel Kontrol Barı */}
      <footer className="parsomen-panel flex shrink-0 flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5">
        {asama === 'hazirlik' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#5c4632]">Diziliş Seç:</span>
              {DIZILIS_SIRASI.map((id) => {
                const tanim = DIZILIS_TANIMLARI[id];
                const aktifMi = seciliDizilis === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => dizilisSec(id)}
                    title={tanim.aciklama}
                    className={`cursor-pointer rounded-md border px-3 py-1.5 text-left transition-colors ${
                      aktifMi
                        ? 'border-[#163756] bg-[#1f4e78] text-[#fff9eb] shadow-sm'
                        : 'border-[#cbbba0] bg-[#efe6d2] text-[#2b2118] hover:bg-[#e4d7be]'
                    }`}
                  >
                    <div className="text-xs font-bold">{tanim.ad}</div>
                    <div
                      className={`text-[10px] ${
                        aktifMi ? 'text-[#dce7f2]' : 'text-[#6b5842]'
                      }`}
                    >
                      {tanim.kisaEtki}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={otomatikBitir}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#9c8462] bg-[#efe5cf] px-3 py-2 text-xs font-bold text-[#2b2118] hover:bg-[#e5d6b8]"
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Otomatik Hesapla</span>
              </button>

              <button
                type="button"
                onClick={() => setAsama('catisma')}
                className="balmumu-buton flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold tracking-wide"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Savaşı Başlat</span>
              </button>
            </div>
          </>
        ) : asama === 'catisma' ? (
          <>
            {/* Sol: Hedef Birlik Grubu Seçimi */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 text-xs font-bold text-[#5c4632]">Birlik:</span>
              {HEDEF_GRUP_SIRASI.map((grupId) => {
                const tanim = HEDEF_GRUP_TANIMLARI[grupId];
                const aktifMi = seciliGrup === grupId;
                const aktifEmirKisa =
                  grupId === 'tumu'
                    ? null
                    : EMIR_TANIMLARI[birlikEmirleri[grupId]]?.kisaAd || 'Hücum';
                const emirRenk =
                  grupId === 'tumu'
                    ? ''
                    : birlikEmirleri[grupId] === 'geri_cekil'
                    ? aktifMi
                      ? 'text-[#fca5a5]'
                      : 'text-[#991b1b]'
                    : birlikEmirleri[grupId] === 'savunma'
                    ? aktifMi
                      ? 'text-[#fde68a]'
                      : 'text-[#92400e]'
                    : aktifMi
                    ? 'text-[#d8e6f3]'
                    : 'text-[#5c4632]';

                return (
                  <button
                    key={grupId}
                    type="button"
                    onClick={() => grupSec(grupId)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-bold transition-all ${
                      aktifMi
                        ? 'border-[#d99b26] bg-[#3b2e22] text-[#fff9eb] ring-1 ring-[#eab308]/60 shadow-sm'
                        : 'border-[#cbbba0] bg-[#efe6d2] text-[#2b2118] hover:bg-[#e4d7be]'
                    }`}
                  >
                    <span
                      className={`rounded px-1 py-0.2 text-[10px] font-bold tabular-nums ${
                        aktifMi
                          ? 'bg-[#eab308]/25 text-[#fde68a]'
                          : 'bg-[#dfd2b8] text-[#5c4632]'
                      }`}
                    >
                      {tanim.kisayol}
                    </span>
                    <div className="flex flex-col items-start leading-tight">
                      <span className="flex items-center gap-1">
                        {grupId === 'piyade' && <Shield className="h-3 w-3" />}
                        {grupId === 'okcu' && <Crosshair className="h-3 w-3" />}
                        {grupId === 'suvari' && <Swords className="h-3 w-3" />}
                        <span>{tanim.ad}</span>
                      </span>
                      {aktifEmirKisa && (
                        <span className={`text-[9.5px] font-semibold ${emirRenk}`}>
                          {aktifEmirKisa}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Sağ: Seçili Gruba Emirler */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 text-xs font-bold text-[#5c4632]">
                Emir ({HEDEF_GRUP_TANIMLARI[seciliGrup]?.ad}):
              </span>
              {EMIR_SIRASI.map((id) => {
                const tanim = EMIR_TANIMLARI[id];
                const aktifMi = seciliGrubunOrtakEmri === id;
                const cekilmeMi = id === 'geri_cekil';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => emirVer(id)}
                    title={tanim.aciklama}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-bold transition-colors ${
                      cekilmeMi
                        ? aktifMi
                          ? 'border-[#7f1d1d] bg-[#991b1b] text-[#fff9eb]'
                          : 'border-[#b91c1c]/50 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                        : aktifMi
                        ? 'border-[#163756] bg-[#1f4e78] text-[#fff9eb] shadow-sm'
                        : 'border-[#cbbba0] bg-[#efe6d2] text-[#2b2118] hover:bg-[#e4d7be]'
                    }`}
                  >
                    {id === 'hucum' && <Swords className="h-3.5 w-3.5" />}
                    {id === 'savunma' && <Shield className="h-3.5 w-3.5" />}
                    {id === 'geri_cekil' && <Flag className="h-3.5 w-3.5" />}
                    <span>{tanim.ad}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="w-full text-center text-xs font-medium text-[#5c4632]">
            Savaş öncesi yöntem seçin: <strong>Meydana Çık</strong> ile diziliş belirleyip
            gerçek zamanlı komuta edin veya <strong>Otomatik Hesapla</strong> ile anında sonuçlandırın.
          </div>
        )}
      </footer>
    </div>
  );
}
