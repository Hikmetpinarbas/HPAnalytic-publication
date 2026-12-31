// Takılabilir modül kancaları. Antigravity / Codex ileride bir slota mount sağlayınca bağlanır.
// Slot:  <div data-modul="antigravity" data-durum="HOLD">…</div>
// Kayıt: window.__HPA_MODUL['antigravity'] = { mount(el){ /* kendi verisini getirir */ } };
//        sonra: dispatchEvent(new Event('hpa:modul'))
// Kural: modül ana V3 bus'ını değiştirmez, ikinci seçim yöneticisi kurmaz, aynı source receipt/event_id kullanır.
const R = (window.__HPA_MODUL = window.__HPA_MODUL || {});
async function bagla() {
  for (const el of document.querySelectorAll('[data-modul]')) {
    const ad = el.dataset.modul, m = R[ad];
    if (m && typeof m.mount === 'function' && el.dataset.durum !== 'hazir') {
      try { await m.mount(el); el.dataset.durum = 'hazir'; }
      catch (e) { el.dataset.durum = 'HOLD'; const b = el.querySelector('.modul-bos'); if (b) b.textContent = 'HOLD · ' + e.message; }
    }
  }
}
addEventListener('hpa:modul', bagla);
bagla();
