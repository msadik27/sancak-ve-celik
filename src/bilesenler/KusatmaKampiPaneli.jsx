import React from 'react';
import {
  Clock,
  Coins,
  Crosshair,
  Flame,
  Hammer,
  Shield,
  Swords,
  Wheat,
  X,
} from 'lucide-react';
import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import {
  KUSATMA_SILAH_SIRASI,
  KUSATMA_SILAH_TANIMLARI,
  kusatmaSilahSuresiHesapla,
} from '../veri/kusatmaSilahVerileri.js';
import { yetenekAcikMi } from '../veri/yetenekVerileri.js';

export default function KusatmaKampiPaneli({
  kamp,
  yerlesim,
  kaynaklar,
  acikYetenekler,
  silahInsaBaslat,
  saldiriyaGec,
  ablukayiKaldir,
}) {
  if (!kamp || !yerlesim) return null;

  const krallik = KRALLIK_HARITASI[yerlesim.krallikId];
  const kusatmaUstasiVar = yetenekAcikMi(acikYetenekler, 'kusatma_ustasi');
  const erzakYuzde = Math.max(
    0,
    Math.min(100, Math.round((kamp.erzak / Math.max(1, kamp.maksErzak)) * 100))
  );
  const aktifInsaat = kamp.aktifInsaat || null;
  const silahlar = kamp.silahlar || { kocbasi: false, mancinik: false };

  return (
    <aside
      className="parsomen-panel fixed top-[68px] right-4 z-25 w-80 overflow-hidden rounded-lg border-2 border-[#9e2a2b] text-[#2b2118] shadow-2xl"
      aria-label="Kuşatma Kampı Paneli"
    >
      <div className="h-2 w-full bg-[#9e2a2b]" />

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1 rounded bg-[#fee2e2] px-2 py-0.5 text-[10px] font-bold text-[#991b1b] uppercase">
              <Flame className="h-3 w-3" />
              Kuşatma Kampı (Abluka)
            </div>
            <h2 className="baslik-yazi mt-1 text-lg font-bold leading-tight text-[#2b2118]">
              {yerlesim.ad}
            </h2>
            <div className="text-[11px] font-medium text-[#5c4632]">
              {krallik?.ad} • Garnizon: {yerlesim.garnizon} • Sur Sv.{' '}
              {yerlesim.binaSeviyeleri?.sur || 0}
            </div>
          </div>
          <button
            type="button"
            onClick={ablukayiKaldir}
            title="Ablukayı kaldır"
            className="cursor-pointer rounded p-1 text-[#6b5842] hover:bg-[#e5d9c2] hover:text-[#2b2118]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Düşman erzak göstergesi */}
        <div className="mt-3 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/85 p-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 text-[#5c4632]">
              <Wheat className="h-3.5 w-3.5 text-[#8c6239]" />
              Düşman Erzağı
            </span>
            <span className="tabular-nums text-[#2b2118]">
              %{erzakYuzde} {kusatmaUstasiVar && '(1.5x)'}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#dcd0b8]">
            <div
              className="h-full rounded-full bg-[#c2410c] transition-all"
              style={{ width: `${erzakYuzde}%` }}
            />
          </div>
          <div className="mt-1 text-[10px] text-[#6b5842]">
            {kamp.erzak <= 0
              ? 'Garnizon açlık çekiyor ve her gün asker kaybediyor!'
              : 'Abluka sürdükçe düşman erzağı tükenir.'}
          </div>
        </div>

        {/* Kuşatma Silahları */}
        <div className="mt-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#2b2118]">
            <span className="inline-flex items-center gap-1.5">
              <Hammer className="h-3.5 w-3.5 text-[#825711]" />
              Kuşatma Silahları
            </span>
            {kusatmaUstasiVar && (
              <span className="rounded bg-[#fef3c7] px-1.5 py-0.5 text-[9.5px] font-bold text-[#78480a]">
                -1g Usta Bonus
              </span>
            )}
          </div>

          {aktifInsaat && (
            <div className="mb-2 rounded-md border border-[#d4a84f] bg-[#fdf4df] p-2 text-[11px]">
              <div className="flex items-center justify-between font-bold text-[#6b440a]">
                <span>
                  {KUSATMA_SILAH_TANIMLARI[aktifInsaat.silahId]?.ad} İnşa Ediliyor
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3 w-3" />
                  {aktifInsaat.kalanGun}g
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#ebdcb9]">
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

          <div className="space-y-2">
            {KUSATMA_SILAH_SIRASI.map((silahId) => {
              const tanim = KUSATMA_SILAH_TANIMLARI[silahId];
              const hazirMi = Boolean(silahlar[silahId]);
              const insaattaMi = aktifInsaat?.silahId === silahId;
              const sure = kusatmaSilahSuresiHesapla(silahId, kusatmaUstasiVar);
              const altinYeterli = kaynaklar.altin >= tanim.altinMaliyeti;
              const pasif = hazirMi || Boolean(aktifInsaat) || !altinYeterli;

              return (
                <div
                  key={silahId}
                  className={`rounded-md border p-2.5 text-xs ${
                    hazirMi
                      ? 'border-[#2f6b4f] bg-[#dfeee6]'
                      : 'border-[#d4c4a8] bg-[#efe6d2]/85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-[#2b2118]">
                        {silahId === 'kocbasi' ? (
                          <Shield className="h-3.5 w-3.5 text-[#78350f]" />
                        ) : (
                          <Crosshair className="h-3.5 w-3.5 text-[#475569]" />
                        )}
                        <span>{tanim.ad}</span>
                        <span className="text-[10px] font-normal text-[#5c4632]">
                          ({tanim.altBaslik})
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#5c4632]">
                        {tanim.aciklama}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[10.5px] font-semibold text-[#4a3a2a] tabular-nums">
                      <span className="inline-flex items-center gap-0.5">
                        <Coins className="h-3 w-3 text-[#a8741a]" />
                        {tanim.altinMaliyeti}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3 text-[#6b5842]" />
                        {sure}g
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={pasif}
                      onClick={() => silahInsaBaslat(silahId)}
                      className={`rounded border px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
                        hazirMi
                          ? 'cursor-default border-[#2f6b4f] bg-[#2f6b4f] text-white'
                          : pasif
                          ? 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7a644b]'
                          : 'cursor-pointer border-[#6e4b12] bg-[#b57c1e] text-[#fff9eb] hover:bg-[#9c6916]'
                      }`}
                    >
                      {hazirMi
                        ? 'Hazır ✓'
                        : insaattaMi
                        ? `Sürüyor (${aktifInsaat.kalanGun}g)`
                        : !altinYeterli
                        ? 'Altın Az'
                        : 'İnşa Et'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Eylem Butonları */}
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={saldiriyaGec}
            className="balmumu-buton flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-wide"
          >
            <Swords className="h-4 w-4" />
            <span>Saldırıya Geç</span>
          </button>

          <button
            type="button"
            onClick={ablukayiKaldir}
            className="w-full cursor-pointer rounded-md border border-[#9c8462] bg-[#efe5cf] px-3 py-1.5 text-[11px] font-bold text-[#4a3a2a] hover:bg-[#e5d6b8]"
          >
            Ablukayı Kaldır (Silahlar Terk Edilir)
          </button>
        </div>
      </div>
    </aside>
  );
}
