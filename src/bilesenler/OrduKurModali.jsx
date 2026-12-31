import React, { useEffect } from 'react';
import {
  Crown,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  DEREBEYI_CAGIRMA_NUFUZ,
  ORDU_UYUM_YENILEME_NUFUZ,
} from '../motor/beyYonetici.js';

export default function OrduKurModali({
  acikMi,
  oyuncuOrdusu,
  derebeyleri,
  birlesikOrdu,
  nufuzPuani,
  derebeyiCagir,
  uyumArtir,
  orduyuDagit,
  kapat,
}) {
  useEffect(() => {
    if (!acikMi) return undefined;
    function tusDinle(e) {
      if (e.key === 'Escape') kapat();
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [acikMi, kapat]);

  if (!acikMi) return null;

  const uyeSet = new Set(birlesikOrdu?.uyeIdler || []);
  const cagrilanlar = (derebeyleri || []).filter((d) => uyeSet.has(d.id));
  const toplamGuc =
    (oyuncuOrdusu?.askerSayisi || 0) +
    cagrilanlar.reduce((t, d) => t + (d.askerSayisi || 0), 0);
  const uyum = Math.round(birlesikOrdu?.uyum ?? 100);

  return (
    <div
      className="fixed inset-x-0 top-[54px] bottom-0 z-30 flex items-center justify-center bg-[#2b2118]/45 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Büyük Ordu Kurma Ekranı"
    >
      <div className="parsomen-panel flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        <div className="h-2 w-full bg-[#1f4e78]" />

        <div className="flex items-center justify-between gap-3 border-b border-[#d4c4a8] bg-[#f1e7d2] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#163756] bg-[#1f4e78] text-[#fff9eb]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="baslik-yazi text-xl font-bold leading-tight text-[#2b2118]">
                Sancak Altında Ordu Kur
              </h2>
              <div className="text-[11px] font-medium text-[#6b5842]">
                Derebeylerini çağırarak büyük birleşik orduyla sefere çıkın
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#4338ca]/40 bg-[#e0e7ff] px-3 py-1 text-xs font-bold text-[#312e81] tabular-nums">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{nufuzPuani || 0} Nüfuz</span>
            </div>
            <button
              type="button"
              onClick={kapat}
              className="cursor-pointer rounded-md p-1.5 text-[#6b5842] hover:bg-[#e5d9c2] hover:text-[#2b2118]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-[#f7f1e3] p-5">
          {/* Birleşik Ordu Özeti & Uyum Çubuğu */}
          <div className="rounded-lg border border-[#1f4e78]/35 bg-[#dce7f2]/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#163756]">
                <Crown className="h-4 w-4 text-[#a8741a]" />
                <span>
                  Toplam Birleşik Güç: {toplamGuc} Asker ({cagrilanlar.length} Derebeyi)
                </span>
              </div>
              {birlesikOrdu?.aktif && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={(nufuzPuani || 0) < ORDU_UYUM_YENILEME_NUFUZ || uyum >= 100}
                    onClick={uyumArtir}
                    className="cursor-pointer rounded border border-[#4338ca] bg-[#e0e7ff] px-2 py-1 text-[10.5px] font-bold text-[#312e81] hover:bg-[#c7d2fe] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Uyum +25 ({ORDU_UYUM_YENILEME_NUFUZ} Nüfuz)
                  </button>
                  <button
                    type="button"
                    onClick={orduyuDagit}
                    className="cursor-pointer rounded border border-[#991b1b] bg-[#fee2e2] px-2 py-1 text-[10.5px] font-bold text-[#991b1b] hover:bg-[#fecaca]"
                  >
                    Orduyu Dağıt
                  </button>
                </div>
              )}
            </div>

            {birlesikOrdu?.aktif && (
              <div className="mt-2.5">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#163756] tabular-nums">
                  <span>Ordu Uyumu (Cohesion)</span>
                  <span>%{uyum}</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/70">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, uyum)}%`,
                      backgroundColor:
                        uyum >= 60 ? '#2f6b4f' : uyum >= 30 ? '#b57c1e' : '#9e2a2b',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Derebeyi Listesi */}
          <div className="space-y-2">
            {(derebeyleri || []).length === 0 ? (
              <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2] p-4 text-center text-xs text-[#6b5842]">
                Henüz çağrılabilecek aktif derebeyiniz bulunmuyor.
              </div>
            ) : (
              derebeyleri.map((bey) => {
                const ordudaMi = uyeSet.has(bey.id);
                const cagirabilirMi =
                  !ordudaMi && (nufuzPuani || 0) >= DEREBEYI_CAGIRMA_NUFUZ;

                return (
                  <div
                    key={bey.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 ${
                      ordudaMi
                        ? 'border-[#2f6b4f] bg-[#dfeee6]/90'
                        : 'border-[#d4c4a8] bg-[#efe6d2]/85'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#cbbba0] bg-[#f7f1e3] text-[#334155]">
                        <Shield className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <div className="baslik-yazi text-sm font-bold text-[#2b2118]">
                          {bey.ad}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-[#5c4632] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Swords className="h-3 w-3" />
                            {bey.askerSayisi} Asker
                          </span>
                          <span>•</span>
                          <span>
                            {bey.birlikler?.piyade || 0}P / {bey.birlikler?.okcu || 0}O /{' '}
                            {bey.birlikler?.suvari || 0}S
                          </span>
                        </div>
                      </div>
                    </div>

                    {ordudaMi ? (
                      <span className="rounded-full border border-[#1e4835] bg-[#2f6b4f] px-3 py-1 text-[11px] font-bold text-[#fff9eb]">
                        Orduda ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!cagirabilirMi}
                        onClick={() => derebeyiCagir(bey.id)}
                        className={`rounded-md border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                          cagirabilirMi
                            ? 'cursor-pointer border-[#4338ca] bg-[#4f46e5] text-white hover:bg-[#4338ca]'
                            : 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7a644b]'
                        }`}
                      >
                        Sancağa Çağır ({DEREBEYI_CAGIRMA_NUFUZ} Nüfuz)
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
