# Sancak ve Çelik

**Sancak ve Çelik**, React, Vite, Tailwind CSS, saf HTML5 Canvas ve Web Audio API ile sıfır dış görsel/ses dosyası kullanılarak geliştirilmiş 2D Orta Çağ strateji, diplomasi, kuşatma ve taktiksel savaş oyunudur.

## Öne Çıkan Özellikler
- **Prosedürel Orta Çağ Atlası (`3200x2200`):** 5 krallık, 35 yerleşim (1 Başkent Şehir + 2 Kale + 4 Köy), Saf Voronoi ülke sınırları, mevsimsel harita değişimleri, stratejik altın/demir madenleri, paralı asker kampları, ticaret kervanları ve haydut kampları.
- **Şehir Yönetimi ve Ekonomi:** Pazar/Çiftlik, Kışla, Sur ve Demircilik binaları; gönüllü havuzu (manpower), kışla talimiyle rütbe atlayan askerler (*Acemi → Kıdemli → Elit*) ve otomatik garnizon takviyesi.
- **2D Gerçek Zamanlı Meydan ve Kale Kuşatma Savaşları:** Birlik grubuna özel canlı emirler (`[1] Tümü`, `[2] Piyade`, `[3] Okçu`, `[4] Süvari`), arazi bonusları, kuşatma kampında **Koçbaşı** ve **Mancınık** inşası, kapı kırma ve sur üstü okçu mekaniği.
- **Özel Bölgesel Birlikler:** Vur-kaç yapabilen *Bozkır Atlı Okçusu*, kapı/kalkan kırıcı *Kuzey Baltacısı* ve yıkıcı hücumlu *Ağır Şövalye*.
- **Ordu Kurma, Derebeyleri ve Hükümdar Gelişimi:** Nüfuz ile derebeylerini sancağın altında toplama, yeni fethedilen kale/şehirlere otomatik derebeyi atama ve 3 kollu (*Savaşçı, Ekonomist, Diplomat*) Hükümdar Yetenek Ağacı.
- **Yaşayan Diplomasi, Hanedan Evliliği ve Diyar Kroniği:** Serbest metinli elçi mektupları (isteğe bağlı Gemini API desteği + gelişmiş yerel diplomasi motoru), tek eşli kraliyet evliliği ve tarihi olayları kaydeden vakayiname defteri.
- **Oyun Sonu Krizi — Kara Ordu İstilası:** Oyuncunun askeri gücüne göre ölçeklenen 4 elit istilacı tümene karşı diyar krallıklarıyla Ortak Cephe mücadelesi.
- **Saf Web Audio Ses Motoru & Kayıt Sistemi:** Dış ses dosyası olmadan sentezlenen kılıç, ok, borazan, davul ve arayüz sesleri; 3 manuel + 1 otomatik kayıt yuvası.

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

İsteğe bağlı Gemini API entegrasyonu için `.env.example` dosyasını `.env` olarak kopyalayıp kendi `VITE_GEMINI_API_KEY` anahtarınızı ekleyebilirsiniz (anahtar girilmese bile yerel diplomasi ve kronik motoru tam kapasite çalışır).

## Üretim Derlemesi

```bash
npm run build
```
