// Кабінет майстра: вікна, записи, ручний запис.
(function () {
  const C = window.CONFIG, S = window.Slots, A = window.Api, R = C.schedule;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MON_FULL = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  const DOW_FULL = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', 'пʼятниця', 'субота'];
  const fmtDate = (d) => { const x = new Date(d + 'T12:00:00Z'); return x.getUTCDate() + ' ' + MON_FULL[x.getUTCMonth()]; };
  const dow = (d) => DOW_FULL[new Date(d + 'T12:00:00Z').getUTCDay()];
  const KEY = 'pmu-admin-pw';
  let pw = null, data = { windows: [], bookings: [], photos: [] };

  document.querySelectorAll('[data-brand]').forEach(e => e.textContent = C.brand);
  $('#buf').textContent = R.buffer;
  if (A.demo) $('#demo-bar').hidden = false;
  $('#reset-demo').addEventListener('click', (e) => { e.preventDefault(); A.resetDemo(); if (pw) refresh(); toast('Демо-дані скинуто'); });

  // Власне вікно підтвердження (замість confirm(), який блокують деякі вбудовані браузери)
  function ask(msg, yes) {
    return new Promise(res => {
      const m = document.createElement('div'); m.className = 'modal';
      m.innerHTML = '<div class="card"><p></p><div class="row" style="justify-content:flex-end"><button class="btn ghost" type="button">Ні</button><button class="btn" type="button"></button></div></div>';
      const [no, ok] = m.querySelectorAll('button');
      m.querySelector('p').textContent = msg; ok.textContent = yes || 'Так';
      const done = (v) => { m.remove(); res(v); };
      no.onclick = () => done(false); ok.onclick = () => done(true);
      m.addEventListener('click', e => { if (e.target === m) done(false); });
      document.body.appendChild(m); ok.focus();
    });
  }
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }

  // Вибір часу з кроком 30 хв
  const times = []; for (let m = 7 * 60; m <= 22 * 60; m += 30) times.push(S.toHM(m));
  const opts = (sel) => times.map(t => '<option' + (t === sel ? ' selected' : '') + '>' + t + '</option>').join('');
  const wf = $('#win-form'), mf = $('#man-form');
  wf.start.innerHTML = opts('10:00'); wf.end.innerHTML = opts('18:00');
  mf.start.innerHTML = opts('10:00');
  mf.svc.innerHTML = C.services.map(s => '<option value="' + esc(s.id) + '">' + esc(s.name) + ' (' + s.duration + ' хв)</option>').join('');
  const today = S.nowKyiv().date;
  wf.date.min = mf.date.min = today;
  wf.date.value = S.addDays(today, 1); mf.date.value = S.addDays(today, 1);

  async function call(action, payload) {
    let r;
    try { r = await A.admin(action, pw, payload); } catch (e) { r = { ok: false, error: 'Немає звʼязку із сервером' }; }
    if (r.ok && r.windows) { data = { windows: r.windows, bookings: r.bookings, photos: r.photos || [] }; render(); renderPhotos(); }
    return r;
  }
  const refresh = () => call('adminList');

  // ---------- Вхід ----------
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    pw = e.target.pw.value;
    const r = await call('adminList');
    if (!r.ok) { $('#login-err').textContent = r.error || 'Помилка входу'; $('#login-err').hidden = false; pw = null; return; }
    try { sessionStorage.setItem(KEY, pw); } catch (e2) { /* ок */ }
    showApp();
  });
  function showApp() { $('#login').hidden = true; $('#app').hidden = false; $('#logout').hidden = false; }
  $('#logout').addEventListener('click', () => { try { sessionStorage.removeItem(KEY); } catch (e) { /* ок */ } location.reload(); });
  (async () => {
    let saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) { /* ок */ }
    if (!saved) return;
    pw = saved; const r = await call('adminList');
    if (r.ok) showApp(); else pw = null;
  })();

  // ---------- Додати вікно ----------
  wf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const s = wf.start.value, en = wf.end.value, d = wf.date.value;
    if (!d) return toast('Оберіть дату');
    if (S.toMin(en) <= S.toMin(s)) return toast('Кінець має бути пізніше за початок');
    const items = [];
    for (let i = 0; i < +wf.repeat.value; i++) {
      const date = S.addDays(d, i * 7);
      const dup = data.windows.some(w => w.date === date && S.toMin(w.start) < S.toMin(en) && S.toMin(s) < S.toMin(w.end));
      if (!dup) items.push({ date, start: s, end: en });
    }
    if (!items.length) return toast('Таке вікно вже є');
    const r = await call('addWindows', { items });
    toast(r.ok ? 'Додано вікон: ' + items.length : (r.error || 'Помилка'));
  });

  // ---------- Ручний запис ----------
  mf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const svc = C.services.find(x => x.id === mf.svc.value);
    const payload = { date: mf.date.value, start: mf.start.value, serviceId: svc.id, service: svc.name, duration: svc.duration, name: mf.name.value.trim(), phone: mf.phone.value.trim(), contact: '', comment: 'записано майстром' };
    let r = await call('addBooking', payload);
    if (!r.ok && await ask((r.error || 'Конфлікт у розкладі') + ' Все одно записати?', 'Записати')) r = await call('addBooking', Object.assign(payload, { force: true }));
    if (r.ok) { toast('Записано'); mf.name.value = ''; mf.phone.value = ''; }
  });

  // ---------- Список днів ----------
  function render() {
    const now = S.nowKyiv().date;
    const dates = [...new Set(data.windows.map(w => w.date).concat(data.bookings.map(b => b.date)))].filter(d => d >= now).sort();
    if (!dates.length) { $('#days').innerHTML = '<p class="bk-msg">Поки немає жодного вікна. Додайте перше вище.</p>'; return; }
    $('#days').innerHTML = dates.map(d => {
      const wins = data.windows.filter(w => w.date === d).sort((a, b) => S.toMin(a.start) - S.toMin(b.start));
      const bks = data.bookings.filter(b => b.date === d).sort((a, b) => S.toMin(a.start) - S.toMin(b.start));
      const active = bks.filter(b => b.status !== 'cancelled');
      const gaps = S.freeGaps(wins, active, d, R.buffer);
      return '<div class="day"><div class="day-h"><h3>' + fmtDate(d) + '</h3><small>' + dow(d) + ' · записів: ' + active.length + '</small></div>' +
        '<div class="chips">' + (wins.map(w => '<span class="win">' + w.start + '–' + w.end + (w.source === 'calendar' ? '<small class="cal-src">з календаря</small>' : '<button class="x" title="Видалити вікно" data-delwin="' + esc(w.id) + '">✕</button>') + '</span>').join('') || '<span class="hint" style="margin:0">вікон немає</span>') + '</div>' +
        (gaps.length ? '<div class="gaps">Вільно: ' + gaps.map(g => S.toHM(g[0]) + '–' + S.toHM(g[1])).join(', ') + '</div>' : (wins.length ? '<div class="gaps" style="color:var(--muted)">День повністю зайнятий</div>' : '')) +
        bks.map(b => '<div class="bkr' + (b.status === 'cancelled' ? ' cancelled' : '') + '"><span class="t">' + esc(b.start) + '–' + esc(b.end) + '</span>' +
          '<div class="who"><b>' + esc(b.name) + '</b> · ' + (b.phone ? '<a href="tel:' + esc(String(b.phone).replace(/[^\d+]/g, '')) + '">' + esc(b.phone) + '</a>' : '') +
          (b.contact ? ' · ' + esc(b.contact) : '') + '<div class="c">' + esc(b.service) + (b.comment ? ' — ' + esc(b.comment) : '') + (b.status === 'cancelled' ? ' · скасовано' : '') + '</div></div>' +
          (b.status !== 'cancelled' ? '<button class="link-btn" data-cancel="' + esc(b.id) + '">скасувати</button>' : '<span></span>') + '</div>').join('') +
        '</div>';
    }).join('');
  }

  $('#days').addEventListener('click', async (e) => {
    const dw = e.target.closest('[data-delwin]'), cb = e.target.closest('[data-cancel]');
    if (dw) {
      const w = data.windows.find(x => x.id === dw.dataset.delwin);
      const has = w && data.bookings.some(b => b.date === w.date && b.status !== 'cancelled' && S.toMin(b.start) < S.toMin(w.end) && S.toMin(w.start) < S.toMin(b.end));
      if (!await ask(has ? 'У цьому вікні є записи. Вони залишаться, але нових записів у це вікно не буде. Видалити вікно?' : 'Видалити вікно ' + w.start + '–' + w.end + '?', 'Видалити')) return;
      const r = await call('deleteWindow', { id: w.id }); toast(r.ok ? 'Вікно видалено' : r.error);
    }
    if (cb) {
      const b = data.bookings.find(x => x.id === cb.dataset.cancel);
      if (!await ask('Скасувати запис: ' + b.name + ', ' + b.start + '? Час знову стане вільним на сайті.', 'Скасувати запис')) return;
      const r = await call('cancelBooking', { id: b.id }); toast(r.ok ? 'Запис скасовано' : r.error);
    }
  });

  // ---------- Фото на сайті ----------
  // Зменшує фото в браузері перед завантаженням (довга сторона до 1600 px, JPEG)
  function resize(file, max) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Не вдалося відкрити фото. Спробуйте JPG або PNG.')); };
      img.src = url;
    });
  }

  async function upload(files, place, caption) {
    const list = [...files].filter(f => /^image\//.test(f.type) || /\.(heic|jpe?g|png|webp)$/i.test(f.name));
    if (!list.length) return;
    let ok = 0;
    for (let i = 0; i < list.length; i++) {
      toast(list.length > 1 ? 'Завантажую ' + (i + 1) + ' з ' + list.length + '…' : 'Завантажую фото…');
      try {
        const dataUrl = await resize(list[i], A.demo ? 900 : 1600);
        const r = await call('uploadPhoto', { data: dataUrl, caption, place });
        if (!r.ok) { toast(r.error || 'Не вдалося завантажити'); break; }
        ok++;
      } catch (e) { toast(e.message); break; }
    }
    if (ok) toast(ok === 1 ? 'Фото додано на сайт' : 'Додано фото: ' + ok);
  }

  $('#hero-file').addEventListener('change', async (e) => { await upload(e.target.files, 'hero', ''); e.target.value = ''; });
  $('#works-file').addEventListener('change', async (e) => {
    await upload(e.target.files, 'works', $('#works-caption').value.trim());
    e.target.value = ''; $('#works-caption').value = '';
  });
  $('#hero-del').addEventListener('click', async () => {
    const h = data.photos.find(p => p.place === 'hero'); if (!h) return;
    if (!await ask('Прибрати фото з першого екрана? Замість нього знову буде логотип.', 'Прибрати')) return;
    const r = await call('deletePhoto', { id: h.id }); toast(r.ok ? 'Фото прибрано' : r.error);
  });

  function renderPhotos() {
    const hero = data.photos.find(p => p.place === 'hero');
    $('#hero-prev').innerHTML = hero ? '<img src="' + esc(hero.url) + '" alt="">' : '<img class="logo-ph" src="img/logo.png" alt="">';
    $('#hero-del').hidden = !hero;
    const works = data.photos.filter(p => p.place === 'works');
    $('#ph-grid').innerHTML = works.length ? works.map((p, i) =>
      '<div class="ph-item"><div class="ph-img"><img src="' + esc(p.url) + '" alt="" loading="lazy">' +
      '<div class="ph-tools">' +
        '<button type="button" class="x ph-btn" data-move="-1" data-id="' + esc(p.id) + '" title="Раніше"' + (i === 0 ? ' disabled' : '') + '>←</button>' +
        '<button type="button" class="x ph-btn" data-move="1" data-id="' + esc(p.id) + '" title="Пізніше"' + (i === works.length - 1 ? ' disabled' : '') + '>→</button>' +
        '<button type="button" class="x" data-delph="' + esc(p.id) + '" title="Видалити">✕</button>' +
      '</div></div>' +
      '<input class="ph-capin" list="proc-list" maxlength="80" placeholder="Яка процедура?" value="' + esc(p.caption || '') + '" data-capid="' + esc(p.id) + '" data-old="' + esc(p.caption || '') + '" aria-label="Підпис до фото">' +
      '</div>').join('')
      : '<p class="bk-msg">Ще немає фото робіт. На сайті поки стоять сірі заглушки.</p>';
  }

  // Підказки для підписів: назви процедур із прайсу + «загоєні»
  (function () {
    const names = [...new Set(C.services.map(s => s.name.replace(/ — (первинна|корекція)$/, '')))];
    const opts = names.flatMap(n => [n, n + ', загоєні']);
    const dl = document.createElement('datalist'); dl.id = 'proc-list';
    dl.innerHTML = opts.map(o => '<option value="' + esc(o) + '">').join('');
    document.body.appendChild(dl);
  })();
  // Збереження підпису: при виході з поля або Enter
  async function saveCaption(inp) {
    const v = inp.value.trim();
    if (v === inp.dataset.old) return;
    inp.dataset.old = v; inp.classList.add('saving');
    const r = await call('captionPhoto', { id: inp.dataset.capid, caption: v });
    toast(r.ok ? 'Підпис збережено' : (r.error === 'Невідома дія' ? 'Спершу оновіть код в Apps Script (див. інструкцію)' : r.error || 'Не вдалося зберегти'));
  }
  $('#ph-grid').addEventListener('change', (e) => { const i = e.target.closest('[data-capid]'); if (i) saveCaption(i); });
  $('#ph-grid').addEventListener('keydown', (e) => { const i = e.target.closest('[data-capid]'); if (i && e.key === 'Enter') { e.preventDefault(); i.blur(); } });

  $('#ph-grid').addEventListener('click', async (e) => {
    const mv = e.target.closest('[data-move]'), del = e.target.closest('[data-delph]');
    if (mv) await call('movePhoto', { id: mv.dataset.id, dir: +mv.dataset.move });
    if (del) {
      if (!await ask('Видалити це фото з сайту?', 'Видалити')) return;
      const r = await call('deletePhoto', { id: del.dataset.delph }); toast(r.ok ? 'Фото видалено' : r.error);
    }
  });
})();
