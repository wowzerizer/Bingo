// DOM Elements
const currentNumberEl = document.getElementById('current-number');
const previousNumbersEl = document.querySelectorAll('.previous-number');
const playControlButton = document.getElementById('play-control');
const newGameButton = document.getElementById('new-game');
const speedSlider = document.getElementById('speed-slider');
const speedValue = document.getElementById('speed-value');
const historyPanel = document.getElementById('history');
const historyToggle = document.getElementById('history-toggle');
const historyClose = document.getElementById('history-close');
const historyCount = document.getElementById('history-count');
const historyColumns = document.getElementById('history-columns');
const fullscreenButton = document.getElementById('fullscreen');
const numberDisplay = document.getElementById('number-display');

// Variables
const BINGO_RANGES = {
  B: [1, 15],
  I: [16, 30],
  N: [31, 45],
  G: [46, 60],
  O: [61, 75],
};
let bingoNumbers = [];
let calledNumbers = [];
let gameInterval = null;

// Functions
function initializeGame() {
  bingoNumbers = [];

  // Generate bingo numbers with letters
  for (const [letter, [start, end]] of Object.entries(BINGO_RANGES)) {
    for (let i = start; i <= end; i++) {
      bingoNumbers.push(`${letter}${i}`);
    }
  }

  // Shuffle numbers
  bingoNumbers.sort(() => Math.random() - 0.5);

  calledNumbers = [];
  numberDisplay.style.display = 'none'; // Hide number display initially
  updateDisplay();
}

function updateDisplay() {
  currentNumberEl.textContent = calledNumbers[calledNumbers.length - 1] || "";
  previousNumbersEl.forEach((el, index) => {
    el.textContent = calledNumbers[calledNumbers.length - 2 - index] || "---";
  });
  updateHistory();
}

// List every called number under its letter, lowest first
function updateHistory() {
  const latest = calledNumbers[calledNumbers.length - 1];
  historyCount.textContent = `${calledNumbers.length} / 75`;
  historyColumns.replaceChildren(...Object.keys(BINGO_RANGES).map((letter) => {
    const column = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = letter;
    column.append(heading);

    calledNumbers
      .filter((call) => call.startsWith(letter))
      .sort((a, b) => a.slice(1) - b.slice(1))
      .forEach((call) => {
        const cell = document.createElement('div');
        cell.textContent = call.slice(1);
        cell.classList.toggle('latest', call === latest);
        column.append(cell);
      });

    return column;
  }));
}

// Further right on the slider means less time between calls
function intervalSeconds() {
  return Number(speedSlider.min) + Number(speedSlider.max) - Number(speedSlider.value);
}

function setPlayButton(playing) {
  const label = playing ? 'Pause' : 'Play';
  playControlButton.classList.toggle('playing', playing);
  playControlButton.title = label;
  playControlButton.setAttribute('aria-label', label);
}

function startGame() {
  if (gameInterval) return;
  gameInterval = setInterval(callNextNumber, intervalSeconds() * 1000);
  setPlayButton(true);
  callNextNumber();
}

function pauseGame() {
  clearInterval(gameInterval);
  gameInterval = null;
  setPlayButton(false);
}

function setHistoryOpen(open) {
  historyPanel.classList.toggle('open', open);
  historyToggle.setAttribute('aria-expanded', open);
}

function callNextNumber() {
  if (bingoNumbers.length === 0) {
    pauseGame();
    alert("Game over! All numbers have been called.");
    return;
  }

  const nextNumber = bingoNumbers.pop();
  calledNumbers.push(nextNumber);
  numberDisplay.style.display = 'block'; // Show number display when a number is called
  updateDisplay();
  playAudio(nextNumber);
}

// iOS (Safari and Chrome, both WebKit) only lets audio start from a user
// gesture, so timer-triggered `new Audio().play()` calls are often blocked.
// Use one Web Audio context, unlocked on the first tap, and play decoded
// buffers through it (that works from timers once unlocked).
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
const audioBuffers = new Map();

function unlockAudio() {
  if (!AudioCtx) return;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state !== 'running') audioCtx.resume();
  // Play a silent buffer inside the gesture to fully unlock iOS audio
  const silent = audioCtx.createBufferSource();
  silent.buffer = audioCtx.createBuffer(1, 1, 22050);
  silent.connect(audioCtx.destination);
  silent.start(0);
}

function loadBuffer(number) {
  if (!audioBuffers.has(number)) {
    const promise = fetch(`assets/audio/${number}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((data) => new Promise((resolve, reject) =>
        // Callback form: Safari's older decodeAudioData doesn't return a promise
        audioCtx.decodeAudioData(data, resolve, reject)))
      .catch((err) => { audioBuffers.delete(number); throw err; });
    audioBuffers.set(number, promise);
  }
  return audioBuffers.get(number);
}

function playAudio(number) {
  if (audioCtx) {
    if (audioCtx.state !== 'running') audioCtx.resume();
    loadBuffer(number).then((buffer) => {
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);
      source.start(0);
    }).catch(() => fallbackAudio(number));
  } else {
    fallbackAudio(number);
  }
}

function fallbackAudio(number) {
  new Audio(`assets/audio/${number}.mp3`).play().catch(() => {});
}

// Unlock on any tap/click (play button, new game, etc.)
['touchend', 'click'].forEach((evt) =>
  document.addEventListener(evt, unlockAudio, { passive: true }));

// Event Listeners
playControlButton.addEventListener('click', () => {
  if (gameInterval) {
    pauseGame();
  } else {
    startGame();
  }
});

newGameButton.addEventListener('click', () => {
  pauseGame();
  initializeGame();
});

speedSlider.addEventListener('input', () => {
  speedValue.textContent = `every ${intervalSeconds()}s`;
});

// Apply the new speed to a running game once the slider is released
speedSlider.addEventListener('change', () => {
  if (gameInterval) {
    clearInterval(gameInterval);
    gameInterval = setInterval(callNextNumber, intervalSeconds() * 1000);
  }
});

historyToggle.addEventListener('click', () => {
  setHistoryOpen(!historyPanel.classList.contains('open'));
});

historyClose.addEventListener('click', () => setHistoryOpen(false));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setHistoryOpen(false);
});

fullscreenButton.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch((err) => {
      alert(`Error attempting to enable fullscreen mode: ${err.message} (${err.name})`);
    });
  } else {
    document.exitFullscreen().catch((err) => {
      alert(`Error attempting to exit fullscreen mode: ${err.message} (${err.name})`);
    });
  }
});

document.addEventListener('fullscreenchange', () => {
  const active = Boolean(document.fullscreenElement);
  const label = active ? 'Exit fullscreen' : 'Fullscreen';
  fullscreenButton.classList.toggle('active', active);
  fullscreenButton.title = label;
  fullscreenButton.setAttribute('aria-label', label);
});

// Initialize on Load
initializeGame();
