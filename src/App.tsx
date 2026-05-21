import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Award,
  Gamepad2,
  HelpCircle,
  Sparkles,
  Zap,
  Flame,
  UserCheck
} from 'lucide-react';

import { CellValue, Tetromino, Position, GameStatus, PlayerScore } from './types';
import {
  COLS,
  ROWS,
  TETROMINOES,
  createGrid,
  getFirstRandomPiece,
  rotateMatrix,
  checkCollision,
  getSpeedDelay,
  calculateScoreAddition
} from './utils/tetrisHelpers';
import {
  playMoveSound,
  playRotateSound,
  playLockSound,
  playLineClearSound,
  playLevelUpSound,
  playGameOverSound
} from './utils/audio';
import { Leaderboard } from './components/Leaderboard';
import { TecladoVirtual } from './components/TecladoVirtual';
import { supabase, isSupabaseConfigured } from './supabase';

// Initial preloaded list for the leaderboard to make it look active right away!
const INITIAL_HIGH_SCORES: PlayerScore[] = [
  { name: 'KAI', score: 15400, lines: 28, level: 3, date: '21/05/2026' },
  { name: 'ARC', score: 10800, lines: 20, level: 2, date: '21/05/2026' },
  { name: 'TET', score: 8500, lines: 17, level: 2, date: '21/05/2026' },
  { name: 'GEM', score: 5400, lines: 12, level: 1, date: '21/05/2026' },
  { name: 'SLO', score: 3200, lines: 8, level: 1, date: '21/05/2026' },
];

