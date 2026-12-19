(function () {
  var C = window.MINTSTACK || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Year + timezone
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  var tz = 'UTC';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) {}
  $$('[data-tz]').forEach(function (el) { el.textContent = tz; });
  $$('input[name="timezone"]').forEach(function (el) { el.value = tz; });

  // WhatsApp links
  var waNum = String(C.whatsapp || '').replace(/\D/g, '');
  var waHref = waNum ? 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(C.whatsappText || '') : '#contact';
  $$('[data-wa]').forEach(function (a) {
    a.href = waHref;
    if (!waNum) { a.removeAttribute('target'); }
  });

  // Email links
  if (C.formEmail) {
    $$('[data-mail]').forEach(function (a) { a.href = 'mailto:' + C.formEmail; });
    $$('[data-mail-text]').forEach(function (el) { el.textContent = C.formEmail; });
  } else {
    $$('[data-mail]').forEach(function (a) { a.href = '#contact'; });
  }

  // Nav: dropdown + mobile menu + shadow
  var nav = $('.nav');
  var dd = $('.dd'), ddBtn = $('.dd-btn');
  if (ddBtn) ddBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = dd.classList.toggle('open');
    ddBtn.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', function () { if (dd) { dd.classList.remove('open'); ddBtn.setAttribute('aria-expanded', false); } });
  var burger = $('.burger');
  if (burger) burger.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-open'); }); });


  /* ================= Motion ================= */
  // Phones/tablets get a lightweight mode: native scrolling, content shown at once, no scroll-driven effects
  var lite = window.matchMedia('(max-width: 920px), (hover: none) and (pointer: coarse)').matches;
  if (lite) document.documentElement.classList.add('lite');
  var reduce = lite || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.25, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    $$('a[href*="#"]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var h = a.getAttribute('href'); var i = h.indexOf('#'); if (i < 0) return;
        var path = h.slice(0, i), id = h.slice(i + 1);
        if (!id || (path && path !== '' && new URL(h, location.href).pathname !== location.pathname)) return;
        var t = document.getElementById(id); if (!t) return;
        ev.preventDefault(); lenis.scrollTo(t, { offset: -80 }); history.replaceState(null, '', '#' + id);
      });
    });
  }

  // Mobile / no-Lenis: smooth-scroll in-page links; "Book" lands on the booking form itself
  if (!lenis) {
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href*="#"]'); if (!a) return;
      var h = a.getAttribute('href'), i = h.indexOf('#'), id = h.slice(i + 1);
      if (!id || id === 'contact' || new URL(h, location.href).pathname !== location.pathname) return;
      var t = document.getElementById(id); if (!t) return;
      if (id === 'book' && lite) t = t.querySelector('.book-card') || t;
      ev.preventDefault();
      document.body.classList.remove('menu-open');
      var y = t.getBoundingClientRect().top + (window.scrollY || pageYOffset) - (id === 'book' && lite ? 16 : 76);
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      history.replaceState(null, '', '#' + id);
    });
  }

  // "Get a proposal" -> bring the proposal form into view and blink it 3 times
  var flashForm = function () {
    var box = document.getElementById('contact'); if (!box) return false;
    var r = box.getBoundingClientRect(), inView = r.top >= 70 && r.bottom <= innerHeight;
    var y = (window.scrollY || pageYOffset) + r.top - Math.max(90, (innerHeight - r.height) / 2);
    if (!inView) { if (lenis) lenis.scrollTo(Math.max(0, y), { duration: .9 }); else window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
    setTimeout(function () {
      box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
      setTimeout(function () { box.classList.remove('flash'); var n = box.querySelector('input[name="name"]'); if (n && innerWidth > 920) n.focus({ preventScroll: true }); }, 1900);
    }, inView ? 0 : 850);
    return true;
  };
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href="#contact"]'); if (!a) return;
    if (!document.getElementById('contact')) { ev.preventDefault(); location.href = '/contact/#contact'; return; }
    ev.preventDefault(); ev.stopImmediatePropagation();
    var menu = document.querySelector('.nav.open, body.menu-open'); if (menu) { var bg = document.querySelector('[data-burger], .burger'); bg && bg.click(); }
    flashForm(); history.replaceState(null, '', '#contact');
  }, true);
  if (location.hash === '#contact') setTimeout(flashForm, 600);

  // Split headings into words
  if (!lite) $$('.split-hero, .split').forEach(function (h) {
    var i = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    };
    walk(h);
  });
  requestAnimationFrame(function () { $$('.split-hero').forEach(function (h) { setTimeout(function () { h.classList.add('in'); }, 150); }); });

  // Reveal on scroll
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else { $$('.reveal, .split-hero').forEach(function (el) { el.classList.add('in'); }); }

  // Counters
  var counted = false;
  var countUp = function () {
    if (counted) return; counted = true;
    $$('[data-count]').forEach(function (el) {
      var end = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '', t0 = null;
      var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); };
      if (!reduce) requestAnimationFrame(step);
    });
  };
  var statsEl = $('.stats');
  if (statsEl && 'IntersectionObserver' in window) { new IntersectionObserver(function (es) { if (es[0].isIntersecting) countUp(); }).observe(statsEl); }

  // Scroll-linked: progress bar, nav, parallax, story
  var progress = $('.progress');
  var para = $$('[data-speed]');
  var story = $('.story'), stage = $('.sv-stage'), steps = $$('.story-step'), line = $('.story-line i');
  var lastY = window.scrollY;
  var onScroll = function () {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    nav.classList.toggle('scrolled', y > 10);
    if (!document.body.classList.contains('menu-open')) nav.classList.toggle('hide', y > lastY && y > 500);
    lastY = y;
    if (!reduce) para.forEach(function (el) { el.style.transform = 'translate3d(0,' + (y * +el.getAttribute('data-speed')) + 'px,0)'; });
    if (story && steps.length) {
      var mid = innerHeight * 0.55, active = 0;
      steps.forEach(function (s, i) { var r = s.getBoundingClientRect(); if (r.top < mid) active = i; });
      steps.forEach(function (s, i) { s.classList.toggle('active', i === active); });
      if (stage) stage.setAttribute('data-stage', active);
      if (line) {
        var box = steps[0].parentNode.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (mid - box.top) / box.height));
        line.style.setProperty('--p', p);
      }
    }
  };
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll); onScroll();

  // Pointer effects: card glow, cursor glow, magnetic buttons
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    var glow = $('.cursor-glow');
    window.addEventListener('pointermove', function (ev) {
      if (glow) glow.style.transform = 'translate3d(' + ev.clientX + 'px,' + ev.clientY + 'px,0)';
    }, { passive: true });
    $$('.card-glow').forEach(function (c) {
      c.addEventListener('pointermove', function (ev) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); c.style.setProperty('--my', (ev.clientY - r.top) + 'px');
      });
    });
    $$('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (ev) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((ev.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((ev.clientY - r.top - r.height / 2) * 0.28) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }


  /* ================= Custom selects ================= */
  var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
  var openCs = null;
  var closeCs = function () { if (openCs) { openCs.classList.remove('open'); openCs.querySelector('.cs-btn').setAttribute('aria-expanded', 'false'); openCs = null; } };
  $$('.form select').forEach(function (sel, n) {
    var wrap = document.createElement('div'); wrap.className = 'cs';
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel); sel.tabIndex = -1;
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cs-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    var lab = document.createElement('span'); btn.appendChild(lab); btn.insertAdjacentHTML('beforeend', CHEV);
    var list = document.createElement('ul'); list.className = 'cs-list'; list.setAttribute('role', 'listbox'); list.id = 'cs-' + n;
    list.setAttribute('data-lenis-prevent', ''); btn.setAttribute('aria-controls', list.id);
    var hl = -1;
    var items = Array.prototype.map.call(sel.options, function (o, i) {
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.textContent = o.text;
      li.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); pick(i); closeCs(); btn.focus(); });
      li.addEventListener('mousemove', function () { setHl(i); });
      list.appendChild(li); return li;
    });
    var sync = function () { lab.textContent = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : ''; items.forEach(function (li, i) { li.setAttribute('aria-selected', i === sel.selectedIndex); }); };
    var pick = function (i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); sync(); };
    var setHl = function (i) { hl = i; items.forEach(function (li, k) { li.classList.toggle('hl', k === i); }); if (items[i]) items[i].scrollIntoView({ block: 'nearest' }); };
    var open = function () {
      closeCs(); var r = btn.getBoundingClientRect();
      wrap.classList.toggle('up', innerHeight - r.bottom < 300 && r.top > innerHeight - r.bottom);
      wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); openCs = wrap; setHl(sel.selectedIndex);
    };
    btn.addEventListener('click', function (ev) { ev.stopPropagation(); wrap.classList.contains('open') ? closeCs() : open(); });
    btn.addEventListener('keydown', function (ev) {
      var isOpen = wrap.classList.contains('open');
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!isOpen) { open(); return; } setHl(Math.max(0, Math.min(items.length - 1, hl + (ev.key === 'ArrowDown' ? 1 : -1)))); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (isOpen && hl >= 0) { pick(hl); closeCs(); } else open(); }
      else if (ev.key === 'Escape' || ev.key === 'Tab') { closeCs(); }
    });
    sel.form && sel.form.addEventListener('reset', function () { setTimeout(sync, 0); });
    wrap.insertBefore(btn, sel); wrap.appendChild(list); sync();
  });
  document.addEventListener('click', closeCs);

  // Multi-select services with checkboxes + custom entries
  var msClosers = [];
  $$('[data-ms]').forEach(function (wrap) {
    var btn = wrap.querySelector('.cs-btn'), lab = wrap.querySelector('.ms-lab'), panel = wrap.querySelector('.ms-panel');
    var hidden = wrap.querySelector('input[type=hidden]'), optsBox = wrap.querySelector('.ms-opts');
    var tog = wrap.querySelector('[data-custom-toggle]'), addBox = wrap.querySelector('.ms-add');
    var addIn = addBox.querySelector('input'), addBtn = wrap.querySelector('.ms-addbtn'), doneBtn = wrap.querySelector('.ms-done');
    var defaults = $$('.ms-opt input', optsBox).map(function (c) { return c.checked; });
    var lift = [];
    var setLift = function (on) {
      var el = wrap.parentElement;
      while (on && el && el !== document.body && el.tagName !== 'MAIN') { el.classList.add('ms-lift'); lift.push(el); el = el.parentElement; }
      if (!on) { lift.forEach(function (e) { e.classList.remove('ms-lift'); }); lift = []; }
      document.body.classList.toggle('ms-open', on);
    };
    var update = function () {
      var vals = $$('.ms-opt input', optsBox).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      hidden.value = vals.join(', ');
      lab.textContent = vals.length ? vals.join(', ') : 'Select services';
      wrap.classList.toggle('has', vals.length > 0);
    };
    var setCustom = function (on) {
      tog.checked = on; addBox.hidden = !on; doneBtn.hidden = on;
      if (on) setTimeout(function () { addIn.focus(); fit(); }, 30); else addIn.value = '';
    };
    var fit = function () {
      var r = panel.getBoundingClientRect(), navB = 84;
      var need = Math.min(r.bottom + 16 - innerHeight, r.top - navB);
      if (need > 0) {
        var cur = lenis ? (lenis.targetScroll != null ? lenis.targetScroll : lenis.scroll) : (window.scrollY || pageYOffset);
        if (lenis) lenis.scrollTo(cur + need, { duration: .6 }); else window.scrollTo({ top: cur + need, behavior: 'smooth' });
      }
    };
    var close = function () {
      if (!wrap.classList.contains('open')) return;
      wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); setLift(false); setCustom(false);
    };
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (wrap.classList.contains('open')) { close(); return; }
      closeCs(); msClosers.forEach(function (f) { f(); });
      wrap.classList.remove('up');
      wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); setLift(true);
      setTimeout(fit, 40);
    });
    panel.addEventListener('click', function (ev) { ev.stopPropagation(); });
    optsBox.addEventListener('change', update);
    tog.addEventListener('change', function () { setCustom(tog.checked); });
    var add = function () {
      var v = addIn.value.trim().replace(/\s+/g, ' ').slice(0, 60);
      if (!v) { addIn.focus(); addBox.classList.add('shake'); setTimeout(function () { addBox.classList.remove('shake'); }, 400); return; }
      var exist = $$('.ms-opt input', optsBox).filter(function (c) { return c.value.toLowerCase() === v.toLowerCase(); })[0];
      if (exist) { exist.checked = true; }
      else {
        var l = document.createElement('label'); l.className = 'ms-opt custom';
        var c = document.createElement('input'); c.type = 'checkbox'; c.value = v; c.checked = true;
        var sp = document.createElement('span'); sp.textContent = v;
        l.appendChild(c); l.appendChild(document.createElement('i')); l.appendChild(sp);
        optsBox.appendChild(l);
      }
      update(); setCustom(false); fit();
    };
    addBtn.addEventListener('click', add);
    addIn.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); add(); } });
    doneBtn.addEventListener('click', function () { close(); btn.focus(); });
    wrap.querySelector('.ms-x').addEventListener('click', function () { close(); btn.focus(); });
    msClosers.push(close);
    document.addEventListener('click', close);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
    var form = wrap.closest('form');
    form && form.addEventListener('reset', function () {
      setTimeout(function () {
        $$('.ms-opt.custom', optsBox).forEach(function (l) { l.remove(); });
        $$('.ms-opt input', optsBox).forEach(function (c, i) { c.checked = !!defaults[i]; });
        update(); close();
      }, 0);
    });
    update();
  });

  // Booking: Google Calendar appointment schedule embed if configured
  var embed = $('[data-booking-embed]'), bform = $('[data-booking-form]');
  if (C.bookingUrl && embed) {
    embed.hidden = false;
    embed.innerHTML = '<iframe src="' + C.bookingUrl.replace(/"/g, '') + '" title="Book a Google Meet call with MintStack" loading="lazy"></iframe>';
    if (bform) bform.hidden = true;
  }
  var dateIn = $('[data-booking-form] input[type="date"]');
  if (dateIn) {
    var d = new Date(); d.setDate(d.getDate() + 1);
    dateIn.min = d.toISOString().slice(0, 10);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function gcalLink(data) {
    // Builds a one-click Google Calendar invite (owner clicks it, Meet is attached automatically)
    var parts = (data.date || '').split('-'), t = (data.time || '10:00').split(':');
    var start = new Date(+parts[0], +parts[1] - 1, +parts[2], +t[0], +t[1]);
    var end = new Date(start.getTime() + 30 * 60000);
    var f = function (x) { return x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) + 'T' + pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + '00Z'; };
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent('MintStack strategy call with ' + data.name) +
      '&dates=' + f(start) + '/' + f(end) +
      '&details=' + encodeURIComponent('Topic: ' + data.service + '\nClient time zone: ' + data.timezone + '\nGoogle Meet link is added to this invitation.') +
      '&add=' + encodeURIComponent(data.email) +
      '&vcon=meet';
  }

  function fmtWhen(data) {
    try {
      var p = data.date.split('-'), t = data.time.split(':');
      var d = new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
      return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + ' at ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    } catch (e) { return data.date + ' ' + data.time; }
  }
  function showMeet(form, link, email) {
    var box = $('.meet-done', form); if (!box) return;
    var esc = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var safe = /^https:\/\/meet\.google\.com\//.test(link || '') ? link : '';
    box.innerHTML = (safe
      ? '<span class="md-l">Your Google Meet link</span>' +
        '<div class="md-row"><a class="md-link" href="' + esc(safe) + '" target="_blank" rel="noopener">' + esc(safe.replace('https://', '')) + '</a>' +
        '<button type="button" class="md-copy">Copy</button></div>'
      : '') +
      '<p>Please keep this link for your call. A copy has also been emailed to <b>' + esc(email) + '</b> with a calendar invitation. If you can\'t find it in your inbox, please check your spam folder.</p>';
    box.hidden = false;
    var cp = $('.md-copy', box);
    cp && cp.addEventListener('click', function () {
      var ok = function () { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy'; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(safe).then(ok, function () {}); else { var ta = document.createElement('textarea'); ta.value = safe; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} ta.remove(); }
    });
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // Forms -> Google Apps Script backend (fallback: FormSubmit email)
  $$('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('.form-msg', form), btn = $('button[type="submit"]', form);
      msg.className = 'form-msg';
      var mdb = $('.meet-done', form); if (mdb) { mdb.hidden = true; mdb.innerHTML = ''; }
      if (!form.checkValidity()) { msg.textContent = 'Please fill in the required fields.'; msg.classList.add('err'); form.reportValidity && form.reportValidity(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      if (data._honey) return;
      delete data._honey;
      var kind = form.getAttribute('data-form');
      var payload = {};
      if (kind === 'meeting') {
        var link = gcalLink(data);
        payload = {
          _subject: 'New meeting booking: ' + data.name + ' on ' + data.date + ' ' + data.time + ' (' + data.timezone + ')',
          Name: data.name, Email: data.email, Date: data.date, Time: data.time, 'Time zone': data.timezone, Topic: data.service,
          'Create Google Meet invite (one click)': link,
          _replyto: data.email, _template: 'table'
        };
      } else {
        payload = {
          _subject: 'New enquiry from ' + data.name + ' (' + data.service + ')',
          Name: data.name, Email: data.email, Phone: data.phone, Website: data.website, Service: data.service,
          Budget: data.budget, Message: data.message, Page: location.href, _replyto: data.email, _template: 'table'
        };
      }
      if (!C.formEmail && !C.scriptUrl) {
        msg.textContent = 'Form email is not set up yet. Please message us on WhatsApp.'; msg.classList.add('err'); return;
      }
      var bl = btn.querySelector('.bl') || btn;
      btn.disabled = true; var old = bl.textContent; bl.textContent = kind === 'meeting' ? 'Booking...' : 'Sending...';
      var done = function () { btn.disabled = false; bl.textContent = old; };
      if (C.scriptUrl) {
        var body = { kind: kind, page: location.href };
        Object.keys(data).forEach(function (k) { body[k] = data[k]; });
        fetch(C.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
          .then(function (r) { return r.json(); }).then(function (res) {
            if (!res.ok) { msg.textContent = res.error || 'Something went wrong. Please try again or WhatsApp us.'; msg.classList.add('err'); return; }
            var when = kind === 'meeting' ? fmtWhen(data) : '';
            form.reset();
            $$('input[name="timezone"]', form).forEach(function (el) { el.value = tz; });
            msg.textContent = kind === 'meeting'
              ? 'Booked! Your call is confirmed for ' + when + '.'
              : 'Thank you! We received your message and will reply within a few hours.';
            msg.classList.add('ok');
            if (kind === 'meeting') showMeet(form, res.meetLink, data.email);
          }).catch(function () { msg.textContent = 'Something went wrong. Please try again or WhatsApp us.'; msg.classList.add('err'); })
          .then(done);
        return;
      }
      fetch('https://formsubmit.co/ajax/' + encodeURIComponent(C.formEmail), {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (String(res.success) === 'true') {
          form.reset();
          $$('input[name="timezone"]', form).forEach(function (el) { el.value = tz; });
          msg.textContent = kind === 'meeting'
            ? 'Booked! Your Google Meet invitation will arrive in your inbox shortly.'
            : 'Thank you! We received your message and will reply within a few hours.';
          msg.classList.add('ok');
        } else { throw new Error(res.message || 'Failed'); }
      }).catch(function () {
        msg.textContent = 'Something went wrong. Please try again or WhatsApp us.'; msg.classList.add('err');
      }).then(done);
    });
  });

  // FAQ: one open at a time
  $$('.faqs').forEach(function (g) {
    $$('details', g).forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) $$('details', g).forEach(function (o) { if (o !== d) o.open = false; }); });
    });
  });
})();

