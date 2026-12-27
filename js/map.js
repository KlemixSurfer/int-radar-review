// The selected department and its map always use the same address.
(() => {
  const map = document.querySelector('[data-contact-map] .int-map');
  if (!map) return;
  const frame = map.querySelector('iframe');
  const selectPlace = () => {
    const repair = document.querySelector('#place-service').checked;
    const place = repair ? 'repair' : 'office';
    if (map.dataset.place === place) return;
    const value = 'constructor:' + map.dataset[place];
    const url = new URL(frame.src);
    url.searchParams.set('um', value);
    map.dataset.place = place;
    frame.title = 'Яндекс Карты. ' + (repair ? 'Сервисный центр ИНТ' : 'Офис ИНТ');
    frame.src = url.href;
  };
  document.querySelector('.contact-switch').addEventListener('change', selectPlace);
  window.addEventListener('pageshow', selectPlace);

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
