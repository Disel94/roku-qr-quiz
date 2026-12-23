/**
 * Roku training quiz: shared results, prize draw and results password.
 * Paste this whole file into the Google Sheet's Apps Script editor. See SETUP.md.
 *
 * @OnlyCurrentDoc
 */

const MAX_QUESTIONS = 5;
const MIN_PASSWORD = 8;
const PASSWORD_LABEL = 'Results password';
const CHANCE_LABEL = 'Win chance (%)';

const RESULT_HEADERS = ['ID', 'Date and time', 'Trainer', 'Store', 'First name', 'Score', 'Out of']
  .concat(...Array.from({ length: MAX_QUESTIONS }, (_, i) => [`Question ${i + 1}`, `Answer ${i + 1}`, `Result ${i + 1}`]))
  .concat(['Draw', 'Prize won', 'Win code', 'Training rating (1-5)', 'Training feedback', 'Roku product feedback']);
const COL = Object.fromEntries(RESULT_HEADERS.map((h, i) => [h, i]));

/** Run this once from the editor. It creates the three tabs. Running it again changes nothing. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book.getSheetByName('Settings')) {
    const s = book.insertSheet('Settings');
    s.getRange('B:B').setNumberFormat('@');
    s.getRange(1, 1, 3, 3).setValues([
      ['Setting', 'Value', 'Note'],
      [PASSWORD_LABEL, Utilities.getUuid().replace(/-/g, '').slice(0, 12), `For the results page. At least ${MIN_PASSWORD} characters. Change it here at any time.`],
      [CHANCE_LABEL, '50', 'Chance to win after a perfect score. 100 = always wins while prizes are left.']
    ]);
    s.setFrozenRows(1);
  }
  if (!book.getSheetByName('Prizes')) {
    const s = book.insertSheet('Prizes');
    s.getRange(1, 1, 4, 2).setValues([
      ['Prize', 'Quantity left'],
      ['Example prize 1 (change me)', 0],
      ['Example prize 2 (change me)', 0],
      ['Example prize 3 (change me)', 0]
    ]);
    s.setFrozenRows(1);
  }
  if (!book.getSheetByName('Results')) {
    const s = book.insertSheet('Results');
    s.getRange(1, 1, 1, RESULT_HEADERS.length).setValues([RESULT_HEADERS]);
    s.setFrozenRows(1);
  }
}

/** Opening the web app link in a browser shows this. It gives no data away. */
function doGet() {
  return reply({ ok: true, message: 'The Roku quiz backend is running.' });
}

function doPost(e) {
  try {
    const request = JSON.parse(e.postData.contents);
    if (request.action === 'save') return reply(withLock(() => { saveQuiz(cleanQuiz(request.quiz)); return { ok: true }; }));
    if (request.action === 'draw') return reply(withLock(() => drawPrize(cleanQuiz(request.quiz))));
    if (request.action === 'results') return reply(readResults(request.password));
    return reply({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, invalid: err.name === 'InvalidQuiz', error: err.name === 'InvalidQuiz' ? err.message : 'Something went wrong. Please try again.' });
  }
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

/** One request at a time, so two phones can never take the last prize together. */
function withLock(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const result = work();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

function sheet(name) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!s) throw new Error(`The "${name}" tab is missing. Run setup.`);
  return s;
}

function setting(label) {
  const row = sheet('Settings').getDataRange().getValues().find(r => String(r[0]).trim() === label);
  return row ? String(row[1]).trim() : '';
}

// ---------- Saving a quiz ----------

function invalid(message) {
  const err = new Error(message);
  err.name = 'InvalidQuiz';
  return err;
}

function text(value, max) {
  return String(value === null || value === undefined ? '' : value).trim().slice(0, max);
}

/** Keeps only the fields we expect. The score is counted here, not taken from the phone. */
function cleanQuiz(q) {
  if (!q || !/^[a-z0-9-]{16,40}$/i.test(String(q.id))) throw invalid('Quiz ID is missing.');
  if (!Array.isArray(q.answers) || q.answers.length < 1 || q.answers.length > MAX_QUESTIONS) throw invalid('Wrong number of answers.');
  const name = text(q.name, 30);
  const store = text(q.store, 80);
  const trainer = text(q.trainer, 60);
  if (!name || !store || !trainer) throw invalid('Name, store or trainer is missing.');
  const answers = q.answers.map(a => ({ q: text(a && a.q, 300), given: text(a && a.given, 300), ok: !!a && a.ok === true }));
  // A quiz saved later (no signal in store) keeps its own time, if that is believable.
  const now = Date.now();
  const sent = Date.parse(q.date);
  const f = q.feedback;
  const rating = f ? Math.round(Number(f.rating)) : 0;
  return {
    id: String(q.id), name, store, trainer, answers,
    score: answers.filter(a => a.ok).length,
    date: new Date(sent > now - 7 * 864e5 && sent <= now ? sent : now),
    feedback: f ? { rating: rating >= 1 && rating <= 5 ? rating : '', training: text(f.training, 300), product: text(f.product, 300) } : null
  };
}

/** The leading ' makes the Sheet keep the text as typed, never as a formula or a date. */
function cell(value) {
  return value === '' ? '' : "'" + value;
}

