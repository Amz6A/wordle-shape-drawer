//setting the word list
const baseWord = document.getElementById("baseWord");
const WORD_LIST_URL = "https://raw.githubusercontent.com/tabatkins/wordle-list/main/words";
const ROWS = 6;
const COLS = 5;

//define each state for user input
// 0 = gray, 1 = yellow, 2 = green
const gridState = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

let WORDS = [];
let rowMatches = Array.from({ length: ROWS }, () => []);
let rowIndex = Array(ROWS).fill(0);

//start the DOM
const grid = document.getElementById("grid");
const solveBtn = document.getElementById("solveBtn");

//create the grid and arrows
for (let r = 0; r < ROWS; r++) {
  const rowDiv = document.createElement("div");
  rowDiv.className = "row";

  const leftArrow = document.createElement("div");
  leftArrow.className = "arrow";
  leftArrow.textContent = "<";

  const rightArrow = document.createElement("div");
  rightArrow.className = "arrow";
  rightArrow.textContent = ">";

  const rowGrid = document.createElement("div");
  rowGrid.className = "rowGrid";

  for (let c = 0; c < COLS; c++) {
    const cell = document.createElement("div");
    cell.className = "cell gray";

    cell.onclick = () => {
      gridState[r][c] = (gridState[r][c] + 1) % 3;
      cell.className = "cell " + ["gray","yellow","green"][gridState[r][c]];
    };

    rowGrid.appendChild(cell);
  }

  leftArrow.onclick = () => cycleRow(r, -1);
  rightArrow.onclick = () => cycleRow(r, 1);

  rowDiv.append(leftArrow, rowGrid, rightArrow);
  grid.appendChild(rowDiv);
}

//help getting a cell info
function getCell(row, col) {
  const rowDiv = grid.children[row];
  const rowGrid = rowDiv.children[1];
  return rowGrid.children[col];
}

function animateRowFill(row, word) {
  for (let c = 0; c < COLS; c++) {
    const cell = getCell(row, c);
    setTimeout(() => {
      cell.textContent = word[c];
    }, c * 120);
  }
}

async function loadWords() {
  solveBtn.disabled = true;

  const res = await fetch(WORD_LIST_URL);
  const text = await res.text();

  WORDS = text
    .trim()
    .split("\n")
    .map(w => w.toUpperCase())
    .filter(w => /^[A-Z]{5}$/.test(w));

  solveBtn.disabled = false;
}
loadWords();

//validating a word, if not, return invalid word
function getBaseWord() {
  const w = baseWord.value.toUpperCase();
  if (!/^[A-Z]{5}$/.test(w)) throw new Error("Invalid base word");
  return w;
}

function matchesWordleRules(word, base, row) {
  // count letters in base word
  const baseCount = {};
  for (const c of base) {
    baseCount[c] = (baseCount[c] || 0) + 1;
  }

  // track how many times we consume letters
  const used = {};

  //  greens
  for (let i = 0; i < 5; i++) {
    if (row[i] === 2) {
      if (word[i] !== base[i]) return false;

      const l = word[i];
      used[l] = (used[l] || 0) + 1;
      if (used[l] > baseCount[l]) return false;
    }
  }

  // yellows
  for (let i = 0; i < 5; i++) {
    if (row[i] === 1) {
      const l = word[i];

      // must exist in base word
      if (!baseCount[l]) return false;

      // must not be same position
      if (l === base[i]) return false;

      used[l] = (used[l] || 0) + 1;
      if (used[l] > baseCount[l]) return false;
    }
  }

  // grays
  for (let i = 0; i < 5; i++) {
    if (row[i] === 0) {
      const l = word[i];

      // cannot match base letter in same position
      if (l === base[i]) return false;

      // if letter exists in base, it must already be fully used
      if (baseCount[l] && (used[l] || 0) < baseCount[l]) {
        return false;
      }
    }
  }

  return true;
}

function solve() {
  const base = getBaseWord();

  for (let r = 0; r < ROWS; r++) {
    rowMatches[r] = WORDS.filter(w =>
      matchesWordleRules(w, base, gridState[r])
    );

    rowIndex[r] = 0;

    const word = rowMatches[r].length
      ? rowMatches[r][0]
      : "NOWRD";

    animateRowFill(r, word);

    const rowDiv = grid.children[r];
    const leftArrow = rowDiv.children[0];
    const rightArrow = rowDiv.children[2];

    if (rowMatches[r].length > 1) {
      leftArrow.classList.add("enabled");
      rightArrow.classList.add("enabled");
    } else {
      leftArrow.classList.remove("enabled");
      rightArrow.classList.remove("enabled");
    }
  }
}

solveBtn.onclick = solve;

//cycle between each word option for every row
function cycleRow(row, dir) {
  if (rowMatches[row].length <= 1) return;

  rowIndex[row] =
    (rowIndex[row] + dir + rowMatches[row].length) %
    rowMatches[row].length;

  animateRowFill(row, rowMatches[row][rowIndex[row]]);
}