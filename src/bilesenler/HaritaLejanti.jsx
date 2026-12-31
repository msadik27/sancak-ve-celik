import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Crown } from 'lucide-react';
import {
  KARA_ORDU_KRALLIK_ID,
  KARA_ORDU_TANIMI,
  KRALLIK_TANIMLARI,
  OYUNCU_KRALLIK_ID,
} from '../sabitler/krallikVerileri.js';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import { KRAL_KISILIKLERI } from '../veri/kralKisilikleri.js';

export default function HaritaLejanti({
  harita,
  oyuncuKrallikAdi,
  oyuncuHukumdar,
  yikilanKralliklar,
  kralligaOdaklan,
}) {
  const [acikMi, setAcikMi] = useState(true);

  if (!harita?.yerlesimler) return null;

  const satirlar = KRALLIK_TANIMLARI.filter(
    (k) => !yikilanKralliklar?.[k.id]
  )
    .map((k) => {
      const toprakSayisi = harita.yerlesimler.filter(
        (y) => y.krallikId === k.id
      ).length;
      const kralAdi =
        k.id === OYUNCU_KRALLIK_ID
          ? oyuncuHukumdar?.tamAd || 'Kral Mehmet'
          : KRAL_KISILIKLERI[k.id]?.hukumdarAdi || k.ad;
      return {
        id: k.id,
        ad: k.id === OYUNCU_KRALLIK_ID ? oyuncuKrallikAdi || k.ad : k.ad,
        renk: k.renk,
        kralAdi,
        toprakSayisi,
      };
    })
    .filter((s) => s.toprakSayisi > 0);

  const karaToprakSayisi = harita.yerlesimler.filter(
    (y) => y.krallikId === KARA_ORDU_KRALLIK_ID
  ).length;
  if (karaToprakSayisi > 0) {
    satirlar.unshift({
      id: KARA_ORDU_KRALLIK_ID,
      ad: KARA_ORDU_TANIMI.ad,
      renk: '#dc2626',
      kralAdi: 'Kara Han (İstilacı)',
      toprakSayisi: karaToprakSayisi,
    });
  }

  return (
    <aside
      className="parsomen-panel fixed right-4 bottom-4 z-15 w-60 overflow-hidden rounded-lg border text-[#2b2118] shadow-lg"
      aria-label="Krallıklar Harita Lejantı"
    >
      <button
        type="button"
        onClick={() => setAcikMi((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 bg-[#efe5cf]/90 px-3 py-2 text-left text-xs font-bold text-[#2b2118] transition-colors hover:bg-[#e5d6b8]"
      >
        <span className="flex items-center gap-1.5">
          <Crown className="h-3.5 w-3.5 text-[#a8741a]" />
          <span>Krallıklar</span>
        </span>
        {acikMi ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#5c4632]" />
        ) : (
          <ChevronUp className="h-3.5 w-3.5 text-[#5c4632]" />
        )}
      </button>

      {acikMi && (
        <div className="divide-y divide-[#d8cab0]/70 px-1.5 py-1">
          {satirlar.map((satir) => (
            <button
              key={satir.id}
              type="button"
              onClick={() => kralligaOdaklan(satir.id)}
              title={`${satir.ad} başkentine odaklan`}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-1.5 text-left transition-colors hover:bg-[#efe6d2]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <KrallikArmasi krallikId={satir.id} boyut={20} />
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: satir.renk }}
                    />
                    <span className="truncate text-[11px] font-bold text-[#2b2118]">
                      {satir.ad}
                    </span>
                  </div>
                  <div className="truncate text-[9.5px] text-[#5c4632]">
                    {satir.kralAdi}
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded bg-[#e8dcc4] px-1.5 py-0.5 text-[10px] font-bold text-[#4a3a2a] tabular-nums">
                {satir.toprakSayisi} Toprak
              </span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
