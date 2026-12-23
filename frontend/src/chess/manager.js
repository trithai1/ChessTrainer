import * as spec from "./spec.js";
import * as svg_utils from "./svg_utils.js";
import { DEFAULT_FEN, PIECE_COLOR, GAME_STATUS, PIECE_BY_FEN, CHESS_PIECE } from "../../../Logicore/chess_constants.js";
import * as utils from "../../../Logicore/utils.js";
import Chess from "../../../Logicore/chess.js";
import { getCurrentChallenge, gotoNextChallenge, submitMove } from "../services/challenge.ts";
import { getProfile } from "../services/profile.ts";


const clamp = (min, num, max) => Math.min(Math.max(num, min), max);

const audio = {
  move: new Audio("src/assets/audio/move.mp3"),
  capture: new Audio("src/assets/audio/capture.mp3"),
  castle: new Audio("src/assets/audio/castle.mp3"),
  promotion: new Audio("src/assets/audio/promotion.mp3"),
  check: new Audio("src/assets/audio/check.mp3"),
  mmmHeavy: new Audio("src/assets/audio/heavy_male_mmm.mp3"),
  mmmLow: new Audio("src/assets/audio/male_mmmm_low.mp3"),
  mmmHigh: new Audio("src/assets/audio/male_mmmm_high.mp3"),
  meow: new Audio("src/assets/audio/cat_meow.mp3"),
};

// Elements
//--------------

let promotionOverlay;
let qPromotion;
let nPromotion;
let rPromotion;
let bPromotion;

//--------------

const COLORS = {
  page: {
    yellow: "rgb(247, 211, 111)",
    white: "white",
    gray: "rgba(255, 255, 255, 0.5)",
  },

  correct: "rgb(69, 190, 65)",
  incorrect: "rgb(247, 111, 111)",

  best: "rgb(69, 190, 65)",
  excellent: "rgb(111, 199, 247)",
  good: "rgb(247, 211, 111)",
  inaccuracy: "rgb(191, 163, 163)",
  mistake: "rgb(247, 168, 111)",
  blunder: "rgb(247, 111, 113)",
};

const CLASSIFICATION = {
  default: "...",
  best: "Best!",
  excellent: "Excellent!",
  good: "Good!",
  inaccuracy: "Inaccuracy!",
  mistake: "Mistake!",
  blunder: "Blunder!",
}

// Elements
//--------------

let puzzleRatingEl;
let puzzleRatingLabelEl;
let puzzleRatingValueEl;

let positionRatingEl;
let positionRatingLabelEl;
let positionRatingValueEl;

let moveClassificationEl;
let moveClassificationPEl;

let nextChallengeEl;

let chessGrid;

//--------------

let chess, playerColor, isFlipped;

function adjustRow(row) {
  if (typeof row === "boolean" || row == null) return row;
  return isFlipped ? 7 - row : row;
}

function adjustCol(col) {
  if (typeof col === "boolean" || col == null) return col;
  return isFlipped ? 7 - col : col;
}

function adjustMove(move) {
  return {
    from: {
      row: adjustRow(move.from.row),
      col: adjustRow(move.from.col),
    },
    to: {
      row: adjustRow(move.to.row),
      col: adjustRow(move.to.col),
    },
    promotion: move.promotion,
  };
}

async function openPromotionOverlay(move) {
  promotionOverlay.style.display = "grid";
  const options = [qPromotion, nPromotion, rPromotion, bPromotion];
  const increment = move.to.row <= 4 ? 1 : -1;
  let row = move.to.row;
  const [color, img] = chess.activeColor == PIECE_COLOR.WHITE ? ["w", "white_piece_frame.png"] : ["b", "black_piece_frame.png"];
  for (const option of options) {
    option.style.backgroundImage = `url(src/assets/img/${img})`;
    const promotionPiece = option.querySelector(".promotion-piece");
    promotionPiece.className = color + promotionPiece.className.slice(1);
    option.style.gridRow = row + 1;
    option.style.gridColumn = move.to.col + 1;
    row += increment;
  }

  qPromotion.onclick = async () => {
    promotionOverlay.style.display = "none";
    move.promotion = CHESS_PIECE.QUEEN;
    const result = await performChallengeMove(adjustMove(move));
    updateSidePanel(result);
  };

  nPromotion.onclick = async () => {
    promotionOverlay.style.display = "none";
    move.promotion = CHESS_PIECE.KNIGHT;
    const result = await performChallengeMove(adjustMove(move));
    updateSidePanel(result);
  };

  rPromotion.onclick = async () => {
    promotionOverlay.style.display = "none";
    move.promotion = CHESS_PIECE.ROOK;
    const result = await performChallengeMove(adjustMove(move));
    updateSidePanel(result);
  };

  bPromotion.onclick = async () => {
    promotionOverlay.style.display = "none";
    move.promotion = CHESS_PIECE.BISHOP;
    const result = await performChallengeMove(adjustMove(move));
    updateSidePanel(result);
  }
}

