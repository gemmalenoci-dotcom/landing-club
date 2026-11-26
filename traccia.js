/* Tracciamento Unlike: banner cookie + pixel Meta + Microsoft Clarity + Google Analytics
   Online su https://academy.unlikeacademy.it/traccia.js (repo landing-club), fonte unica: questo file
   Nelle pagine: <script src="https://academy.unlikeacademy.it/traccia.js?v=1" defer></script>
   Si aggiunge con _scripts-comuni/aggiungi_traccia.py <cartella-del-sito>
   Opzioni sul tag script:
     data-risorsa="cervello"  nome che finisce negli eventi (di base: il sottodominio)
     data-lead="no"           niente Lead automatico all'invio dei moduli (es. aree clienti)
     data-pixel / data-clarity / data-ga   per usare altri ID (es. Stratego), vuoto = spento
     data-spa="si"            app che cambiano pagina senza ricaricare (es. Circle): PageView a ogni cambio
   Niente parte prima di «Accetta». La scelta vale per tutti i sottodomini (cookie ul_cookie)
   Le pagine che hanno già il loro banner (#ckb: entra, capcut, mentoring, home WordPress) tengono
   il loro pixel e i loro eventi: lo script aggiunge solo Clarity e Analytics e allinea la scelta
   In locale (localhost) o con ?traccia=prova non carica niente di vero: scrive in console */
