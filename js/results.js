const out = document.getElementById('out');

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
  const list = loadResults();
  const samples = list.filter(r => r.sample).length;
  document.getElementById('sample-note').hidden = samples === 0;
  document.getElementById('sample-note').textContent =
    `Includes ${samples} made-up sample quizzes. Store names are real, but the people and results are not.`;
  document.getElementById('unload').hidden = samples === 0;
  document.getElementById('load').hidden = samples > 0;
  document.getElementById('clear').hidden = list.length === 0;
  if (!list.length) {
    out.replaceChildren(el('p', { className: 'card', textContent: 'No results in this browser yet. Take the quiz, or load the sample data to see how this page will look.' }));
    return;
  }
  const perfect = list.filter(r => r.score === r.total).length;
  const winners = list.filter(r => r.code).sort((a, b) => b.date.localeCompare(a.date));
  const average = list.reduce((s, r) => s + r.score / r.total, 0) / list.length;
  const stores = countBy(list, r => r.store);
  const trainers = countBy(list, r => trainerName(r.trainer));

  const stats = new Map();
  list.forEach(r => r.answers.forEach(a => {
    const s = stats.get(a.id) || { ok: 0, n: 0 };
    s.n++; if (a.ok) s.ok++;
    stats.set(a.id, s);
  }));
  const questions = QUESTIONS.filter(q => stats.has(q.id))
    .map(q => ({ q: q.q, ...stats.get(q.id) }))
    .sort((a, b) => a.ok / a.n - b.ok / b.n);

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
      tile(stores.length, 'stores'),
      tile(Math.round(average * 100) + '%', 'average score'),
      tile(perfect, 'all correct'),
      tile(winners.length, 'winners')),
    bars('By store', 'Number of quizzes', stores.map(([k, n]) => [k, n / stores[0][1] * 100, n])),
    bars('By trainer', 'Number of quizzes', trainers.map(([k, n]) => [k, n / trainers[0][1] * 100, n])),
    bars('Questions, hardest first', 'How many people got each one right', questions.map(s =>
      [s.q, percent(s.ok, s.n), `${percent(s.ok, s.n)}% (${s.ok}/${s.n})`])),
    el('section', { className: 'card' },
      el('h2', { textContent: 'Winners' }),
      winners.length ? el('div', { className: 'scroll' }, table) : el('p', { textContent: 'No winners yet.' })));
}

function sampleData() {
  const list = [];
  const wins = PRIZES.filter(p => p.win);
  const stores = shuffle(STORES).slice(0, 12);
  for (let i = 0; i < 48; i++) {
    const answers = shuffle(QUESTIONS).slice(0, QUESTIONS_PER_QUIZ).map(q => {
      // Later questions in the list are made a bit harder so the chart has a shape.
      const chance = 0.96 - QUESTIONS.indexOf(q) * 0.03;
      return { id: q.id, ok: Math.random() < chance };
    });
    const score = answers.filter(a => a.ok).length;
    const spun = score === answers.length;
    const won = spun && Math.random() < 0.5;
    list.push({
      id: 'sample-' + i, sample: true,
      date: new Date(Date.now() - Math.floor(Math.random() * 28) * 864e5).toISOString(),
      name: 'Sample ' + (i + 1),
      store: stores[Math.floor(Math.random() ** 1.5 * stores.length)],
      trainer: TRAINERS[Math.floor(Math.random() ** 1.4 * TRAINERS.length)].id,
      score, total: answers.length, answers,
      prize: won ? wins[Math.floor(Math.random() * wins.length)].full : spun ? 'Try again next time' : null,
      code: won ? makeCode() : null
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
document.getElementById('clear').addEventListener('click', () => {
  if (confirm('Delete all demo results saved in this browser?')) { saveResults([]); render(); }
});
render();
