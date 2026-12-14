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
  var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Reveal on scroll
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }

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

  // Forms -> Google Apps Script backend (fallback: FormSubmit email)
  $$('form[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('.form-msg', form), btn = $('button[type="submit"]', form);
      msg.className = 'form-msg';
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
      btn.disabled = true; var old = btn.textContent; btn.textContent = kind === 'meeting' ? 'Booking...' : 'Sending...';
      var done = function () { btn.disabled = false; btn.textContent = old; };
      if (C.scriptUrl) {
        var body = { kind: kind, page: location.href };
        Object.keys(data).forEach(function (k) { body[k] = data[k]; });
        fetch(C.scriptUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
          .then(function (r) { return r.json(); }).then(function (res) {
            if (!res.ok) { msg.textContent = res.error || 'Something went wrong. Please try again or WhatsApp us.'; msg.classList.add('err'); return; }
            form.reset();
            $$('input[name="timezone"]', form).forEach(function (el) { el.value = tz; });
            msg.textContent = kind === 'meeting'
              ? 'Booked! A Google Calendar invitation with your Google Meet link is on its way to your inbox.'
              : 'Thank you! We received your message and will reply within a few hours.';
            msg.classList.add('ok');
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
