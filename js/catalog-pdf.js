// Режим задаётся до запуска исходного скрипта в pdf-catalog/book.js.
(() => {
  const book = document.getElementById('int-catalog-v3');
  if (!book) return;
  const mode = new URLSearchParams(location.search).get('int_catalog_print');
  if (mode !== 'spreads' && mode !== 'pages') return;

  book.dataset.printMode = mode;
  document.body.classList.add('int-pdf-view');
  document.title = 'ИНТ — Каталог продукции 2027 — ' + (mode === 'pages' ? 'постранично А5' : 'развороты');
  document.querySelector('.pdf-heading h1').textContent = mode === 'pages' ? 'Каталог PDF постранично' : 'Каталог PDF разворотами';
  document.querySelector('.pdf-help details').open = true;

  // Сценарий подготовки проверяет SVG через new Image(), поэтому базой
  // для файлов узоров должен быть адрес стилей каталога.
  const css = document.getElementById('int-catalog-v3-css');
  for (const kind of ['light', 'dark']) {
    const url = new URL('patterns/int-pattern-' + kind + '.svg', css.href);
    book.style.setProperty('--pattern-' + kind, 'url("' + url.href + '")');
  }
})();
