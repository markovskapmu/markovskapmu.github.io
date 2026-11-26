// ============================================================
//  НАЛАШТУВАННЯ САЙТУ. Усе, що змінюється, — тут.
//  Клієнт: Алевтина Марковська, MARKOVSKY permanent & brows, Дніпро
//  (instagram.com/alevtyna_markovska_pmu).
//  ⚠️ Поля з позначкою [УТОЧНИТИ] ще не підтверджені майстром.
// ============================================================
window.CONFIG = {
  // Адреса веб-застосунку Google Apps Script (див. pmu/README.md).
  // Поки порожньо — сайт працює в ДЕМО-режимі: вікна і записи
  // зберігаються лише в браузері, пароль майстра: demo
  API_URL: 'https://script.google.com/macros/s/AKfycbwpDCeZvAHmbYnMRO3x2LzXACnUmDOLfmKG3EPMThuDG047CYr83CZgeDLr2fWWYFVNlA/exec',

  brand: 'MARKOVSKY',
  brandSub: 'permanent & brows',
  master: 'Алевтина Марковська',
  city: 'Дніпро',
  address: 'просп. Дмитра Яворницького, 72Б, «Дельмар Люкс»',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Дніпро, проспект Дмитра Яворницького, 72Б'),
  phone: '',                             // [УТОЧНИТИ] якщо порожньо — рядок не показується
  instagram: 'alevtyna_markovska_pmu',   // без @
  telegramUrl: 'https://t.me/Alevtyna_Markovska', // особисті повідомлення Алевтині
  telegramLabel: '@Alevtyna_Markovska',

  // Правила розкладу
  schedule: {
    step: 30,          // крок початку процедури, хв (10:00, 10:30, 11:00…)
    buffer: 15,        // перерва між клієнтами, хв (прибирання, стерилізація)
    minNoticeMin: 180, // не пізніше ніж за стільки хвилин до початку
    horizonDays: 60    // на скільки днів уперед можна записатися
  },

  // ПРАЙС (з PRICE LIST майстра, листопад 2026).
  // price — ціна, duration — тривалість у хвилинах (за нею сайт рахує вільні години).
  // fix — корекція цієї ж процедури (окрема ціна і тривалість).
  // Тривалість — від майстра (25.11.2026). Де проміжок (durText), для запису береться верхня межа.
  // durText — як показати тривалість у прайсі, якщо це проміжок.
  priceNote: '*Корекція перманенту виконується не раніше, ніж через 1 місяць після процедури та не пізніше 3-х місяців.',

  // ПРАЙС. Сайт сам обирає версію за київською датою: діє остання, у якої from <= сьогодні.
  // price — ціна, duration — тривалість у хвилинах (за нею сайт рахує вільні години),
  // durText — як показати тривалість, якщо це проміжок (для запису береться duration = верхня межа),
  // fix — корекція цієї ж процедури.
  priceVersions: [
    // Чинний прайс (з Instagram, «актуальний з червня» 2026)
    { from: '2000-01-01', sections: [
      { group: 'pmu', label: 'BROWS', ua: 'Перманент брів', note: 'первинна процедура / корекція', items: [
        { id: 'brows-powder', name: 'Пудрова техніка', price: 3500, duration: 180, fix: { price: 2500, duration: 150 } },
        { id: 'brows-combo', name: 'Комбі техніка', price: 4500, duration: 240, durText: '3–4 год', fix: { price: 3000, duration: 180 } },
        { id: 'brows-hair', name: 'Волоскова техніка', price: 5500, duration: 270, fix: { price: 4000, duration: 210 } }
      ] },
      { group: 'pmu', label: 'LIPS', ua: 'Перманент вуст', note: 'первинна процедура / корекція', items: [
        { id: 'lips', name: 'Перманент вуст', price: 3500, duration: 180, fix: { price: 2500, duration: 120 } }
      ] },
      { group: 'pmu', label: 'LASHLINE', ua: 'Міжвійка', note: 'первинна процедура / корекція', items: [
        { id: 'lashline', name: 'Міжвійка', price: 2000, duration: 90, fix: { price: 1400, duration: 60 } }
      ] },
      { group: 'pmu', label: 'REMOVER', ua: 'Видалення перманенту', note: 'видалення перманенту ремувером', items: [
        { id: 'remover', name: 'Брови / вуста / стрілки', price: 700, duration: 60, durText: '40–60 хв' }
      ] },
      { group: 'care', label: 'BROWS', ua: 'Догляд за бровами', note: 'корекція + фарбування входять у вартість', items: [
        { id: 'brows-design', name: 'Оформлення брів', price: 600, duration: 80, durText: '60–80 хв' },
        { id: 'brows-lami', name: 'Ламінування брів', price: 800, duration: 60 }
      ] },
      { group: 'care', label: 'LASHES', ua: 'Вії', note: 'фарбування входить у вартість', items: [
        { id: 'lash-lami', name: 'Ламінування вій', price: 800, duration: 80, durText: '60–80 хв' }
      ] },
      { group: 'care', label: 'EXTRA SERVICES', ua: 'Додаткові послуги', note: '', items: [
        { id: 'x-brow-fix', name: 'Корекція брів', price: 350, duration: 40, durText: '30–40 хв' },
        { id: 'x-lash-tint', name: 'Фарбування вій', price: 150, duration: 20 },
        { id: 'x-wax', name: 'Віск делікатних зон', price: 100, duration: 15 }
      ] }
    ] },

    // Новий прайс з 1 січня 2027 (PRICE LIST, надісланий у листопаді 2026)
    { from: '2027-01-01', sections: [
      { group: 'pmu', label: 'BROWS', ua: 'Перманент брів', note: 'первинна процедура / корекція', items: [
        { id: 'brows-powder', name: 'Пудрова техніка', price: 4000, duration: 180, fix: { price: 3000, duration: 150 } },
        { id: 'brows-combo', name: 'Комбі техніка', price: 5000, duration: 240, durText: '3–4 год', fix: { price: 3500, duration: 180 } },
        { id: 'brows-hair', name: 'Волоскова техніка', price: 6000, duration: 270, fix: { price: 4500, duration: 210 } }
      ] },
      { group: 'pmu', label: 'LIPS', ua: 'Перманент вуст', note: 'первинна процедура / корекція', items: [
        { id: 'lips', name: 'Перманент вуст', price: 4000, duration: 180, fix: { price: 3000, duration: 120 } }
      ] },
      { group: 'pmu', label: 'LASHLINE', ua: 'Міжвійка', note: 'первинна процедура / корекція', items: [
        { id: 'lashline', name: 'Міжвійка', price: 2500, duration: 90, fix: { price: 2000, duration: 60 } }
      ] },
      { group: 'pmu', label: 'REFRESH', ua: 'Поновлення перманенту', note: 'поновлення перманенту до року', items: [
        { id: 'refresh-powder', name: 'Брови · пудрова техніка', price: 3500, duration: 180 } /* [УТОЧНИТИ] тривалість */,
        { id: 'refresh-combo', name: 'Брови · комбі техніка', price: 4500, duration: 240, durText: '3–4 год' },
        { id: 'refresh-hair', name: 'Брови · волоскова техніка', price: 5500, duration: 270 },
        { id: 'refresh-lips', name: 'Вуста · перманент', price: 3500, duration: 180 }
      ] },
      { group: 'pmu', label: 'REMOVER', ua: 'Видалення перманенту', note: 'видалення перманенту ремувером', items: [
        { id: 'remover', name: 'Брови / вуста / стрілки', price: 950, duration: 60, durText: '40–60 хв' }
      ] },
      { group: 'care', label: 'BROWS', ua: 'Догляд за бровами', note: 'в комплекс входить корекція + фарбування', items: [
        { id: 'brows-design', name: 'Комплекс оформлення брів', price: 700, duration: 80, durText: '60–80 хв' },
        { id: 'brows-lami', name: 'Комплекс ламінування брів', price: 900, duration: 60 }
      ] },
      { group: 'care', label: 'LASHES', ua: 'Вії', note: 'в комплекс входить фарбування', items: [
        { id: 'lash-lami', name: 'Комплекс ламінування вій', price: 900, duration: 80, durText: '60–80 хв' }
      ] },
      { group: 'care', label: 'EXTRA SERVICES', ua: 'Додаткові послуги', note: '', items: [
        { id: 'x-brow-fix', name: 'Корекція брів', price: 400, duration: 40, durText: '30–40 хв' },
        { id: 'x-brow-tint', name: 'Фарбування брів', price: 500, duration: 40, durText: '30–40 хв' },
        { id: 'x-lash-tint', name: 'Фарбування вій', price: 200, duration: 20 } /* [УТОЧНИТИ] тривалість */,
        { id: 'x-wax', name: 'Віск делікатних зон', price: 200, duration: 15 }
      ] }
    ] }
  ]
};

// Вибір чинного прайсу за київською датою. Не редагувати.
(function (C) {
  const p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
  const today = p.year + '-' + p.month + '-' + p.day;
  const v = C.priceVersions.filter(x => x.from <= today).sort((a, b) => a.from < b.from ? -1 : 1).pop();
  C.sections = v.sections;
  C.priceFrom = v.from;
})(window.CONFIG);

// Плоский список процедур для запису (первинна + корекція окремо). Не редагувати.
window.CONFIG.services = window.CONFIG.sections.flatMap(sec => sec.items.flatMap(it => {
  const base = { id: it.id, cat: sec.ua, name: it.fix ? it.name + ' — первинна' : it.name, price: it.price, duration: it.duration, durText: it.durText };
  return it.fix ? [base, { id: it.id + '-fix', cat: sec.ua, name: it.name + ' — корекція', price: it.fix.price, duration: it.fix.duration, durText: it.fix.durText }] : [base];
}));
