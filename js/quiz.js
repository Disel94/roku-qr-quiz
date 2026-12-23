const app = document.getElementById('app');
const player = { name: '', store: '', trainer: trainerFromLink() };
let quiz = [];      // [{ question, options }]
let answers = [];   // chosen option text per question
let record = null;

function show(...nodes) {
  app.replaceChildren(...nodes);
  window.scrollTo(0, 0);
  const h = app.querySelector('h1, h2');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

// Lower case, no punctuation, so "kings lynn" and "stratford upon avon" both match.
function searchText(s) {
  return s.toLowerCase().replace(/['’.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
}

function findStores(typed) {
  const words = searchText(typed).split(' ').filter(Boolean);
  return STORES.filter(s => {
    const parts = searchText(s).split(' ');
    return words.every(w => parts.some(p => p.startsWith(w)));
  });
}

// Type-to-filter store list. choose() returns the picked store, or '' after showing what is wrong.
function storePicker(initial) {
  let matches = [];
  let active = -1;
  const hint = `${STORES.length} stores. Type to search, then tap yours.`;
  const input = el('input', { id: 'store', type: 'text', required: true, autocomplete: 'off', spellcheck: false, placeholder: 'Type your town or store', value: initial });
  const list = el('div', { id: 'store-list', className: 'store-list', hidden: true });
  const status = el('p', { className: 'small store-status', textContent: hint });
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', 'store-list');
  input.setAttribute('aria-expanded', 'false');
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Stores');
  status.setAttribute('role', 'status');

  function close() {
    list.hidden = true;
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    status.textContent = hint;
  }
  function pick(store) {
    input.value = store;
    input.setCustomValidity('');
    close();
  }
  function open() {
    // A store that is already picked shows the full list again, so it is easy to change.
    matches = STORES.includes(input.value) ? STORES : findStores(input.value);
    active = -1;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...matches.map((s, i) => {
      const o = el('div', { id: 'store-' + i, className: 'store-option', textContent: s });
      o.setAttribute('role', 'option');
      o.setAttribute('aria-selected', 'false');
      o.addEventListener('click', () => pick(s));
      return o;
    }));
    list.hidden = matches.length === 0;
    list.scrollTop = 0;
    input.setAttribute('aria-expanded', String(!list.hidden));
    status.textContent = matches.length ? `${matches.length} ${matches.length === 1 ? 'store' : 'stores'}` : 'No store found. Check the spelling or try the town name.';
  }
  function move(step) {
    if (list.hidden) open();
    if (!matches.length) return;
    if (active >= 0) list.children[active].setAttribute('aria-selected', 'false');
    active = active < 0 && step < 0 ? matches.length - 1 : (active + step + matches.length) % matches.length;
    const o = list.children[active];
    o.setAttribute('aria-selected', 'true');
    o.scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', o.id);
  }
  input.addEventListener('focus', () => {
    input.select();
    open();
    // On phones, move the box up so the list is not behind the keyboard.
    if (matchMedia('(pointer: coarse)').matches) setTimeout(() => input.scrollIntoView({ block: 'start', behavior: 'smooth' }), 300);
  });
  input.addEventListener('click', () => { if (list.hidden) open(); });
  input.addEventListener('input', () => { input.setCustomValidity(''); open(); });
  input.addEventListener('blur', close);
  // Keep focus in the box while tapping or scrolling the list.
  list.addEventListener('mousedown', e => e.preventDefault());
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') close();
    else if (e.key === 'Enter' && !list.hidden) {
      e.preventDefault();
      if (active >= 0) pick(matches[active]);
      else if (matches.length === 1) pick(matches[0]);
    }
  });
  return {
    node: el('div', { className: 'store-picker' }, input, status, list),
    choose() {
      const typed = searchText(input.value);
      const store = STORES.find(s => searchText(s) === typed || searchText(s) === 'currys ' + typed);
      if (store) { pick(store); return store; }
      input.setCustomValidity('Please pick your store from the list.');
      input.reportValidity();
      return '';
    }
  };
}
function startScreen() {
  const name = el('input', { id: 'name', type: 'text', maxLength: 30, required: true, autocomplete: 'given-name', placeholder: 'First name only', value: player.name });
  const picker = storePicker(player.store);
  const trainer = el('select', { id: 'trainer', required: true },
    el('option', { value: '', textContent: 'Choose your trainer' }),
    ...TRAINERS.map(t => el('option', { value: t.name, textContent: t.name })));
  trainer.value = player.trainer;
  const form = el('form', { className: 'card' },
    el('label', { htmlFor: 'name', textContent: 'First name' }), name,
    el('label', { htmlFor: 'store', textContent: 'Your store' }), picker.node,
    el('label', { htmlFor: 'trainer', textContent: 'Who trained you today?' }), trainer,
    el('button', { type: 'submit', className: 'btn', textContent: 'Start quiz' }),
    el('p', { className: 'small', textContent: LIVE
      ? 'Privacy: we save your first name, store, trainer, answers and optional feedback so Channel Assist can see how the training is going.'
      : 'Privacy: we only ask for your first name, store and trainer, plus optional feedback. In this demo it all stays in this browser and is not sent anywhere.' }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!name.value.trim()) { name.value = ''; name.reportValidity(); return; }
    player.name = name.value.trim();
    const store = picker.choose();
    if (!store) return;
    player.store = store;
    player.trainer = trainer.value;
    startQuiz();
  });
  show(
    el('h1', { textContent: 'Roku training quiz' }),
    el('p', { className: 'lead', textContent: `${QUESTIONS_PER_QUIZ} quick questions. Get them all right and spin the wheel for a prize.` }),
    form);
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
  const marked = quiz.map((item, i) => ({ id: item.question.id, q: item.question.q, given: answers[i], ok: answers[i] === item.question.options[0] }));
  const score = marked.filter(m => m.ok).length;
  record = {
    id: newId(), date: new Date().toISOString(),
    name: player.name, store: player.store, trainer: player.trainer, score, total: quiz.length,
    answers: marked, prize: null, code: null, feedback: null
  };
  storeRecord();
  feedbackScreen();
}

