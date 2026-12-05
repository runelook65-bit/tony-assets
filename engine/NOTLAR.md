# TONY Reel motoru — notlar

## Klasör ve sıra (proje kökü: ~/tony)
1. Kodu ~/tony altına koy (scripts/, three/). `assets/geo`, `assets/aer`, `vo`, `out` klasörlerini aç.
2. Veri: land.geojson, countries.geojson (Natural Earth), boro.geojson ve streets.geojson (NYC Open Data) -> assets/geo.
3. `python3 scripts/prep.py`, sonra `python3 scripts/clean_nodata.py`
4. three/ içinde `npm ci`; fonts/ içine InterDisplay-ExtraBold.otf, Inter-Bold.otf, Inter-SemiBold.otf, Roboto.ttf; `ln -s ../assets assets`
5. Seslendirme -> vo/vo.mp3. Ses dosyaları -> ~/tony_dl_audio (runelook65-bit/tony-assets, audio/)
6. `python3 scripts/intro.py`
7. three/: `node drv.js still <kare...>` ile kontrol; sonra iki parça: `node drv.js range 125 987 ../out/partA.mp4` ve `range 987 1849 ../out/partB.mp4` (son sayı = init çıktısındaki total; gün değişince güncelle)
8. `python3 scripts/mix.py`, `python3 scripts/srt.py`
9. intro'yu 1440x2560'a büyüt (lanczos), concat -c copy, sesi ekle, 1080x1920'ye kodla (3400k, aac 160k).

## Her gün değişenler: yalnız `episode.json`
Motoru indirirken `engine/episode.json` dosyasını da al ve proje köküne (~/tony/episode.json) koy.
- date, intro (kare sayısı, tarih satırı, gündem, soru), voice (introAt, end)
- scenes: sahne kare sayıları ve sesteki başlangıç saniyeleri (voStart)
- stories: manşet, konum, hava fotoğrafı karoları, etiket (borough / ring / line), parçacık, kartlar (number / lines / rotate)
- weather, sound (döngüler, riser, thud, tık zamanları), captions (kelime zamanları; '|' yeni grup)
- Sahne kimlikleri sabit: s1-s4 haber, s5 hava, s6 ilçeler, s7 kapanış.
- Parçacık sahnesi istenmeyen haberde particles: null.
- intro.py'de "MORNING EDITION", index.html'de kapanış kartı ve ilçe sorusu sabit metindir.

## Dersler (4 Aralık 2026)
- netflix-documentary, deep-thud ve slow-clock başta sessiz: kırpmadan kullanma (mix.py `trim`).
- Easing fonksiyonu 0 ve 1'de tam değer döndürmeli; yoksa hava fotoğrafı etiketleri hiç çıkmıyor.
- New Jersey tarafında NYS görüntüsü yok: clean_nodata.py.
- Kartlar y 955-1260, altyazı y ~1332; kartları aşağı indirme.
- İlçe geneli suç verisinde bina üzerine halka koyma.
- Yazılım WebGL: iki paralel parça yaklaşık 6-8 dakika sürdü.

