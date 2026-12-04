# TONY Reel motoru — notlar

## Klasör ve sıra (proje kökü: ~/tony)
1. Kodu ~/tony altına koy (scripts/, three/). `assets/geo`, `assets/aer`, `vo`, `out` klasörlerini aç.
2. Veri: land.geojson, countries.geojson (Natural Earth), boro.geojson ve streets.geojson (NYC Open Data) -> assets/geo.
3. `python3 scripts/prep.py`, sonra `python3 scripts/clean_nodata.py`
4. three/ içinde `npm ci`; fonts/ içine InterDisplay-ExtraBold.otf, Inter-Bold.otf, Inter-SemiBold.otf, Roboto.ttf; `ln -s ../assets assets`
5. Seslendirme -> vo/vo.mp3. Ses dosyaları -> ~/tony_dl_audio (runelook65-bit/tony-assets, audio/)
6. `python3 scripts/intro.py`
7. three/: `node drv.js still <kare...>` ile kontrol; sonra iki parça: `node drv.js range 125 987 ../out/partA.mp4` ve `range 987 1849 ../out/partB.mp4`
8. `python3 scripts/mix.py`, `python3 scripts/srt.py`
9. intro'yu 1440x2560'a büyüt (lanczos), concat -c copy, sesi ekle, 1080x1920'ye kodla (3400k, aac 160k).

## Her gün değişenler (hepsi koda gömülü)
- intro.py: tarih, gündem satırı
- prep.py: haber konumları ve karo genişlikleri
- index.html: SC (sahne süreleri), LL, HEAD, KICK, CARDS, CAP (kelime zamanları), hava durumu
- mix.py: kare başlangıçları, ses kesim noktaları, efekt zamanları
- srt.py: SEG ve süre

## Dersler (4 Aralık 2026)
- netflix-documentary, deep-thud ve slow-clock başta sessiz: kırpmadan kullanma (mix.py `trim`).
- Easing fonksiyonu 0 ve 1'de tam değer döndürmeli; yoksa hava fotoğrafı etiketleri hiç çıkmıyor.
- New Jersey tarafında NYS görüntüsü yok: clean_nodata.py.
- Kartlar y 955-1260, altyazı y ~1332; kartları aşağı indirme.
- İlçe geneli suç verisinde bina üzerine halka koyma.
- Yazılım WebGL: iki paralel parça yaklaşık 6-8 dakika sürdü.

## Açık işler
- Günlük veriler koddan ayrı bir episode.json dosyasına taşınmalı.
- Parçacık sahnesinde kartlardan figürlere bağlantı çizgisi yok.
