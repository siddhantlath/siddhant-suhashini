/* =========================================================
   InviteUtsav — Kailash Vivaah (its own standalone template family, like
   Rajkamal Vivaah — see inc/template-kailash-vivaah.php). Adapted from the
   source theme's assets/script.js: the opening-gate/music/snow/parallax/
   gallery-carousel/hashtag-copy/countdown behavior is kept close to the
   original, now driven by real customer data
   (window.inviteutsavKailashData, injected by single-invitation-public.php)
   instead of the hardcoded Anant/Katyana sample. The guest RSVP form is a
   real submission form (like wedding-01's), not the source theme's
   always-succeeds stub — it posts to the platform's standard RSVP REST
   endpoint via window.kailashRsvp.restUrl.
   ========================================================= */
(function () {
  'use strict';

  const data = window.inviteutsavKailashData;
  if (!data) return; // not rendered via the Kailash Vivaah path — nothing to do

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  // Locks background scroll behind the full-screen gate (source theme
  // shipped this baked into the static HTML as <body class="locked">; WP's
  // own body_class() has no such class, so it's added here instead — as
  // early as possible, since the script tag is reached right after the
  // gate markup itself, before the guest has had any real chance to
  // scroll). The gate is shown on every page load/refresh — no
  // "already entered" skip is stored, per explicit request that the
  // Nimantran Gate must reappear every time the guest reloads.
  document.body.classList.add('locked');

  /* ---------------------------------------------------------
     OPENING GATE + MUSIC (auto-starts the moment the guest enters)
  --------------------------------------------------------- */
  function initGate() {
    const gate = $('#nimantranGate');
    const btn = $('#openNimantran');
    const music = $('#bgMusic');
    if (!gate || !btn) { document.body.classList.remove('locked'); return; }

    btn.addEventListener('click', () => {
      gate.classList.add('opening');
      setTimeout(() => {
        gate.hidden = true;
        gate.style.display = 'none';
        document.body.classList.remove('locked');
        $('#opening')?.scrollIntoView({ block: 'start' });
      }, 1500);
      if (music) {
        music.play().then(() => syncMusicUI(true)).catch(() => {});
      }
    });
  }

  function syncMusicUI(playing) {
    const btn = $('#musicToggle');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Mute music' : 'Unmute music');
    const icon = $('.music-icon', btn);
    if (icon) icon.textContent = playing ? '❚❚' : '♪';
  }

  function initMusicToggle() {
    const music = $('#bgMusic');
    const btn = $('#musicToggle');
    if (!music || !btn) return;
    // Keeps the icon right when the music is paused/resumed from outside (e.g. around the pre-wedding video).
    music.addEventListener('play', () => syncMusicUI(true));
    music.addEventListener('pause', () => syncMusicUI(false));
    btn.addEventListener('click', () => {
      if (music.paused) {
        music.play().then(() => syncMusicUI(true)).catch(() => {});
      } else {
        music.pause();
        syncMusicUI(false);
      }
    });
    let resumeOnReturn = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resumeOnReturn = !music.paused;
        music.pause();
      } else if (resumeOnReturn) {
        resumeOnReturn = false;
        music.play().catch(() => syncMusicUI(false));
      }
    });
  }

  /* ---------------------------------------------------------
     SCROLL REVEAL
  --------------------------------------------------------- */
  function initScrollReveal() {
    const targets = $$('[data-reveal]');
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('in'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5%' });
    targets.forEach((el) => observer.observe(el));
  }

  /* ---------------------------------------------------------
     ADD TO CALENDAR (.ics, built client-side — no server round-trip
     needed since every value it needs is already in
     window.inviteutsavKailashData; same approach every other
     InviteUtsav template family uses).
  --------------------------------------------------------- */
  function icsDate(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  // Start/end are clock times in the event's own timezone: the server sends them as ISO 8601 carrying that zone's offset, plus the zone's name.
  // Asia/Kolkata (fixed +05:30, no daylight saving) is written as a TZID with its VTIMEZONE so every calendar app shows the venue's own time;
  // any other zone is written as an exact UTC instant. The browser's own timezone is never used to read the time.
  function wallStamp(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(iso || '');
    return m ? `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}${m[6] || '00'}` : null;
  }
  function tzBlock(on) {
    return on ? 'BEGIN:VTIMEZONE\r\nTZID:Asia/Kolkata\r\nBEGIN:STANDARD\r\nDTSTART:19700101T000000\r\nTZOFFSETFROM:+0530\r\nTZOFFSETTO:+0530\r\nTZNAME:IST\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n' : '';
  }
  function icsEvent(key, c) {
    if (!c || !c.dateISO) return null;
    const wall = 'Asia/Kolkata' === c.timezone && wallStamp(c.dateISO) ? { s: wallStamp(c.dateISO), e: wallStamp(c.dateEndISO || c.dateISO) } : null;
    return {
      uid: `${key}-${Date.now()}@siddhant-suhashini.local`,
      title: `${data.bride.shortName} & ${data.groom.shortName} — ${c.name}`,
      start: wall ? wall.s : icsDate(c.dateISO),
      end: wall ? wall.e : icsDate(c.dateEndISO || c.dateISO),
      tz: wall ? c.timezone : '',
      tzName: c.timezone || '',
      iso: c.dateISO,
      isoEnd: c.dateEndISO || c.dateISO,
      location: [c.venueName, c.venueAddress].filter(Boolean).join(', '),
      description: c.dressCode || '',
    };
  }

  function icsBlock(ev) {
    return `BEGIN:VEVENT\r\nUID:${ev.uid}\r\nDTSTAMP:${icsDate(new Date().toISOString())}\r\nDTSTART${ev.tz ? ';TZID=' + ev.tz : ''}:${ev.start}\r\nDTEND${ev.tz ? ';TZID=' + ev.tz : ''}:${ev.end}\r\nSUMMARY:${escapeIcsText(ev.title)}\r\nLOCATION:${escapeIcsText(ev.location)}\r\nDESCRIPTION:${escapeIcsText(ev.description)}\r\nEND:VEVENT`;
  }

  function escapeIcsText(str) {
    return String(str || '').replace(/[\\,;]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
  }

  function downloadIcs(content, filename) {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function initCalendar() {
    const pop = $('#calendarPopover');
    let activeEvent = null;

    function findMainEvent() {
      const byName = (data.events || []).find((e) => /mandap|wedding/i.test(e.name || ''));
      if (byName) return byName;
      const list = data.events || [];
      return list.length ? list[list.length - 1] : null;
    }

    $$('.calendar-menu').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const key = btn.dataset.calendar;
        activeEvent = 'main' === key ? findMainEvent() : (data.events || [])[key];
        if (!pop) return;
        const r = btn.getBoundingClientRect();
        pop.hidden = false;
        pop.style.left = Math.min(window.innerWidth - 230, Math.max(10, r.left)) + 'px';
        pop.style.top = Math.min(window.innerHeight - 175, r.bottom + 8) + 'px';
        pop.dataset.eventKey = key;
        e.stopPropagation();
      });
    });
    document.addEventListener('click', (e) => {
      if (pop && !pop.hidden && !pop.contains(e.target)) pop.hidden = true;
    });
    if (pop) {
      pop.addEventListener('click', (e) => {
        const type = e.target.dataset.cal;
        if (!type || !activeEvent) return;
        const ev = icsEvent(pop.dataset.eventKey, activeEvent);
        if (!ev) { pop.hidden = true; return; }
        if ('google' === type) {
          const p = new URLSearchParams({
            action: 'TEMPLATE', text: ev.title,
            dates: `${ev.start}/${ev.end}`, details: ev.description, location: ev.location, ctz: ev.tz || ev.tzName || 'Asia/Kolkata',
          });
          window.open(`https://calendar.google.com/calendar/render?${p}`, '_blank');
        } else if ('outlook' === type) {
          const p = new URLSearchParams({
            path: '/calendar/action/compose', rru: 'addevent', subject: ev.title,
            startdt: ev.iso, enddt: ev.isoEnd, body: ev.description, location: ev.location,
          });
          window.open(`https://outlook.live.com/calendar/0/deeplink/compose?${p}`, '_blank');
        } else if ('ical' === type) {
          downloadIcs(
            `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Siddhant and Suhashini//Wedding//EN\r\n${tzBlock(!!ev.tz)}${icsBlock(ev)}\r\nEND:VCALENDAR`,
            `${(activeEvent.name || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
          );
        }
        pop.hidden = true;
      });
    }

    const allBtn = $('#addAllEvents');
    if (allBtn) {
      allBtn.addEventListener('click', () => {
        const blocks = (data.events || [])
          .map((c, i) => icsEvent(i, c))
          .filter(Boolean)
          .map(icsBlock)
          .join('\r\n');
        if (!blocks) return;
        downloadIcs(
          `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Siddhant and Suhashini//Wedding//EN\r\n${tzBlock((data.events || []).some((c) => 'Asia/Kolkata' === c.timezone))}${blocks}\r\nEND:VCALENDAR`,
          `${data.bride.shortName}-${data.groom.shortName}-Wedding-Events.ics`
        );
      });
    }
  }

  /* ---------------------------------------------------------
     COUNTDOWN
  --------------------------------------------------------- */
  function initCountdown() {
    const el = $('#countdown');
    if (!el || !el.dataset.target) return;
    const target = new Date(el.dataset.target).getTime();
    const days = $('#days'), hours = $('#hours'), minutes = $('#minutes'), seconds = $('#seconds');
    if (!days || !hours || !minutes || !seconds) return;

    function tick() {
      let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      days.textContent = String(Math.floor(s / 86400)).padStart(2, '0'); s %= 86400;
      hours.textContent = String(Math.floor(s / 3600)).padStart(2, '0'); s %= 3600;
      minutes.textContent = String(Math.floor(s / 60)).padStart(2, '0');
      seconds.textContent = String(s % 60).padStart(2, '0');
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------------------------------------------------
     HASHTAG COPY
  --------------------------------------------------------- */
  function initHashtagCopy() {
    const btn = $('#copyHashtag');
    const el = $('#hashtagText');
    if (!btn || !el) return;
    btn.addEventListener('click', async () => {
      const idle = btn.textContent;
      try {
        await navigator.clipboard.writeText(el.textContent);
      } catch (err) { /* clipboard unavailable — button label still confirms */ }
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = idle; }, 1500);
    });
  }

  /* ---------------------------------------------------------
     RSVP — real guest-submission form (name/mobile + dynamic "which
     events are you attending" question, same
     inviteutsav_wtpl01_guest_questions() every event-driven template
     shares) + one freeform note field, posted to the standard RSVP REST
     endpoint (see inc/rsvp.php / window.kailashRsvp).
  --------------------------------------------------------- */
  function renderGuestQuestions() {
    const wrap = $('#guestQuestions');
    if (!wrap || !data.guestQuestions) return;
    wrap.innerHTML = data.guestQuestions.map((q) => {
      if (q.type === 'select') {
        return `
          <fieldset><legend>${escapeHtml(q.question)}</legend>
            <label><select name="${q.id}" id="q_${q.id}">
              <option value="">Choose an option…</option>
              ${q.options.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('')}
            </select></label>
          </fieldset>`;
      }
      if (q.type === 'checkbox') {
        return `
          <fieldset><legend>${escapeHtml(q.question)}</legend>
            <div class="celebration-check-grid">
              ${q.options.map((o) => `
                <label class="check-option"><input type="checkbox" name="${q.id}[]" value="${escapeHtml(o)}" checked> ${escapeHtml(o)}</label>
              `).join('')}
            </div>
          </fieldset>`;
      }
      return `
        <fieldset><legend>${escapeHtml(q.question)}</legend>
          <div class="celebration-check-grid">
            ${q.options.map((o, i) => `
              <label class="check-option"><input type="radio" name="${q.id}" value="${escapeHtml(o)}" ${0 === i ? 'checked' : ''}> ${escapeHtml(o)}</label>
            `).join('')}
          </div>
        </fieldset>`;
    }).join('');
  }

  function initGuestForm() {
    const form = $('#rsvpForm');
    if (!form) return;
    const success = $('#rsvpSuccess');
    const errorEl = $('#guestFormError');
    const submitBtn = form.querySelector('.submit');
    const restCfg = window.kailashRsvp || {};

    function validateField(el, testFn) {
      const ok = testFn(el.value.trim());
      el.closest('.form-grid label, label')?.classList.toggle('has-error', !ok);
      return ok;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#guestName');
      const phone = $('#guestPhone');

      const nameOk = validateField(name, (v) => v.length >= 2);
      const phoneWrap = phone.closest('[data-phone-field]');
      const phoneOk = validateField(phone, () => (phoneWrap && window.InviteutsavPhone) ? window.InviteutsavPhone.isValid(phoneWrap) : /^\d{7,15}$/.test(phone.value.trim()));
      if (!nameOk || !phoneOk) {
        (nameOk ? phone : name).focus();
        return;
      }
      if (errorEl) errorEl.hidden = true;

      // Advanced RSVP block (wedding invitations on the new form): validated here, merged into the submission below.
      const adv = window.InviteutsavRsvpAdv ? window.InviteutsavRsvpAdv.collect(form) : null;
      if (adv && !adv.ok) return;

      if (!restCfg.restUrl) {
        form.hidden = true;
        if (success) success.hidden = false;
        success?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      // Fold the "which events are you attending" answers into the
      // free-text message so no backend/schema change is needed — the
      // real RSVP submission endpoint already accepts
      // guest_name/guest_mobile/message.
      const answers = [];
      $$('#guestQuestions fieldset').forEach((fs) => {
        const qText = fs.querySelector('legend')?.textContent?.trim();
        const checkboxes = $$('input[type="checkbox"]:checked', fs);
        const radioChecked = fs.querySelector('input[type="radio"]:checked');
        const select = fs.querySelector('select');
        let answer = '';
        if (select) answer = select.value;
        else if (checkboxes.length) answer = checkboxes.map((c) => c.value).join(', ');
        else if (radioChecked) answer = radioChecked.value;
        if (qText && answer) answers.push(`${qText} ${answer}`);
      });
      const note = ($('#guestNote')?.value || '').trim();
      const message = [note, answers.join(' · ')].filter(Boolean).join(note ? ' — ' : '');

      if (submitBtn) { submitBtn.disabled = true; submitBtn.querySelector('span').textContent = 'Sending…'; }

      fetch(restCfg.restUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify((adv ? adv.merge.bind(adv) : (b) => b)({ website: form.querySelector('[name="website"]').value, // honeypot
          guest_name: name.value.trim(),
          guest_mobile: (adv && phoneWrap && phoneWrap.querySelector('input[type="hidden"]') && phoneWrap.querySelector('input[type="hidden"]').value) || phone.value.trim(),
          attending: 'yes', message: message, })), })
        .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
        .then(({ ok, body }) => {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.querySelector('span').textContent = (window.InviteutsavRsvpAdv ? window.InviteutsavRsvpAdv.label('Send RSVP') : 'Send RSVP'); }
          if (!ok || !body.success) {
            if (errorEl) { errorEl.textContent = body.message || 'Could not send your RSVP. Please try again.'; errorEl.hidden = false; }
            return;
          }
          form.hidden = true;
          if (success) success.hidden = false;
          success?.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (adv) window.InviteutsavRsvpAdv.done(form, body, success); if (window.inviteutsavRenderWhatsappRsvpButtons) {
            window.inviteutsavRenderWhatsappRsvpButtons($('#guestFormWhatsapp'), {
              contacts: data.rsvp.contacts,
              brideDisplayName: data.bride.shortName,
              groomDisplayName: data.groom.shortName,
              guestName: name.value.trim(),
              attending: (adv && adv.fields.attending === 'no') ? 'No' : 'Yes',
              message: message,
              behavior: restCfg.whatsappBehavior,
            });
          }
        })
        .catch(() => {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.querySelector('span').textContent = (window.InviteutsavRsvpAdv ? window.InviteutsavRsvpAdv.label('Send RSVP') : 'Send RSVP'); }
          if (errorEl) { errorEl.textContent = 'Network error. Please try again.'; errorEl.hidden = false; }
        });
    });

    [$('#guestName'), $('#guestPhone')].forEach((el) => {
      el?.addEventListener('input', () => el.closest('.form-grid label, label')?.classList.remove('has-error'));
    });
  }

  /* ---------------------------------------------------------
     ACCOMMODATION / STAY — a normal section of the page (no popup): one
     card per stay, with empty parts left out and a Get Directions button.
  --------------------------------------------------------- */
  function renderAccommodation() {
    const list = $('#stayList');
    if (!list || !data.accommodation) return;
    list.innerHTML = data.accommodation.map((s) => `
      <article class="stay-card"${(s.eventIds && s.eventIds.length) ? ' data-stay-events="' + escapeHtml(s.eventIds.join(' ')) + '"' : ''}>
        ${s.image ? `<img class="stay-card__img" src="${s.image}" alt="${escapeHtml(s.name)}" loading="lazy">` : ''}
        <div class="stay-card__body">
          <h4>${escapeHtml(s.name)}</h4>
          ${s.location ? `<p>${escapeHtml(s.location)}</p>` : ''}
          ${s.distanceKm ? `<p class="stay-card__distance">Distance from ${escapeHtml(s.venueName || 'Wedding Venue')}: ${s.distanceKm} km</p>` : ''}
          ${s.notes ? `<p class="stay-card__loc iu-stay-notes">${escapeHtml(s.notes)}</p>` : ''}
          ${s.mapUrl ? `<a class="btn btn-soft stay-card__dir" href="${s.mapUrl}" target="_blank" rel="noopener"><svg class="stay-card__pin" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg><span>Get Directions</span></a>` : ''}
        </div>
      </article>
    `).join('');
  }
  /* ---------------------------------------------------------
     RSVP CONTACTS — host contacts to call/WhatsApp, alongside (not
     instead of) the guest submission form above — same pattern every
     other InviteUtsav template uses (see
     assets/js/templates/rajkamal-vivaah.js's renderRsvp()).
  --------------------------------------------------------- */
  function renderRsvpContacts() {
    const wrap = $('#rsvpContacts');
    if (!wrap || !data.rsvp) return;
    const contacts = data.rsvp.contacts || [];
    wrap.innerHTML = contacts.map((c) => `
      <div class="rsvp-contact">
        <div class="rsvp-contact__info">
          <strong>${escapeHtml(c.name)}</strong>
          <span>${escapeHtml(c.role)}</span>
        </div>
        <div class="rsvp-contact__actions">
          ${c.mobile ? `
          <a class="rsvp-contact__icon" href="tel:${c.mobile}" aria-label="Call ${escapeHtml(c.name)}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.4 2.1L8 9.9a16 16 0 0 0 6 6l1.4-1.4a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.8 2Z"/></svg>
          </a>
          <a class="rsvp-contact__icon" href="https://wa.me/${c.mobile.replace(/^\+/, '')}" target="_blank" rel="noopener" aria-label="WhatsApp ${escapeHtml(c.name)}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 18.2a8.1 8.1 0 0 1-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1a6.7 6.7 0 0 1-2-1.2 7.4 7.4 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.4c-.1-.1-.6-1.5-.8-2-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.2-.9.9-.9 2.2s1 2.6 1.1 2.7c.1.2 2 3 4.7 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.3-.2-.5-.3Z"/></svg>
          </a>` : ''}
        </div>
      </div>
    `).join('');
  }

  /* ---------------------------------------------------------
     GALLERY: single-image swipeable carousel (touch swipe is native via
     scroll-snap; pointer-drag added for desktop mouse users).
  --------------------------------------------------------- */
  function initGallery() {
    const track = $('#galleryTrack');
    if (!track) return;
    const slides = $$('.gallery-slide', track);
    const dotsWrap = $('#galleryDots');
    if (dotsWrap) {
      slides.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Go to photo ${i + 1}`);
        if (0 === i) dot.classList.add('active');
        dot.addEventListener('click', () => slides[i].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }));
        dotsWrap.appendChild(dot);
      });
    }
    const dots = dotsWrap ? $$('button', dotsWrap) : [];

    function currentIndex() {
      let closest = 0, min = Infinity;
      slides.forEach((s, i) => {
        const d = Math.abs(s.offsetLeft - slides[0].offsetLeft - track.scrollLeft);
        if (d < min) { min = d; closest = i; }
      });
      return closest;
    }
    function updateDots() {
      const i = currentIndex();
      const photo = slides[i].querySelector('img');
      const save = $('#savePhoto');
      save.href = photo.src;
      save.setAttribute('aria-label', 'Download photo ' + (i + 1) + ': ' + photo.alt);
      dots.forEach((d, x) => d.classList.toggle('active', x === i));
    }
    let scrollRaf = 0;
    track.addEventListener('scroll', () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; updateDots(); });
    }, { passive: true });

    let dragging = false, dragStartX = 0, dragStartScroll = 0;
    track.addEventListener('pointerdown', (e) => {
      if ('touch' === e.pointerType) return;
      dragging = true; dragStartX = e.clientX; dragStartScroll = track.scrollLeft;
      track.setPointerCapture(e.pointerId);
      track.style.scrollSnapType = 'none';
    });
    track.addEventListener('pointermove', (e) => { if (dragging) track.scrollLeft = dragStartScroll - (e.clientX - dragStartX); });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      track.style.scrollSnapType = 'x mandatory';
      updateDots();
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('pointerleave', () => { if (dragging) endDrag(); });
    updateDots();
  }

  /* ---------------------------------------------------------
     PARALLAX — very subtle environmental drift. Disabled for reduced
     motion and small screens.
  --------------------------------------------------------- */
  function initParallax() {
    const parallaxEls = $$('[data-parallax]');
    if (!parallaxEls.length) return;
    let raf = 0;
    function update() {
      raf = 0;
      if (prefersReducedMotion || window.innerWidth < 520) return;
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const speed = parseFloat(el.dataset.parallax || '0.02');
        const offset = (r.top - vh * 0.5) * speed;
        el.style.setProperty('--scrollY', offset.toFixed(2) + 'px');
        if (el.classList.contains('mountain-layer')) el.style.marginBottom = offset.toFixed(2) + 'px';
        else el.style.transform = `translate3d(0,${offset.toFixed(2)}px,0)`;
      });
    }
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ---------------------------------------------------------
     SNOW — gentle falling-snow canvas, purely decorative.
  --------------------------------------------------------- */
  function initSnow() {
    const canvas = $('#snowCanvas');
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function size() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const count = Math.min(70, Math.round((window.innerWidth * window.innerHeight) / 16000));
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 3,
      speed: 0.25 + Math.random() * 0.6,
      drift: Math.random() * 0.6 - 0.3,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.004 + Math.random() * 0.006,
      opacity: 0.4 + Math.random() * 0.45,
    }));
    size();
    let raf = 0, visible = !document.hidden;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      flakes.forEach((f) => {
        f.sway += f.swaySpeed;
        f.y += f.speed;
        f.x += f.drift + Math.sin(f.sway) * 0.3;
        if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
        if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 0.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(110,130,165,${Math.min(0.22, f.opacity * 0.35)})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, f.opacity + 0.2)})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(110,130,165,0.2)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });
      if (visible) raf = requestAnimationFrame(draw);
    }
    document.addEventListener('visibilitychange', () => {
      visible = !document.hidden;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    window.addEventListener('resize', size, { passive: true });
    draw();
  }

  /* ---------------------------------------------------------
     PRE-WEDDING VIDEO
     Server-rendered thumbnail + play button (see invitation.php) — the
     click itself, and the clean (no YouTube branding/controls) embed it
     swaps in, are handled by the shared window.inviteutsavCleanYouTubeEmbed()
     helper in assets/js/main.js (loaded on every template, incl. this one).
  --------------------------------------------------------- */
  function initPreWeddingVideo() {
    const trigger = $('#preWeddingVideoTrigger');
    if (!trigger) return;
    const videoId = trigger.dataset.videoId;
    if (!videoId || !window.inviteutsavCleanYouTubeEmbed) return;
    trigger.addEventListener('click', () => {
      window.inviteutsavCleanYouTubeEmbed(trigger.parentNode, videoId, trigger.getAttribute('aria-label'));
    }, { once: true });
  }

  /* ---------------------------------------------------------
     BOOT
  --------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initGate();
    initMusicToggle();
    initScrollReveal();
    initCalendar();
    initCountdown();
    initHashtagCopy();
    renderGuestQuestions();
    initGuestForm();
    renderAccommodation();
    renderRsvpContacts();
    initGallery();
    initParallax();
    initSnow();
    initPreWeddingVideo();
  });
})();
