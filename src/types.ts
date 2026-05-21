export type CellValue = string | null; // Color code (e.g., 'cyan', 'purple') or null for empty

export interface Position {
  x: number;
  y: number;
}

export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface Tetromino {
  matrix: number[][]; // 0 or 1 for cells
  type: TetrominoType;
  color: string; // Tailind class color like "bg-cyan-500 hover:bg-cyan-400 border-cyan-300" or simple hex/tailwind-color codes
  shadowColor: string; // Custom glow tint
  textColor: string; // Matching neon text color
}

export interface PlayerScore {
  name: string; // Exactly 3 letters
  score: number;
  lines: number;
  level: number;
  date: string; // ISO date string or localized string
}

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover';
