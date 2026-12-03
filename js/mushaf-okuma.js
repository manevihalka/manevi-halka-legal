/* Mushaf okuyucu: misafirin ALDIĞI sayfaları tam ekranda okutur (3 Ara 2026).
   Kaynak: halka.html'deki okuma görünümü (26 Eyl 2026, WEB_HATIM_KATILIMI.md "Web'de okuma")
   olduğu gibi buraya taşındı. Ortak Okuma (js/ortak-hatim.js) bu dosyayı ilk "Oku"
   dokunuşunda yükler. ⚠️ halka.html şimdilik kendi gömülü kopyasını kullanıyor; o da bu
   dosyaya geçmeli (iki okuyucu kalmasın).
   Kapsam BİLEREK dar: yalnız kendi bölümü; serbest gezinme, arama, ses, yer imi YOK.
   ⚠️ Tarayıcıya HİÇBİR ŞEY yazılmaz (yazı boyutu, meal seçimi oturumluk): gizlilik metni
   10. bölüm "yerel depoda tek değer" diyor, doğru kalmalı.
   ⚠️ Açmak ya da kaydırmak hiçbir şeyi tamamlamaz; yalnız kişinin "Tamamladım" dokunuşu
   (onFinish, sayfanın kendi mevcut onay çağrısı).
   Okurken ekran kararmasın diye Wake Lock istenir; destek yoksa sessizce geçilir.
   Renkler sayfadan gelir (Ortak Okuma: --page --paper --ink ...; halka.html: --bg --card ...).
   MHMushafOkuma.open({ start, end, lang, title, sub, confirmed, onFinish, finishLabel,
     doneLabel, loading, surahName, appHref, returnFocus }) */
