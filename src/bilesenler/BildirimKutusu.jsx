import React from 'react';
import { AlertTriangle, Hammer, ShieldCheck, X } from 'lucide-react';

export default function BildirimKutusu({ bildirimler, kapat }) {
  if (!bildirimler || bildirimler.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-40 flex w-full max-w-xs flex-col gap-2 sm:max-w-sm"
      aria-live="polite"
    >
      {bildirimler.map((bildirim) => {
        const insaatMi = bildirim.tur === 'insaat';
        const uyariMi = bildirim.tur === 'uyari';
        const kenarRengi = uyariMi ? '#b91c1c' : insaatMi ? '#b57c1e' : '#1f4e78';
        const ikonArka = uyariMi ? '#fee2e2' : insaatMi ? '#f9eed7' : '#dce7f2';
        const ikonRenk = uyariMi ? '#991b1b' : insaatMi ? '#825711' : '#1f4e78';
        return (
          <div
            key={bildirim.id}
            className="parsomen-panel pointer-events-auto flex items-start gap-2.5 rounded-lg border px-3 py-2.5 shadow-lg"
            style={{
              borderLeftWidth: '4px',
              borderLeftColor: kenarRengi,
            }}
          >
            <div
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
              style={{
                backgroundColor: ikonArka,
                color: ikonRenk,
              }}
            >
              {uyariMi ? (
                <AlertTriangle className="h-4 w-4" />
              ) : insaatMi ? (
                <Hammer className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#2b2118]">
                {bildirim.baslik}
              </div>
              <div className="mt-0.5 text-xs leading-snug text-[#4a3a2a]">
                {bildirim.mesaj}
              </div>
            </div>

            <button
              type="button"
              onClick={() => kapat(bildirim.id)}
              aria-label="Bildirimi kapat"
              className="cursor-pointer rounded p-0.5 text-[#7a644b] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
