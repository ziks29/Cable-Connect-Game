
import React, { useState, useEffect, useRef } from 'react';
import { LEVELS, COLORS } from './constants';
import { GameState, LevelData } from './types';
import GameCanvas from './components/GameCanvas';
import { generateLevel } from './utils/levelGenerator';
import { Star, Play, Share2, Video, Trophy, Lock, RefreshCw, ChevronRight, Wand2, Calculator, Loader2, Lightbulb, Tv, MonitorPlay, X, Check, Timer, MousePointer2 } from 'lucide-react';

// --- Components ---

const AdBanner = () => (
  <div className="w-full h-[50px] bg-slate-800 flex items-center justify-center border-t border-slate-700 shrink-0">
    <span className="text-slate-500 text-xs font-mono uppercase tracking-widest flex items-center gap-2">
      <Tv size={14} /> Ad Banner Area
    </span>
  </div>
);

const MockAdOverlay = ({ onClose }: { onClose: () => void }) => {
  const [countdown, setCountdown] = useState(3);
  
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(onClose, 500);
      return () => clearTimeout(timer);
    }
  }, [countdown, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
      <div className="absolute top-4 right-4 text-white/50 text-sm">
        Reward in: {countdown}s
      </div>
      
      <MonitorPlay size={64} className="text-emerald-400 mb-6 animate-pulse" />
      <h2 className="text-2xl font-bold text-white mb-2">Amazing Product!</h2>
      <p className="text-slate-400 mb-8 max-w-xs">
        This is a simulated rewarded video ad. In a real TMA, this would be a specific ad network SDK.
      </p>
      
      <div className="w-full max-w-[200px] h-2 bg-slate-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-emerald-500 transition-all duration-1000 ease-linear"
          style={{ width: `${((3 - countdown) / 3) * 100}%` }}
        />
      </div>

      {countdown === 0 && (
         <button 
           onClick={onClose}
           className="mt-8 px-6 py-2 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform"
         >
           Close & Collect Reward
         </button>
      )}
    </div>
  );
};

// --- Main App ---