let prevClassName, prevRow, prevCol, pieceType, chessGridBounds;
let draggingPiece = null, selectedPiece = null;
let offSetY = 0;
let offSetX = 0;

function removeHelpers() {
  const highlightHelpers = document.getElementsByClassName("helper");
  [...highlightHelpers].forEach(element => element.remove());
}

function addHelpers(chess, row, col) {
  // add a highlight div to the board where you clicked. and helper x
  // for now just add highlight
  const highlightHelper = document.createElement("div");
  highlightHelper.className = "helper piece-highlight";
  highlightHelper.style.gridRow = row + 1;
  highlightHelper.style.gridColumn = col + 1;
  highlightHelper.zIndex = spec.PAGE_INDEX.HELPER;
  chessGrid.appendChild(highlightHelper);

  const moves = chess.moves([adjustRow(row), adjustCol(col)]);
  const adjustedMoves = moves.map(([ row, col ]) => [ adjustRow(row), adjustCol(col) ]);

  for (let i = 0; i < adjustedMoves.length; i++) {
    const [_row, _col] = adjustedMoves[i];
    const castle = chess.getCastle();
    if (_row == null && _col == true) { // castle kingside
      adjustedMoves.push([row, col + 2]);
      adjustedMoves.push([row, adjustCol(castle.kingside.rook.col)]);
      continue;
    }
    else if (_row == true && _col == null) { // castle queenside
      adjustedMoves.push([row, col - 2]);
      adjustedMoves.push([row, adjustCol(castle.queenside.rook.col)]);
      continue;
    }

    const moveHelper = document.createElement("div");

    if (chess.isOpenSquare(adjustRow(_row), adjustCol(_col))) {
      const moveCircle = document.createElement("div");
      moveCircle.className = "helper move-circle";
      moveCircle.zIndex = spec.PAGE_INDEX.HELPER;
      moveHelper.append(moveCircle);
    } else {
      const captureMark = document.createElement("img");
      captureMark.className = "helper capture-mark";
      captureMark.src = "src/assets/img/capture_mark.png";
      captureMark.zIndex = spec.PAGE_INDEX.HELPER;
      moveHelper.append(captureMark);
    }

    moveHelper.addEventListener("mousedown", event => { });

    moveHelper.className = "helper piece-move";
    moveHelper.style.gridRow = _row + 1;
    moveHelper.style.gridColumn = _col + 1;
    moveHelper.zIndex = spec.PAGE_INDEX.HELPER;
    chessGrid.appendChild(moveHelper);
  }
}

function removeMoveHighlight() {
  const moveHighlight = document.getElementsByClassName("move-highlight");
  [...moveHighlight].forEach(element => element.remove());
}

function addMoveHighlight(prevRow, prevCol, row, col) {
  // if valid, add a permanent highlight div to prev position and new position
  // for now just add the highlight, skip validations
  let highlightHelper = document.createElement("div");
  highlightHelper.className = "move-highlight";
  highlightHelper.style.gridRow = prevRow + 1;
  highlightHelper.style.gridColumn = prevCol + 1;
  highlightHelper.zIndex = spec.PAGE_INDEX.HELPER;
  chessGrid.appendChild(highlightHelper);

  highlightHelper = document.createElement("div");
  highlightHelper.className = "move-highlight";
  highlightHelper.style.gridRow = row + 1;
  highlightHelper.style.gridColumn = col + 1;
  highlightHelper.zIndex = spec.PAGE_INDEX.HELPER;
  chessGrid.appendChild(highlightHelper);
}

