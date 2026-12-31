import React, { useEffect } from 'react';
import {
  Check,
  Coins,
  Crown,
  Lock,
  MessageSquare,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  YETENEK_KOLLARI,
  gerekenXpHesapla,
  yetenekAcikMi,
  yetenekAcilabilirMi,
} from '../veri/yetenekVerileri.js';

function kolIkonu(kolId) {
  if (kolId === 'savasci') return Swords;
  if (kolId === 'ekonomist') return Coins;
  return MessageSquare;
}

export default function YetenekAgaciModali({
  acikMi,
  oyuncuHukumdar,
  oyuncuKrallikAdi,
  hukumdarSeviye,
  hukumdarTecrube,
  yetenekPuani,
  acikYetenekler,
  yetenekAc,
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

  const seviye = hukumdarSeviye || 1;
  const tecrube = hukumdarTecrube || 0;
  const gereken = gerekenXpHesapla(seviye);
  const yuzde = Math.min(100, Math.round((tecrube / Math.max(1, gereken)) * 100));

  return (
    <div
      className="fixed inset-x-0 top-[54px] bottom-0 z-30 flex items-center justify-center bg-[#2b2118]/45 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Hükümdar Yetenek Ağacı"
    >
      <div className="parsomen-panel flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        <div className="h-2 w-full bg-[#1f4e78]" />

        {/* Üst Hükümdar Özeti */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4c4a8] bg-[#f1e7d2] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#d99b26] bg-[#fef3c7] text-[#825711] shadow-inner">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <div className="text-[10.5px] font-bold tracking-[0.08em] text-[#7a644b] uppercase">
                {oyuncuKrallikAdi || 'Kuzey Beyliği'} • Seviye {seviye}
              </div>
              <h2 className="baslik-yazi text-xl font-bold leading-tight text-[#2b2118]">
                {oyuncuHukumdar?.tamAd || 'Kral Mehmet'}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-2 w-44 overflow-hidden rounded-full bg-[#dcd0b8]">
                  <div
                    className="h-full rounded-full bg-[#1f4e78] transition-all"
                    style={{ width: `${yuzde}%` }}
                  />
                </div>
                <span className="text-[10.5px] font-semibold text-[#5c4632] tabular-nums">
                  {tecrube} / {gereken} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold tabular-nums ${
                (yetenekPuani || 0) > 0
                  ? 'border-[#b45309] bg-[#fef3c7] text-[#78480a] shadow-sm'
                  : 'border-[#cbbba0] bg-[#e9dec7] text-[#5c4632]'
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#d99b26]" />
              <span>{yetenekPuani || 0} Yetenek Puanı</span>
            </div>
            <button
              type="button"
              onClick={kapat}
              aria-label="Yetenek ağacını kapat"
              className="cursor-pointer rounded-md p-1.5 text-[#6b5842] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 3 Kollu Yetenek Ağacı */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto bg-[#f7f1e3] p-5 md:grid-cols-3">
          {YETENEK_KOLLARI.map((kol) => {
            const KolIkon = kolIkonu(kol.id);
            return (
              <div
                key={kol.id}
                className="flex flex-col rounded-xl border border-[#d4c4a8] bg-[#efe6d2]/80 p-3.5 shadow-sm"
              >
                <div className="mb-3 flex items-center gap-2 border-b border-[#d4c4a8] pb-2.5">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-white"
                    style={{ backgroundColor: kol.renk, borderColor: kol.kenarlik }}
                  >
                    <KolIkon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3
                      className="baslik-yazi text-base font-bold leading-tight"
                      style={{ color: kol.renk }}
                    >
                      {kol.ad}
                    </h3>
                    <div className="text-[10px] font-semibold text-[#6b5842]">
                      {kol.altBaslik}
                    </div>
                  </div>
                </div>

                {/* Dikey bağlantı çizgili 3 kademe */}
                <div className="flex flex-1 flex-col">
                  {kol.yetenekler.map((yetenek, idx) => {
                    const acik = yetenekAcikMi(acikYetenekler, yetenek.id);
                    const acilabilir = yetenekAcilabilirMi(
                      acikYetenekler,
                      yetenek.id,
                      yetenekPuani
                    );

                    return (
                      <div key={yetenek.id} className="flex flex-col items-center">
                        {idx > 0 && (
                          <div
                            className="h-5 w-1 rounded-full"
                            style={{
                              backgroundColor: acik
                                ? kol.renk
                                : acilabilir
                                ? '#d99b26'
                                : '#cbbba0',
                            }}
                          />
                        )}

                        <div
                          className={`w-full rounded-lg border p-3 transition-all ${
                            acik
                              ? 'shadow-sm'
                              : acilabilir
                              ? 'border-[#d99b26] bg-[#fffdf5] shadow-md'
                              : 'border-[#d0c3ad] bg-[#e6dfd1]/70 opacity-70'
                          }`}
                          style={
                            acik
                              ? {
                                  borderColor: kol.renk,
                                  backgroundColor: kol.acikRenk,
                                }
                              : undefined
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[9.5px] font-bold tracking-[0.08em] text-[#7a644b] uppercase">
                                Kademe {yetenek.kademe}
                              </div>
                              <div className="baslik-yazi text-sm font-bold text-[#2b2118]">
                                {yetenek.ad}
                              </div>
                            </div>
                            {acik ? (
                              <span
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                                style={{ backgroundColor: kol.renk }}
                              >
                                <Check className="h-3 w-3" />
                              </span>
                            ) : !acilabilir ? (
                              <Lock className="h-4 w-4 shrink-0 text-[#8c7b65]" />
                            ) : null}
                          </div>

                          <p className="mt-1.5 text-[11px] leading-snug text-[#4a3a2a]">
                            {yetenek.aciklama}
                          </p>

                          {!acik && (
                            <button
                              type="button"
                              disabled={!acilabilir}
                              onClick={() => yetenekAc(yetenek.id)}
                              className={`mt-2.5 w-full rounded-md border py-1.5 text-[11px] font-bold transition-colors ${
                                acilabilir
                                  ? 'cursor-pointer border-[#b45309] bg-[#d99b26] text-[#fffdf7] hover:bg-[#b57c1e]'
                                  : 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7a644b]'
                              }`}
                            >
                              {acilabilir ? 'Aç — 1 Puan' : 'Kilitli'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
