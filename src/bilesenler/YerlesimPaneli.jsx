import React from 'react';
import {
  Castle,
  Coins,
  Hammer,
  Home,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  Shield,
  SlidersHorizontal,
  Swords,
  Users,
  Wheat,
  X,
} from 'lucide-react';
import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import { araziTuruGetir } from '../motor/haritaUretici.js';
import { araziBilgisiAl } from '../veri/araziVerileri.js';
import { BINA_TANIMLARI } from '../veri/binaVerileri.js';
import { STATU_STILLERI } from '../veri/kralKisilikleri.js';
import { koyHaydutEtkisindeMi } from '../motor/haydutMotoru.js';

export default function YerlesimPaneli({
  yerlesim,
  haydutKamplari,
  diplomasiKaydi,
  orduYakinMi,
  kapat,
  orduyuBurayaGonder,
  yonetimAc,
  yerlesimeSaldir,
  kusatmaKampiKur,
  diplomasiAc,
}) {
  if (!yerlesim) return null;

  const krallik = KRALLIK_HARITASI[yerlesim.krallikId];
  const sehirMi = yerlesim.tur === 'sehir';
  const kaleMi = yerlesim.tur === 'kale';
  const haydutEtkisi = koyHaydutEtkisindeMi(yerlesim, haydutKamplari);
  const oyuncununMu = krallik?.oyuncuMu;
  const karaOrduMu = yerlesim.krallikId === 'kara_ordu';
  const birlikler = yerlesim.garnizonBirlikleri || {
    piyade: yerlesim.garnizon || 0,
    okcu: 0,
    suvari: 0,
  };
  const aktifInsaat = yerlesim.aktifInsaat || null;
  const kuyrukSayisi = yerlesim.egitimKuyrugu?.length || 0;
  const statu = diplomasiKaydi?.statu || 'Tarafsız';
  const statuStil = STATU_STILLERI[statu] || STATU_STILLERI.Tarafsız;
  const antlasmaVarMi = statu === 'Müttefik' || statu === 'Saldırmazlık Paktı';
  const savasArazisi = araziBilgisiAl(araziTuruGetir(yerlesim.x, yerlesim.y));
  const araziTooltip = `${savasArazisi.ad}: ${savasArazisi.etkiler
    .map((e) => e.metin)
    .join(', ')}`;

  return (
    <aside className="parsomen-panel fixed top-[68px] right-4 z-20 w-80 overflow-hidden rounded-lg border text-[#2b2118]">
      {/* Krallık renk şeridi */}
      <div
        className="h-2 w-full"
        style={{ backgroundColor: krallik ? krallik.renk : '#5c4632' }}
      />

      <div className="p-4">
        {/* Başlık ve kapatma */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="mb-1 flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded bg-[#e8dcc4] px-2 py-0.5 text-[11px] font-semibold text-[#4a3a2a]">
                {sehirMi || kaleMi ? (
                  <Castle className="h-3 w-3" />
                ) : (
                  <Home className="h-3 w-3" />
                )}
                {sehirMi ? 'Başkent Şehir' : kaleMi ? 'Kale' : 'Köy'}
              </span>
              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold"
                title={araziTooltip}
                style={{
                  color: savasArazisi.rozetStil.yazi,
                  backgroundColor: savasArazisi.rozetStil.arkaPlan,
                  borderColor: `${savasArazisi.rozetStil.kenarlik}55`,
                }}
              >
                <MapPin className="h-3 w-3" />
                {savasArazisi.ad}
              </span>
            </div>
            <h2 className="baslik-yazi text-xl font-bold leading-snug text-[#2b2118]">
              {yerlesim.ad}
            </h2>
          </div>

          <button
            type="button"
            onClick={kapat}
            aria-label="Paneli kapat"
            className="cursor-pointer rounded-md p-1 text-[#6b5842] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sahip Krallık ve Diplomatik Statü */}
        {krallik && (
          <div
            className="mt-3 rounded-md border px-2.5 py-2"
            style={{
              backgroundColor: krallik.acikRenk,
              borderColor: `${krallik.renk}40`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KrallikArmasi krallikId={krallik.id} boyut={24} />
                <div className="text-xs font-semibold text-[#2b2118]">
                  {krallik.ad}
                  {oyuncununMu && (
                    <span className="ml-1.5 font-normal text-[#4a3a2a]">
                      (Krallığınız)
                    </span>
                  )}
                </div>
              </div>
              {yerlesim.savunmaBonusu > 0 && (
                <span className="rounded bg-white/70 px-1.5 py-0.5 text-[10px] font-bold text-[#2b2118]">
                  +%{yerlesim.savunmaBonusu} Sur
                </span>
              )}
            </div>

            {!oyuncununMu && karaOrduMu && (
              <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#991b1b]/25 pt-1.5 text-[10.5px] font-bold text-[#991b1b]">
                <span>İstilacı İşgali</span>
                <span>Müzakere Reddedildi</span>
              </div>
            )}

            {!oyuncununMu && !karaOrduMu && diplomasiKaydi && (
              <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[#2b2118]/10 pt-1.5 text-[11px]">
                <span
                  className="rounded border px-1.5 py-0.5 font-bold"
                  style={{
                    color: statuStil.yaziRengi,
                    backgroundColor: statuStil.arkaPlan,
                    borderColor: `${statuStil.kenarlik}66`,
                  }}
                >
                  {statu}
                </span>
                <span className="font-semibold text-[#4a3a2a] tabular-nums">
                  İlişki: {diplomasiKaydi.iliski > 0 ? `+${diplomasiKaydi.iliski}` : diplomasiKaydi.iliski}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Bilgi Kutucukları */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <div className="col-span-2 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/75 p-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6b5842]">
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[#475569]" />
                Garnizon
              </span>
              <span className="font-bold text-[#2b2118] tabular-nums">
                {yerlesim.garnizon}
                {yerlesim.maksGarnizon ? ` / ${yerlesim.maksGarnizon}` : ''} Asker
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#5c4632] tabular-nums">
              <span>{birlikler.piyade || 0} Piyade</span>
              <span>•</span>
              <span>{birlikler.okcu || 0} Okçu</span>
              <span>•</span>
              <span>{birlikler.suvari || 0} Süvari</span>
            </div>
          </div>

          <div className="rounded-md border border-[#d4c4a8] bg-[#efe6d2]/75 p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6b5842]">
              <Users className="h-3.5 w-3.5 text-[#5c4632]" />
              <span>Nüfus</span>
            </div>
            <div className="mt-1 text-base font-bold text-[#2b2118] tabular-nums">
              {yerlesim.nufus.toLocaleString('tr-TR')}
            </div>
          </div>

          <div className="rounded-md border border-[#d4c4a8] bg-[#efe6d2]/75 p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6b5842]">
              <Coins className="h-3.5 w-3.5 text-[#a8741a]" />
              <span>Günlük Altın</span>
            </div>
            <div className="mt-1 text-base font-bold text-[#2f6b4f] tabular-nums">
              +{yerlesim.gunlukAltin} / gün
            </div>
          </div>

          <div className="col-span-2 flex items-center justify-between rounded-md border border-[#d4c4a8] bg-[#efe6d2]/75 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6b5842]">
              <Wheat className="h-3.5 w-3.5 text-[#8c6239]" />
              <span>Günlük Erzak Üretimi</span>
            </div>
            <div className="text-sm font-bold text-[#2f6b4f] tabular-nums">
              +{yerlesim.gunlukErzak} / gün
            </div>
          </div>

          {haydutEtkisi && (
            <div className="col-span-2 rounded-md border border-[#dc2626]/60 bg-[#fee2e2] px-2.5 py-1.5 text-[11px] font-semibold text-[#991b1b]">
              Yakında haydut kampı var! Köy vergisi -%30 azalıyor.
            </div>
          )}

          {!oyuncununMu && (
            <div className="col-span-2 grid grid-cols-2 gap-2 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/75 px-2.5 py-2 text-[11px]">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-[#5c4632]">Sur Seviyesi</span>
                <span className="rounded bg-[#e4e9ef] px-1.5 py-0.5 font-bold text-[#2d3748] tabular-nums">
                  Sv. {yerlesim.binaSeviyeleri?.sur || 0}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-[#5c4632]">Kışla Seviyesi</span>
                <span className="rounded bg-[#dce7f2] px-1.5 py-0.5 font-bold text-[#163756] tabular-nums">
                  Sv. {yerlesim.binaSeviyeleri?.kisla || 0}
                </span>
              </div>
            </div>
          )}

          {oyuncununMu && (
            <div className="col-span-2 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/75 px-2.5 py-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#5c4632]">Yerleşim Sadakati</span>
                <span
                  className={`font-bold tabular-nums ${
                    (yerlesim.sadakat ?? 100) >= 60
                      ? 'text-[#2f6b4f]'
                      : (yerlesim.sadakat ?? 100) >= 35
                      ? 'text-[#b57c1e]'
                      : 'text-[#991b1b]'
                  }`}
                >
                  %{Math.round(yerlesim.sadakat ?? 100)}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#d8cab0]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, yerlesim.sadakat ?? 100))}%`,
                    backgroundColor:
                      (yerlesim.sadakat ?? 100) >= 60
                        ? '#2f6b4f'
                        : (yerlesim.sadakat ?? 100) >= 35
                        ? '#b57c1e'
                        : '#b91c1c',
                  }}
                />
              </div>
              {(yerlesim.vergiMuafiyetGun || 0) > 0 && (
                <div className="mt-1 text-[10px] font-semibold text-[#825711]">
                  Vergi Muafiyeti: {yerlesim.vergiMuafiyetGun} gün kaldı (Fetih sonrası)
                </div>
              )}
              {(yerlesim.sadakat ?? 100) < 100 && (
                <div className="mt-0.5 text-[10px] text-[#6b5842]">
                  İsyanı önlemek için en az {yerlesim.tur === 'kale' ? 35 : 15} garnizon gerekir.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Aktif inşaat / eğitim durum satırları */}
        {(aktifInsaat || kuyrukSayisi > 0) && (
          <div className="mt-3 space-y-1.5 rounded-md border border-[#d4a84f]/70 bg-[#fdf4df] px-2.5 py-2 text-[11px] text-[#6b440a]">
            {aktifInsaat && (
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Hammer className="h-3.5 w-3.5 shrink-0 text-[#b57c1e]" />
                  {BINA_TANIMLARI[aktifInsaat.binaId]?.ad} (Sv.{' '}
                  {aktifInsaat.hedefSeviye})
                </span>
                <span className="shrink-0 tabular-nums">
                  {aktifInsaat.kalanGun}g kaldı
                </span>
              </div>
            )}
            {kuyrukSayisi > 0 && (
              <div className="flex items-center justify-between gap-2 font-semibold text-[#163756]">
                <span className="inline-flex items-center gap-1.5">
                  <Swords className="h-3.5 w-3.5 shrink-0 text-[#1f4e78]" />
                  Kışla Eğitim Kuyruğu
                </span>
                <span className="shrink-0 tabular-nums">{kuyrukSayisi} emir</span>
              </div>
            )}
          </div>
        )}

        {/* Eylem Butonları */}
        <div className="mt-4 flex flex-col gap-2">
          {!oyuncununMu && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  yerlesimeSaldir(yerlesim);
                  e.currentTarget.blur();
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#6f1b1c] bg-[#9e2a2b] px-3 py-2 text-xs font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#822122] active:bg-[#6b191a]"
              >
                <Swords className="h-3.5 w-3.5" />
                <span>
                  {antlasmaVarMi
                    ? 'Antlaşmayı Boz ve Saldır'
                    : sehirMi || kaleMi
                    ? orduYakinMi
                      ? 'Hemen Saldır'
                      : 'Kaleyi Kuşat (İlerle)'
                    : orduYakinMi
                    ? 'Köye Saldır'
                    : 'Köye Saldır (İlerle)'}
                </span>
              </button>

              {(sehirMi || kaleMi) && kusatmaKampiKur && (
                <button
                  type="button"
                  onClick={(e) => {
                    kusatmaKampiKur(yerlesim);
                    e.currentTarget.blur();
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#9a3412] bg-[#c2410c] px-3 py-2 text-xs font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#9a3412]"
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>Kuşatma Kampı Kur (Abluka)</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  diplomasiAc(yerlesim.krallikId);
                  e.currentTarget.blur();
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#8c7352] bg-[#efe5cf] px-3 py-1.5 text-xs font-bold text-[#2b2118] transition-colors hover:bg-[#e5d6b8]"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#5c4632]" />
                <span>Diplomasi Masasını Aç</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={(e) => {
              orduyuBurayaGonder(yerlesim);
              e.currentTarget.blur();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#163756] bg-[#1f4e78] px-3 py-2 text-xs font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#194063] active:bg-[#14334f]"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Orduyu Buraya Gönder</span>
          </button>

          {oyuncununMu ? (
            <button
              type="button"
              onClick={(e) => {
                yonetimAc(yerlesim.id);
                e.currentTarget.blur();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#6e4b12] bg-[#b57c1e] px-3 py-2 text-xs font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#9c6916] active:bg-[#845711]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Yönet</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              title="Yalnızca kendi krallığınıza ait yerleşimleri yönetebilirsiniz."
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-[#cbbba0] bg-[#e6dcc6] px-3 py-2 text-xs font-semibold text-[#7d6c56]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Yönet</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
