# Premier grafik üretimi
`python3 tools/render_editorial_r67.py` mevcut makale içi özetlerden SVG yedekleri üretir. Etkileşimli görünümde D3 ölçekleri, GSAP ve ScrollTrigger kullanılır; JavaScript veya hareket desteği yoksa içerik okunabilir kalır.

Tasarım referansları: ggshakeR plot_pizza (Harsh Krishna / Ryo Nakagawara), mplsoccer PyPizza (Andrew Rowlinson), Ben Griffis’in scouting karşılaştırmaları ve Edd Webster’ın Pass-Flow çalışması. Sonuncusu pas başlangıç ve bitiş koordinatı gerektirdiğinden mevcut özetlerden pas akışı türetilmez. Grafiklerde veri kapsamları birbirine karıştırılmaz.
