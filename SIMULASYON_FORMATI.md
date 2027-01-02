# ARIZA FİZİK · Yeni Simülasyon Formatı (02.01.2027)

Referans simülasyon: `dc-ac-enerji.html` (eşleri: `kutle-merkezi.html`, `elektrik-manyetizma-1.html`, `elektrik-manyetizma-2.html`).
Motor: `ariza-lab-3d.js` (neon aynalı laboratuvar, cetvel/iletki/kronometre, ses efektleri, kombo/konfeti, paylaşım çubuğu).

## 1. Yapı (her simülasyonda aynı)
- **8 interaktif 3B modül** ("Deney Seç" ızgarası, 1/8 sayacı). Her modül: MEB kazanım kodu (ör. FİZ.11.2.12), ön ayar düğmeleri, canlı okuma kutusu (formül + sayı), kaydırıcılar, bilgi kartı, "Hızlı Deney" düğmesi, sahne altı açıklama kutusu.
- Son modül: **Serbest Mühendis / Laboratuvar** (ölçüm, tablo, grafik).
- **32 soru** (modül başına 4): Maarif ve AYT, her soruda çözüm açıklaması, ⭐ x / 32 puan, soru türü etiketi.
- **Neden & Tuzak** sekmesi: başlık, maddeler, "AYT Tuzağı", "Günlük Hayat".
- **8 Türkçe ses kaydı** (`<ad>-ses-1..8.m4a`), "🔊 Dinle / ⏹ Durdur" düğmesi modüle göre çalar.
- Üç sekme: ⚙️ Ayar & Deney · ❓ Maarif / AYT · 📖 Neden & Tuzak.

## 2. Sahne
- Gerçek 360° 3B (kendi projeksiyonu, derinlik sıralı çizim): kamera 3B / Üst / Yan / Oto-döndür / Tam ekran, sürükleyerek döndür, tekerlekle yakınlaş.
- Çarpışmasız etiket kapsülleri (üst üste binmez), sol altta renk göstergesi (legend), üstte kazanım rozeti.
- Araç çubuğu: Durdur · Sıfırla · Hızlı Deney · Dokun/Sürükle · 360° Döndür · Tahta Çizimi · Çizimi Sil · Akış & Etiket aç/kapa.
- Kanca: ilk 3 saniyede kısa meydan okuma.

## 3. Standart düzeltmeler (Gökhan'ın eski sabit kuralları ile birleşik)
Referans sürümde bulunan ve yeni standartta düzeltilecekler:
1. Telefonda sahne üstte **sabit** kalır (kaydırınca gitmez); altında deney menüsü **dikey liste** olarak tam görünür.
2. Kuvvet/akım vektörleri ana şeklin içinde büyük çizilir; durdurup oklara dokununca ne olduğu görünür.
3. Tam ekranda tuşlar sağda/solda; Ayar, Soru, Neden? tam ekranda da bulunur.
4. Telefonda "3 SN MEYDAN OKUMA" balonu sahneyi kapatmayacak kadar küçük; "Dinle" düğmesi dar.
5. İnsan figürü gereken yerde yalnızca iki resim (boydan + atom profil); 3B/çizgi karakter yok.
6. Serbest laboratuvar deneyi her simülasyonda var; açıklama metni kısa.
7. Her simülasyon önce Gökhan'a gösterilir, onaylanmadan ana listeye eklenmez.

## 4. Ses
Yapay Türkçe ses (Piper `tr_TR-dfki-medium`), `m4a` (AAC), modül başına ~20-25 sn. Tanıtım videoları ise her zaman Gökhan'ın kendi sesiyle.

## 5. Dönüştürme durumu
Formatta olanlar (4): dc-ac-enerji, kutle-merkezi, elektrik-manyetizma-1, elektrik-manyetizma-2.
Dönüştürülecekler (15): bkz. `DONUSTURME_LISTESI.md`.
