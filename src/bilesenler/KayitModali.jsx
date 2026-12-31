import React, { useEffect, useState } from 'react';
import {
  Clock,
  Coins,
  FolderOpen,
  Home,
  MapPin,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { kayitYuvalariniListele } from '../servisler/kayitServisi.js';

export default function KayitModali({
  acikMi,
  oyunIcindeMi,
  kapat,
  kaydet,
  yukle,
  sil,
  yeniHaritaUret,
  girisEkraninaDon,
}) {
  const [yuvalar, setYuvalar] = useState([]);
  const [mesaj, setMesaj] = useState('');

  useEffect(() => {
    if (acikMi) {
      setYuvalar(kayitYuvalariniListele());
      setMesaj('');
    }
  }, [acikMi]);

  useEffect(() => {
    if (!acikMi) return undefined;
    function tusDinle(e) {
      if (e.key === 'Escape') kapat();
    }
    window.addEventListener('keydown', tusDinle);
    return () => window.removeEventListener('keydown', tusDinle);
  }, [acikMi, kapat]);

  if (!acikMi) return null;

  function kaydetIslemi(yuvaId, baslik) {
    const basarili = kaydet(yuvaId);
    setYuvalar(kayitYuvalariniListele());
    setMesaj(
      basarili
        ? `${baslik} başarıyla kaydedildi.`
        : 'Kayıt sırasında bir sorun oluştu.'
    );
  }

  function silIslemi(yuvaId, baslik) {
    sil(yuvaId);
    setYuvalar(kayitYuvalariniListele());
    setMesaj(`${baslik} silindi.`);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b2118]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) kapat();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Kayıt ve Menü"
    >
      <div className="parsomen-panel w-full max-w-2xl overflow-hidden rounded-xl border text-[#2b2118] shadow-2xl">
        <div className="h-2 w-full bg-[#3b2e22]" />

        <div className="flex items-center justify-between border-b border-[#d4c4a8] bg-[#f1e7d2] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#9c8462] bg-[#efe5cf] text-[#5c4632]">
              <Save className="h-5 w-5" />
            </div>
            <div>
              <h2 className="baslik-yazi text-xl font-bold leading-tight text-[#2b2118]">
                {oyunIcindeMi ? 'Kayıt ve Menü' : 'Kayıtlı Oyunlar'}
              </h2>
              <div className="text-[11px] font-medium text-[#6b5842]">
                3 manuel kayıt yuvası ve 1 otomatik kayıt (her 7 günde bir ve savaş sonrası)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={kapat}
            aria-label="Kayıt ekranını kapat"
            className="cursor-pointer rounded-md p-1.5 text-[#6b5842] hover:bg-[#e5d9c2] hover:text-[#2b2118]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 bg-[#f7f1e3] p-5">
          {yuvalar.map((yuva) => {
            const ozet = yuva.ozet;
            return (
              <div
                key={yuva.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 ${
                  yuva.otomatikMi
                    ? 'border-[#d4a84f]/75 bg-[#fdf5e2]'
                    : 'border-[#d4c4a8] bg-[#efe6d2]/85'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="baslik-yazi text-sm font-bold text-[#2b2118]">
                      {yuva.baslik}
                    </span>
                    {yuva.otomatikMi && (
                      <span className="rounded bg-[#f2dfa8] px-1.5 py-0.5 text-[10px] font-bold text-[#6b440a]">
                        Otomatik
                      </span>
                    )}
                    {ozet && (
                      <span className="text-xs font-bold text-[#1f4e78]">
                        {ozet.krallikAdi}
                      </span>
                    )}
                  </div>

                  {ozet ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#4a3a2a] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#7a644b]" />
                        {ozet.oyunTarihi}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#5c4632]" />
                        {ozet.yerlesimSayisi} Yerleşim
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Coins className="h-3 w-3 text-[#a8741a]" />
                        {ozet.altin.toLocaleString('tr-TR')} Altın
                      </span>
                      <span className="text-[10.5px] text-[#7a644b]">
                        Kayıt: {ozet.kayitZamaniMetni}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1 text-xs text-[#7a644b]">
                      Boş Kayıt Yuvası
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!oyunIcindeMi}
                    onClick={() => kaydetIslemi(yuva.id, yuva.baslik)}
                    className={`flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      oyunIcindeMi
                        ? 'cursor-pointer border-[#6e4b12] bg-[#b57c1e] text-[#fff9eb] hover:bg-[#9c6916]'
                        : 'cursor-not-allowed border-[#cbbba0] bg-[#e2d7c2] text-[#8d7d67]'
                    }`}
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Kaydet</span>
                  </button>

                  <button
                    type="button"
                    disabled={!yuva.doluMu}
                    onClick={() => {
                      if (yuva.doluMu) yukle(yuva.id);
                    }}
                    className={`flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      yuva.doluMu
                        ? 'cursor-pointer border-[#163756] bg-[#1f4e78] text-[#fff9eb] hover:bg-[#194063]'
                        : 'cursor-not-allowed border-[#cbbba0] bg-[#e2d7c2] text-[#8d7d67]'
                    }`}
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Yükle</span>
                  </button>

                  <button
                    type="button"
                    disabled={!yuva.doluMu}
                    onClick={() => {
                      if (yuva.doluMu) silIslemi(yuva.id, yuva.baslik);
                    }}
                    aria-label={`${yuva.baslik} kaydını sil`}
                    className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-semibold transition-colors ${
                      yuva.doluMu
                        ? 'cursor-pointer border-[#b91c1c]/40 bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca]'
                        : 'cursor-not-allowed border-[#cbbba0] bg-[#e2d7c2] text-[#8d7d67]'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Sil</span>
                  </button>
                </div>
              </div>
            );
          })}

          {mesaj && (
            <div className="rounded-md border border-[#2f6b4f]/35 bg-[#dfeee6] px-3 py-1.5 text-xs font-semibold text-[#1e4835]">
              {mesaj}
            </div>
          )}

          {oyunIcindeMi && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4c4a8] pt-3">
              <button
                type="button"
                onClick={girisEkraninaDon}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#9c8462] bg-[#efe5cf] px-3 py-1.5 text-xs font-bold text-[#2b2118] hover:bg-[#e5d6b8]"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Giriş Ekranına Dön</span>
              </button>

              <button
                type="button"
                onClick={yeniHaritaUret}
                className="flex cursor-pointer items-center gap-1.5 rounded-md border border-[#9c8462] bg-[#efe5cf] px-3 py-1.5 text-xs font-bold text-[#2b2118] hover:bg-[#e5d6b8]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Yeni Harita Üret</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
