// Shared demo settings. Edit stores, trainers, prizes and questions here.
const STORES = [
  'Currys Rugby',
  'Currys Leicester St Georges',
  'Currys Coventry',
  'Currys Northampton'
];

// id = the value in the link (?t=id), name = what people see
const TRAINERS = [
  { id: 'michal', name: 'Michal' },
  { id: 'trainer2', name: 'Trainer 2' },
  { id: 'trainer3', name: 'Trainer 3' },
  { id: 'trainer4', name: 'Trainer 4' }
];

// Wheel segments, clockwise. Every segment has the same chance.
const PRIZES = [
  { label: 'Streaming Stick', full: 'Roku Streaming Stick', win: true },
  { label: 'Try again', full: 'Try again next time', win: false },
  { label: '£10 voucher', full: '£10 Roku voucher', win: true },
  { label: 'Try again', full: 'Try again next time', win: false },
  { label: 'Goodie bag', full: 'Roku goodie bag', win: true },
  { label: 'Try again', full: 'Try again next time', win: false }
];

const QUESTIONS_PER_QUIZ = 5;

// The FIRST option is always the right answer; the quiz shuffles them on screen.
// Keep QUESTIONS.md in step with this list.
const QUESTIONS = [
  { id: 'private-listening', q: 'A customer wants to watch TV late at night without waking the family. What can you show them?',
    options: ['Private listening: TV sound through headphones, using the Roku mobile app', 'Turning on subtitles is the only option', 'They need to buy a soundbar', 'Roku cannot do this'] },
  { id: 'app-remote', q: 'A customer has lost their Roku remote. What is the quickest free fix?',
    options: ['Use the free Roku mobile app as a remote', 'Buy a new TV', 'Reset the broadband router', 'Pay for a Roku subscription'] },
  { id: 'same-wifi', q: 'What does a phone need so the Roku mobile app can control the TV?',
    options: ['To be on the same Wi-Fi network as the Roku device', 'To be plugged into the TV with a cable', 'To be the same brand as the TV', 'A paid Roku plan'] },
  { id: 'roku-channel', q: 'What is The Roku Channel?',
    options: ['Free films and TV, supported by ads, with no subscription', 'A paid sports package', 'A shopping channel for remotes', 'A repair helpline'] },
  { id: 'search-apps', q: 'What is the benefit of searching from the Roku home screen?',
    options: ['It looks across many streaming apps and shows where you can watch', 'It only searches Netflix', 'It only finds TV settings', 'It searches the photos on your phone'] },
  { id: 'voice-app', q: 'The customer\'s Roku remote has no voice button. Can they still search by voice?',
    options: ['Yes, with the microphone button in the Roku mobile app', 'No, voice search needs a smart speaker', 'Yes, but only by phoning Roku', 'No, Roku has no voice search'] },
  { id: 'home-screen', q: 'How does the Roku home screen show a customer\'s apps?',
    options: ['As simple tiles that they can move into the order they like', 'As a text list that cannot be changed', 'Hidden inside the picture settings', 'Only one app at a time'] },
  { id: 'jvc-sharp-same', q: 'A customer is comparing a JVC Roku TV with a Sharp Roku TV. What is the same on both?',
    options: ['The Roku system: the same easy home screen and apps', 'The picture panel and speakers', 'The price', 'Nothing, they use different smart systems'] },
  { id: 'jvc-currys', q: 'Which Roku TV brand is sold in the UK only at Currys?',
    options: ['JVC', 'Sharp', 'Both JVC and Sharp', 'Neither'] },
  { id: 'stick-older-tv', q: 'A customer likes their older TV, but it is not smart. How can a Roku streaming stick help?',
    options: ['It plugs into the HDMI port and adds streaming apps', 'It replaces the TV screen', 'It only works on Roku TVs', 'It connects through the aerial socket'] },
  { id: 'no-monthly-fee', q: 'Does a customer pay Roku a monthly fee to use a Roku TV or stick?',
    options: ['No. They only pay for any paid apps they choose, such as Netflix', 'Yes, every month', 'Yes, but only for the first year', 'Only if they use the remote'] },
  { id: 'auto-updates', q: 'How does a Roku device get new features?',
    options: ['Software updates download automatically over the internet', 'The customer brings it back to the store', 'They buy a new remote', 'An engineer visits every year'] }
];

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

function trainerFromLink() {
  const id = (new URLSearchParams(location.search).get('t') || '').trim().toLowerCase();
  return TRAINERS.some(t => t.id === id) ? id : 'none';
}

function trainerName(id) {
  const t = TRAINERS.find(x => x.id === id);
  return t ? t.name : 'No trainer link';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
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
