// Звʼязок із сервером (Google Apps Script). Якщо CONFIG.API_URL порожній —
// демо-режим: усе зберігається в браузері (localStorage).
window.Api = (function () {
  const C = window.CONFIG, S = window.Slots;
  const URL_ = C.API_URL;
  const demo = !URL_;

  async function get(action) {
    const r = await fetch(URL_ + '?action=' + encodeURIComponent(action));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function post(body) {
    // text/plain — щоб браузер не робив CORS-preflight, який Apps Script не підтримує
    const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  // ---------- ДЕМО-сховище ----------
  const KEY = 'pmu-demo-v2';
  let mem = null;
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function seed() {
    const today = S.nowKyiv().date, windows = [], bookings = [];
    for (let i = 1; i <= 14; i++) {
      const d = S.addDays(today, i);
      const dow = new Date(d + 'T12:00:00Z').getUTCDay();
      if (dow === 0) continue;                       // неділя — вихідний
      if (dow === 6) windows.push({ id: uid(), date: d, start: '10:00', end: '15:00' });
      else windows.push({ id: uid(), date: d, start: '10:00', end: '18:00' });
    }
    if (windows[0]) bookings.push({ id: uid(), date: windows[0].date, start: '10:00', end: '13:00', serviceId: 'brows-powder', service: 'Пудрова техніка — первинна', duration: 180, name: 'Олена (демо)', phone: '+380 67 000 00 00', contact: '@olena', comment: '', status: 'active', created: new Date().toISOString() });
    if (windows[1]) bookings.push({ id: uid(), date: windows[1].date, start: '13:00', end: '15:30', serviceId: 'lips', service: 'Перманент вуст', duration: 150, name: 'Марія (демо)', phone: '+380 50 000 00 00', contact: '', comment: 'Перший раз', status: 'active', created: new Date().toISOString() });
    return { windows, bookings, photos: [] };
  }
  function load() {
    if (mem) return mem;
    try { const raw = localStorage.getItem(KEY); if (raw) mem = JSON.parse(raw); } catch (e) { /* приватний режим */ }
    if (!mem) { mem = seed(); save(); }
    if (!mem.photos) mem.photos = [];
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch (e) { return false; } }
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  function checkBooking(db, b) {
    const s = S.toMin(b.start), e = s + b.duration, now = S.nowKyiv();
    if (b.date < now.date || (b.date === now.date && s < now.min + C.schedule.minNoticeMin)) return 'Цей час уже минув.';
    const inWin = db.windows.some(w => w.date === b.date && S.toMin(w.start) <= s && e <= S.toMin(w.end));
    if (!inWin) return 'На цей час майстер не працює.';
    if (db.bookings.some(x => x.date === b.date && x.status !== 'cancelled' && S.overlaps(s, e, x, C.schedule.buffer))) return 'Цей час щойно зайняли. Оберіть, будь ласка, інший.';
    return null;
  }

  // ---------- Публічні методи ----------
  async function availability() {
    if (!demo) return get('availability');
    await wait(250);
    const db = load();
    return { ok: true, windows: db.windows.map(({ date, start, end }) => ({ date, start, end })), bookings: db.bookings.filter(b => b.status !== 'cancelled').map(({ date, start, end }) => ({ date, start, end })), photos: publicPhotos(db.photos) };
  }

  async function book(b) {
    if (!demo) return post(Object.assign({ action: 'book' }, b));
    await wait(400);
    const db = load();
    const err = checkBooking(db, b);
    if (err) return { ok: false, error: err };
    const rec = Object.assign({ id: uid(), end: S.toHM(S.toMin(b.start) + b.duration), status: 'active', created: new Date().toISOString() }, b);
    db.bookings.push(rec); save();
    return { ok: true, id: rec.id };
  }

  async function admin(action, password, payload) {
    if (!demo) return post(Object.assign({ action, password }, payload || {}));
    await wait(200);
    if (password !== 'demo') return { ok: false, error: 'Невірний пароль. У демо-режимі пароль: demo' };
    const db = load();
    if (action === 'addWindows') {
      (payload.items || []).forEach(w => db.windows.push({ id: uid(), date: w.date, start: w.start, end: w.end }));
      save();
    } else if (action === 'deleteWindow') {
      db.windows = db.windows.filter(w => w.id !== payload.id); save();
    } else if (action === 'cancelBooking') {
      const b = db.bookings.find(x => x.id === payload.id); if (b) b.status = 'cancelled'; save();
    } else if (action === 'addBooking') {
      const err = checkBooking(db, Object.assign({}, payload, { date: payload.date }));
      if (err && !payload.force) return { ok: false, error: err };
      db.bookings.push(Object.assign({ id: uid(), end: S.toHM(S.toMin(payload.start) + payload.duration), status: 'active', created: new Date().toISOString() }, payload));
      save();
    } else if (action === 'uploadPhoto') {
      const before = JSON.stringify(db.photos);
      if (payload.place === 'hero') db.photos = db.photos.filter(x => x.place !== 'hero');
      const order = Math.max(0, ...db.photos.map(x => x.order || 0)) + 1;
      db.photos.push({ id: uid(), url: payload.data, caption: payload.caption || '', place: payload.place === 'hero' ? 'hero' : 'works', order });
      if (!save()) { db.photos = JSON.parse(before); return { ok: false, error: 'У демо-режимі памʼять браузера заповнена — видаліть кілька фото. На справжньому сайті фото зберігаються на Google Диску.' }; }
    } else if (action === 'deletePhoto') {
      db.photos = db.photos.filter(x => x.id !== payload.id); save();
    } else if (action === 'captionPhoto') {
      const ph = db.photos.find(x => x.id === payload.id); if (ph) { ph.caption = String(payload.caption || '').slice(0, 80); save(); }
    } else if (action === 'movePhoto') {
      const list = publicPhotos(db.photos).filter(x => x.place === 'works');
      const i = list.findIndex(x => x.id === payload.id), j = i + (payload.dir < 0 ? -1 : 1);
      if (i >= 0 && list[j]) { const a = db.photos.find(x => x.id === list[i].id), b = db.photos.find(x => x.id === list[j].id); const t = a.order; a.order = b.order; b.order = t; save(); }
    }
    return { ok: true, windows: db.windows, bookings: db.bookings, photos: publicPhotos(db.photos) };
  }

  function publicPhotos(list) { return (list || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0)); }

  function resetDemo() { mem = seed(); save(); }

  return { demo, availability, book, admin, resetDemo };
})();
