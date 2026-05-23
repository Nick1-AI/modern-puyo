'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Grid, PuyoPair, Position, createEmptyGrid, createNewPair,
  isValidMove, applyGravity, findMatches, getGhostPosition,
} from '@/lib/game-logic';
import PuyoCell from './PuyoCell';
import { Trophy, RefreshCw, Play, List } from 'lucide-react';
import { sounds } from '@/lib/sounds';
import { getHighScores, saveScore, ScoreEntry } from '@/lib/storage';
import ParticleEffect from './ParticleEffect';

type ExplosionCell = { x: number; y: number; color: string; id: string };

export default function GameBoard() {
  const [grid, setGrid] = useState<Grid>(createEmptyGrid());
  const [activePair, setActivePair] = useState<PuyoPair | null>(null);
  const [nextPair, setNextPair] = useState<PuyoPair | null>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [combo, setCombo] = useState(0);
  const [highScores, setHighScores] = useState<ScoreEntry[]>([]);
  const [explodingCells, setExplodingCells] = useState<ExplosionCell[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const scoreRef = useRef(score);
  useEffect(() => { scoreRef.current = score; }, [score]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      setNextPair(createNewPair());
      setHighScores(getHighScores());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const spawnPair = useCallback(() => {
    if (!nextPair) return;
    if (grid[0][4] || grid[1][4]) {
      setGameOver(true);
      sounds.playGameOver();
      const newHighs = saveScore(scoreRef.current);
      if (newHighs) setHighScores(newHighs);
      return;
    }
    setActivePair(nextPair);
    setNextPair(createNewPair());
  }, [grid, nextPair]);

  const dropPair = useCallback(async () => {
    if (!activePair) return;

    let currentGrid = [...grid.map(row => [...row])];

    if (activePair.pos1.y >= 0) currentGrid[activePair.pos1.y][activePair.pos1.x] = activePair.puyo1;
    if (activePair.pos2.y >= 0) currentGrid[activePair.pos2.y][activePair.pos2.x] = activePair.puyo2;
    if (activePair.pos3.y >= 0) currentGrid[activePair.pos3.y][activePair.pos3.x] = activePair.puyo3;

    setActivePair(null);
    setGrid(currentGrid);

    let processing = true;
    let localCombo = 0;

    while (processing) {
      const { newGrid, moved } = applyGravity(currentGrid);
      currentGrid = newGrid;
      setGrid([...currentGrid]);

      if (moved) await new Promise(r => setTimeout(r, 100));

      const matches = findMatches(currentGrid);
      if (matches.length > 0) {
        localCombo++;
        setCombo(localCombo);
        sounds.playMatch(localCombo);

        let matchCount = 0;
        const newExplosions: ExplosionCell[] = [];

        matches.forEach(group => {
          matchCount += group.length;
          const color = currentGrid[group[0].y][group[0].x]?.color ?? 'red';
          group.forEach(pos => {
            newExplosions.push({ x: pos.x, y: pos.y, color, id: Math.random().toString() });
            currentGrid[pos.y][pos.x] = null;
          });
        });

        setExplodingCells(newExplosions);
        setTimeout(() => setExplodingCells([]), 600);

        setScore(s => s + matchCount * 10 * localCombo);
        setGrid([...currentGrid]);
        await new Promise(r => setTimeout(r, 200));
      } else {
        processing = false;
      }
    }

    setCombo(0);
    spawnPair();
  }, [activePair, grid, spawnPair]);

  const movePair = useCallback((dx: number, dy: number) => {
    if (!activePair || isPaused || gameOver) return;

    const newPos1 = { x: activePair.pos1.x + dx, y: activePair.pos1.y + dy };
    const newPos2 = { x: activePair.pos2.x + dx, y: activePair.pos2.y + dy };
    const newPos3 = { x: activePair.pos3.x + dx, y: activePair.pos3.y + dy };

    if (isValidMove([newPos1, newPos2, newPos3], grid)) {
      setActivePair({ ...activePair, pos1: newPos1, pos2: newPos2, pos3: newPos3 });
      if (dx !== 0) sounds.playMove();
    } else if (dy > 0) {
      dropPair();
    }
  }, [activePair, grid, isPaused, gameOver, dropPair]);

  const rotatePair = useCallback(() => {
    if (!activePair || isPaused || gameOver) return;

    const newRotation = ((activePair.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    let newPos2: Position;
    let newPos3: Position;

    if (newRotation === 0) {
      newPos2 = { x: activePair.pos1.x,     y: activePair.pos1.y - 1 };
      newPos3 = { x: activePair.pos1.x,     y: activePair.pos1.y - 2 };
    } else if (newRotation === 90) {
      newPos2 = { x: activePair.pos1.x + 1, y: activePair.pos1.y };
      newPos3 = { x: activePair.pos1.x + 2, y: activePair.pos1.y };
    } else if (newRotation === 180) {
      newPos2 = { x: activePair.pos1.x,     y: activePair.pos1.y + 1 };
      newPos3 = { x: activePair.pos1.x,     y: activePair.pos1.y + 2 };
    } else {
      newPos2 = { x: activePair.pos1.x - 1, y: activePair.pos1.y };
      newPos3 = { x: activePair.pos1.x - 2, y: activePair.pos1.y };
    }

    if (isValidMove([activePair.pos1, newPos2, newPos3], grid)) {
      setActivePair({ ...activePair, pos2: newPos2, pos3: newPos3, rotation: newRotation });
      sounds.playRotate();
    }
  }, [activePair, grid, isPaused, gameOver]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft')               movePair(-1, 0);
      if (e.key === 'ArrowRight')              movePair(1, 0);
      if (e.key === 'ArrowDown')               movePair(0, 1);
      if (e.key === 'ArrowUp' || e.key === ' ') rotatePair();
      if (e.key === 'p')                       setIsPaused(v => !v);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movePair, rotatePair]);

  useEffect(() => {
    if (isPaused || gameOver) return;

    gameLoopRef.current = setInterval(() => {
      movePair(0, 1);
    }, 1000);

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [movePair, isPaused, gameOver]);

  useEffect(() => {
    if (!isPaused && !activePair && !gameOver && nextPair) {
      const timer = setTimeout(() => spawnPair(), 0);
      return () => clearTimeout(timer);
    }
  }, [isPaused, activePair, gameOver, nextPair, spawnPair]);

  const startGame = () => {
    setGrid(createEmptyGrid());
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    spawnPair();
  };

  if (!isMounted) {
    return (
      <div className="flex flex-col md:flex-row gap-8 items-center justify-center min-h-screen bg-slate-950 text-white p-4 font-sans">
        <div className="text-center">
          <h2 className="text-xl font-bold mb-2">Loading game board...</h2>
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row gap-8 items-center justify-center min-h-screen bg-slate-950 text-white p-4 font-sans">
      {/* Game Info */}
      <div className="flex flex-col gap-6 w-full max-w-[200px]">
        <motion.div
          className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col items-center shadow-2xl"
          whileHover={{ scale: 1.05 }}
        >
          <Trophy className="w-8 h-8 text-yellow-400 mb-2" />
          <span className="text-sm font-medium text-slate-400 uppercase tracking-widest">Score</span>
          <span className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r from-yellow-200 to-yellow-500">
            {score}
          </span>
        </motion.div>

        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col items-center">
          <span className="text-sm font-medium text-slate-400 uppercase tracking-widest mb-4">Next</span>
          <div className="grid grid-rows-3 gap-2 w-12 h-36">
            {nextPair ? (
              <>
                <div className="w-12 h-12">
                  <PuyoCell color={nextPair.puyo1.color} />
                </div>
                <div className="w-12 h-12">
                  <PuyoCell color={nextPair.puyo2.color} />
                </div>
                <div className="w-12 h-12">
                  <PuyoCell color={nextPair.puyo3.color} />
                </div>
              </>
            ) : (
              <>
                <div className="w-12 h-12 bg-white/5 rounded-full" />
                <div className="w-12 h-12 bg-white/5 rounded-full" />
                <div className="w-12 h-12 bg-white/5 rounded-full" />
              </>
            )}
          </div>
        </div>

        {combo > 1 && (
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            className="text-center"
          >
            <span className="text-5xl font-black text-pink-500 italic drop-shadow-lg">
              {combo} COMBO!
            </span>
          </motion.div>
        )}

        {/* High Scores */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col items-center">
          <div className="flex items-center gap-2 mb-4">
            <List className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-medium text-slate-400 uppercase tracking-widest">Ranking</span>
          </div>
          <div className="flex flex-col gap-2 w-full">
            {highScores.map((hs, i) => (
              <div key={i} className="flex justify-between text-xs font-bold">
                <span className="text-slate-500">{i + 1}.</span>
                <span className="text-white">{hs.score}</span>
              </div>
            ))}
            {highScores.length === 0 && <span className="text-xs text-slate-600">No data</span>}
          </div>
        </div>
      </div>

      {/* Main Board */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[2rem] blur opacity-25 group-hover:opacity-40 transition duration-1000" />
        <div className="relative bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-4 shadow-2xl overflow-hidden">
          <div className="grid grid-cols-10 gap-1 w-[500px] h-[600px]">
            {grid.map((row, y) =>
              row.map((puyo, x) => (
                <div key={`${x}-${y}`} className="w-full h-full relative">
                  <div className="absolute inset-0 border border-white/5 rounded-sm" />

                  <AnimatePresence>
                    {puyo && <PuyoCell key={puyo.id} color={puyo.color} />}
                  </AnimatePresence>

                  {explodingCells.map(cell =>
                    cell.x === x && cell.y === y ? (
                      <ParticleEffect key={cell.id} x={x} y={y} color={cell.color} />
                    ) : null
                  )}

                  {activePair && !gameOver && !isPaused && (() => {
                    const ghostOffset = getGhostPosition(activePair, grid);
                    const g1 = { x: activePair.pos1.x, y: activePair.pos1.y + ghostOffset.y };
                    const g2 = { x: activePair.pos2.x, y: activePair.pos2.y + ghostOffset.y };
                    const g3 = { x: activePair.pos3.x, y: activePair.pos3.y + ghostOffset.y };
                    return (
                      <>
                        {g1.x === x && g1.y === y && (
                          <PuyoCell color={activePair.puyo1.color} isGhost />
                        )}
                        {g2.x === x && g2.y === y && (
                          <PuyoCell color={activePair.puyo2.color} isGhost />
                        )}
                        {g3.x === x && g3.y === y && (
                          <PuyoCell color={activePair.puyo3.color} isGhost />
                        )}
                      </>
                    );
                  })()}

                  {activePair && (
                    <>
                      {activePair.pos1.x === x && activePair.pos1.y === y && (
                        <PuyoCell color={activePair.puyo1.color} />
                      )}
                      {activePair.pos2.x === x && activePair.pos2.y === y && (
                        <PuyoCell color={activePair.puyo2.color} />
                      )}
                      {activePair.pos3.x === x && activePair.pos3.y === y && (
                        <PuyoCell color={activePair.puyo3.color} />
                      )}
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          <AnimatePresence>
            {(gameOver || isPaused) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center rounded-[2rem] z-10"
              >
                <div className="text-center p-8 bg-white/5 border border-white/10 rounded-3xl backdrop-blur-2xl shadow-2xl">
                  {gameOver ? (
                    <>
                      <h2 className="text-4xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-pink-600">
                        Game Over
                      </h2>
                      <button
                        onClick={startGame}
                        className="group flex items-center gap-3 bg-white text-slate-950 px-8 py-4 rounded-2xl font-bold hover:bg-blue-500 hover:text-white transition-all duration-300"
                      >
                        <RefreshCw className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
                        Try Again
                      </button>
                    </>
                  ) : (
                    <>
                      <h2 className="text-4xl font-black mb-6 text-white">Paused</h2>
                      <button
                        onClick={() => setIsPaused(false)}
                        className="group flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-500 transition-all duration-300 shadow-lg shadow-blue-600/30"
                      >
                        <Play className="w-6 h-6 fill-current" />
                        Resume
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <div className="hidden xl:flex flex-col gap-4 text-slate-500 font-medium">
        {[
          { key: '← →', label: 'Move' },
          { key: '↑', label: 'Rotate' },
          { key: '↓', label: 'Drop' },
          { key: 'P', label: 'Pause' },
        ].map(({ key, label }) => (
          <div key={key} className="flex items-center gap-3 bg-white/5 px-4 py-3 rounded-xl border border-white/5">
            <kbd className="bg-slate-800 px-2 py-1 rounded text-xs">{key}</kbd>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
