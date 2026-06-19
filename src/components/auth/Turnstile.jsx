import { useEffect, useRef } from 'react';

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve(true);
    s.onerror = () => { scriptPromise = null; resolve(false); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * Cloudflare Turnstile widget. Renders nothing if no site key is provided (so dev/local and
 * un-provisioned deploys behave normally). Calls onToken(token) on success and onToken(null)
 * when the token expires or errors. Exposes window-level reset via the cloudflare API.
 *
 * @param siteKey public Turnstile site key (VITE_TURNSTILE_SITE_KEY)
 * @param onToken (token|null) => void
 * @param theme   'auto' | 'light' | 'dark'
 */
export default function Turnstile({ siteKey, onToken, onError, theme = 'auto' }) {
  const ref = useRef(null);
  const widgetId = useRef(null);
  // Keep the latest callbacks without re-rendering the widget.
  const cb = useRef(onToken);
  cb.current = onToken;
  const errCb = useRef(onError);
  errCb.current = onError;

  useEffect(() => {
    if (!siteKey) return undefined;
    let cancelled = false;
    // If the script/widget never loads in a few seconds (blocked, offline, misconfig), surface it.
    const loadTimer = setTimeout(() => { if (!widgetId.current) errCb.current?.(); }, 9000);
    loadScript().then((ok) => {
      if (!ok) { errCb.current?.(); return; }
      if (cancelled || !ref.current || !window.turnstile) return;
      widgetId.current = window.turnstile.render(ref.current, {
        sitekey: siteKey,
        theme,
        callback: (token) => cb.current?.(token),
        'expired-callback': () => cb.current?.(null),
        'error-callback': () => { cb.current?.(null); errCb.current?.(); },
      });
    });
    return () => {
      clearTimeout(loadTimer);
      cancelled = true;
      try { if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current); } catch { /* ignore */ }
    };
  }, [siteKey, theme]);

  if (!siteKey) return null;
  return <div ref={ref} className="mt-3 flex justify-center min-h-[65px]" />;
}

/** Reset all Turnstile widgets on the page (tokens are single-use; call after a failed submit). */
export function resetTurnstile() {
  try { window.turnstile?.reset(); } catch { /* ignore */ }
}
