# Saha deneyimi R68
Beş grafik türü, üç görünüm oranı: 16:9, 1:1, 9:16. Aynı veri ve hareket çekirdeği kullanılır. HTML sayfaları farklı giriş noktalarıdır; grafik motorları çoğaltılmaz.

## Şu anki veri
Galatasaray – FC Barcelona, 13.10.2026 SportsBase kesiti. Şutlar 5 m hücrelerde toplulaştırılır. Alan Dokusu 3 bölge × 5 koridoru ve 5 m pas yoğunluğunu gösterir. Pas Ağı çizgileri, oyuncuların ortalama pas başlangıçları arasındaki **konumsal yakınlıktır**; gerçekleşmiş pas alışverişi değildir. Pas bitişi ve xG yoktur; uydurulmaz. En çok pas kaydı olan 11 oyuncu, ilk 11 ile eşanlamlı değildir. Maç Özeti'ndeki skor gol kayıtlarıdır.

## Kaynaklar
- Harsh Krishna / ggshakeR: saha üzerinde frekans ve karşılaştırmalı radyal sunum ilkeleri; yönü bilinmeyen pas için sonar oluşturulmaz.
- Edd Webster / Pass-Flow: yönlü akış fikri; gerçek pas bitişi bulunmadığından yalnızca konumsal yakınlık çizilir.
- Ryo Nakagawara / soccer_ggplots: tutarlı küçük grafikler ve tipografi.
- Andrew Rowlinson / mplsoccer: Python'da Pitch ile gerçek veri yedekleri ve sosyal kartlar üretilir.
- Ben Griffis: rol profili ve aynı ölçekte karşılaştırma yaklaşımı. Bu örnek takım içi ham maç toplamıdır, lig yüzdeliği değildir.
- HPAnalytic atölye çekirdeği: hpa-workshop-core-r68.mjs; gözlenen ortalama pas başlangıçlarının dış sınırı için kullanılır.

## Hareket
Ortak hpa-motion-kit-r68.mjs: üç katmanlı parallax, yörünge, sayaç, kısa açılış, kamera yaklaşma/uzaklaşma, yerel sarsıntı, ripple, eğim, manyetik hover ve hedef durumu. CSS: hafif tarama, vinyet, köşe nabzı, nefes ve dekoratif halo. Veri koordinatları sürüklenmez. Hareket durdurulabilir, azaltılmış hareket ve görünürlük dikkate alınır. WebGL zorunlu değildir.

## Diğer beş tür
Isı haritası, karşılaştırma kartı, diziliş: sıradaki üretim adayları. xG zaman çizelgesi ve pas zinciri, uygun xG veya doğrulanmış sıralı pas ilişkisi verisi gelene kadar bekler. 10 türün 10'u hazır değildir.

## Yeniden üretim
Önce build_spatial_r68.py ve build_t1_r68.py komutlarına yetkili yerel CSV yollarını verin. Ardından render_spatial_r68.py ve render_spatial_social_r68.py çalıştırılır. Yayın ağacına ham CSV kopyalanmaz.
