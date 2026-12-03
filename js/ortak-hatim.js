window.MHOrtakHatim = (function () {
  /**
   * Ortak Okuma bileşeni. AYNI KOD iki yerde çalışabilir: Ortak Okuma sayfası
   * ve (bugün kullanılmayan) ana sayfa kartı. ⛔ İkinci bir kopya YAZMA; biri
   * güncellenip öteki bayatlar (bu repoda tam olarak bu yaşandı: statik metin
   * sözlükten aylarca geride kalmıştı).
   *
   * mount(host, { chrome: true })  -> Ortak Okuma sayfası: mağaza düğmesi,
   *                                   canlı senkron ve yoklama BU MODDA.
   * mount(host, { chrome: false }) -> ana sayfa kartı: yalnız bileşen. Canlı
   *                                   senkron ve yoklama YOK; ana sayfaya her
   *                                   ziyarette websocket açmak ve 20 sn'de bir
   *                                   sormak, kartın değerine göre pahalı.
   *                                   Sayılar eylemlerden sonra zaten tazeleniyor.
   *
   * 5 Eki 2026: sayfa her dilde kendi adresinde (_gen/build-ortak.mjs, adresler
   * _gen/site-urls.mjs ORTAK). Sayfa dili açıkça verir ({ lang }) ve başlığını,
   * açıklamasını, altbilgisini STATİK yazar ({ staticShell: true }): bileşen o
   * düğümlere dokunmaz. Sayfa tahtanın iskeletini de HTML'de verir
   * (host içinde `.stage.sk`): bileşen onu devralır, "Yükleniyor" yazmaz, ilk
   * veriyle yerine gerçek içeriği koyar (ilk yüklemede sayfa kaymasın diye).
   */
  function mount(host, opts) {
    opts = opts || {};
    var CHROME = !!opts.chrome;
    var STATIC_SHELL = !!opts.staticShell;
    host.classList.add('mhh');
    // Sayfanın HTML'de verdiği iskelet (yalnız ilk kurulumda; dil değişince yeniden kurulur).
    var stageEl = host.querySelector('.stage.sk');
    var SKELETON = !!stageEl;
    if (!stageEl) {
      stageEl = document.createElement('div');
      stageEl.className = 'stage';
      host.appendChild(stageEl);
    }
  var SUPA_URL = 'https://ohmescuwjyaitykemuub.supabase.co';
  // Publishable (anon) anahtar. Gizli DEĞİL: APK içinde de dağıtılıyor ve tek
  // başına hiçbir şeye erişim vermez — misafir RPC'lerinin hepsi anon'a kapalı.
  var SUPA_ANON = 'sb_publishable_RsHHr49q-XcPki42KsXEjA_kBUOGupH';
  var FN = SUPA_URL + '/functions/v1/guest-global';
  // ── İstek bütçesi (3 Ara 2026) ───────────────────────────────────────────
  // Sunucu (_shared/webGuestGate.ts) IP başına 60 sn'de 30 istek tanıyor ve
  // OKUMALAR da bu sayaçtan düşüyor; mobil operatörlerde çok kişi aynı IP'yi
  // paylaşıyor. Eskiden bir sekme 20 sn'de bir iki istek (dakikada 6) atıyor,
  // canlı sinyalle 2 sn'de bir tazelenebiliyordu: yoğun anda TEK sekme sınırı
  // aşardı. Şimdi bir sekme:
  //  · açılışta: board + dhikr_list (+ Hatim sekmesinde offer) = 2-3 istek
  //  · sürekli: yalnız AÇIK sekmenin verisi, 60 sn'de bir = dakikada 1 istek
  //  · canlı sinyal gelirse en erken son tazelemeden 30 sn sonra = dakikada en çok 2
  //  · 5 dk dokunulmazsa yoklama da sinyal de DURUR; dokununca ya da sekmeye
  //    dönünce veri bayatsa hemen tazelenir
  //  · arka plan tazelemesi düşerse (429 dahil) son bilinen hâl ekranda kalır,
  //    hata GÖSTERİLMEZ, bekleme ikiye katlanır (en çok 10 dk)
  // ⚠️ MIN_GAP aynı zamanda sahte sinyal frenidir: yayın kanalının adı sabit ve
  // tahmin edilebilir (docs/WEB_KURESEL_OKUMA.md §9). Kaldırma, küçültme.
  var POLL_MS = 60000, MIN_GAP = 30000, IDLE_MS = 5 * 60000, MAX_BACKOFF = 10 * 60000;

  // ── Diller. Taban İNGİLİZCE (Kural 9 ilkesi). ─────────────────────────────
  // ⚠️ "Allah" beş dilde de AYNEN kullanılır (uygulamayla tutarlı).
  // ⚠️ Türkçede "Cüz 7'nin" gibi ek üretilemez; cüz adı ile açıklama AYRI satırda.
  var S = {
    en: { loading:'Loading…',
      pageTitle:'Shared Reading', pageSub:'Read together with people all over the world: the shared khatm and the shared dhikr. No account needed.',
      tabHatim:'Khatm', tabZikir:'Dhikr',
      ongoing:'The khatm is in progress',
      cycleN:'Khatm {n} is in progress', cycleFirst:'The first khatm is in progress',
      lgDone:'completed', lgHeld:'taken', lgFree:'available',
      cuzWord:'Juz',
      nextLbl:'Next portion', cuzN:'Juz {n}',
      closesIn:'{p} left to finish it', freeIn:'{p} available', takeThis:'Take this',
      nextPage:'Next page', takePage:'Take this page', inC:'{c}: {p} left to finish it', freeC:'{c}: {p} available',
      avail:'Available', all:'All', full:'Full',
      mapHead:'Juz map', joinCta:'Join the shared reading',
      pagesRange:'Pages {a}-{b}', goesOn:'Reading continues with {c}, pages {a}-{b}.',
      pageCount:'{p} pages', pageOne:'Page {p}', pageCountOne:'1 page',
      confirmQ:'Do you confirm that you will read this portion?',
      confirm:'I confirm, I will take it', cancel:'Cancel',
      entrustedU:'{u} are entrusted to you.',
      mayAccept:'May Allah accept it.', readNow:'Read now', readIt:'Read',
      another:'Would you like to take another portion?', takeAnother:'Take another portion',
      none:'There is no portion available right now.', closed:'This khatm is closed for now.',
      quota:'You have reached your open portions. Mark them as finished to take more.',
      taken:'This portion was just taken. Choose another portion from the map.',
      amountLbl:'How much will you read?',
      myLbl:'Your portions', markDone:'I finished it', dropIt:'Remove', sure:'Sure?',
      doneMark:'Finished', pastCycle:'From an earlier khatm',
      gone:'This is not available right now.', slow:'Too many attempts. Please wait a moment and try again.', busyNow:'It is busy right now. Please try again in a moment.', takenNext:'Someone just took {u}. Here is another portion for you.', busyLoad:'It is busy right now. The page will refresh by itself in a moment.', verify:'The security check could not be completed. Wait a moment and try again.',
      error:'Something went wrong. Please try again.',
      getApp:'Get the app', until:'Until {d}',
      keepLink:'Save this link to return to your portions later.', copy:'Copy link', copied:'Copied',
      shareQ:'Would you like to bring one more person into this circle?', shareBtn:'Share', shareText:'We\'re reading a khatm together. Will you take a portion too?', followTitle:'Stay close to the circle',
      zHead:'Shared dhikr and supplications', zOf:'{a} of {b}', zMine:'Your contribution: {n}',
      zRounds:'{n} rounds completed', zAdd:'Join the count', zAddFor:'Join the count: {n}', zSession:'Counted in this session',
      zSubmit:'Add my count', zNone:'There is no shared dhikr right now.', zZero:'Count first, then add it.',
      gSwitch:'This link carries a different guest identity. Do you want to use it instead of your own identity on this device?',
      home:'Home', privacy:'Privacy', terms:'Terms', arrow:'→' },
    tr: { loading:'Yükleniyor…',
      pageTitle:'Ortak Okuma', pageSub:'Dünyanın her yerinden okuyanlarla aynı hatimde ve zikirde buluş. Hesap gerekmiyor.',
      tabHatim:'Hatim', tabZikir:'Zikir',
      ongoing:'Hatim devam ediyor',
      cycleN:'{n}. hatim okunuyor', cycleFirst:'İlk hatim okunuyor',
      lgDone:'tamamlandı', lgHeld:'üstlenildi', lgFree:'müsait',
      cuzWord:'Cüz',
      nextLbl:'Sıradaki bölüm', cuzN:'{n}. Cüz',
      closesIn:'Bitmesine {p} kaldı', freeIn:'{p} müsait', takeThis:'Bunu al',
      nextPage:'Sıradaki sayfa', takePage:'Bu sayfayı al', inC:'{c}, bitmesine {p} kaldı', freeC:'{c}, {p} müsait',
      avail:'Müsait', all:'Tümü', full:'Dolu',
      mapHead:'Cüz haritası', joinCta:'Ortak okumaya katıl',
      pagesRange:'Sayfa {a}-{b}', goesOn:'Okuma {c} ile sürüyor, sayfa {a}-{b}.',
      pageCount:'{p} sayfa', pageOne:'Sayfa {p}', pageCountOne:'1 sayfa',
      confirmQ:'Bu bölümü okuyacağını onaylıyor musun?',
      confirm:'Onaylıyorum, alıyorum', cancel:'Vazgeç',
      entrustedU:'{u} sana emanet edildi.',
      mayAccept:'Allah kabul etsin.', readNow:'Şimdi oku', readIt:'Oku',
      another:'Başka bir bölüm almak ister misin?', takeAnother:'Başka bölüm al',
      none:'Şu anda alınabilecek bölüm yok.', closed:'Bu hatim şu an kapalı.',
      quota:'Açık bölüm sınırına ulaştın. Aldıklarını tamamladıkça yenilerini alabilirsin.',
      taken:'Bu bölüm az önce alındı. Haritadan başka bir bölüm seç.',
      amountLbl:'Ne kadar okuyacaksın?',
      myLbl:'Aldığın bölümler', markDone:'Tamamladım', dropIt:'Kaldır', sure:'Emin misin?',
      doneMark:'Tamamlandı', pastCycle:'Önceki hatimden',
      gone:'Bu şu anda mevcut değil.', slow:'Çok fazla deneme oldu. Biraz bekleyip tekrar dene.', busyNow:'Şu an yoğunluk var. Biraz sonra yeniden dene.', takenNext:'{u} az önce başkası tarafından alındı. Yerine bunu alabilirsin.', busyLoad:'Şu an yoğunluk var. Sayfa birazdan kendiliğinden yenilenecek.', verify:'Güvenlik doğrulaması tamamlanamadı. Biraz bekleyip tekrar dener misin?',
      error:'Bir şeyler ters gitti. Tekrar dener misin?',
      getApp:'Uygulamayı indir', until:'{d} tarihine kadar',
      keepLink:'Bölümlerine sonra dönmek için bu bağlantıyı kaydet.', copy:'Bağlantıyı kopyala', copied:'Kopyalandı',
      shareQ:'Bu halkaya bir kişi daha katmak ister misin?', shareBtn:'Paylaş', shareText:'Birlikte hatim okuyoruz, sen de bir bölüm alır mısın?', followTitle:'Halkayla bağlantıda kal',
      zHead:'Ortak zikir ve dualar', zOf:'{b} hedefin {a} tanesi', zMine:'Senin katkın: {n}',
      zRounds:'{n} tur tamamlandı', zAdd:'Sayıma katıl', zAddFor:'Sayıma katıl: {n}', zSession:'Bu oturumda saydığın',
      zSubmit:'Katkımı ekle', zNone:'Şu anda ortak zikir yok.', zZero:'Önce say, sonra ekle.',
      gSwitch:'Bu bağlantı başka bir misafir kimliği taşıyor. Bu cihazdaki kendi kimliğin yerine bunu kullanmak ister misin?',
      home:'Ana sayfa', privacy:'Gizlilik', terms:'Şartlar', arrow:'→' },
    de: { loading:'Wird geladen…',
      pageTitle:'Gemeinsames Lesen', pageSub:'Lies gemeinsam mit Menschen aus aller Welt: dieselbe Chatma und dasselbe Dhikr. Ohne Konto.',
      tabHatim:'Chatma', tabZikir:'Dhikr',
      ongoing:'Die Chatma läuft',
      cycleN:'Chatma {n} läuft', cycleFirst:'Die erste Chatma läuft',
      lgDone:'abgeschlossen', lgHeld:'übernommen', lgFree:'verfügbar',
      cuzWord:'Dschuz',
      nextLbl:'Nächster Abschnitt', cuzN:'Dschuz {n}',
      closesIn:'Noch {p} bis zum Abschluss', freeIn:'{p} verfügbar', takeThis:'Diesen nehmen',
      nextPage:'Nächste Seite', takePage:'Diese Seite nehmen', inC:'{c}: noch {p} bis zum Abschluss', freeC:'{c}: {p} frei',
      avail:'Verfügbar', all:'Alle', full:'Vergeben',
      mapHead:'Dschuz-Karte', joinCta:'Beim gemeinsamen Lesen mitmachen',
      pagesRange:'Seite {a}-{b}', goesOn:'Weiter geht es mit {c}, Seiten {a}-{b}.',
      pageCount:'{p} Seiten', pageOne:'Seite {p}', pageCountOne:'1 Seite',
      confirmQ:'Bestätigst du, dass du diesen Abschnitt liest?',
      confirm:'Ich bestätige, ich nehme ihn', cancel:'Abbrechen',
      entrustedU:'{u} ist dir anvertraut.',
      mayAccept:'Möge Allah es annehmen.', readNow:'Jetzt lesen', readIt:'Lesen',
      another:'Möchtest du einen weiteren Abschnitt nehmen?', takeAnother:'Weiteren Abschnitt nehmen',
      none:'Zurzeit ist kein Abschnitt verfügbar.', closed:'Diese Chatma ist derzeit geschlossen.',
      quota:'Du hast dein Limit an offenen Abschnitten erreicht. Markiere sie als gelesen, um weitere zu nehmen.',
      taken:'Dieser Abschnitt wurde gerade vergeben. Wähle auf der Karte einen anderen Abschnitt.',
      amountLbl:'Wie viel wirst du lesen?',
      myLbl:'Deine Abschnitte', markDone:'Ich habe ihn gelesen', dropIt:'Entfernen', sure:'Sicher?',
      doneMark:'Gelesen', pastCycle:'Aus einer früheren Chatma',
      gone:'Das ist zurzeit nicht verfügbar.', slow:'Zu viele Versuche. Warte kurz und versuche es erneut.', busyNow:'Gerade ist viel los. Versuche es gleich noch einmal.', takenNext:'Jemand hat gerade {u} übernommen. Hier ist ein anderer Abschnitt für dich.', busyLoad:'Gerade ist viel los. Die Seite lädt gleich von selbst neu.', verify:'Die Sicherheitsprüfung konnte nicht abgeschlossen werden. Warte kurz und versuche es erneut.',
      error:'Etwas ist schiefgelaufen. Bitte versuche es erneut.',
      getApp:'App installieren', until:'Bis {d}',
      keepLink:'Speichere diesen Link, um später zu deinen Abschnitten zurückzukehren.', copy:'Link kopieren', copied:'Kopiert',
      shareQ:'Möchtest du noch jemanden in diesen Kreis holen?', shareBtn:'Teilen', shareText:'Wir lesen gemeinsam eine Chatma. Übernimmst du auch einen Teil?', followTitle:'Bleib mit dem Kreis verbunden',
      zHead:'Gemeinsame Dhikr und Gebete', zOf:'{a} von {b}', zMine:'Dein Beitrag: {n}',
      zRounds:'{n} Runden abgeschlossen', zAdd:'Mitzählen', zAddFor:'Mitzählen: {n}', zSession:'In dieser Sitzung gezählt',
      zSubmit:'Beitrag hinzufügen', zNone:'Zurzeit gibt es kein gemeinsames Dhikr.', zZero:'Zähle zuerst, dann füge hinzu.',
      gSwitch:'Dieser Link enthält eine andere Gastidentität. Möchtest du sie statt deiner eigenen Identität auf diesem Gerät verwenden?',
      home:'Startseite', privacy:'Datenschutz', terms:'Nutzungsbedingungen', arrow:'→' },
    fr: { loading:'Chargement…',
      pageTitle:'Lecture commune', pageSub:'Lis avec des gens du monde entier : la même khatma et le même dhikr. Sans compte.',
      tabHatim:'Khatma', tabZikir:'Dhikr',
      ongoing:'La khatma est en cours',
      cycleN:'La khatma {n} est en cours', cycleFirst:'La première khatma est en cours',
      lgDone:'terminées', lgHeld:'prises', lgFree:'disponibles',
      cuzWord:'Juz',
      nextLbl:'Portion suivante', cuzN:'Juz {n}',
      closesIn:'Encore {p} pour la terminer', freeIn:'{p} disponibles', takeThis:'Prendre celle-ci',
      nextPage:'Page suivante', takePage:'Prendre cette page', inC:'{c} : encore {p} pour le terminer', freeC:'{c} : encore {p} à lire',
      avail:'Disponible', all:'Tout', full:'Prise',
      mapHead:'Carte des juz', joinCta:'Rejoindre la lecture commune',
      pagesRange:'Pages {a}-{b}', goesOn:'La lecture continue avec le juz {n}, pages {a}-{b}.',
      pageCount:'{p} pages', pageOne:'Page {p}', pageCountOne:'1 page',
      confirmQ:'Confirmes-tu que tu liras cette portion ?',
      confirm:'Je confirme, je la prends', cancel:'Annuler',
      entrustedU:'{u} te sont confiés.',
      mayAccept:'Qu’Allah l’accepte.', readNow:'Lire maintenant', readIt:'Lire',
      another:'Veux-tu prendre une autre portion ?', takeAnother:'Prendre une autre portion',
      none:'Aucune portion disponible pour le moment.', closed:'Cette khatma est fermée pour le moment.',
      quota:'Tu as atteint ta limite de portions en cours. Marque-les comme terminées pour en prendre d’autres.',
      taken:'Cette portion vient d’être prise. Choisis-en une autre sur la carte.',
      amountLbl:'Combien vas-tu lire ?',
      myLbl:'Tes portions', markDone:'Je l’ai terminée', dropIt:'Retirer', sure:'Sûr ?',
      doneMark:'Terminée', pastCycle:'D’une khatma précédente',
      gone:'Ceci n’est pas disponible pour le moment.', slow:'Trop de tentatives. Patiente un instant et réessaie.', busyNow:'Il y a beaucoup de monde en ce moment. Réessaie dans un instant.', takenNext:'Quelqu’un vient de prendre {u}. Voici une autre portion pour toi.', busyLoad:'Il y a beaucoup de monde en ce moment. La page se mettra à jour d’elle-même dans un instant.', verify:'La vérification de sécurité n’a pas pu aboutir. Patiente un instant et réessaie.',
      error:'Une erreur est survenue. Réessaie.',
      getApp:'Installer l’application', until:'Jusqu’au {d}',
      keepLink:'Enregistre ce lien pour revenir à tes portions plus tard.', copy:'Copier le lien', copied:'Copié',
      shareQ:'Veux-tu faire venir une personne de plus dans ce cercle ?', shareBtn:'Partager', shareText:'Nous lisons une khatma ensemble. Prendras-tu une part toi aussi ?', followTitle:'Reste lié au cercle',
      zHead:'Dhikr et invocations communes', zOf:'{a} sur {b}', zMine:'Ta contribution : {n}',
      zRounds:'{n} tours terminés', zAdd:'Participer au décompte', zAddFor:'Participer au décompte : {n}', zSession:'Compté dans cette session',
      zSubmit:'Ajouter mon décompte', zNone:'Aucune invocation commune pour le moment.', zZero:'Compte d’abord, puis ajoute.',
      gSwitch:'Ce lien contient une autre identité d’invité. Veux-tu l’utiliser à la place de ta propre identité sur cet appareil ?',
      home:'Accueil', privacy:'Confidentialité', terms:'Conditions', arrow:'→' },
    ar: { loading:'…جارٍ التحميل',
      pageTitle:'القراءة المشتركة', pageSub:'اقرأ مع أناس من كل أنحاء العالم: الختمة نفسها والذكر نفسه، دون حساب.',
      tabHatim:'الختمة', tabZikir:'الذكر',
      ongoing:'الختمة جارية',
      cycleN:'الختمة {n} جارية', cycleFirst:'الختمة الأولى جارية',
      lgDone:'مكتملة', lgHeld:'متعهَّد بها', lgFree:'متاحة',
      cuzWord:'جزء',
      nextLbl:'النصيب التالي', cuzN:'الجزء {n}',
      closesIn:'بقي {p} لإتمامه', freeIn:'{p} متاحة', takeThis:'خذ هذا',
      nextPage:'الصفحة التالية', takePage:'خذ هذه الصفحة', inC:'{c}، بقي {p} لإتمامه', freeC:'{c}، {p} متاحة',
      avail:'المتاح', all:'الكل', full:'مأخوذ',
      mapHead:'خريطة الأجزاء', joinCta:'شارك في القراءة المشتركة',
      pagesRange:'الصفحات \u200E{a}-{b}', goesOn:'تتواصل القراءة مع {c}، الصفحات \u200E{a}-{b}.',
      pageCount:'{p} صفحة', pageOne:'الصفحة \u200E{p}', pageCountOne:'صفحة واحدة',
      confirmQ:'هل تؤكد أنك ستقرأ هذا النصيب؟',
      confirm:'أؤكد، سآخذه', cancel:'إلغاء',
      entrustedU:'{u} أمانة لديك.',
      mayAccept:'تقبّل الله.', readNow:'اقرأ الآن', readIt:'اقرأ',
      another:'هل تريد أخذ نصيب آخر؟', takeAnother:'خذ نصيبًا آخر',
      none:'لا يوجد نصيب متاح الآن.', closed:'هذه الختمة مغلقة حاليًا.',
      quota:'بلغت حدّ أنصبتك المفتوحة. أتمّها لتأخذ المزيد.',
      taken:'أُخذ هذا النصيب للتو. اختر نصيبًا آخر من الخريطة.',
      amountLbl:'كم ستقرأ؟',
      myLbl:'أنصبتك', markDone:'أتممته', dropIt:'إزالة', sure:'متأكد؟',
      doneMark:'تم', pastCycle:'من ختمة سابقة',
      gone:'غير متاح حاليًا.', slow:'محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.', busyNow:'هناك ازدحام الآن. أعد المحاولة بعد قليل.', takenNext:'أخذ شخص آخر {u} للتو. إليك نصيبًا آخر.', busyLoad:'هناك ازدحام الآن. ستتحدّث الصفحة تلقائيًا بعد قليل.', verify:'تعذّر إكمال التحقق الأمني. انتظر قليلًا ثم حاول مرة أخرى.',
      error:'حدث خطأ ما. حاول مرة أخرى.',
      getApp:'ثبّت التطبيق', until:'حتى {d}',
      keepLink:'احفظ هذا الرابط للعودة إلى أنصبتك لاحقًا.', copy:'انسخ الرابط', copied:'تم النسخ',
      shareQ:'هل تودّ أن تضمّ شخصًا آخر إلى هذه الحلقة؟', shareBtn:'مشاركة', shareText:'نقرأ ختمة معًا، هل تأخذ نصيبًا أنت أيضًا؟', followTitle:'ابقَ على صلة بالحلقة',
      zHead:'الأذكار والأدعية المشتركة', zOf:'{a} من {b}', zMine:'مشاركتك: {n}',
      zRounds:'اكتملت {n} جولة', zAdd:'شارك في العدّ', zAddFor:'شارك في العدّ: {n}', zSession:'ما عددته في هذه الجلسة',
      zSubmit:'أضف عدّي', zNone:'لا يوجد ذكر مشترك حاليًا.', zZero:'عُدّ أولاً ثم أضف.',
      gSwitch:'يحمل هذا الرابط هوية ضيف مختلفة. هل تريد استخدامها بدلًا من هويتك على هذا الجهاز؟',
      home:'الرئيسية', privacy:'الخصوصية', terms:'الشروط', arrow:'←' }
  };

  /* Zikir adları ve anlamları. ⚠️ ELLE YAZILMADI: uygulamanın
     locales/<dil>.json → globalDhikr.<slug>.name/.meaning değerlerinden
     alındı, birebir aynı. Uygulamada değişirse buraya da taşı.
     TEK İSTİSNA (5 Eki 2026): Arapça hasbinallah anlamı. Uygulamada anlam
     satırı adı tekrar ediyor ("حسبنا الله ونعم الوكيل" iki kez); burada gerçek
     bir açıklama var. Uygulama düzeltilirse ikisi yeniden eşitlenir.
     ⚠️ AYET AYET MEAL BURAYA KONMAZ: Kur'an kaynaklı üç zikrin meali
     uygulamada Tanzil edisyonundan okunuyor ve o metni herkese açık bir
     sayfaya basmak lisans sorununu siteye taşır (docs §5.3). Burada yalnız
     tek satırlık tanım var. */
  var DHIKR = {
    en:{fatiha:["Surah al-Fatiha","The opening surah of the Qur'an"],ihlas:["Surah al-Ikhlas","The surah of sincere faith (Tawhid)"],ayetelkursi:["Ayat al-Kursi","Verse 255 of Surah al-Baqarah"],salavat:["Salawat","Sending blessings upon the Prophet (peace be upon him)"],tefriciye:["Salat at-Tafrijiyya","A salawat recited for relief from distress"],hasbinallah:["Hasbunallahu wa ni'mal-Wakil","Allah is sufficient for us, the best Disposer of affairs"]},
    tr:{fatiha:["Fâtiha-i Şerîfe","Kur'an'ın açılış sûresi"],ihlas:["İhlâs-ı Şerîf","İhlâs sûresi (Tevhid)"],ayetelkursi:["Âyetü'l-Kürsî","Bakara sûresi 255. âyet"],salavat:["Salavât-ı Şerîfe","Peygamberimize (s.a.v.) salât ü selâm getirmek"],tefriciye:["Salât-ı Tefrîciye","Sıkıntıların giderilmesi için okunan salavât"],hasbinallah:["Hasbünallâhü ve ni'mel-vekîl","Allah bize yeter, O ne güzel vekildir"]},
    de:{fatiha:["Sure al-Fatiha","Die Eröffnungssure des Korans"],ihlas:["Sure al-Ichlas","Die Sure des aufrichtigen Glaubens (Tauhid)"],ayetelkursi:["Ayat al-Kursi","Vers 255 der Sure al-Baqara"],salavat:["Salawat","Segenswünsche für den Propheten (Friede sei mit ihm)"],tefriciye:["Salat at-Tafridschiyya","Ein Salawat zur Linderung von Not"],hasbinallah:["Hasbunallahu wa ni'mal-Wakil","Allah genügt uns, und Er ist der beste Sachwalter"]},
    fr:{fatiha:["Sourate al-Fatiha","La sourate d'ouverture du Coran"],ihlas:["Sourate al-Ikhlas","La sourate de la foi sincère (Tawhid)"],ayetelkursi:["Ayat al-Kursi","Verset 255 de la sourate al-Baqara"],salavat:["Salawat","Prières sur le Prophète (paix sur lui)"],tefriciye:["Salat at-Tafrijiyya","Un salawat pour le soulagement des épreuves"],hasbinallah:["Hasbunallahu wa ni'mal-Wakil","Allah nous suffit, et quel excellent Garant"]},
    ar:{fatiha:["سورة الفاتحة","سورة فاتحة الكتاب"],ihlas:["سورة الإخلاص","سورة التوحيد والإخلاص"],ayetelkursi:["آية الكرسي","الآية ٢٥٥ من سورة البقرة"],salavat:["الصلاة على النبي ﷺ","الصلاة والسلام على النبي محمد ﷺ"],tefriciye:["الصلاة التفريجية","صلاة تُقرأ لتفريج الكروب"],hasbinallah:["حسبنا الله ونعم الوكيل","الله كافينا، وهو خير من نتوكّل عليه"]}
  };

  var POLICY_SUFFIX = { en:'-en', tr:'', de:'-de', fr:'-fr', ar:'-ar' };
  var NAME_IDX = { tr:0, en:1, de:1, fr:1, ar:2 };
  var LOCALE_TAG = { tr:'tr-TR', en:'en-US', de:'de-DE', fr:'fr-FR', ar:'ar' };

  var params = new URLSearchParams(location.search);
  // Dil sırası: çağıranın verdiği > ?lang= > ana sayfanın kaydettiği seçim
  // (mh_lang) > tarayıcı > İngilizce. Ortak Okuma sayfası dili HER ZAMAN
  // verir (adresten gelir, 5 Eki 2026); geri kalan sıra eski çağrılar için.
  var lang = (opts.lang || params.get('lang') || '').slice(0,2).toLowerCase();
  if (!S[lang]) { try { lang = localStorage.getItem('mh_lang') || ''; } catch (e) { lang = ''; } }
  if (!S[lang]) lang = (navigator.language || 'en').slice(0,2).toLowerCase();
  if (!S[lang]) lang = 'en';
  var T = S[lang];
  if (CHROME && !STATIC_SHELL) {
    document.documentElement.lang = lang;
    // ⚠️ Her iki yönü de YAZ. Yalnız 'ar' iken rtl kurmak yetmiyordu: dil
    // seçiciyle Arapçadan çıkan kullanıcıda yön rtl kalıyordu.
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
  }

  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = txt;
    return d;
  }
  function nf(n) { return Number(n || 0).toLocaleString(LOCALE_TAG[lang]); }

  // Eski tek adresli kabuk: başlığı ve altbilgiyi bileşen yazıyordu. Dil
  // adreslerinde (staticShell) hepsi HTML'de statik; burada dokunulmaz, yoksa
  // arama motorunun gördüğü başlık ve açıklama ezilir.
  if (CHROME && !STATIC_SHELL && $('title')) {
    document.title = T.pageTitle + ' · Manevi Halka';
    $('title').textContent = T.pageTitle;
    $('heroSub').textContent = T.pageSub;
    $('metaDesc').setAttribute('content', T.pageSub);
    $('homeLink').textContent = T.home;
    $('privacyLink').textContent = T.privacy;
    $('privacyLink').href = '/privacy' + POLICY_SUFFIX[lang] + '.html';
    $('termsLink').textContent = T.terms;
    $('termsLink').href = '/terms' + POLICY_SUFFIX[lang] + '.html';
  }

  // ── Durum ─────────────────────────────────────────────────────────────────
  // ⚠️ Misafir jetonu KAYNAK BAĞIMSIZ (halka.html'den fark: orada event
  // başınaydı). Tek tarayıcı kimliği Kur'an, Cevşen ve zikirlerin üçüne
  // birden hizmet eder; misafirden üç ayrı jeton taşıması istenemez.
  var guestKey = 'mh_global_guest';
  var guestToken = takeGuestToken(params, guestKey, T.gSwitch);

  /**
   * Kurtarma bağlantısındaki ?g= jetonu (17 Eki 2026, güvenlik taraması).
   * ⚠️ Kayıtlı jetonu SORGUSUZ EZMEZ. Eskiden ?g= gelir gelmez bu tarayıcının
   * jetonunun üstüne yazılıyordu: jetonlu bir bağlantıyı açan kişinin aldığı
   * bölümler sessizce listesinden düşüyor, sonraki katkıları o kimliğe
   * gidiyordu. Kural: kayıtlı jeton yoksa bağlantıdaki alınır (yeni cihazda
   * kurtarma), aynıysa bir şey değişmez, farklıysa SORULUR; onay yoksa
   * kayıtlı jeton kalır.
   * ⚠️ g okunur okunmaz adresten silinir (öteki parametreler ve # kalır).
   * Dil menüsü adresi tıklama anında kopyaladığı için g artık başka dile
   * taşınmaz; gerekmez de, jeton dillerden bağımsız tek anahtarda.
   * Aynı kural halka.html'de; biri değişirse öteki de.
   */
  function takeGuestToken(q, key, question) {
    var fromLink = q.has('g') ? String(q.get('g') || '').trim() : '';
    if (q.has('g')) {
      try {
        var rest = new URLSearchParams(location.search);
        rest.delete('g');
        var s = rest.toString();
        history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
      } catch (e) { /* eski tarayıcı: adres değişmez, jeton kuralı yine geçerli */ }
    }
    // Jeton biçimi: bileşenin ürettiği 64 onaltılık hane; sunucu 16'dan kısayı reddeder.
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(fromLink)) fromLink = '';
    var saved = null;
    try { saved = localStorage.getItem(key); } catch (e) { /* gizli mod */ }
    if (!fromLink || fromLink === saved) return saved || null;
    if (saved) {
      var ok = false;
      // confirm() desteklenmeyen gömülü tarayıcılarda false döner: kayıtlı jeton kalır.
      try { ok = window.confirm(question); } catch (e) { ok = false; }
      if (!ok) return saved;
    }
    try { localStorage.setItem(key, fromLink); } catch (e) { /* gizli mod: yalnız bu oturum */ }
    return fromLink;
  }

  // ⚠️ İKİ SEKME: Zikir ve Hatim. İkisini tek ekranda alt alta koymak DENENDİ
  // ve BEĞENİLMEDİ (kullanıcı, 9 Eyl 2026: "bu ikisinin karışık göründüğü
  // ekranı beğenmedim"). Sekmeler ayırıyor, her sekme kendi içinde TAM AÇIK
  // (genişlet/daralt yok).
  // ⚠️ VARSAYILAN ZİKİR, Hatim değil (kullanıcı isteği: "ilk olarak ekranda
  // ortak zikirler görünsün"). Zikir tek dokunuşluk bir katkı, hatim taahhüt
  // gerektiriyor; düşük eşikli olan önce geliyor.
  // ⚠️ Cevşen SUNUCUDA AÇIK (kota 10 bab, tahta hazır) ama sitede
  // gösterilmiyor; geri açmak için bab etiketlerini geri getirmek yeterli,
  // sunucu tarafında hiçbir şey gerekmiyor.
  // Sayfanın dil adresleri: _gen/site-urls.mjs ORTAK ile AYNI (build-ortak.mjs denetler).
  var ORTAK_URL = { en:'/shared-reading/', tr:'/tr/ortak-okuma/', de:'/de/gemeinsames-lesen/', fr:'/fr/lecture-commune/', ar:'/ar/qiraa-mushtaraka/' };
  var PAGE_URL = ORTAK_URL[lang] || ORTAK_URL.en;
  var TABS = ['zikir', 'hatim'];
  // ⚠️ SEKME ADI SUNUCU TÜRÜ DEĞİLDİR. Sunucu yalnız 'quran' | 'cevsen' kabul eder
  // (web_global_offer/commit). 9 Eyl 2026'da sekme 'quran' -> 'hatim' adını aldı,
  // offer/commit ise `type: tab` göndermeye devam etti ve her bölüm alma
  // 'invalid range' ile düştü (28 Eyl 2026'da bulundu). Tür yalnız buradan okunur.
  var HATIM_TYPE = 'quran';
  var tab = params.get('t');
  if (tab === 'quran') tab = 'hatim';   // 9 Eyl öncesi paylaşılmış bağlantılar
  if (TABS.indexOf(tab) < 0) tab = 'zikir';

  var REFS = null, NAMES = null;
  var board = null, dhikr = null, offer = null, busy = false;
  var chosenLen = null;
  var filter = 'avail';
  // ⚠️ Ekran durumu AÇIK DEĞİŞKENDE tutulur; DOM'a bakarak çıkarmak kırılgan.
  var mode = 'loading';   // loading | board | confirm | done | count | message
  // Tahtanın üstünde duran kısa not (ör. "bu bölüm az önce alındı"). Eskiden
  // metin 900 ms görünüp tahtaya dönülüyordu, okunamıyordu. Not tahtayla birlikte
  // çizilir ve kullanıcının bir sonraki hareketine kadar durur (arka plan
  // tazelemesi silmez).
  var notice = null;

  function newGuestToken() {
    var a = new Uint8Array(32); crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function ensureGuest() {
    if (!guestToken) {
      guestToken = newGuestToken();
      try { localStorage.setItem(guestKey, guestToken); } catch (e) {}
    }
    return guestToken;
  }

  // ── Sûre + âyet (yalnız Kur'an) ──────────────────────────────────────────
  // ⚠️ Sayfa numarası ÖNDE ve ÇIPLAK, sûre parantezde altta (kilitli karar).
  function surahName(n) {
    if (!NAMES || !NAMES[n]) return '';
    return NAMES[n][NAME_IDX[lang]] || NAMES[n][1] || '';
  }
  function refLabel(a, b) {
    if (!REFS) return '';
    var x = REFS[a - 1], y = REFS[b - 1];
    if (!x || !y) return '';
    var fs = x[0].split(':'), ls = y[1].split(':');
    var left = surahName(+fs[0]) + ' ' + fs[1];
    var right = (fs[0] === ls[0]) ? ls[1] : (surahName(+ls[0]) + ' ' + ls[1]);
    // U+2192 bidi tarafından aynalanmaz; Arapçada '←' kullanılır.
    return left + ' ' + T.arrow + ' ' + right;
  }
  // Tek sayfa aralik gibi yazilmaz ("Sayfa 41-41", "1 pages"); 3 Ara 2026, tek sayfa alinabilir oldu.
  function unitLabel(a, b) { return a === b ? fmt(T.pageOne, { p:a }) : fmt(T.pagesRange, { a:a, b:b }); }
  function unitCount(n)     { return n === 1 ? T.pageCountOne : fmt(T.pageCount,  { p:n }); }

  // ── Sunucu ────────────────────────────────────────────────────────────────
  // ⚠️ halka.html'den fark: burada `web_token` YOK. Kaynağı `type` seçer.
  // Bot doğrulaması (js/mh-turnstile.js) YALNIZ bu eylemlerde istenir.
  // ⚠️ Liste sunucudakiyle AYNI olmalı: supabase/functions/guest-global/index.ts
  // `WRITE_ACTIONS`. Burada eksik kalan bir eylem, secret açılınca 403 alır.
  var WRITE_ACTIONS = { commit:1, confirm:1, drop:1, dhikr_contribute:1 };

  function call(action, extra, retried) {
    var body = Object.assign({ action: action }, extra || {});
    if (guestToken) body.guest_token = guestToken;
    var ts = window.MHTurnstile;
    var needs = !!(WRITE_ACTIONS[action] && ts && ts.enabled());
    return (needs ? ts.token() : Promise.resolve(undefined)).then(function (tk) {
      if (tk) body.turnstile = tk;
      return fetch(FN, {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'apikey':SUPA_ANON,
                   'Authorization':'Bearer ' + SUPA_ANON },
        body: JSON.stringify(body)
      });
    }).then(function (r) {
      return r.json().then(function (j) { return { status:r.status, body:j }; });
    }).then(function (res) {
      // Jeton süresi dolmuş olabilir: taze jetonla BİR kez daha dene.
      if (needs && !retried && res.status === 403 && res.body &&
          res.body.error === 'verification_failed') {
        return call(action, extra, true);
      }
      return res;
    });
  }

  /**
   * Sunucudan gelen SABİT hata anahtarını kullanıcı metnine çevirir.
   * ⚠️ Tanınmayan her hatayı "bir şeyler ters gitti" diye göstermek KÖTÜ
   * (halka.html'de öğrenildi). Bilinen hâller AÇIKÇA anlatılır.
   * Dönen: [metin, sayfaYenilenmeli]
   */
  function errText(code) {
    if (code === 'block_taken')   return [T.taken, true];
    if (code === 'quota_reached') return [T.quota, false];
    if (code === 'closed')        return [T.closed, false];
    if (code === 'not_found')     return [T.gone, false];
    if (code === 'claim_gone')    return [T.gone, true];
    // 429 çoğu zaman kişinin suçu değil: aynı IP'yi paylaşan başkaları da sayılıyor.
    if (code === 'rate_limited')  return [T.busyNow, false];
    if (code === 'verification_failed') return [T.verify, false];
    return [T.error, false];
  }

  /** Sunucunun hiçbir şey yazmadan geri çevirdiği, az sonra geçecek hâller. */
  function transient(code) { return code === 'rate_limited' || code === 'verification_failed'; }

  /** İlk çizimde HTML iskeletinin yer tutma sınıfı kalkar (bkz. mount). */
  function clearStage() {
    stageEl.classList.remove('sk');
    stageEl.removeAttribute('aria-busy');
    stageEl.innerHTML = '';
  }

  function stageMessage(text, isError) {
    mode = 'message';
    clearStage();
    var w = el('div', 'narrow');
    w.appendChild(el('div', 'msg' + (isError ? ' err' : ''), text));
    stageEl.appendChild(w);
  }

  var STORE_IOS = 'https://apps.apple.com/app/manevi-halka/id6760654292';
  // Google Play kurulum kaynağı: links.html ile aynı kalıp (referrer içinde URL kodlu utm).
  var STORE_PLAY = 'https://play.google.com/store/apps/details?id=com.emrhnayz.spiritualcircle&referrer=' +
    encodeURIComponent('utm_source=manevihalka.app&utm_medium=website&utm_content=ortak');
  function showAppCta() {
    if (!CHROME) return;
    // ⚠️ halka.html'den fark: orada davet kodu vardı ve düğme uygulamayı
    // AÇIYORDU. Burada davet yok; düğme mağazaya gider. Var olmayan bir derin
    // bağlantı uydurma.
    // Telefonda tek düğme (#appCta) doğru mağazaya; masaüstünde iki mağaza
    // düğmesi (#appStores, sayfada statik). Hangisinin görüneceğini sayfanın
    // CSS'i seçer (html.is-ios / .is-android); bileşen ikisini de açar.
    var a = $('appCta');
    if (a) {
      a.href = /Android/i.test(navigator.userAgent || '') ? STORE_PLAY : STORE_IOS;
      if (!a.textContent) a.textContent = T.getApp;
      a.classList.remove('hidden');
    }
    var st = $('appStores');
    if (st) st.classList.remove('hidden');
  }
  function hideAppCta() {
    if (!CHROME) return;
    ['appCta', 'appStores'].forEach(function (id) { var x = $(id); if (x) x.classList.add('hidden'); });
  }

  // ── Okuyucu (3 Ara 2026) ──────────────────────────────────────────────────
  // Misafir aldığı sayfaları burada okur (js/mushaf-okuma.js; halka.html'deki
  // okuyucunun taşınmış hâli). Dosya YALNIZ gerekince yüklenir: ana sayfa kartı
  // ve okumayan ziyaretçi onu hiç indirmez. "Tamamladım" okuyucunun sonunda da
  // var ama aynı confirmClaim'i çağırır; açmak ya da kaydırmak hiçbir şeyi
  // tamamlamaz. Yalnız Kur'an (sitede tek tür bu).
  var ICON_BOOK = 'M12 6.5S9.5 4.5 5 4.5v13c4.5 0 7 2 7 2s2.5-2 7-2v-13c-4.5 0-7 2-7 2zM12 6.5v13';
  var readerP = null;
  function loadReader() {
    if (window.MHMushafOkuma) return Promise.resolve();
    if (!readerP) readerP = new Promise(function (ok, no) {
      var sc = document.createElement('script');
      sc.src = '/js/mushaf-okuma.js'; sc.async = true;
      sc.onload = function () { if (window.MHMushafOkuma) ok(); else { readerP = null; no(); } };
      sc.onerror = function () { readerP = null; no(); };
      document.head.appendChild(sc);
    });
    return readerP;
  }
  /** u: { start, end, id, confirmed } */
  function openReader(u, btn) {
    loadReader().then(function () {
      window.MHMushafOkuma.open({
        start: u.start, end: u.end, lang: lang,
        title: unitLabel(u.start, u.end), sub: refLabel(u.start, u.end),
        confirmed: !!u.confirmed, finishLabel: T.markDone, doneLabel: T.doneMark, loading: T.loading,
        surahName: surahName, returnFocus: btn,
        appHref: /Android/i.test(navigator.userAgent || '') ? STORE_PLAY : STORE_IOS,
        onFinish: (u.confirmed || !u.id) ? null : function () { confirmClaim(u.id); }
      });
    }).catch(function () {
      var sp = btn && btn.querySelector('span');
      if (!sp) return;
      var was = sp.textContent; sp.textContent = T.error;
      setTimeout(function () { sp.textContent = was; }, 3500);
    });
  }
  function readButton(u, primary) {
    var b = el('button', primary ? 'primary readbtn' : 'readbtn');
    b.type = 'button';
    b.appendChild(icon(ICON_BOOK));
    b.appendChild(el('span', null, primary ? T.readNow : T.readIt));
    b.onclick = function () { openReader(u, b); };
    return b;
  }

  // ── Ortak parçalar ────────────────────────────────────────────────────────
  function icon(d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '1.6');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    // ⚠️ Boyutsuz SVG kapsayıcıyı DOLDURUR; viewBox tek başına yetmez
    // (halka.html'de 277x277 px çizilen bir ikon bu yüzden oluştu).
    s.setAttribute('width', '16'); s.setAttribute('height', '16');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }
  function panelHead(text, d) {
    var h = el('div', 'panel-head');
    h.appendChild(icon(d));
    h.appendChild(el('span', null, text));
    return h;
  }
  var ICON_PROGRESS = 'M3 12h4l3 8 4-16 3 8h4';
  var ICON_MINE     = 'M4 7h16M4 12h16M4 17h10';
  var ICON_NEXT     = 'M5 12h14M13 6l6 6-6 6';
  var ICON_CYCLE    = 'M4 12a8 8 0 0 1 13.7-5.7L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.7L4 16M4 20v-4h4';
  var ICON_ZIKIR    = 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z';

  /**
   * Üç durumlu ilerleme.
   * ⚠️ ALTIN KULLANMA: "üstlenildi"yi altın yapmak onu ödül gibi gösterir.
   */
  function progressNode() {
    var total = board.total, done = board.done, held = board.claimed;
    var free = Math.max(0, total - done - held);

    var wrap = el('div', 'panel');
    wrap.appendChild(panelHead(T.ongoing, ICON_PROGRESS));
    var bar = el('div', 'bar');
    var d = el('div', 'done'); d.style.width = (done / Math.max(1,total) * 100) + '%';
    var h = el('div', 'held'); h.style.width = (held / Math.max(1,total) * 100) + '%';
    bar.appendChild(d); bar.appendChild(h);
    wrap.appendChild(bar);

    // ⚠️ Sıfır yazılmaz (5 Eki 2026): "0 üstlenildi" sayfayı ölü gösteriyordu.
    // Sayısı sıfır olan durum lejanttan çıkar; müsait her zaman kalır.
    var lg = el('div', 'legend');
    [[T.lgDone, done, 'var(--done)'], [T.lgHeld, held, 'var(--held)'],
     [T.lgFree, free, 'var(--free)']].forEach(function (p) {
      if (!p[1] && p[0] !== T.lgFree) return;
      var k = el('span', 'k');
      var dot = el('span', 'dot'); dot.style.background = p[2];
      k.appendChild(dot);
      k.appendChild(el('span', null, nf(p[1]) + ' ' + p[0]));
      lg.appendChild(k);
    });
    wrap.appendChild(lg);

    // Kimse bir bölüm üstlenmemişken sıfırın yerine sakin ve DOĞRU bir satır:
    // okumanın sürdüğü yer (önerilen cüz ve sayfa aralığı). Veri zaten
    // tahtada var (suggest + groups), yeni istek atılmaz.
    if (!held) {
      var sg = board.suggest, g = null;
      if (sg) (board.groups || []).forEach(function (x) { if (x.g === sg.g) g = x; });
      if (g && g.start && g.end) {
        // {n} yalniz cuz numarasi: Fransizcada cumle icinde kucuk harf 'juz' (etiket 'Juz 7' buyuk harfle).
        wrap.appendChild(el('div', 'legend goes', fmt(T.goesOn, { c: groupLabel(g), n: g.g, a: g.start, b: g.end })));
      }
    }

    // Bitiş tarihi YOK, tur VAR: sonsuz döngünün kaçıncı turundayız.
    var cy = el('div', 'cycle');
    cy.appendChild(icon(ICON_CYCLE));
    cy.appendChild(el('span', null,
      board.cycle > 1 ? fmt(T.cycleN, { n: board.cycle }) : T.cycleFirst));
    wrap.appendChild(cy);
    return wrap;
  }

  /**
   * Misafirin KENDİ aldıkları. Jeton tarayıcıda saklı; sunucu yalnız o jetonla
   * eşleşen satırları döndürüyor, BAŞKASININ bölümü asla görünmez.
   */
  function myNode() {
    var list = (board && board.mine) || [];
    if (!list.length) return null;
    var box = el('div', 'panel');
    box.appendChild(panelHead(T.myLbl, ICON_MINE));
    list.forEach(function (m) {
      var row = el('div', 'mine-row');
      row.appendChild(el('div', 'p', unitLabel(m.start, m.end)));
      var r = refLabel(m.start, m.end);
      if (r) row.appendChild(el('div', 'r', '(' + r + ')'));
      row.appendChild(readButton({ start: m.start, end: m.end, id: m.id, confirmed: m.status === 'confirmed' }, false));

      if (m.status === 'confirmed') {
        row.appendChild(el('div', 'tick', '✓ ' + T.doneMark));
      } else if (m.stale) {
        // Tur döndü: birim artık yok, iade edilecek bir şey de yok. Ama kişi
        // gerçekten okuduysa "Tamamladım" diyebilmeli; kaydı onun defteri.
        var acts0 = el('div', 'acts');
        var ok0 = el('button', 'primary', T.markDone);
        ok0.onclick = function () { confirmClaim(m.id); };
        acts0.appendChild(ok0);
        row.appendChild(acts0);
        row.appendChild(el('div', 'past', T.pastCycle));
      } else {
        var acts = el('div', 'acts');
        var ok = el('button', 'primary', T.markDone);
        ok.onclick = function () { confirmClaim(m.id); };
        // İki dokunuşlu onay: yanlışlıkla iade edip bölümü kaybetmesin.
        var rm = el('button', 'ghost', T.dropIt);
        var armed = false;
        rm.onclick = function () {
          if (!armed) { armed = true; rm.textContent = T.sure; return; }
          dropClaim(m.id);
        };
        acts.appendChild(ok); acts.appendChild(rm);
        row.appendChild(acts);
      }
      box.appendChild(row);
    });
    return box;
  }

  function groupLabel(g) { return fmt(T.cuzN, { n:g.g }); }

  /**
   * Öneri kartı TEK SAYFA önerir (3 Ara 2026, kullanıcı): "1. Cüz · Bunu al"
   * kişiye bütün cüzü alacakmış gibi görünüyor, vazgeçiriyordu. Kart artık
   * sunucunun vereceği ilk boş sayfayı adıyla gösterir ("Sayfa 21, Bakara
   * 136 → 141"); "Bu sayfayı al" ağa çıkmadan onay ekranına 1 sayfa seçili
   * gider, daha fazlası orada seçilir.
   * Sayfayı bilmek için 'offer' (okuma, misafir kaydı yaratmaz) önceden
   * çağrılır. ⚠️ Yalnız öneri grubu, tur ya da kişinin kotası değişince
   * yeniden sorulur; 20 sn'lik yoklamada her seferinde DEĞİL (IP hız sınırı
   * 30/dk, paylaşılan IP'ler). Sayfa o arada başkasına gittiyse onay
   * 'block_taken' döner, önbellek silinir, kart tazelenir.
   * Teklif gelmezse kart eski hâliyle (cüz + "Bunu al") çizilir.
   */
  var sgOffer = null, sgKey = null, sgBusy = false;
  function suggestKey(b) {
    if (!b || !b.active || !b.suggest || (b.quota_max - b.quota_used) <= 0) return null;
    return [b.cycle, b.suggest.g, b.quota_used].join(':');
  }
  /**
   * Yoğunlukta herkese AYNI sayfa önerilmesin (3 Ara 2026): sunucunun teklifi
   * belirlenimci (cüzün ilk boş koşusu), yani aynı anda gelen herkes aynı
   * sayfayı görüp aynı anda basıyordu; biri alıyor, gerisi "az önce alındı"
   * görüyordu. Öneri artık boş sayfası olan ilk SPREAD_GROUPS cüzden (sunucunun
   * önerdiği cüz her zaman dahil) boş sayfa sayısıyla AĞIRLIKLI rastgele bir
   * cüzden, o cüzün ilk boş koşusunun RASTGELE bir sayfasından gelir. Hatim yine
   * baştan sona doğru dolar; çakışma olursa onay ekranı yerinde başka sayfa önerir.
   * ⚠️ Yalnız öneri kartı ve çakışma sonrası tek sayfalık teklif rastgele.
   * Haritadan cüz seçen kişiye koşunun BAŞI verilir (bütün cüzü alabilsin).
   */
  var SPREAD_GROUPS = 3;
  function spreadGroup(b) {
    var c = [], seen = {}, groups = b.groups || [];
    function add(x) { if (x && x.free > 0 && !seen[x.g]) { seen[x.g] = 1; c.push(x); } }
    groups.forEach(function (x) { if (x.g === b.suggest.g) add(x); });
    groups.forEach(function (x) { if (c.length < SPREAD_GROUPS) add(x); });
    if (!c.length) return b.suggest.g;
    // Sunucunun önerdiği (çoğu zaman bitmek üzere olan) cüz az boş sayfayla da şans bulsun.
    function w(x) { return x.g === b.suggest.g ? Math.max(x.free, 5) : x.free; }
    var sum = 0; c.forEach(function (x) { sum += w(x); });
    var r = Math.random() * sum;
    for (var i = 0; i < c.length; i++) { r -= w(c[i]); if (r < 0) return c[i].g; }
    return c[c.length - 1].g;
  }
  /** Teklif edilen boş koşunun içinden rastgele bir başlangıç (sonu aynı kalır). */
  function randomStart(o, g) {
    var n = o.end - o.start + 1;
    return { start: o.start + Math.floor(Math.random() * n), end: o.end, g: g };
  }

  function prefetchSuggest(b) {
    var k = suggestKey(b);
    if (!k) { sgOffer = null; sgKey = null; return Promise.resolve(false); }
    if (k === sgKey || sgBusy) return Promise.resolve(false);
    sgBusy = true;
    var gg = spreadGroup(b);
    return call('offer', { type: HATIM_TYPE, group: gg }).then(function (r) {
      sgBusy = false;
      var ok = r.status === 200 && r.body.ok && r.body.offer;
      sgOffer = ok ? randomStart(r.body.offer, gg) : null;
      sgKey = k; // başarısızsa da aynı anahtarı tekrar tekrar sorma
      return !!ok;
    }, function () { sgBusy = false; sgOffer = null; sgKey = k; return false; });
  }
  function forgetSuggest() { sgOffer = null; sgKey = null; }

  function suggestNode() {
    var sg = board.suggest;
    if (!sg) return null;
    var g = null;
    (board.groups || []).forEach(function (x) { if (x.g === sg.g) g = x; });
    if (!g) return null;
    var free = unitCount(sg.free);
    var so = (sgKey === suggestKey(board)) ? sgOffer : null;
    var og = null;
    if (so) (board.groups || []).forEach(function (x) { if (x.g === so.g) og = x; });
    if (so && og && og.free > 0 && so.start >= og.start && so.start <= og.end) {
      g = og; free = unitCount(og.free);
      var bx = el('div', 'suggest');
      bx.appendChild(panelHead(T.nextPage, ICON_NEXT));
      bx.appendChild(el('div', 'cuz', unitLabel(so.start, so.start)));
      var rf = refLabel(so.start, so.start);
      if (rf) bx.appendChild(el('div', 'ref', rf));
      // Yarım cüzde "bitmesine N kaldı", hiç dokunulmamışta "N müsait".
      bx.appendChild(el('div', 'sub', g.free < g.total
        ? fmt(T.inC,   { c: groupLabel(g), p: free })
        : fmt(T.freeC, { c: groupLabel(g), p: free })));
      var tb = el('button', 'primary', T.takePage);
      tb.onclick = function () { notice = null; offer = so; chosenLen = 1; renderConfirm(); };
      bx.appendChild(tb);
      return bx;
    }
    // Teklif henüz yok (Zikir'den Hatim'e geçiş gibi): eski kartı çiz, sor,
    // gelince kartı tazele.
    if (!sgBusy && sgKey !== suggestKey(board)) {
      prefetchSuggest(board).then(function (got) {
        if (got && mode === 'board' && tab === 'hatim') renderBoard();
      });
    }
    var box = el('div', 'suggest');
    box.appendChild(panelHead(T.nextLbl, ICON_NEXT));
    box.appendChild(el('div', 'cuz', groupLabel(g)));
    // ⚠️ "closes" yalnız grup GERÇEKTEN yarımsa true gelir; hiç dokunulmamış
    // cüze "bitmesine N sayfa kaldı" demek yanlış olur, kimse başlamamıştır.
    box.appendChild(el('div', 'sub', sg.closes
      ? fmt(T.closesIn, { p: unitCount(sg.free) })
      : fmt(T.freeIn,   { p: unitCount(sg.free) })));
    var b = el('button', 'primary', T.takeThis);
    b.onclick = function () { pickGroup(g.g); };
    box.appendChild(b);
    return box;
  }

  var ICON_MAP = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z';

  function gridNode() {
    var wrap = el('div', 'map');
    wrap.appendChild(panelHead(T.mapHead, ICON_MAP));
    var tabs = el('div', 'tabs');
    // Bölmeli seçici: seçili olan aria-pressed ile söylenir (ekran okuyucu).
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', T.mapHead);
    [['avail', T.avail], ['all', T.all]].forEach(function (p) {
      var b = el('button', filter === p[0] ? 'on' : '', p[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', filter === p[0] ? 'true' : 'false');
      b.onclick = function () { notice = null; filter = p[0]; renderBoard(); };
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    var grid = el('div', 'grid');
    // ⛔ Sıra 1→N SABİT. Doluları sona atmak mekânsal hafızayı bozar;
    // "Müsait" süzgeci zaten onları kaldırıyor. (Uygulamanın kendi ızgarası
    // sona sıralıyor; web'de BİLEREK yapmıyoruz.)
    (board.groups || []).forEach(function (c) {
      if (filter === 'avail' && c.free === 0) return;
      var full = c.free === 0;
      var cell = el('div', 'cell' + (full ? ' full' : ''));
      cell.appendChild(el('div', 'n', String(c.g)));
      cell.appendChild(el('div', 'u', T.cuzWord));
      cell.appendChild(el('div', 's',
        full ? T.full : fmt(T.freeIn, { p: unitCount(c.free) })));
      // Çubuk yalnız KISMİ dolulukta anlamlı; boş ve dolu kartta gürültü.
      if (!full && c.free < c.total) {
        var b = el('div', 'b');
        var bi = el('i'); bi.style.width = ((c.total - c.free) / c.total * 100) + '%';
        b.appendChild(bi); cell.appendChild(b);
      }
      if (!full) {
        cell.onclick = function () { pickGroup(c.g); };
        // Ekran okuyucu ve klavye için düğme (Enter/Boşluk).
        cell.setAttribute('role', 'button');
        cell.tabIndex = 0;
        cell.onkeydown = function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cell.click(); }
        };
      }
      grid.appendChild(cell);
    });
    wrap.appendChild(grid);
    return wrap;
  }

  // ── Zikir ─────────────────────────────────────────────────────────────────
  var zItem = null, zSession = 0;

  function dhikrText(slug) {
    var t = (DHIKR[lang] && DHIKR[lang][slug]) || (DHIKR.en && DHIKR.en[slug]);
    return t || [slug, ''];
  }

  /** Tek zikrin içeriği. İKİ görünüm de bunu kullanır: daraltılmışta yatay
   *  kaydırılan kartın içi, genişletilmişte listedeki satır. Ayrışırlarsa
   *  aynı zikir iki yerde farklı görünür. */
  function zikirNode(it, cls) {
    var txt = dhikrText(it.slug);
    var row = el('div', cls);
    row.appendChild(el('div', 'zname', txt[0]));
    if (txt[1]) row.appendChild(el('div', 'zmean', txt[1]));
    // Arapça yalnız KISA zikirlerde var (uzun sûrelerin metni burada
    // tutulmuyor, docs §5.3). Yoksa satır hiç çizilmez.
    if (it.arabic) row.appendChild(el('div', 'zar', it.arabic));

    // ⚠️ NEREDEYSE BOŞ SAYAÇ GÖSTERİLMEZ (5 Eki 2026). "356 / 1.000.000" gibi
    // bir sayı, hemen üstteki "dünyanın her yerinden okuyanlarla" cümlesini
    // yalanlıyor gibi duruyordu. Hedefin %10'una ulaşmamış ve henüz tur
    // tamamlamamış zikirde sayı ve çubuk çizilmez; ad ve "Sayıma katıl" kalır.
    // Hedefler DEĞİŞTİRİLMEZ (uygulamayla ortak) ve sayı UYDURULMAZ.
    var quiet = !(it.rounds > 0) && (it.current || 0) < QUIET_FRAC * Math.max(1, it.target);
    if (quiet) row.classList.add('quiet');
    else {
      var bar = el('div', 'bar');
      var d = el('div', 'done');
      d.style.width = (Math.min(1, (it.current || 0) / Math.max(1, it.target)) * 100) + '%';
      bar.appendChild(d);
      row.appendChild(bar);

      var nums = el('div', 'znums');
      var left = el('span');
      left.appendChild(el('b', null, nf(it.current)));
      left.appendChild(el('span', null, ' / ' + nf(it.target)));
      nums.appendChild(left);
      if (it.rounds > 0) nums.appendChild(el('span', null, fmt(T.zRounds, { n: nf(it.rounds) })));
      row.appendChild(nums);
    }

    if (it.mine > 0) row.appendChild(el('div', 'zmine', fmt(T.zMine, { n: nf(it.mine) })));

    var b = el('button', 'primary', T.zAdd);
    b.type = 'button';
    // Altı düğmenin hepsi "Sayıma katıl" diyor; ekran okuyucu hangisi olduğunu bilsin.
    b.setAttribute('aria-label', fmt(T.zAddFor, { n: txt[0] }));
    b.onclick = function () { openCounter(it); };
    row.appendChild(b);
    return row;
  }

  // Sayaç bu oranın altındaysa (ve hiç tur tamamlanmadıysa) sayı gösterilmez.
  // 0,02 yetmedi: "Fâtiha 3 / 41" (%7) ve "Hasbünallah 31 / 500" (%6) yine
  // boş sayaç gibi okunuyordu (5 Eki 2026). Ad, anlam, Arapça ve düğme kalır.
  var QUIET_FRAC = 0.1;

  var REDUCED = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /**
   * Sekmeler arası yumuşak geçiş.
   *
   * ⚠️ ASIL SORUN ANİMASYON DEĞİL AĞDI: ilk yazımda sekmeye basınca
   * `goBoard()` çağrılıyor, o da iki isteği yeniden atıyordu. Oysa tahta ve
   * zikirler ZATEN bellekte (loadBoard ikisini birden çekiyor). Kullanıcı önce
   * birkaç yüz milisaniye bekliyor, sonra ekran tek karede değişiyordu; bu
   * "takılma" diye okunuyordu (kullanıcı bildirimi, 9 Eyl 2026).
   * Artık sekme değişimi AĞA ÇIKMIYOR, yalnız yeniden çiziyor.
   *
   * ⚠️ Sönme süresi kısa (130 ms). Uzun olsaydı "yavaş" diye okunurdu; yükseklik
   * değişimi de opaklık sıfırken oluyor, o yüzden sıçrama görünmüyor.
   */
  function swapStage(render) {
    if (REDUCED) { render(); ensureTabsVisible(); return; }
    stageEl.classList.add('fading');
    setTimeout(function () {
      render();
      void stageEl.offsetHeight;              // reflow: geçiş sıfırdan başlasın
      stageEl.classList.remove('fading');
      ensureTabsVisible();
    }, 130);
  }

  /**
   * Zikir listesi uzun; dibindeyken Hatim'e geçen kişi ızgaranın ortasına
   * düşüyordu. Sekme satırı ekranın üstünde kaldıysa oraya dönülür.
   * ⚠️ Yalnız GEREKİRSE: her geçişte kaydırmak da rahatsız edici olurdu.
   */
  function ensureTabsVisible() {
    var t = stageEl.querySelector('.tabs.main');
    if (!t) return;
    var top = t.getBoundingClientRect().top;
    if (top >= 0) return;
    window.scrollTo({ top: window.scrollY + top - 64,
                      behavior: REDUCED ? 'auto' : 'smooth' });
  }

  function tabsNode() {
    var w = el('div', 'tabs main');
    // Bölmeli seçici (Zikir | Hatim): seçili bölme aria-pressed ile söylenir.
    w.setAttribute('role', 'group');
    w.setAttribute('aria-label', T.pageTitle);
    [['zikir', T.tabZikir], ['hatim', T.tabHatim]].forEach(function (p) {
      var b = el('button', tab === p[0] ? 'on' : '', p[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', tab === p[0] ? 'true' : 'false');
      b.onclick = function () {
        if (tab === p[0]) return;
        tab = p[0]; offer = null; chosenLen = null; zItem = null; filter = 'avail'; notice = null;
        mode = 'board';
        // ⚠️ URL'i yalnız kendi sayfasında yaz; ana sayfa kartı sekmesiz.
        if (CHROME) { try { history.replaceState(null, '', location.pathname + '?t=' + tab); } catch (e) {} }
        // ⛔ goBoard() ÇAĞIRMA: o ağa çıkar. Veri zaten bellekte.
        if (!haveData()) { stageMessage(T.loading); refresh(); return; }
        swapStage(renderAnyBoard);
        // Yalnız açık sekme yoklanıyor: bu sekmenin verisi bayatsa arkadan tek istek.
        if (Date.now() - dataAt[tab] > POLL_MS && !failDelay) refresh();
      };
      w.appendChild(b);
    });
    return w;
  }

  /** Zikir sekmesi: bütün zikirler tam hâliyle, dikey liste. Yatay şerit
   *  daraltılmış görünüm içindi; sekme geldiği için o hâl kalktı. */
  function renderZikirTab() {
    mode = 'board';
    hideAppCta();
    var st = stageEl; clearStage();
    var mid = el('div', 'mid'); st.appendChild(mid);
    mid.appendChild(tabsNode());

    var items = (dhikr && dhikr.items) || [];
    if (!items.length) { mid.appendChild(el('div', 'msg', T.zNone)); showAppCta(); return; }

    var box = el('div', 'panel');
    box.appendChild(panelHead(T.zHead, ICON_ZIKIR));
    items.forEach(function (it) { box.appendChild(zikirNode(it, 'zrow')); });
    mid.appendChild(box);
    showAppCta();
  }

  function openCounter(it) { zItem = it; zSession = 0; renderCounter(); }

  /**
   * Sayaç. Serbest sayı girişi BİLEREK YOK: biri "10000" yazarsa ortak sayaç
   * anlamsızlaşır. Yalnız dokunma ve iki çip (+33/+100); adımlar tesbih
   * turlarına karşılık geliyor (uygulamadaki kararın aynısı).
   */
  // errMsg: gönderim düştüyse sayaç SAYIYLA BİRLİKTE geri gelir, üstünde not
  // (halka.html ile aynı; eskiden hata ekranı saydığı sayıyı ekrandan siliyordu).
  function renderCounter(errMsg) {
    mode = 'count';
    hideAppCta();
    var host = stageEl; clearStage();
    var st = el('div', 'narrow'); host.appendChild(st);
    if (errMsg) st.appendChild(el('div', 'msg err', errMsg));
    var txt = dhikrText(zItem.slug);

    var card = el('div', 'block zcount');
    card.appendChild(el('div', 'zname', txt[0]));
    if (zItem.arabic) card.appendChild(el('div', 'zar', zItem.arabic));
    st.appendChild(card);

    var dial = el('div', 'zdial');
    dial.appendChild(el('div', 'v', nf(zSession)));
    dial.appendChild(el('div', 'l', T.zSession));
    dial.onclick = function () { zSession += 1; renderCounter(); };
    st.appendChild(dial);

    var chips = el('div', 'zchips');
    [33, 100].forEach(function (n) {
      var b = el('button', null, '+' + n);
      b.onclick = function (e) { e.stopPropagation(); zSession += n; renderCounter(); };
      chips.appendChild(b);
    });
    st.appendChild(chips);

    var send = el('button', 'primary', T.zSubmit);
    send.onclick = onContribute;
    st.appendChild(send);
    var no = el('button', 'ghost', T.cancel);
    no.onclick = function () { backToBoard(); };
    st.appendChild(no);
  }

  function onContribute() {
    if (zSession <= 0 || busy) return;
    busy = true;
    ensureGuest();
    // MUTLAK gönderiyoruz (sunucudaki katkı + bu oturum). Aynı istek iki kez
    // giderse sunucu GREATEST uyguladığı için ikincisi hiçbir şey değiştirmez.
    var absolute = (zItem.mine || 0) + zSession;
    var id = zItem.id;
    stageMessage(T.loading, false);
    call('dhikr_contribute', { dhikr_id: id, count: absolute, locale: lang })
      .then(function (r) {
        busy = false;
        if (r.status !== 200 || !r.body.ok) {
          var m = errText(r.body && r.body.error);
          renderCounter(m[0]);
          return;
        }
        zItem = null; zSession = 0;
        return goBoard();
      })
      .catch(function () { busy = false; renderCounter(T.error); });
  }

  // ── Kur'an / Cevşen tahtası ───────────────────────────────────────────────
  function renderBoard() {
    mode = 'board';
    hideAppCta();
    var st = stageEl;
    clearStage();

    // ⚠️ Geniş ekranda ızgara genişler, ilerleme ve "aldığın bölümler" DAR
    // kalır: uzun satır okumayı zorlaştırır.
    var mid = el('div', 'mid');
    mid.appendChild(tabsNode());
    mid.appendChild(progressNode());
    var mn = myNode(); if (mn) mid.appendChild(mn);
    st.appendChild(mid);

    if (notice) {
      var nt = el('div', 'msg notice', notice);
      nt.setAttribute('role', 'status');
      var nw = el('div', 'mid'); nw.appendChild(nt); st.appendChild(nw);
    }

    if (!board.active) { st.appendChild(el('div', 'msg', T.closed)); showAppCta(); return; }

    var left = board.quota_max - board.quota_used;
    if (left <= 0) {
      st.appendChild(el('div', 'msg', T.quota));
    } else if (!board.suggest) {
      st.appendChild(el('div', 'msg', T.none));
    } else {
      var sg = suggestNode();
      if (sg) { var w = el('div', 'mid'); w.appendChild(sg); st.appendChild(w); }
    }

    // ⚠️ Cüz haritası TAM AÇIK. "Genişlet" düğmesi YOK: bu sayfaya bilerek
    // gelen kişiden bir şeyi açmasını istemek gereksiz.
    if (left > 0) st.appendChild(gridNode());
    showAppCta();
  }

  /**
   * Miktar seçenekleri: 1, 2, 5, 10 + azami miktarın kendisi.
   * ⚠️ Bu "aralık seçtirmek" DEĞİL: kişi hangi sayfaları değil NE KADAR
   * okuyacağını seçiyor, başlangıç yine sunucunun verdiği yer.
   * 3 Ara 2026 (kullanıcı): tek sayfa da alınabilsin; eskiden en az 5'ti ve
   * varsayılan bölümün tamamıydı. Sunucu 1 birimlik aralığı zaten kabul ediyor
   * (web_global_commit: p_start <= p_end). Varsayılan en küçük seçenek.
   */
  function amountChoices(max) {
    var out = [];
    [1, 2, 5, 10].forEach(function (n) { if (n < max) out.push(n); });
    out.push(max);
    return out;
  }

  // note: geçici bir hata (yoğunluk, doğrulama) onay ekranında, seçimle birlikte gösterilir.
  function renderConfirm(note) {
    mode = 'confirm';
    hideAppCta();
    var host = stageEl; clearStage();
    var st = el('div', 'narrow'); host.appendChild(st);
    if (note) { var nn = el('div', 'msg notice', note); nn.setAttribute('role', 'status'); st.appendChild(nn); }
    var maxLen = offer.end - offer.start + 1;
    var opts = amountChoices(maxLen);
    if (chosenLen == null || chosenLen > maxLen) chosenLen = opts[0];
    var endU = offer.start + chosenLen - 1;

    var box = el('div', 'block');
    box.appendChild(el('div', 'pages', unitLabel(offer.start, endU)));
    var r = refLabel(offer.start, endU);
    if (r) box.appendChild(el('div', 'ref', '(' + r + ')'));
    box.appendChild(el('div', 'count', unitCount(chosenLen)));
    st.appendChild(box);

    if (opts.length > 1) {
      var amt = el('div', 'amt');
      amt.appendChild(el('div', 'lbl', T.amountLbl));
      var row = el('div', 'row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', T.amountLbl);
      opts.forEach(function (n) {
        var b = el('button', n === chosenLen ? 'on' : '', String(n));
        b.type = 'button';
        b.setAttribute('aria-pressed', n === chosenLen ? 'true' : 'false');
        b.onclick = function () { chosenLen = n; renderConfirm(); };
        row.appendChild(b);
      });
      amt.appendChild(row);
      st.appendChild(amt);
    }

    st.appendChild(el('div', 'msg', T.confirmQ));
    var yes = el('button', 'primary', T.confirm); yes.onclick = onConfirm;
    var no = el('button', 'ghost', T.cancel); no.onclick = function () { backToBoard(); };
    st.appendChild(yes); st.appendChild(no);
  }

  function renderDone(claim) {
    mode = 'done';
    var host = stageEl; clearStage();
    var st = el('div', 'narrow'); host.appendChild(st);
    st.appendChild(el('div', 'ok-title',
      fmt(T.entrustedU, { u: unitLabel(claim.start, claim.end) })));
    var r = refLabel(claim.start, claim.end);
    if (r) st.appendChild(el('div', 'ref', '(' + r + ')'));
    st.appendChild(el('div', 'msg', T.mayAccept));
    // Asıl adım okumak (3 Ara 2026): "Şimdi oku" birincil, "Başka bölüm al" ikincil.
    // X gibi uygulama içi tarayıcılar kapanınca misafir jetonu kaybolabilir;
    // okumayı aynı oturumda bitirebilmek bu yüzden de önemli.
    st.appendChild(readButton({ start: claim.start, end: claim.end, id: claim.claim_id }, true));
    loadReader().catch(function () {});

    if ((claim.quota_max - claim.quota_used) > 0) {
      st.appendChild(el('div', 'msg', T.another));
      var b = el('button', 'ghost', T.takeAnother);
      b.onclick = function () { goBoard(); };
      st.appendChild(b);
    }
    st.appendChild(shareBox());
    // Kurtarma bağlantısı: jeton tarayıcıda; başka cihazda da açabilsin.
    var rec = el('div', 'recovery');
    rec.appendChild(el('div', null, T.keepLink));
    var cp = el('button', 'ghost', T.copy);
    cp.onclick = function () {
      var url = location.origin + location.pathname + '?t=' + tab +
                '&g=' + encodeURIComponent(guestToken);
      if (navigator.clipboard) navigator.clipboard.writeText(url);
      cp.textContent = T.copied;
    };
    rec.appendChild(cp); st.appendChild(rec);
    showAppCta();
  }

  // ── Paylaş kutusu (teşekkür ekranı, 28 Eyl 2026) ─────────────────────────
  // Bölüm alındığı an ziyaretçinin en iyi anı: bir kişi daha getirmek bir
  // takipçiden değerli, bu yüzden önce PAYLAŞ, altında küçük takip satırı.
  // ⚠️ Paylaşılan adres HERKESE AÇIK hatim sayfasıdır; kurtarma bağlantısındaki
  // misafir jetonu (&g=) ASLA paylaşılmaz. TikTok bilerek yok (hesap kısıtlı).
  var SOCIAL = [
    ['Instagram', 'https://www.instagram.com/manevihalkaapp', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>'],
    ['YouTube', 'https://www.youtube.com/@manevihalkaapp', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg>'],
    ['X', 'https://x.com/ManeviHalkaApp', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 1.2h3.7l-8 9.2 9.4 12.5h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L0 1.2h7.6l5.2 6.9 6.1-6.9zm-1.3 19.5h2L6.5 3.2H4.3l13.3 17.5z"/></svg>'],
    ['Facebook', 'https://www.facebook.com/manevihalkaapp', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V14h2.7v8h3.3z"/></svg>'],
    ['Pinterest', 'https://www.pinterest.com/manevihalkaapp/', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/></svg>'],
    ['WhatsApp', 'https://whatsapp.com/channel/0029VbDM2z67IUYTITv3yY2V', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>']
  ];
  function shareBox() {
    var box = el('div', 'share-box');
    box.appendChild(el('div', 'share-q', T.shareQ));
    var btn = el('button', 'primary share-btn', T.shareBtn);
    btn.type = 'button';
    var url = location.origin + location.pathname + '?t=' + tab;
    btn.onclick = function () {
      if (navigator.share) {
        navigator.share({ title: 'Manevi Halka', text: T.shareText, url: url }).catch(function () {});
        return;
      }
      var full = T.shareText + ' ' + url;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(full).then(function () { btn.textContent = T.copied; }, function () {});
      }
    };
    box.appendChild(btn);
    var f = el('div', 'follow');
    f.appendChild(el('span', null, T.followTitle));
    var row = el('span', 'soc');
    SOCIAL.forEach(function (sc) {
      var a = document.createElement('a');
      a.href = sc[1]; a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', sc[0]);
      a.innerHTML = sc[2];
      row.appendChild(a);
    });
    f.appendChild(row);
    box.appendChild(f);
    return box;
  }

  // ── Akış ──────────────────────────────────────────────────────────────────
  /**
   * Sayfa iki bölümü birden gösterdiği için ikisi de tek turda çekilir.
   * ⚠️ Zikir çağrısı DÜŞERSE sayfa düşmez: tahta asıl içerik, zikir şeridi
   * boş kalır. Tersi geçerli değil, tahta gelmezse gösterilecek bir şey yok.
   */
  function loadBoard() {
    return Promise.all([
      call('board', { type: HATIM_TYPE }),
      call('dhikr_list', {})
    ]).then(function (rs) {
      var b = rs[0], d = rs[1];
      if (b.status !== 200 || !b.body.ok) throw loadErr(b);
      board = b.body.board;
      dhikr = (d.status === 200 && d.body && d.body.ok) ? d.body.dhikr : (dhikr || { items: [] });
      dataAt.hatim = Date.now();
      if (d.status === 200 && d.body && d.body.ok) dataAt.zikir = dataAt.hatim;
      // Hatim sekmesindeyken öneri kartının sayfası ilk çizimden ÖNCE gelsin
      // (paylaşılan ?t=hatim bağlantısında kart "1. Cüz"den "Sayfa 21"e atlamasın).
      if (tab !== 'hatim') return board;
      return prefetchSuggest(board).then(function () { return board; });
    });
  }

  function loadErr(r) {
    var code = r && r.body && r.body.error;
    var e = new Error('load'); e.userText = errText(code)[0]; e.code = code; return e;
  }

  /** Arka plan tazelemesi: YALNIZ açık sekmenin verisi, tek istek (İstek bütçesi). */
  function loadActive() {
    if (tab === 'zikir') {
      return call('dhikr_list', {}).then(function (d) {
        if (d.status !== 200 || !d.body || !d.body.ok) throw loadErr(d);
        dhikr = d.body.dhikr; dataAt.zikir = Date.now();
      });
    }
    return call('board', { type: HATIM_TYPE }).then(function (b) {
      if (b.status !== 200 || !b.body || !b.body.ok) throw loadErr(b);
      board = b.body.board; dataAt.hatim = Date.now();
      return prefetchSuggest(board);
    });
  }
  var dataAt = { hatim: 0, zikir: 0 };
  function haveData(t) { return (t || tab) === 'zikir' ? !!dhikr : !!board; }

  function renderAnyBoard() {
    return tab === 'zikir' ? renderZikirTab() : renderBoard();
  }

  /**
   * Seçilen bölüm o arada başkasına gittiyse: tahta tazelenir ve not tahtanın
   * üstünde DURUR ("Haritadan başka bir bölüm seç"). Bölüm kendiliğinden
   * verilmez; metin de bunu vaat etmez.
   */
  function boardWithNotice(text) {
    notice = text;
    forgetSuggest(); // önerilen sayfa da gitmiş olabilir
    goBoard().then(function () {
      var n = stageEl.querySelector('.notice');
      if (n && n.scrollIntoView) n.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' });
    });
  }

  function pickGroup(g) {
    if (busy) return;
    notice = null;
    busy = true;
    call('offer', { type: HATIM_TYPE, group: g }).then(function (r) {
      busy = false;
      if (r.status === 200 && r.body.ok && r.body.offer) {
        offer = r.body.offer; offer.g = g; chosenLen = null; renderConfirm();
        return;
      }
      var m = errText(r.body && r.body.error);
      if (m[1]) { boardWithNotice(m[0]); return; }
      stageMessage(m[0], m[0] === T.error);
      showAppCta();
    }).catch(function () { busy = false; stageMessage(T.error, true); });
  }

  function onConfirm() {
    if (busy || !offer) return;
    busy = true;
    ensureGuest();
    var endU = offer.start + (chosenLen || (offer.end - offer.start + 1)) - 1;
    call('commit', { type: HATIM_TYPE, start: offer.start, end: endU, locale: lang })
      .then(function (r) {
        busy = false;
        if (r.status === 200 && r.body.ok) { renderDone(r.body.claim); lastFetch = Date.now(); schedule(POLL_MS); loadBoard().catch(function () {}); return; }
        var code = r.body && r.body.error;
        var m = errText(code);
        if (code === 'block_taken' && offer && offer.g) { reofferAfterTaken(); return; }
        if (m[1]) { boardWithNotice(m[0]); return; }
        // Yoğunluk ya da doğrulama: sunucu hiçbir şey yazmadı. Kişi aynı ekranda
        // kalır, bir dokunuşla yeniden dener; sayfa alınmış GÖSTERİLMEZ.
        if (transient(code)) { renderConfirm(m[0]); return; }
        stageMessage(m[0], m[0] === T.error);
        showAppCta();
      })
      .catch(function () { busy = false; stageMessage(T.error, true); });
  }

  /**
   * Seçilen sayfa o arada başkasına gitti: kişiyi tahtaya atmak yerine aynı
   * ekranda AYNI cüzden yeni bir teklif (tek okuma isteği). Tek sayfa isteyene
   * yine rastgele bir sayfa, daha fazlasını isteyene koşunun başı. Cüz dolduysa
   * eskisi gibi tahtaya not ile dönülür.
   */
  function reofferAfterTaken() {
    var len = chosenLen || (offer.end - offer.start + 1), g = offer.g;
    var lost = unitLabel(offer.start, offer.start + len - 1);
    forgetSuggest();
    busy = true;
    call('offer', { type: HATIM_TYPE, group: g }).then(function (r) {
      busy = false;
      if (r.status === 200 && r.body.ok && r.body.offer) {
        var o = r.body.offer;
        offer = len === 1 ? randomStart(o, g) : { start: o.start, end: o.end, g: g };
        chosenLen = Math.min(len, offer.end - offer.start + 1);
        renderConfirm(fmt(T.takenNext, { u: lost }));
        return;
      }
      boardWithNotice(T.taken);
    }, function () { busy = false; boardWithNotice(T.taken); });
  }

  function confirmClaim(id) {
    if (busy) return;
    busy = true; notice = null;
    call('confirm', { claim_id: id }).then(function (r) {
      busy = false;
      if (r.status === 200 && r.body.ok) {
        // Tazeleme yoğunlukta düşerse de satır doğru görünsün.
        ((board && board.mine) || []).forEach(function (m) { if (m.id === id) m.status = 'confirmed'; });
        goBoard(); return;
      }
      var code = r.body && r.body.error, m = errText(code);
      if (transient(code) && haveData()) { notice = m[0]; mode = 'board'; renderAnyBoard(); return; }
      stageMessage(m[0], m[0] === T.error);
    }).catch(function () { busy = false; stageMessage(T.error, true); });
  }

  function dropClaim(id) {
    if (busy) return;
    busy = true; notice = null;
    call('drop', { claim_id: id }).then(function (r) {
      busy = false;
      if (r.status === 200 && r.body.ok) {
        if (board && board.mine) board.mine = board.mine.filter(function (m) { return m.id !== id; });
        goBoard(); return;
      }
      var code = r.body && r.body.error, m = errText(code);
      if (transient(code) && haveData()) { notice = m[0]; mode = 'board'; renderAnyBoard(); return; }
      stageMessage(m[0], m[0] === T.error);
    }).catch(function () { busy = false; stageMessage(T.error, true); });
  }

  /**
   * ARKA PLAN tazelemesi: yayın sinyali ve yoklama bunu çağırır. Moda saygı
   * duyar; onay ekranındaki kullanıcının önünden bloğu çekmez.
   *
   * ⚠️ KULLANICI İSTEĞİYLE geri dönmek için BUNU KULLANMA, goBoard() kullan.
   * halka.html'de ikisi aynı fonksiyondu ve "Vazgeç" sessizce çalışmıyordu:
   * mod hâlâ 'confirm' olduğu için erken dönüyordu.
   */
  function refresh() {
    lastFetch = Date.now();
    return loadActive().then(function () {
      failDelay = 0;
      // Onay, sayaç ve teşekkür ekranında kişinin önünden ekran çekilmez.
      if (mode === 'board' || mode === 'message') renderAnyBoard();
      schedule(POLL_MS);
    }, function () {
      // Son bilinen hâl ekranda KALIR; yoğunluk (429) ya da ağ kopması hata
      // olarak gösterilmez. Hiç veri yoksa sakin bir not, sayfa kendisi dener.
      failDelay = failDelay ? Math.min(failDelay * 2, MAX_BACKOFF) : POLL_MS * 2;
      if (mode === 'message' && !haveData()) stageMessage(T.busyLoad, false);
      schedule(failDelay);
    });
  }

  // ── Yoklama zamanlayıcısı (İstek bütçesi) ────────────────────────────────
  var pollTimer = null, pollAt = 0, lastFetch = 0, failDelay = 0;
  var lastAct = Date.now(), idle = false;
  function schedule(ms) {
    if (!CHROME) return;
    clearTimeout(pollTimer);
    pollAt = Date.now() + Math.max(0, ms);
    pollTimer = setTimeout(tick, Math.max(0, ms));
  }
  function tick() {
    pollTimer = null; pollAt = 0;
    if (document.hidden) return;                                // dönünce kurulur
    if (Date.now() - lastAct > IDLE_MS) { idle = true; return; } // dokununca kurulur
    if (busy || mode === 'confirm' || mode === 'count') { schedule(POLL_MS); return; }
    refresh();
  }
  /** Dokunma ya da sekmeye dönüş: veri bayatsa hemen, değilse vaktinde tazele. */
  function resume() {
    lastAct = Date.now();
    if (!idle && pollTimer) return;
    idle = false;
    if (failDelay) { if (!pollTimer) schedule(failDelay); return; }
    if (!pollTimer) schedule(Math.max(0, lastFetch + POLL_MS - Date.now()));
  }
  function startPolling() {
    if (!CHROME) return;
    var opt = { passive: true, capture: true };
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (idle || !pollTimer) resume(); else lastAct = Date.now(); }, opt);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) resume(); });
  }

  /** Kullanıcı vazgeçti: veri tazeyse ağa çıkmadan tahtaya dön. */
  function backToBoard() {
    offer = null; chosenLen = null; zItem = null; mode = 'board';
    if (haveData('hatim') && haveData('zikir') && Date.now() - lastFetch < POLL_MS) {
      swapStage(renderAnyBoard); return;
    }
    goBoard();
  }

  /** KULLANICI isteğiyle seçim ekranına dön. Modu zorlar, bu yüzden çalışır. */
  function goBoard() {
    offer = null; chosenLen = null; mode = 'board';
    lastFetch = Date.now();
    return loadBoard().then(function () {
      failDelay = 0; renderAnyBoard(); schedule(POLL_MS);
    }, function (e) {
      // Yazma zaten oldu, yalnız tazeleme düştü: son bilinen hâl SESSİZCE çizilir
      // (onay ve kaldırma satırı yerelde düzeltildi), bir sonraki tur tamamlar.
      if (haveData('hatim') && haveData('zikir')) { renderAnyBoard(); schedule(POLL_MS); return; }
      stageMessage((e && e.userText) || T.error, !e || !e.userText);
      showAppCta();
    });
  }

  // ── Anlık senkron ─────────────────────────────────────────────────────────
  // ⚠️ Gelen mesajın İÇERİĞİ OKUNMAZ. Kanal public ve adı TAHMİN EDİLEBİLİR
  // (halka.html'de konu event UUID'siydi, burada sabit) → herkes sahte sinyal
  // basabilir. Sinyal yalnız "şimdi tazele" demektir.
  function onSignal() {
    // Arka planda, boşta ya da geri çekilirken sinyal YOK SAYILIR: sahte sinyal
    // seli görünmeyen ya da kimsenin bakmadığı sekmeye iş yaptıramasın.
    if (busy || document.hidden || idle || failDelay) return;
    var due = Math.max(Date.now(), lastFetch + MIN_GAP);
    if (pollTimer && pollAt <= due) return; // daha erken bir tur zaten kurulu
    schedule(due - Date.now());
  }

  // Supabase istemcisi YALNIZ canlı senkron için ve KENDİ SUNUCUMUZDAN (CDN
  // her ziyaretçinin IP'sini üçüncü tarafa verirdi; sürüm dondurulmuş). 5 Eki
  // 2026'dan beri sayfa onu BEKLEMİYOR: 212 KB'lik dosya eskiden bileşenden
  // önce senkron yükleniyor, tahtanın ilk çizimini geciktiriyordu. Artık ilk
  // çizimden SONRA yüklenir. ⚠️ Yol "assets/" altında: Jekyll vendor/'ü atıyor.
  var SUPA_JS = '/assets/vendor/supabase-js-2.112.4.js';
  var supaLoading = null;
  function loadSupabase() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
    if (supaLoading) return supaLoading;
    supaLoading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = SUPA_JS; sc.async = true;
      sc.onload = function () {
        if (window.supabase && window.supabase.createClient) resolve(window.supabase);
        else { supaLoading = null; reject(new Error('supabase')); }
      };
      sc.onerror = function () { supaLoading = null; reject(new Error('supabase')); };
      document.head.appendChild(sc);
    });
    return supaLoading;
  }

  // Kanal ya da kütüphane gelmezse YENİDEN DENENİR (artan bekleme, en çok
  // RT_MAX_TRIES kez); o arada 20 sn'lik yoklama zaten sayıları tazeliyor.
  var RT_MAX_TRIES = 6, rtClient = null, rtLibTries = 0;
  function rtDelay(n) { return Math.min(60000, 2000 * Math.pow(2, n)); }

  function subscribeTopic(topic, eventName, tries) {
    var ch = rtClient.channel(topic).on('broadcast', { event: eventName }, onSignal);
    var handled = false;
    ch.subscribe(function (status) {
      if (handled || (status !== 'CHANNEL_ERROR' && status !== 'TIMED_OUT')) return;
      handled = true;
      // ⚠️ Yalnız hata ve zaman aşımında: removeChannel kendisi 'CLOSED' basar,
      // ona da yeniden abone olunsaydı döngü kurulurdu.
      try { rtClient.removeChannel(ch); } catch (e) { /* zaten kapalı */ }
      if (tries + 1 < RT_MAX_TRIES) {
        setTimeout(function () { subscribeTopic(topic, eventName, tries + 1); }, rtDelay(tries));
      }
    });
  }

  function startRealtime() {
    loadSupabase().then(function (sb) {
      if (!rtClient) rtClient = sb.createClient(SUPA_URL, SUPA_ANON);
      // Üç kaynak, üç kanal. Sekme değişince yeniden abone olmuyoruz: sinyal
      // zaten yalnız "tazele" diyor ve refresh() aktif sekmeyi çekiyor.
      subscribeTopic('global:hatim:quran', 'pool_change', 0);
      subscribeTopic('global:hatim:cevsen', 'pool_change', 0);
      subscribeTopic('global:dhikr', 'dhikr_change', 0);
    }).catch(function () {
      // Kütüphane yüklenemedi (ağ koptu vb.): biraz sonra yeniden.
      if (++rtLibTries < RT_MAX_TRIES) setTimeout(startRealtime, rtDelay(rtLibTries));
    });
  }

  // Ana sayfada dil seçici var: değişince bileşen yeniden kurulur. Kendi
  // sayfasında böyle bir olay YOK, dinlemek zararsız.
  document.addEventListener('mh:locale', function (e) {
    var next = String((e && e.detail) || '').slice(0, 2);
    if (!S[next] || next === lang) return;
    host.innerHTML = '';
    mount(host, { chrome: CHROME, lang: next, staticShell: STATIC_SHELL });
  });

  // ── Ana sayfa kartı ───────────────────────────────────────────────────────
  // Tek sakin kart: iki satır, iki sayı, tek eylem. ⛔ Kendi kendine dönen
  // slayt YOK (kullanıcı ile konuşuldu, 9 Eyl 2026): register'ı reklama
  // kaydırır, dönen banner'lar zaten kör noktaya düşer, ve hareket eden
  // içerik ekran okuyucuyla "hareketi azalt" tercihinde ayrı iş çıkarır.
  // İkna eden şey slogan değil sayının canlı olması.
  /**
   * ⚠️ Çubuk İSTEĞE BAĞLI. Zikir satırında BİLEREK yok: hedef 1.000.000 ve
   * sayaç 205, yani çubuk aylarca çizgi kadar bile dolmuyor ve "bozuk" diye
   * okunuyor (9 Eyl 2026). Kur'an satırında anlamlı, orada 604'te 27.
   */
  function sumRow(label, value, doneFrac, heldFrac) {
    var row = el('div', 'sumrow');
    row.appendChild(el('span', 'k', label));
    if (doneFrac != null) {
      var bar = el('div', 'bar');
      var d = el('div', 'done'); d.style.width = (Math.min(1, doneFrac) * 100) + '%';
      var h = el('div', 'held'); h.style.width = (Math.min(1, heldFrac || 0) * 100) + '%';
      bar.appendChild(d); bar.appendChild(h);
      row.appendChild(bar);
    } else {
      row.appendChild(el('span', 'spacer'));
    }
    row.appendChild(el('span', 'v', value));
    return row;
  }

  function renderCard() {
    var wrap = el('div', 'sum');
    stageEl.appendChild(wrap);
    // Tek okuma: özet ucu hem hatmi hem ilk zikri döner, misafir gerektirmez.
    call('summary', {}).then(function (r) {
      if (r.status !== 200 || !r.body.ok || !r.body.summary) return;
      var sum = r.body.summary, q = null;
      (sum.hatim || []).forEach(function (x) { if (x.type === 'quran') q = x; });
      if (!q || !q.total) return;

      // Hero'daki davet karti ayni sayiyi gosterir (index.html); ikinci istek
      // atmasin diye burada yayinlanir.
      try {
        window.MHHatimSummary = { open: q.open, openText: nf(q.open), done: q.done, claimed: q.claimed, total: q.total, cycle: q.cycle || 1 };
        document.dispatchEvent(new CustomEvent('mh:hatim-summary', { detail: window.MHHatimSummary }));
      } catch (e) { /* eski tarayici: davet statik kalir */ }

      wrap.appendChild(sumRow(T.tabHatim,
        fmt(T.freeIn, { p: unitCount(nf(q.open)) }),
        q.done / q.total, q.claimed / q.total));

      var d = sum.dhikr;
      if (d && d.target) {
        wrap.appendChild(sumRow(T.tabZikir,
          dhikrText(d.slug)[0] + ' · ' + nf(d.current) + ' / ' + nf(d.target)));
      }

      var a = el('a', 'cta-main', T.joinCta);
      a.href = PAGE_URL;
      wrap.appendChild(a);
    }).catch(function () { /* kartın metni statik; sayılar görünmez, o kadar */ });
  }

  // ── Açılış ────────────────────────────────────────────────────────────────
  if (!CHROME) { renderCard(); return; }

  // HTML iskeleti varsa "Yükleniyor" YAZILMAZ: iskelet ilk veriye kadar yerinde
  // kalır, sonra gerçek içerikle değişir (ilk yüklemede sayfa kaymasın).
  if (!SKELETON) stageMessage(T.loading);

  // Sûre künyeleri (yerel, küçük) ile tahta PARALEL çekilir; eskiden tahta
  // isteği künyeler inene kadar bekliyordu.
  var refsP = fetch('/data/quran-page-refs.json')
    .then(function (r) { return r.json(); })
    .then(function (j) { REFS = j.refs; NAMES = j.names; })
    .catch(function () { /* sûre adı gösterilemezse sayfa yine çalışır */ });

  lastFetch = Date.now();
  Promise.all([loadBoard(), refsP])
    .then(function () { renderAnyBoard(); return true; }, function (e) {
      var yogun = !e || !e.code || e.code === 'rate_limited';
      stageMessage(yogun ? T.busyLoad : (e.userText || T.error), !yogun && !e.userText);
      showAppCta();
      return false;
    })
    .then(function (ok) {
      if (!CHROME) return;
      startRealtime();
      startPolling();
      // İlk yükleme düştüyse sayfa kendisi yeniden dener (20 sn, sonra katlanarak).
      if (ok) schedule(POLL_MS); else { failDelay = 20000; schedule(failDelay); }
    });
  }

  return { mount: mount };
})();
