import React from 'react';
import { Castle, Crown, Flame, ShieldAlert, Skull, X } from 'lucide-react';

function afisTemasi(tur) {
  if (tur === 'istila') {
    return {
      koyuKart: true,
      ustRenk: '#991b1b',
      serit: '#dc2626',
      ikonArka: '#271214',
      ikonRenk: '#f87171',
      Ikon: Skull,
    };
  }
  if (tur === 'koalisyon') {
    return {
      ustRenk: '#7f1d1d',
      serit: '#d99b26',
      ikonArka: '#fee2e2',
      ikonRenk: '#991b1b',
      Ikon: ShieldAlert,
    };
  }
  if (tur === 'isyan' || tur === 'kayip') {
    return {
      ustRenk: '#9e2a2b',
      serit: '#c2410c',
      ikonArka: '#ffedd5',
      ikonRenk: '#9a3412',
      Ikon: Flame,
    };
  }
  if (tur === 'fetih') {
    return {
      ustRenk: '#1e4835',
      serit: '#d9b45b',
      ikonArka: '#dfeee6',
      ikonRenk: '#1e4835',
      Ikon: Castle,
    };
  }
  return {
    ustRenk: '#3b2e22',
    serit: '#d9b45b',
    ikonArka: '#f9eed7',
    ikonRenk: '#825711',
    Ikon: Crown,
  };
}

export default function SancakAfisi({ afis, kapat, tikla }) {
  if (!afis) return null;
  const tema = afisTemasi(afis.tur);
  const { Ikon } = tema;
  const tiklanabilirMi = Boolean(afis.odakYerlesimId && tikla);
  const koyuMu = Boolean(tema.koyuKart);

  return (
    <div
      className={`sancak-afis fixed top-[68px] left-1/2 z-50 w-[92vw] max-w-lg overflow-hidden rounded-lg border-2 shadow-2xl ${
        koyuMu
          ? 'bg-[#151113]/96 text-[#fef2f2]'
          : 'parsomen-panel text-[#2b2118]'
      } ${tiklanabilirMi ? 'cursor-pointer' : ''}`}
      style={{ borderColor: tema.serit }}
      role="alert"
      aria-live="assertive"
      onClick={() => {
        if (tiklanabilirMi) tikla(afis.odakYerlesimId);
      }}
    >
      <div className="h-2 w-full" style={{ backgroundColor: tema.ustRenk }} />
      <div className="flex items-center gap-3 px-4 py-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 shadow-inner"
          style={{
            backgroundColor: tema.ikonArka,
            borderColor: tema.serit,
            color: tema.ikonRenk,
          }}
        >
          <Ikon className="h-6 w-6" />
        </div>

        <div className="min-w-0 flex-1">
          <h3
            className={`baslik-yazi text-lg font-bold leading-tight ${
              koyuMu ? 'text-[#fecaca]' : 'text-[#2b2118]'
            }`}
          >
            {afis.baslik}
          </h3>
          {afis.altMetin && (
            <p
              className={`mt-0.5 text-xs leading-snug ${
                koyuMu ? 'text-[#e5d5d5]' : 'text-[#4a3a2a]'
              }`}
            >
              {afis.altMetin}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={kapat}
          aria-label="Afişi kapat"
          className={`cursor-pointer rounded p-1 transition-colors ${
            koyuMu
              ? 'text-[#fca5a5] hover:bg-[#2a171a] hover:text-white'
              : 'text-[#7a644b] hover:bg-[#e5d9c2] hover:text-[#2b2118]'
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="h-1 w-full" style={{ backgroundColor: tema.serit }} />
    </div>
  );
}
