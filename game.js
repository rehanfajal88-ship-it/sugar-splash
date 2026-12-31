const SIZE = 8;
const TYPES = ["berry", "sun", "grape", "rose", "mint", "orange"];

const boardElement = document.querySelector("#board");
const scoreElement = document.querySelector("#score");
const movesElement = document.querySelector("#moves");
const levelElement = document.querySelector("#level");
const progressElement = document.querySelector("#scoreProgress");
const toastElement = document.querySelector("#toast");
const overlay = document.querySelector("#overlay");

let board = [];
let score = 0;
let moves = 25;
let level = 1;
let selected = null;
let busy = false;
let soundOn = true;
let collected = { berry: 0, sun: 0 };

function randomCandy() {
  return TYPES[Math.floor(Math.random() * TYPES.length)];
}

function createBoard() {
  board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      let type;
      do {
        type = randomCandy();
      } while (
        (col >= 2 && board[row][col - 1] === type && board[row][col - 2] === type) ||
        (row >= 2 && board[row - 1][col] === type && board[row - 2][col] === type)
      );
      board[row][col] = type;
    }
  }
  if (!hasPossibleMove()) createBoard();
}

function render() {
  boardElement.innerHTML = "";
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const tile = document.createElement("button");
      tile.className = "tile";
      tile.dataset.row = row;
      tile.dataset.col = col;
      tile.setAttribute("aria-label", `${board[row][col]} candy`);
      if (selected?.row === row && selected?.col === col) tile.classList.add("selected");
      const candy = document.createElement("span");
      candy.className = `candy candy-${board[row][col]}`;
      tile.appendChild(candy);
      tile.addEventListener("pointerdown", pointerDown);
      tile.addEventListener("pointerup", pointerUp);
      boardElement.appendChild(tile);
    }
  }
  scoreElement.textContent = score.toLocaleString();
  movesElement.textContent = moves;
  levelElement.textContent = level;
  progressElement.style.width = `${Math.min(100, (score / (level * 1200)) * 100)}%`;
  updateGoals();
}

let pointerStart = null;

function pointerDown(event) {
  if (busy) return;
  pointerStart = { x: event.clientX, y: event.clientY };
  event.currentTarget.setPointerCapture(event.pointerId);
}

function pointerUp(event) {
  if (busy || !pointerStart) return;
  const tile = event.currentTarget;
  const row = Number(tile.dataset.row);
  const col = Number(tile.dataset.col);
  const dx = event.clientX - pointerStart.x;
  const dy = event.clientY - pointerStart.y;
  pointerStart = null;

  if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) {
    const targetRow = row + (Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0);
    const targetCol = col + (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : 0);
    if (targetRow >= 0 && targetRow < SIZE && targetCol >= 0 && targetCol < SIZE) {
      attemptSwap(row, col, targetRow, targetCol);
    }
  } else {
    handleTap(row, col);
  }
}

function handleTap(row, col) {
  if (!selected) {
    selected = { row, col };
    render();
    return;
  }
  if (selected.row === row && selected.col === col) {
    selected = null;
    render();
    return;
  }
  if (Math.abs(selected.row - row) + Math.abs(selected.col - col) === 1) {
    const from = selected;
    selected = null;
    attemptSwap(from.row, from.col, row, col);
  } else {
    selected = { row, col };
    render();
  }
}

async function attemptSwap(row1, col1, row2, col2) {
  busy = true;
  [board[row1][col1], board[row2][col2]] = [board[row2][col2], board[row1][col1]];
  render();
  await wait(160);

  let matches = findMatches();
  if (!matches.length) {
    [board[row1][col1], board[row2][col2]] = [board[row2][col2], board[row1][col1]];
    render();
    const oldTile = boardElement.children[row1 * SIZE + col1];
    oldTile?.classList.add("invalid");
    showToast("TRY ANOTHER");
    busy = false;
    return;
  }

  moves--;
  movesElement.textContent = moves;
  await resolveMatches();
  busy = false;
  checkEnd();
}

