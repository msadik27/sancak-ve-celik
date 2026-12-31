import React, { useState } from 'react';
import { FolderOpen, Play, RotateCcw, User } from 'lucide-react';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import { KISILIK_SIRASI, OYUNCU_KISILIKLERI } from '../veri/kisilikVerileri.js';

const ERKEK_UNVANLAR = ['Kral', 'Hakan', 'Bey'];
const KADIN_UNVANLAR = ['Melike', 'Hatun', 'Kraliçe'];

export default function GirisEkrani({
  enSonKayit,
  varsayilanKrallikAdi,
  devamEt,
  yeniSeferBaslat,
  kayitlariAc,
}) {
  const [krallikAdi, setKrallikAdi] = useState(
    varsayilanKrallikAdi || 'Kuzey Beyliği'
  );
  const [cinsiyet, setCinsiyet] = useState('erkek');
  const [unvan, setUnvan] = useState('Kral');
  const [hukumdarAdi, setHukumdarAdi] = useState('Mehmet');
  const [kisilikId, setKisilikId] = useState('onurlu');

  const unvanSecenekleri = cinsiyet === 'kadin' ? KADIN_UNVANLAR : ERKEK_UNVANLAR;

  function cinsiyetDegistir(yeniCinsiyet) {
    setCinsiyet(yeniCinsiyet);
    if (yeniCinsiyet === 'kadin') {
      setUnvan('Melike');
      if (hukumdarAdi === 'Mehmet') setHukumdarAdi('Ayşe');
    } else {
      setUnvan('Kral');
      if (hukumdarAdi === 'Ayşe') setHukumdarAdi('Mehmet');
    }
  }

  function seferFormu(e) {
    e.preventDefault();
    const temizKrallik = krallikAdi.trim() || 'Kuzey Beyliği';
    const temizAd = hukumdarAdi.trim() || (cinsiyet === 'kadin' ? 'Ayşe' : 'Mehmet');
    const seciliUnvan = unvanSecenekleri.includes(unvan)
      ? unvan
      : unvanSecenekleri[0];
    yeniSeferBaslat(
      temizKrallik,
      {
        ad: temizAd,
        cinsiyet,
        unvan: seciliUnvan,
        tamAd: `${seciliUnvan} ${temizAd}`,
      },
      kisilikId
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2b2118]/32 p-4 backdrop-blur-[5px]"
      role="dialog"
      aria-modal="true"
      aria-label="Sancak ve Çelik Giriş Ekranı"
    >
      <div className="parsomen-panel w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl">
        <div className="h-2.5 w-full bg-[#1f4e78]" />

        <div className="p-6">
          {/* Logo ve başlık */}
          <div className="flex flex-col items-center text-center">
            <KrallikArmasi krallikId="kuzey_beyligi" boyut={62} />

            <div className="mt-2 text-[10px] font-bold tracking-[0.22em] text-[#7a644b] uppercase">
              2D Orta Çağ Strateji ve Diplomasi
            </div>
            <h1 className="baslik-yazi mt-1 text-3xl font-bold tracking-tight text-[#2b2118]">
              Sancak ve Çelik
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#5c4632]">
              Hanedanınızı kurun, kaleleri kuşatın ve diyara hükmedin.
            </p>
          </div>

          {/* Devam Et */}
          <div className="mt-4">
            <button
              type="button"
              disabled={!enSonKayit}
              onClick={() => {
                if (enSonKayit) devamEt(enSonKayit.id);
              }}
              className={`flex w-full flex-col items-center justify-center rounded-lg border px-4 py-2 transition-colors ${
                enSonKayit
                  ? 'cursor-pointer border-[#1e4835] bg-[#2f6b4f] text-[#fff9eb] shadow-sm hover:bg-[#255740]'
                  : 'cursor-not-allowed border-[#cbbba0] bg-[#e6dcc6] text-[#84735e]'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                <RotateCcw className="h-4 w-4" />
                Devam Et
              </span>
              <span
                className={`mt-0.5 text-[10.5px] ${
                  enSonKayit ? 'text-[#dfeee6]' : 'text-[#92826c]'
                }`}
              >
                {enSonKayit?.ozet
                  ? `${enSonKayit.ozet.krallikAdi} • ${enSonKayit.ozet.oyunTarihi}`
                  : 'Kayıtlı sefer bulunmuyor'}
              </span>
            </button>
          </div>

          {/* Yeni Sefer + Krallık & Hükümdar */}
          <form onSubmit={seferFormu} className="mt-4 space-y-2.5">
            <div>
              <label
                htmlFor="krallik-adi-giris"
                className="mb-1 block text-[11px] font-bold text-[#5c4632]"
              >
                Krallık Adı
              </label>
              <input
                id="krallik-adi-giris"
                type="text"
                maxLength={26}
                value={krallikAdi}
                onChange={(e) => setKrallikAdi(e.target.value)}
                placeholder="Kuzey Beyliği"
                className="w-full rounded-lg border border-[#cbbba0] bg-[#fffdf7] px-3 py-1.5 text-sm font-semibold text-[#2b2118] outline-none focus:border-[#1f4e78]"
              />
            </div>

            {/* Cinsiyet Seçimi */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => cinsiyetDegistir('erkek')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  cinsiyet === 'erkek'
                    ? 'border-[#163756] bg-[#1f4e78] text-[#fff9eb]'
                    : 'border-[#cbbba0] bg-[#efe5cf] text-[#4a3a2a] hover:bg-[#e5d6b8]'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Erkek (Kral / Hakan)</span>
              </button>
              <button
                type="button"
                onClick={() => cinsiyetDegistir('kadin')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  cinsiyet === 'kadin'
                    ? 'border-[#8f1d1d] bg-[#9e2a2b] text-[#fff9eb]'
                    : 'border-[#cbbba0] bg-[#efe5cf] text-[#4a3a2a] hover:bg-[#e5d6b8]'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>Kadın (Melike / Hatun)</span>
              </button>
            </div>

            {/* Unvan ve Hükümdar Adı */}
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <div>
                <label
                  htmlFor="hukumdar-unvan"
                  className="mb-1 block text-[11px] font-bold text-[#5c4632]"
                >
                  Unvan
                </label>
                <select
                  id="hukumdar-unvan"
                  value={unvan}
                  onChange={(e) => setUnvan(e.target.value)}
                  className="w-full rounded-lg border border-[#cbbba0] bg-[#fffdf7] px-2 py-1.5 text-xs font-bold text-[#2b2118] outline-none focus:border-[#1f4e78]"
                >
                  {unvanSecenekleri.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="hukumdar-adi"
                  className="mb-1 block text-[11px] font-bold text-[#5c4632]"
                >
                  Hükümdar Adı
                </label>
                <input
                  id="hukumdar-adi"
                  type="text"
                  maxLength={22}
                  value={hukumdarAdi}
                  onChange={(e) => setHukumdarAdi(e.target.value)}
                  placeholder={cinsiyet === 'kadin' ? 'Ayşe' : 'Mehmet'}
                  className="w-full rounded-lg border border-[#cbbba0] bg-[#fffdf7] px-3 py-1.5 text-sm font-semibold text-[#2b2118] outline-none focus:border-[#1f4e78]"
                />
              </div>
            </div>

            {/* Hükümdar Kişiliği */}
            <div>
              <div className="mb-1 text-[11px] font-bold text-[#5c4632]">
                Hükümdar Kişiliği
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {KISILIK_SIRASI.map((id) => {
                  const k = OYUNCU_KISILIKLERI[id];
                  const secili = kisilikId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setKisilikId(id)}
                      className={`cursor-pointer rounded-lg border p-1.5 text-left transition-colors ${
                        secili
                          ? 'shadow-sm'
                          : 'border-[#cbbba0] bg-[#f5ecda] hover:bg-[#ebe0c8]'
                      }`}
                      style={
                        secili
                          ? {
                              borderColor: k.renk,
                              backgroundColor: k.arkaPlan,
                            }
                          : undefined
                      }
                      title={k.ozet}
                    >
                      <div
                        className="text-[11px] font-bold leading-tight"
                        style={{ color: k.renk }}
                      >
                        {k.kisaAd}
                      </div>
                      <div className="mt-0.5 text-[9.5px] font-semibold text-[#5c4632]">
                        Onur: {k.baslangicOnuru > 0 ? `+${k.baslangicOnuru}` : k.baslangicOnuru}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 rounded bg-[#efe6d2]/80 px-2 py-1 text-[10px] leading-snug text-[#5c4632]">
                {OYUNCU_KISILIKLERI[kisilikId]?.ozet}
              </div>
            </div>

            <button
              type="submit"
              className="balmumu-buton flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold tracking-wide"
            >
              <Play className="h-4 w-4" />
              <span>Yeni Sefer Başlat</span>
            </button>
          </form>

          {/* Kayıtlı Oyunlar */}
          <button
            type="button"
            onClick={kayitlariAc}
            className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#9c8462] bg-[#efe5cf] px-4 py-2 text-xs font-bold text-[#2b2118] transition-colors hover:bg-[#e5d6b8]"
          >
            <FolderOpen className="h-4 w-4 text-[#5c4632]" />
            <span>Kayıtlı Oyunlar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
