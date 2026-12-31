import React from 'react';
import { Crosshair, Flag } from 'lucide-react';

export default function KontrolIpucu({
  yakinlastirmaYuzdesi,
  orduKomutModu,
  orduBirlikleri,
  ordumaOdaklan,
}) {
  return (
    <div className="fixed bottom-4 left-4 z-10 flex flex-col gap-2">
      {orduKomutModu && (
        <div className="flex items-center gap-2 rounded-md border border-[#b57c1e] bg-[#fdf3dc]/95 px-3 py-1.5 text-xs font-semibold text-[#6b440a] shadow-md">
          <Flag className="h-3.5 w-3.5 text-[#b57c1e]" />
          <span>Ordu seçili: Haritada gitmesini istediğiniz noktaya tıklayın</span>
        </div>
      )}

      <div className="parsomen-panel flex flex-wrap items-center gap-2.5 rounded-lg border px-3 py-2 text-xs text-[#4a3a2a]">
        <button
          type="button"
          onClick={(e) => {
            ordumaOdaklan();
            e.currentTarget.blur();
          }}
          className="flex cursor-pointer items-center gap-1.5 rounded border border-[#9c8462] bg-[#efe5cf] px-2.5 py-1 font-semibold text-[#2b2118] transition-colors hover:bg-[#e5d6b8]"
        >
          <Crosshair className="h-3.5 w-3.5 text-[#1f4e78]" />
          <span>Orduma Odaklan</span>
        </button>

        {orduBirlikleri && (
          <span className="rounded bg-[#dce7f2] px-2 py-0.5 text-[11px] font-semibold text-[#163756] tabular-nums">
            Piyade: {orduBirlikleri.piyade || 0} • Okçu: {orduBirlikleri.okcu || 0} • Süvari:{' '}
            {orduBirlikleri.suvari || 0}
          </span>
        )}

        <span className="rounded bg-[#e8dcc4] px-2 py-0.5 font-semibold text-[#2b2118] tabular-nums">
          %{yakinlastirmaYuzdesi}
        </span>

        <span className="hidden text-[11px] text-[#6b5842] xl:inline">
          Sürükle / WASD: Gezin • Tekerlek: Yakınlaştır • Çift Tık: Git & Başlat • Sağ Tık: Ordu Gönder • Space: Duraklat
        </span>
      </div>
    </div>
  );
}