function findMatches() {
  const found = new Set();
  for (let row = 0; row < SIZE; row++) {
    let run = 1;
    for (let col = 1; col <= SIZE; col++) {
      if (col < SIZE && board[row][col] === board[row][col - 1]) run++;
      else {
        if (run >= 3) for (let c = col - run; c < col; c++) found.add(`${row},${c}`);
        run = 1;
      }
    }
  }
  for (let col = 0; col < SIZE; col++) {
    let run = 1;
    for (let row = 1; row <= SIZE; row++) {
      if (row < SIZE && board[row][col] === board[row - 1][col]) run++;
      else {
        if (run >= 3) for (let r = row - run; r < row; r++) found.add(`${r},${col}`);
        run = 1;
      }
    }
  }
  return [...found].map(key => key.split(",").map(Number));
}

async function resolveMatches() {
  let combo = 0;
  while (true) {
    const matches = findMatches();
    if (!matches.length) break;
    combo++;
    if (combo > 1) showToast(["", "SWEET!", "TASTY!", "DIVINE!"][Math.min(combo, 3)]);

    for (const [row, col] of matches) {
      if (board[row][col] === "berry" || board[row][col] === "sun") {
        collected[board[row][col]]++;
      }
      const tile = boardElement.children[row * SIZE + col];
      tile?.classList.add("clearing");
    }
    score += matches.length * 60 * combo;
    render();
    await wait(230);

    for (const [row, col] of matches) board[row][col] = null;
    collapseBoard();
    render();
    await wait(220);
  }

  if (!hasPossibleMove()) {
    showToast("RESHUFFLING");
    await wait(500);
    createBoard();
    render();
  }
  updateGoals();
}

function collapseBoard() {
  for (let col = 0; col < SIZE; col++) {
    const existing = [];
    for (let row = SIZE - 1; row >= 0; row--) {
      if (board[row][col]) existing.push(board[row][col]);
    }
    for (let row = SIZE - 1; row >= 0; row--) {
      board[row][col] = existing[SIZE - 1 - row] || randomCandy();
    }
  }
}

function hasPossibleMove() {
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const r2 = row + dr;
        const c2 = col + dc;
        if (r2 >= SIZE || c2 >= SIZE) continue;
        [board[row][col], board[r2][c2]] = [board[r2][c2], board[row][col]];
        const match = findMatches().length > 0;
        [board[row][col], board[r2][c2]] = [board[r2][c2], board[row][col]];
        if (match) return true;
      }
    }
  }
  return false;
}

function updateGoals() {
  document.querySelector("#goalBlue").textContent = Math.max(0, 12 - collected.berry);
  document.querySelector("#goalYellow").textContent = Math.max(0, 12 - collected.sun);
  document.querySelectorAll(".goal")[0].classList.toggle("done", collected.berry >= 12);
  document.querySelectorAll(".goal")[1].classList.toggle("done", collected.sun >= 12);
}

function checkEnd() {
  const won = collected.berry >= 12 && collected.sun >= 12;
  if (won) {
    document.querySelector("#modalTitle").textContent = "Sugar Sweet!";
    document.querySelector("#modalText").textContent = `Level ${level} complete · ${score.toLocaleString()} points`;
    document.querySelector("#nextButton").textContent = "NEXT LEVEL";
    document.querySelector("#modalStars").textContent = score >= level * 2000 ? "★ ★ ★" : "★ ★ ☆";
    overlay.hidden = false;
  } else if (moves <= 0) {
    document.querySelector("#modalTitle").textContent = "So Close!";
    document.querySelector("#modalText").textContent = "Out of moves. Try the level again.";
    document.querySelector("#nextButton").textContent = "TRY AGAIN";
    document.querySelector("#modalStars").textContent = "★ ☆ ☆";
    overlay.hidden = false;
  }
}

function startLevel(next = false) {
  if (next) level++;
  score = next ? score : 0;
  moves = 25;
  collected = { berry: 0, sun: 0 };
  selected = null;
  busy = false;
  overlay.hidden = true;
  createBoard();
  render();
}

function showToast(text) {
  toastElement.textContent = text;
  toastElement.classList.remove("show");
  void toastElement.offsetWidth;
  toastElement.classList.add("show");
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

document.querySelector("#menuButton").addEventListener("click", () => startLevel(false));
document.querySelector("#soundButton").addEventListener("click", event => {
  soundOn = !soundOn;
  event.currentTarget.textContent = soundOn ? "♪" : "×";
});
document.querySelector("#nextButton").addEventListener("click", () => {
  const won = collected.berry >= 12 && collected.sun >= 12;
  startLevel(won);
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

startLevel();
