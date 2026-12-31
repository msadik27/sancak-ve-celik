import React, { useEffect } from 'react';
import {
  BookOpen,
  Castle,
  Crown,
  Heart,
  Loader2,
  ScrollText,
  Swords,
  X,
} from 'lucide-react';

function kategoriIkonu(kategori) {
  if (kategori === 'evlilik') return Heart;
  if (kategori === 'kusatma_zafer') return Castle;
  if (kategori === 'savas_zafer' || kategori === 'savas_yenilgi' || kategori === 'geri_cekilme') {
    return Swords;
  }
  if (kategori === 'ittifak' || kategori === 'pakt' || kategori === 'baris' || kategori === 'savas_ilani') {
    return Crown;
  }
  return ScrollText;
}

function kategoriRengi(kategori) {
  if (kategori === 'evlilik') return '#b45309';
  if (kategori === 'kusatma_zafer' || kategori === 'ittifak') return '#2f6b4f';
  if (kategori === 'savas_zafer') return '#1f4e78';
  if (kategori === 'savas_ilani' || kategori === 'savas_yenilgi') return '#9e2a2b';
  if (kategori === 'pakt' || kategori === 'baris' || kategori === 'geri_cekilme') {
    return '#b57c1e';
  }
  return '#5c4632';
}

export default function DiyarKronigiModali({ acikMi, kayitlar, kapat }) {
  useEffect(() => {
    if (!acikMi) return undefined;
    function tusDinle(e) {
      if (e.key === 'Escape') kapat();
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [acikMi, kapat]);

  if (!acikMi) return null;

  return (
    <div
      className="fixed inset-x-0 top-[54px] bottom-0 z-30 flex items-center justify-center bg-[#2b2118]/40 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Diyar Kroniği"
    >
      <div className="parsomen-panel flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        <div className="h-2 w-full shrink-0 bg-[#5c4632]" />

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#d4c4a8] bg-[#f1e7d2] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#9c8462] bg-[#efe5cf] text-[#5c4632]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="baslik-yazi text-xl font-bold leading-tight text-[#2b2118]">
                Diyar Kroniği
              </h2>
              <div className="text-[11px] font-medium text-[#6b5842]">
                Büyük savaşlar, fetihler ve antlaşmaların vakayiname defteri ({kayitlar.length}{' '}
                kayıt)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={kapat}
            aria-label="Diyar Kroniğini kapat"
            className="cursor-pointer rounded-md p-1.5 text-[#6b5842] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#f9f4e7] p-5">
          <div className="space-y-4">
            {kayitlar.map((kayit, indeks) => {
              const Ikon = kategoriIkonu(kayit.kategori);
              const renk = kategoriRengi(kayit.kategori);

              return (
                <article
                  key={kayit.id}
                  className="rounded-lg border border-[#d4c4a8] bg-[#fdfaf2] p-4 shadow-sm"
                  style={{ borderLeftWidth: '4px', borderLeftColor: renk }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5d9c2] pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#fffdf7]"
                        style={{ backgroundColor: renk }}
                      >
                        <Ikon className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="baslik-yazi text-base font-bold text-[#2b2118]">
                          {kayit.baslik}
                        </h3>
                        <div className="text-[11px] font-semibold text-[#7a644b]">
                          {kayit.tarih}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      <span className="rounded bg-[#ede4cf] px-2 py-0.5 text-[#5c4632] tabular-nums">
                        Kayıt #{indeks + 1}
                      </span>
                      {kayit.yukleniyorMu ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#fdf4df] px-2 py-0.5 text-[#825711]">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Kaleme alınıyor
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-[#e6dfd1] px-2 py-0.5 text-[#5c4632]">
                          <ScrollText className="h-3 w-3" />
                          Vakayiname Kaydı
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="baslik-yazi mt-3 text-sm leading-relaxed text-[#2b2118]">
                    {kayit.yukleniyorMu
                      ? 'Vakayinameci olayı parşömene işliyor...'
                      : kayit.metin}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
