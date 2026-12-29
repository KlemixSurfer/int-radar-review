// The selected department and its map always use the same address.
(() => {
  const map = document.querySelector('[data-contact-map] .int-map');
  if (!map) return;
  const placeholder = map.querySelector('.map-choice');
  const selectPlace = () => {
    const repair = document.querySelector('#place-service').checked;
    const place = repair ? 'repair' : 'office';
    const old = map.querySelector('iframe');
    map.dataset.place = place;
    const enabled = typeof intCookies !== 'undefined' && intCookies.allows('maps');
    placeholder.hidden = enabled;
    if (!enabled) {
      old?.remove();
      return;
    }
    const frame = old || map.querySelector('template').content.querySelector('iframe').cloneNode();
    const url = new URL(frame.dataset.url);
    url.searchParams.set('um', 'constructor:' + map.dataset[place]);
    frame.title = 'Яндекс Карты. ' + (repair ? 'Сервисный центр ИНТ' : 'Офис ИНТ');
    if (frame.src !== url.href) frame.src = url.href;
    if (!old) map.append(frame);
  };
  document.querySelector('.contact-switch').addEventListener('change', selectPlace);
  document.addEventListener('int-cookies-change', selectPlace);
  window.addEventListener('pageshow', selectPlace);
  selectPlace();

  const copy = document.querySelector('[data-requisites]');
  if (!copy) return;
  copy.addEventListener('click', async () => {
    const details = document.querySelector('#requisites dl');
    const status = document.querySelector('#requisites [role="status"]');
    const lines = [...details.children].map(row => row.querySelector('dt').textContent+' — '+row.querySelector('dd').textContent);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      status.textContent = 'Реквизиты скопированы';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(details);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Реквизиты выделены. Скопируйте их вручную.';
    }
  });
})();
