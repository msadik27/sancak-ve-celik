import React from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  Coins,
  Crown,
  Flag,
  Heart,
  Pause,
  Play,
  Skull,
  Snowflake,
  Swords,
  Volume2,
  VolumeX,
  Wheat,
} from 'lucide-react';
import { tarihMetniAl } from './yardimcilar';
import { KrallikArmasi } from '../veri/armaCizici.jsx';
import { kisilikVerisiAl, onurEtiketiAl } from '../veri/kisilikVerileri.js';

const HIZ_SECENEKLERI = [
  { deger: 0, etiket: 'Duraklat', kisaltma: 'Space' },
  { deger: 1, etiket: '1x' },
  { deger: 2, etiket: '2x' },
  { deger: 3, etiket: '3x' },
];

export default function UstBar({
  krallik,
  krallikAdi,
  oyuncuHukumdar,
  oyuncuKisilik,
  onurPuani,
  hukumdarSeviye,
  yetenekPuani,
  yetenekAgaciAc,
  nufuzPuani,
  toplamGun,
  gunIlerlemeRef,
  kaynaklar,
  gunlukOzet,
  hanedanDurumu,
  oyunHizi,
  hizDegistir,
  sesAcik,
  sesDegistir,
  istilaTehdidi,
}) {
  const tarihMetni = tarihMetniAl(toplamGun);
  const kisilikBilgi = kisilikVerisiAl(oyuncuKisilik);
  const onurDeger =
    typeof onurPuani === 'number' ? onurPuani : kisilikBilgi.baslangicOnuru;
  const onurBilgi = onurEtiketiAl(onurDeger);
  const kisMevsimiMi = gunlukOzet?.mevsim === 'Kış';

  const netAltin = gunlukOzet.netAltin ?? gunlukOzet.gunlukAltinGeliri ?? 0;
  const altinIsareti = netAltin >= 0 ? `+${netAltin}` : `${netAltin}`;
  const netErzak = gunlukOzet.netErzak ?? 0;
  const erzakIsareti = netErzak >= 0 ? `+${netErzak}` : `${netErzak}`;
  const erzakBittiMi = kaynaklar.erzak <= 0;
  const altinEksiMi = kaynaklar.altin < 0;
  const lojistikCarpani = gunlukOzet.lojistikCarpani || 1.0;
  const harcanmamisYetenekVar = (yetenekPuani || 0) > 0;

  return (
    <header className="parsomen-panel fixed top-0 right-0 left-0 z-30 border-b px-3 py-1.5">
      <div className="mx-auto flex h-10 items-center justify-between gap-3">
        {/* Sol: Krallık Arması + Hükümdar Adı (tıklanınca Yetenek Ağacı) + varsa Eş ikonu */}
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              if (yetenekAgaciAc) yetenekAgaciAc();
              e.currentTarget.blur();
            }}
            title={`Hükümdar Yetenek Ağacı (Seviye ${hukumdarSeviye || 1}${
              harcanmamisYetenekVar ? ` • ${yetenekPuani} Yetenek Puanı Hazır!` : ''
            })`}
            className="group relative flex cursor-pointer items-center gap-2 rounded-lg border border-transparent px-1.5 py-1 text-left transition-colors hover:border-[#cbbba0] hover:bg-[#efe5cf]/80"
          >
            <div className="relative">
              <KrallikArmasi krallikId={krallik.id} boyut={30} />
              {harcanmamisYetenekVar && (
                <span
                  className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-pulse rounded-full border border-[#fff9eb] bg-[#eab308] shadow"
                  aria-label="Harcanmamış yetenek puanı"
                />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="baslik-yazi truncate text-sm font-bold text-[#2b2118]">
                  {oyuncuHukumdar?.tamAd || 'Kral Mehmet'}
                </span>
                <span className="inline-flex items-center gap-0.5 rounded bg-[#e8dcc4] px-1.5 py-0.5 text-[10px] font-bold text-[#6b4f35] tabular-nums">
                  <Crown className="h-2.5 w-2.5 text-[#a8741a]" />
                  Sv.{hukumdarSeviye || 1}
                </span>
              </div>
              <div className="hidden truncate text-[10px] font-semibold text-[#7a644b] sm:block">
                {krallikAdi || krallik.ad}
              </div>
            </div>
          </button>

          {hanedanDurumu?.evliMi && hanedanDurumu.esAdi && (
            <div
              className="group relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#d99b26] bg-[#fef3c7] text-[#92400e] shadow-xs"
              title={`Eş: ${hanedanDurumu.esAdi} (Hanedan İttifakı • +15 Altın/gün)`}
            >
              <Heart className="h-3.5 w-3.5 fill-[#d99b26] text-[#92400e]" />
              <div className="pointer-events-none invisible absolute top-full left-0 z-50 mt-1.5 w-max max-w-56 rounded-md border border-[#cbbba0] bg-[#2b2118] px-2.5 py-1.5 text-[11px] font-medium text-[#fff9eb] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
                <div className="font-bold text-[#fde68a]">Eş: {hanedanDurumu.esAdi}</div>
                <div className="text-[10px] text-[#e5d9c2]">
                  Hanedan İttifakı (+15 Altın/gün)
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Orta: Temel Kaynaklar (İkon + Sayı, Hover ile Günlük Net Değişim) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Altın */}
          <div
            className={`group relative flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${
              altinEksiMi
                ? 'border-[#b91c1c] bg-[#fee2e2]/90'
                : 'border-[#d4c4a8] bg-[#efe6d2]/85'
            }`}
            title={`Altın: ${kaynaklar.altin} (${altinIsareti}/gün) • Gelir: +${
              gunlukOzet.brutAltinGeliri ?? 0
            } • Gider: -${gunlukOzet.altinGideri ?? 0}`}
          >
            <Coins
              className={`h-3.5 w-3.5 shrink-0 ${
                altinEksiMi ? 'text-[#b91c1c]' : 'text-[#a8741a]'
              }`}
            />
            <span
              className={`text-xs font-bold tabular-nums ${
                altinEksiMi ? 'text-[#991b1b]' : 'text-[#2b2118]'
              }`}
            >
              {kaynaklar.altin.toLocaleString('tr-TR')}
            </span>
            {altinEksiMi && (
              <AlertTriangle
                className="h-3.5 w-3.5 shrink-0 animate-pulse text-[#b91c1c]"
                aria-label="Hazine eksi uyarısı"
              />
            )}
            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-1.5 w-max -translate-x-1/2 rounded-md border border-[#cbbba0] bg-[#2b2118] px-2.5 py-1.5 text-[11px] text-[#fff9eb] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              <div className="font-bold">
                Altın Hazinesi:{' '}
                <span className={netAltin >= 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                  {altinIsareti} / gün
                </span>
              </div>
              <div className="text-[10px] text-[#e5d9c2]">
                Gelir: +{gunlukOzet.brutAltinGeliri ?? 0} • Gider: -
                {gunlukOzet.altinGideri ?? 0} (Lojistik {lojistikCarpani.toFixed(2)}x)
              </div>
            </div>
          </div>

          {/* Erzak */}
          <div
            className={`group relative flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${
              erzakBittiMi
                ? 'border-[#b91c1c] bg-[#fee2e2]/90'
                : 'border-[#d4c4a8] bg-[#efe6d2]/85'
            }`}
            title={`Erzak: ${kaynaklar.erzak} (${erzakIsareti}/gün) • Üretim: +${
              gunlukOzet.yerlesimErzakUretimi ?? 0
            } • Tüketim: -${gunlukOzet.orduErzakTuketimi ?? 0}`}
          >
            <Wheat
              className={`h-3.5 w-3.5 shrink-0 ${
                erzakBittiMi ? 'text-[#b91c1c]' : 'text-[#8c6239]'
              }`}
            />
            <span
              className={`text-xs font-bold tabular-nums ${
                erzakBittiMi ? 'text-[#991b1b]' : 'text-[#2b2118]'
              }`}
            >
              {kaynaklar.erzak.toLocaleString('tr-TR')}
            </span>
            {erzakBittiMi && (
              <AlertTriangle
                className="h-3.5 w-3.5 shrink-0 animate-pulse text-[#b91c1c]"
                aria-label="Erzak sıfır uyarısı"
              />
            )}
            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-1.5 w-max -translate-x-1/2 rounded-md border border-[#cbbba0] bg-[#2b2118] px-2.5 py-1.5 text-[11px] text-[#fff9eb] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              <div className="font-bold">
                Erzak Stoğu:{' '}
                <span className={netErzak >= 0 ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
                  {erzakIsareti} / gün
                </span>
              </div>
              <div className="text-[10px] text-[#e5d9c2]">
                Üretim: +{gunlukOzet.yerlesimErzakUretimi ?? 0} • Tüketim: -
                {gunlukOzet.orduErzakTuketimi ?? 0}
              </div>
            </div>
          </div>

          {/* Nüfuz */}
          <div
            className="group relative flex items-center gap-1.5 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/85 px-2.5 py-1"
            title={`Nüfuz: ${nufuzPuani ?? 0} (Derebeyi çağırma ve birleşik ordu uyumu)`}
          >
            <Flag className="h-3.5 w-3.5 shrink-0 text-[#4338ca]" />
            <span className="text-xs font-bold text-[#2b2118] tabular-nums">
              {(nufuzPuani ?? 0).toLocaleString('tr-TR')}
            </span>
            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-1.5 w-max -translate-x-1/2 rounded-md border border-[#cbbba0] bg-[#2b2118] px-2.5 py-1.5 text-[11px] text-[#fff9eb] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              <div className="font-bold text-[#c7d2fe]">Nüfuz: {nufuzPuani ?? 0}</div>
              <div className="text-[10px] text-[#e5d9c2]">
                Derebeylerini orduya çağırmak için kullanılır
              </div>
            </div>
          </div>

          {/* Onur */}
          <div
            className="group relative hidden items-center gap-1.5 rounded-md border px-2.5 py-1 sm:flex"
            style={{
              backgroundColor: onurBilgi.arkaPlan,
              borderColor: `${onurBilgi.renk}55`,
              color: onurBilgi.renk,
            }}
            title={`Onur: ${onurDeger > 0 ? `+${onurDeger}` : onurDeger} (${
              onurBilgi.ad
            }) • Kişilik: ${kisilikBilgi.ad}`}
          >
            <Award className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-bold tabular-nums">
              {onurDeger > 0 ? `+${onurDeger}` : onurDeger}
            </span>
            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-1.5 w-max -translate-x-1/2 rounded-md border border-[#cbbba0] bg-[#2b2118] px-2.5 py-1.5 text-[11px] text-[#fff9eb] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              <div className="font-bold">
                Onur: {onurDeger > 0 ? `+${onurDeger}` : onurDeger} ({onurBilgi.ad})
              </div>
              <div className="text-[10px] text-[#e5d9c2]">
                Hükümdar Kişiliği: {kisilikBilgi.ad}
              </div>
            </div>
          </div>

          {/* Toplam Asker */}
          <div
            className="group relative flex items-center gap-1.5 rounded-md border border-[#d4c4a8] bg-[#efe6d2]/85 px-2.5 py-1"
            title={`Toplam Asker: ${gunlukOzet.toplamAsker} • Ana Ordu: ${gunlukOzet.orduAskerSayisi} • Garnizonlar: ${gunlukOzet.garnizonToplami}`}
          >
            <Swords className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
            <span className="text-xs font-bold text-[#2b2118] tabular-nums">
              {gunlukOzet.toplamAsker.toLocaleString('tr-TR')}
            </span>
            <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-1.5 w-max -translate-x-1/2 rounded-md border border-[#cbbba0] bg-[#2b2118] px-2.5 py-1.5 text-[11px] text-[#fff9eb] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
              <div className="font-bold">
                Toplam Askeri Güç: {gunlukOzet.toplamAsker}
              </div>
              <div className="text-[10px] text-[#e5d9c2]">
                Ana Ordu: {gunlukOzet.orduAskerSayisi} • Garnizonlar:{' '}
                {gunlukOzet.garnizonToplami}
              </div>
            </div>
          </div>

          {/* Kara Ordu Kriz Rozeti (yalnızca istila aktifken kompakt görünür) */}
          {istilaTehdidi?.aktif && (
            <button
              type="button"
              onClick={(e) => {
                if (istilaTehdidi.odakla) istilaTehdidi.odakla();
                e.currentTarget.blur();
              }}
              title={`Kara Ordu Tehdidi: ${istilaTehdidi.orduSayisi} Ordu • ${istilaTehdidi.isgalSayisi} İşgal (Odaklanmak için tıklayın)`}
              className="group relative flex cursor-pointer items-center gap-1.5 rounded-md border border-[#dc2626] bg-[#27090d] px-2 py-1 text-xs font-bold text-[#fecaca] shadow-xs transition-colors hover:bg-[#3f0d12]"
            >
              <Skull className="h-3.5 w-3.5 shrink-0 text-[#f87171]" />
              <span className="tabular-nums">
                {istilaTehdidi.orduSayisi}•{istilaTehdidi.isgalSayisi}
              </span>
              <div className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-1.5 w-max -translate-x-1/2 rounded-md border border-[#dc2626] bg-[#18090b] px-2.5 py-1.5 text-[11px] text-[#fef2f2] opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100">
                <div className="font-bold text-[#fca5a5]">Kara Ordu Tehdidi</div>
                <div className="text-[10px] text-[#e5d5d5]">
                  {istilaTehdidi.orduSayisi} İstilacı Tümen • {istilaTehdidi.isgalSayisi}{' '}
                  İşgal Edilen Toprak
                </div>
              </div>
            </button>
          )}
        </div>

        {/* Sağ: Tarih/Mevsim + Zaman Kontrolleri + Ses */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className={`min-w-[132px] rounded-md border px-2.5 py-1 ${
              kisMevsimiMi
                ? 'border-[#60a5fa] bg-[#eff6ff]/90'
                : 'border-[#d4c4a8] bg-[#efe6d2]/85'
            }`}
            title={
              kisMevsimiMi
                ? `${tarihMetni} (Kış: Ordu hızı -%20, erzak tüketimi +%25)`
                : tarihMetni
            }
          >
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#2b2118]">
              {kisMevsimiMi ? (
                <Snowflake className="h-3 w-3 shrink-0 text-[#1d4ed8]" />
              ) : (
                <Calendar className="h-3 w-3 shrink-0 text-[#7a644b]" />
              )}
              <span className="whitespace-nowrap">{tarihMetni}</span>
            </div>
            <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-[#d8cab0]">
              <div
                ref={gunIlerlemeRef}
                className="h-full w-0 rounded-full transition-none"
                style={{ backgroundColor: krallik.renk }}
              />
            </div>
          </div>

          <div
            className="flex shrink-0 items-center rounded-md border border-[#cbbba0] bg-[#e9dec7] p-0.5"
            role="group"
            aria-label="Zaman hız kontrolleri"
          >
            {HIZ_SECENEKLERI.map((secenek) => {
              const aktifMi = oyunHizi === secenek.deger;
              return (
                <button
                  key={secenek.deger}
                  type="button"
                  onClick={(e) => {
                    hizDegistir(secenek.deger);
                    e.currentTarget.blur();
                  }}
                  title={
                    secenek.deger === 0
                      ? 'Duraklat (Space)'
                      : `${secenek.etiket} hızında oynat`
                  }
                  className={`flex cursor-pointer items-center gap-1 rounded px-1.5 py-1 text-xs font-semibold transition-colors ${
                    aktifMi
                      ? 'bg-[#3b2e22] text-[#fff9eb] shadow-xs'
                      : 'text-[#4a3a2a] hover:bg-[#ded0b4]'
                  }`}
                >
                  {secenek.deger === 0 ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <>
                      {secenek.deger === 1 && <Play className="h-3 w-3" />}
                      <span>{secenek.etiket}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={(e) => {
              sesDegistir();
              e.currentTarget.blur();
            }}
            title={sesAcik ? 'Sesi Kapat' : 'Sesi Aç'}
            aria-label={sesAcik ? 'Sesi Kapat' : 'Sesi Aç'}
            className="flex cursor-pointer items-center justify-center rounded-md border border-[#9c8462] bg-[#efe5cf] p-1.5 text-[#4a3a2a] transition-colors hover:bg-[#e5d6b8]"
          >
            {sesAcik ? (
              <Volume2 className="h-3.5 w-3.5 text-[#2f6b4f]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#9e2a2b]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
