// Сторінка клієнта: прайс, контакти і покроковий онлайн-запис.
(function () {
  const C = window.CONFIG, S = window.Slots, A = window.Api, R = C.schedule;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtPrice = (n) => n ? n.toLocaleString('uk-UA') + ' ₴' : 'безкоштовно';
  const fmtDur = (m) => { const h = Math.floor(m / 60), mm = m % 60; return [h ? h + ' год' : '', mm ? mm + ' хв' : ''].filter(Boolean).join(' '); };
  const DOW = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const MON = ['січ', 'лют', 'бер', 'квіт', 'трав', 'черв', 'лип', 'серп', 'вер', 'жовт', 'лист', 'груд'];
  const MON_FULL = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  const DOW_FULL = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', 'пʼятниця', 'субота'];
  const dParts = (d) => { const x = new Date(d + 'T12:00:00Z'); return { dow: x.getUTCDay(), day: x.getUTCDate(), mon: x.getUTCMonth() }; };
  const fmtDateLong = (d) => { const p = dParts(d); return p.day + ' ' + MON_FULL[p.mon] + ', ' + DOW_FULL[p.dow]; };

  // ---------- Брендинг і контакти з config.js ----------
  document.querySelectorAll('[data-brand]').forEach(e => e.textContent = C.brand);
  document.querySelectorAll('[data-city]').forEach(e => e.textContent = C.city);
  document.querySelectorAll('[data-address]').forEach(e => e.textContent = C.city + ', ' + C.address);
  document.querySelectorAll('[data-map]').forEach(e => e.href = C.mapUrl);
  document.querySelectorAll('[data-phone]').forEach(e => { if (!C.phone) { e.parentElement.hidden = true; return; } e.textContent = C.phone; e.href = 'tel:' + C.phone.replace(/[^\d+]/g, ''); });
  document.querySelectorAll('[data-ig]').forEach(e => { e.textContent = '@' + C.instagram; e.href = 'https://instagram.com/' + C.instagram; });
  document.querySelectorAll('[data-tg]').forEach(e => { e.textContent = C.telegramLabel; e.href = C.telegramUrl; });
  document.querySelectorAll('[data-brand-sub]').forEach(e => e.textContent = C.brandSub);
  document.querySelectorAll('[data-master]').forEach(e => e.textContent = C.master);
  $('#year').textContent = new Date().getFullYear();
  if (A.demo) $('#demo-bar').hidden = false;
  const top = $('#top');
  addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 10), { passive: true });

  // ---------- Прайс ----------
  const cats = [...new Set(C.services.map(s => s.cat))];
  const grn = (n) => n.toLocaleString('uk-UA').replace(/\s/g, '') + ' грн';
  const priceCard = (sec) => '<div class="price-cat"><div class="p-head"><span class="tag">' + esc(sec.label) + '</span>' +
    '<span class="p-note">' + esc(sec.note || sec.ua) + '</span></div>' +
    sec.items.map(it =>
      '<div class="p-item"><span class="p-name">' + esc(it.name) + '</span>' +
      '<span class="p-price">' + grn(it.price) + (it.fix ? ' <i>/</i> ' + grn(it.fix.price) : '') + '</span>' +
      '<span class="p-meta">' + (it.durText || fmtDur(it.duration)) + (it.fix ? ' · корекція ' + (it.fix.durText || fmtDur(it.fix.duration)) : '') + '</span>' +
      '<button class="p-book" type="button" data-svc="' + esc(it.id) + '">записатися</button></div>').join('') +
    '</div>';
  const grp = (g) => C.sections.filter(s => s.group === g).map(priceCard).join('');
  $('#price-grid').innerHTML = grp('pmu');
  $('#price-grid-care').innerHTML = grp('care');
  $('#price-note').textContent = C.priceNote || '';
  document.querySelectorAll('.price-grid').forEach(g => g.addEventListener('click', (e) => {
    const b = e.target.closest('[data-svc]'); if (!b) return;
    selectService(b.dataset.svc);
    $('#booking').scrollIntoView({ behavior: 'smooth' });
  }));

  // ---------- Запис ----------
  const st = { sel: [], svc: null, date: null, start: null, avail: null, loading: true, loadErr: null };
  const MAX_VISIT = 480; // хв — найдовший візит, який приймає сервер

  // Коротка назва процедури: «Пудрова техніка» або «Пудрова техніка (корекція)»
  const shortName = (s) => s.name.replace(/ — первинна$/, '').replace(/ — корекція$/, ' (корекція)');
  // Зона перманенту: в одній зоні — лише одна процедура (техніка, корекція чи поновлення)
  const zoneOf = (id) => /^(brows-(powder|combo|hair)|refresh-(powder|combo|hair))/.test(id) ? 'pmu-brows'
    : /^(lips|refresh-lips)/.test(id) ? 'pmu-lips' : /^lashline/.test(id) ? 'pmu-lash' : id.replace(/-fix$/, '');
  // Обрані процедури → один «візит»: сумарні час і вартість
  function combine(ids) {
    const list = ids.map(id => C.services.find(s => s.id === id)).filter(Boolean);
    if (!list.length) return null;
    if (list.length === 1) return Object.assign({ list }, list[0]);
    const duration = list.reduce((a, s) => a + s.duration, 0), price = list.reduce((a, s) => a + s.price, 0);
    return { id: list.map(s => s.id).join('+'), name: list.map(shortName).join(' + '), duration, price, list };
  }

  function svcChips() {
    $('#svc-chips').innerHTML = cats.map(cat => '<div class="svc-cat">' + esc(cat) + '</div>' +
      C.services.filter(s => s.cat === cat).map(s =>
        '<button type="button" class="chip" data-id="' + esc(s.id) + '" aria-pressed="' + st.sel.includes(s.id) + '">' +
        esc(s.name) + '<small>' + (s.durText || fmtDur(s.duration)) + ' · ' + fmtPrice(s.price) + '</small></button>').join('')).join('');
    const tot = $('#svc-total');
    const sum = st.svc && st.sel.length > 1 ? 'Обрано процедур: <b>' + st.sel.length + '</b> · разом ≈ <b>' + fmtDur(st.svc.duration) + '</b> · <b>' + fmtPrice(st.svc.price) + '</b>' : '';
    const note = st.note ? '<span class="err">' + esc(st.note) + '</span>' : '';
    tot.hidden = !(sum || note);
    tot.innerHTML = [sum, note].filter(Boolean).join('<br>');
  }
  // Клік по процедурі: додає її до візиту або прибирає
  $('#svc-chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = b.dataset.id;
    let sel = st.sel.includes(id) ? st.sel.filter(x => x !== id)
      : st.sel.filter(x => zoneOf(x) !== zoneOf(id)).concat(id); // у зоні — одна процедура, нова замінює попередню
    const c = combine(sel);
    if (c && c.duration > MAX_VISIT) { st.note = 'Разом виходить понад 8 годин — оберіть менше процедур або напишіть майстру.'; svcChips(); return; }
    st.note = '';
    setServices(sel, sel.length === 1 && !st.sel.length);
  });

  function setServices(ids, scroll) {
    st.sel = ids; st.svc = combine(ids);
    st.date = null; st.start = null;
    svcChips(); renderDates(); renderTimes(); renderForm();
    if (st.svc && scroll) setTimeout(() => $('#st-date').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  }
  // З прайсу («записатися»): починаємо візит із цієї процедури
  function selectService(id) { setServices(C.services.some(s => s.id === id) ? [id] : [], true); }

  function slotOpts() {
    return { windows: st.avail.windows, bookings: st.avail.bookings, duration: st.svc.duration, step: R.step, buffer: R.buffer, minNoticeMin: R.minNoticeMin, horizonDays: R.horizonDays };
  }

  function contactLine() {
    return 'Напишіть у <a href="' + esc(C.telegramUrl) + '" target="_blank" rel="noopener">Telegram</a> або <a href="https://instagram.com/' + esc(C.instagram) + '" target="_blank" rel="noopener">Instagram</a> — підберемо час.';
  }

  function renderDates() {
    const box = $('#date-strip'), step = $('#st-date');
    step.setAttribute('aria-disabled', String(!st.svc));
    if (!st.svc) { box.innerHTML = '<p class="bk-msg">Спершу оберіть процедуру.</p>'; return; }
    if (st.loading) { box.innerHTML = '<div class="skeleton" style="width:100%"></div>'; return; }
    if (st.loadErr) { box.innerHTML = '<p class="bk-msg">Не вдалося завантажити розклад. Оновіть сторінку або ' + contactLine() + '</p>'; return; }
    const days = S.availableDates(slotOpts());
    st.days = days;
    if (!days.length) { box.innerHTML = '<p class="bk-msg">Поки немає вільних вікон для цієї процедури. ' + contactLine() + '</p>'; return; }
    box.innerHTML = days.map(d => {
      const p = dParts(d.date);
      return '<button type="button" class="chip" data-date="' + d.date + '" aria-pressed="' + (st.date === d.date) + '">' +
        '<small>' + DOW[p.dow] + '</small><b>' + p.day + '</b><small>' + MON[p.mon] + '</small></button>';
    }).join('');
  }
  $('#date-strip').addEventListener('click', (e) => {
    const b = e.target.closest('[data-date]'); if (!b) return;
    st.date = b.dataset.date; st.start = null;
    renderDates(); renderTimes(); renderForm();
    setTimeout(() => $('#st-time').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  });

  function renderTimes() {
    const box = $('#time-grid');
    $('#st-time').setAttribute('aria-disabled', String(!st.date));
    if (!st.date) { box.innerHTML = '<p class="bk-msg">Спершу оберіть дату.</p>'; return; }
    const day = (st.days || []).find(d => d.date === st.date);
    const starts = day ? day.starts : [];
    box.innerHTML = starts.map(t => '<button type="button" class="chip" data-t="' + t + '" aria-pressed="' + (st.start === t) + '">' +
      S.toHM(t) + '<small>до ' + S.toHM(t + st.svc.duration) + '</small></button>').join('') ||
      '<p class="bk-msg">На цю дату вже немає часу.</p>';
  }
  $('#time-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    st.start = +b.dataset.t;
    renderTimes(); renderForm();
    setTimeout(() => $('#st-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  });

  function renderForm() {
    const ready = st.svc && st.date && st.start != null;
    $('#st-form').setAttribute('aria-disabled', String(!ready));
    $('#summary').innerHTML = ready
      ? '<b>' + esc(st.svc.name) + '</b> · ' + fmtDateLong(st.date) + ', <b>' + S.toHM(st.start) + '–' + S.toHM(st.start + st.svc.duration) + '</b> · ' + fmtPrice(st.svc.price)
      : 'Оберіть процедуру, дату і час.';
    $('#form-err').hidden = true;
  }

  async function loadAvailability() {
    st.loading = true; st.loadErr = null; renderDates();
    try {
      const r = await A.availability();
      if (!r || r.ok === false) throw new Error(r && r.error);
      st.avail = { windows: r.windows || [], bookings: r.bookings || [] };
      renderPhotos(r.photos || []);
    } catch (e) { st.loadErr = e; }
    st.loading = false;
    renderDates(); renderTimes();
  }

  $('#st-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, err = $('#form-err');
    const name = f.name.value.trim(), phone = f.phone.value.trim();
    const showErr = (m) => { err.textContent = m; err.hidden = false; };
    if (name.length < 2) return showErr('Вкажіть, будь ласка, імʼя.');
    if (phone.replace(/\D/g, '').length < 9) return showErr('Перевірте номер телефону.');
    if (f.contact.value.trim().length < 2) return showErr('Вкажіть, будь ласка, Instagram або Telegram.');
    const btn = $('#submit'); btn.disabled = true; btn.textContent = 'Записую…';
    const multi = st.svc.list.length > 1;
    const svcTitle = (multi ? st.svc.name : shortName(st.svc)) + (st.svc.price ? ' · ' + st.svc.price + ' грн' : '');
    const detail = multi ? 'Процедури: ' + st.svc.list.map(s => shortName(s) + ' — ' + (s.price ? s.price + ' грн' : 'безкоштовно')).join('; ') + '. Разом: ' + st.svc.price + ' грн.' : '';
    const userComment = f.comment.value.trim();
    const payload = { serviceId: st.svc.id, service: svcTitle, duration: st.svc.duration, date: st.date, start: S.toHM(st.start), name, phone, contact: f.contact.value.trim(), comment: [detail, userComment].filter(Boolean).join(' ') };
    let r;
    try { r = await A.book(payload); } catch (ex) { r = { ok: false, error: 'Немає звʼязку із сервером. Спробуйте ще раз.' }; }
    btn.disabled = false; btn.textContent = 'Підтвердити запис';
    if (!r.ok) {
      showErr(r.error || 'Не вдалося записатися.');
      const keep = st.date; await loadAvailability();
      if (st.days && st.days.some(d => d.date === keep)) { st.date = keep; renderDates(); renderTimes(); }
      st.start = null; renderTimes();
      return;
    }
    showDone(payload);
  });

  function icsLink(p) {
    const dt = (d, m) => d.replace(/-/g, '') + 'T' + S.toHM(m).replace(':', '') + '00';
    const s = S.toMin(p.start);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PMU//UA', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@pmu', 'DTSTART;TZID=Europe/Kyiv:' + dt(p.date, s), 'DTEND;TZID=Europe/Kyiv:' + dt(p.date, s + p.duration),
      'SUMMARY:' + p.service + ' — ' + C.brand, 'LOCATION:' + C.city + ', ' + C.address,
      'DESCRIPTION:Перенести чи скасувати: ' + C.telegramUrl.replace('https://', ''), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
  }

  function showDone(p) {
    ['#st-svc', '#st-date', '#st-time', '#st-form'].forEach(s => $(s).hidden = true);
    $('#done').hidden = false;
    $('#done-text').innerHTML = '<b>' + esc(p.service) + '</b><br>' + fmtDateLong(p.date) + ', ' + p.start + '–' + S.toHM(S.toMin(p.start) + p.duration) +
      '<br>' + esc(C.city + ', ' + C.address) + '<br><br>Майстер звʼяжеться з вами для підтвердження.';
    $('#ics').href = icsLink(p);
    $('#bk').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#again').addEventListener('click', () => {
    ['#st-svc', '#st-date', '#st-time', '#st-form'].forEach(s => $(s).hidden = false);
    $('#done').hidden = true; $('#st-form').reset();
    st.sel = []; st.svc = null; st.date = null; st.start = null;
    svcChips(); renderDates(); renderTimes(); renderForm();
    loadAvailability();
  });

  // ---------- Фото з кабінету майстра ----------
  let photosShown = false;
  function renderPhotos(list) {
    if (photosShown && !list.length) return;
    const hero = list.find(p => p.place === 'hero');
    if (hero) $('.hero-photo').innerHTML = '<img class="hero-img" src="' + esc(hero.url) + '" alt="' + esc(C.master) + '">';
    const works = list.filter(p => p.place === 'works');
    if (works.length) {
      $('.works-grid').innerHTML = works.map(p =>
        '<figure class="work" data-full="' + esc(p.url) + '" data-cap="' + esc(p.caption || '') + '" tabindex="0" role="button" aria-label="Відкрити фото">' +
        '<img src="' + esc(p.url) + '" alt="' + esc(p.caption || 'Робота майстра') + '" loading="lazy">' +
        (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>').join('');
    }
    photosShown = true;
  }
  function openPhoto(el) {
    const lb = document.createElement('div'); lb.className = 'lightbox';
    lb.innerHTML = '<figure><img src="' + esc(el.dataset.full) + '" alt="">' + (el.dataset.cap ? '<figcaption>' + esc(el.dataset.cap) + '</figcaption>' : '') + '</figure>';
    const close = () => { lb.remove(); removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    lb.addEventListener('click', close); addEventListener('keydown', onKey);
    document.body.appendChild(lb);
  }
  $('.works-grid').addEventListener('click', (e) => { const w = e.target.closest('[data-full]'); if (w) openPhoto(w); });
  $('.works-grid').addEventListener('keydown', (e) => { const w = e.target.closest('[data-full]'); if (w && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPhoto(w); } });

  svcChips(); renderForm(); loadAvailability();
})();
