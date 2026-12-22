const app = document.getElementById('app');
const trainer = trainerFromLink();
const player = { name: '', store: '' };
let quiz = [];      // [{ question, options }]
let answers = [];   // chosen option text per question
let record = null;

function show(...nodes) {
  app.replaceChildren(...nodes);
  window.scrollTo(0, 0);
  const h = app.querySelector('h1, h2');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

function startScreen() {
  const name = el('input', { id: 'name', type: 'text', maxLength: 30, required: true, autocomplete: 'given-name', placeholder: 'First name only', value: player.name });
  const store = el('select', { id: 'store', required: true },
    el('option', { value: '', textContent: 'Choose your store' }),
    ...STORES.map(s => el('option', { value: s, textContent: s })));
  store.value = player.store;
  const form = el('form', { className: 'card' },
    el('label', { htmlFor: 'name', textContent: 'First name' }), name,
    el('label', { htmlFor: 'store', textContent: 'Your store' }), store,
    el('button', { type: 'submit', className: 'btn', textContent: 'Start quiz' }),
    el('p', { className: 'small', textContent: 'Privacy: we only ask for your first name and store. In this demo they stay in this browser and are not sent anywhere.' }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!name.value.trim()) { name.value = ''; name.reportValidity(); return; }
    player.name = name.value.trim();
    player.store = store.value;
    startQuiz();
  });
  show(
    el('h1', { textContent: 'Roku training quiz' }),
    el('p', { className: 'lead', textContent: '5 quick questions. Get them all right and spin the wheel for a prize.' }),
    form,
    el('p', { className: 'small center', textContent: trainer === 'none' ? 'No trainer link used' : 'Your trainer: ' + trainerName(trainer) }));
}

function startQuiz() {
  quiz = shuffle(QUESTIONS).slice(0, QUESTIONS_PER_QUIZ)
    .map(question => ({ question, options: shuffle(question.options) }));
  answers = [];
  record = null;
  questionScreen(0);
}

function questionScreen(i) {
  const { question, options } = quiz[i];
  const next = el('button', { type: 'submit', className: 'btn', disabled: true, textContent: i === quiz.length - 1 ? 'Finish' : 'Next' });
  const bar = el('div', { className: 'progress-fill' });
  bar.style.width = ((i + 1) / quiz.length * 100) + '%';
  const group = el('div', { className: 'options' }, ...options.map(text => {
    const radio = el('input', { type: 'radio', name: 'answer', value: text });
    radio.addEventListener('change', () => { next.disabled = false; });
    return el('label', { className: 'option' }, radio, el('span', { textContent: text }));
  }));
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', 'question');
  const form = el('form', {}, group, next);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const picked = form.querySelector('input:checked');
    if (!picked) return;
    answers[i] = picked.value;
    if (i + 1 < quiz.length) questionScreen(i + 1); else finish();
  });
  show(
    el('p', { className: 'small', textContent: `Question ${i + 1} of ${quiz.length}` }),
    el('div', { className: 'progress' }, bar),
    el('h2', { id: 'question', className: 'question', textContent: question.q }),
    form);
}

function finish() {
  const marked = quiz.map((item, i) => ({ id: item.question.id, ok: answers[i] === item.question.options[0] }));
  const score = marked.filter(m => m.ok).length;
  record = {
    id: Date.now() + '-' + makeCode(), date: new Date().toISOString(),
    name: player.name, store: player.store, trainer, score, total: quiz.length,
    answers: marked, prize: null, code: null
  };
  storeRecord();
  if (score === quiz.length) drawScreen(); else reviewScreen(score);
}

function storeRecord() {
  const list = loadResults().filter(r => r.id !== record.id);
  list.push(record);
  document.getElementById('storage-warning').hidden = saveResults(list);
}

function againButton() {
  const b = el('button', { type: 'button', className: 'btn secondary', textContent: 'Play again (demo)' });
  b.addEventListener('click', startScreen);
  return b;
}

