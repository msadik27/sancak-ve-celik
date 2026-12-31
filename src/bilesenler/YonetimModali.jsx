import React, { useEffect, useState } from 'react';
import {
  Anvil,
  ArrowLeftRight,
  Castle,
  Clock,
  Coins,
  Crosshair,
  Footprints,
  Hammer,
  Home,
  Lock,
  Navigation,
  Shield,
  Store,
  Swords,
  Wheat,
  X,
} from 'lucide-react';
import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import {
  BINA_SIRASI,
  BINA_TANIMLARI,
  MAKS_BINA_SEVIYESI,
  binaSeviyeVerisiAl,
} from '../veri/binaVerileri.js';
import {
  BIRLIK_SIRASI,
  BIRLIK_TANIMLARI,
  KISLA_GUNLUK_TALIM_ORANI,
  ORDU_YAKINLIK_MESAFESI,
  TEMEL_BIRLIK_SIRASI,
  TERFI_MALIYETLERI,
  birlikToplamiHesapla,
  bonusluIstatistikHesapla,
  egitimSuresiHesapla,
  seviyeDagiliminiSenkronla,
  varsayilanOtomatikTakviye,
} from '../veri/birlikVerileri.js';

function binaIkonuAl(binaId) {
  if (binaId === 'pazar_ciftlik') return Store;
  if (binaId === 'kisla') return Swords;
  if (binaId === 'sur') return Shield;
  return Anvil;
}

function birlikIkonuAl(birlikTuru) {
  if (birlikTuru === 'piyade') return Shield;
  if (birlikTuru === 'okcu') return Crosshair;
  return Footprints;
}