// "Show more services" toggle
(function () {
  var b = document.querySelector('[data-more-services]'), box = document.getElementById('more-services');
  if (!b || !box) return;
  var lab = b.querySelector('.bl'), n = b.querySelector('.more-n');
  b.addEventListener('click', function () {
    var open = box.hidden;
    if (open) { var wrapEl = b.closest('.svc-more-cta'); if (wrapEl) wrapEl.hidden = true; }
    box.hidden = !open;
    b.setAttribute('aria-expanded', open);
    lab.textContent = open ? 'Show fewer services' : 'Show more services';
    if (n) n.hidden = open;
    if (open) {
      Array.prototype.forEach.call(box.children, function (c, i) { c.style.animation = 'svcIn .6s cubic-bezier(.22,1,.36,1) ' + (i * 80) + 'ms both'; });
    } else {
      var sec = document.getElementById('services'); if (sec) sec.scrollIntoView({ block: 'start' });
    }
  });
})();

// Header: highlight the section in view (scroll-spy)
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.menu > a, .menu .dd'));
  if (!links.length) return;
  var onHome = location.pathname === '/' || /\/index\.html$/.test(location.pathname);
  var map = [];
  document.querySelectorAll('.menu > a[href*="#"]').forEach(function (a) {
    var u = new URL(a.href, location.href); if (u.pathname !== location.pathname) return;
    var el = document.getElementById(u.hash.slice(1)); if (el) map.push({ a: a, el: el });
  });
  var homeA = document.querySelector('.menu > a:first-child'), dd = document.querySelector('.menu .dd');
  var svc = document.getElementById('services');
  if (!onHome || (!map.length && !svc)) return;
  var set = function () {
    var y = innerHeight * 0.35, cur = null, inSvc = false;
    map.forEach(function (m) { var r = m.el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = m.a; });
    if (svc) { var r = svc.getBoundingClientRect(); inSvc = r.top <= y && r.bottom > y; }
    map.forEach(function (m) { m.a.classList.toggle('active', m.a === cur); });
    if (dd) dd.classList.toggle('active', inSvc);
    if (homeA) homeA.classList.toggle('active', !cur && !inSvc);
  };
  window.addEventListener('scroll', set, { passive: true }); window.addEventListener('resize', set); set();
})();

