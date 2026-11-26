// Розрахунок вільних годин з урахуванням тривалості процедури.
// Час — у хвилинах від початку доби, дата — рядок "YYYY-MM-DD".
window.Slots = (function () {
  const TZ = 'Europe/Kyiv';

  function toMin(hm) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(hm || ''));
    return m ? (+m[1]) * 60 + (+m[2]) : NaN;
  }
  function toHM(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  // Поточна дата і час у Києві, незалежно від часового поясу пристрою
  function nowKyiv() {
    const parts = {};
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
    return { date: parts.year + '-' + parts.month + '-' + parts.day, min: (+parts.hour) * 60 + (+parts.minute) };
  }

  function addDays(dateStr, n) {
    const d = new Date(dateStr + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
  }

  function overlaps(start, end, b, buffer) {
    return start < toMin(b.end) + buffer && toMin(b.start) < end + buffer;
  }

  // Вільні години початку процедури тривалістю `duration` на дату `date`
  function freeStarts(o) {
    const { windows, bookings, date, duration, step, buffer, minNoticeMin } = o;
    const now = o.now || nowKyiv();
    const dayBookings = bookings.filter(b => b.date === date && b.status !== 'cancelled');
    const result = new Set();
    windows.filter(w => w.date === date).forEach(w => {
      const ws = toMin(w.start), we = toMin(w.end);
      for (let t = ws; t + duration <= we; t += step) {
        if (date === now.date && t < now.min + minNoticeMin) continue;
        if (date < now.date) continue;
        if (dayBookings.some(b => overlaps(t, t + duration, b, buffer))) continue;
        result.add(t);
      }
    });
    return [...result].sort((a, b) => a - b);
  }

  // Дати, на які є хоча б одна вільна година для цієї процедури
  function availableDates(o) {
    const now = o.now || nowKyiv();
    const last = addDays(now.date, o.horizonDays);
    const dates = [...new Set(o.windows.map(w => w.date))]
      .filter(d => d >= now.date && d <= last).sort();
    return dates.map(d => ({ date: d, starts: freeStarts(Object.assign({}, o, { date: d, now })) }))
      .filter(x => x.starts.length);
  }

  // Вільні проміжки у вікнах (для кабінету майстра)
  function freeGaps(windows, bookings, date, buffer) {
    const bks = bookings.filter(b => b.date === date && b.status !== 'cancelled')
      .map(b => [toMin(b.start) - buffer, toMin(b.end) + buffer]).sort((a, b) => a[0] - b[0]);
    const gaps = [];
    windows.filter(w => w.date === date).forEach(w => {
      let cur = toMin(w.start); const we = toMin(w.end);
      bks.forEach(([s, e]) => {
        if (e <= cur || s >= we) return;
        if (s > cur) gaps.push([cur, s]);
        cur = Math.max(cur, e);
      });
      if (cur < we) gaps.push([cur, we]);
    });
    return gaps.filter(g => g[1] - g[0] >= 15);
  }

  return { toMin, toHM, nowKyiv, addDays, daysBetween, freeStarts, availableDates, freeGaps, overlaps };
})();