## Yeni video yapısı: kesintisiz harita yolculuğu (4 Aralık 2026, Cicero onayladı)
Akış: globe arcs açılış -> her haber (gri NYC haritası -> haberin ilçesi renklenir -> kamera yaklaşır -> hedefte pin yanar -> pinin üstünde hava fotoğrafı kartı -> kart tam ekran -> daire -> daireye zoom -> parçacık sahnesi -> fotoğraf karta, kart pine, gri haritaya geri) -> hava durumu -> ilçeler tek tek kendi renginde yanar ve yanık kalır -> TONY.
- Kod: `index.html` içinde `journey()`. `episode.json`'a `"flow": "classic"` yazılırsa eski sahne düzeni çalışır.
- `aerial.open/full/ring/tcut` yeni akışta kullanılmaz; `aerial.widths` (karolar) ve `cy` kullanılır. Zamanlar sahne süresinden hesaplanır (9,8 sn'den kısa sahnede orantılı hızlanır). Haber sahnesi en az 8 sn olsun.
- Parçacık sahnesi süresi: `(sahne sn - 1.7q) - 4.8q`, q=min(1, sahne/9.8); hat (`line`) haberinde `(sahne - 1.7q) - 0.6*sahne`. Figür yolu zamanları bunun içinde kalmalı.
- Seslendirmede ilçe adı haberin başında geçerse ilçe o anda renklenir. s6 metni beş ilçeyi saymalı (Manhattan, Brooklyn, Queens, the Bronx, Staten Island); altyazı kelime zamanlarından her ilçe adı söylendiğinde yanar. s6 `frames` sese göre uzatılır (yaklaşık 150).
- `overlay.type`: `ring` (daire), `borough` (ilçe geneli veri: daire yok, "NOT A CRIME SCENE"), `line` (iki istasyon arası hat).
- Her haberde parçacık sahnesi olabilir. İlgili olay yoksa yalnız gri yoldan geçenler (`incident` + `bystander`) ve gerekirse `storefront`. Reşit olmayan karışmışsa `particles: null`.
- Ses efekti zamanları `mix.py` içinde yeni akıştan hesaplanır; `sound.extraThuds` yalnız classic akışta kullanılır.

## Açık işler
- Parçacık sahnesinde kartlardan figürlere bağlantı çizgisi yok.

## Parçacık figürleri
- `three/figures.bin`: kadın ve erkek manken nokta bulutu (4000'er nokta). `index.html` bunu yükler; dosya yoksa eski kapsül figürlere döner.
- Motoru indirirken `three/figures.bin` de indirilmeli.
- Yeniden üretmek için: `python3 scripts/figures.py kadin.glb erkek.glb` (GLB dosyaları depoda tutulmaz).

## Suç / olay sahnesi (`kind: "incident"`)
Renkler: mavi = polis, kırmızı = şüpheli, beyaz = mağdur, gri = çevredekiler. Lejant otomatik çizilir.
Sahne haberin anlatımına göre `episode.json` içinde kurulur:

```json
"particles": {"kind": "incident", "seed": 3, "actors": [
  {"role": "victim",  "body": "f", "face": 0, "path": [[0, 0.4, 0.8]]},
  {"role": "suspect", "path": [[0, -2.2, -1.5], [1.2, -0.3, 0.4], [2.0, -0.3, 0.4], [3.2, 2.4, -2.0]]},
  {"role": "police",  "path": [[0, -2.4, 2.0], [2.4, -2.4, 2.0], [4.0, 0.9, -0.2]]}
]}
```
`path`: [parçacık sahnesi başladıktan sonraki saniye, x (-2.4..2.4), z (-3..2.5, büyük = kameraya yakın)].
Süre kısa: sahne süresi = `frames/30 - aerial.tcut` saniye (genelde ~4 sn); daha geç zamanlar görünmez, gerekirse `tcut` küçültülür.
Pozlar (`three/poses.bin`, erkek ve kadın modeli): figür hızına göre kendiliğinden durur, yürür (2,3 m/sn'ye kadar) veya koşar. Sabit poz için `"pose": "sit"` veya `"pose": "bike"` (bisikletli yalnız bu pozla).
Hazır gruplar (`three/groups.bin`): kalkanlı polis hattı ve bariyer (`police_line`, mavi, ~6 m) ve pankartlı kalabalık (`protest`, ~3,5 m; pankartlar boş). Aynı `incident` türünde `actors` yanına ya da tek başına:
`"groups": [{"model": "police_line", "x": 0, "z": -2.2, "face": 0, "scale": 0.7}, {"model": "protest", "x": 0, "z": 0.6, "scale": 0.8}]`
Yalnız kaynakta bildirilen durumda kullan: çevik kuvvet/kalkan haberde yoksa `police_line` ekleme. Kalabalık, `actors` yoksa beyaz, varsa gri çizilir.
Araçlar (`three/vehicles.bin`, kendi renkleriyle): `ambulance`, `car`, `ebike`, `fire_truck`, `police_car`, `taxi`. Sabit ya da `path` ile hareketli (ön tarafa doğru gider; tekerler dönmez):
`"vehicles": [{"model": "police_car", "face": 70, "path": [[0, -3, -1.5], [2.5, -1, -1.5]]}, {"model": "taxi", "x": 1.5, "z": -2.5, "face": 90, "scale": 0.6}]`
`face` 90 = yandan görünüm; `scale` varsayılan 0.7. Yalnız kaynakta geçen araç eklenir.
Mekân parçaları (`three/props.bin`): `storefront` (bina cephesi, arka plana: `"z": -3.0`), `metro_entrance`, `turnstiles`:
`"props": [{"model": "storefront", "z": -3.0, "face": 0}, {"model": "turnstiles", "x": 0, "z": -1.0}]`
Bunlar genel mekân çizimidir, haberdeki gerçek bina veya istasyon değildir.
Yere düşmüş/yatan figür eklenmez.
`body`: "m" (varsayılan) veya "f"; yalnız kaynakta belirtildiyse "f". `face`: duran figürün yönü, derece (0 = kameraya).

Kurallar:
- Yalnız polisin veya yayın organının bildirdiği akış canlandırılır; bilinmeyen hareket uydurulmaz. Kartlar kaynağa atıflı.
- "Suçlu" denmez: mahkûmiyet yoksa "şüpheli".
- Silah, darbe/ateş anı, yaralanma, kan, kelepçe sahnelenmez; yüz ve tanınabilir ayrıntı yok.
- Reşit olmayan biri karışmışsa figür kullanılmaz (particles: null).

Motoru indirirken `three/poses.bin` de indirilmeli. Yeniden üretmek için `scripts/poses.py` başındaki kullanıma bak (5 erkek + 5 kadın GLB).
`three/groups.bin` de indirilmeli; yeniden üretmek için `scripts/groups.py`.
`three/vehicles.bin` de indirilmeli; yeniden üretmek için `scripts/vehicles.py`.
`three/props.bin` de indirilmeli; yeniden üretmek için `scripts/props.py`.

## Yönetmen düzeltmeleri (4 Aralık 2026 akşamı, onaylı; yukarıdaki yapıyla çelişirse bu geçerli)
- Haber çıkışı 0,6 sn: sahne daire olarak pine kapanır, harita doğrudan sonraki habere uçar (parlama yok, eski yoldan geri dönüş yok). Parçacık süresi = (sahne − 0,6) − 4,8q; ulaşım hattında (sahne − 0,6) − 0,6·sahne.
- Hava fotoğrafı hareketi `aerial.move`: "diag" (çapraz kayma), "turn" (dönerek yaklaşma), "reveal" (yakından açılıp dalma), "along" (yalnız line: ikinci istasyondan birinciye uçuş). Boşsa haber sırasına göre seçilir; art arda aynı hareketi kullanma.
- Parçacık kamerası daha geniş döner ve daha çok yaklaşır; yön `seed` tek/çift sayısına göre değişir.
- Hava bölümü kısa (yaklaşık 6,5 sn, s5 ~195 kare); yorum çipleri yok (`weather.chips: []`). Tek soru ilçe sorusudur.
- Kapanış seslendirmesi yalnız "Follow TONY." (s7 ~84 kare).
- `drv.js`, `out/intro_holo.mp4` varsa son karesini `three/assets/intro_last.jpg` yapar (girişten ilk habere siyah karesiz geçiş). Bu yüzden önce intro.py, sonra drv.js çalıştır.
- Kare sayıları değişince `drv.js range` aralıklarını init çıktısındaki toplama göre güncelle.
- Bilinen zayıflık: sayaç dönerken çok kısa süre ara rakam görünür; parçacık figürleri açılışta sönük.

## Sinematik parçacık sahneleri (4 Aralık 2026, onaylı varsayılan)
`particles: {"kind":"cinema","scene":...,"seed":n}` (three/cinema.js). Kurallar: üç katman (bulanık ön plan, net konu, arkada mekân), alçak kamera, tek ışık vurgusu, tek amaçlı hareket.
- `dots` (rakam haberi, suç istatistiği dahil; insan figürü yok): `from`, `to`, `unit`, `units`; `to < from` fazla noktalar kırmızı düşer, artışta yeniden gelir. 700 üstünde her nokta birden çok vakadır (etiket otomatik).
- `ride` (bisiklet / e-bisiklet / teslimat): `backdrop` "civic" ya da yok.
- `tower` (kira, ofis, emlak): `level` 0–1, rekora yakınlık.
- `platform` (metro, tren, aktarma): insanlar bekler, tren yok.
- `street` (diğer konular): ışıklı tek kapı, geçen insanlar.
- `hit` (0–1, isteğe bağlı, `dots` ve `ride`): dönüm anının sahne içindeki yeri.
Olay anı, silah, yaralanma gösterilmez. Rol renkli polis / şüpheli / mağdur anlatımı gereken haberde eski `incident` türü kullanılır. Reşit olmayan karışmışsa `particles: null`.

## Habere özel parçacık sahneleri ve yönetmen kurgusu (5 Aralık 2026, Cicero onayladı; varsayılan)
Cicero'nun geri bildirimi: genel sahneler (`street`, `tower`, `dots`, `platform`) "haberden bağımsız" ve "yapay" duruyordu. Kural: **her parçacık sahnesi o haberin kendi nesnelerini, tabelalarını ve tarihlerini göstermeli** ve sahne başına 2–3 çekimlik yönetmen kurgusuyla anlatılmalı. Genel sahneler yalnız habere özel tip uymazsa yedek.
- Yönetmen aracı `shots(u,dur,[{t,from,to,look,look2,off,focus,rack,fov}])` (cinema.js): `t` çekimin sahne içi başlangıcı (0–1), çekimler arası sert kesme, çekim başına tek hareket, hafif el kamerası titreşimi; `focus:[a,b]` + `rack` ile odak kaydırma (ön plandan konuya).
- Kurgu kalıbı: geniş plan (mekân) → orta/alçak plan (konu, bulanık ön plan) → detay planı (tabela, tarih, yazı). Kısa sahnede (< 4 sn) 2 çekim.
- Yardımcılar: `words(str,x,y,z,h,renk,gain)` noktalardan yazı (sokak adı, kurum adı, hat no, tarih); `rect`, `ring`, `disc`, `box`; `gain(obj,v)` ile yanıp sönme (sinyal, çakar).
- Hazır tipler: `crash` (`signs:[sokak1,sokak2]`; kavşak, ıslak asfalt, sinyal, emniyet şeridi, uzakta kırmızı-mavi ışık; SUV ve motosiklet ayrı duruyor; araç tipi haberde geçene göre değiştirilir), `housing` (`title`, `month`, `day`; konut blokları, su depoları, koparılan takvim yaprağı), `film` (`board`; klaket kapanır, kamera rayı, boom, monitör), `shuttle` (`line`, `bus`; üstü çizili hat simgesi, "NO TRAINS", bariyerli metro girişi, yanaşan servis otobüsü).
- Yeni haber türü için aynı dilde yeni tip yaz: haberin somut nesnesi + yeri + tarihi/sayısı. Olay anı, silah, yaralanma, yerde figür, kelepçe yok; araç yalnız haberde geçiyorsa; insan figürü anonim ve haber kişisini temsil etmez.
- Kadraj: kullanılabilir bant kabaca karenin %27–%57'si (üstte manşet, altta kart ve altyazı). Konuyu bu banda sığdır; `off` artı değer görüntüyü yukarı, eksi aşağı kaydırır. Her çekimden en az bir test karesi al (`drv.js still`) ve manşet/kart çakışmasını kontrol et.
- Render süresi değişmedi (iki paralel yarı ~6 dk).

## Dersler (5 Aralık 2026)
- `dots` yükselen sayıda (from < to) noktalar amber, düşende kırmızı (cinema.js). Kamera biraz uzaklaştırıldı, etiket y 520: manşet ve kartla çakışmıyor. Sıfırdan dolan sayı için `from:0`, `hit:0.02` (yoksa sahne başta boş kalıyor).
- Odometre `odoAt` kart `at` değerinden en çok 0,1 sn sonra olsun; yoksa kartta "000" bekliyor.
- Seslendirme uzun çıkarsa kurguda `atempo=1.045` doğal kalıyor; altyazı ve sahne zamanlarını aynı oranla böl.
- ElevenLabs üretim sonucu (creative_get_flow_run_status) kelime zamanlarını veriyor; ayrıca transkripsiyon gerekmedi.
- Hafta sonu metro için resmi kaynak: mta.info "MTA Weekender" yazısı (hat simgeleri metinde düşebiliyor; ikinci kaynakla eşleştir).
- Yalnız parçacık sahnesi değişirse o kare aralığını yeniden render edip son kodlamada trim+concat ile yerleştirmek yeterli.
- NWS MapClick adresini arama sonucundan al; elle yazılan koordinatlı adres izin istiyor ve zamansız oturumda takılıyor.

## Standart parçacık sinematografisi (5 Aralık 2026, Cicero onayladı: bütün reels'lerde; yukarıdakilerle görünüm konusunda çelişirse bu geçerli)
Referans kod: `engine/reference/particle-chase/` (7 sn polis araç kovalamacası). Henüz `cinema.js` tipi değildir; yeni sahneler bu dilde yazılır.
- Nesne: koyu dolu gövde + parlak kenar çizgisi + yüzey parçacığı; şekil net okunur.
- Renk: şüpheli kırmızı, polis mavi, siviller gri (mağdur beyaz).
- Işık: toplamalı parlama, renkli zemin havuzu, far/stop/tepe lambası.
- Çevre: gece sokağı, tel kafes binalar, sokak lambaları, akan şeritler, sis.
- Hareket: dönen tekerler, şerit değiştirme, kıvrılan egzoz parçacıkları, ışık izi.
- Kamera: tek akışta alçak takip -> yana geçiş -> yükselip uzaklaşma. (Habere özel sahnelerdeki sert kesmeli kurgu yerine bu akış denenir.)
- Etik kurallar aynen geçerli: gerçek haberde güzergâh, araç sayısı ve tipi yalnız kaynağa göre; çarpışma, silah, yaralanma yok; illüstrasyon etiketi zorunlu.

## `chase` sahne tipi (5 Aralık 2026; yukarıdaki "henüz cinema.js tipi değildir" notunun yerini alır)
`particles: {"kind":"cinema","scene":"chase","seed":2,"police":1,"traffic":0,"weave":false}`
- Yalnız kaynakta araçlı kovalamaca/takip geçen haberde. `police` 1 veya 2, `traffic` 0–3, `weave: true` yalnız şerit değiştirme/zikzak bildirilmişse.
- Araçlar genel çizimdir (tek sedan gövdesi); haber SUV, motosiklet vb. diyorsa bu tip uymaz, yeni gövde gerekir.
- Çarpışma, silah, insan figürü yok; reşit olmayan karışmışsa `particles: null`. İllüstrasyon etiketini motor çizer.

## Detay seviyesi (5 Aralık 2026, Cicero istedi: her reels videosunda, konuya göre; sade çizim kurallarının yerine geçer)
- Her sahnenin ana nesnesi habere özel kurulur: `cinema.js` içinde `detail()` (`add(geometri, noktaSayısı, renk, parlaklık)` → `done(grup)`). Örnek: `sedan()`.
- Ana nesne başına yaklaşık 100 bin nokta; arka plan sade kalır. Işık, arka nokta gizleme ve hafif zemin yansıması yardımcıdan gelir.
- Şu an yalnız `chase` bu seviyede. `crash`, `housing`, `film`, `shuttle`, `ride` ve diğerleri eski çizimde: haberde kullanılacaksa ana nesnesini `detail()` ile yeniden kur ve test karesi al.
- İnsan figürleri bu yöntemle henüz denenmedi.
- Nesne bu seviyede kurulamadıysa teslim mesajında açıkça söyle.

## Ken Burns yönetmenliği (`kind: "kenburns"`, 5 Aralık 2026, Cicero istedi ve motora kalıcı eklenmesini söyledi)
Yeni haber sahnelerinde varsayılan yönetmenlik budur; kamera, kurgu ve sahne tasarımında yukarıdaki sert kesmeli yönetmen kurgusunun yerine geçer. Kod: `three/kenburns.js`. Kullanım: `"particles":{"kind":"kenburns","scene":"crash","seed":4}`.

- Her haber için sıfırdan bir tablo yazılır (yeni mekân, yeni anlatım). Eski sahneye eklenti yapılmaz. Dosyadaki dört sahne 5 Aralık 2026 haberlerine özeldir (tabela adları, tarih, sayılar kodun içinde); `signs`/`day` gibi ayarlar okunmaz. Yeni habere olduğu gibi kullanılmaz.
- Kamera: ağır kaydırma ve uzaklaşma/yakınlaşma, uzun odak (FOV 28). Sarsıntı, patlama, sert kesme yok. Planlar yumuşak geçişle (en çok 0.35 sn yarım pencere) bağlanır.
- Plan tanımı: `{t, a:{c,w,yaw,pitch}, b:{...}, ap}`; `t` sahnenin oranı (0-1), `c` bakılan nokta, `w` kadraja sığan genişlik (m). Anlatım sırası seslendirmeyle eşlenir: detay → bütün, ya da bir nesneden diğerine.
- Kadraj: konu başlık ile kartlar arasındaki bantta kalır (tasarım y yaklaşık 500-1100). Test karesinde başlık ve kart altında kalan önemli ayrıntı düzeltilir.
- Tek hareket kaynağı kamera ve ışıktır (lamba yanması, kare kare aydınlanma). `tick(u,f)` bunun için.
- Sayı anlatılıyorsa nesne sayısı gerçek sayıya eşit olur (255 proje = 255 kare).
- Etik sınırlar aynen geçerli: olay anı, yaralanma, silah, hareket ettirilen kaza aracı yok; bu tablolarda insan figürü yok. Mekânlar temsilidir; "ILLUSTRATION · NOT THE EVENT" etiketi kalır.
- Render süresi eskisinden uzundur (yazılım WebGL, geçişlerde kare iki kez çizilir; bu ortamda kare başına yaklaşık 0.3-3 sn). Parçaları iki paralel işte ve `nohup` ile al.

## Kalite standardı: her Reel'de (5 Aralık 2026, Cicero istedi)
Cicero: her Reel bu kalitede olacak — detaylı sahne, sinematik, Ken Burns tarzı. Ölçü: `three/kenburns.js` içindeki dört sahne.
- Her parçacık sahnesi konuya özel yazılır: asıl nesne ayrıntılı (yüzeyden örneklenmiş, ışıklı), mekân katmanlı (arka plan, ışık, hava), tabela/tarih/sayı sahnenin içinde.
- Kamera ve kurgu: yukarıdaki Ken Burns kuralları. Eski `cinema.js` genel sahneleri yeni Reel'de kullanılmaz.
- Teslimden önce her plandan test karesi bakılır. Bu seviyede kurulamayan sahne olursa teslim mesajında açıkça söylenir.
