/**
 * HPAnalytic — GDI-001 Android Paylaşım Menüsü, Web Share API ve Bağlantı Kopyalama Modülü
 * Özellikler:
 * - Android Chrome / WebView sistem paylaşım sayfası (navigator.share + navigator.canShare)
 * - İsteğe bağlı doğrulanmış OG/grafik dosya paylaşımı (files: [File])
 * - UTM temizleyici + Clipboard API + Legacy execCommand('copy') yedeği
 * - Marka standartlarına uyumlu erişilebilir (44x44px dokunmatik hedef, ARIA canlı bildirim) arayüz
 */

export function buildShareUrl(rawUrl, { source = 'hpanalytic_share', medium = 'web_share', campaign = '' } = {}) {
  const url = new URL(rawUrl || (typeof window !== 'undefined' ? window.location.href : 'https://hpanalytic.com/'));
  // Remove tracking noise before attaching clean attribution
  ['fbclid', 'gclid', 'msclkid'].forEach((k) => url.searchParams.delete(k));
  if (source) url.searchParams.set('utm_source', source);
  if (medium) url.searchParams.set('utm_medium', medium);
  if (campaign) url.searchParams.set('utm_campaign', campaign);
  return url.toString();
}

export async function copyLinkToClipboard(text, doc = typeof document !== 'undefined' ? document : null) {
  const value = String(text || '').trim();
  if (!value) return { ok: false, method: 'none', error: 'EMPTY_URL' };

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return { ok: true, method: 'clipboard_api', url: value };
    }
  } catch {
    // Fallback to textarea selection (Android WebView / HTTP context)
  }

  if (doc && doc.body) {
    const ta = doc.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    doc.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, value.length);
    const copied = typeof doc.execCommand === 'function' ? doc.execCommand('copy') : false;
    doc.body.removeChild(ta);
    if (copied) {
      return { ok: true, method: 'exec_command_fallback', url: value };
    }
  }

  return { ok: false, method: 'unavailable', error: 'CLIPBOARD_UNAVAILABLE' };
}

export async function triggerNativeOrFallbackShare({
  title,
  text,
  url,
  files = [],
  campaign = 'gdi_001',
  onFeedback = () => {},
} = {}) {
  const cleanUrl = buildShareUrl(url, { source: 'android_share_sheet', medium: 'native_share', campaign });
  const sharePayload = {
    title: String(title || 'HPAnalytic'),
    text: String(text || ''),
    url: cleanUrl,
  };

  const hasNavigatorShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  if (hasNavigatorShare) {
    try {
      if (files && files.length > 0 && typeof navigator.canShare === 'function' && navigator.canShare({ files })) {
        await navigator.share({ ...sharePayload, files });
        onFeedback({ status: 'shared_with_media', method: 'web_share_files', url: cleanUrl });
        return { status: 'shared_with_media', method: 'web_share_files', url: cleanUrl };
      }
      await navigator.share(sharePayload);
      onFeedback({ status: 'shared', method: 'web_share_api', url: cleanUrl });
      return { status: 'shared', method: 'web_share_api', url: cleanUrl };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        onFeedback({ status: 'cancelled', method: 'web_share_api', url: cleanUrl });
        return { status: 'cancelled', method: 'web_share_api', url: cleanUrl };
      }
      // Fall through to clipboard copy on unexpected error
    }
  }

  const copyUrl = buildShareUrl(url, { source: 'copy_link', medium: 'clipboard', campaign });
  const copyRes = await copyLinkToClipboard(copyUrl);
  if (copyRes.ok) {
    onFeedback({ status: 'copied', method: copyRes.method, url: copyUrl });
    return { status: 'copied', method: copyRes.method, url: copyUrl };
  }

  onFeedback({ status: 'failed', method: 'none', url: copyUrl });
  return { status: 'failed', method: 'none', url: copyUrl };
}

export function mountHpaShareBar(container, options = {}) {
  if (!container) throw new Error('Paylaşım çubuğu için geçerli bir DOM kapsayıcısı gerekli.');

  container.classList.add('hpa-share-bar');
  container.innerHTML = `
    <button type="button" class="hpa-share-btn hpa-share-btn--native" data-hpa-action="native-share" aria-label="Android ve sistem paylaşım menüsünü aç">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
      </svg>
      <span>Paylaş</span>
    </button>
    <button type="button" class="hpa-share-btn hpa-share-btn--copy" data-hpa-action="copy-link" aria-label="Makale bağlantısını panoya kopyala">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="9" y="9" width="13" height="13" rx="1"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>
      </svg>
      <span>Bağlantıyı Kopyala</span>
    </button>
    <span class="hpa-share-status" role="status" aria-live="polite"></span>
  `;

  const statusEl = container.querySelector('.hpa-share-status');
  const setStatus = (msg) => {
    if (statusEl) statusEl.textContent = msg;
  };

  container.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-hpa-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-hpa-action');

    if (action === 'native-share') {
      const res = await triggerNativeOrFallbackShare({
        ...options,
        onFeedback: (info) => {
          if (info.status === 'copied') setStatus('Bağlantı panoya kopyalandı.');
          else if (info.status === 'shared' || info.status === 'shared_with_media') setStatus('Paylaşıldı.');
          else if (info.status === 'cancelled') setStatus('');
          else setStatus('Paylaşım başlatılamadı.');
        },
      });
      return res;
    }

    if (action === 'copy-link') {
      const copyUrl = buildShareUrl(options.url, {
        source: 'copy_link',
        medium: 'clipboard',
        campaign: options.campaign || 'gdi_001',
      });
      const res = await copyLinkToClipboard(copyUrl);
      setStatus(res.ok ? 'Bağlantı kopyalandı.' : 'Kopyalama başarısız.');
      return res;
    }
  });

  return container;
}