function fenToChessboard(fen = DEFAULT_FEN) {
  const [piecePlacement, activeColor, castlingRights, enPassantTarget, halfMove, fullMove] = fen.split(" ");

  let row = 0, col = 0, cssPiece;
  for (const char of piecePlacement) {
    if (utils.isDigit(char)) {
      col += Number(char);
      continue;

    } else if (char === '/') {
      row++;
      col = 0;
      continue;
    }

    const isChessPiece = utils.isLower(char) || utils.isUpper(char);
    if (!isChessPiece) { continue; }

    const [ pieceRow, pieceCol ] = [ adjustRow(row), adjustCol(col) ];

    const pieceColor = PIECE_BY_FEN[char].color;
    cssPiece = utils.fenToCssPiece(char);
    const chessPiece = document.createElement("div");
    chessPiece.className = `piece ${cssPiece} cell-${pieceRow}-${pieceCol}`;
    chessPiece.style.gridRow = pieceRow + 1;
    chessPiece.style.gridColumn = pieceCol + 1;
    chessPiece.style.zIndex = spec.PAGE_INDEX.PIECE;

    chessPiece.addEventListener("mousedown", event => {
      event.preventDefault(); // Prevent text selection
      if (event.button != 0 || pieceColor !== chess.activeColor || chess.gameStatus !== GAME_STATUS.INPROGRESS) { return; }
      // The bug should be fixed, but this is still just in case anything happens with mouseup not triggering.
      
      // Just an extra layer of protection.
      if (draggingPiece !== null) {
        draggingPiece.className = prevClassName;
        draggingPiece.style.gridRow = prevRow + 1;
        draggingPiece.style.gridColumn = prevCol + 1;
        draggingPiece.style.transform = "";
        draggingPiece.style.zIndex = spec.PAGE_INDEX.PIECE;
        draggingPiece = null;
        return;
      }

      draggingPiece = chessPiece;

      const rect = chessPiece.getBoundingClientRect();
      chessGridBounds = chessGrid.getBoundingClientRect();

      offSetX = rect.left + rect.width / 2;
      offSetY = rect.top + rect.height / 2;

      pieceType = chessPiece.classList[1];
      prevClassName = chessPiece.className;
      prevRow = Number(chessPiece.style.gridRow) - 1;
      prevCol = Number(chessPiece.style.gridColumn) - 1;
      chessPiece.classList.add("dragging");
      chessPiece.style.zIndex = spec.PAGE_INDEX.DRAGGING_PIECE;

      removeHelpers();
      if (chess.isActivePiece(adjustRow(prevRow), adjustCol(prevCol))) {
        addHelpers(chess, prevRow, prevCol);
      }
    });
    chessGrid.appendChild(chessPiece);
    col++;
  }
}

function getChessPiece(piece, row, col) {
  return document.getElementsByClassName(`piece ${piece.css} cell-${row}-${col}`)[0];
}

function revertPiece(piece, row, col) {
  piece = getChessPiece(piece, row, col);
  piece.className = prevClassName;
  piece.style.gridRow = row + 1;
  piece.style.gridColumn = col + 1;
  piece.style.transform = "";
  piece.style.zIndex = spec.PAGE_INDEX.PIECE;
}

