import { Tetromino, TetrominoType, CellValue } from '../types';

export const COLS = 10;
export const ROWS = 20;

// Mapping of piece type to grid structure, color, shadow styling
export const TETROMINOES: Record<TetrominoType, Tetromino> = {
  I: {
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    type: 'I',
    color: 'from-cyan-400 to-cyan-600 border-cyan-300 shadow-cyan-500/50',
    shadowColor: 'rgba(34, 211, 238, 0.3)',
    textColor: 'text-cyan-400',
  },
  O: {
    matrix: [
      [1, 1],
      [1, 1],
    ],
    type: 'O',
    color: 'from-amber-300 to-amber-500 border-amber-200 shadow-amber-400/50',
    shadowColor: 'rgba(245, 158, 11, 0.3)',
    textColor: 'text-amber-400',
  },
  T: {
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    type: 'T',
    color: 'from-purple-400 to-purple-600 border-purple-300 shadow-purple-500/50',
    shadowColor: 'rgba(168, 85, 247, 0.3)',
    textColor: 'text-purple-400',
  },
  S: {
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    type: 'S',
    color: 'from-green-400 to-green-600 border-green-300 shadow-green-500/50',
    shadowColor: 'rgba(34, 197, 94, 0.3)',
    textColor: 'text-green-400',
  },
  Z: {
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    type: 'Z',
    color: 'from-rose-400 to-rose-600 border-rose-300 shadow-rose-500/50',
    shadowColor: 'rgba(244, 63, 94, 0.3)',
    textColor: 'text-rose-400',
  },
  J: {
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    type: 'J',
    color: 'from-blue-400 to-blue-600 border-blue-300 shadow-blue-500/50',
    shadowColor: 'rgba(59, 130, 246, 0.3)',
    textColor: 'text-blue-400',
  },
  L: {
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    type: 'L',
    color: 'from-orange-400 to-orange-600 border-orange-300 shadow-orange-500/50',
    shadowColor: 'rgba(249, 115, 22, 0.3)',
    textColor: 'text-orange-400',
  },
};

// Generates an empty grid filled with null values
export function createGrid(): CellValue[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

// Get a random tetromino
export function getFirstRandomPiece(): Tetromino {
  const types: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const randomType = types[Math.floor(Math.random() * types.length)];
  return { ...TETROMINOES[randomType] };
}

// Rotates a matrix clockwise
export function rotateMatrix(matrix: number[][]): number[][] {
  const n = matrix.length;
  const rotated = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      rotated[c][n - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

// Collision check function
export function checkCollision(
  pieceMatrix: number[][],
  pos: { x: number; y: number },
  grid: CellValue[][]
): boolean {
  for (let r = 0; r < pieceMatrix.length; r++) {
    for (let c = 0; c < pieceMatrix[r].length; c++) {
      if (pieceMatrix[r][c] !== 0) {
        const nextX = pos.x + c;
        const nextY = pos.y + r;

        // Check horizontal boundaries
        if (nextX < 0 || nextX >= COLS) {
          return true;
        }

        // Check vertical bottom boundary
        if (nextY >= ROWS) {
          return true;
        }

        // Check collision with already anchored cells (only if inside grid rows)
        if (nextY >= 0) {
          if (grid[nextY][nextX] !== null) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

// Map level to fall speed delay in ms
export function getSpeedDelay(level: number): number {
  // Level 1 starts at 800ms, decrease speed delay as level increases, minimum 80ms
  return Math.max(80, 800 - (level - 1) * 75);
}

// Standard growing scores based on deleted lines and level
export function calculateScoreAddition(linesCleared: number, level: number): number {
  const basePoints = [0, 100, 300, 500, 800]; // 0, 1, 2, 3, 4 lines cleared
  const points = basePoints[linesCleared] || 1200; // 4+ lines
  return points * level;
}
