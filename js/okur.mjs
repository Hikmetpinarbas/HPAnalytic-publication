// Dürüst canlı okur paneli. Üretim telemetri/consent yoksa "henüz yok".
// Sahte kullanıcı/ülke sayısı YOK. Ağ isteği YOK. Kişisel konum YOK. Çok küçük grupta bölge gizli.
const el = document.querySelector('[data-okur]');
if (el) {
  const say = el.querySelector('b'), rozet = el.querySelector('.rozet');
  const yaz = (durum, n, bolge) => {
    el.dataset.canli = durum;
    if (durum === '1') { say.textContent = n + ' okur · ' + bolge + ' bölge'; rozet.textContent = 'CANLI'; }
    else if (durum === 'demo') { say.textContent = n + ' okur · ' + bolge + ' bölge'; rozet.textContent = 'DEMO'; }
    else { say.textContent = 'Canlı okur bilgisi henüz yok'; rozet.textContent = 'HOLD'; }
  };
  // İzinli, gizlilik-odaklı adaptör sözleşmesi (varsa): 5 dk pencere, agregasyon, min örneklem, yuvarlama.
  const a = window.__HPA_OKUR;
  try {
    if (a && a.aggregated === true && a.window_min >= 5 && typeof a.count === 'number' && a.count >= (a.min_sample || 0)) {
      const n = Math.round(a.count / 5) * 5;                 // yuvarlama
      const bolge = (a.count < (a.region_floor || 50)) ? '—' : a.regions; // küçük grupta bölge yok
      yaz(a.demo ? 'demo' : '1', n, bolge);
    } else yaz('yok');
  } catch { yaz('yok'); }
}
