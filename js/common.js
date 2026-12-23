// Helpers shared by all pages. Settings are in config.js, questions in questions.js, stores in stores.js.

// Demo wheel, clockwise. Every segment has the same chance.
// In the real version the prizes come from the Prizes tab of the Google Sheet.
const PRIZES = [
  { label: 'Streaming Stick', full: 'Roku Streaming Stick', win: true },
  { label: 'Try again', full: 'Try again next time', win: false },
  { label: '£10 voucher', full: '£10 Roku voucher', win: true },
  { label: 'Try again', full: 'Try again next time', win: false },
  { label: 'Goodie bag', full: 'Roku goodie bag', win: true },
  { label: 'Try again', full: 'Try again next time', win: false }
];

const QUESTIONS_PER_QUIZ = Math.min(5, Math.max(3, Math.round(CONFIG.QUESTIONS_PER_QUIZ) || 5));

const STORAGE_KEY = 'roku-qr-quiz-demo-v1';

function loadResults() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch (e) { return []; }
}

// Returns false when the browser blocks storage (some private modes).
function saveResults(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch (e) { return false; }
}

function findTrainer(value) {
  return TRAINERS.find(t => t.id === value || t.name === value || (t.oldLinks || []).includes(value));
}

// Name of the trainer in an old ?t= link, or '' when there is none.
function trainerFromLink() {
  const t = findTrainer((new URLSearchParams(location.search).get('t') || '').trim().toLowerCase());
  return t ? t.name : '';
}

// Results keep the trainer's name. Early demo results kept the id.
function trainerName(value) {
  const t = findTrainer(value);
  return t ? t.name : !value || value === 'none' ? 'No trainer' : value;
}

// Sends one request to the Apps Script. Plain text, because Apps Script cannot answer a CORS preflight.
async function callBackend(action, data) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 30000);
  try {
    const response = await fetch(CONFIG.BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...data }),
      signal: stop.signal
    });
    const answer = await response.json();
    if (!answer.ok) throw Object.assign(new Error(answer.error), { fromBackend: true, invalid: answer.invalid });
    return answer;
  } finally { clearTimeout(timer); }
}

function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
}
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(iso) {
  return formatDate(iso) + ', ' + new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return 'DEMO-' + s;
}

// Small DOM helper. Text always goes in as text, never as HTML.
function el(tag, props, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props || {});
  node.append(...children);
  return node;
}