function reviewScreen(score) {
  show(
    el('h1', { textContent: `Thank you, ${player.name}!` }),
    el('p', { className: 'lead', textContent: `You got ${score} out of ${quiz.length}. The prize draw needs all ${quiz.length} right. Here are the correct answers:` }),
    ...quiz.map((item, i) => {
      const right = item.question.options[0];
      const ok = answers[i] === right;
      const card = el('div', { className: 'card review ' + (ok ? 'ok' : 'no') },
        el('strong', { textContent: item.question.q }));
      if (!ok) card.append(el('p', { textContent: '✗ You chose: ' + answers[i] }));
      card.append(el('p', { className: 'right', textContent: '✓ ' + (ok ? 'Correct: ' : 'Correct answer: ') + right }));
      return card;
    }),
    againButton());
}

function buildWheel() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-100 -100 200 200');
  svg.setAttribute('class', 'wheel');
  svg.setAttribute('aria-hidden', 'true');
  const step = 360 / PRIZES.length;
  const point = deg => {
    const r = (deg - 90) * Math.PI / 180;
    return `${(98 * Math.cos(r)).toFixed(2)} ${(98 * Math.sin(r)).toFixed(2)}`;
  };
  PRIZES.forEach((p, i) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M0 0 L${point(i * step)} A98 98 0 0 1 ${point((i + 1) * step)} Z`);
    path.setAttribute('fill', p.win ? '#6c3c97' : '#ffffff');
    path.setAttribute('stroke', '#111');
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('transform', `rotate(${(i + 0.5) * step - 90}) translate(57 0)`);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'middle');
    text.setAttribute('font-size', '9.5');
    text.setAttribute('font-weight', '700');
    text.setAttribute('fill', p.win ? '#ffffff' : '#111');
    text.textContent = p.label;
    svg.append(path, text);
  });
  return svg;
}

function drawScreen() {
  const wheel = buildWheel();
  const spin = el('button', { type: 'button', className: 'btn', textContent: 'Spin the wheel' });
  const result = el('div', {});
  result.setAttribute('aria-live', 'polite');
  spin.addEventListener('click', () => {
    spin.disabled = true;
    spin.textContent = 'Good luck…';
    const index = Math.floor(Math.random() * PRIZES.length);
    const prize = PRIZES[index];
    record.prize = prize.full;
    record.code = prize.win ? makeCode() : null;
    storeRecord();
    const step = 360 / PRIZES.length;
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
    wheel.style.transition = fast ? 'none' : 'transform 4s cubic-bezier(.15,.8,.2,1)';
    wheel.style.transform = `rotate(${(fast ? 0 : 6) * 360 - (index + 0.5) * step}deg)`;
    setTimeout(() => {
      spin.remove();
      result.append(prize.win ? winCard(prize) : loseCard());
      result.scrollIntoView({ behavior: fast ? 'auto' : 'smooth', block: 'nearest' });
    }, fast ? 100 : 4200);
  });
  show(
    el('h1', { textContent: `All correct, ${player.name}!` }),
    el('p', { className: 'lead', textContent: 'You are in the instant prize draw. Give it a spin.' }),
    el('div', { className: 'wheel-wrap' }, el('div', { className: 'pointer' }), wheel),
    spin, result);
}

function winCard(prize) {
  return el('div', { className: 'card win' },
    el('h2', { textContent: '🎉 You won!' }),
    el('p', { className: 'prize', textContent: prize.full }),
    el('p', { className: 'code', textContent: record.code }),
    el('p', { textContent: `${player.name}, ${player.store}` }),
    el('p', { textContent: formatDate(record.date) }),
    el('p', { className: 'small', textContent: 'Show this screen to your trainer. DEMO only: this is not a real prize.' }),
    againButton());
}

function loseCard() {
  return el('div', { className: 'card win' },
    el('h2', { textContent: 'Try again next time' }),
    el('p', { textContent: 'No prize this time, but a perfect score. Thank you for taking part!' }),
    againButton());
}

startScreen();