export default function YonetimModali({
  yerlesim,
  oyuncuOrdusu,
  kaynaklar,
  orduYakinMi,
  kapat,
  insaatBaslat,
  birlikEgit,
  birlikTerfi,
  otomatikTakviyeGuncelle,
  egitimIptal,
  birlikAktar,
  tumGarnizonuOrduyaAl,
  kapasiteKadarGarnizonaBirak,
  orduyuBurayaGonder,
}) {
  const [aktifSekme, setAktifSekme] = useState('binalar');

  useEffect(() => {
    setAktifSekme('binalar');
  }, [yerlesim?.id]);

  // Ordu uzaklaştıysa 3. sekmeden güvenli şekilde Binalar sekmesine dön
  useEffect(() => {
    if (aktifSekme === 'aktarim' && !orduYakinMi) {
      setAktifSekme('binalar');
    }
  }, [aktifSekme, orduYakinMi]);

  // Escape ile modalı kapat
  useEffect(() => {
    if (!yerlesim) return undefined;
    function tusDinle(e) {
      if (e.key === 'Escape') {
        kapat();
      }
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [kapat, yerlesim]);

  if (!yerlesim) return null;

  const krallik = KRALLIK_HARITASI[yerlesim.krallikId];
  const kaleMi = yerlesim.tur === 'kale';
  const binaSeviyeleri = yerlesim.binaSeviyeleri || {};
  const aktifInsaat = yerlesim.aktifInsaat || null;
  const egitimKuyrugu = yerlesim.egitimKuyrugu || [];
  const garnizonBirlikleri = yerlesim.garnizonBirlikleri || {
    piyade: 0,
    okcu: 0,
    suvari: 0,
  };
  const orduBirlikleri = oyuncuOrdusu?.birlikler || {
    piyade: 0,
    okcu: 0,
    suvari: 0,
  };
  const orduToplam = birlikToplamiHesapla(orduBirlikleri);
  const garnizonToplam = birlikToplamiHesapla(garnizonBirlikleri);
  const kuyruktakiToplam = egitimKuyrugu.reduce((t, e) => t + e.adet, 0);
  const kalanKapasite = Math.max(0, yerlesim.maksGarnizon - garnizonToplam - kuyruktakiToplam);
  const kislaSeviyesi = binaSeviyeleri.kisla || 0;
  const egitimHizi = yerlesim.egitimHizi || 1.0;
  const talimPuani = Math.round(yerlesim.talimPuani || 0);
  const gunlukTalim = KISLA_GUNLUK_TALIM_ORANI[kislaSeviyesi] || 0;
  const birlikSeviyeleri = seviyeDagiliminiSenkronla(
    garnizonBirlikleri,
    yerlesim.birlikSeviyeleri
  );
  const otoTakviye = {
    ...varsayilanOtomatikTakviye(),
    ...(yerlesim.otomatikTakviye || {}),
  };
  const demircilikBonusu = oyuncuOrdusu?.bonuslar || yerlesim.demircilikBonusu || {
    saldiri: 0,
    savunma: 0,
  };

  const sekmeler = [
    { id: 'binalar', etiket: 'Binalar', alt: 'İnşa ve Geliştirme', ikon: Hammer },
    { id: 'kisla', etiket: 'Kışla', alt: 'Asker Yetiştirme', ikon: Swords },
    {
      id: 'aktarim',
      etiket: 'Garnizon ve Ordu Aktarımı',
      alt: orduYakinMi ? 'Aktarım Hazır' : 'Ordu Uzakta',
      ikon: ArrowLeftRight,
      pasif: !orduYakinMi,
    },
  ];

  return (
    <div
      className="fixed inset-x-0 top-[54px] bottom-0 z-25 flex items-center justify-center bg-[#2b2118]/35 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${yerlesim.ad} Yönetim Ekranı`}
    >
      <div className="parsomen-panel flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        {/* Üst şerit */}
        <div
          className="h-2 w-full shrink-0"
          style={{ backgroundColor: krallik?.renk || '#1f4e78' }}
        />

        {/* Başlık ve özet */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4c4a8] bg-[#f3ebda] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border shadow-inner"
              style={{
                backgroundColor: krallik?.acikRenk || '#dce7f2',
                borderColor: `${krallik?.renk || '#1f4e78'}55`,
                color: krallik?.renk || '#1f4e78',
              }}
            >
              {kaleMi ? <Castle className="h-5 w-5" /> : <Home className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#6b5842]">
                <span>{kaleMi ? 'Başkent / Kale' : 'Köy'}</span>
                <span>•</span>
                <span>{yerlesim.bolgeTipi}</span>
                {yerlesim.savunmaBonusu > 0 && (
                  <>
                    <span>•</span>
                    <span className="rounded bg-[#e6decb] px-1.5 py-0.2 text-[#2b2118]">
                      +%{yerlesim.savunmaBonusu} Savunma
                    </span>
                  </>
                )}
              </div>
              <h2 className="baslik-yazi text-xl font-bold leading-tight text-[#2b2118]">
                {yerlesim.ad}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-3 rounded-md border border-[#d4c4a8] bg-[#efe6d2] px-3 py-1.5 text-xs font-semibold text-[#2b2118]">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Shield className="h-3.5 w-3.5 text-[#475569]" />
                {garnizonToplam} / {yerlesim.maksGarnizon}
              </span>
              <span className="inline-flex items-center gap-1 text-[#2f6b4f] tabular-nums">
                <Coins className="h-3.5 w-3.5 text-[#a8741a]" />
                +{yerlesim.gunlukAltin}/g
              </span>
              <span className="inline-flex items-center gap-1 text-[#2f6b4f] tabular-nums">
                <Wheat className="h-3.5 w-3.5 text-[#8c6239]" />
                +{yerlesim.gunlukErzak}/g
              </span>
            </div>

            {!orduYakinMi && (
              <button
                type="button"
                onClick={(e) => {
                  orduyuBurayaGonder(yerlesim);
                  e.currentTarget.blur();
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#163756] bg-[#1f4e78] px-2.5 py-1.5 text-xs font-semibold text-[#fff9eb] transition-colors hover:bg-[#194063]"
                title={`Ana ordu ${ORDU_YAKINLIK_MESAFESI}px mesafeye yaklaştığında aktarım sekmesi açılır.`}
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Orduyu Buraya Çağır</span>
              </button>
            )}

            <button
              type="button"
              onClick={kapat}
              aria-label="Yönetim ekranını kapat"
              className="cursor-pointer rounded-md p-1.5 text-[#6b5842] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 3 Sekme Çubuğu */}
        <div
          className="flex flex-wrap gap-1 border-b border-[#cbbba0] bg-[#e9dec7] px-4 pt-2 sm:px-5"
          role="tablist"
        >
          {sekmeler.map((sekme) => {
            const Ikon = sekme.ikon;
            const aktifMi = aktifSekme === sekme.id;
            const pasifMi = Boolean(sekme.pasif);
            return (
              <button
                key={sekme.id}
                type="button"
                role="tab"
                aria-selected={aktifMi}
                disabled={pasifMi}
                onClick={(e) => {
                  if (!pasifMi) setAktifSekme(sekme.id);
                  e.currentTarget.blur();
                }}
                title={
                  pasifMi
                    ? 'Ana ordunuzu bu yerleşimin yakınına getirerek birlik aktarımı yapabilirsiniz.'
                    : sekme.alt
                }
                className={`flex items-center gap-2 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-bold transition-colors ${
                  aktifMi
                    ? 'border-[#cbbba0] bg-[#f7f1e3] text-[#2b2118]'
                    : pasifMi
                    ? 'cursor-not-allowed border-transparent bg-transparent text-[#8d7d67]'
                    : 'cursor-pointer border-transparent bg-transparent text-[#5c4632] hover:bg-[#f0e6d2]/70'
                }`}
              >
                {pasifMi ? <Lock className="h-3.5 w-3.5" /> : <Ikon className="h-3.5 w-3.5" />}
                <span>{sekme.etiket}</span>
                {sekme.id === 'aktarim' && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      orduYakinMi
                        ? 'bg-[#dfeee6] text-[#2f6b4f]'
                        : 'bg-[#ded3be] text-[#7a6852]'
                    }`}
                  >
                    {orduYakinMi ? 'Aktif' : 'Ordu Uzakta'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sekme İçeriği */}
        <div className="flex-1 overflow-y-auto bg-[#f7f1e3] p-4 sm:p-5">
          {/* SEKME 1: BİNALAR */}
          {aktifSekme === 'binalar' && (
            <div className="space-y-4">
              {aktifInsaat && (
                <div className="rounded-lg border border-[#d4a84f] bg-[#fdf4df] px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[#6b440a]">
                      <Hammer className="h-4 w-4 text-[#b57c1e]" />
                      <span>
                        Devam Eden İnşaat:{' '}
                        {BINA_TANIMLARI[aktifInsaat.binaId]?.ad} (Seviye{' '}
                        {aktifInsaat.hedefSeviye})
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded bg-[#f5e3b8] px-2 py-0.5 font-semibold text-[#6b440a] tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {aktifInsaat.kalanGun} / {aktifInsaat.toplamGun} gün kaldı
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ebdcb9]">
                    <div
                      className="h-full rounded-full bg-[#b57c1e] transition-all"
                      style={{
                        width: `${Math.round(
                          ((aktifInsaat.toplamGun - aktifInsaat.kalanGun) /
                            Math.max(1, aktifInsaat.toplamGun)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {BINA_SIRASI.map((binaId) => {
                  const tanim = BINA_TANIMLARI[binaId];
                  const mevcutSeviye = binaSeviyeleri[binaId] || 0;
                  const maksimumMu = mevcutSeviye >= MAKS_BINA_SEVIYESI;
                  const mevcutVeri = binaSeviyeVerisiAl(binaId, mevcutSeviye);
                  const sonrakiVeri = maksimumMu
                    ? null
                    : binaSeviyeVerisiAl(binaId, mevcutSeviye + 1);
                  const buBinaInsaattaMi = aktifInsaat?.binaId === binaId;
                  const baskaInsaatVarMi = Boolean(aktifInsaat) && !buBinaInsaattaMi;
                  const altinYeterliMi = sonrakiVeri
                    ? kaynaklar.altin >= sonrakiVeri.altinMaliyeti
                    : false;
                  const butonPasif =
                    maksimumMu || Boolean(aktifInsaat) || !altinYeterliMi;
                  const Ikon = binaIkonuAl(binaId);

                  return (
                    <div
                      key={binaId}
                      className="flex flex-col justify-between rounded-lg border border-[#d4c4a8] bg-[#efe6d2]/80 p-4 shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#cbbba0] bg-[#f7f1e3] text-[#4a3a2a]">
                              <Ikon className="h-4.5 w-4.5" />
                            </div>
                            <div>
                              <h3 className="baslik-yazi text-base font-bold text-[#2b2118]">
                                {tanim.ad}
                              </h3>
                              <div className="mt-0.5 flex items-center gap-1">
                                {[1, 2, 3].map((s) => (
                                  <span
                                    key={s}
                                    className={`h-2 w-6 rounded-sm border ${
                                      s <= mevcutSeviye
                                        ? 'border-[#163756] bg-[#1f4e78]'
                                        : buBinaInsaattaMi && s === mevcutSeviye + 1
                                        ? 'border-[#9e6b16] bg-[#e5b34b]'
                                        : 'border-[#c4b396] bg-[#e2d6bf]'
                                    }`}
                                  />
                                ))}
                                <span className="ml-1.5 text-[11px] font-semibold text-[#5c4632] tabular-nums">
                                  Sv. {mevcutSeviye} / {MAKS_BINA_SEVIYESI}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-[#5c4632]">
                          {tanim.aciklama}
                        </p>

                        <div className="mt-3 space-y-1.5 rounded-md border border-[#d8cab0] bg-[#f7f1e3]/90 p-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#6b5842]">Mevcut Etki:</span>
                            <span className="font-semibold text-[#2b2118]">
                              {mevcutVeri ? mevcutVeri.etkiMetni : 'Henüz inşa edilmedi'}
                            </span>
                          </div>
                          {sonrakiVeri && (
                            <div className="flex items-center justify-between gap-2 border-t border-[#e5d9c2] pt-1.5">
                              <span className="text-[#6b5842]">
                                Seviye {sonrakiVeri.seviye}:
                              </span>
                              <span className="font-semibold text-[#2f6b4f]">
                                {sonrakiVeri.etkiMetni}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                        {sonrakiVeri ? (
                          <div className="flex items-center gap-2.5 text-xs font-semibold text-[#4a3a2a]">
                            <span
                              className={`inline-flex items-center gap-1 tabular-nums ${
                                altinYeterliMi ? 'text-[#2b2118]' : 'text-[#9e2a2b]'
                              }`}
                            >
                              <Coins className="h-3.5 w-3.5 text-[#a8741a]" />
                              {sonrakiVeri.altinMaliyeti} Altın
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#6b5842] tabular-nums">
                              <Clock className="h-3.5 w-3.5" />
                              {sonrakiVeri.insaGunu} gün
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-[#2f6b4f]">
                            En üst seviyeye ulaşıldı
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={butonPasif}
                          onClick={(e) => {
                            insaatBaslat(yerlesim.id, binaId);
                            e.currentTarget.blur();
                          }}
                          className={`rounded-md border px-3 py-1.5 text-xs font-bold transition-colors ${
                            butonPasif
                              ? 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7d6c56]'
                              : 'cursor-pointer border-[#6e4b12] bg-[#b57c1e] text-[#fff9eb] hover:bg-[#9c6916]'
                          }`}
                        >
                          {maksimumMu
                            ? 'Maks. Seviye'
                            : buBinaInsaattaMi
                            ? `İnşa Ediliyor (${aktifInsaat.kalanGun}g)`
                            : baskaInsaatVarMi
                            ? 'İnşaat Meşgul'
                            : !altinYeterliMi
                            ? 'Altın Yetersiz'
                            : mevcutSeviye === 0
                            ? 'İnşa Et'
                            : 'Geliştir'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SEKME 2: KIŞLA (ASKER YETİŞTİRME) */}
          {aktifSekme === 'kisla' && (
            <div className="space-y-4">
              {/* Kışla üst bilgi bandı */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d4c4a8] bg-[#efe6d2] px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-3 font-semibold text-[#2b2118]">
                  <span>Kışla Seviyesi: {kislaSeviyesi} / 3</span>
                  <span className="text-[#6b5842]">•</span>
                  <span>
                    Eğitim Hızı:{' '}
                    {kislaSeviyesi > 0 ? `${egitimHizi.toFixed(1)}x` : 'Kapalı'}
                  </span>
                  <span className="text-[#6b5842]">•</span>
                  <span>
                    Demircilik Bonusu: +{demircilikBonusu.saldiri} Saldırı, +
                    {demircilikBonusu.savunma} Savunma
                  </span>
                </div>
                <div className="font-semibold text-[#4a3a2a] tabular-nums">
                  Boş Yer: {kalanKapasite} / {yerlesim.maksGarnizon} • Gönüllü:{' '}
                  <strong className="text-[#1f4e78]">
                    {yerlesim.gonulluHavuzu ?? 0} / {yerlesim.maksGonullu ?? 15}
                  </strong>
                </div>
              </div>

              {kislaSeviyesi === 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d4a84f] bg-[#fdf4df] px-4 py-3 text-xs text-[#6b440a]">
                  <span className="font-semibold">
                    Asker yetiştirmek için önce bu yerleşimde Kışla (Seviye 1) inşa etmelisiniz.
                  </span>
                  <button
                    type="button"
                    onClick={() => setAktifSekme('binalar')}
                    className="cursor-pointer rounded border border-[#9c6916] bg-[#b57c1e] px-2.5 py-1 font-bold text-[#fff9eb] hover:bg-[#9c6916]"
                  >
                    Binalar Sekmesine Geç
                  </button>
                </div>
              )}

              {/* 3 Birim Kartı */}
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                {TEMEL_BIRLIK_SIRASI.map((birlikTuru) => {
                  const tanim = BIRLIK_TANIMLARI[birlikTuru];
                  const kilitliMi = kislaSeviyesi < tanim.gerekliKislaSeviyesi;
                  const Ikon = birlikIkonuAl(birlikTuru);
                  const istatistik = bonusluIstatistikHesapla(
                    birlikTuru,
                    demircilikBonusu
                  );
                  const sure1 = egitimSuresiHesapla(birlikTuru, 1, egitimHizi || 1);
                  const sure5 = egitimSuresiHesapla(birlikTuru, 5, egitimHizi || 1);
                  const maliyet1 = tanim.altinMaliyeti;
                  const maliyet5 = tanim.altinMaliyeti * 5;
                  const yerlesimdekiAdet = garnizonBirlikleri[birlikTuru] || 0;

                  const gonulluMevcut = yerlesim.gonulluHavuzu ?? 0;
                  const egit1Pasif =
                    kilitliMi ||
                    kaynaklar.altin < maliyet1 ||
                    kalanKapasite < 1 ||
                    gonulluMevcut < 1;
                  const egit5Pasif =
                    kilitliMi ||
                    kaynaklar.altin < maliyet5 ||
                    kalanKapasite < 5 ||
                    gonulluMevcut < 5;

                  return (
                    <div
                      key={birlikTuru}
                      className={`flex flex-col justify-between rounded-lg border p-4 shadow-sm ${
                        kilitliMi
                          ? 'border-[#d0c3ad] bg-[#ebe2cf]/65 opacity-85'
                          : 'border-[#d4c4a8] bg-[#efe6d2]/85'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#cbbba0] bg-[#f7f1e3] text-[#2b2118]">
                              {kilitliMi ? (
                                <Lock className="h-4 w-4 text-[#8c7b65]" />
                              ) : (
                                <Ikon className="h-4.5 w-4.5" />
                              )}
                            </div>
                            <div>
                              <h3 className="baslik-yazi text-base font-bold text-[#2b2118]">
                                {tanim.ad}
                              </h3>
                              <div className="text-[10px] font-semibold text-[#6b5842]">
                                {tanim.rol}
                              </div>
                            </div>
                          </div>
                          <span className="rounded bg-[#e2d6bf] px-1.5 py-0.5 text-[10px] font-bold text-[#3b2e22] tabular-nums">
                            Garnizon: {yerlesimdekiAdet}
                          </span>
                        </div>

                        <p className="mt-2.5 text-xs leading-snug text-[#5c4632]">
                          {tanim.aciklama}
                        </p>

                        {/* Faz 3 Hazır İstatistikler */}
                        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-md border border-[#d8cab0] bg-[#f7f1e3] p-2 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-[#6b5842]">Saldırı:</span>
                            <span className="font-bold text-[#2b2118] tabular-nums">
                              {tanim.istatistikler.saldiri}
                              {demircilikBonusu.saldiri > 0 && (
                                <span className="text-[#2f6b4f]">
                                  {' '}
                                  (+{demircilikBonusu.saldiri})
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6b5842]">Savunma:</span>
                            <span className="font-bold text-[#2b2118] tabular-nums">
                              {tanim.istatistikler.savunma}
                              {demircilikBonusu.savunma > 0 && (
                                <span className="text-[#2f6b4f]">
                                  {' '}
                                  (+{demircilikBonusu.savunma})
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6b5842]">Hız:</span>
                            <span className="font-bold text-[#2b2118] tabular-nums">
                              {istatistik.hiz}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6b5842]">Menzil:</span>
                            <span className="font-bold text-[#2b2118] tabular-nums">
                              {istatistik.menzil}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 space-y-1 text-[11px] text-[#5c4632]">
                          <div className="flex justify-between">
                            <span>Birim Maliyeti:</span>
                            <span className="font-semibold text-[#2b2118] tabular-nums">
                              {tanim.altinMaliyeti} Altın
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Günlük Bakım (Ordu):</span>
                            <span className="font-semibold text-[#6b5842] tabular-nums">
                              {tanim.gunlukAltinBakimi.toFixed(2)} A /{' '}
                              {tanim.gunlukErzakTuketimi.toFixed(2)} E
                            </span>
                          </div>
                        </div>

                        {/* Rütbe Kırılımı ve Manuel Terfi */}
                        {yerlesimdekiAdet > 0 && birlikTerfi && (
                          <div className="mt-2.5 rounded-md border border-[#d8cab0] bg-[#f7f1e3] p-2 text-[10.5px]">
                            <div className="mb-1 flex items-center justify-between font-semibold text-[#4a3a2a] tabular-nums">
                              <span>Sv1: {birlikSeviyeleri[birlikTuru][1]}</span>
                              <span className="text-[#475569]">
                                ★ Sv2: {birlikSeviyeleri[birlikTuru][2]}
                              </span>
                              <span className="text-[#b45309]">
                                ★★ Sv3: {birlikSeviyeleri[birlikTuru][3]}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                disabled={
                                  birlikSeviyeleri[birlikTuru][1] <= 0 ||
                                  kaynaklar.altin < TERFI_MALIYETLERI[1]
                                }
                                onClick={() => birlikTerfi(yerlesim.id, birlikTuru, 1, 1)}
                                className="cursor-pointer rounded border border-[#64748b] bg-[#e2e8f0] px-1.5 py-1 text-[10px] font-bold text-[#1e293b] hover:bg-[#cbd5e1] disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                Terfi 1→2 ({TERFI_MALIYETLERI[1]}A)
                              </button>
                              <button
                                type="button"
                                disabled={
                                  birlikSeviyeleri[birlikTuru][2] <= 0 ||
                                  kaynaklar.altin < TERFI_MALIYETLERI[2]
                                }
                                onClick={() => birlikTerfi(yerlesim.id, birlikTuru, 2, 1)}
                                className="cursor-pointer rounded border border-[#b45309] bg-[#fef3c7] px-1.5 py-1 text-[10px] font-bold text-[#78480a] hover:bg-[#fde68a] disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                Terfi 2→3 ({TERFI_MALIYETLERI[2]}A)
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-1">
                        {kilitliMi ? (
                          <div className="flex items-center justify-center gap-1.5 rounded-md border border-[#cbbba0] bg-[#e2d6bf] py-2 text-xs font-semibold text-[#6b5842]">
                            <Lock className="h-3.5 w-3.5" />
                            <span>Kışla Seviye {tanim.gerekliKislaSeviyesi} Gerekli</span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={egit1Pasif}
                              onClick={(e) => {
                                birlikEgit(yerlesim.id, birlikTuru, 1);
                                e.currentTarget.blur();
                              }}
                              className={`flex flex-col items-center rounded-md border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                                egit1Pasif
                                  ? 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7d6c56]'
                                  : 'cursor-pointer border-[#163756] bg-[#1f4e78] text-[#fff9eb] hover:bg-[#194063]'
                              }`}
                            >
                              <span>+1 Yetiştir</span>
                              <span className="text-[10px] font-normal opacity-90 tabular-nums">
                                {maliyet1} A • {sure1}g
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={egit5Pasif}
                              onClick={(e) => {
                                birlikEgit(yerlesim.id, birlikTuru, 5);
                                e.currentTarget.blur();
                              }}
                              className={`flex flex-col items-center rounded-md border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                                egit5Pasif
                                  ? 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7d6c56]'
                                  : 'cursor-pointer border-[#6e4b12] bg-[#b57c1e] text-[#fff9eb] hover:bg-[#9c6916]'
                              }`}
                            >
                              <span>+5 Yetiştir</span>
                              <span className="text-[10px] font-normal opacity-90 tabular-nums">
                                {maliyet5} A • {sure5}g
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Talim Puanı ve Otomatik Garnizon Takviyesi */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2]/85 p-3.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#2b2118]">
                    <span>Garnizon Talim İlerlemesi</span>
                    <span className="text-[#1f4e78] tabular-nums">
                      %{talimPuani} (+%{gunlukTalim}/g)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#dfd4be]">
                    <div
                      className="h-full rounded-full bg-[#1f4e78] transition-all"
                      style={{ width: `${Math.min(100, talimPuani)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-[#5c4632]">
                    %100 olduğunda garnizondaki düşük rütbeli birlikler otomatik terfi eder.
                  </p>
                </div>

                {otomatikTakviyeGuncelle && (
                  <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2]/85 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#2b2118]">
                        Otomatik Garnizon Takviyesi
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          otomatikTakviyeGuncelle(yerlesim.id, {
                            ...otoTakviye,
                            aktif: !otoTakviye.aktif,
                          })
                        }
                        className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                          otoTakviye.aktif
                            ? 'border-[#1e4835] bg-[#2f6b4f] text-[#fff9eb]'
                            : 'border-[#cbbba0] bg-[#dfd4be] text-[#5c4632]'
                        }`}
                      >
                        {otoTakviye.aktif ? 'Açık' : 'Kapalı'}
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10.5px] font-semibold text-[#5c4632]">
                        Min:
                      </span>
                      {[10, 20, 30, 50].map((sayi) => (
                        <button
                          key={sayi}
                          type="button"
                          onClick={() =>
                            otomatikTakviyeGuncelle(yerlesim.id, {
                              ...otoTakviye,
                              minAsker: sayi,
                            })
                          }
                          className={`cursor-pointer rounded border px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                            otoTakviye.minAsker === sayi
                              ? 'border-[#163756] bg-[#1f4e78] text-[#fff9eb]'
                              : 'border-[#cbbba0] bg-[#f7f1e3] text-[#4a3a2a]'
                          }`}
                        >
                          {sayi}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'dengeli', etiket: 'Dengeli' },
                        { id: 'piyade', etiket: 'Sadece Piyade' },
                        { id: 'okcu', etiket: 'Sadece Okçu' },
                      ].map((secenek) => (
                        <button
                          key={secenek.id}
                          type="button"
                          onClick={() =>
                            otomatikTakviyeGuncelle(yerlesim.id, {
                              ...otoTakviye,
                              dagilim: secenek.id,
                            })
                          }
                          className={`cursor-pointer rounded border px-2 py-0.5 text-[10px] font-semibold ${
                            otoTakviye.dagilim === secenek.id
                              ? 'border-[#825711] bg-[#b57c1e] text-[#fff9eb]'
                              : 'border-[#cbbba0] bg-[#f7f1e3] text-[#4a3a2a]'
                          }`}
                        >
                          {secenek.etiket}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Eğitim Kuyruğu */}
              <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2]/80 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#2b2118]">
                  <span>Eğitim Kuyruğu</span>
                  <span className="text-[#6b5842] tabular-nums">
                    {kuyruktakiToplam} asker eğitimde
                  </span>
                </div>

                {egitimKuyrugu.length === 0 ? (
                  <div className="mt-2 text-xs text-[#6b5842]">
                    Şu anda eğitimde birlik bulunmuyor.
                  </div>
                ) : (
                  <div className="mt-2.5 flex flex-col gap-2">
                    {egitimKuyrugu.map((emir, indeks) => {
                      const tanim = BIRLIK_TANIMLARI[emir.birlikTuru];
                      const ilkMi = indeks === 0;
                      const yuzde = ilkMi
                        ? Math.round(
                            ((emir.toplamGun - emir.kalanGun) /
                              Math.max(1, emir.toplamGun)) *
                              100
                          )
                        : 0;
                      return (
                        <div
                          key={emir.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#d8cab0] bg-[#f7f1e3] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 font-semibold text-[#2b2118]">
                              <span>
                                +{emir.adet} {tanim?.ad}
                              </span>
                              <span className="rounded bg-[#e8dcc4] px-1.5 py-0.5 text-[10px] text-[#5c4632]">
                                {ilkMi ? 'Eğitiliyor' : `Sırada #${indeks + 1}`}
                              </span>
                            </div>
                            {ilkMi && (
                              <div className="mt-1.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#e2d6bf]">
                                <div
                                  className="h-full rounded-full bg-[#1f4e78]"
                                  style={{ width: `${yuzde}%` }}
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#4a3a2a] tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-[#7a644b]" />
                              {emir.kalanGun} gün
                            </span>
                            <button
                              type="button"
                              onClick={() => egitimIptal(yerlesim.id, emir.id)}
                              title={`İptal et (+${emir.maliyet} altın iade edilir)`}
                              className="cursor-pointer rounded p-1 text-[#9e2a2b] transition-colors hover:bg-[#f6dede]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SEKME 3: GARNİZON VE ORDU AKTARIMI */}
          {aktifSekme === 'aktarim' && orduYakinMi && (
            <div className="space-y-4">
              {/* İki taraf özet */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2] px-4 py-3">
                  <div className="text-[11px] font-semibold text-[#6b5842] uppercase">
                    Yerleşim Garnizonu
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-between">
                    <span className="baslik-yazi text-lg font-bold text-[#2b2118]">
                      {yerlesim.ad}
                    </span>
                    <span className="text-sm font-bold text-[#2b2118] tabular-nums">
                      {garnizonToplam} / {yerlesim.maksGarnizon} Asker
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-[#1f4e78]/35 bg-[#dce7f2]/80 px-4 py-3">
                  <div className="text-[11px] font-semibold text-[#163756] uppercase">
                    Sahadaki Ana Ordu
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-between">
                    <span className="baslik-yazi text-lg font-bold text-[#163756]">
                      {oyuncuOrdusu?.ad || 'Ana Ordu'}
                    </span>
                    <span className="text-sm font-bold text-[#163756] tabular-nums">
                      {orduToplam} Asker
                    </span>
                  </div>
                </div>
              </div>

              {/* Birim Bazlı Kaydırıcı ve +/- Kontroller */}
              <div className="space-y-3">
                {BIRLIK_SIRASI.filter(
                  (birlikTuru) =>
                    TEMEL_BIRLIK_SIRASI.includes(birlikTuru) ||
                    (garnizonBirlikleri[birlikTuru] || 0) +
                      (orduBirlikleri[birlikTuru] || 0) >
                      0
                ).map((birlikTuru) => {
                  const tanim = BIRLIK_TANIMLARI[birlikTuru];
                  const Ikon = birlikIkonuAl(birlikTuru);
                  const garnizonAdet = garnizonBirlikleri[birlikTuru] || 0;
                  const orduAdet = orduBirlikleri[birlikTuru] || 0;
                  const havuzToplam = garnizonAdet + orduAdet;
                  const digerGarnizon = garnizonToplam - garnizonAdet;
                  const minOrdu = Math.max(0, havuzToplam - (yerlesim.maksGarnizon - digerGarnizon));
                  const maksOrdu = havuzToplam;

                  const kaydir = (delta) => {
                    const yeniOrdu = Math.max(minOrdu, Math.min(maksOrdu, orduAdet + delta));
                    if (yeniOrdu !== orduAdet) {
                      birlikAktar(yerlesim.id, birlikTuru, yeniOrdu);
                    }
                  };

                  return (
                    <div
                      key={birlikTuru}
                      className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2]/85 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-bold text-[#2b2118]">
                          <Ikon className="h-4 w-4 text-[#4a3a2a]" />
                          <span>{tanim.ad}</span>
                          <span className="text-[11px] font-normal text-[#6b5842]">
                            (Toplam: {havuzToplam})
                          </span>
                        </div>

                        <div className="flex items-center gap-3 font-semibold tabular-nums">
                          <span className="text-[#4a3a2a]">
                            Garnizon: <strong>{garnizonAdet}</strong>
                          </span>
                          <ArrowLeftRight className="h-3.5 w-3.5 text-[#8c7a63]" />
                          <span className="text-[#1f4e78]">
                            Ordu: <strong>{orduAdet}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={orduAdet <= minOrdu}
                            onClick={() => kaydir(-5)}
                            title="5 askeri garnizona bırak"
                            className="cursor-pointer rounded border border-[#cbbba0] bg-[#f7f1e3] px-2 py-1 text-xs font-bold text-[#2b2118] hover:bg-[#e5d9c2] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            -5
                          </button>
                          <button
                            type="button"
                            disabled={orduAdet <= minOrdu}
                            onClick={() => kaydir(-1)}
                            title="1 askeri garnizona bırak"
                            className="cursor-pointer rounded border border-[#cbbba0] bg-[#f7f1e3] px-2 py-1 text-xs font-bold text-[#2b2118] hover:bg-[#e5d9c2] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            -1
                          </button>
                        </div>

                        <input
                          type="range"
                          min={0}
                          max={Math.max(1, maksOrdu)}
                          value={orduAdet}
                          disabled={havuzToplam === 0}
                          onChange={(e) => {
                            const hedef = Number(e.target.value);
                            const guvenli = Math.max(minOrdu, Math.min(maksOrdu, hedef));
                            birlikAktar(yerlesim.id, birlikTuru, guvenli);
                          }}
                          className="h-2 min-w-[120px] flex-1 cursor-pointer accent-[#1f4e78] disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`${tanim.ad} birlik aktarımı`}
                        />

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={orduAdet >= maksOrdu}
                            onClick={() => kaydir(1)}
                            title="1 askeri ana orduya aktar"
                            className="cursor-pointer rounded border border-[#163756]/40 bg-[#dce7f2] px-2 py-1 text-xs font-bold text-[#163756] hover:bg-[#c8daec] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            disabled={orduAdet >= maksOrdu}
                            onClick={() => kaydir(5)}
                            title="5 askeri ana orduya aktar"
                            className="cursor-pointer rounded border border-[#163756]/40 bg-[#dce7f2] px-2 py-1 text-xs font-bold text-[#163756] hover:bg-[#c8daec] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            +5
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Hızlı Toplu Aktarım Butonları */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={orduToplam === 0 || garnizonToplam >= yerlesim.maksGarnizon}
                  onClick={() => kapasiteKadarGarnizonaBirak(yerlesim.id)}
                  className="cursor-pointer rounded-md border border-[#9c8462] bg-[#efe5cf] px-3 py-1.5 text-xs font-semibold text-[#2b2118] transition-colors hover:bg-[#e5d6b8] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Kapasite Kadar Garnizona Bırak
                </button>
                <button
                  type="button"
                  disabled={garnizonToplam === 0}
                  onClick={() => tumGarnizonuOrduyaAl(yerlesim.id)}
                  className="cursor-pointer rounded-md border border-[#163756] bg-[#1f4e78] px-3 py-1.5 text-xs font-bold text-[#fff9eb] transition-colors hover:bg-[#194063] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Tüm Garnizonu Orduya Al
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
