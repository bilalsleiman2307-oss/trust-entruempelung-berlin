(function () {
  'use strict';
  var d = document, w = window;
  var QUELLE = 'anfrage';
  var WA = '493023957118';
  var ruhig = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var feinZeiger = w.matchMedia && w.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function dl(o) { (w.dataLayer = w.dataLayer || []).push(o); }
  function mikro(fn, args) { try { if (w.rgnMikro && w.rgnMikro[fn]) w.rgnMikro[fn].apply(null, args); } catch (e) {} }
  function $(s, r) { return (r || d).querySelector(s); }
  function alle(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function beobachte(el, fn, opt) {
    if (!('IntersectionObserver' in w)) { fn(true); return null; }
    var io = new IntersectionObserver(function (en) { fn(en[0].isIntersecting); }, opt || {});
    io.observe(el); return io;
  }

  /* ---------- Formular ---------------------------------------------------- */
  var hauptBox = $('[data-quelle="' + QUELLE + '"]');
  var form = hauptBox && $('form', hauptBox);
  var rechnerZeile = '';
  var geheZu = function () {};
  alle('[data-formular]').forEach(function (box) { bauFormular(box); });
  function bauFormular(box) {
    var QUELLE = box.getAttribute('data-quelle');
    var form = $('form', box); if (!form) return;
    var haupt = box === hauptBox;
    var knopf = $('[type="submit"]', form), fertig = $('[data-fertig]', box), sendefehler = $('[data-sendefehler]', box);
    var schritte = alle('.schritt', form), standText = $('[data-schritt-text]', box), gesamt = schritte.length;
    var unterwegs = false, erledigt = false;
    function feld(n) { return form.elements[n]; }
    function aktKnopf() { var a = $('.schritt.is-aktiv', form); return (a && $('[type="submit"]', a)) || knopf; }
    function wert(n) { var f = feld(n); if (!f) return ''; if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) if (f[i].checked) return f[i].value; return ''; } return String(f.value || '').trim(); }
    function text(n) { var c = form.querySelector('input[name="' + n + '"]:checked'); return c ? c.getAttribute('data-text') || c.value : ''; }

    /* 27.11.2026: Mengen-Kacheln passend zur gewählten Leistung beschriften (Werte bleiben gleich) */
    var MENGEN = {
      firma: ['Ein paar Möbel', 'Ein Büroraum', 'Mehrere Räume', 'Ganze Etage / Firma'],
      keller: ['Ein paar Teile', 'Halb voll', 'Ganz voll', 'Keller + Dachboden'],
      sperrmuell: ['1–3 Teile', '4–10 Teile', 'Kleine Ladung', 'Große Ladung'],
      messie: ['Ein Raum', '2–3 Zimmer', 'Ganze Wohnung', 'Wohnung + Keller'],
      haushalt: ['Ein Raum', '2–3 Zimmer', 'Ganze Wohnung', 'Ganzes Haus']
    };
    var MENGEN_STD = null;
    function mengenText() {
      var r = alle('input[name="menge"]', form); if (!r.length) return;
      if (!MENGEN_STD) MENGEN_STD = r.map(function (x) { return [x.getAttribute('data-text'), x.closest('.kachel').querySelector('.kachel__in > span').textContent]; });
      var l = MENGEN[(form.querySelector('input[name="anliegen"]:checked') || {}).value];
      r.forEach(function (x, i) { var s = x.closest('.kachel').querySelector('.kachel__in > span'); x.setAttribute('data-text', l ? l[i] : MENGEN_STD[i][0]); s.textContent = l ? l[i] : MENGEN_STD[i][1]; });
    }

    var zu = function (n, fokus, still) {
      if (gesamt < 2) return;
      mengenText();
      schritte.forEach(function (s) {
        var an = +s.getAttribute('data-schritt') === n;
        s.hidden = !an; s.classList.toggle('is-aktiv', an);
      });
      if (standText) {
        var sn = $('.schritt[data-schritt="' + n + '"]', form), sl = sn && sn.getAttribute('data-stand');
        standText.textContent = 'Schritt ' + n + ' von ' + gesamt + (sl ? ' · ' + sl : (n === gesamt ? ' · Letzter Schritt' : ''));
      }
      if (fokus) {
        var ziel = $('.schritt[data-schritt="' + n + '"] input:not([type="hidden"]):not([tabindex="-1"])', form);
        if (ziel) { try { ziel.focus({ preventScroll: true }); } catch (e) {} }
      }
    };
    if (haupt) { geheZu = zu; w.trustFormular = { geheZu: zu }; }

    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t.type !== 'radio') return;
      alle('input[name="' + t.name + '"]', form).forEach(function (r) { r.closest('.kachel').classList.toggle('is-gewaehlt', r.checked); });
      var m = $('[data-fehler="' + t.name + '"]', form); if (m) m.hidden = true;
      var sch = t.closest('.schritt'), n = sch ? +sch.getAttribute('data-schritt') : gesamt;
      if (n < gesamt) setTimeout(function () { zu(n + 1, true); }, ruhig ? 0 : 260);
    });
    /* Klick auf die schon gewählte Kachel (lstg-Vorwahl oder nach „Zurück“) feuert kein change → trotzdem weiter */
    form.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || t.type !== 'radio') return;
      var sch = t.closest('.schritt'), n = sch ? +sch.getAttribute('data-schritt') : gesamt;
      if (n >= gesamt) return;
      setTimeout(function () { if (t.checked && sch && !sch.hidden) zu(n + 1, true); }, ruhig ? 30 : 320);
    });
    alle('[data-zurueck]', form).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = +b.closest('.schritt').getAttribute('data-schritt'), z = Math.max(1, n - 1);
        zu(z, true);
      });
    });

    function fehler(n, typ, msg) {
      var f = feld(n), ziel = (f && f.length && !f.tagName) ? f[0] : f;
      if (!ziel) return;
      var m = ziel.closest('.feld') ? ziel.closest('.feld').querySelector('.feld__fehler') : $('[data-fehler="' + n + '"]', form);
      if (ziel.setAttribute && ziel.type !== 'radio') ziel.setAttribute('aria-invalid', 'true');
      if (m) { m.textContent = msg; m.hidden = false; }
    }
    function fehlerWeg() {
      alle('[aria-invalid="true"]', form).forEach(function (e) { e.removeAttribute('aria-invalid'); });
      alle('.feld__fehler', form).forEach(function (e) { e.hidden = true; e.textContent = ''; });
      if (sendefehler) sendefehler.hidden = true;
    }
    form.addEventListener('input', function (e) {
      var t = e.target; if (t.getAttribute('aria-invalid') !== 'true') return;
      t.removeAttribute('aria-invalid'); var m = t.closest('.feld') && t.closest('.feld').querySelector('.feld__fehler'); if (m) m.hidden = true;
    });
    function pruefe(telFrei) {
      var ok = true;
      if (wert('name').length < 2) { fehler('name', 'pflichtfeld', 'Bitte tragen Sie Ihren Namen ein.'); ok = false; }
      var tel = wert('telefon'), z = tel.replace(/\D/g, '');
      if (!tel) { if (!telFrei) { fehler('telefon', 'pflichtfeld', 'Bitte tragen Sie Ihre Telefonnummer ein.'); ok = false; } }
      else if (z.length < 6 || /[^\d\s+\/().-]/.test(tel)) { fehler('telefon', 'format', 'Bitte prüfen Sie die Telefonnummer.'); ok = false; }
      return ok;
    }
    function fehlschlag() {
      unterwegs = false;
      var kf = aktKnopf(); kf.disabled = false; kf.removeAttribute('aria-busy');
      if (sendefehler) { sendefehler.hidden = false; try { sendefehler.focus(); } catch (e) {} }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (unterwegs || erledigt) return;
      fehlerWeg();
      if (feld('hp_notiz') && feld('hp_notiz').value) { if (sendefehler) sendefehler.hidden = false; return; }
      if (!wert('anliegen')) { zu(1, true); fehler('anliegen', 'pflichtfeld', 'Bitte wählen Sie aus, was geräumt werden soll.'); return; }
      var aktiv = $('.schritt.is-aktiv', form);
      var schritt = +aktiv.getAttribute('data-schritt');
      var mitMail = !!feld('email');
      if (schritt === 2 || schritt === gesamt && mitMail) {
        if (!feld('email').checkValidity()) {
          zu(2, false);
          fehler('email', 'format', 'Bitte prüfen Sie Ihre E-Mail-Adresse.');
          feld('email').focus();
          return;
        }
      }
      if (schritt < gesamt) {
        var antwort = { 1: 'anliegen', 3: 'menge', 4: 'zugang' }[schritt];
        if (antwort && !wert(antwort)) {
          fehler(antwort, 'pflichtfeld', 'Bitte wählen Sie eine Antwort aus.');
          return;
        }
        zu(schritt + 1, true);
        return;
      }
      if (!pruefe(mitMail)) {
        var ungueltig = $('[aria-invalid="true"]', form);
        if (ungueltig) ungueltig.focus();
        return;
      }
      var config = $('meta[name="kontakt-endpunkt"]');
      var endpoint = config && config.content;
      if (!/^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(endpoint || '')) {
        fehlschlag();
        return;
      }
      var daten = new FormData();
      daten.set('name', wert('name'));
      if (mitMail) daten.set('email', wert('email'));
      if (wert('telefon')) daten.set('Telefon', wert('telefon'));
      if (wert('ort')) daten.set('PLZ oder Bezirk', wert('ort'));
      daten.set('Leistung', text('anliegen'));
      if (text('menge')) daten.set('Menge', text('menge'));
      if (text('zugang')) daten.set('Etage oder Zugang', text('zugang'));
      if (haupt && rechnerZeile) daten.set('Richtpreis-Rechner', rechnerZeile);
      var variante = d.documentElement.getAttribute('data-lstg');
      if (variante && variante !== 'standard') daten.set('Seitenvariante', variante);

      unterwegs = true;
      var senden = aktKnopf();
      senden.disabled = true;
      senden.setAttribute('aria-busy', 'true');
      fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: daten, signal: AbortSignal.timeout(15000) })
        .then(async function (antwort) {
          if (!antwort.ok) throw new Error('Versand fehlgeschlagen');
          var ergebnis = await antwort.json();
          if (ergebnis.ok !== true) throw new Error('Versand nicht bestätigt');
          erledigt = true;
          form.hidden = true;
          alle('[data-vor-senden]', box).forEach(function (element) { element.hidden = true; });
          fertig.hidden = false;
          fertig.focus({ preventScroll: true });
          setTimeout(function () { location.assign('/danke/'); }, 500);
        })
        .catch(function () { fehlschlag(); });
    });

    /* Vorwahl aus Leistungskarten (nur Hauptformular) */
    if (haupt) alle('[data-vorwahl]').forEach(function (a) {
      a.addEventListener('click', function () {
        var r = $('input[name="anliegen"][value="' + a.getAttribute('data-vorwahl') + '"]', form);
        if (r && !erledigt) { r.checked = true; alle('input[name="anliegen"]', form).forEach(function (x) { x.closest('.kachel').classList.toggle('is-gewaehlt', x.checked); }); zu(2, false); }
      });
    });
  }

  /* ---------- Klick-Ereignisse Anruf / WhatsApp ---------------------------- */
  d.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="tel:"], a[href*="wa.me/"]') : null;
    if (!a) return;
    var sek = a.closest('[data-section]');
    dl({ event: a.getAttribute('href').indexOf('tel:') === 0 ? 'phone_click' : 'whatsapp_click', cta_id: a.getAttribute('data-cta') || '',
      section: a.closest('.schnell') ? 'leiste' : (a.closest('.popup') ? 'popup' : (sek ? sek.getAttribute('data-section') : (a.closest('header') ? 'kopf' : (a.closest('footer') ? 'fuss' : 'sonstige')))) });
  }, true);

  /* ---------- Schnellkontakt mobil ----------------------------------------- */
  var schnell = $('.schnell'), held = $('.held');
  if (schnell && held && 'IntersectionObserver' in w) {
    var ziele = [held].concat(alle('[data-formular]'));
    var sicht = ziele.map(function (z) { return z === held; });
    var setz = function () { schnell.classList.toggle('schnell--an', !sicht.some(Boolean)); };
    var sio = new IntersectionObserver(function (en) { en.forEach(function (x) { sicht[ziele.indexOf(x.target)] = x.isIntersecting; }); setz(); }, { threshold: 0 });
    ziele.forEach(function (z) { sio.observe(z); });
  }

  /* ---------- lstg: passende Leistung nach vorn ----------------------------- */
  (function () {
    var k = d.documentElement.getAttribute('data-lstg');
    var raster = $('[data-sortieren]');
    if (!raster || !k || k === 'standard') return;
    var thema = k === 'entruempelung' ? null : k;
    var karte = thema && $('[data-thema="' + thema + '"]', raster);
    if (karte) raster.insertBefore(karte, raster.firstElementChild);
  })();
  /* GTM: Seiteninhalt fertig (lstg-Texte gesetzt, Nummern im DOM) → Tel-Spiegel und Klick-Trigger neu einlesen */
  dl({ event: 'content_update' });

  /* ---------- Einblenden ---------------------------------------------------- */
  (function () {
    var rv = alle('[data-reveal]');
    if (ruhig || !('IntersectionObserver' in w)) { rv.forEach(function (e) { e.classList.add('rv-in'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('rv-in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (e, i) { e.style.setProperty('--rv-d', (i % 4) * 70 + 'ms'); io.observe(e); });
  })();

  /* ---------- Füllstand-Rechner (Richtpreis = untere m³-Grenze × €/m³) -------- */
  (function () {
    var rb = $('[data-rechner]');
    if (!rb) return;
    var D = JSON.parse($('[data-rechner-daten]', rb).textContent);
    var buehne = $('.r-buehne', rb), szene = $('.r-szene', rb);
    var items = alle('.r-it', szene);
    var st = { raum: 1, menge: 1 };
    var aktiv = false;

    function zahl(el, n) { return parseFloat(el.style.getPropertyValue(n)) || 0; }
    function laden(stufe) {
      var neu = [], weg = [];
      items.forEach(function (it) {
        var soll = +it.dataset.lv <= stufe, ist = it.classList.contains('is-drin');
        if (soll && !ist) neu.push(it);
        if (!soll && ist) weg.push(it);
      });
      neu.sort(function (a, b) { return (zahl(b, '--x') - zahl(a, '--x')) || (zahl(a, '--z') - zahl(b, '--z')); });
      neu.forEach(function (it, i) { it.style.setProperty('--j', ruhig ? 0 : i); it.classList.add('is-drin'); });
      weg.forEach(function (it) { it.style.setProperty('--j', 0); it.classList.remove('is-drin'); });
    }
    function setW(k, v) { alle('[data-w="' + k + '"]', rb).forEach(function (e) { e.textContent = v; }); }
    function rechne() {
      var r = st.raum, m = st.menge;
      var fu = Math.min(1, D.mitte[r][m] / D.laderaum), lad = D.ladungen[r][m];
      setW('volumen', D.volumen[r][m]);
      setW('ladungen', lad);
      var pm = +(d.documentElement.getAttribute('data-preis') || 39), unten = parseFloat(String(D.volumen[r][m]).replace(',', '.')) || 0;
      setW('richtpreis', 'ab ' + Math.round(unten * pm).toLocaleString('de-DE') + ' €');
      var bal = $('.r-balken i', rb); if (bal) bal.style.setProperty('--f', aktiv ? fu : 0);
      setW('fuellung', aktiv ? Math.round(fu * 100) + ' %' : '0 %');
      var mehr = $('[data-w="mehr"]', rb);
      if (mehr) { mehr.hidden = !(aktiv && lad !== '1'); setW('fahrten', lad + ' Fahrten'); }
      rechnerZeile = D.raeume[r] + ', ' + D.mengen[m] + ' (ca. ' + D.volumen[r][m] + ', ' + lad + (lad === '1' ? ' Ladung' : ' Ladungen') + ')';
      var wa = $('[data-rechner-wa]', rb);
      if (wa) wa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Hallo Trust, ich hätte gern einen Richtpreis.\nWas: ' + D.raeume[r] + '\nWie voll: ' + D.mengen[m] + '\nFotos schicke ich gleich mit.');
      if (aktiv) laden(D.stufe[r][m]);
    }
    alle('.seg', rb).forEach(function (seg) {
      var feld = seg.getAttribute('data-feld');
      alle('button', seg).forEach(function (b) {
        b.addEventListener('click', function () {
          alle('button', seg).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          st[feld] = +b.getAttribute('data-i');
          rechne();
          dl({ event: 'rgn_rechner', feld: feld, wert: b.textContent.trim() });
        });
      });
    });
    var cta = $('[data-rechner-cta]', rb);
    if (cta && form) cta.addEventListener('click', function () {
      var a = $('input[name="anliegen"][value="' + D.raum_formular[st.raum] + '"]', form);
      var m = $('input[name="menge"][value="' + D.menge_formular[st.menge] + '"]', form);
      [a, m].forEach(function (r) { if (r) r.checked = true; });
      alle('.kachel input', form).forEach(function (x) { x.closest('.kachel').classList.toggle('is-gewaehlt', x.checked); });
      geheZu(3, false);
      setTimeout(function () { var n = form.elements.name; if (n) { try { n.focus({ preventScroll: true }); } catch (e) {} } }, 700);
    });

    function massstab() {
      var s = szene.style;
      s.setProperty('--s', '1'); s.setProperty('--tx', '0px'); s.setProperty('--ty', '0px');
      var r = buehne.getBoundingClientRect(), bb = null;
      alle('[data-fit], .r-rad, .r-wand--hinten, .r-seite, .r-dach', szene).forEach(function (f) {
        var b = f.getBoundingClientRect();
        bb = bb ? { l: Math.min(bb.l, b.left), t: Math.min(bb.t, b.top), r: Math.max(bb.r, b.right), b: Math.max(bb.b, b.bottom) }
                : { l: b.left, t: b.top, r: b.right, b: b.bottom };
      });
      if (!bb || !r.width) return;
      var schmal = r.width < 560, oben = schmal ? 64 : 76, unten = schmal ? 30 : 54, rand = schmal ? 14 : 34;
      var fw = r.width - 2 * rand, fh = r.height - oben - unten;
      var k = Math.max(.42, Math.min(fw / (bb.r - bb.l), fh / (bb.b - bb.t), 1.35));
      var o = szene.getBoundingClientRect(), ox = o.left + o.width / 2, oy = o.top + o.height / 2;
      var cx = (bb.l + bb.r) / 2, cy = (bb.t + bb.b) / 2, zx = r.left + rand + fw / 2, zy = r.top + oben + fh / 2;
      s.setProperty('--s', k.toFixed(3));
      s.setProperty('--tx', (zx - (ox + k * (cx - ox))).toFixed(1) + 'px');
      s.setProperty('--ty', (zy - (oy + k * (cy - oy))).toFixed(1) + 'px');
    }
    massstab();
    if ('ResizeObserver' in w) new ResizeObserver(massstab).observe(buehne);
    else w.addEventListener('resize', massstab);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(massstab);

    var io = beobachte(buehne, function (an) {
      if (!an || aktiv) return;
      if (io) io.disconnect();
      buehne.classList.add('is-roentgen');
      setTimeout(function () { aktiv = true; rechne(); }, ruhig ? 0 : 650);
    }, { threshold: 0.45 });

    if (feinZeiger && !ruhig) {
      var zx = 0, zy = 0, x = 0, y = 0, raf = null;
      var tick = function () {
        x += (zx - x) * 0.08; y += (zy - y) * 0.08;
        szene.style.setProperty('--rz', (24 + x * 14).toFixed(2) + 'deg');
        szene.style.setProperty('--rx', (60 - y * 8).toFixed(2) + 'deg');
        raf = (Math.abs(zx - x) > 0.001 || Math.abs(zy - y) > 0.001) ? requestAnimationFrame(tick) : null;
      };
      buehne.addEventListener('pointermove', function (e) {
        var r = buehne.getBoundingClientRect();
        zx = (e.clientX - r.left) / r.width - 0.5; zy = (e.clientY - r.top) / r.height - 0.5;
        if (!raf) raf = requestAnimationFrame(tick);
      });
      buehne.addEventListener('pointerleave', function () { zx = 0; zy = 0; if (!raf) raf = requestAnimationFrame(tick); });
    }
    rechne();
  })();

  /* ---------- Einsatzgebiet: Karte im Grund --------------------------------- */
  function ebFit(svg, T, boxFn) {
    var r = svg.getBoundingClientRect(), wi = r.width, he = r.height; if (!wi || !he) return;
    var B = boxFn(wi, he), s = Math.min((B[2] - B[0]) / (T[2] - T[0]), (B[3] - B[1]) / (T[3] - T[1]));
    var cx = (T[0] + T[2]) / 2, cy = (T[1] + T[3]) / 2, bx = (B[0] + B[2]) / 2, by = (B[1] + B[3]) / 2;
    svg.setAttribute('viewBox', [(cx - bx / s).toFixed(1), (cy - by / s).toFixed(1), (wi / s).toFixed(1), (he / s).toFixed(1)].join(' '));
  }
  (function () {
    var s = d.getElementById('gebiet'); if (!s) return;
    var svg = $('svg', s), txt = $('.v1__text', s), mq = w.matchMedia('(max-width:767px)');
    var T = [-205, -143, 251, 232];
    var skala = function () { var m = svg.getScreenCTM(); if (m) svg.style.setProperty('--sk', (1 / m.a).toFixed(4)); };
    var setVB = function () {
      var tr = txt.getBoundingClientRect().right - s.getBoundingClientRect().left;
      s.style.setProperty('--tr', tr.toFixed(0) + 'px');
      if (mq.matches) ebFit(svg, T, function (wi, he) { return [wi * .03, he * .04, wi * .97, he * .86]; });
      else ebFit(svg, T, function (wi, he) { return [Math.min(tr + 110, wi * .5), he * .1, wi * .97, he * .9]; });
      skala();
    };
    if (mq.addEventListener) mq.addEventListener('change', setVB);
    w.addEventListener('resize', setVB, { passive: true });
    setVB();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(setVB);
    beobachte(s, function (an) { if (an) s.classList.add('an'); }, { threshold: 0.2 });
    var hl = function (k) {
      alle('.hl', s).forEach(function (e) { e.classList.remove('hl'); });
      if (k) alle('[data-ort="' + k + '"]', s).forEach(function (e) { e.classList.add('hl'); });
    };
    alle('.v1__z', s).forEach(function (b) {
      b.addEventListener('mouseenter', function () { hl(b.dataset.ort); });
      b.addEventListener('focus', function () { hl(b.dataset.ort); });
      b.addEventListener('click', function () { hl(b.dataset.ort); });
    });
    var liste = $('.v1__liste', s); if (liste) liste.addEventListener('mouseleave', function () { hl(null); });
  })();

  /* ---------- Pop-up: einmal je Besuch (RGN-Regel 20.10.2026) --------------- */
  var rgnPopupRegel = function (o) {
    var KEY = o.merker || 'rgn_popup_gesehen';
    var imSpeicher = false, fertig = false, uhr = null, handDa = !w.location.hash;
    var FORM = o.formular || 'form', OEFF = o.oeffner || '';
    var NICHT = '[id*="cookie"],[class*="cookie"],[id*="kekse"],[class*="kekse"],[id*="consent"],[class*="consent"],[id^="cc"],[class^="cc"]';
    var EV = ['focusin', 'input', 'change', 'click'];
    function gesehen() { if (imSpeicher) return true; try { return !!w.sessionStorage.getItem(KEY); } catch (e) { return false; } }
    function merken() { imSpeicher = true; try { w.sessionStorage.setItem(KEY, '1'); } catch (e) {} }
    function zumFormular(id) {
      var z = null;
      try { z = id ? d.getElementById(decodeURIComponent(id)) : null; } catch (e) {}
      return !!(z && (z.matches(FORM) || z.querySelector(FORM)));
    }
    function aus() {
      fertig = true;
      w.clearTimeout(uhr);
      w.removeEventListener('scroll', beiScroll);
      EV.forEach(function (n) { d.removeEventListener(n, formularAn, true); });
    }
    function formularAn(e) {
      var t = e.target;
      if (fertig || !t || !t.closest) return;
      if (o.popup && o.popup.contains(t)) return;
      if (t.closest(NICHT)) return;
      if (OEFF && e.type === 'click' && t.closest(OEFF)) { aus(); return; }
      var a = t.closest('a[href^="#"]');
      if (a && zumFormular(a.getAttribute('href').slice(1))) { aus(); return; }
      if (t.closest(FORM)) aus();
    }
    function versuchen() {
      if (fertig) return;
      if (o.warten && o.warten()) { w.clearTimeout(uhr); uhr = w.setTimeout(versuchen, 1500); return; }
      aus(); merken(); o.zeigen();
    }
    function beiScroll() {
      if (!handDa) return;
      var max = d.documentElement.scrollHeight - w.innerHeight;
      if (max <= 0 || (w.pageYOffset || d.documentElement.scrollTop) / max < 0.5) return;
      w.removeEventListener('scroll', beiScroll);
      w.clearTimeout(uhr);
      versuchen();
    }
    if (gesehen() || (o.schonGesehen && o.schonGesehen())) return;
    if (zumFormular(w.location.hash.slice(1))) return;
    if (!handDa) ['wheel', 'touchmove', 'keydown'].forEach(function (n) {
      w.addEventListener(n, function () { handDa = true; }, { passive: true, once: true });
    });
    EV.forEach(function (n) { d.addEventListener(n, formularAn, true); });
    w.addEventListener('scroll', beiScroll, { passive: true });
    var schon = (w.performance && w.performance.now) ? w.performance.now() : 0;
    uhr = w.setTimeout(versuchen, Math.max(0, 30000 - schon));
  };
  /* ---------- Leistungen: Karussell-Pfeile -------------------------------- */
  (function () {
    var band = $('.leistungen [data-sortieren]');
    var pf = alle('[data-l-pfeil]');
    if (!band || !pf.length) return;
    function schritt() { var k = band.querySelector('.l-karte'); return k ? k.getBoundingClientRect().width + 16 : 320; }
    function stand() {
      var max = band.scrollWidth - band.clientWidth - 2;
      pf[0].disabled = band.scrollLeft <= 2;
      pf[1].disabled = band.scrollLeft >= max;
    }
    pf.forEach(function (b) {
      b.addEventListener('click', function () {
        var n = parseInt(b.getAttribute('data-l-pfeil'), 10);
        band.scrollBy({ left: n * schritt() * (w.innerWidth >= 1024 ? 2 : 1), behavior: ruhig ? 'auto' : 'smooth' });
      });
    });
    band.addEventListener('scroll', stand, { passive: true });
    w.addEventListener('resize', stand);
    stand();
  })();

  /* ---------- WhatsApp-Chat abspielen ------------------------------------- */
  (function () {
    var st = $('[data-wa-stage]');
    if (!st || ruhig || !('IntersectionObserver' in w)) return;
    var msgs = alle('.msg', st), flow = $('.chat__flow', st), body = $('.chat__body', st);
    st.classList.add('is-schritt');
    var los = false;
    function abspielen() {
      if (los) return; los = true;
      msgs.forEach(function (m, i) {
        w.setTimeout(function () {
          m.classList.add('is-da');
          var ueber = m.offsetTop + m.offsetHeight - body.clientHeight + 12;
          flow.style.transform = ueber > 0 ? 'translateY(' + (-ueber) + 'px)' : '';
        }, 400 + i * 750);
      });
    }
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { abspielen(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(st);
  })();

  /* ---------- Bezirksliste mobil nach 6 Einträgen zuklappen -------------- */
  (function () {
    var li = $('.v1__liste'), kn = $('[data-bezirke-alle]');
    if (!li || !kn || li.children.length <= 6) return;
    li.classList.add('is-zu'); kn.hidden = false;
    kn.addEventListener('click', function () {
      var zu = li.classList.toggle('is-zu');
      kn.setAttribute('aria-expanded', zu ? 'false' : 'true');
      kn.firstChild.nodeValue = zu ? 'Alle 12 Bezirke' : 'Weniger anzeigen';
    });
  })();

  var pop = d.getElementById('popup');
  if (pop) {
    var zu = function () { pop.hidden = true; };
    alle('[data-popup-zu]', pop).forEach(function (b) { b.addEventListener('click', zu); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) zu(); });
    rgnPopupRegel({
      merker: 'trust_popup_gesehen',
      popup: pop,
      formular: '[data-formular]',
      oeffner: 'a[href="#anfrage"]',
      warten: function () { return !!(w.rgnConsentOffen && w.rgnConsentOffen()); },
      zeigen: function () { pop.hidden = false; dl({ event: 'popup_view', popup_id: 'whatsapp-fotos' }); }
    });
  }
})();

/* 22.11.2026 · Ablauf (EB-Muster v1): Leitung läuft durch, Symbole schalten nacheinander ein */
(function () {
  var h = document.querySelector('[data-abl]');
  if (!h || !('IntersectionObserver' in window)) return;
  var sek = h.closest('.abl'), ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var schritte = [].slice.call(h.querySelectorAll('.abl__schritt'));
  sek.classList.add('abl--js');
  function an() {
    h.classList.add('an');
    schritte.forEach(function (s, i) { setTimeout(function () { s.classList.add('an'); }, ruhig ? 0 : 200 + i * 700); });
  }
  if (ruhig) { an(); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { an(); io.disconnect(); } }); }, { threshold: .35 });
  io.observe(h);
})();

/* Zwischensektion V1: .an setzen */
(function(){var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;window.zwRM=rm;
var s=document.querySelector('[data-zw]');if(!s)return;
function an(){s.classList.add('an')}
if(rm||!('IntersectionObserver' in window)){an();return}
var io=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){an();io.disconnect()}})},{threshold:.3});io.observe(s)})();