function applyMoveResult(moveResult) {
  const [ fromRow, fromCol ] = [ adjustRow(moveResult.from.row), adjustCol(moveResult.from.col) ];
  const [ toRow, toCol ] = [ adjustRow(moveResult.to.row), adjustCol(moveResult.to.col) ];

  const piece = getChessPiece(moveResult.piece, fromRow, fromCol);
  if (!moveResult.success) {
    revertPiece(moveResult.piece, fromRow, fromCol, piece);
    return false;
  }

  const castle = moveResult.kingsideCastle ?? moveResult.queensideCastle ?? null;
  if (castle) {
    const [ kingRow, kingCol ] = [ adjustRow(castle.king.row), adjustCol(castle.kingFile) ];
    
    piece.className = `piece ${castle.king.piece.css} cell-${kingRow}-${kingCol}`;
    piece.style.gridRow = kingRow + 1;
    piece.style.gridColumn = kingCol + 1;
    piece.style.transform = "";
    piece.style.zIndex = spec.PAGE_INDEX.PIECE;

    const rook = moveResult.kingsideCastle ? moveResult.kingsideCastle.rook.piece : moveResult.queensideCastle.rook.piece;
    const rookPiece = getChessPiece(rook, castle.rook.row, castle.rook.col);
    const [ rookRow, rookCol ] = [ adjustRow(castle.rook.row), adjustCol(castle.rookFile) ];
    
    rookPiece.className = `piece ${castle.rook.piece.css} cell-${rookRow}-${rookCol}`;
    rookPiece.style.gridRow = rookRow + 1;
    rookPiece.style.gridColumn = rookCol + 1;
    rookPiece.style.transform = "";
    rookPiece.style.zIndex = spec.PAGE_INDEX.PIECE;
  
  } else {
    piece.className = `piece ${moveResult.piece.css} cell-${toRow}-${toCol}`;
    piece.style.gridRow = toRow + 1;
    piece.style.gridColumn = toCol + 1;
    piece.style.transform = "";
    piece.style.zIndex = spec.PAGE_INDEX.PIECE;

    if (moveResult.promotion)
      piece.className = `piece ${moveResult.promotion.css} cell-${toRow}-${toCol}`;
  }

  if (moveResult.captured) {
    const [ capturedRow, capturedCol ] = [ adjustRow(moveResult.captured.row), adjustCol(moveResult.captured.col) ];
    const capturedPiece = getChessPiece(moveResult.captured.piece, capturedRow, capturedCol);
    capturedPiece.remove();
  }

  playSound(moveResult);

  if (toRow != fromRow || toCol != fromCol) {
    removeHelpers();
    removeMoveHighlight();
    addMoveHighlight(fromRow, fromCol, toRow, toCol);
  }
  return true;
}

// assumes move comes in in-relation to white
function performPieceMove(move) {
  move = chess.parseChessMove(move);
  const moveResult = chess.makeMove(move);
  return applyMoveResult(moveResult);
}

// assumes move comes in in-relation to white
async function performChallengeMove(move) {
  move = chess.parseChessMove(move);
  const adjustedMove = adjustMove(move);

  let { result } = chess.verifyMove(move) ? await submitMove(move) : { result: null };

  if (!result || !result.correct) {
    const piece = chess.getPiece(move.from.row, move.from.col);
    revertPiece(piece, adjustedMove.from.row, adjustedMove.from.col);
    return result;
  }

  performPieceMove({
    from: result.curMoveResult.from,
    to: result.curMoveResult.to,
    promotion: result.curMoveResult.promotion?.type ?? null,
  });

  if (result.status === "active") performPieceMove({
    from: result.nextMoveResult.from,
    to: result.nextMoveResult.to,
    promotion: result.nextMoveResult.promotion?.type ?? null,
  });

  return result;
}

function playSound(moveResult) {
  if (moveResult.checkState !== null) {
    audio.check.play();
  } else if (moveResult.kingsideCastle || moveResult.queensideCastle) {
    audio.castle.play();
  } else if (moveResult.promotion) {
    audio.promotion.play();
  } else if (moveResult.captured) {
    audio.capture.play();
  } else {
    audio.move.play();
  }
}

function updateSidePanel(result) {
  if (result.type === "position") {
    const classification = CLASSIFICATION[result?.classification ?? "default"];
    const color = Object.hasOwn(result, "classification") ? COLORS[result.classification] : COLORS.page.yellow;

    moveClassificationEl.style.border = `2px solid ${color}`;
    moveClassificationPEl.style.color = color;
    moveClassificationPEl.textContent = classification;
  }

  if (result.solved && result.type === "puzzle") {
    puzzleRatingEl.style.border = `1px solid ${COLORS.correct}`;
    puzzleRatingLabelEl.style.color = COLORS.correct;
    puzzleRatingValueEl.textContent = result.rating;
  
  } else if (result.solved === false && result.type === "puzzle") {
    puzzleRatingEl.style.border = `1px solid ${COLORS.incorrect}`;
    puzzleRatingLabelEl.style.color = COLORS.incorrect;
    puzzleRatingValueEl.textContent = result.rating;
  }
  
  if (result.solved === false && result.type === "position") {
    positionRatingEl.style.border = `1px solid ${COLORS.incorrect}`;
    positionRatingLabelEl.style.color = COLORS.incorrect;
    positionRatingValueEl.textContent = result.rating;
  
  } else if (result.solved && result.type === "position") {
    positionRatingEl.style.border = `1px solid ${COLORS.correct}`;
    positionRatingLabelEl.style.color = COLORS.correct;
    positionRatingValueEl.textContent = result.rating;
  }

  if (result.solved) {
    nextChallengeEl.disabled = false;
    nextChallengeEl.textContent = "▶ Solved!";
    nextChallengeEl.style.setProperty("--accent-color", COLORS.correct);
  
  } else if (result.solved === false) {
    nextChallengeEl.disabled = false;
    nextChallengeEl.textContent = "▶ Failed!";
    nextChallengeEl.style.setProperty("--accent-color", COLORS.incorrect);
  }
}

