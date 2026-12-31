import React from 'react';
import {
  Castle,
  Coins,
  Flag,
  ScrollText,
  Star,
  Trophy,
  Wheat,
} from 'lucide-react';
import { KRALLIK_HARITASI } from '../sabitler/krallikVerileri.js';
import { BIRLIK_SEVIYE_ADLARI, BIRLIK_TANIMLARI } from '../veri/birlikVerileri.js';

function KayipSatiri({ ad, baslangic, kayip, kalan }) {
  return (
    <div className="flex items-center justify-between text-xs tabular-nums">
      <span className="font-medium text-[#4a3a2a]">{ad}</span>
      <div className="flex items-center gap-2">
        <span className="text-[#6b5842]">{baslangic}</span>
        <span className="font-bold text-[#9e2a2b]">-{kayip}</span>
        <span className="font-bold text-[#2b2118]">→ {kalan}</span>
      </div>
    </div>
  );
}

export default function SavasSonucModali({ karsilasma, sonuc, haritayaDon }) {
  if (!karsilasma || !sonuc) return null;

  const oyuncuKrallik = KRALLIK_HARITASI[karsilasma.oyuncuKrallikId];
  const dusmanKrallik = KRALLIK_HARITASI[karsilasma.dusmanKrallikId];

  const zaferMi = sonuc.kazanan === 'oyuncu';
  const cekilmeMi = sonuc.kazanan === 'geri_cekildi';

  const baslik = zaferMi
    ? 'Zafer!'
    : cekilmeMi
    ? 'Muharebeden Geri Çekildiniz'
    : 'Bozgun / Yenilgi';

  const seritRengi = zaferMi ? '#2f6b4f' : cekilmeMi ? '#b57c1e' : '#9e2a2b';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b2118]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Savaş Sonucu"
    >
      <div className="parsomen-panel w-full max-w-2xl overflow-hidden rounded-xl border shadow-2xl">
        <div className="h-2.5 w-full" style={{ backgroundColor: seritRengi }} />

        <div className="p-5 sm:p-6">
          <div className="flex flex-col items-center text-center">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full border shadow-inner"
              style={{
                backgroundColor: zaferMi ? '#dfeee6' : cekilmeMi ? '#fdf4df' : '#f6dede',
                borderColor: `${seritRengi}55`,
                color: seritRengi,
              }}
            >
              {zaferMi ? (
                <Trophy className="h-6 w-6" />
              ) : (
                <Flag className="h-6 w-6" />
              )}
            </div>

            <h2 className="baslik-yazi mt-2 text-2xl font-bold text-[#2b2118]">
              {baslik}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#6b5842]">
              {karsilasma.baslik}
            </p>

            {sonuc.eleGecirildiMi && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#2f6b4f]/40 bg-[#dfeee6] px-3 py-1 text-xs font-bold text-[#1e4835]">
                <Castle className="h-3.5 w-3.5" />
                <span>
                  Yerleşim Fethedildi! {karsilasma.yerlesimAdi} artık{' '}
                  {oyuncuKrallik?.ad} sancağı altında.
                </span>
              </div>
            )}
          </div>

          {/* İki sütunlu kayıp tablosu */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: oyuncuKrallik?.acikRenk || '#dce7f2',
                borderColor: `${oyuncuKrallik?.renk || '#1f4e78'}45`,
              }}
            >
              <div className="mb-2 flex items-center justify-between border-b border-[#2b2118]/10 pb-1.5">
                <span className="text-xs font-bold text-[#2b2118]">
                  {oyuncuKrallik?.ad}
                </span>
                <span className="text-[11px] font-bold text-[#9e2a2b] tabular-nums">
                  Toplam Kayıp: -{sonuc.oyuncuKayiplari.toplam}
                </span>
              </div>
              <div className="space-y-1.5">
                <KayipSatiri
                  ad="Piyade"
                  baslangic={sonuc.oyuncuBaslangic.piyade}
                  kayip={sonuc.oyuncuKayiplari.piyade}
                  kalan={sonuc.oyuncuKalan.piyade}
                />
                <KayipSatiri
                  ad="Okçu"
                  baslangic={sonuc.oyuncuBaslangic.okcu}
                  kayip={sonuc.oyuncuKayiplari.okcu}
                  kalan={sonuc.oyuncuKalan.okcu}
                />
                <KayipSatiri
                  ad="Süvari"
                  baslangic={sonuc.oyuncuBaslangic.suvari}
                  kayip={sonuc.oyuncuKayiplari.suvari}
                  kalan={sonuc.oyuncuKalan.suvari}
                />
                {['atliOkcu', 'kuzeyBaltacisi', 'agirSovalye']
                  .filter((t) => (sonuc.oyuncuBaslangic[t] || 0) > 0)
                  .map((t) => (
                    <KayipSatiri
                      key={t}
                      ad={BIRLIK_TANIMLARI[t]?.ad || t}
                      baslangic={sonuc.oyuncuBaslangic[t] || 0}
                      kayip={sonuc.oyuncuKayiplari[t] || 0}
                      kalan={sonuc.oyuncuKalan[t] || 0}
                    />
                  ))}
              </div>
            </div>

            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: dusmanKrallik?.acikRenk || '#f6dede',
                borderColor: `${dusmanKrallik?.renk || '#9e2a2b'}45`,
              }}
            >
              <div className="mb-2 flex items-center justify-between border-b border-[#2b2118]/10 pb-1.5">
                <span className="text-xs font-bold text-[#2b2118]">
                  {dusmanKrallik?.ad}
                </span>
                <span className="text-[11px] font-bold text-[#9e2a2b] tabular-nums">
                  Toplam Kayıp: -{sonuc.dusmanKayiplari.toplam}
                </span>
              </div>
              <div className="space-y-1.5">
                <KayipSatiri
                  ad="Piyade"
                  baslangic={sonuc.dusmanBaslangic.piyade}
                  kayip={sonuc.dusmanKayiplari.piyade}
                  kalan={sonuc.dusmanKalan.piyade}
                />
                <KayipSatiri
                  ad="Okçu"
                  baslangic={sonuc.dusmanBaslangic.okcu}
                  kayip={sonuc.dusmanKayiplari.okcu}
                  kalan={sonuc.dusmanKalan.okcu}
                />
                <KayipSatiri
                  ad="Süvari"
                  baslangic={sonuc.dusmanBaslangic.suvari}
                  kayip={sonuc.dusmanKayiplari.suvari}
                  kalan={sonuc.dusmanKalan.suvari}
                />
                {['atliOkcu', 'kuzeyBaltacisi', 'agirSovalye']
                  .filter((t) => (sonuc.dusmanBaslangic[t] || 0) > 0)
                  .map((t) => (
                    <KayipSatiri
                      key={t}
                      ad={BIRLIK_TANIMLARI[t]?.ad || t}
                      baslangic={sonuc.dusmanBaslangic[t] || 0}
                      kayip={sonuc.dusmanKayiplari[t] || 0}
                      kalan={sonuc.dusmanKalan[t] || 0}
                    />
                  ))}
              </div>
            </div>
          </div>

          {/* Ganimet */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d4c4a8] bg-[#efe6d2] px-4 py-2.5">
            <span className="text-xs font-bold text-[#4a3a2a]">
              Kazanılan Ganimet
            </span>
            <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#2f6b4f]">
                <Coins className="h-4 w-4 text-[#a8741a]" />+{sonuc.ganimet.altin} Altın
              </span>
              <span className="inline-flex items-center gap-1 text-[#2f6b4f]">
                <Wheat className="h-4 w-4 text-[#8c6239]" />+{sonuc.ganimet.erzak} Erzak
              </span>
            </div>
          </div>

          {/* Savaşta Terfi Edenler */}
          <div className="mt-3 rounded-lg border border-[#d4c4a8] bg-[#f5ecda] px-4 py-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#2b2118]">
              <Star className="h-4 w-4 fill-[#d99b26] text-[#92400e]" />
              <span>Savaşta Terfi Edenler</span>
            </div>
            {Array.isArray(sonuc.terfiEdenler) && sonuc.terfiEdenler.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {sonuc.terfiEdenler.map((t, idx) => {
                  const elitMi = t.hedefSeviye === 3;
                  return (
                    <span
                      key={`${t.tur}_${t.kaynakSeviye}_${idx}`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                        elitMi
                          ? 'border-[#b45309] bg-[#fef3c7] text-[#78480a]'
                          : 'border-[#64748b] bg-[#e2e8f0] text-[#1e293b]'
                      }`}
                    >
                      <span>{elitMi ? '★★' : '★'}</span>
                      <span>
                        {t.adet} {BIRLIK_TANIMLARI[t.tur]?.ad || t.tur}:{' '}
                        {BIRLIK_SEVIYE_ADLARI[t.kaynakSeviye]} →{' '}
                        {BIRLIK_SEVIYE_ADLARI[t.hedefSeviye]}
                      </span>
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-[#6b5842]">
                Bu savaşta terfi eden birlik olmadı.
              </p>
            )}
          </div>

          {/* Kronik notu ve dönüş butonu */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#6b5842]">
              <ScrollText className="h-3.5 w-3.5" />
              Bu muharebe Diyar Kroniği kayıtlarına işlendi.
            </span>

            <button
              type="button"
              onClick={haritayaDon}
              className="cursor-pointer rounded-md border border-[#163756] bg-[#1f4e78] px-5 py-2 text-xs font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#194063]"
            >
              Haritaya Dön
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