(function () {
  if (window.__ulTraccia) return;
  window.__ulTraccia = true;

  var tag = document.currentScript || document.querySelector('script[src*="traccia.js"]');
  function opt(k, d) {
    if (!tag || !tag.hasAttribute('data-' + k)) return d;
    return tag.getAttribute('data-' + k);
  }
  var host = location.hostname;
  var PIXEL = opt('pixel', '558379620509892');
  var CLARITY = opt('clarity', 'x0aagbq5fj');
  var GA = opt('ga', 'G-M2YLEE2P08');
  var RISORSA = opt('risorsa', host.split('.')[0]);
  var LEAD_AUTO = opt('lead', 'si') !== 'no';
  var SPA = opt('spa', 'no') === 'si';
  var POLICY = 'https://www.iubenda.com/privacy-policy/15204920/cookie-policy';
  var PROVA = /^(localhost|127\.0\.0\.1)$/.test(host) || location.protocol === 'file:' || /[?&]traccia=prova\b/.test(location.search);
  var NOBANNER = /[?&]og\b/.test(location.search);
  var DOMINIO = /(^|\.)unlikeacademy\.it$/.test(host) ? '.unlikeacademy.it'
    : /(^|\.)gemmalenoci\.com$/.test(host) ? '.gemmalenoci.com'
    : /(^|\.)stratego\.social$/.test(host) ? '.stratego.social' : '';

  var attivo = false;
  var compat = false;

  function log() {
    if (!PROVA) return;
    try { console.log.apply(console, ['[traccia]'].concat([].slice.call(arguments))); } catch (e) {}
  }

  /* scelta cookie: cookie sul dominio padre (vale per tutti i sottodomini) + localStorage */
  function leggi() {
    var m = document.cookie.match(/(?:^|; )ul_cookie=(si|no)/);
    if (m) return m[1];
    try { var v = localStorage.getItem('ul_cookie'); if (v === 'si' || v === 'no') return v; } catch (e) {}
    return null;
  }
  function scrivi(v) {
    try { localStorage.setItem('ul_cookie', v); } catch (e) {}
    try {
      document.cookie = 'ul_cookie=' + v + '; max-age=31536000; path=/; SameSite=Lax' +
        (location.protocol === 'https:' ? '; Secure' : '') + (DOMINIO ? '; domain=' + DOMINIO : '');
    } catch (e) {}
  }

  /* strumenti */
  function caricaPixel() {
    if (!PIXEL || window.fbq) return;
    if (PROVA) {
      window.fbq = function () { log('fbq', [].slice.call(arguments)); };
    } else {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
        t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    }
    fbq('init', PIXEL);
    fbq('track', 'PageView');
  }
  function caricaClarity() {
    if (!CLARITY || window.clarity) return;
    if (PROVA) {
      window.clarity = function () { log('clarity', [].slice.call(arguments)); };
    } else {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', CLARITY);
    }
    clarity('consentv2', { ad_Storage: 'granted', analytics_Storage: 'granted' });
    clarity('set', 'sito', host);
    clarity('set', 'risorsa', RISORSA);
  }
  function caricaGA() {
    if (!GA || window.gtag) return;
    if (PROVA) {
      window.gtag = function () { log('gtag', [].slice.call(arguments)); };
    } else {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      var s = document.createElement('script');
      s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
      document.head.appendChild(s);
    }
    gtag('js', new Date());
    gtag('config', GA);
  }
  function attiva(conPixel) {
    if (attivo) return;
    attivo = true;
    if (conPixel) caricaPixel();
    caricaClarity();
    caricaGA();
    if (SPA) seguiPagine();
  }

  /* app a pagina singola: PageView a ogni cambio di indirizzo (Analytics lo fa da solo) */
  function seguiPagine() {
    var ultimo = location.pathname + location.search;
    function cambio() {
      var ora = location.pathname + location.search;
      if (ora === ultimo) return;
      ultimo = ora;
      try { if (window.fbq) fbq('track', 'PageView'); } catch (e) {}
    }
    var push = history.pushState;
    history.pushState = function () { var r = push.apply(this, arguments); setTimeout(cambio, 0); return r; };
    window.addEventListener('popstate', cambio);
  }

  /* eventi: stesso nome su Meta, Clarity e Analytics */
  var STANDARD = /^(PageView|Lead|CompleteRegistration|InitiateCheckout|Purchase|Schedule|Contact|ViewContent|Subscribe|StartTrial|AddToCart|Search)$/;
  var NOMI_GA = { Lead: 'generate_lead', CompleteRegistration: 'sign_up', InitiateCheckout: 'begin_checkout', Purchase: 'purchase', Schedule: 'schedule', Contact: 'contact' };
  function evento(nome, dati) {
    if (!attivo || !nome) return;
    dati = dati || {};
    if (!dati.risorsa) dati.risorsa = RISORSA;
    try { if (window.fbq) fbq(STANDARD.test(nome) ? 'track' : 'trackCustom', nome, dati); } catch (e) {}
    try { if (window.clarity) clarity('event', nome); } catch (e) {}
    try { if (window.gtag) gtag('event', NOMI_GA[nome] || nome, dati); } catch (e) {}
  }
  window.ulTraccia = evento;

  function testo(el) {
    return ((el.getAttribute && el.getAttribute('aria-label')) || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  function tipoLink(a) {
    var h = a.href || '';
    if (/club\.unlikeacademy\.it\/join\b/i.test(h)) return ['ClubGratisClick', { fonte: RISORSA }];
    if (/club\.unlikeacademy\.it\/checkout\/|buy\.stripe\.com|checkout\.stripe\.com|paypal\.com\/|unlikeacademy\.com\/(prodotto|checkout|carrello)\/|stan\.store\//i.test(h)) return ['InitiateCheckout', { content_name: testo(a) }];
    if (/calendar\.app\.google|calendly\.com|cal\.com\/|tidycal\.com|zcal\.co/i.test(h)) return ['Schedule', { content_name: testo(a) }];
    if (/wa\.me\/|api\.whatsapp\.com|whatsapp\.com\/send/i.test(h)) return ['Contact', { canale: 'whatsapp' }];
    if (/stratego\.social/i.test(h) && !/stratego\.social$/.test(host)) return ['StrategoClick', { fonte: RISORSA }];
    return null;
  }

  /* clic: data-ev="NomeEvento" su un elemento, oppure riconoscimento dei link */
  document.addEventListener('click', function (e) {
    if (compat) return;
    var el = e.target && e.target.closest ? e.target.closest('[data-ev],a[href]') : null;
    if (!el) return;
    var ev = el.getAttribute('data-ev');
    if (ev) { evento(ev, { content_name: testo(el) }); return; }
    if (el.tagName === 'A') { var t = tipoLink(el); if (t) evento(t[0], t[1]); }
  }, true);

  /* moduli con un campo email: Lead (una volta per pagina) */
  var leadFatto = false;
  document.addEventListener('submit', function (e) {
    if (compat || !LEAD_AUTO || leadFatto) return;
    var f = e.target;
    if (!f || !f.querySelector || !f.querySelector('input[type=email],input[name=email],input[name*=mail]')) return;
    if (f.checkValidity && !f.checkValidity()) return;
    leadFatto = true;
    evento('Lead', { content_name: RISORSA });
  }, true);

  /* banner */
  var CSS = '#ul-ck{position:fixed;left:16px;bottom:16px;z-index:2147483000;max-width:520px;box-sizing:border-box;background:#fff;color:#3B3638;border:1px solid #E4E0D9;border-radius:18px;padding:16px 18px;box-shadow:0 24px 50px -24px rgba(59,54,56,.55);font-family:inherit;text-align:left}' +
    '#ul-ck[hidden]{display:none}' +
    '#ul-ck p{margin:0 0 12px;font-size:13.5px;line-height:1.5;color:#5A5456;font-family:inherit}' +
    '#ul-ck a{color:#CD2471;text-decoration:underline}' +
    '#ul-ck .ul-ck-b{display:flex;gap:10px;justify-content:flex-end}' +
    '#ul-ck button{font-family:inherit;font-weight:800;font-size:14px;line-height:1.1;border:0;border-radius:100px;padding:10px 20px;cursor:pointer;margin:0;width:auto}' +
    '#ul-ck .ul-ck-si{background:#CD2471;color:#fff;box-shadow:3px 4px 0 rgba(34,124,192,.38)}' +
    '#ul-ck .ul-ck-no{background:transparent;color:#3B3638;box-shadow:inset 0 0 0 2px #3B3638}' +
    '@media (max-width:560px){#ul-ck{left:10px;right:10px;bottom:10px;max-width:none;padding:12px 14px}#ul-ck p{font-size:12.5px;line-height:1.4;margin-bottom:10px}#ul-ck .ul-ck-b button{flex:1;padding:10px 12px;font-size:13.5px}}';

  function banner() {
    var d = document.getElementById('ul-ck');
    if (d) { d.hidden = false; return; }
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    d = document.createElement('div');
    d.id = 'ul-ck';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Preferenze cookie');
    var nomi = [PIXEL && 'Meta', CLARITY && 'Microsoft Clarity', GA && 'Google Analytics'].filter(Boolean);
    var elenco = nomi.length > 1 ? nomi.slice(0, -1).join(', ') + ' e ' + nomi[nomi.length - 1] : nomi[0] || 'terze parti';
    d.innerHTML = '<p>Usiamo i cookie di ' + elenco + ' per capire da dove arrivi e come migliorare queste pagine. Li attiviamo solo se accetti · <a href="' + POLICY + '" target="_blank" rel="noopener">Cookie policy</a></p>' +
      '<div class="ul-ck-b"><button type="button" class="ul-ck-no">Rifiuta</button><button type="button" class="ul-ck-si">Accetta</button></div>';
    document.body.appendChild(d);
    d.querySelector('.ul-ck-si').addEventListener('click', function () { scegli('si'); });
    d.querySelector('.ul-ck-no').addEventListener('click', function () { scegli('no'); });
  }
  function scegli(v) {
    scrivi(v);
    var d = document.getElementById('ul-ck');
    if (d) d.hidden = true;
    log('scelta', v);
    if (v === 'si') attiva(true);
  }
  window.ulCookie = { apri: function () { compat ? (document.getElementById('ckb').hidden = false) : banner(); }, scelta: leggi };

  /* pagine col loro banner (#ckb): si tengono pixel ed eventi, qui solo Clarity, Analytics e la scelta condivisa */
  function avviaCompat() {
    var ckb = document.getElementById('ckb');
    if (!ckb) return false;
    compat = true;
    var locale = null;
    try { locale = localStorage.getItem('ul_cookie'); } catch (e) {}
    var cookie = (document.cookie.match(/(?:^|; )ul_cookie=(si|no)/) || [])[1];
    if (!locale && cookie) {
      try { localStorage.setItem('ul_cookie', cookie); } catch (e) {}
      ckb.hidden = true;
    }
    var v = locale || cookie;
    if (v === 'si') { scrivi('si'); attiva(true); }
    else if (v === 'no') scrivi('no');
    var si = document.getElementById('ckSi'), no = document.getElementById('ckNo');
    if (si) si.addEventListener('click', function () { scrivi('si'); attiva(true); });
    if (no) no.addEventListener('click', function () { scrivi('no'); });
    return true;
  }

  function avvia() {
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-cookie],a[href="#cookie"]') : null;
      if (el) { e.preventDefault(); window.ulCookie.apri(); }
    });
    if (avviaCompat()) { log('modo compatibile (#ckb)'); return; }
    var v = leggi();
    if (v === 'si') { scrivi('si'); attiva(true); }
    else if (v !== 'no' && !NOBANNER) banner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
  else avvia();
})();
