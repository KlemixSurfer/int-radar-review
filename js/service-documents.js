// The thumbnails are illustrative. Leave text, links and other images alone.
for (const thumbnail of document.querySelectorAll('#certificates .scan-print')) {
  for (const type of ['contextmenu','dragstart']) {
    thumbnail.addEventListener(type,event=>event.preventDefault());
  }
}
