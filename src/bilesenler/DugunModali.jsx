import React from 'react';
import {
  Coins,
  Crown,
  Heart,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Swords,
} from 'lucide-react';
import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import { HANEDAN_TICARET_ALTIN, TAKVIYE_BEKLEME_GUN } from '../veri/kralKisilikleri.js';

export default function DugunModali({ dugunBilgisi, devamEt }) {
  if (!dugunBilgisi) return null;

  const oyuncuKrallik = KRALLIK_HARITASI[dugunBilgisi.oyuncuKrallikId];
  const esKrallik = KRALLIK_HARITASI[dugunBilgisi.esKrallikId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b2118]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Kraliyet Düğünü"
    >
      <div className="parsomen-panel w-full max-w-xl overflow-hidden rounded-xl border-2 border-[#d99b26] shadow-2xl">
        <div className="h-2.5 w-full bg-gradient-to-r from-[#8f1d1d] via-[#d99b26] to-[#8f1d1d]" />

        <div className="p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#d99b26] bg-[#fef3c7] text-[#b45309] shadow-inner">
            <Crown className="h-7 w-7" />
          </div>

          <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] text-[#92400e] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Kraliyet Düğünü</span>
            <Sparkles className="h-3.5 w-3.5" />
          </div>

          <h2 className="baslik-yazi mt-1 text-2xl font-bold text-[#2b2118]">
            Hanedanlar Birleşti!
          </h2>

          {/* İki Krallık / Hükümdar Bağlantısı */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-lg border border-[#d99b26]/60 bg-[#fef8e6] px-4 py-3">
            <div className="flex items-center gap-2">
              <span
                className="h-4 w-4 rounded-full border border-[#2b2118]/30"
                style={{ backgroundColor: oyuncuKrallik?.renk || '#1f4e78' }}
              />
              <div className="text-right">
                <div className="baslik-yazi text-sm font-bold text-[#2b2118]">
                  {dugunBilgisi.oyuncuHukumdarAdi || dugunBilgisi.oyuncuKrallikAdi}
                </div>
                <div className="text-[10.5px] font-medium text-[#6b5842]">
                  {dugunBilgisi.oyuncuKrallikAdi}
                </div>
              </div>
            </div>

            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d99b26] bg-[#fee2e2] text-[#991b1b]">
              <Heart className="h-4 w-4 fill-current" />
            </div>

            <div className="flex items-center gap-2">
              <span
                className="h-4 w-4 rounded-full border border-[#2b2118]/30"
                style={{ backgroundColor: esKrallik?.renk || '#b57c1e' }}
              />
              <div className="text-left">
                <div className="baslik-yazi text-sm font-bold text-[#2b2118]">
                  {dugunBilgisi.esAdi}
                </div>
                <div className="text-[10.5px] font-medium text-[#6b5842]">
                  {esKrallik?.ad}
                </div>
              </div>
            </div>
          </div>

          {/* Kazanılan Bonuslar */}
          <div className="mt-4 grid grid-cols-1 gap-2 text-left sm:grid-cols-2">
            <div className="flex items-start gap-2 rounded-lg border border-[#d99b26]/50 bg-[#fffaf0] p-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#b45309]" />
              <div>
                <div className="text-xs font-bold text-[#78480a]">Hanedan İttifakı</div>
                <div className="text-[10.5px] text-[#5c4632]">
                  İlişki +100 olur; saldırmaz ve koalisyonlara katılmaz.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#2f6b4f]/40 bg-[#f0f7f3] p-2.5">
              <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#2f6b4f]" />
              <div>
                <div className="text-xs font-bold text-[#1e4835]">Düğün & Çeyiz</div>
                <div className="text-[10.5px] text-[#3b5246]">
                  Tüm yerleşim sadakati ve ordu morali <strong>+%15</strong> arttı.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#d4a84f]/60 bg-[#fdf4df] p-2.5">
              <Coins className="mt-0.5 h-4 w-4 shrink-0 text-[#a8741a]" />
              <div>
                <div className="text-xs font-bold text-[#78480a]">Ortak Hazine</div>
                <div className="text-[10.5px] text-[#5c4632]">
                  Her gün <strong>+{HANEDAN_TICARET_ALTIN} Altın</strong> Hanedan Ticareti.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-[#1f4e78]/40 bg-[#eef4fa] p-2.5">
              <Swords className="mt-0.5 h-4 w-4 shrink-0 text-[#1f4e78]" />
              <div>
                <div className="text-xs font-bold text-[#163756]">Takviye Ordu</div>
                <div className="text-[10.5px] text-[#384b5c]">
                  {TAKVIYE_BEKLEME_GUN} günde bir ücretsiz 10 Piyade, 5 Okçu, 5 Süvari.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#6b5842]">
            <ScrollText className="h-3.5 w-3.5" />
            <span>Bu kutlu birlik Diyar Kroniği defterine işlendi.</span>
          </div>

          <button
            type="button"
            onClick={devamEt}
            className="balmumu-buton mt-5 cursor-pointer rounded-full px-7 py-2.5 text-sm font-bold tracking-wide"
          >
            Kutlu Olsun — Devam Et
          </button>
        </div>

        <div className="h-1.5 w-full bg-gradient-to-r from-[#8f1d1d] via-[#d99b26] to-[#8f1d1d]" />
      </div>
    </div>
  );
}
