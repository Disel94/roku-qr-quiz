// The question pool. Every quiz draws a random set from this one list.
//
// To replace the questions, edit this list and keep the same shape:
//   { id: 'short-unique-name', q: 'The question?', options: ['RIGHT answer', 'wrong', 'wrong', 'wrong'] },
// - The FIRST option is always the right answer. The quiz shuffles them on screen.
// - Use 2 to 6 options, all different. Keep each question and answer under 300 characters.
// - The list needs at least 5 questions. There is no upper limit.
// - If a text contains an apostrophe, write it as \'
// These 12 are placeholders. See QUESTIONS.md.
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
