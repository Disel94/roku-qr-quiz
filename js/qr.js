// One QR code and one link for everyone. It never changes.
const url = new URL('./', location.href).href;
const qr = qrcode(0, 'M'); // 0 = pick the smallest size that fits
qr.addData(url);
qr.make();
document.getElementById('codes').append(el('section', { className: 'card center' },
  el('img', { src: qr.createDataURL(12, 48), alt: 'QR code for the quiz', className: 'qr' }),
  el('p', {}, el('a', { href: url, textContent: url }))));