function removeChessPieces() {
  chessGrid.querySelectorAll(".piece").forEach(element => element.remove());
}

function initializeSidePanel(user, challenge) {
  puzzleRatingValueEl.textContent = user.puzzle_rating;
  positionRatingValueEl.textContent = user.position_rating;

  puzzleRatingEl.style.border = `1px solid ${COLORS.page.yellow}`;
  puzzleRatingLabelEl.style.color = COLORS.page.yellow;
  puzzleRatingValueEl.textContent = user.puzzle_rating;

  positionRatingEl.style.border = `1px solid ${COLORS.page.yellow}`;
  positionRatingLabelEl.style.color = COLORS.page.yellow;
  positionRatingValueEl.textContent = user.position_rating;

  moveClassificationEl.style.border = `2px solid ${COLORS.page.yellow}`;
  moveClassificationPEl.style.color = COLORS.page.white;
  moveClassificationPEl.textContent = CLASSIFICATION.default;

  nextChallengeEl.disabled = true;
  nextChallengeEl.textContent = "Inprogress...";
  nextChallengeEl.style.setProperty("--accent-color", COLORS.page.gray);

  if (challenge.status === "active") return;
  
  nextChallengeEl.disabled = false;
  const color = challenge.solved ? COLORS.correct : COLORS.incorrect;
  if (challenge.type === "puzzle") {
    puzzleRatingEl.style.border = `1px solid ${color}`;
    puzzleRatingLabelEl.style.color = color;
  } else {
    positionRatingEl.style.border = `1px solid ${color}`;
    positionRatingLabelEl.style.color = color;
  }
}

async function setupChallenge() {
  let challenge = await getCurrentChallenge();
  if (challenge === null) challenge = await gotoNextChallenge();

  const user = await getProfile();

  const firstMove = challenge.moves.at(-1);
  chess = new Chess(challenge.fen);
  challenge.moves.slice(0, -1).forEach(move => {
    const moveResult = chess.makeMove(move);
    if (!moveResult.success) throw new Error(`Invalid move (${move}) at fen (${chess.getFen()})`);
  });

  // first move is done by computer, so playerColor is inverse of activeColor
  playerColor = !chess.activeColor;
  isFlipped = playerColor === PIECE_COLOR.BLACK;

  removeChessPieces();
  removeHelpers();
  svg_utils.removeAllSVG();
  
  fenToChessboard(chess.getFen());
  performPieceMove(firstMove);
  initializeSidePanel(user, challenge);
}

// SVG Drawing Events
// -------------------

let drawing = false;
let startRow, startCol, endRow, endCol;

let initializing = false;
export async function initializeChallenge() {
  if (initializing) return;
  initializing = true;

  try {
    await setupPage();
  } finally {
    initializing = false;
  }
}

