(function(){
'use strict';
var book=document.getElementById('int-catalog-v3');
if(!book)return;
var printMode = book.dataset.printMode;
function resizeBook(){
 var mobile=window.matchMedia('(max-width:980px)').matches;
 var available=Math.max(0,book.clientWidth-24);
 book.querySelectorAll('.spread-frame').forEach(function(frame){
  var spread=frame.querySelector('.int-spread');
  if(mobile){spread.style.transform='';frame.style.height='';frame.style.width='';return;}
  // Обложки — 210 мм, развороты — 420 мм; масштаб у всех листов общий.
  var pageWidth=Number(frame.getAttribute('data-page-width'))||420;
  var scale=Math.min(1,available/(420*96/25.4));
  spread.style.transform='scale('+scale+')';
  frame.style.height=(297*96/25.4*scale)+'px';
  frame.style.width=(pageWidth*96/25.4*scale)+'px';
 });
}
if (!printMode) {
    if (window.ResizeObserver) new ResizeObserver(resizeBook).observe(book);
    else window.addEventListener('resize', resizeBook);
    resizeBook();
    return;
}
// Одна система координат для видимой части страницы и всех четырёх вылетов.
function pressArt(frame, viewBox) {
    var svg = frame.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('press-art');
    frame.appendChild(svg);
    return svg;
}

// Шаблон содержит исходные окружности целиком, поэтому для каждой дуги
// сохраняются и касательная, и радиус кривизны по обе стороны реза.
function pressPattern(frame, kind, pageId) {
    var template = document.getElementById('press-pattern-' + kind);
    var source = template.content.querySelector('svg');
    var svg = pressArt(frame, source.getAttribute('viewBox'));
    Array.from(source.children).forEach(function (child) {
        svg.appendChild(frame.ownerDocument.importNode(child, true));
    });
    var prefix = pageId + '-' + kind + '-';
    svg.querySelectorAll('[id]').forEach(function (el) { el.id = prefix + el.id; });
    svg.querySelectorAll('[fill], [stroke], [mask]').forEach(function (el) {
        ['fill', 'stroke', 'mask'].forEach(function (name) {
            var val = el.getAttribute(name);
            if (val && val.startsWith('url(#')) el.setAttribute(name, 'url(#' + prefix + val.slice(5));
        });
    });
}

// Исходники обложки и заметок состоят из одиночных сегментов M…C… или M…Q….
// В крайних точках касательная задаётся ближайшей управляющей точкой.
// Длина продолжения зависит от нормальной составляющей направления.
function extendPressCurve(path, box) {
    var d = path.getAttribute('d');
    var coords = d.match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi).map(Number);
    var last = coords.length - 2;
    function beyond(i, control) {
        var x = coords[i], y = coords[i + 1];
        var dx = x - coords[control], dy = y - coords[control + 1];
        var t = 0;
        if ((x === 0 && dx < 0) || (x === box.width && dx > 0)) {
            t = box.width * (4 / 148) / Math.abs(dx);
        }
        if ((y === 0 && dy < 0) || (y === box.height && dy > 0)) {
            t = Math.max(t, box.height * (4 / 210) / Math.abs(dy));
        }
        return t ? (x + t * dx) + ' ' + (y + t * dy) : '';
    }
    var start = beyond(0, 2);
    var end = beyond(last, last - 2);
    if (start) d = 'M' + start + ' L' + d.slice(1);
    if (end) d += ' L' + end;
    path.setAttribute('d', d);
}

function pressCover(frame, article) {
    var cover = article.querySelector('.front-cover-design');
    var background = pressArt(frame, cover.getAttribute('viewBox'));
    Array.from(cover.children).filter(function (el) { return el.localName === 'rect'; })
        .forEach(function (rect) { background.appendChild(rect); });
    // Отражаем только слой краски, чтобы сохранить все исходные оттенки обложки.
    ['left', 'right', 'top', 'bottom', 'top left', 'top right', 'bottom left', 'bottom right']
        .forEach(function (edges) {
            var tile = frame.ownerDocument.createElement('div');
            tile.className = 'press-tile ' + edges;
            tile.setAttribute('aria-hidden', 'true');
            var paint = background.cloneNode(true);
            paint.classList.add('press-cover-paint');
            tile.appendChild(paint);
            frame.insertBefore(tile, background);
        });
    // У каждой исходной кубической кривой своя конечная касательная.
    // Нижний конец четвёртой кривой пересекает также нижний обрез.
    var arcs = cover.querySelector('g[stroke-linecap]');
    arcs.querySelectorAll('path').forEach(function (path) {
        extendPressCurve(path, cover.viewBox.baseVal);
    });
    pressArt(frame, cover.getAttribute('viewBox')).appendChild(arcs);
}

function pressNotes(frame, article) {
    var notes = article.querySelector('.notes-layout');
    var arcs = notes.querySelector('.arc');
    arcs.querySelectorAll('path').forEach(function (path) {
        extendPressCurve(path, notes.viewBox.baseVal);
    });
    var svg = pressArt(frame, notes.getAttribute('viewBox'));
    svg.classList.add('press-notes-arcs');
    svg.appendChild(arcs);
}

function addPressLayers(frame, sheet, article) {
    var band = article.matches('.surgery, .diagnostic, .clinical, .ultrasound, .dicom, .future-models');
    var dark = article.classList.contains('dark');
    if (band) {
        frame.classList.add('press-band');
        if (article.matches('.clinical')) frame.classList.add('press-band-clinical');
        if (article.matches('.dicom, .future-models')) frame.classList.add('press-band-short');
    }
    if (dark || article.matches('.outer-cover')) frame.classList.add('press-dark');
    if (article.matches('.front-cover')) {
        pressCover(frame, article);
    } else if (article.matches('.notes-page')) {
        pressNotes(frame, article);
    } else if (!article.matches('.rear-cover')) {
        if (!dark) pressPattern(frame, 'light', article.id);
        if (dark || band) pressPattern(frame, 'dark', article.id);
    }
    if (article.querySelector('.int-folio')) {
        var bandFill = frame.ownerDocument.createElement('div');
        bandFill.className = 'press-footer-fill';
        bandFill.setAttribute('aria-hidden', 'true');
        frame.appendChild(bandFill);
    }
    var trim = frame.ownerDocument.createElement('div');
    trim.className = 'press-tile press-content';
    trim.appendChild(sheet);
    frame.appendChild(trim);
}
// Для постраничной печати сохраняем порядок в каталоге: за обложкой идёт
// синий лист «Медицинское оборудование и сервис» с внутренним номером 22.
function splitIntoPages(clone) {
    var container = clone.querySelector('.catalog-pages');
    var pages = container.querySelectorAll('.int-page');
    clone.classList.add('press-pages');
    var sheets = clone.ownerDocument.createDocumentFragment();
    pages.forEach(function (article) {
        var frame = clone.ownerDocument.createElement('div');
        frame.className = 'spread-frame single-frame';
        var sheet = clone.ownerDocument.createElement('section');
        sheet.className = 'int-spread single-spread';
        sheet.appendChild(article);
        addPressLayers(frame, sheet, article);
        sheets.appendChild(frame);
    });
    container.replaceChildren(sheets);
}
var printButton = book.querySelector('[data-int-open-print]');
var status = book.querySelector('.int-print-status');
var cssLink = document.getElementById('int-catalog-v3-css');

function timedResource(promise, label) {
    return new Promise(function (resolve, reject) {
        var timer = setTimeout(function () {
            reject(new Error('Время ожидания истекло — ' + label));
        }, 60000);
        promise.then(function () {
            clearTimeout(timer);
            resolve();
        }, function () {
            clearTimeout(timer);
            reject(new Error('Ошибка загрузки — ' + label));
        });
    });
}

function waitForImage(image) {
    var loaded = new Promise(function (resolve, reject) {
        function finish() {
            image.removeEventListener('load', finish);
            image.removeEventListener('error', finish);
            if (image.naturalWidth) resolve();
            else reject();
        }
        image.loading = 'eager';
        image.addEventListener('load', finish);
        image.addEventListener('error', finish);
        if (image.complete) finish();
    });
    return timedResource(loaded, image.currentSrc || image.src);
}

function openPrintDialog() {
    status.textContent = 'Каталог готов. Если окно печати не открылось автоматически, нажмите «Открыть окно печати».';
    try {
        window.print();
    } catch (error) {
        status.textContent = 'Браузер не открыл окно печати. Откройте эту страницу в обычной вкладке браузера и повторите печать.';
    }
}

async function preparePrint() {
    status.textContent = 'Подготавливаем каталог…';
    try {
        if (!cssLink.sheet || !getComputedStyle(book).getPropertyValue('--navy').trim()) throw new Error('Ошибка загрузки CSS — ' + cssLink.href);
        if (printMode === 'pages') splitIntoPages(book);
        var resources = Array.from(book.querySelectorAll('img'), waitForImage);
        if (printMode === 'spreads') {
            var styles = getComputedStyle(book);
            ['--pattern-light', '--pattern-dark'].forEach(function (name) {
                var value = styles.getPropertyValue(name).trim();
                var pattern = value.match(/^url\(["']?(.*?)["']?\)$/);
                if (!pattern) throw new Error('Не задан адрес фонового рисунка ' + name);
                var image = new Image();
                image.src = pattern[1];
                resources.push(waitForImage(image));
            });
        }
        var fonts = {400: 'Regular', 600: 'SemiBold', 700: 'Bold'};
        Object.keys(fonts).forEach(function (weight) {
            var address = new URL('fonts/OpenSans-' + fonts[weight] + '.ttf', cssLink.href);
            var loaded = document.fonts.load(weight + ' 16px INT-OpenSans').then(function (faces) {
                if (!faces.length) throw new Error('font');
            });
            resources.push(timedResource(loaded, address.href));
        });
        await Promise.all(resources);
    } catch (error) {
        status.textContent = 'Подготовка PDF прервана. ' + error.message;
        printButton.textContent = 'Повторить загрузку';
        printButton.disabled = false;
        printButton.addEventListener('click', function () { window.location.reload(); });
        return;
    }
    printButton.disabled = false;
    printButton.addEventListener('click', openPrintDialog);
    openPrintDialog();
}
preparePrint();
})();
