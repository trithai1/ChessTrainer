import type {
  PIECE,
  PIECE_COLOR,
  CHECK_STATE,
  GAME_STATUS,
} from "../../../Logicore/chess_constants.js";


export type BoardSetup = {
  type: string,
  solved: boolean | null,
  status: "active" | "completed" | "skipped",
  fen: string,
  moves: string[],
};

export type Piece = (typeof PIECE)[keyof typeof PIECE];
export type PieceColor = (typeof PIECE_COLOR)[keyof typeof PIECE_COLOR];
export type CheckState = (typeof CHECK_STATE)[keyof typeof CHECK_STATE];
export type GameStatus = (typeof GAME_STATUS)[keyof typeof GAME_STATUS];

export type Square = {
  row: number;
  col: number;
};

export type PiecePosition = Square & {
  piece: Piece;
};

export type CastlePosition =
  | { row: null; col: true }
  | { row: true; col: null };

export type CastleResult = {
  king: PiecePosition;
  rook: PiecePosition;
  kingFile: number;
  rookFile: number;
};

export type MoveResult = {
  success: boolean;
  color: PieceColor;
  from: Square;
  to: Square | CastlePosition;
  piece: Piece | null;
  san: string | null;
  captured: PiecePosition | null;
  checkState: CheckState | null;
  gameStatus: GameStatus | null;
  canDraw: boolean;
  pawnDouble: boolean;
  enPassant: boolean;
  promotion: Piece | null;
  kingsideCastle: CastleResult | null;
  queensideCastle: CastleResult | null;
  msg: string | null;
};

type BaseMoveResponse = {
  correct: boolean;
  solved: boolean | null;
  status: string;
  curMoveResult: MoveResult;
  nextMoveResult: MoveResult | null;
  rating: number;
  ratingChange: number | null;
};

type PuzzleMoveResponse = BaseMoveResponse & {
  type: "puzzle";
};

type PositionMoveResponse = BaseMoveResponse & {
  type: "position";
  ratingChanges: number[];
  classification: string;
};

export type SubmitMoveResponse = {
  result: PuzzleMoveResponse | PositionMoveResponse | null;
};