function findRow(s, id) {
  const last = s.getLastRow();
  if (last < 2) return 0;
  const i = s.getRange(2, 1, last - 1, 1).getValues().findIndex(r => String(r[0]) === id);
  return i < 0 ? 0 : i + 2;
}

/** Adds the quiz, or only its feedback when the quiz is already there. Returns the row number. */
function saveQuiz(quiz) {
  const s = sheet('Results');
  let row = findRow(s, quiz.id);
  if (!row) {
    const values = RESULT_HEADERS.map(() => '');
    values[COL['ID']] = cell(quiz.id);
    values[COL['Date and time']] = quiz.date;
    values[COL['Trainer']] = cell(quiz.trainer);
    values[COL['Store']] = cell(quiz.store);
    values[COL['First name']] = cell(quiz.name);
    values[COL['Score']] = quiz.score;
    values[COL['Out of']] = quiz.answers.length;
    quiz.answers.forEach((a, i) => {
      values[COL[`Question ${i + 1}`]] = cell(a.q);
      values[COL[`Answer ${i + 1}`]] = cell(a.given);
      values[COL[`Result ${i + 1}`]] = a.ok ? 'Right' : 'Wrong';
    });
    row = s.getLastRow() + 1;
    if (row > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 500);
    s.getRange(row, 1, 1, values.length).setValues([values]);
  }
  if (quiz.feedback) {
    s.getRange(row, COL['Training rating (1-5)'] + 1, 1, 3)
      .setValues([[quiz.feedback.rating, cell(quiz.feedback.training), cell(quiz.feedback.product)]]);
  }
  return row;
}

// ---------- Prize draw ----------

/** One draw per finished quiz. Asking again (bad signal, double tap) returns the same result. */
function drawPrize(quiz) {
  const s = sheet('Results');
  const row = saveQuiz(quiz);
  const saved = s.getRange(row, 1, 1, RESULT_HEADERS.length).getValues()[0];
  const prizeSheet = sheet('Prizes');
  const prizes = prizeSheet.getDataRange().getValues()
    .map((r, i) => ({ name: String(r[0]).trim(), left: Math.floor(Number(r[1])) || 0, row: i + 1 }))
    .slice(1)
    .filter(p => p.name && p.left > 0);
  const names = prizes.map(p => p.name);

  if (saved[COL['Draw']]) {
    return { ok: true, draw: { win: saved[COL['Draw']] === 'Won', prize: String(saved[COL['Prize won']]), code: String(saved[COL['Win code']]), prizes: names } };
  }
  if (Number(saved[COL['Score']]) !== Number(saved[COL['Out of']])) throw invalid('The prize draw needs all answers right.');

  const chance = parseFloat(setting(CHANCE_LABEL)) || 0;
  let won = null;
  if (prizes.length && Math.random() * 100 < chance) {
    // A prize with more left is more likely to come up.
    let ticket = Math.random() * prizes.reduce((sum, p) => sum + p.left, 0);
    won = prizes.find(p => (ticket -= p.left) < 0) || prizes[prizes.length - 1];
    prizeSheet.getRange(won.row, 2).setValue(won.left - 1);
  }
  const code = won ? 'WIN-' + Utilities.getUuid().slice(0, 6).toUpperCase() : '';
  s.getRange(row, COL['Draw'] + 1, 1, 3).setValues([[won ? 'Won' : 'No prize', won ? cell(won.name) : '', cell(code)]]);
  return { ok: true, draw: { win: !!won, prize: won ? won.name : '', code, prizes: names } };
}

// ---------- Results page ----------

function readResults(password) {
  const cache = CacheService.getScriptCache();
  const wrong = Number(cache.get('wrong-passwords')) || 0;
  if (wrong >= 50) return { ok: false, error: 'Too many wrong passwords. Please wait 10 minutes.' };
  const right = setting(PASSWORD_LABEL);
  if (right.length < MIN_PASSWORD) return { ok: false, error: `The password in the Settings tab must have at least ${MIN_PASSWORD} characters.` };
  if (text(password, 200) !== right) {
    cache.put('wrong-passwords', String(wrong + 1), 600);
    return { ok: false, error: 'Wrong password.' };
  }
  const rows = sheet('Results').getDataRange().getValues().slice(1).filter(r => r[COL['ID']]);
  return {
    ok: true,
    results: rows.map(r => {
      const answers = [];
      for (let i = 1; i <= MAX_QUESTIONS; i++) {
        if (r[COL[`Question ${i}`]]) answers.push({ q: String(r[COL[`Question ${i}`]]), given: String(r[COL[`Answer ${i}`]]), ok: r[COL[`Result ${i}`]] === 'Right' });
      }
      const rating = Number(r[COL['Training rating (1-5)']]) || null;
      const training = String(r[COL['Training feedback']]);
      const product = String(r[COL['Roku product feedback']]);
      return {
        id: String(r[COL['ID']]), date: new Date(r[COL['Date and time']]).toISOString(),
        trainer: String(r[COL['Trainer']]), store: String(r[COL['Store']]), name: String(r[COL['First name']]),
        score: Number(r[COL['Score']]), total: Number(r[COL['Out of']]), answers,
        prize: String(r[COL['Prize won']]), code: String(r[COL['Win code']]),
        feedback: rating || training || product ? { rating, training, product } : null
      };
    })
  };
}
