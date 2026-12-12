// DOM Elements
const currentNumberEl = document.getElementById('current-number');
const previousNumbersEl = document.querySelectorAll('.previous-number');
const playOverlayButton = document.getElementById('play');
const playControlButton = document.getElementById('play-control');
const pauseButton = document.getElementById('pause');
const newGameButton = document.getElementById('new-game');
const intervalInput = document.getElementById('interval');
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
}

function callNextNumber() {
  if (bingoNumbers.length === 0) {
    clearInterval(gameInterval);
    alert("Game over! All numbers have been called.");
    return;
  }

  const nextNumber = bingoNumbers.pop();
  calledNumbers.push(nextNumber);
  numberDisplay.style.display = 'block'; // Show number display when a number is called
  updateDisplay();
  playAudio(nextNumber);
}

function playAudio(number) {
  const audio = new Audio(`assets/audio/${number}.mp3`);
  audio.play();
}

// Event Listeners
playOverlayButton.addEventListener('click', () => {
  if (!gameInterval) {
    playOverlayButton.style.display = 'none'; // Hide big play button
    gameInterval = setInterval(callNextNumber, intervalInput.value * 1000);
    callNextNumber();
  }
});

playControlButton?.addEventListener('click', () => {
  if (!gameInterval) {
    playOverlayButton.style.display = 'none'; // Ensure big play button is hidden
    gameInterval = setInterval(callNextNumber, intervalInput.value * 1000);
    callNextNumber();
  }
});

pauseButton.addEventListener('click', () => {
  clearInterval(gameInterval);
  gameInterval = null;
});

newGameButton.addEventListener('click', () => {
  clearInterval(gameInterval);
  gameInterval = null;
  initializeGame();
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

// Initialize on Load
initializeGame();