export async function setupPage() {
  // Elements
  // ------------

  promotionOverlay = document.getElementById("promotion-overlay");
  qPromotion = document.getElementById("promotion-q");
  nPromotion = document.getElementById("promotion-n");
  rPromotion = document.getElementById("promotion-r");
  bPromotion = document.getElementById("promotion-b");

  puzzleRatingEl = document.querySelector(".puzzle.rating");
  puzzleRatingLabelEl = puzzleRatingEl.querySelector(".label");
  puzzleRatingValueEl = puzzleRatingEl.querySelector(".value");

  positionRatingEl = document.querySelector(".position.rating");
  positionRatingLabelEl = positionRatingEl.querySelector(".label");
  positionRatingValueEl = positionRatingEl.querySelector(".value");

  moveClassificationEl = document.querySelector(".move-classification");
  moveClassificationPEl = document.querySelector(".move-classification > p");

  nextChallengeEl = document.getElementsByClassName("next-challenge")[0];

  chessGrid = document.getElementById("chess-grid");

  svg_utils.initializeSVG();

  // Events
  // ------------

  promotionOverlay.onclick = () => {
    promotionOverlay.style.display = "none";
  };

  chessGrid.addEventListener("contextmenu", event => { event.preventDefault(); });

  // Board Events
  // --------------

  document.addEventListener("mousemove", event => {
    if (!draggingPiece || !(event.buttons & 1)) return;

    const x = clamp(chessGridBounds.left, event.clientX, chessGridBounds.right) - offSetX;
    const y = clamp(chessGridBounds.top, event.clientY, chessGridBounds.bottom) - offSetY;

    draggingPiece.style.transform = `translate(${x}px, ${y}px)`;
    draggingPiece.style.rotate = "0deg";
    draggingPiece.style.scale = 1;
  });
  
  window.addEventListener("mouseup", async (event) => {
    if (!draggingPiece) return;

    let row = Math.floor((event.clientY - chessGridBounds.top) / (chessGridBounds.height / 8));
    let col = Math.floor((event.clientX - chessGridBounds.left) / (chessGridBounds.width / 8));

    const move = {
      from: { row: prevRow, col: prevCol },
      to: { row: row, col: col },
      promotion: null,
    }

    if (chess.isPromotion(adjustMove(move))) {
      selectedPiece = draggingPiece;
      draggingPiece.className = prevClassName;
      draggingPiece.style.gridRow = prevRow + 1;
      draggingPiece.style.gridColumn = prevCol + 1;
      draggingPiece.style.transform = "";
      draggingPiece.style.zIndex = spec.PAGE_INDEX.PIECE;
      await openPromotionOverlay(move);
      draggingPiece = null;
      return;
    }
    const result = await performChallengeMove(adjustMove(move));
    draggingPiece = null;

    if (!result) return;
    updateSidePanel(result);
    if (result.solved) {
      const solvedAudio = [audio.meow, audio.mmmHeavy, audio.mmmHigh, audio.mmmLow];
      const randomAudio = Math.floor(Math.random() * solvedAudio.length);
      // solvedAudio[randomAudio].play();
    }
  });

  // SVG Events
  // -------------

  document.addEventListener("mousedown", event => {
    event.preventDefault(); // Prevent text selection
    if (event.button != 0) { return; }
    removeHelpers();
    svg_utils.removeAllSVG();
  }, true);

  chessGrid.addEventListener("mousedown", event => {
    event.preventDefault(); // Prevent text selection
    if (event.button != 2) { return; }

    chessGridBounds = chessGrid.getBoundingClientRect();
    startRow = endRow = Math.floor((event.clientY - chessGridBounds.top) / (chessGridBounds.height / 8));
    startCol = endCol = Math.floor((event.clientX - chessGridBounds.left) / (chessGridBounds.width / 8));
    svg_utils.drawCircle(startRow, startCol, "dragging");
    drawing = true;
  });

  chessGrid.addEventListener("mousemove", event => {
    if (!drawing) { return; }
    const row = Math.floor((event.clientY - chessGridBounds.top) / (chessGridBounds.height / 8));
    const col = Math.floor((event.clientX - chessGridBounds.left) / (chessGridBounds.width / 8));

    if (row === endRow && col === endCol) { return; }
    endRow = row;
    endCol = col;
    svg_utils.removeDraggingSVG();
    svg_utils.draw(startRow, startCol, endRow, endCol, "dragging");
  });

  window.addEventListener("mouseup", event => {
    if (event.button != 2) { return; }
    drawing = false;
    svg_utils.finalizeDraggingSVG();
  });

  nextChallengeEl.addEventListener("mouseup", () => setupChallenge());

  // Setup
  // ------------

  await setupChallenge();
}
