# HPAnalytic Grafik Skalası R118

- `players.json`: SportsBase oyuncu maç tablolarından son 12 oynanan kayıt; müsabaka filtresi yoktur. Her ölçü için kayıt/dakika kapsamı ayrı. Üç bölgedeki müdahalesiz pas alışları ve şut sonuçları yalnızca toplamla tam uzlaşan satırlardan.
- `topography.json`: Galatasaray–Barcelona seçili aksiyon etiketleri. Sabit kaynak ekseninde 24×15 hücre, pozitif/negatif etiket neti; aynı fiziksel olay birden fazla etikete sahip olabilir. Oyuncu veya başka maça aitmiş gibi kullanılmaz.
- `metrica.json`: Metrica Sample Game 1 anonim event/tracking. 105×68 m; takım/yarı yönü şutlardan türetilip kontrol edildi. 775 kullanılabilir pas vektörü; kadro kesitlerinde 11 takip edilen oyuncu. Alıcı, pas kaynağındaki alıcıdır; çizgi topun uçuş izi değildir. Şutların xG'si yok; altıgen boyası şut sayısını gösterir. Metrica örnekleri gerçek Premier oyuncularıyla özdeş değildir.

Kaynak SHA-256 değerleri JSON içinde. Ham dosyalar pakete dahil edilmez. Üretim:
`python tools/build_premier_visual_r118.py --workbooks <authorized-folder>`
`python tools/build_visual_scale_r118.py --events <events.csv> --home <home.csv> --away <away.csv> --sportsbase <authorized.csv>`
Metrica: https://github.com/metrica-sports/sample-data
Doğrulama: `node .github/scripts/test-visual-scale-r118.cjs`
