// Main settings. Change them here.
const CONFIG = {
  // Web app URL from Google Apps Script (ends in /exec). See backend/SETUP.md.
  // Empty = demo mode: results stay in this browser and the DEMO badge shows.
  BACKEND_URL: '',

  // How many questions each quiz asks: 3, 4 or 5.
  QUESTIONS_PER_QUIZ: 5
};

// The "Who trained you today?" list. To add a trainer, copy a line and change both parts.
// id = short name for links (?t=id), name = what people see and what is saved.
// oldLinks = earlier link names that should still pick this trainer.
const TRAINERS = [
  { id: 'trainer1', name: 'Trainer 1', oldLinks: ['michal'] },
  { id: 'trainer2', name: 'Trainer 2' },
  { id: 'trainer3', name: 'Trainer 3' },
  { id: 'trainer4', name: 'Trainer 4' }
];

const LIVE = CONFIG.BACKEND_URL !== '';
if (LIVE) document.documentElement.classList.add('live');
