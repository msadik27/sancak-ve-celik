import React from 'react';
import {
  Heart,
  MapPin,
  MessageSquare,
  Shield,
  Skull,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  KARA_ORDU_KRALLIK_ID,
  KRALLIK_HARITASI,
} from '../sabitler/krallikVerileri.js';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import { araziTuruGetir } from '../motor/haritaUretici.js';
import { araziBilgisiAl } from '../veri/araziVerileri.js';
import { BIRLIK_SIRASI, BIRLIK_TANIMLARI } from '../veri/birlikVerileri.js';
import { KRAL_KISILIKLERI, STATU_STILLERI } from '../veri/kralKisilikleri.js';

export default function OrduPaneli({
  ordu,
  diplomasiKaydi,
  hanedanDurumu,
  orduCokYakinMi,
  kapat,
  orduyaSaldir,
  diplomasiAc,
}) {
  if (!ordu) return null;

  const krallik = KRALLIK_HARITASI[ordu.krallikId];
  const karaOrduMu = ordu.krallikId === KARA_ORDU_KRALLIK_ID || Boolean(ordu.karaOrduMu);
  const kralProfili = KRAL_KISILIKLERI[ordu.krallikId];
  const statu = karaOrduMu ? 'Savaşta' : diplomasiKaydi?.statu || 'Tarafsız';
  const statuStil = STATU_STILLERI[statu] || STATU_STILLERI.Tarafsız;
  const esKralligiMi =
    Boolean(hanedanDurumu?.evliMi) && hanedanDurumu.esKrallikId === ordu.krallikId;
  const antlasmaVarMi =
    !karaOrduMu && (statu === 'Müttefik' || statu === 'Saldırmazlık Paktı');

  const savasArazisi = araziBilgisiAl(araziTuruGetir(ordu.x, ordu.y));
  const araziTooltip = `${savasArazisi.ad}: ${savasArazisi.etkiler
    .map((e) => e.metin)
    .join(', ')}`;

  const birlikListesi = BIRLIK_SIRASI.map((tur) => ({
    tur,
    ad: BIRLIK_TANIMLARI[tur]?.ad || tur,
    adet: ordu.birlikler?.[tur] || 0,
  })).filter((b) => b.adet > 0);

  return (
    <aside className="parsomen-panel fixed top-[62px] right-4 z-20 w-80 overflow-hidden rounded-lg border text-[#2b2118] shadow-xl">
      <div
        className="h-2 w-full"
        style={{
          backgroundColor: karaOrduMu
            ? '#dc2626'
            : krallik
            ? krallik.renk
            : '#5c4632',
        }}
      />

      <div className="p-4">
        {/* Başlık */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                  karaOrduMu
                    ? 'bg-[#27090d] text-[#fecaca]'
                    : 'bg-[#e8dcc4] text-[#4a3a2a]'
                }`}
              >
                {karaOrduMu ? (
                  <Skull className="h-3 w-3 text-[#f87171]" />
                ) : ordu.beyOrdusuMu ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  <Swords className="h-3 w-3" />
                )}
                {karaOrduMu
                  ? 'İstilacı Tümen'
                  : ordu.beyOrdusuMu
                  ? 'Derebeyi Ordusu'
                  : 'Sefer Ordusu'}
              </span>

              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold"
                title={araziTooltip}
                style={{
                  color: savasArazisi.rozetStil.yazi,
                  backgroundColor: savasArazisi.rozetStil.arkaPlan,
                  borderColor: `${savasArazisi.rozetStil.kenarlik}55`,
                }}
              >
                <MapPin className="h-3 w-3" />
                {savasArazisi.ad}
              </span>
            </div>

            <h2 className="baslik-yazi truncate text-lg font-bold leading-snug text-[#2b2118]">
              {ordu.ad}
            </h2>
          </div>

          <button
            type="button"
            onClick={kapat}
            aria-label="Ordu panelini kapat"
            className="cursor-pointer rounded-md p-1 text-[#6b5842] transition-colors hover:bg-[#e5d9c2] hover:text-[#2b2118]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Krallık & Diplomatik Statü */}
        {krallik && (
          <div
            className="mt-3 rounded-md border px-2.5 py-2"
            style={{
              backgroundColor: krallik.acikRenk || '#efe6d2',
              borderColor: `${krallik.renk}40`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <KrallikArmasi krallikId={krallik.id} boyut={24} />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#2b2118]">
                    {krallik.ad}
                  </div>
                  <div className="truncate text-[10.5px] text-[#5c4632]">
                    {karaOrduMu
                      ? 'Kara Han • Büyük İstilacı'
                      : kralProfili?.hukumdarAdi || ''}
                  </div>
                </div>
              </div>

              <span
                className="shrink-0 rounded border px-1.5 py-0.5 text-[10.5px] font-bold"
                style={{
                  color: statuStil.yaziRengi,
                  backgroundColor: statuStil.arkaPlan,
                  borderColor: `${statuStil.kenarlik}66`,
                }}
              >
                {karaOrduMu ? 'İstilacı' : statu}
              </span>
            </div>
          </div>
        )}

        {/* Birlik Kırılımı */}
        <div className="mt-3 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/80 p-2.5">
          <div className="flex items-center justify-between border-b border-[#d8cab0] pb-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#5c4632]">
              <Users className="h-3.5 w-3.5 text-[#475569]" />
              Toplam Mevcudu
            </span>
            <span className="font-bold text-[#2b2118] tabular-nums">
              {ordu.askerSayisi} Asker
            </span>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
            {birlikListesi.map((b) => (
              <div
                key={b.tur}
                className="flex items-center justify-between rounded bg-[#f8f2e4] px-2 py-1 text-[#2b2118]"
              >
                <span className="truncate font-medium text-[#5c4632]">{b.ad}</span>
                <span className="ml-1 font-bold tabular-nums">{b.adet}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Eylem Butonları */}
        <div className="mt-4 flex flex-col gap-2">
          {esKralligiMi ? (
            <div className="flex items-center justify-center gap-1.5 rounded-md border border-[#d99b26] bg-[#fef3c7] px-3 py-2 text-xs font-bold text-[#78480a]">
              <Heart className="h-3.5 w-3.5 fill-[#d99b26] text-[#92400e]" />
              <span>Hanedan İttifakı (Eşinizin Ordusu)</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                orduyaSaldir(ordu);
                e.currentTarget.blur();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#6f1b1c] bg-[#9e2a2b] px-3 py-2.5 text-xs font-bold text-[#fff9eb] shadow-sm transition-colors hover:bg-[#822122] active:bg-[#6b191a]"
            >
              <Swords className="h-4 w-4" />
              <span>
                {antlasmaVarMi
                  ? 'Antlaşmayı Boz ve Saldır (-20 Onur)'
                  : orduCokYakinMi
                  ? 'Hemen Meydan Savaşına Gir!'
                  : 'Orduyu Yakala ve Saldır'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              diplomasiAc(ordu.krallikId);
              e.currentTarget.blur();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#8c7352] bg-[#efe5cf] px-3 py-1.5 text-xs font-bold text-[#2b2118] transition-colors hover:bg-[#e5d6b8]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#5c4632]" />
            <span>Diplomasi Masasını Aç</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
