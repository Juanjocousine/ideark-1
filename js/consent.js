/* Ideark consent + tags (Consent Mode v2) */
(function () {
  var KEY = "id_consent";
  var cfg = window.IDEARK_CONFIG || {};

  if (cfg.gscVerification) {
    var meta = document.createElement("meta");
    meta.name = "google-site-verification";
    meta.content = cfg.gscVerification;
    document.head.appendChild(meta);
  }

  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    wait_for_update: 500
  });

  var tagsLoaded = false;
  function loadTags() {
    if (tagsLoaded) return;
    tagsLoaded = true;

    if (cfg.gtm) {
      var gtm = document.createElement("script");
      gtm.async = true;
      gtm.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(cfg.gtm);
      document.head.appendChild(gtm);
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    }

    if (cfg.ga4 || cfg.googleAdsId) {
      var ga = document.createElement("script");
      ga.async = true;
      ga.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.ga4 || cfg.googleAdsId);
      document.head.appendChild(ga);
      gtag("js", new Date());
      if (cfg.ga4) gtag("config", cfg.ga4, { anonymize_ip: true });
      if (cfg.googleAdsId) gtag("config", cfg.googleAdsId);
    }
  }

  function loadMeta() {
    if (!cfg.metaPixel || window.fbq) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", cfg.metaPixel);
    fbq("track", "PageView");
  }

  function apply(granted) {
    gtag("consent", "update", {
      ad_storage: granted ? "granted" : "denied",
      ad_user_data: granted ? "granted" : "denied",
      ad_personalization: granted ? "granted" : "denied",
      analytics_storage: granted ? "granted" : "denied"
    });
    if (!granted) return;
    loadTags();
    loadMeta();
  }

  document.addEventListener("click", function (ev) {
    var boton = ev.target && ev.target.closest && ev.target.closest("#id-consent-reset");
    if (!boton) return;
    localStorage.setItem(KEY, "0");
    location.reload();
  });

  var saved = localStorage.getItem(KEY);
  if (saved === "1") { apply(true); return; }
  if (saved === "0") { apply(false); return; }

  var style = document.createElement("style");
  style.textContent = "#id-cookie-banner{position:fixed;left:0;right:0;bottom:0;z-index:300;background:rgba(8,12,20,.97);border-top:1px solid rgba(255,255,255,.08);padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between;font-family:DM Sans,sans-serif;font-size:.84rem;color:#e8edf5}#id-cookie-banner p{margin:0;flex:1;min-width:180px;line-height:1.45;color:#8a96a8}#id-cookie-banner a{color:#00e5ff}#id-cookie-banner .id-cookie-actions{display:flex;gap:8px;flex-shrink:0}#id-cookie-banner button{font:inherit;font-weight:700;cursor:pointer;border-radius:8px;padding:9px 16px}#id-consent-reject{background:transparent;border:1px solid rgba(255,255,255,.2);color:#e8edf5}#id-consent-accept{background:#00e5ff;border:0;color:#080c14}#id-cookie-banner button:focus-visible,#id-cookie-banner a:focus-visible{outline:2px solid #00e5ff;outline-offset:3px}html.id-cookie-pad{scroll-padding-bottom:var(--id-cookie-h,88px)}body.id-cookie-pad{padding-bottom:var(--id-cookie-h,88px)}body.id-cookie-pad .wa-float,body.id-cookie-pad .i2-wa{bottom:calc(var(--id-cookie-h, 88px) + 14px)}body.id-cookie-pad .cbo-button{bottom:calc(var(--id-cookie-h, 88px) + 78px) !important}@media (max-width:700px){#id-cookie-banner{flex-direction:column;align-items:stretch;padding:10px 12px calc(10px + env(safe-area-inset-bottom));gap:8px}#id-cookie-banner .id-cookie-actions{width:100%}#id-cookie-banner .id-cookie-actions button{flex:1}}";
  document.head.appendChild(style);

  var b = document.createElement("div");
  b.id = "id-cookie-banner";
  b.setAttribute("role", "dialog");
  b.setAttribute("aria-label", "Cookies");
  b.innerHTML = '<p>Usamos cookies para medir visitas. <a href="/cookies">Política de cookies</a></p><div class="id-cookie-actions"><button type="button" id="id-consent-reject">Rechazar</button><button type="button" id="id-consent-accept">Aceptar</button></div>';

  function syncCookieSpace() {
    if (!b.isConnected) return;
    var h = Math.ceil(b.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--id-cookie-h", h + "px");
    document.documentElement.classList.add("id-cookie-pad");
    document.body.classList.add("id-cookie-pad");
  }

  function closeBanner() {
    b.remove();
    document.documentElement.classList.remove("id-cookie-pad");
    document.body.classList.remove("id-cookie-pad");
    document.documentElement.style.removeProperty("--id-cookie-h");
  }

  function mount() {
    if (!document.body) return document.addEventListener("DOMContentLoaded", mount);
    document.body.appendChild(b);
    syncCookieSpace();
    if (window.ResizeObserver) new ResizeObserver(syncCookieSpace).observe(b);
    window.addEventListener("resize", syncCookieSpace);
    document.getElementById("id-consent-accept").onclick = function () {
      localStorage.setItem(KEY, "1"); apply(true); closeBanner();
    };
    document.getElementById("id-consent-reject").onclick = function () {
      localStorage.setItem(KEY, "0"); apply(false); closeBanner();
    };
  }
  mount();
})();