(function () {
  'use strict';
  if (window.MHMushafOkuma) return;

  // ── Metinler: halka.html ile aynı (26 Eyl 2026) ──────────────────────────
  // Mushaf/meal atıfları uygulamadaki künyeyle aynı; LİSANS İDDİASI YAZILMAZ
  // (Itani'nin CC BY-ND künyesi hariç, o atıf zorunlu).
  var RD = {
    tr: { read:'Sayfaları oku', readNow:'Şimdi oku', page:'Sayfa {p}', meal:'Meal', mealOff:'Kapalı', mealTr:'Türkçe', mealEn:'İngilizce',
          close:'Kapat', smaller:'Yazıyı küçült', larger:'Yazıyı büyüt', finishQ:'Okumayı bitirdin mi?', loadErr:'Metin yüklenemedi. Bağlantını kontrol edip tekrar dene.', retry:'Tekrar dene',
          srcTr:'Meal: Elmalılı Hamdi Yazır', srcEn:'Meal: Talal Itani, ClearQuran.com (CC BY-ND 4.0)',
          appHint:'Sesli dinlemek ve kaldığın yerden devam etmek için', appLink:'uygulamada aç', surah:'{n} Suresi',
          fullOn:'Tam ekran', fullOff:'Tam ekrandan çık', fullHint:'Araçlar için sayfaya dokun' },
    en: { read:'Read your pages', readNow:'Read now', page:'Page {p}', meal:'Translation', mealOff:'Off', mealTr:'Turkish', mealEn:'English',
          close:'Close', smaller:'Smaller text', larger:'Larger text', finishQ:'Finished reading?', loadErr:'Couldn’t load the text. Check your connection and try again.', retry:'Try again',
          srcTr:'Translation: Elmalılı Hamdi Yazır', srcEn:'Translation by Talal Itani, ClearQuran.com (CC BY-ND 4.0)',
          appHint:'To listen to the recitation and pick up where you left off,', appLink:'open the app', surah:'Surah {n}',
          fullOn:'Full screen', fullOff:'Exit full screen', fullHint:'Tap the page for the controls' },
    de: { read:'Deine Seiten lesen', readNow:'Jetzt lesen', page:'Seite {p}', meal:'Übersetzung', mealOff:'Aus', mealTr:'Türkisch', mealEn:'Englisch',
          close:'Schließen', smaller:'Kleinere Schrift', larger:'Größere Schrift', finishQ:'Fertig gelesen?', loadErr:'Der Text konnte nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.', retry:'Erneut versuchen',
          srcTr:'Übersetzung: Elmalılı Hamdi Yazır', srcEn:'Übersetzung von Talal Itani, ClearQuran.com (CC BY-ND 4.0)',
          appHint:'Um die Rezitation zu hören und dort weiterzumachen, wo du aufgehört hast,', appLink:'öffne die App', surah:'Sure {n}',
          fullOn:'Vollbild', fullOff:'Vollbild beenden', fullHint:'Tippe auf die Seite für die Steuerung' },
    fr: { read:'Lire tes pages', readNow:'Lire maintenant', page:'Page {p}', meal:'Traduction', mealOff:'Aucune', mealTr:'Turc', mealEn:'Anglais',
          close:'Fermer', smaller:'Texte plus petit', larger:'Texte plus grand', finishQ:'Lecture terminée ?', loadErr:'Le texte n’a pas pu être chargé. Vérifie ta connexion et réessaie.', retry:'Réessayer',
          srcTr:'Traduction : Elmalılı Hamdi Yazır', srcEn:'Traduction de Talal Itani, ClearQuran.com (CC BY-ND 4.0)',
          appHint:'Pour écouter la récitation et reprendre là où tu t’es arrêté,', appLink:'ouvre l’application', surah:'Sourate {n}',
          fullOn:'Plein écran', fullOff:'Quitter le plein écran', fullHint:'Touche la page pour les commandes' },
    ar: { read:'اقرأ صفحاتك', readNow:'اقرأ الآن', page:'الصفحة {p}', meal:'الترجمة', mealOff:'بدون', mealTr:'التركية', mealEn:'الإنجليزية',
          close:'إغلاق', smaller:'تصغير الخط', larger:'تكبير الخط', finishQ:'هل أتممت القراءة؟', loadErr:'تعذّر تحميل النص. تحقّق من اتصالك ثم أعد المحاولة', retry:'إعادة المحاولة',
          srcTr:'الترجمة: إلمالِلي حمدي يازِر', srcEn:'ترجمة طلال إيتاني، ClearQuran.com (CC BY-ND 4.0)',
          appHint:'للاستماع إلى التلاوة ومتابعة القراءة من حيث توقفت', appLink:'افتح التطبيق', surah:'سورة {n}',
          fullOn:'ملء الشاشة', fullOff:'الخروج من ملء الشاشة', fullHint:'المس الصفحة لإظهار الأدوات' }
  };
  // Meal varsayılanı: KAPALI, her dilde (3 Ara 2026, kullanıcı kararı). Hatimde asıl iş
  // Arapça okumak; okuyucu kesintisiz mushaf akışıyla açılır, meal tek dokunuşla gelir.
  // Seçenekler yalnız telifi temiz iki meal (TR Elmalılı, EN Itani); DE/FR mealleri izin
  // bekliyor. ⚠️ halka.html'nin gömülü kopyasında varsayılan hâlâ tr/en.
  var RD_MEAL_DEFAULT = { tr:null, en:null, de:null, fr:null, ar:null };

  var ICON_CLOSE = 'M6 6l12 12M18 6L6 18';
  var ICON_FS_ON  = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';
  var ICON_FS_OFF = 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5';
  var CSS = ".mhr { position: fixed; inset: 0; z-index: 80; display: flex; flex-direction: column; --s: 1; --r-bg: var(--page, var(--bg, #f7f4ec)); --r-card: var(--paper, var(--card, #fffdf8)); --r-ink: var(--ink, #14231c); --r-sub: var(--body, var(--sub, #4b5a52)); --r-muted: var(--muted, #7a867f); --r-line: var(--line, rgba(20, 35, 28, .10)); --r-line2: color-mix(in srgb, var(--r-ink) 16%, transparent); --r-pdark: var(--green, var(--primary-dark, #1e4d35)); --r-pill: var(--pill, var(--primary, #1e4d35)); --r-soft: var(--mint-bg, var(--mint, var(--soft-green, #e8f2ea))); --r-gold: var(--gold, var(--gold-ink, #8a6a22)); --r-ring: var(--gold-soft, var(--gold, #c9a55a)); --r-disp: var(--display, \"Marcellus\", Georgia, serif); --r-ar: var(--arabic, \"MushafAr\", \"Scheherazade New\", \"Noto Naskh Arabic\", serif); --r-num: \"Onest\", system-ui, -apple-system, sans-serif; --r-sh: 0 18px 40px -30px rgba(10, 30, 20, .45); background: var(--r-bg); color: var(--r-ink); font-family: inherit; opacity: 1; transform: none; transition: opacity .2s ease, transform .24s ease; } .mhr.hidden { display: none; } .mhr.enter { opacity: 0; transform: translateY(14px); } @media (prefers-reduced-motion: reduce) { .mhr { transition: none; } .mhr.enter { transform: none; } } .mhr button { font-family: inherit; cursor: pointer; margin: 0; -webkit-tap-highlight-color: transparent; } .mhr button:focus-visible { outline: 2px solid var(--r-ring); outline-offset: 3px; } .mhr-bar { display: flex; align-items: center; gap: 10px; background: var(--r-card); border-bottom: 1px solid var(--r-line); padding: 10px 12px; padding-top: calc(10px + env(safe-area-inset-top, 0px)); } .mhr-bar .t { flex: 1; min-width: 0; text-align: center; } .mhr-bar .t b { display: block; font-family: var(--r-num); font-size: 15.5px; font-weight: 600; color: var(--r-pdark); } .mhr-bar .t span { display: block; font-size: 12px; color: var(--r-muted); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .mhr-ic { width: 42px; height: 42px; flex: 0 0 auto; padding: 0; border-radius: 999px; background: transparent; border: 1px solid var(--r-line2); color: var(--r-ink); display: flex; align-items: center; justify-content: center; font-family: var(--r-num); font-size: 15px; font-weight: 700; } .mhr-ic svg { width: 20px; height: 20px; } .mhr-sp { width: 42px; flex: 0 0 auto; } .mhr-tools { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; padding: 9px 12px; border-bottom: 1px solid var(--r-line); background: var(--r-card); } .mhr-tools .lbl { font-size: 12.5px; color: var(--r-muted); } .mhr-seg { display: flex; gap: 4px; background: var(--r-bg); border: 1px solid var(--r-line); border-radius: 999px; padding: 3px; } .mhr-seg button { width: auto; padding: 6px 14px; font-size: 13px; border-radius: 999px; background: transparent; color: var(--r-sub); border: none; font-weight: 600; } .mhr-seg button.on { background: var(--r-card); color: var(--r-pdark); box-shadow: var(--r-sh); } .mhr-size { display: flex; gap: 6px; } .mhr-size .mhr-ic { width: 38px; height: 34px; font-size: 13px; } .mhr-body { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; padding: 16px 14px 44px; padding-bottom: calc(44px + env(safe-area-inset-bottom, 0px)); } .mhr-page { max-width: 720px; margin: 0 auto 12px; background: var(--r-card); border: 1px solid var(--r-line); border-radius: 22px; box-shadow: var(--r-sh); padding: 18px 18px 20px; } .mhr-pno { text-align: center; font-family: var(--r-num); font-size: 11.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--r-gold); margin-bottom: 8px; } .mhr-ar { font-family: var(--r-ar); direction: rtl; text-align: right; color: var(--r-ink); font-size: calc(26px * var(--s)); line-height: 2.15; word-spacing: .04em; } .mhr-aya { display: inline-block; min-width: 1.75em; height: 1.75em; line-height: 1.62em; padding: 0 .2em; margin: 0 .12em; border: 1.5px solid var(--r-ring); border-radius: 999px; text-align: center; font-family: var(--r-num); font-size: .5em; color: var(--r-pdark); vertical-align: .35em; } .mhr-sura { text-align: center; margin: 12px 0 6px; padding: 10px 8px; border-top: 1px solid var(--r-line); border-bottom: 1px solid var(--r-line); } .mhr-sura:first-child { margin-top: 0; } .mhr-sura .n { font-family: var(--r-ar); direction: rtl; font-size: calc(22px * var(--s)); color: var(--r-pdark); line-height: 1.8; } .mhr-sura .l { font-size: 12px; color: var(--r-muted); letter-spacing: .06em; } .mhr-bsm { text-align: center; font-family: var(--r-ar); direction: rtl; font-size: calc(22px * var(--s)); line-height: 2; color: var(--r-ink); margin: 4px 0 2px; } .mhr-verse { padding: 10px 0 12px; border-top: 1px solid var(--r-line); } .mhr-verse:first-child, .mhr-sura + .mhr-verse, .mhr-bsm + .mhr-verse { border-top: none; } .mhr-m { font-size: calc(15px * var(--s)); line-height: 1.65; color: var(--r-sub); margin-top: 6px; text-align: start; } .mhr-m .k { font-family: var(--r-num); font-size: .8em; color: var(--r-muted); margin-inline-end: 6px; font-weight: 650; } .mhr-end { max-width: 720px; margin: 22px auto 0; text-align: center; } .mhr-end .q { font-family: var(--r-disp); font-size: 22px; color: var(--r-pdark); margin-bottom: 14px; } .mhr-end .tick { font-size: 14px; font-weight: 650; color: var(--r-pdark); margin-bottom: 10px; } .mhr-end .primary, .mhr-end .ghost, .mhr-state button { display: block; width: 100%; max-width: 420px; margin: 0 auto; padding: 14px 20px; border-radius: 999px; font-size: 15.5px; font-weight: 700; } .mhr-end .primary { background: var(--r-pill); color: #fff; border: none; } .mhr-end .ghost, .mhr-state button { background: transparent; color: var(--r-sub); border: 1px solid var(--r-line2); margin-top: 10px; } .mhr-end .apphint { font-size: 12.5px; color: var(--r-muted); margin-top: 18px; line-height: 1.5; } .mhr-end .apphint a { color: var(--r-pdark); font-weight: 650; text-decoration: none; } .mhr-src { font-size: 11.5px; color: var(--r-muted); margin-top: 16px; line-height: 1.55; } .mhr-state { text-align: center; color: var(--r-muted); font-size: 14px; padding: 48px 16px; } .mhr-state button { width: auto; margin-top: 14px; padding: 10px 20px; }"
    // Tam ekran / odak (3 Ara 2026): üst şerit ve araçlar sayfanın ÜSTÜNE biner ve gizlenir,
    // metin yerinden oynamaz; sayfaya dokununca geri gelir.
    + " .mhr-head { position: relative; z-index: 2; } .mhr-fs svg { width: 19px; height: 19px; }"
    + " .mhr.full .mhr-head { position: absolute; top: 0; left: 0; right: 0; box-shadow: 0 10px 24px -18px rgba(10, 30, 20, .5); transition: transform .22s ease, opacity .22s ease; }"
    + " .mhr.full:not(.chrome) .mhr-head { transform: translateY(-100%); opacity: 0; pointer-events: none; }"
    + " .mhr.full .mhr-body { padding-top: calc(18px + env(safe-area-inset-top, 0px)); }"
    + " .mhr-hint { position: absolute; left: 50%; bottom: calc(22px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 3; background: var(--r-pdark); color: #fff; font-size: 13.5px; font-weight: 600; padding: 9px 16px; border-radius: 999px; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity .3s ease; }"
    + " .mhr-hint.on { opacity: .94; }"
    + " @media (prefers-reduced-motion: reduce) { .mhr.full .mhr-head, .mhr-hint { transition: none; } }";

  var cache = {}, o = null, meal = null, scale = 1, root = null, pushed = false, wake = null, RT = RD.en;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function fmt(s, v) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  function icon(d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('width', '20'); s.setAttribute('height', '20'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p);
    return s;
  }
  function arDigits(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }

  // ── Veri: data/mushaf (build-mushaf-web.mjs), 20'şerli görünen sayfa blokları ──
  function json(url) {
    if (!cache[url]) {
      cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
      cache[url].catch(function () { delete cache[url]; });
    }
    return cache[url];
  }
  function blockUrl(kind, v) { return '/data/mushaf/' + kind + '/' + ('0' + Math.floor((v - 1) / 20)).slice(-2) + '.json'; }
  /** [a..b] sayfalarının ayetleri: { "<v>": [[key, text], …] }. */
  function pages(kind, a, b) {
    var urls = [];
    for (var v = a; v <= b; v++) { var u = blockUrl(kind, v); if (urls.indexOf(u) < 0) urls.push(u); }
    return Promise.all(urls.map(json)).then(function (list) {
      var out = {};
      list.forEach(function (j) { for (var k in j.p) out[k] = j.p[k]; });
      return out;
    });
  }

  // ── Ekran açık kalsın (okurken telefon kararmasın) ───────────────────────
  function lockScreen() {
    try {
      if (!navigator.wakeLock || wake) return;
      navigator.wakeLock.request('screen').then(function (w) {
        wake = w; w.addEventListener('release', function () { wake = null; });
      }).catch(function () {});
    } catch (e) {}
  }
  function unlockScreen() { if (wake) { try { wake.release(); } catch (e) {} wake = null; } }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && root && !root.classList.contains('hidden')) lockScreen();
  });

  function ensureDom() {
    if (root) return root;
    if (!document.getElementById('mhr-css')) {
      var st = el('style'); st.id = 'mhr-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    root = el('div', 'mhr hidden');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    var bar = el('div', 'mhr-bar');
    var close = el('button', 'mhr-ic'); close.type = 'button'; close.appendChild(icon(ICON_CLOSE));
    close.onclick = function () { closeReader(true); };
    var t = el('div', 't'); t.appendChild(el('b')); t.appendChild(el('span'));
    var fs = el('button', 'mhr-ic mhr-fs'); fs.type = 'button';
    fs.onclick = function () { if (full) exitFull(); else enterFull(); };
    bar.appendChild(close); bar.appendChild(t); bar.appendChild(fs);
    var head = el('div', 'mhr-head');
    head.appendChild(bar); head.appendChild(el('div', 'mhr-tools'));
    root.appendChild(head); root.appendChild(el('div', 'mhr-body'));
    root.appendChild(el('div', 'mhr-hint'));
    // Tam ekranda sayfaya dokunmak araçları açar/kapar (düğme, bağlantı ve seçim hariç).
    root.querySelector('.mhr-body').addEventListener('click', function (e) {
      if (!full) return;
      if (e.target.closest && e.target.closest('button, a, input, select, textarea')) return;
      var sel = window.getSelection && window.getSelection();
      if (sel && String(sel).length) return;
      root.classList.toggle('chrome');
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        // Kişi sistemden çıktıysa (Esc, Android geri) odak da biter.
        if (native && !fsElement()) { native = false; if (full) exitFull(); }
      });
    });
    document.body.appendChild(root);
    window.addEventListener('popstate', function () {
      if (!root.classList.contains('hidden')) { pushed = false; closeReader(false); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (full) exitFull(); else closeReader(true);
    });
    return root;
  }

  // ── Tam ekran (3 Ara 2026, kullanıcı isteği) ─────────────────────────────
  // Destekleyen tarayıcıda (Android Chrome, masaüstü, iPad) gerçek tam ekran:
  // tarayıcının adres çubuğu da gider. iPhone Safari ve uygulama içi
  // tarayıcılar öğe tam ekranını desteklemiyor; orada da okuyucunun kendi
  // şeridi ve araçları gizlenir (odak), metin bütün alana yayılır.
  // Tarayıcıya hiçbir şey yazılmaz; her açılış normal başlar.
  var full = false, native = false, hinted = false, hintTimer = null;
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function enterFull() {
    full = true;
    root.classList.add('full'); root.classList.remove('chrome');
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
      try {
        var r = req.call(root, { navigationUI: 'hide' });
        native = true;
        if (r && r.catch) r.catch(function () { native = false; });
      } catch (e) { native = false; }
    }
    syncFs();
    if (!hinted) {
      hinted = true;
      var h = root.querySelector('.mhr-hint');
      h.textContent = RT.fullHint; h.classList.add('on');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { h.classList.remove('on'); }, 2600);
    }
  }
  function exitFull() {
    full = false;
    root.classList.remove('full', 'chrome');
    if (fsElement()) {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      try { var r = ex && ex.call(document); if (r && r.catch) r.catch(function () {}); } catch (e) {}
    }
    native = false;
    syncFs();
  }
  function syncFs() {
    var b = root.querySelector('.mhr-fs');
    b.innerHTML = ''; b.appendChild(icon(full ? ICON_FS_OFF : ICON_FS_ON));
    b.setAttribute('aria-label', full ? RT.fullOff : RT.fullOn);
    b.setAttribute('aria-pressed', full ? 'true' : 'false');
  }

  function renderTools() {
    var tools = root.querySelector('.mhr-tools');
    tools.innerHTML = '';
    tools.appendChild(el('span', 'lbl', RT.meal));
    var seg = el('div', 'mhr-seg');
    [[null, RT.mealOff], ['tr', RT.mealTr], ['en', RT.mealEn]].forEach(function (x) {
      var b = el('button', meal === x[0] ? 'on' : '', x[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', meal === x[0] ? 'true' : 'false');
      b.onclick = function () { if (meal === x[0]) return; meal = x[0]; renderTools(); load(); };
      seg.appendChild(b);
    });
    tools.appendChild(seg);
    var size = el('div', 'mhr-size');
    var minus = el('button', 'mhr-ic', 'A−'); minus.type = 'button'; minus.setAttribute('aria-label', RT.smaller);
    var plus = el('button', 'mhr-ic', 'A+'); plus.type = 'button'; plus.setAttribute('aria-label', RT.larger);
    minus.onclick = function () { setScale(scale - 0.1); };
    plus.onclick = function () { setScale(scale + 0.1); };
    size.appendChild(minus); size.appendChild(plus);
    tools.appendChild(size);
  }
  function setScale(v) {
    scale = Math.max(0.8, Math.min(1.7, Math.round(v * 10) / 10));
    root.style.setProperty('--s', String(scale));
  }

  function open(opts) {
    if (!opts || !(opts.start > 0) || !(opts.end >= opts.start)) return;
    var first = !o || o.lang !== opts.lang;
    o = opts;
    RT = RD[o.lang] || RD.en;
    if (first) meal = RD_MEAL_DEFAULT[o.lang] || null;
    ensureDom();
    root.querySelector('.mhr-bar .mhr-ic').setAttribute('aria-label', RT.close);
    if (full) exitFull(); else syncFs();
    var t = root.querySelector('.mhr-bar .t');
    t.firstChild.textContent = o.title || '';
    t.lastChild.textContent = o.sub || '';
    root.setAttribute('aria-label', o.title || '');
    root.style.setProperty('--s', String(scale));
    renderTools();
    root.classList.add('enter');
    root.classList.remove('hidden');
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('enter'); }); });
    document.body.style.overflow = 'hidden';
    if (!pushed) { try { history.pushState({ mhr: 1 }, ''); pushed = true; } catch (e) {} }
    lockScreen();
    load();
    setTimeout(function () { var c = root.querySelector('.mhr-bar .mhr-ic'); if (c) c.focus(); }, 30);
  }

  function closeReader(viaButton) {
    if (!root || root.classList.contains('hidden')) return;
    if (full) exitFull();
    root.classList.add('hidden');
    document.body.style.overflow = '';
    unlockScreen();
    var back = o && o.returnFocus;
    o = o ? { lang: o.lang } : null;
    if (viaButton && pushed) { pushed = false; try { history.back(); } catch (e) {} }
    if (back && back.focus && document.body.contains(back)) { try { back.focus(); } catch (e) {} }
  }

  function load() {
    var cur = o;
    if (!cur || !cur.start) return;
    var body = root.querySelector('.mhr-body');
    body.innerHTML = '';
    body.appendChild(el('div', 'mhr-state', cur.loading || '…'));
    var a = cur.start, b = cur.end, m = meal;
    Promise.all([json('/data/mushaf/meta.json'), pages('ar', a, b), m ? pages(m, a, b) : Promise.resolve(null)])
      .then(function (res) {
        if (o !== cur || meal !== m) return; // bu arada değişti
        render(cur, res[0], res[1], res[2]);
        body.scrollTop = 0;
      }).catch(function () {
        if (o !== cur) return;
        body.innerHTML = '';
        var st = el('div', 'mhr-state', RT.loadErr);
        var rb = el('button', null, RT.retry); rb.type = 'button'; rb.onclick = load;
        st.appendChild(rb); body.appendChild(st);
      });
  }

  function suraHeader(cur, meta, n) {
    var h = el('div', 'mhr-sura');
    var ar = (meta.names && meta.names[n]) || '';
    h.appendChild(el('div', 'n', ar ? 'سُورَةُ ' + ar : ''));
    var loc = cur.surahName ? cur.surahName(n) : '';
    if (loc && cur.lang !== 'ar') h.appendChild(el('div', 'l', fmt(RT.surah, { n: loc })));
    return h;
  }

  function render(cur, meta, arPages, mealPages) {
    var body = root.querySelector('.mhr-body');
    body.innerHTML = '';
    for (var v = cur.start; v <= cur.end; v++) {
      var verses = arPages[v] || [];
      var card = el('section', 'mhr-page');
      card.setAttribute('aria-label', fmt(RT.page, { p: v }));
      card.appendChild(el('div', 'mhr-pno', fmt(RT.page, { p: v })));
      var mealMap = null;
      if (mealPages && mealPages[v]) { mealMap = {}; mealPages[v].forEach(function (x) { mealMap[x[0]] = x[1]; }); }
      var flow = null;
      verses.forEach(function (x) {
        var key = x[0], parts = key.split(':'), s = +parts[0], ay = +parts[1];
        if (ay === 1) {
          flow = null;
          card.appendChild(suraHeader(cur, meta, s));
          // Fâtiha'da besmele 1. ayettir; Tevbe'de besmele yoktur.
          if (s !== 1 && s !== 9 && meta.basmala) card.appendChild(el('div', 'mhr-bsm', meta.basmala));
        }
        var marker = el('span', 'mhr-aya', arDigits(ay));
        marker.setAttribute('aria-label', String(ay));
        if (mealMap) {
          // Meal açık: ayet ayet blok (Arapça + meal).
          var vb = el('div', 'mhr-verse');
          var arEl = el('div', 'mhr-ar');
          arEl.appendChild(document.createTextNode(x[1] + ' '));
          arEl.appendChild(marker);
          vb.appendChild(arEl);
          var mm = el('div', 'mhr-m');
          mm.setAttribute('dir', 'ltr');
          mm.setAttribute('lang', meal);
          mm.appendChild(el('span', 'k', s + ':' + ay));
          mm.appendChild(document.createTextNode(mealMap[key] || ''));
          vb.appendChild(mm);
          card.appendChild(vb);
        } else {
          // Meal kapalı: mushaf gibi akan metin.
          if (!flow) { flow = el('div', 'mhr-ar'); card.appendChild(flow); }
          flow.appendChild(document.createTextNode(x[1] + ' '));
          flow.appendChild(marker);
          flow.appendChild(document.createTextNode(' '));
        }
      });
      body.appendChild(card);
    }

    var end = el('div', 'mhr-end');
    if (cur.confirmed) {
      end.appendChild(el('div', 'tick', '✓ ' + (cur.doneLabel || '')));
    } else if (cur.onFinish) {
      end.appendChild(el('div', 'q', RT.finishQ));
      var done = el('button', 'primary', cur.finishLabel || '');
      done.type = 'button';
      done.onclick = function () { var f = cur.onFinish; closeReader(true); f(); };
      end.appendChild(done);
    }
    var back = el('button', 'ghost', RT.close);
    back.type = 'button';
    back.onclick = function () { closeReader(true); };
    end.appendChild(back);

    // Uygulamaya hafif yönlendirme (sesli dinleme, kaldığın yerden). Otomatik açma YOK.
    if (cur.appHref) {
      var hint = el('div', 'apphint');
      hint.appendChild(document.createTextNode(RT.appHint + ' '));
      var link = el('a', null, RT.appLink);
      link.href = cur.appHref;
      hint.appendChild(link);
      end.appendChild(hint);
    }
    var src = el('div', 'mhr-src');
    if (meal === 'tr') src.appendChild(el('div', null, RT.srcTr));
    if (meal === 'en') src.appendChild(el('div', null, RT.srcEn));
    end.appendChild(src);
    body.appendChild(end);
  }

  window.MHMushafOkuma = { open: open, close: function () { closeReader(true); } };
})();
