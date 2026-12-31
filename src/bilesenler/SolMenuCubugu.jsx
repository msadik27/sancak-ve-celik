import React, { useState } from 'react';
import {
  BookOpen,
  Crown,
  MessageSquare,
  Save,
  Shield,
  Users,
} from 'lucide-react';
import { BEY_EMIRLERI } from '../veri/kisilikVerileri.js';
import { arayuzTiklamasiCal } from '../servisler/sesMotoru.js';

export default function SolMenuCubugu({
  diplomasiAc,
  okunmamisDiplomasiVarMi,
  orduKurAc,
  birlesikOrduAktifMi,
  nufuzPuani,
  beyEmri,
  beyEmriDegistir,
  beyAskerSayisi,
  kronikAc,
  okunmamisKronikVarMi,
  kayitAc,
  oyunSonuDurumu,
  oyunSonuAc,
}) {
  const [beyMenuAcik, setBeyMenuAcik] = useState(false);

  return (
    <nav
      aria-label="Hızlı Kontrol Menüsü"
      className="parsomen-panel fixed top-1/2 left-3.5 z-25 flex -translate-y-1/2 flex-col gap-1.5 rounded-xl border p-1.5 shadow-xl"
    >
      {/* Diplomasi */}
      <button
        type="button"
        onClick={(e) => {
          setBeyMenuAcik(false);
          diplomasiAc();
          e.currentTarget.blur();
        }}
        title="Diplomasi Masası"
        className="group relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-transparent bg-[#f4ebda]/75 px-2.5 py-2 text-[#2b2118] transition-all hover:border-[#9c8462] hover:bg-[#e6d7bc]"
      >
        <MessageSquare className="h-4 w-4 text-[#1f4e78]" />
        <span className="text-[10px] font-bold leading-none">Diplomasi</span>
        {okunmamisDiplomasiVarMi && (
          <span
            className="absolute top-1 right-1.5 h-2.5 w-2.5 rounded-full border border-[#f7f1e3] bg-[#b91c1c]"
            aria-label="Yeni diplomasi mesajı"
          />
        )}
      </button>

      {/* Ordu Kur */}
      {orduKurAc && (
        <button
          type="button"
          onClick={(e) => {
            setBeyMenuAcik(false);
            orduKurAc();
            e.currentTarget.blur();
          }}
          title={`Ordu Kur ve Derebeylerini Çağır (${nufuzPuani || 0} Nüfuz)`}
          className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border px-2.5 py-2 transition-all ${
            birlesikOrduAktifMi
              ? 'border-[#163756] bg-[#1f4e78] text-[#fff9eb] shadow-sm'
              : 'border-transparent bg-[#f4ebda]/75 text-[#2b2118] hover:border-[#9c8462] hover:bg-[#e6d7bc]'
          }`}
        >
          <Users
            className={`h-4 w-4 ${
              birlesikOrduAktifMi ? 'text-[#f3d27a]' : 'text-[#312e81]'
            }`}
          />
          <span className="text-[10px] font-bold leading-none">Ordu Kur</span>
        </button>
      )}

      {/* Kale Beyi Emri */}
      {beyEmriDegistir && (
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              arayuzTiklamasiCal();
              setBeyMenuAcik((v) => !v);
              e.currentTarget.blur();
            }}
            title={`Kale Beyi Emri (${beyAskerSayisi || 0} asker)`}
            className={`flex w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border px-2.5 py-2 transition-all ${
              beyMenuAcik
                ? 'border-[#5c4632] bg-[#e5d6b8] text-[#2b2118]'
                : 'border-transparent bg-[#f4ebda]/75 text-[#2b2118] hover:border-[#9c8462] hover:bg-[#e6d7bc]'
            }`}
          >
            <Shield className="h-4 w-4 text-[#475569]" />
            <span className="text-[10px] font-bold leading-none">Kale Beyi</span>
          </button>

          {beyMenuAcik && (
            <div className="parsomen-panel absolute top-0 left-full z-40 ml-2.5 w-60 rounded-lg border p-2.5 shadow-2xl">
              <div className="mb-1.5 flex items-center justify-between border-b border-[#d4c4a8] pb-1 text-[11px] font-bold text-[#2b2118]">
                <span>Kale Beyi Emri</span>
                <span className="text-[#5c4632] tabular-nums">
                  {beyAskerSayisi || 0} asker
                </span>
              </div>
              <div className="space-y-1">
                {BEY_EMIRLERI.map((emir) => {
                  const secili = beyEmri === emir.id;
                  return (
                    <button
                      key={emir.id}
                      type="button"
                      onClick={() => {
                        beyEmriDegistir(emir.id);
                        setBeyMenuAcik(false);
                      }}
                      className={`w-full cursor-pointer rounded-md border px-2 py-1.5 text-left transition-colors ${
                        secili
                          ? 'border-[#163756] bg-[#1f4e78] text-[#fff9eb]'
                          : 'border-[#d4c4a8] bg-[#f5ecda] text-[#2b2118] hover:bg-[#e9dec7]'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{emir.ad}</div>
                      <div
                        className={`text-[9.5px] leading-tight ${
                          secili ? 'text-[#dce7f2]' : 'text-[#5c4632]'
                        }`}
                      >
                        {emir.aciklama}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Diyar Kroniği */}
      <button
        type="button"
        onClick={(e) => {
          setBeyMenuAcik(false);
          kronikAc();
          e.currentTarget.blur();
        }}
        title="Diyar Kroniği (Vakayiname)"
        className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-transparent bg-[#f4ebda]/75 px-2.5 py-2 text-[#2b2118] transition-all hover:border-[#9c8462] hover:bg-[#e6d7bc]"
      >
        <BookOpen className="h-4 w-4 text-[#6b4f35]" />
        <span className="text-[10px] font-bold leading-none">Kronik</span>
        {okunmamisKronikVarMi && (
          <span
            className="absolute top-1 right-1.5 h-2.5 w-2.5 rounded-full border border-[#f7f1e3] bg-[#d99b26]"
            aria-label="Yeni kronik kaydı"
          />
        )}
      </button>

      {/* Ayırıcı Çizgi */}
      <div className="mx-1 h-px bg-[#cbbba0]" />

      {/* Kayıt / Menü */}
      <button
        type="button"
        onClick={(e) => {
          setBeyMenuAcik(false);
          kayitAc();
          e.currentTarget.blur();
        }}
        title="Kayıt ve Sefer Menüsü"
        className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-transparent bg-[#f4ebda]/75 px-2.5 py-2 text-[#2b2118] transition-all hover:border-[#9c8462] hover:bg-[#e6d7bc]"
      >
        <Save className="h-4 w-4 text-[#5c4632]" />
        <span className="text-[10px] font-bold leading-none">Menü</span>
      </button>

      {/* Sefer Sonucu (Zafer/Yenilgi görüldüyse) */}
      {oyunSonuDurumu && oyunSonuAc && (
        <button
          type="button"
          onClick={(e) => {
            setBeyMenuAcik(false);
            oyunSonuAc();
            e.currentTarget.blur();
          }}
          title="Sefer Sonucunu Görüntüle"
          className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-[#1e4835] bg-[#2f6b4f] px-2.5 py-2 text-[#fff9eb] transition-colors hover:bg-[#255740]"
        >
          <Crown className="h-4 w-4 text-[#f3d27a]" />
          <span className="text-[10px] font-bold leading-none">Sonuç</span>
        </button>
      )}
    </nav>
  );
}
