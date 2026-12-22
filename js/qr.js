const grid = document.getElementById('codes');
TRAINERS.forEach(t => {
  const url = new URL('./?t=' + encodeURIComponent(t.id), location.href).href;
  const qr = qrcode(0, 'M'); // 0 = pick the smallest size that fits
  qr.addData(url);
  qr.make();
  const img = el('img', { src: qr.createDataURL(8, 32), alt: 'QR code for ' + t.name, className: 'qr' });
  grid.append(el('section', { className: 'card center' },
    el('h2', { textContent: t.name }), img,
    el('p', {}, el('a', { href: url, textContent: url }))));
});