export default function App() {
  // Game states
  const [grid, setGrid] = useState<CellValue[][]>(createGrid());
  const [currentPiece, setCurrentPiece] = useState<Tetromino>(getFirstRandomPiece());
  const [currentPos, setCurrentPos] = useState<Position>({ x: 3, y: 0 });
  const [nextPiece, setNextPiece] = useState<Tetromino>(getFirstRandomPiece());
  
  const [score, setScore] = useState<number>(0);
  const [lines, setLines] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [gameStatus, setGameStatus] = useState<GameStatus>('idle');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  
  // High scores state
  const [leaderboard, setLeaderboard] = useState<PlayerScore[]>([]);
  const [isHighscoreCandidate, setIsHighscoreCandidate] = useState<boolean>(false);
  const [playerNameInput, setPlayerNameInput] = useState<string>('');
  const [hasSavedScore, setHasSavedScore] = useState<boolean>(false);

  // Stats
  const [totalClears, setTotalClears] = useState({ single: 0, double: 0, triple: 0, tetris: 0 });

  // Fetch scores from Supabase with fallback to localStorage
  const fetchScores = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('scores')
          .select('*')
          .order('score', { ascending: false });

        if (error) throw error;

        if (data) {
          const formattedData: PlayerScore[] = data.map((item: any) => ({
            name: item.name,
            score: item.score,
            lines: item.lines,
            level: item.level,
            date: new Date(item.created_at).toLocaleDateString('pt-BR'),
          }));
          // Show only top 10 as requested
          setLeaderboard(formattedData.slice(0, 10));
          return;
        }
      } catch (err) {
        console.error('Erro ao buscar recordes no Supabase:', err);
      }
    }

    const saved = localStorage.getItem('tetris_neon_leaderboard');
    if (saved) {
      try {
        setLeaderboard(JSON.parse(saved));
      } catch (err) {
        setLeaderboard(INITIAL_HIGH_SCORES);
      }
    } else {
      setLeaderboard(INITIAL_HIGH_SCORES);
      localStorage.setItem('tetris_neon_leaderboard', JSON.stringify(INITIAL_HIGH_SCORES));
    }
  }, []);

  // Load High Scores from database or fallback
  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  // Soft/Muted Sound Wrapper helpers
  const triggerMoveSound = useCallback(() => {
    if (!isMuted) playMoveSound();
  }, [isMuted]);

  const triggerRotateSound = useCallback(() => {
    if (!isMuted) playRotateSound();
  }, [isMuted]);

  const triggerLockSound = useCallback(() => {
    if (!isMuted) playLockSound();
  }, [isMuted]);

  const triggerLineClearSound = useCallback((count: number) => {
    if (!isMuted) playLineClearSound(count);
  }, [isMuted]);

  const triggerLevelUpSound = useCallback(() => {
    if (!isMuted) playLevelUpSound();
  }, [isMuted]);

  const triggerGameOverSound = useCallback(() => {
    if (!isMuted) playGameOverSound();
  }, [isMuted]);

  // Game over verification: request name if finalScore > 0
  const checkAndPrepareHighscore = useCallback((finalScore: number) => {
    if (finalScore <= 0) return;
    
    setIsHighscoreCandidate(true);
    setPlayerNameInput('');
    setHasSavedScore(false);
  }, []);

  // Saves score to Supabase or LocalStorage fallback
  const saveHighScore = async () => {
    if (playerNameInput.trim().length !== 3) return;

    const nameUpper = playerNameInput.toUpperCase();
    const newScoreEntry: PlayerScore = {
      name: nameUpper,
      score: score,
      lines: lines,
      level: level,
      date: new Date().toLocaleDateString('pt-BR'),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('scores').insert([
          {
            name: nameUpper,
            score: score,
            lines: lines,
            level: level,
          },
        ]);

        if (error) throw error;
        
        await fetchScores();
        setHasSavedScore(true);
        setIsHighscoreCandidate(false);
        return;
      } catch (err) {
        console.error('Erro ao salvar recorde no Supabase:', err);
      }
    }

    const saved = localStorage.getItem('tetris_neon_leaderboard');
    let localList: PlayerScore[] = [];
    if (saved) {
      try {
        localList = JSON.parse(saved);
      } catch (err) {
        localList = [...INITIAL_HIGH_SCORES];
      }
    } else {
      localList = [...INITIAL_HIGH_SCORES];
    }

    const updatedLeaderboard = [...localList, newScoreEntry]
      .sort((a, b) => b.score - a.score);

    setLeaderboard(updatedLeaderboard.slice(0, 10));
    localStorage.setItem('tetris_neon_leaderboard', JSON.stringify(updatedLeaderboard));
    setHasSavedScore(true);
    setIsHighscoreCandidate(false);
  };

  const handleClearScores = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('scores').delete().neq('id', 0);
        if (error) {
          console.warn('DELETE bloqueado por políticas RLS do Supabase.');
        } else {
          await fetchScores();
          return;
        }
      } catch (err) {
        console.error('Erro ao tentar limpar o Supabase:', err);
      }
    }

    setLeaderboard([]);
    localStorage.removeItem('tetris_neon_leaderboard');
  };

  // Reset core game state to play
  const startNewGame = () => {
    setGrid(createGrid());
    const piece1 = getFirstRandomPiece();
    const piece2 = getFirstRandomPiece();
    setCurrentPiece(piece1);
    setNextPiece(piece2);
    setCurrentPos({ x: Math.floor((COLS - piece1.matrix[0].length) / 2), y: 0 });
    
    setScore(0);
    setLines(0);
    setLevel(1);
    setTotalClears({ single: 0, double: 0, triple: 0, tetris: 0 });
    setIsHighscoreCandidate(false);
    setHasSavedScore(false);
    setGameStatus('playing');
    
    triggerMoveSound();
  };

  // Calculate project location where block will land
  const getGhostY = useCallback((): number => {
    let tempY = currentPos.y;
    while (!checkCollision(currentPiece.matrix, { x: currentPos.x, y: tempY + 1 }, grid)) {
      tempY++;
    }
    return tempY;
  }, [currentPiece, currentPos, grid]);

  // Moves the block horizontally
  const moveHorizontally = useCallback((dir: number) => {
    if (gameStatus !== 'playing') return;
    const nextPos = { ...currentPos, x: currentPos.x + dir };
    if (!checkCollision(currentPiece.matrix, nextPos, grid)) {
      setCurrentPos(nextPos);
      triggerMoveSound();
    }
  }, [currentPos, currentPiece, grid, gameStatus, triggerMoveSound]);

  // Rotates the current block
  const rotatePiece = useCallback(() => {
    if (gameStatus !== 'playing') return;
    const rotatedMatrix = rotateMatrix(currentPiece.matrix);
    
    // Normal rotation check
    if (!checkCollision(rotatedMatrix, currentPos, grid)) {
      setCurrentPiece({ ...currentPiece, matrix: rotatedMatrix });
      triggerRotateSound();
      return;
    }

    // Wall Kick - Try shifting left or right once to kick out of wall collisions
    const kicks = [-1, 1, -2, 2];
    for (const offset of kicks) {
      const kickedPos = { ...currentPos, x: currentPos.x + offset };
      if (!checkCollision(rotatedMatrix, kickedPos, grid)) {
        setCurrentPos(kickedPos);
        setCurrentPiece({ ...currentPiece, matrix: rotatedMatrix });
        triggerRotateSound();
        return;
      }
    }
  }, [currentPiece, currentPos, grid, gameStatus, triggerRotateSound]);

  // Integrates/locks piece, clears rows, checks limits
  const lockPiece = useCallback((currentMatrix = currentPiece.matrix, pos = currentPos) => {
    setGrid((prevGrid) => {
      const nextGrid = prevGrid.map((row) => [...row]);

      // Overlay piece matrix onto grid
      for (let r = 0; r < currentMatrix.length; r++) {
        for (let c = 0; c < currentMatrix[r].length; c++) {
          if (currentMatrix[r][c] !== 0) {
            const gridY = pos.y + r;
            const gridX = pos.x + c;
            if (gridY >= 0 && gridY < ROWS && gridX >= 0 && gridX < COLS) {
              nextGrid[gridY][gridX] = currentPiece.color;
            }
          }
        }
      }

      // Check for full line clearances
      let linesClearedNow = 0;
      const filteredGrid = nextGrid.filter((row) => {
        const isFull = row.every((cell) => cell !== null);
        if (isFull) linesClearedNow++;
        return !isFull;
      });

      // Pad remaining empty rows at the top
      while (filteredGrid.length < ROWS) {
        filteredGrid.unshift(Array(COLS).fill(null));
      }

      // Process Scoring & Levels
      if (linesClearedNow > 0) {
        // Track stats
        setTotalClears((prev) => {
          const next = { ...prev };
          if (linesClearedNow === 1) next.single++;
          else if (linesClearedNow === 2) next.double++;
          else if (linesClearedNow === 3) next.triple++;
          else if (linesClearedNow >= 4) next.tetris++;
          return next;
        });

        setLines((prevLines) => {
          const newLinesTotal = prevLines + linesClearedNow;
          
          // Speed level progression: every 10 lines increases level by 1
          const calculatedLevel = Math.floor(newLinesTotal / 10) + 1;
          setLevel((prevLevel) => {
            if (calculatedLevel > prevLevel) {
              // Level up effect
              setTimeout(() => {
                triggerLevelUpSound();
              }, 120);
              return calculatedLevel;
            }
            return prevLevel;
          });

          return newLinesTotal;
        });

        // Add Points based on lines cleared and level factors
        setScore((prevScore) => {
          const added = calculateScoreAddition(linesClearedNow, level);
          return prevScore + added;
        });

        // Clear audio arpeggio sound effect
        triggerLineClearSound(linesClearedNow);
      } else {
        triggerLockSound();
      }

      // Spawn next block
      setTimeout(() => {
        setCurrentPiece(nextPiece);
        const randNext = getFirstRandomPiece();
        setNextPiece(randNext);
        
        const nextX = Math.floor((COLS - nextPiece.matrix[0].length) / 2);
        const nextY = 0;
        const spawnPos = { x: nextX, y: nextY };

        // Game over conditional check
        if (checkCollision(nextPiece.matrix, spawnPos, filteredGrid)) {
          setGameStatus('gameover');
          triggerGameOverSound();
          // Check if user reached high score list
          setScore((currentScore) => {
            checkAndPrepareHighscore(currentScore);
            return currentScore;
          });
        } else {
          setCurrentPos(spawnPos);
        }
      }, 0);

      return filteredGrid;
    });
  }, [currentPiece, nextPiece, currentPos, level, triggerLockSound, triggerLineClearSound, triggerLevelUpSound, triggerGameOverSound, checkAndPrepareHighscore]);

  // Falling ticking handler
  const moveDown = useCallback(() => {
    if (gameStatus !== 'playing') return;

    const nextPos = { ...currentPos, y: currentPos.y + 1 };
    if (!checkCollision(currentPiece.matrix, nextPos, grid)) {
      setCurrentPos(nextPos);
    } else {
      lockPiece();
    }
  }, [currentPos, currentPiece, grid, gameStatus, lockPiece]);

  // Instantly drops piece to projection bottom
  const hardDrop = useCallback(() => {
    if (gameStatus !== 'playing') return;
    
    const ghostY = getGhostY();
    const dropPosition = { ...currentPos, y: ghostY };
    
    // Give small score compensation for hard drops
    const cellsDropped = Math.max(0, ghostY - currentPos.y);
    setScore((prev) => prev + (cellsDropped * 2));
    
    // Move and directly lock it in
    setCurrentPos(dropPosition);
    lockPiece(currentPiece.matrix, dropPosition);
  }, [currentPos, currentPiece, gameStatus, getGhostY, lockPiece]);

  // Handle ticking loops
  useEffect(() => {
    if (gameStatus !== 'playing') return;

    const interval = setInterval(moveDown, getSpeedDelay(level));
    return () => clearInterval(interval);
  }, [gameStatus, level, moveDown]);

  // Handle Keyboard bindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStatus !== 'playing') {
        const key = e.key.toUpperCase();
        // Allow starting game with Enter if not currently playing
        if (e.key === 'Enter') {
          if (gameStatus === 'idle' || gameStatus === 'gameover') {
            startNewGame();
          } else if (gameStatus === 'paused') {
            setGameStatus('playing');
          }
        }
        return;
      }

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          moveHorizontally(-1);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          moveHorizontally(1);
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
        case 'z':
        case 'Z':
          e.preventDefault();
          rotatePiece();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          moveDown();
          break;
        case ' ': // Spacebar
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'P':
        case 'Escape':
          e.preventDefault();
          setGameStatus('paused');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus, moveHorizontally, rotatePiece, moveDown, hardDrop]);

  // Name submission input filter limit to precisely 3 alphabetic letters
  const handleNameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const cleanLetters = rawVal.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3);
    setPlayerNameInput(cleanLetters);
  };

  const formatScoreStr = (num: number) => {
    const padded = String(num).padStart(7, '0');
    return padded.slice(0, 4) + ',' + padded.slice(4);
  };

  const topRecord = leaderboard.length > 0 ? leaderboard[0].score : 15400;

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans flex flex-col justify-between overflow-hidden relative select-none">
      
      {/* HEADER SECTION: SCOREBOARD WITH INLINE CONTROLS */}
      <header className="h-24 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-12 z-10 w-full shrink-0">
        <div className="flex items-center gap-5">
          <div className="flex flex-col">
            <h1 className="font-display font-black text-xl tracking-wider text-white">TETRIS</h1>
            <span className="text-[9px] font-mono tracking-[0.1em] text-slate-500 uppercase">Geometric</span>
          </div>
          <div className="h-10 w-[1px] bg-slate-800" />
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-[0.2em] text-slate-500 font-bold">Current Score</span>
            <span className="text-3xl font-mono font-black text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.25)]">
              {formatScoreStr(score)}
            </span>
          </div>
        </div>

        {/* Level and lines mid-board with action controls */}
        <div className="flex gap-12 items-center">
          <div className="text-center">
            <span className="text-xs uppercase tracking-[0.2em] text-slate-500 font-bold">Lines</span>
            <p className="text-2xl font-mono text-slate-200 mt-0.5">{String(lines).padStart(2, '0')}</p>
          </div>

          {/* Core play toggle inline button block */}
          <div className="flex items-center gap-3 border border-slate-800 bg-slate-950/40 px-3 py-1.5 rounded">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              title={isMuted ? 'Ativar Áudio' : 'Desativar Áudio'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-500 animate-pulse" /> : <Volume2 className="w-3.5 h-3.5 text-slate-400" />}
            </button>
            <div className="h-4 w-[1px] bg-slate-800" />
            {gameStatus === 'playing' ? (
              <button
                onClick={() => setGameStatus('paused')}
                className="text-amber-500 hover:text-amber-400 transition-colors cursor-pointer text-xs font-mono font-bold uppercase"
              >
                Pause
              </button>
            ) : gameStatus === 'paused' ? (
              <button
                onClick={() => setGameStatus('playing')}
                className="text-emerald-500 hover:text-emerald-400 transition-all cursor-pointer text-xs font-mono font-bold uppercase animate-pulse"
              >
                Play
              </button>
            ) : (
              <button
                onClick={startNewGame}
                className="text-pink-500 hover:text-pink-400 transition-all cursor-pointer text-xs font-mono font-bold uppercase"
              >
                Start
              </button>
            )}
          </div>

          <div className="text-center">
            <span className="text-xs uppercase tracking-[0.2em] text-slate-500 font-bold">Level</span>
            <p className="text-2xl font-mono text-yellow-400 font-bold mt-0.5">{String(level).padStart(2, '0')}</p>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-500 font-bold">Top Record</span>
          <span className="text-3xl font-mono font-black text-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.25)]">
            {formatScoreStr(topRecord)}
          </span>
        </div>
      </header>

      {/* MAIN GAME AREA MODULES */}
      <main className="flex-1 flex px-8 py-6 gap-8 w-full max-w-6xl mx-auto items-stretch overflow-hidden">
        
        {/* LEFT SIDEBAR: NEXT SHAPE & CONTROLS LIST */}
        <aside className="w-64 flex flex-col gap-5 shrink-0 transition-all">
          <div className="bg-slate-900 border-2 border-slate-800 p-4 rounded-lg flex flex-col items-center">
            <span className="text-xs uppercase tracking-widest text-slate-400 mb-4 font-bold">Next Piece</span>
            <div className="bg-slate-950/50 p-4 border border-slate-900/60 rounded flex items-center justify-center w-full min-h-[96px]">
              {nextPiece ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${nextPiece.matrix[0].length}, minmax(0, 1fr))`,
                    gap: '3px',
                  }}
                  className="max-w-[72px]"
                >
                  {nextPiece.matrix.map((rowArr, r) =>
                    rowArr.map((val, c) => (
                      <div
                        key={`next-cell-${r}-${c}`}
                        className={`w-4 h-4 rounded-sm ${
                          val !== 0
                            ? `bg-gradient-to-b ${nextPiece.color} border border-slate-100/10 shadow`
                            : 'bg-transparent'
                        }`}
                      />
                    ))
                  )}
                </div>
              ) : (
                <span className="text-xs text-slate-600 font-mono">Loading...</span>
              )}
            </div>
          </div>

          <div className="bg-slate-900 border-2 border-slate-800 p-4 rounded-lg flex-1 flex flex-col">
            <span className="text-xs uppercase tracking-widest text-slate-400 mb-4 block border-b border-slate-800 pb-2 font-bold">Controles</span>
            <ul className="space-y-3.5 text-xs font-semibold text-slate-300">
              <li className="flex justify-between items-center bg-slate-950/20 p-2 rounded border border-slate-900/40">
                <span>Mover bloco</span>
                <span className="text-slate-400 font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">← →</span>
              </li>
              <li className="flex justify-between items-center bg-slate-950/20 p-2 rounded border border-slate-900/40">
                <span>Girar bloco</span>
                <span className="text-slate-400 font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">↑ / Z</span>
              </li>
              <li className="flex justify-between items-center bg-slate-950/20 p-2 rounded border border-slate-900/40">
                <span>Descer rápido</span>
                <span className="text-slate-400 font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">↓</span>
              </li>
              <li className="flex justify-between items-center bg-slate-950/20 p-2 rounded border border-slate-900/40">
                <span>Instântaneo</span>
                <span className="text-slate-400 font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">Space</span>
              </li>
              <li className="flex justify-between items-center bg-slate-950/20 p-1.5 rounded text-[11px]">
                <span>Pausar</span>
                <span className="text-slate-500 font-mono bg-slate-950 px-1 py-0.5 rounded border border-slate-850">Esc / P</span>
              </li>
            </ul>
          </div>
        </aside>

        {/* CENTER: THE GEOMETRIC GRID */}
        <section className="flex-1 flex flex-col items-center justify-start overflow-y-auto max-h-[100%] pr-1">
          
          <div className="w-[320px] h-[600px] bg-black/40 border-4 border-slate-800 relative grid grid-cols-10 grid-rows-[repeat(20,1fr)] gap-0.5 p-0.5 rounded-lg overflow-hidden">
            {(() => {
              const activePieceMatrix = currentPiece.matrix;
              const activeX = currentPos.x;
              const activeY = currentPos.y;

              const ghostY = getGhostY();
              const renderingGrid = grid.map((row) => row.map((cell) => cell));

              return renderingGrid.map((rowArr, rIdx) => {
                return rowArr.map((colorClass, cIdx) => {
                  let isPieceCell = false;
                  let isGhostCell = false;
                  let blockColor = '';

                  // Piece coordinates
                  if (
                    gameStatus === 'playing' &&
                    rIdx >= activeY &&
                    rIdx < activeY + activePieceMatrix.length &&
                    cIdx >= activeX &&
                    cIdx < activeX + activePieceMatrix[0].length
                  ) {
                    const pieceCellR = rIdx - activeY;
                    const pieceCellC = cIdx - activeX;
                    if (activePieceMatrix[pieceCellR][pieceCellC] !== 0) {
                      isPieceCell = true;
                      blockColor = currentPiece.color;
                    }
                  }

                  // Ghost coordinates
                  if (
                    gameStatus === 'playing' &&
                    !isPieceCell &&
                    rIdx >= ghostY &&
                    rIdx < ghostY + activePieceMatrix.length &&
                    cIdx >= activeX &&
                    cIdx < activeX + activePieceMatrix[0].length
                  ) {
                    const pieceCellR = rIdx - ghostY;
                    const pieceCellC = cIdx - activeX;
                    if (activePieceMatrix[pieceCellR][pieceCellC] !== 0) {
                      isGhostCell = true;
                    }
                  }

                  const isOccupied = colorClass !== null || isPieceCell;
                  const resolvedColor = colorClass || blockColor;

                  return (
                    <div
                      key={`cell-${rIdx}-${cIdx}`}
                      style={{
                        boxShadow: isOccupied ? 'inset 0 1px 3px rgba(255,255,255,0.2)' : 'none',
                      }}
                      className={`w-full h-full rounded transition-all duration-75 ${
                        isOccupied
                          ? `bg-gradient-to-b ${resolvedColor} border border-slate-100/10 block-active`
                          : isGhostCell
                          ? 'border border-dashed bg-slate-900/25'
                          : 'bg-slate-950/15'
                      } flex items-center justify-center`}
                      {...(isGhostCell && {
                        style: { borderColor: currentPiece.shadowColor },
                      })}
                    >
                      {!isOccupied && !isGhostCell && (
                        <div className="w-0.5 h-0.5 bg-slate-900 rounded-full" />
                      )}
                    </div>
                  );
                });
              });
            })()}

            {/* OVERLAYS ACCORDING TO CURRENT STATUS */}
            <AnimatePresence>
              {gameStatus === 'idle' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-20"
                >
                  <div className="w-16 h-16 bg-gradient-to-tr from-pink-500 to-rose-500 rounded flex items-center justify-center text-white mb-4 animate-bounce shadow-md">
                    <Gamepad2 className="w-8 h-8" />
                  </div>
                  <h3 className="font-display font-black text-base text-slate-100 uppercase tracking-widest mb-1.5 text-pink-400">
                    SISTEMA LOCALIZADO
                  </h3>
                  <p className="text-slate-400 text-[11px] mb-6 font-mono max-w-[220px] leading-relaxed">
                    Organize blocos coloridos, preencha as linhas geométricas e salve seus records.
                  </p>
                  <button
                    onClick={startNewGame}
                    className="px-6 py-2.5 bg-gradient-to-r from-pink-500 to-cyan-500 hover:from-pink-400 hover:to-cyan-400 rounded font-display font-black text-xs tracking-widest text-slate-950 shadow-md cursor-pointer transition-all w-full max-w-[180px] uppercase"
                  >
                    Iniciar Tetris
                  </button>
                </motion.div>
              )}

              {gameStatus === 'gameover' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-20"
                >
                  <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded flex items-center justify-center text-rose-500 mb-3 animate-pulse">
                    <Zap className="w-6 h-6" />
                  </div>
                  <h3 className="font-display font-black text-lg text-slate-100 uppercase tracking-widest mb-1">
                    FIM DE JOGO
                  </h3>
                  <p className="text-slate-500 text-[11px] font-mono mb-3">
                    Estabilidade de blocos perdida.
                  </p>

                  <div className="bg-slate-900/80 border border-slate-850 rounded px-4 py-3 w-full mb-4">
                    <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-mono">Pontos Finais</span>
                    <span className="font-mono font-black text-xl text-cyan-400">
                      {score.toLocaleString('pt-BR')}
                    </span>
                    <span className="text-[9px] block text-slate-500 font-mono mt-0.5">
                      Lvl {level} • {lines} linhas
                    </span>
                  </div>

                  {/* HIGH SCORE NICKNAME SUBMISSION WITH 3 DIGITS */}
                  {isHighscoreCandidate ? (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-full bg-cyan-950/20 border border-cyan-800/40 rounded p-3 mb-4"
                    >
                      <div className="text-[10px] text-cyan-400 font-bold mb-1.5 uppercase font-mono tracking-wider">
                        ★ NOVO RECORDE ATINGIDO!
                      </div>
                      <p className="text-[9px] text-slate-400 mb-2 font-mono">
                        Digite suas 3 iniciais para salvar:
                      </p>
                      <div className="flex gap-2 justify-center items-center">
                        <input
                          type="text"
                          maxLength={3}
                          value={playerNameInput}
                          onChange={handleNameInputChange}
                          placeholder="AAA"
                          className="w-16 bg-slate-950 border border-cyan-500 font-mono font-black text-center text-sm text-cyan-300 uppercase rounded outline-none py-1 focus:border-pink-500"
                        />
                        <button
                          onClick={saveHighScore}
                          disabled={playerNameInput.length !== 3}
                          className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-3 py-1.5 rounded font-mono font-black text-[10px] uppercase cursor-pointer disabled:opacity-40 disabled:pointer-events-none transition-all"
                        >
                          Salvar
                        </button>
                      </div>
                    </motion.div>
                  ) : hasSavedScore ? (
                    <div className="text-emerald-400 text-[10px] font-mono bg-emerald-950/20 border border-emerald-950 px-3 py-1.5 rounded mb-4 w-full">
                      ✓ Recorde cadastrado no ranking!
                    </div>
                  ) : null}

                  <button
                    onClick={startNewGame}
                    className="w-full max-w-[200px] py-2 bg-pink-600 hover:bg-pink-500 rounded font-display font-black text-xs tracking-wider text-white shadow transition-all uppercase cursor-pointer"
                  >
                    Recomeçar Jogo
                  </button>
                </motion.div>
              )}

              {gameStatus === 'paused' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20"
                >
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded flex items-center justify-center text-amber-500 mb-3 animate-pulse">
                    <Pause className="w-5 h-5 fill-amber-500/10" />
                  </div>
                  <h3 className="font-display font-black text-sm text-slate-100 uppercase tracking-widest mb-1">
                    PROTOCOLO PAUSADO
                  </h3>
                  <p className="text-slate-400 text-[10px] font-mono mb-4">
                    Instância suspensa temporariamente.
                  </p>
                  <button
                    onClick={() => setGameStatus('playing')}
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded font-mono font-bold text-xs uppercase cursor-pointer"
                  >
                    Retomar
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* VIRTUAL PAD BELOW GAMEBOARD */}
          <div className="w-[320px]">
            <TecladoVirtual
              onMoveLeft={() => moveHorizontally(-1)}
              onMoveRight={() => moveHorizontally(1)}
              onRotate={rotatePiece}
              onSoftDrop={moveDown}
              onHardDrop={hardDrop}
              disabled={gameStatus !== 'playing'}
            />
          </div>

        </section>

        {/* RIGHT SIDEBAR: HALL OF FAME & EXTRA SCORE HISTORY */}
        <aside className="w-64 flex flex-col gap-5 shrink-0">
          <Leaderboard
            scores={leaderboard}
            onClearScores={handleClearScores}
            currentScore={score}
          />
          
          <div className="bg-slate-900 border-2 border-slate-800 p-4 rounded-lg flex flex-col justify-between">
            <span className="text-xs uppercase tracking-widest text-slate-400 mb-3 block border-b border-slate-800 pb-1.5 font-bold">Estreias</span>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="bg-slate-950/50 p-2 rounded border border-slate-850 flex justify-between items-center text-slate-400">
                <span>Single:</span>
                <span className="font-bold text-slate-200">{totalClears.single}</span>
              </div>
              <div className="bg-slate-950/50 p-2 rounded border border-slate-850 flex justify-between items-center text-slate-400">
                <span>Double:</span>
                <span className="font-bold text-slate-200">{totalClears.double}</span>
              </div>
              <div className="bg-slate-950/50 p-2 rounded border border-slate-850 flex justify-between items-center text-slate-400">
                <span>Triple:</span>
                <span className="font-bold text-slate-200">{totalClears.triple}</span>
              </div>
              <div className="bg-slate-950/50 p-2 rounded border border-slate-850 flex justify-between items-center text-pink-400">
                <span>TETRIS:</span>
                <span className="font-bold text-yellow-500">{totalClears.tetris}</span>
              </div>
            </div>
          </div>
        </aside>

      </main>

      {/* BOTTOM STATUS BAR */}
      <footer className="h-12 border-t border-slate-800 bg-black flex items-center px-12 justify-between w-full shrink-0">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isSupabaseConfigured ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></div>
          <span className="text-[10px] uppercase tracking-widest text-slate-400">
            {isSupabaseConfigured ? 'Database: Supabase Connected' : 'Database: Local Offline Storage'}
          </span>
        </div>
        <div className="text-[10px] uppercase tracking-[0.3em] text-slate-600">
          Grid Protocol v4.1.0 // Engine: Supabase Hall
        </div>
      </footer>

    </div>
  );
}
