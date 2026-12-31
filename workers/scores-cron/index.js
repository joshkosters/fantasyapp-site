// Rings the bell once a minute; all the thinking is in functions/api/scores-push.js.
export default { async scheduled() { await fetch('https://fantasyapp.io/api/scores-push?run=1'); } };
