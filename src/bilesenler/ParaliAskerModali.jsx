import React, { useEffect, useState } from 'react';
import { Coins, Shield, Swords, Tent, X } from 'lucide-react';
import { BIRLIK_TANIMLARI } from '../veri/birlikVerileri.js';

export default function ParaliAskerModali({
  kamp,
  kaynaklar,
  orduYakinMi,
  kirala,
  orduyuKampaGonder,
  kapat,
}) {
  const [adet, setAdet] = useState(1);

  useEffect(() => {
    setAdet(1);
  }, [kamp?.id]);

  useEffect(() => {
    if (!kamp) return undefined;
    function tusDinle(e) {
      if (e.key === 'Escape') kapat();
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [kamp, kapat]);

  if (!kamp) return null;

  const tanim = BIRLIK_TANIMLARI[kamp.birlikTuru];
  if (!tanim) return null;

  const maksAlinabilir = Math.max(
    0,
    Math.min(
      kamp.stok || 0,
      Math.floor((kaynaklar?.altin || 0) / tanim.altinMaliyeti)
    )
  );
  const guvenliAdet = Math.max(1, Math.min(Math.max(1, maksAlinabilir), adet));
  const toplamMaliyet = guvenliAdet * tanim.altinMaliyeti;
  const kiralanabilirMi =
    orduYakinMi && (kamp.stok || 0) >= 1 && (kaynaklar?.altin || 0) >= toplamMaliyet;

  return (
    <div
      className="fixed inset-0 z-35 flex items-center justify-center bg-[#2b2118]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${kamp.ad} Paralı Asker Kampı`}
    >
      <div className="parsomen-panel w-full max-w-md overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        <div
          className="h-2.5 w-full"
          style={{ backgroundColor: kamp.renk || '#b57c1e' }}
        />

        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg border text-white"
                style={{
                  backgroundColor: kamp.renk || '#b57c1e',
                  borderColor: 'rgba(43,33,24,0.35)',
                }}
              >
                <Tent className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-[0.12em] text-[#7a644b] uppercase">
                  Paralı Asker Kampı
                </div>
                <h2 className="baslik-yazi text-xl font-bold leading-tight">
                  {kamp.ad}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={kapat}
              className="cursor-pointer rounded p-1 text-[#6b5842] hover:bg-[#e5d9c2]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Özel Birlik Kartı */}
          <div className="mt-4 rounded-lg border border-[#d4c4a8] bg-[#efe6d2] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="baslik-yazi text-base font-bold">{tanim.ad}</span>
              <span className="rounded bg-[#e2d6bf] px-2 py-0.5 text-[11px] font-bold text-[#3b2e22] tabular-nums">
                Stok: {kamp.stok} / {kamp.maksStok}
              </span>
            </div>
            <div className="mt-0.5 text-[10.5px] font-semibold text-[#6b5842]">
              {tanim.rol}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#4a3a2a]">
              {tanim.aciklama}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded border border-[#d8cab0] bg-[#f7f1e3] p-2 text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#6b5842]">Saldırı:</span>
                <strong>{tanim.istatistikler.saldiri}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b5842]">Savunma:</span>
                <strong>{tanim.istatistikler.savunma}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b5842]">Can:</span>
                <strong>{tanim.istatistikler.can}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b5842]">Hız / Menzil:</span>
                <strong>
                  {tanim.istatistikler.hiz} / {tanim.istatistikler.menzil}
                </strong>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#5c4632] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Coins className="h-3.5 w-3.5 text-[#a8741a]" />
                {tanim.altinMaliyeti} Altın / asker
              </span>
              <span className="inline-flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-[#475569]" />
                Bakım: {tanim.gunlukAltinBakimi.toFixed(2)}A /{' '}
                {tanim.gunlukErzakTuketimi.toFixed(2)}E
              </span>
            </div>
          </div>

          {!orduYakinMi ? (
            <div className="mt-4 space-y-2">
              <div className="rounded-md border border-[#d4a84f] bg-[#fdf4df] px-3 py-2 text-xs font-semibold text-[#6b440a]">
                Kiralama için ana ordunuzu bu kampın yakınına getirmelisiniz.
              </div>
              <button
                type="button"
                onClick={() => orduyuKampaGonder(kamp)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#163756] bg-[#1f4e78] px-4 py-2 text-xs font-bold text-[#fff9eb] hover:bg-[#194063]"
              >
                <Swords className="h-4 w-4" />
                <span>Ordumu Kampa Gönder</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#4a3a2a]">Kiralanacak Adet:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdet((a) => Math.max(1, a - 1))}
                    className="cursor-pointer rounded border border-[#cbbba0] bg-[#efe5cf] px-2.5 py-1 font-bold hover:bg-[#e5d6b8]"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold tabular-nums">
                    {guvenliAdet}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAdet((a) => Math.min(Math.max(1, maksAlinabilir), a + 1))
                    }
                    className="cursor-pointer rounded border border-[#cbbba0] bg-[#efe5cf] px-2.5 py-1 font-bold hover:bg-[#e5d6b8]"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!kiralanabilirMi}
                onClick={() => kirala(kamp.id, guvenliAdet)}
                className={`flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition-colors ${
                  kiralanabilirMi
                    ? 'balmumu-buton cursor-pointer'
                    : 'cursor-not-allowed border-[#cbbba0] bg-[#dfd4be] text-[#7a644b]'
                }`}
              >
                <Coins className="h-4 w-4" />
                <span>
                  {kamp.stok <= 0
                    ? 'Stok Tükendi (Yenilenmeyi Bekleyin)'
                    : `Anında Kirala (${toplamMaliyet} Altın)`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
