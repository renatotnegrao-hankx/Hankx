/* Hankx — ponte com o app Android nativo (Capacitor): anúncios (AdMob) e assinatura (Google Play).
   Fora do app nativo (site, PWA, app antigo da Play) este arquivo não faz nada. */
(function () {
  const C = window.Capacitor;
  const IS = !!(C && C.isNativePlatform && C.isNativePlatform());
  const N = { is: IS };
  window.HX_NATIVE = N;
  if (!IS) return;
  const CFG = window.HANKX_CONFIG || {};
  const AD = CFG.admob || {};
  const AdMob = C.registerPlugin('AdMob');
  N.buy = C.registerPlugin('NativePurchases');
  let ready = null, bannerOn = false, busy = false, count = 0, lastInter = 0;

  function setAdHeight(h) { try { document.documentElement.style.setProperty('--adh', (h || 0) + 'px'); } catch (e) {} }

  function init() {
    if (ready) return ready;
    ready = (async () => {
      await AdMob.initialize({ initializeForTesting: !!AD.testing });
      // consentimento (LGPD/GDPR) — mostra o formulário só quando o Google exigir
      try {
        let info = await AdMob.requestConsentInfo();
        if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
        if (info && info.canRequestAds === false) return false;
      } catch (e) { /* sem formulário: segue */ }
      try { await AdMob.addListener('bannerAdSizeChanged', s => setAdHeight(s && s.height)); } catch (e) {}
      return true;
    })().catch(e => { console.warn('AdMob', e); return false; });
    return ready;
  }

  async function showBanner() {
    if (bannerOn || !AD.banner) return;
    bannerOn = true;
    try {
      const tb = document.getElementById('tabbar');
      const margin = tb ? Math.round(tb.getBoundingClientRect().height) : 64;
      await AdMob.showBanner({ adId: AD.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin, isTesting: !!AD.testing });
      document.body.classList.add('has-ad');
    } catch (e) { bannerOn = false; console.warn('banner', e); }
  }
  async function hideBanner() {
    if (!bannerOn) return;
    bannerOn = false;
    try { await AdMob.removeBanner(); } catch (e) {}
    document.body.classList.remove('has-ad'); setAdHeight(0);
  }

  /** Liga/desliga os anúncios conforme o plano (chamado a cada tela desenhada). */
  N.syncAds = async function (on) {
    if (busy) return; busy = true;
    try {
      if (on) { if (await init()) await showBanner(); } else await hideBanner();
    } finally { busy = false; }
  };

  /** Anúncio de tela cheia: a cada 6 lançamentos salvos e no máximo 1 a cada 5 minutos. */
  N.tick = async function () {
    if (!bannerOn || !AD.interstitial) return;
    if (++count % 6 !== 0 || Date.now() - lastInter < 5 * 60 * 1000) return;
    try {
      await AdMob.prepareInterstitial({ adId: AD.interstitial, isTesting: !!AD.testing });
      await AdMob.showInterstitial(); lastInter = Date.now();
    } catch (e) { console.warn('interstitial', e); }
  };

  /** Tela de privacidade/consentimento de anúncios (Ajustes). */
  N.privacy = async function () {
    try { await init(); await AdMob.showPrivacyOptionsForm(); } catch (e) {}
  };
})();
