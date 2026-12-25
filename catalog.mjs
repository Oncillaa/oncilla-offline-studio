export const version='1.1.0';

// Explicit relative paths from the six neighboring, trusted source checkouts.
// Never add a user file, generated test report, credential, or wildcard here.
export const apps = [
  {
    slug:'clipforge-studio', name:'ClipForge Studio', code:'CC', group:'МЕДИА', color:'blue',
    description:'Правь SRT и WebVTT по видео: точные таймкоды, предпросмотр и экспорт.',
    features:['SRT / WebVTT','Видео'],
    files:['index.html','style.css','sw.js','src/app.mjs','src/core.mjs','src/i18n.mjs','assets/favicon.svg','assets/icons.svg','assets/night-shift.svg'],
  },
  {
    slug:'spriteworkbench', name:'SpriteWorkbench', code:'PX', group:'МЕДИА', color:'cyan',
    description:'Нарезай PNG-спрайтшиты, собирай петли анимации и экспортируй кадры.',
    features:['PNG','JSON'],
    files:['index.html','style.css','app.mjs','core.mjs','demo.mjs','locale.mjs','sw.js','manifest.webmanifest','assets/icon.svg','assets/install-192.png','assets/install-512.png'],
  },
  {
    slug:'patchdeck', name:'PatchDeck', code:'++', group:'РАЗРАБОТКА', color:'violet',
    description:'Разбирай изменения в diff, оставляй заметки и сохраняй результат ревью.',
    features:['PATCH / DIFF','Ревью'],
    files:['index.html','manifest.webmanifest','sw.js','docs/mark.svg','icons/192.png','icons/512.png','src/app.js','src/core.js','src/demo.js','src/i18n.js','src/offline.js','src/session.js','src/style.css','examples/reading-list.diff'],
  },
  {
    slug:'schemacanvas', name:'SchemaCanvas', code:'DB', group:'ДАННЫЕ', color:'amber',
    description:'Рисуй таблицы и связи на схеме, проверяй структуру и выгружай SQLite DDL.',
    features:['SQLite','Диаграмма'],
    files:['index.html','sw.js','docs/mark.svg','src/app.mjs','src/demo.mjs','src/model.mjs','src/strings.mjs','src/style.css'],
  },
  {
    slug:'rowscope', name:'RowScope', code:'CSV', group:'ДАННЫЕ', color:'mint',
    description:'Смотри колонки, сортируй и фильтруй CSV прямо в браузере.',
    features:['CSV','Фильтры'],
    files:['index.html','manifest.webmanifest','sw.js','assets/mark.svg','assets/icon-192.png','assets/icon-512.png','src/app.js','src/csv.js','src/demo.js','src/i18n.js','src/style.css'],
  },
  {
    slug:'scheduleforge', name:'ScheduleForge', code:'WK', group:'РАСПИСАНИЕ', color:'peach',
    description:'Составляй расписание на чётные и нечётные недели и замечай пересечения.',
    features:['Недели ISO','.ics'],
    files:['index.html','manifest.webmanifest','sw.js','src/app.mjs','src/core.mjs','src/i18n.mjs','src/style.css','assets/mark.svg','assets/mark-192.png','assets/mark-512.png'],
  },
];

export const studio = ['studio/index.html','studio/style.css','studio/app.mjs','studio/mark.svg'];