function showResult() {
  if (record.score === record.total) drawScreen(); else reviewScreen(record.score);
}

// Comes before the result, so everyone sees the same screen whatever their score.
function feedbackScreen() {
  const box = (id, label, hint) => [
    el('label', { htmlFor: id, className: 'field', textContent: label }),
    el('textarea', { id, rows: 3, maxLength: 300, placeholder: hint })
  ];
  const rating = el('fieldset', { className: 'rating' },
    el('legend', { className: 'field', textContent: 'How useful was today\'s training?' }),
    el('div', { className: 'rating-row' }, ...[1, 2, 3, 4, 5].map(n =>
      el('label', {}, el('input', { type: 'radio', name: 'rating', value: n }), el('span', { textContent: n })))),
    el('div', { className: 'rating-ends small' }, el('span', { textContent: '1 = not useful' }), el('span', { textContent: '5 = very useful' })));
  const skip = el('button', { type: 'button', className: 'btn secondary', textContent: 'Skip' });
  skip.addEventListener('click', showResult);
  const form = el('form', { className: 'card' },
    rating,
    ...box('fb-training', 'Anything we could do better in the training?', 'Optional'),
    ...box('fb-product', 'Any feedback on Roku products?', 'Optional: what customers ask about, what works well or not'),
    el('p', { className: 'small', textContent: 'Please do not enter customer details.' }),
    el('button', { type: 'submit', className: 'btn', textContent: 'Send and see my result' }),
    skip);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const picked = form.querySelector('input:checked');
    const feedback = {
      rating: picked ? Number(picked.value) : null,
      training: form.querySelector('#fb-training').value.trim(),
      product: form.querySelector('#fb-product').value.trim()
    };
    if (feedback.rating || feedback.training || feedback.product) {
      record.feedback = feedback;
      storeRecord();
    }
    showResult();
  });
  show(
    el('h1', { textContent: 'Quiz finished!' }),
    el('p', { className: 'lead', textContent: 'Your result is next. Would you like to leave feedback first? It is optional and does not affect your score or the prize draw.' }),
    form);
}

// Demo: keep the result in this browser. Real version: send it to the Google Sheet.
function storeRecord() {
  if (LIVE) { saveOutbox(loadOutbox().filter(r => r.id !== record.id).concat(record)); sendOutbox(); return; }
  const list = loadResults().filter(r => r.id !== record.id);
  list.push(record);
  document.getElementById('storage-warning').hidden = saveResults(list);
}

// Outbox: results that have not reached the Google Sheet yet. They wait on this phone
// and are sent again every 15 seconds, when the signal returns, or at the next visit.
const OUTBOX_KEY = 'roku-qr-quiz-outbox';
let outboxInMemory = [];
let sending = false;

function loadOutbox() {
  try { return JSON.parse(localStorage.getItem(OUTBOX_KEY)) || []; } catch (e) { return outboxInMemory; }
}

function saveOutbox(list) {
  outboxInMemory = list;
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(list)); } catch (e) { /* blocked: memory only */ }
}

// Keeps the entry if it changed (feedback added) while it was being sent.
function removeFromOutbox(sent) {
  saveOutbox(loadOutbox().filter(r => JSON.stringify(r) !== sent));
}

async function sendOutbox() {
  if (sending) return;
  sending = true;
  let failed = false;
  while (loadOutbox().length && !failed) {
    const sent = JSON.stringify(loadOutbox()[0]);
    try {
      await callBackend('save', { quiz: JSON.parse(sent) });
      removeFromOutbox(sent);
    } catch (e) {
      if (e.invalid) removeFromOutbox(sent); else failed = true;
    }
  }
  sending = false;
  document.getElementById('send-warning').hidden = !failed;
  if (failed) setTimeout(sendOutbox, 15000);
}

