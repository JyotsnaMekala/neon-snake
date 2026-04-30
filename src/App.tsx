import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music, Trophy, Gamepad2, Volume2, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants & Dummy Data ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // Moving Up
const GAME_SPEED = 120;

const TRACKS = [
  {
    id: 1,
    title: "Neon Pulse (AI Generated)",
    artist: "Synth Mind",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "from-cyan-500 to-blue-500",
  },
  {
    id: 2,
    title: "Cybernetic Drift (AI Generated)",
    artist: "Neural Beat",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "from-purple-500 to-pink-500",
  },
  {
    id: 3,
    title: "Void Runner (AI Generated)",
    artist: "Digital Ghost",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "from-green-500 to-emerald-500",
  },
];

// --- Custom Hook for Game Loop ---
function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef<() => void>();

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current?.(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}

export default function App() {
  // -- Music Player State --
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // -- Snake Game State --
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameRunning, setIsGameRunning] = useState(false);

  // Refs for precise input handling
  const directionRef = useRef(INITIAL_DIRECTION);
  const lastProcessedDirectionRef = useRef(INITIAL_DIRECTION);

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch((err) => {
          console.warn("Autoplay blocked or audio error:", err);
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  };

  // --- Snake Game Logic ---
  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Ensure food doesn't spawn on the snake
      const onSnake = snake.some((segment) => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  }, [snake]);

  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setIsGameOver(false);
    setIsGameRunning(true);
    generateFood();
    // Prompt music to play on game start
    if (!isPlaying) setIsPlaying(true);
  };

  const gameOver = () => {
    setIsGameOver(true);
    setIsGameRunning(false);
    setHighScore((prev) => Math.max(prev, score));
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || !isGameRunning) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const currentDir = directionRef.current;
      lastProcessedDirectionRef.current = currentDir;

      const newHead = {
        x: head.x + currentDir.x,
        y: head.y + currentDir.y,
      };

      // 1. Check Wall Collision
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE
      ) {
        gameOver();
        return prevSnake;
      }

      // 2. Check Self Collision
      if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
        gameOver();
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // 3. Check Food Collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => s + 10);
        generateFood();
      } else {
        newSnake.pop(); // Remove tail if no food eaten
      }

      return newSnake;
    });
  }, [food, isGameOver, isGameRunning, generateFood, score]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      const { x: lastX, y: lastY } = lastProcessedDirectionRef.current;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (lastY === 0) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (lastY === 0) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (lastX === 0) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (lastX === 0) directionRef.current = { x: 1, y: 0 };
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Game Loop
  useInterval(moveSnake, isGameRunning && !isGameOver ? GAME_SPEED : null);

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 md:p-8 font-sans overflow-hidden">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-600 rounded-full blur-[120px]" />
      </div>

      <audio
        ref={audioRef}
        src={currentTrack.src}
        onEnded={nextTrack}
      />

      {/* Header */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center mb-8 relative z-10"
      >
        <h1 className="text-5xl md:text-7xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_20px_rgba(34,211,238,0.5)]">
          NEON SNAKE
        </h1>
        <p className="text-cyan-400/80 font-mono text-sm tracking-[0.3em] mt-2 uppercase flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          Pulse Interactive Player
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
        </p>
      </motion.div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Left Column: Stats & Instructions (Hidden on Mobile, shown on Large) */}
        <div className="hidden lg:flex lg:col-span-3 flex-col gap-6">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-3 mb-4 text-cyan-400">
              <Trophy size={20} />
              <h3 className="font-bold uppercase tracking-wider text-xs">Records</h3>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-slate-500 text-[10px] uppercase tracking-widest mb-1">Current Session</p>
                <p className="text-3xl font-black font-mono">{score}</p>
              </div>
              <div className="pt-4 border-t border-slate-800">
                <p className="text-slate-500 text-[10px] uppercase tracking-widest mb-1">Personal Best</p>
                <p className="text-3xl font-black font-mono text-pink-500">{highScore}</p>
              </div>
            </div>
          </motion.div>

          <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl backdrop-blur-md">
            <div className="flex items-center gap-3 mb-4 text-purple-400">
              <Gamepad2 size={20} />
              <h3 className="font-bold uppercase tracking-wider text-xs">Controls</h3>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="col-start-2 p-2 bg-slate-800 rounded-lg text-xs font-bold border border-slate-700">W</div>
              <div className="p-2 bg-slate-800 rounded-lg text-xs font-bold border border-slate-700">A</div>
              <div className="p-2 bg-slate-800 rounded-lg text-xs font-bold border border-slate-700">S</div>
              <div className="p-2 bg-slate-800 rounded-lg text-xs font-bold border border-slate-700">D</div>
            </div>
            <p className="text-[10px] text-slate-500 mt-4 text-center tracking-widest uppercase">Or use Arrow Keys</p>
          </div>
        </div>

        {/* Center Column: Game Board */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative p-1 rounded-[2rem] bg-gradient-to-br from-cyan-500 via-purple-500 to-pink-500 shadow-[0_0_50px_-12px_rgba(168,85,247,0.5)]">
            <div 
              className="relative bg-black rounded-[1.8rem] overflow-hidden"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
                width: 'min(85vw, 450px)',
                height: 'min(85vw, 450px)',
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, index) => {
                const x = index % GRID_SIZE;
                const y = Math.floor(index / GRID_SIZE);

                const isFood = food.x === x && food.y === y;
                const snakeIndex = snake.findIndex((s) => s.x === x && s.y === y);
                const isSnakeHead = snakeIndex === 0;
                const isSnakeBody = snakeIndex > 0;

                return (
                  <div
                    key={index}
                    className={`w-full h-full p-[1px]`}
                  >
                    <div className={`w-full h-full rounded-[2px] transition-all duration-300
                      ${isFood ? 'bg-pink-500 shadow-[0_0_15px_#ec4899] animate-pulse' : ''}
                      ${isSnakeHead ? 'bg-cyan-300 shadow-[0_0_15px_#67e8f9] z-10 scale-110' : ''}
                      ${isSnakeBody ? 'bg-cyan-500/60 shadow-[0_0_5px_#06b6d4] z-5' : 'bg-slate-900/20'}
                    `} />
                  </div>
                );
              })}

              {/* Game Over / Start Overlay */}
              <AnimatePresence>
                {(!isGameRunning || isGameOver) && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
                  >
                    {isGameOver ? (
                      <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="mb-8"
                      >
                        <h2 className="text-4xl md:text-5xl font-black text-pink-500 mb-2 drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]">SYSTEM HALT</h2>
                        <p className="text-slate-400 font-mono text-sm uppercase tracking-widest italic">Signal Lost // Grid Compromised</p>
                        <div className="mt-4 flex flex-col items-center gap-2">
                           <p className="text-xs text-slate-500 uppercase">Final Score</p>
                           <p className="text-4xl font-black text-white">{score}</p>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="mb-8"
                      >
                        <h2 className="text-3xl font-black text-cyan-400 mb-2 uppercase tracking-tight">Ready for Sync?</h2>
                        <p className="text-slate-400 font-mono text-xs uppercase tracking-[0.2em]">Press Start to Initialize Interface</p>
                      </motion.div>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.05, boxShadow: "0 0 25px rgba(34,211,238,0.5)" }}
                      whileTap={{ scale: 0.95 }}
                      onClick={startGame}
                      className="group relative px-10 py-4 bg-cyan-500 text-black font-black uppercase tracking-[0.2em] rounded-full overflow-hidden transition-all"
                    >
                      <span className="relative z-10 flex items-center gap-2">
                        {isGameOver ? <RefreshCw size={20} className="group-hover:rotate-180 transition-transform duration-500" /> : <Play size={20} />}
                        {isGameOver ? 'Reboot' : 'Initialize'}
                      </span>
                      <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-opacity" />
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          
          {/* Mobile Stats (Only visible on small/med screens) */}
          <div className="flex lg:hidden gap-4 mt-8 w-full max-w-[450px]">
            <div className="flex-1 bg-slate-900/60 border border-slate-800 p-4 rounded-xl text-center">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Score</p>
              <p className="text-2xl font-black font-mono">{score}</p>
            </div>
            <div className="flex-1 bg-slate-900/60 border border-slate-800 p-4 rounded-xl text-center">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Best</p>
              <p className="text-2xl font-black font-mono text-pink-500">{highScore}</p>
            </div>
          </div>
        </div>

        {/* Right Column: Music Player */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <motion.div 
            layout
            className="bg-slate-900 border border-slate-800 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden"
          >
            {/* Player Visualizer effect */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-slate-800 overflow-hidden">
               <motion.div 
                 animate={{ x: isPlaying ? ["0%", "100%"] : "0%" }}
                 transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                 className="h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" 
               />
            </div>

            <div className="flex flex-col items-center">
              <div className="relative mb-6">
                <motion.div 
                  animate={{ rotate: isPlaying ? 360 : 0 }}
                  transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
                  className={`w-32 h-32 rounded-full border-4 border-slate-800 p-1 bg-gradient-to-tr ${currentTrack.color} shadow-[0_0_30px_-5px_rgba(0,0,0,0.5)]`}
                >
                  <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center">
                    <Music size={40} className="text-white/20" />
                  </div>
                </motion.div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-4 h-4 bg-slate-950 rounded-full border-2 border-slate-800 shadow-inner" />
                </div>
              </div>

              <div className="text-center mb-6 w-full px-2">
                <motion.h4 
                  key={currentTrack.title}
                  initial={{ y: 5, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="font-black text-lg truncate leading-tight"
                >
                  {currentTrack.title}
                </motion.h4>
                <p className="text-slate-500 font-mono text-[10px] uppercase tracking-widest mt-1">
                  {currentTrack.artist}
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-4 mb-4">
                <button 
                  onClick={prevTrack}
                  className="p-2 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <SkipBack size={24} />
                </button>
                <button 
                  onClick={togglePlay}
                  className="w-14 h-14 bg-slate-800 hover:bg-slate-700 text-white rounded-full flex items-center justify-center shadow-lg transition-all active:scale-90"
                >
                  {isPlaying ? <Pause size={28} /> : <Play size={28} className="translate-x-0.5" />}
                </button>
                <button 
                  onClick={nextTrack}
                  className="p-2 text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  <SkipForward size={24} />
                </button>
              </div>

              {/* Volume/Progress Placeholder */}
              <div className="w-full space-y-4">
                <div className="flex items-center gap-3 text-slate-500">
                  <Volume2 size={16} />
                  <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full w-2/3 bg-slate-600 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* AI Track List */}
          <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-4 overflow-hidden">
             <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
               <div className="w-1 h-1 bg-cyan-400 rounded-full" />
               Current Playlist
             </h5>
             <div className="space-y-2">
                {TRACKS.map((track, idx) => (
                  <button
                    key={track.id}
                    onClick={() => {
                      setCurrentTrackIndex(idx);
                      setIsPlaying(true);
                    }}
                    className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-all ${idx === currentTrackIndex ? 'bg-cyan-500/10 text-cyan-400' : 'hover:bg-slate-800/50 text-slate-400'}`}
                  >
                    <div className={`w-1 h-4 rounded-full ${idx === currentTrackIndex ? 'bg-cyan-400' : 'bg-transparent'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate leading-none mb-1">{track.title}</p>
                      <p className="text-[9px] font-mono opacity-50 uppercase">{track.artist}</p>
                    </div>
                    {idx === currentTrackIndex && isPlaying && <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />}
                  </button>
                ))}
             </div>
          </div>
        </div>

      </div>

      {/* Footer Info */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-12 text-slate-600 font-mono text-[9px] tracking-widest uppercase text-center max-w-md"
      >
        Neural Core Engine V1.4.0 // Audio-Visual Synchronization Active // Grid Resolution: 20x20
      </motion.div>
    </div>
  );
}