// Helper to format time (e.g. 65 -> "1:05")
const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [currentLevelId, setCurrentLevelId] = useState(1);
  const [stars, setStars] = useState(50); 
  const [maxLevelReached, setMaxLevelReached] = useState(1);
  
  // Generated Level State
  const [generatedLevel, setGeneratedLevel] = useState<LevelData | null>(null);
  const [currentDifficulty, setCurrentDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');
  const [difficultyStreak, setDifficultyStreak] = useState(1);

  // Game Logic State
  const [isSolving, setIsSolving] = useState(false);
  const [wasAutoSolved, setWasAutoSolved] = useState(false);
  const [hintTrigger, setHintTrigger] = useState(0); 
  const [isAdPlaying, setIsAdPlaying] = useState(false);
  const [hasWatchedAd, setHasWatchedAd] = useState(false);

  // Competition/Stats State
  const [gameTimer, setGameTimer] = useState(0);
  const [currentMoves, setCurrentMoves] = useState(0);
  const [levelStats, setLevelStats] = useState({ time: 0, moves: 0 });
  const [bestTimes, setBestTimes] = useState<Record<string, number>>({});
  const [isNewRecord, setIsNewRecord] = useState(false);

  const timerRef = useRef<number | null>(null);

  // Load High Scores on Mount
  useEffect(() => {
    const saved = localStorage.getItem('cable_connect_scores');
    if (saved) {
      try {
        setBestTimes(JSON.parse(saved));
      } catch (e) { console.error("Failed to load scores"); }
    }
    const savedLevel = localStorage.getItem('cable_connect_max_level');
    if (savedLevel) {
       setMaxLevelReached(parseInt(savedLevel));
    }
  }, []);

  // Save High Scores logic
  const saveScore = (levelId: string, time: number) => {
    setBestTimes(prev => {
      const currentBest = prev[levelId] || Infinity;
      if (time < currentBest) {
        setIsNewRecord(true);
        const newScores = { ...prev, [levelId]: time };
        localStorage.setItem('cable_connect_scores', JSON.stringify(newScores));
        return newScores;
      }
      setIsNewRecord(false);
      return prev;
    });
  };

  // Timer Logic
  useEffect(() => {
    if (gameState === GameState.PLAYING && !isAdPlaying && !isSolving) {
      timerRef.current = window.setInterval(() => {
        setGameTimer(t => t + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState, isAdPlaying, isSolving]);

  // Determine Active Level Data
  const activeLevel = generatedLevel || LEVELS.find(l => l.id === currentLevelId) || LEVELS[0];
  const canAutoSolve = !!activeLevel.solvedNodes && activeLevel.solvedNodes.length > 0;

  // --- Handlers ---

  const handleLevelComplete = (stats: { moves: number }) => {
    // Stop Timer
    if (timerRef.current) clearInterval(timerRef.current);
    
    // Save Stats
    setLevelStats({ time: gameTimer, moves: stats.moves });
    
    // Check High Score (Only if not auto-solved)
    if (!wasAutoSolved) {
        const levelKey = generatedLevel ? `${currentDifficulty}-${difficultyStreak}` : `campaign-${currentLevelId}`;
        saveScore(levelKey, gameTimer);
    } else {
        setIsNewRecord(false);
    }

    // 1. Calculate Reward
    let reward = 0;
    if (wasAutoSolved) {
        reward = 0; 
    } else if (generatedLevel) {
        if (currentDifficulty === 'Easy') reward = 1;
        if (currentDifficulty === 'Medium') reward = 2;
        if (currentDifficulty === 'Hard') reward = 3;
    } else {
        reward = 5; 
    }
    
    if (reward > 0) {
        setStars(s => s + reward);
    }

    // 2. Progression
    if (!generatedLevel) {
        if (currentLevelId === maxLevelReached && maxLevelReached < LEVELS.length) {
            const nextMax = maxLevelReached + 1;
            setMaxLevelReached(nextMax);
            localStorage.setItem('cable_connect_max_level', nextMax.toString());
        }
    } else {
        setDifficultyStreak(s => s + 1);
    }

    setGameState(GameState.WON);
  };

  const resetGameState = () => {
      setGameState(GameState.PLAYING);
      setIsSolving(false);
      setWasAutoSolved(false);
      setHintTrigger(0);
      setHasWatchedAd(false);
      setGameTimer(0);
      setCurrentMoves(0);
      setIsNewRecord(false);
  };

  const startCampaignLevel = (id: number) => {
    setGeneratedLevel(null);
    setCurrentLevelId(id);
    resetGameState();
  };

  const startGeneratedLevel = (difficulty: 'Easy' | 'Medium' | 'Hard') => {
    let streak = difficultyStreak;
    if (difficulty !== currentDifficulty) {
        streak = 1;
        setDifficultyStreak(1);
    }
    setCurrentDifficulty(difficulty);
    const newLevel = generateLevel(difficulty, streak);
    setGeneratedLevel(newLevel);
    resetGameState();
  };

  const handleNextLevel = () => {
    if (generatedLevel) {
        startGeneratedLevel(currentDifficulty);
    } else {
        const nextId = currentLevelId + 1;
        if (nextId <= LEVELS.length) {
            startCampaignLevel(nextId);
        } else {
            setGameState(GameState.LEVEL_SELECT);
        }
    }
  };

  const handleShare = () => {
    const levelName = generatedLevel ? `${currentDifficulty} #${difficultyStreak}` : `Level ${activeLevel.id}`;
    // Competitive share message
    const message = wasAutoSolved 
        ? `I just solved ${levelName} in Cable Connect!`
        : `I beat ${levelName} in ${formatTime(levelStats.time)} with only ${levelStats.moves} moves! Can you beat my record?`;
    
    const url = "https://t.me/your_bot_name/app"; 
    
    if (navigator.share) {
        navigator.share({ title: 'Cable Connect', text: message, url: url }).catch(console.error);
    } else {
        alert(`[NATIVE SHARE]\n${message}\n${url}`);
    }
  };

  const handleWatchAd = () => {
      if (hasWatchedAd) return;
      setIsAdPlaying(true);
  };

  const handleAdComplete = () => {
      setIsAdPlaying(false);
      setStars(s => s + 5);
      setHasWatchedAd(true);
  };

  const handleHint = () => {
      if (stars >= 1) {
          setStars(s => s - 1);
          setHintTrigger(h => h + 1);
      } else {
          alert("Not enough stars! Watch an ad to get more.");
      }
  };

  const handleAutoSolve = () => {
      if (stars >= 5) {
          setStars(s => s - 5);
          setIsSolving(true);
          setWasAutoSolved(true);
      } else {
          alert("Not enough stars! Watch an ad to get more.");
      }
  };

  // --- Renders ---

  if (isAdPlaying) {
      return <MockAdOverlay onClose={handleAdComplete} />;
  }

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 overflow-hidden font-sans select-none">
      
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 backdrop-blur border-b border-slate-700 shrink-0 z-10">
        <div className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tight hidden sm:block">Cable Connect</span>
        </div>

        {/* Live Game Stats (Visible only when playing) */}
        {gameState === GameState.PLAYING && (
            <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
                <div className="flex items-center gap-1">
                    <Timer size={14} className={isSolving ? "text-slate-600" : "text-emerald-400"} />
                    <span className={isSolving ? "text-slate-600" : "text-slate-200"}>{formatTime(gameTimer)}</span>
                </div>
            </div>
        )}

        <div 
            className={`flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 rounded-full border border-slate-700 transition-all ${
              hasWatchedAd ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95 hover:border-slate-600'
            }`}
            onClick={hasWatchedAd ? undefined : handleWatchAd}
        >
          <Star size={14} className="fill-amber-400 text-amber-400" />
          <span className="font-mono font-bold text-amber-100">{stars}</span>
          <div className="w-px h-3 bg-slate-700 mx-1" />
          <div className={`flex items-center gap-1 text-[10px] uppercase font-bold ${hasWatchedAd ? 'text-slate-500' : 'text-emerald-400'}`}>
            {hasWatchedAd ? <Check size={10} /> : <Video size={10} />}
            {hasWatchedAd ? 'MAX' : '+5'}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        
        {/* MENU STATE */}
        {gameState === GameState.MENU && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-8 animate-in fade-in zoom-in duration-300">
            <div className="relative">
                <div className="absolute inset-0 bg-indigo-500 blur-3xl opacity-20 rounded-full" />
                <div className="w-48 h-48 relative animate-float">
                     <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-2xl">
                        <line x1="40" y1="40" x2="160" y2="160" stroke="#34d399" strokeWidth="8" strokeLinecap="round" />
                        <line x1="160" y1="40" x2="40" y2="160" stroke="#f87171" strokeWidth="8" strokeLinecap="round" />
                        <circle cx="40" cy="40" r="12" fill="#38bdf8" />
                        <circle cx="160" cy="160" r="12" fill="#38bdf8" />
                        <circle cx="160" cy="40" r="12" fill="#38bdf8" />
                        <circle cx="40" cy="160" r="12" fill="#38bdf8" />
                     </svg>
                </div>
            </div>
            
            <div className="space-y-4 w-full max-w-xs z-10">
              <button 
                onClick={() => setGameState(GameState.LEVEL_SELECT)}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-900/50 flex items-center justify-center gap-3 transition-all transform active:scale-95"
              >
                <Play size={24} fill="currentColor" />
                Play Now
              </button>
            </div>
          </div>
        )}

        {/* LEVEL SELECT STATE */}
        {gameState === GameState.LEVEL_SELECT && (
          <div className="flex-1 p-6 overflow-y-auto no-scrollbar pb-20">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Trophy className="text-amber-400" /> Campaign
            </h2>
            <div className="grid grid-cols-5 gap-2 mb-8">
              {LEVELS.map((level) => {
                const isLocked = level.id > maxLevelReached;
                const bestTime = bestTimes[`campaign-${level.id}`];
                
                return (
                  <button
                    key={level.id}
                    disabled={isLocked}
                    onClick={() => startCampaignLevel(level.id)}
                    className={`
                      aspect-square rounded-lg flex flex-col items-center justify-center relative overflow-hidden transition-all
                      ${isLocked 
                        ? 'bg-slate-800 text-slate-600 border border-slate-700' 
                        : 'bg-slate-700 text-white hover:bg-slate-600 border border-slate-600 shadow-md active:scale-95'
                      }
                      ${level.id < maxLevelReached ? 'border-emerald-500/50' : ''}
                    `}
                  >
                    {isLocked ? (
                        <Lock size={14} />
                    ) : (
                        <>
                            <span className="font-bold text-base">{level.id}</span>
                            {bestTime && (
                                <span className="text-[9px] text-emerald-400 font-mono absolute bottom-0.5">
                                    {formatTime(bestTime)}
                                </span>
                            )}
                        </>
                    )}
                  </button>
                );
              })}
            </div>

            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <RefreshCw className="text-indigo-400" /> Infinite Mode
            </h2>
            <div className="space-y-3">
                {[
                    { diff: 'Easy', color: 'bg-emerald-600', icon: Lightbulb, stars: 1 },
                    { diff: 'Medium', color: 'bg-amber-600', icon: Calculator, stars: 2 },
                    { diff: 'Hard', color: 'bg-rose-600', icon: Wand2, stars: 3 },
                ].map((mode) => (
                    <button
                        key={mode.diff}
                        onClick={() => startGeneratedLevel(mode.diff as any)}
                        className="w-full p-4 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-xl flex items-center justify-between group active:scale-[0.98] transition-all"
                    >
                        <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${mode.color} text-white`}>
                                <mode.icon size={20} />
                            </div>
                            <div className="text-left">
                                <div className="font-bold text-slate-200">{mode.diff}</div>
                                <div className="text-xs text-slate-500 font-mono">
                                    Streak: {currentDifficulty === mode.diff ? difficultyStreak : 1}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded text-xs font-bold text-amber-400 border border-slate-800">
                             +{mode.stars} <Star size={10} fill="currentColor" />
                        </div>
                    </button>
                ))}
            </div>
            
            <button 
                onClick={() => setGameState(GameState.MENU)}
                className="mt-10 w-full py-3 text-slate-500 hover:text-slate-300 font-semibold text-sm"
            >
                Back to Menu
            </button>
          </div>
        )}

        {/* PLAYING STATE */}
        {gameState === GameState.PLAYING && (
          <div className="flex-1 flex flex-col relative">
            {/* Level Info Bar */}
            <div className="absolute top-4 left-0 right-0 flex justify-center z-10 pointer-events-none">
                <div className="bg-slate-800/80 backdrop-blur px-4 py-1.5 rounded-full border border-slate-600 text-sm font-semibold shadow-xl text-slate-300">
                    {generatedLevel 
                        ? `${currentDifficulty} #${difficultyStreak}` 
                        : `Level ${activeLevel.id}`
                    }
                </div>
            </div>

            {/* Game Canvas */}
            <div className="flex-1 bg-slate-900/50">
               <GameCanvas 
                 key={activeLevel.id} 
                 levelData={activeLevel} 
                 onLevelComplete={handleLevelComplete}
                 isSolving={isSolving}
                 onSolveComplete={() => setIsSolving(false)}
                 hintTrigger={hintTrigger}
               />
            </div>

            {/* Bottom Controls */}
            <div className="p-4 flex items-center justify-center gap-4 pb-6">
                 <button 
                   onClick={() => setGameState(GameState.LEVEL_SELECT)}
                   disabled={isSolving}
                   className="p-3 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 disabled:opacity-50"
                 >
                    <X size={20} />
                 </button>

                 <div className="h-8 w-px bg-slate-800" />

                 <button 
                    onClick={handleHint}
                    disabled={isSolving}
                    className="flex flex-col items-center gap-1 group disabled:opacity-50 active:scale-90 transition-transform"
                 >
                    <div className="w-12 h-12 rounded-2xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center group-hover:border-indigo-500 group-hover:text-indigo-400 transition-colors">
                        <Lightbulb size={24} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 flex items-center gap-0.5">
                        1 <Star size={8} className="fill-slate-500" />
                    </span>
                 </button>

                 <button 
                    onClick={handleAutoSolve}
                    disabled={isSolving || !canAutoSolve}
                    className="flex flex-col items-center gap-1 group disabled:opacity-50 active:scale-90 transition-transform"
                 >
                    <div className="w-12 h-12 rounded-2xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center group-hover:border-amber-500 group-hover:text-amber-400 transition-colors">
                        {isSolving ? <Loader2 size={24} className="animate-spin" /> : <Wand2 size={24} />}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 flex items-center gap-0.5">
                        5 <Star size={8} className="fill-slate-500" />
                    </span>
                 </button>
            </div>
          </div>
        )}

        {/* WON STATE */}
        {gameState === GameState.WON && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6 animate-in fade-in zoom-in duration-300 text-center z-20 bg-slate-900/95 backdrop-blur-sm absolute inset-0">
             
             <div className="relative">
                 <div className="absolute inset-0 animate-ping opacity-20 bg-emerald-500 rounded-full" />
                 <Trophy size={80} className="text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)] relative z-10" />
             </div>

             <div>
                 <h2 className="text-3xl font-extrabold text-white mb-2">Level Complete!</h2>
                 
                 {wasAutoSolved ? (
                     <p className="text-slate-400">Auto-Solved (No Stars Earned)</p>
                 ) : (
                    <div className="flex flex-col gap-2 mt-4">
                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-3 max-w-[200px] mx-auto">
                            <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                                <div className="text-xs text-slate-500 font-bold uppercase">Time</div>
                                <div className="text-xl font-mono text-emerald-400">{formatTime(levelStats.time)}</div>
                            </div>
                            <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
                                <div className="text-xs text-slate-500 font-bold uppercase">Moves</div>
                                <div className="text-xl font-mono text-indigo-400">{levelStats.moves}</div>
                            </div>
                        </div>
                        {isNewRecord && (
                            <div className="text-amber-400 text-sm font-bold animate-pulse mt-1">
                                🏆 NEW PERSONAL RECORD!
                            </div>
                        )}
                    </div>
                 )}
             </div>

             <div className="flex flex-col w-full max-w-xs gap-3">
                 <button 
                    onClick={handleNextLevel}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-900/50 flex items-center justify-center gap-2 active:scale-95 transition-transform"
                 >
                    Next Level <ChevronRight size={20} />
                 </button>

                 <button 
                    disabled={hasWatchedAd}
                    onClick={handleWatchAd}
                    className={`w-full py-3 font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all ${
                        hasWatchedAd 
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' 
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/50 active:scale-95'
                    }`}
                 >
                    {hasWatchedAd ? <Check size={20} /> : <Video size={20} />} 
                    {hasWatchedAd ? 'Reward Collected' : 'Watch Ad (+5 Stars)'}
                 </button>

                 <button 
                    onClick={handleShare}
                    className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-xl shadow-lg shadow-blue-900/50 flex items-center justify-center gap-2 active:scale-95 transition-transform"
                 >
                    <Share2 size={20} /> Share Result
                 </button>
                 
                 <button 
                    onClick={() => setGameState(GameState.LEVEL_SELECT)}
                    className="mt-4 text-slate-500 hover:text-slate-300 font-semibold text-sm"
                 >
                    Back to Levels
                 </button>
             </div>
          </div>
        )}
      </div>

      {/* Persistent Ad Banner */}
      <AdBanner />
    </div>
  );
}
