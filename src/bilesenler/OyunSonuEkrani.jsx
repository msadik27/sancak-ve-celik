import React from 'react';
import {
  BookOpen,
  Calendar,
  Castle,
  Crown,
  Map as MapIcon,
  RefreshCw,
  ShieldAlert,
  Swords,
  Users,
} from 'lucide-react';
import { tarihMetniOlustur } from '../sabitler/krallikVerileri.js';

export default function OyunSonuEkrani({
  sonucTuru, // 'zafer' | 'yenilgi'
  krallikAdi,
  toplamGun,
  istatistikler,
  kronikKayitlari,
  yeniHaritadaBasla,
  haritayiIncele,
}) {
  if (!sonucTuru) return null;

  const zaferMi = sonucTuru === 'zafer';
  const anaRenk = zaferMi ? '#2f6b4f' : '#9e2a2b';
  const sonKayitlar = (kronikKayitlari || []).slice(-5).reverse();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b2118]/55 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={zaferMi ? 'Sefer Zaferi' : 'Sefer Yenilgisi'}
    >
      <div className="parsomen-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
        <div className="h-3 w-full shrink-0" style={{ backgroundColor: anaRenk }} />

        <div className="overflow-y-auto p-6">
          <div className="flex flex-col items-center text-center">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-md"
              style={{
                backgroundColor: zaferMi ? '#dfeee6' : '#fee2e2',
                borderColor: zaferMi ? '#d9b45b' : '#b91c1c',
                color: anaRenk,
              }}
            >
              {zaferMi ? (
                <Crown className="h-8 w-8" />
              ) : (
                <ShieldAlert className="h-8 w-8" />
              )}
            </div>

            <div className="mt-2.5 text-[11px] font-bold tracking-[0.18em] text-[#7a644b] uppercase">
              {krallikAdi}
            </div>
            <h2 className="baslik-yazi mt-0.5 text-2xl font-bold text-[#2b2118] sm:text-3xl">
              {zaferMi
                ? 'Diyarın Tek Hükümdarı — ZAFER'
                : 'Sancağın Düştü — YENİLGİ'}
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#5c4632]">
              {zaferMi
                ? 'Bütün başkentleri ve diyarın büyük bölümünü sancağın altında birleştirdin. Adın vakayinamelerde ebediyen yaşayacak!'
                : 'Son kalen düştü ve ordun dağıldı. Ancak her düşüş, yeni bir seferin başlangıcıdır.'}
            </p>
          </div>

          {/* Sefer İstatistikleri */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2] p-3 text-center">
              <Calendar className="mx-auto h-4 w-4 text-[#7a644b]" />
              <div className="mt-1 text-base font-bold text-[#2b2118] tabular-nums">
                {toplamGun} Gün
              </div>
              <div className="text-[10px] text-[#6b5842]">
                {tarihMetniOlustur(toplamGun)}
              </div>
            </div>

            <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2] p-3 text-center">
              <Swords className="mx-auto h-4 w-4 text-[#1f4e78]" />
              <div className="mt-1 text-base font-bold text-[#2b2118] tabular-nums">
                {istatistikler.kazanilanSavas} / {istatistikler.kaybedilenSavas}
              </div>
              <div className="text-[10px] text-[#6b5842]">Zafer / Kayıp</div>
            </div>

            <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2] p-3 text-center">
              <Castle className="mx-auto h-4 w-4 text-[#b57c1e]" />
              <div className="mt-1 text-base font-bold text-[#2b2118] tabular-nums">
                {istatistikler.eleGecirilenKale} Kale
              </div>
              <div className="text-[10px] text-[#6b5842]">
                ({istatistikler.eleGecirilenYerlesim} Yerleşim)
              </div>
            </div>

            <div className="rounded-lg border border-[#d4c4a8] bg-[#efe6d2] p-3 text-center">
              <Users className="mx-auto h-4 w-4 text-[#2f6b4f]" />
              <div className="mt-1 text-base font-bold text-[#2b2118] tabular-nums">
                {istatistikler.yetistirilenAsker}
              </div>
              <div className="text-[10px] text-[#6b5842]">Yetiştirilen Asker</div>
            </div>
          </div>

          {/* Tarihten Satırlar */}
          <div className="mt-5 rounded-lg border border-[#d4c4a8] bg-[#fbf7ee] p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-[#2b2118]">
              <BookOpen className="h-4 w-4 text-[#5c4632]" />
              <span>Tarihten Satırlar</span>
            </div>
            <div className="space-y-2.5">
              {sonKayitlar.map((k) => (
                <div
                  key={k.id}
                  className="border-l-2 border-[#b57c1e] pl-3 text-xs leading-relaxed"
                >
                  <div className="font-bold text-[#2b2118]">
                    {k.baslik}{' '}
                    <span className="font-normal text-[#7a644b]">({k.tarih})</span>
                  </div>
                  <p className="baslik-yazi text-[#4a3a2a]">{k.metin}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Butonlar */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={haritayiIncele}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#9c8462] bg-[#efe5cf] px-4 py-2.5 text-xs font-bold text-[#2b2118] hover:bg-[#e5d6b8]"
            >
              <MapIcon className="h-4 w-4 text-[#5c4632]" />
              <span>Haritayı İncele</span>
            </button>

            <button
              type="button"
              onClick={yeniHaritadaBasla}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#163756] bg-[#1f4e78] px-5 py-2.5 text-xs font-bold text-[#fff9eb] shadow-sm hover:bg-[#194063]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Yeni Haritada Başla</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
