// Fixed registry for the optional pack. User config may select IDs, never paths.
export const extras=[
  {
    slug:'tileforge', name:'TileForge', code:'TM', group:'МЕДИА', color:'cyan',
    description:'Рисуй двумерные карты на двух слоях из оригинальных тайлов и сохраняй JSON или PNG.',
    features:['Тайлмапы','PNG'],
    files:['index.html','docs/mark.svg','src/app.js','src/model.js','src/tiles.js','src/demo.js','src/copy.js','src/style.css'],
  },
  {
    slug:'cardpress', name:'CardPress', code:'A4', group:'УЧЁБА', color:'violet',
    description:'Готовь двусторонние учебные карточки, сверяй раскладку и печатай на A4 или Letter.',
    features:['Печать','Карточки'],
    files:['index.html','styles.css','src/app.mjs','src/core.mjs','src/locale.mjs','src/print.mjs','assets/mark.svg'],
  },
  {
    slug:'frameproof', name:'FrameProof', code:'FR', group:'МЕДИА', color:'peach',
    description:'Размечай скриншоты, закрывай выбранные участки и выгружай сведённый PNG.',
    features:['PNG','Разметка'],
    files:['index.html','style.css','app.mjs','core.mjs','preflight.mjs','renderer.mjs','demo.mjs','i18n.mjs','manifest.webmanifest','sw.js','assets/icon.svg','assets/install-192.png','assets/install-512.png'],
  },
  {
    slug:'noteweave', name:'NoteWeave', code:'MD', group:'ЗАМЕТКИ', color:'blue',
    description:'Веди заметки Markdown, ищи по тегам и переносись между браузерами через резервную копию.',
    features:['Markdown','JSON'],
    files:['index.html','src/app.js','src/core.js','src/demo.js','src/i18n.js','src/style.css','assets/mark.svg'],
  },
  {
    slug:'jsonvista', name:'JsonVista', code:'{}', group:'ДАННЫЕ', color:'blue',
    description:'Открывай JSON деревом, находи нужное по JSON Pointer и сравнивай два файла.',
    features:['JSON','Diff'],
    files:['index.html','src/app.js','src/core.js','src/demo.js','src/i18n.js','src/style.css','assets/mark.svg'],
  },
  {
    slug:'assetinspector', name:'AssetInspector', code:'AI', group:'МЕДИА', color:'cyan',
    description:'Проверяй графические ассеты, размеры и прозрачность без загрузки на сервер.',
    features:['PNG','Отчёт'],
    files:['index.html','app.mjs','core.mjs','demo.mjs','i18n.mjs','limits.mjs','png.mjs','style.css','manifest.webmanifest','sw.js','assets/icon.svg','assets/install-192.png','assets/install-512.png'],
  },
  {
    slug:'colorforge', name:'ColorForge', code:'RGB', group:'МЕДИА', color:'amber',
    description:'Собирай палитры, извлекай цвета и проверяй контраст для интерфейсов.',
    features:['Палитра','Контраст'],
    files:['index.html','src/app.mjs','src/color.mjs','src/demo.mjs','src/raster.mjs','src/strings.mjs','src/style.css','docs/mark.svg'],
  },
  {
    slug:'formforge-studio', name:'FormForge Studio', code:'FM', group:'ДИЗАЙН', color:'violet',
    description:'Собирай формы визуально, проверяй их и экспортируй отдельный HTML.',
    features:['Формы','HTML'],
    files:['index.html','src/app.mjs','src/core.mjs','src/i18n.mjs','src/render.mjs','style.css','assets/favicon.svg','assets/icons.svg'],
  },
  {
    slug:'workflow-sketch', name:'Workflow Sketch', code:'WF', group:'ДИЗАЙН', color:'mint',
    description:'Раскладывай шаги процесса по схеме, меняй связи и выгружай проект.',
    features:['Схема','JSON'],
    files:['index.html','src/app.js','src/arrange.js','src/copy.js','src/demo.js','src/drawing.js','src/layout.js','src/model.js','src/style.css','docs/mark.svg'],
  },
];

export function selectExtras(config) {
  if(!config || Object.keys(config).length!==2 || config.version!==1 || !Array.isArray(config.apps) || config.apps.length<1)
    throw new Error('extra-apps.json must be {"version":1,"apps":["known-app-id"]}.');
  const registry=new Map(extras.map(item=>[item.slug,item]));
  if(new Set(config.apps).size!==config.apps.length) throw new Error('An extra app ID appears twice.');
  if(config.apps.length>registry.size || config.apps.some(id=>!registry.has(id))) throw new Error('Unknown extra app ID. No custom paths are accepted.');
  return config.apps.map(id=>registry.get(id));
}
