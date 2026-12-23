# Roku QR Training Quiz

- Quiz: https://disel94.github.io/roku-qr-quiz/
- QR code (one for everyone): https://disel94.github.io/roku-qr-quiz/qr.html
- Results: https://disel94.github.io/roku-qr-quiz/results.html

Plain HTML, CSS and JavaScript, no build step. Not an official Roku or Currys page.

## Demo mode and real mode

The site is in demo mode while `BACKEND_URL` in `js/config.js` is empty: results stay in the browser that took the quiz, prizes are not real, and a DEMO badge shows.

To switch to real mode, follow [backend/SETUP.md](backend/SETUP.md) and put the web app URL in `BACKEND_URL`. Then every quiz goes to one Google Sheet, the prize draw runs in the Apps Script with limited stock, and the results page asks for a password.

## What to edit

| To change | Edit |
|---|---|
| Trainer names, number of questions per quiz (3 to 5), backend URL | `js/config.js` |
| Questions | `js/questions.js` |
| Stores | `js/stores.js` |
| Real prizes, win chance, results password | The Google Sheet (tabs Prizes and Settings) |

After changing a file in `js/`, raise the `?v=` number in the three HTML files so phones load the new version.

## Replacing the questions

All questions are in one list in `js/questions.js`. Each quiz draws a random set from it. One question looks like this, with the right answer first (the quiz shuffles them on screen):

```js
{ id: 'short-unique-name', q: 'The question?', options: ['Right answer', 'Wrong', 'Wrong', 'Wrong'] },
```

The current 12 are placeholders. Notes on them are in [QUESTIONS.md](QUESTIONS.md).

## Known limits

The right answers are in the page code, so a technical person could find them. The Apps Script counts the score, but it trusts the phone about which answers were right. The trainer being there is the real check.

QR codes are made with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT licence, notice kept in the file).