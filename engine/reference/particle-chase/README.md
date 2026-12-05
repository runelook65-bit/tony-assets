# Parçacık sinematografi referansı (polis araç kovalamacası)
Çalıştırma: bu klasörde `npm i three playwright@1.63.0`, sonra
- `node render.js still x 0.8 3.4 5.2` (test kareleri -> s2/)
- `node render.js all x` (210 kare -> f_chase/)
- `ffmpeg -framerate 30 -i f_chase/%04d.jpg -c:v libx264 -crf 20 -pix_fmt yuv420p out.mp4`

`morph.html` + `render-morph.js`: curl noise akışı ve figürden yazıya dönüşüm testi (`node render-morph.js all new`).
Inter fontları sistemde kurulu olmalı. Henüz `episode.json` akışına bağlı değildir.
