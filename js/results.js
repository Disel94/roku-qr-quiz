const out = document.getElementById('out');

// Real version: results from the Google Sheet, kept in memory only, after the password is accepted.
let shared = [];
function allResults() { return LIVE ? shared : loadResults(); }

function percent(part, whole) { return whole ? Math.round(part / whole * 100) : 0; }

function countBy(list, key) {
  const m = new Map();
  list.forEach(r => m.set(key(r), (m.get(key(r)) || 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1]);
}

function tile(value, label) {
  return el('div', { className: 'tile' }, el('strong', { textContent: value }), el('span', { textContent: label }));
}

// rows: [label, barPercent, valueText]
function bars(title, note, rows) {
  return el('section', { className: 'card' },
    el('h2', { textContent: title }),
    el('p', { className: 'small', textContent: note }),
    ...rows.map(([label, width, value]) => {
      const fill = el('div', { className: 'bar-fill' });
      fill.style.width = width + '%';
      return el('div', { className: 'bar-row' },
        el('div', { className: 'bar-label' }, el('span', { textContent: label }), el('strong', { textContent: value })),
        el('div', { className: 'bar' }, fill));
    }));
}

function render() {
  const list = allResults();
  const samples = list.filter(r => r.sample).length;
  document.getElementById('sample-note').hidden = samples === 0;
  document.getElementById('sample-note').textContent =
    `Includes ${samples} made-up sample quizzes. Store names are real, but the people, results and comments are not.`;
  document.getElementById('unload').hidden = samples === 0;
  document.getElementById('load').hidden = LIVE || samples > 0;
  document.getElementById('clear').hidden = LIVE || list.length === 0;
  document.getElementById('export').hidden = list.length === 0;
  if (!list.length) {
    out.replaceChildren(el('p', { className: 'card', textContent: LIVE ? 'No quizzes yet.' : 'No results in this browser yet. Take the quiz, or load the sample data to see how this page will look.' }));
    return;
  }
  const perfect = list.filter(r => r.score === r.total).length;
  const winners = list.filter(r => r.code).sort((a, b) => b.date.localeCompare(a.date));
  const average = list.reduce((s, r) => s + r.score / r.total, 0) / list.length;
  const stores = countBy(list, r => r.store);
  const trainers = countBy(list, r => trainerName(r.trainer));

  const stats = new Map();
  list.forEach(r => r.answers.forEach(a => {
    const q = questionText(a);
    const s = stats.get(q) || { q, ok: 0, n: 0 };
    s.n++; if (a.ok) s.ok++;
    stats.set(q, s);
  }));
  const questions = [...stats.values()].sort((a, b) => a.ok / a.n - b.ok / b.n);

  const table = el('table', {},
    el('thead', {}, el('tr', {}, ...['Name', 'Store', 'Prize', 'Code'].map(h => el('th', { textContent: h })))),
    el('tbody', {}, ...winners.map(r => el('tr', {},
      el('td', {}, r.name, el('div', { className: 'small', textContent: formatDate(r.date) })),
      el('td', { textContent: r.store.replace('Currys ', '') }),
      el('td', { textContent: r.prize }),
      el('td', { className: 'mono', textContent: r.code })))));

  out.replaceChildren(
    el('div', { className: 'tiles' },
      tile(list.length, 'quizzes taken'),
      tile(new Set(list.map(r => (r.name + '|' + r.store).toLowerCase())).size, 'people (by name and store)'),
      tile(stores.length, 'stores'),
      tile(Math.round(average * 100) + '%', 'average score'),
      tile(perfect, 'all correct'),
      tile(winners.length, 'winners')),
    el('div', { className: 'cols' }, el('div', {},
    bars('By store', 'Number of quizzes', stores.map(([k, n]) => [k, n / stores[0][1] * 100, n])),
    bars('By trainer', 'Number of quizzes', trainers.map(([k, n]) => [k, n / trainers[0][1] * 100, n])),
    el('section', { className: 'card' },
      el('h2', { textContent: 'Winners' }),
      winners.length ? el('div', { className: 'scroll' }, table) : el('p', { textContent: 'No winners yet.' }))),
    el('div', {},
      feedbackSection(list),
      bars('Questions, hardest first', 'How many people got each one right', questions.map(s =>
        [s.q, percent(s.ok, s.n), `${percent(s.ok, s.n)}% (${s.ok}/${s.n})`])))));
}

// Results keep the question text, so they stay readable after the pool is replaced.
function questionText(a) {
  const q = QUESTIONS.find(x => x.id === a.id);
  return a.q || (q ? q.q : a.id);
}

const LATEST_COMMENTS = 3;

function feedbackSection(list) {
  const given = list.filter(r => r.feedback).sort((a, b) => b.date.localeCompare(a.date));
  const ratings = given.map(r => r.feedback.rating).filter(Boolean);
  const average = ratings.reduce((s, n) => s + n, 0) / ratings.length;
  const comments = (title, key) => {
    const found = given.filter(r => r.feedback[key]);
    const latest = found.slice(0, LATEST_COMMENTS);
    return [
      el('h3', { textContent: title }),
      el('p', { className: 'small', textContent: found.length > latest.length ? `Latest ${latest.length} of ${found.length}. The Excel file has them all.` : latest.length ? 'Latest first' : 'No comments yet.' }),
      ...latest.map(r => el('div', { className: 'comment' },
        el('p', { textContent: r.feedback[key] }),
        el('p', { className: 'small', textContent: `${r.store}, ${formatDate(r.date)}` })))
    ];
  };
  return el('section', { className: 'card', id: 'feedback' },
    el('h2', { textContent: 'Feedback' }),
    ratings.length
      ? el('p', { className: 'rating-average' }, el('strong', { textContent: average.toFixed(1) }), ` out of 5 for training (${ratings.length} ${ratings.length === 1 ? 'rating' : 'ratings'})`)
      : el('p', { textContent: 'No ratings yet.' }),
    ...comments('Training comments', 'training'),
    ...comments('Roku product comments', 'product'));
}

// One row per quiz, newest first.
function exportExcel() {
  const list = allResults().slice().sort((a, b) => b.date.localeCompare(a.date));
  const most = Math.max(...list.map(r => r.answers.length));
  const slots = Array.from({ length: most }, (_, i) => i);
  const headers = ['Date and time', 'Trainer', 'Store', 'First name', 'Score', 'Out of',
    ...slots.flatMap(i => [`Question ${i + 1}`, `Answer ${i + 1}`, `Result ${i + 1}`]),
    'Prize won', 'Win code', 'Training rating (1-5)', 'Training feedback', 'Roku product feedback', ...(LIVE ? [] : ['Sample data'])];
  const widths = [17, 14, 30, 14, 7, 7, ...slots.flatMap(() => [45, 40, 10]), 22, 14, 20, 45, 45, 12];
  const rows = list.map(r => {
    const f = r.feedback || {};
    return [new Date(r.date), trainerName(r.trainer), r.store, r.name, r.score, r.total,
      ...slots.flatMap(i => {
        const a = r.answers[i];
        if (!a) return ['', '', ''];
        return [questionText(a), a.given || 'Not recorded', a.ok ? 'Right' : 'Wrong'];
      }),
      r.code ? r.prize : 'None', r.code, f.rating, f.training, f.product, ...(LIVE ? [] : [r.sample ? 'Yes' : 'No'])];
  });
  const url = URL.createObjectURL(makeXlsx('Quiz results', headers, rows, widths));
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const link = el('a', { href: url, download: `${LIVE ? '' : 'DEMO-'}roku-quiz-results-${day}.xlsx` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const SAMPLE_TRAINING = [
  'Sample comment: more time to try the remote, please.',
  'Sample comment: clear and quick, good for a busy day.',
  'Sample comment: a one-page handout would help.',
  'Sample comment: show the mobile app on a big screen.',
  'Sample comment: could we do this before opening time?',
  'Sample comment: liked the quiz at the end.'
];
const SAMPLE_PRODUCT = [
  'Sample comment: customers often ask which apps are free.',
  'Sample comment: private listening is easy to demo.',
  'Sample comment: people ask if a stick works on an old TV.',
  'Sample comment: the home screen is simple to explain.',
  'Sample comment: customers ask about JVC and Sharp differences.',
  'Sample comment: a demo stick in store would help.'
];

function sampleFeedback() {
  if (Math.random() < 0.4) return null;
  const maybe = list => Math.random() < 0.4 ? list[Math.floor(Math.random() * list.length)] : '';
  return { rating: Math.random() < 0.7 ? 4 + Math.round(Math.random()) : 2 + Math.round(Math.random()), training: maybe(SAMPLE_TRAINING), product: maybe(SAMPLE_PRODUCT) };
}

function sampleData() {
  const list = [];
  const wins = PRIZES.filter(p => p.win);
  const stores = shuffle(STORES).slice(0, 12);
  for (let i = 0; i < 48; i++) {
    const answers = shuffle(QUESTIONS).slice(0, QUESTIONS_PER_QUIZ).map(q => {
      // Later questions in the list are made a bit harder so the chart has a shape.
      const chance = 0.96 - QUESTIONS.indexOf(q) * 0.03;
      const ok = Math.random() < chance;
      return { id: q.id, q: q.q, ok, given: q.options[ok ? 0 : 1 + Math.floor(Math.random() * 3)] };
    });
    const score = answers.filter(a => a.ok).length;
    const spun = score === answers.length;
    const won = spun && Math.random() < 0.5;
    list.push({
      id: 'sample-' + i, sample: true,
      date: new Date(Date.now() - Math.floor(Math.random() * 28) * 864e5).toISOString(),
      name: 'Sample ' + (i + 1),
      store: stores[Math.floor(Math.random() ** 1.5 * stores.length)],
      trainer: TRAINERS[Math.floor(Math.random() ** 1.4 * TRAINERS.length)].name,
      score, total: answers.length, answers,
      prize: won ? wins[Math.floor(Math.random() * wins.length)].full : spun ? 'Try again next time' : null,
      code: won ? makeCode() : null,
      feedback: sampleFeedback()
    });
  }
  return list;
}

document.getElementById('load').addEventListener('click', () => {
  saveResults(loadResults().filter(r => !r.sample).concat(sampleData()));
  render();
});
document.getElementById('unload').addEventListener('click', () => {
  saveResults(loadResults().filter(r => !r.sample));
  render();
});
document.getElementById('export-button').addEventListener('click', exportExcel);
document.getElementById('clear').addEventListener('click', () => {
  if (confirm('Delete all demo results saved in this browser?')) { saveResults([]); render(); }
});

const login = document.getElementById('login');
const password = document.getElementById('password');
const loginButton = document.getElementById('login-button');
const loginError = document.getElementById('login-error');
const refresh = document.getElementById('refresh');

// The password is checked by the Apps Script, which only then sends the results.
async function openResults(button) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = 'Loading…';
  loginError.hidden = true;
  try {
    shared = (await callBackend('results', { password: password.value })).results;
    login.hidden = true;
    refresh.hidden = false;
    render();
  } catch (e) {
    loginError.textContent = e.fromBackend ? e.message : 'Could not connect. Check the internet and try again.';
    loginError.hidden = false;
  }
  button.disabled = false;
  button.textContent = label;
}

if (LIVE) {
  login.hidden = false;
  document.getElementById('load').hidden = true;
  login.addEventListener('submit', e => { e.preventDefault(); openResults(loginButton); });
  refresh.addEventListener('click', () => openResults(refresh));
} else {
  render();
}