// Date fields: open the calendar when clicking anywhere in the field
Array.prototype.forEach.call(document.querySelectorAll('input[type="date"]'), function (d) {
  d.addEventListener('click', function () { try { if (d.showPicker) d.showPicker(); } catch (e) {} });
});

// Footer: show all services
(function () {
  var t = document.querySelector('[data-fs-toggle]'); if (!t) return;
  t.addEventListener('click', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.foot .fs-more'), function (li) { li.hidden = false; });
    t.parentNode.remove();
  });
})();
// Hide floating WhatsApp at the bottom of the page (footer bottom in view)
(function () {
  var wa = document.querySelector('.wa-float'), bot = document.querySelector('.foot-bot');
  if (!wa || !bot || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (es) { wa.classList.toggle('at-bottom', es[0].isIntersecting); }, { rootMargin: '0px 0px 120px 0px' }).observe(bot);
})();

// Header CTA: "Book a meeting" while on the first section, "Get a proposal" once scrolled past it
(function () {
  var b = document.querySelector('[data-cta]'); if (!b) return;
  var lab = b.querySelector('.bl');
  var bookHref = document.getElementById('book') ? '#book' : b.getAttribute('href');
  var first = document.querySelector('main > section, main > .hero');
  var state = true; // HTML starts as "Book a meeting"
  var set = function () {
    var past = first ? first.getBoundingClientRect().bottom < 90 : (window.scrollY || pageYOffset) > 600;
    var top = !past;
    if (top === state) return; state = top;
    b.classList.add('swap');
    setTimeout(function () {
      lab.textContent = top ? 'Book a meeting' : 'Get a proposal';
      b.setAttribute('href', top ? bookHref : '#contact');
      b.classList.remove('swap');
    }, 180);
  };
  if (document.getElementById('book')) b.setAttribute('href', '#book');
  window.addEventListener('scroll', set, { passive: true }); set();
})();