if (LIVE) {
  addEventListener('online', sendOutbox);
  sendOutbox();
}
function againButton() {
  const b = el('button', { type: 'button', className: 'btn secondary', textContent: 'Play again' });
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

// segments: [{ label, win }], clockwise from the top
function buildWheel(segments) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-100 -100 200 200');
  svg.setAttribute('class', 'wheel');
  svg.setAttribute('aria-hidden', 'true');
  const step = 360 / segments.length;
  const point = deg => {
    const r = (deg - 90) * Math.PI / 180;
    return `${(98 * Math.cos(r)).toFixed(2)} ${(98 * Math.sin(r)).toFixed(2)}`;
  };
  segments.forEach((p, i) => {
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

// Both draws return { segments, index, win, prize, code }.
function demoDraw() {
  const index = Math.floor(Math.random() * PRIZES.length);
  const { win, full } = PRIZES[index];
  return { segments: PRIZES, index, win, prize: full, code: win ? makeCode() : null };
}

// The Apps Script decides and takes the prize from stock. The wheel only shows the outcome.
async function liveDraw() {
  const sent = JSON.stringify(record);
  const { draw } = await callBackend('draw', { quiz: record });
  removeFromOutbox(sent);
  const names = [...new Set(draw.win ? [draw.prize, ...draw.prizes] : draw.prizes)].slice(0, 4);
  const short = s => s.length > 15 ? s.slice(0, 14) + '…' : s;
  let segments = (names.length ? names : ['?']).flatMap(n => [{ label: short(n), win: n !== '?' }, { label: 'Try again', win: false }]);
  while (segments.length < 6) segments = segments.concat(segments);
  return { segments, index: draw.win ? 0 : 1, win: draw.win, prize: draw.prize, code: draw.code };
}

function drawScreen() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mystery = [1, 2, 3].flatMap(() => [{ label: '?', win: true }, { label: '?', win: false }]);
  let wheel = buildWheel(LIVE ? mystery : PRIZES);
  const spin = el('button', { type: 'button', className: 'btn', textContent: 'Spin the wheel' });
  const problem = el('p', { className: 'notice', hidden: true, textContent: 'No connection to the prize draw. Check the internet on this phone, then tap again. Your perfect score is safe.' });
  problem.setAttribute('role', 'alert');
  const result = el('div', {});
  result.setAttribute('aria-live', 'polite');
  spin.addEventListener('click', async () => {
    spin.disabled = true;
    spin.textContent = 'Good luck…';
    problem.hidden = true;
    let draw;
    if (LIVE) {
      if (!calm) wheel.classList.add('waiting');
      try { draw = await liveDraw(); } catch (e) {
        wheel.classList.remove('waiting');
        problem.hidden = false;
        spin.disabled = false;
        spin.textContent = 'Spin again';
        return;
      }
      const ready = buildWheel(draw.segments);
      wheel.replaceWith(ready);
      wheel = ready;
      wheel.getBoundingClientRect(); // lets the browser draw it once, so the turn is animated
    } else {
      draw = demoDraw();
      record.prize = draw.prize;
      record.code = draw.code;
      storeRecord();
    }
    const step = 360 / draw.segments.length;
    wheel.style.transition = calm ? 'none' : 'transform 4s cubic-bezier(.15,.8,.2,1)';
    wheel.style.transform = `rotate(${(calm ? 0 : 6) * 360 - (draw.index + 0.5) * step}deg)`;
    setTimeout(() => {
      spin.remove();
      result.append(draw.win ? winCard(draw) : loseCard());
      result.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
    }, calm ? 100 : 4200);
  });
  show(
    el('h1', { textContent: `All correct, ${player.name}!` }),
    el('p', { className: 'lead', textContent: 'You are in the instant prize draw. Give it a spin.' }),
    el('div', { className: 'wheel-wrap' }, el('div', { className: 'pointer' }), wheel),
    problem, spin, result);
}

function winCard(draw) {
  return el('div', { className: 'card win' },
    el('h2', { textContent: '🎉 You won!' }),
    el('p', { className: 'prize', textContent: draw.prize }),
    el('p', { className: 'code', textContent: draw.code }),
    el('p', { textContent: `${player.name}, ${player.store}` }),
    el('p', { textContent: formatDateTime(new Date().toISOString()) }),
    el('p', { textContent: 'Show this screen to your trainer now.' }),
    el('p', { className: 'small demo-only', textContent: 'DEMO only: this is not a real prize.' }),
    againButton());
}

function loseCard() {
  return el('div', { className: 'card win' },
    el('h2', { textContent: 'No prize this time' }),
    el('p', { textContent: 'But a perfect score! You can play again and have another go.' }),
    againButton());
}

startScreen();