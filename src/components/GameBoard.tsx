/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Crown, Trophy, Play, RefreshCw, Eye, EyeOff, ShieldAlert,
  HelpCircle, ChevronRight, UserCheck, Star, Sparkles, AlertCircle, Heart, Trash2,
  Cloud, Globe, Database, Award
} from 'lucide-react';
import { Player, Role, RoleConfig, GamePhase, GameSettings, Round } from '../types';
import { audio } from './AudioEngine';
import { db, auth } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

const ROLES_POOL: RoleConfig[] = [
  { 
    role: 'RAMA', 
    name: 'Rama (రాముడు)', 
    title: 'The Divine Seeker', 
    points: 1000, 
    description: 'Must discover who has the Sita card. If correct, receives 1000 pts. If wrong, receives 0 pts.',
    color: 'from-amber-500 to-yellow-600',
    borderColor: 'border-yellow-400',
    glowColor: 'shadow-yellow-500/50'
  },
  { 
    role: 'SITA', 
    name: 'Sita (సీత)', 
    title: 'The Hidden Virtue', 
    points: 0, 
    description: 'Must stay hidden. If Rama fails to identify you, you receive 1000 pts. If Rama identifies you, you get 0 pts.',
    color: 'from-pink-500 to-rose-600',
    borderColor: 'border-rose-400',
    glowColor: 'shadow-rose-500/50'
  },
  { 
    role: 'HANUMAN', 
    name: 'Hanuman (హనుమంతుడు)', 
    title: 'The Loyal Protector', 
    points: 900, 
    description: 'Holds a trusted protector card. Retains their high card point values (900 pts) at end of round.',
    color: 'from-orange-500 to-red-600',
    borderColor: 'border-orange-400',
    glowColor: 'shadow-orange-500/50'
  },
  { 
    role: 'LAKSHMANA', 
    name: 'Lakshmana (లక్ష్మణుడు)', 
    title: 'The Dedicated Brother', 
    points: 800, 
    description: 'Stands firm. Retains their assigned card point values (800 pts) at end of round.',
    color: 'from-blue-500 to-indigo-600',
    borderColor: 'border-blue-400',
    glowColor: 'shadow-blue-500/50'
  },
  { 
    role: 'BHARATA', 
    name: 'Bharata (భరతుడు)', 
    title: 'The Noble King', 
    points: 700, 
    description: 'Maintains dharma. Retains assigned card point values (700 pts) at end of round.',
    color: 'from-emerald-500 to-teal-600',
    borderColor: 'border-emerald-400',
    glowColor: 'shadow-emerald-500/50'
  },
  { 
    role: 'RAVANA', 
    name: 'Ravana (రావణుడు)', 
    title: 'The Hidden Adversary', 
    points: 300, 
    description: 'A shadowy presence. Retains assigned card point values (300 pts) at end of round.',
    color: 'from-purple-600 to-violet-800',
    borderColor: 'border-purple-500',
    glowColor: 'shadow-purple-500/50'
  }
];

export default function GameBoard() {
  // Game state
  const [settings, setSettings] = useState<GameSettings>({
    numberOfRounds: 3,
    maxPlayers: 5,
    privacy: 'PUBLIC'
  });

  const [players, setPlayers] = useState<Player[]>([
    { id: '1', name: 'Lakshman', isBot: false, role: null, isRevealed: false, currentScore: 0, totalScore: 0, history: [] },
    { id: '2', name: 'Sujatha', isBot: false, role: null, isRevealed: false, currentScore: 0, totalScore: 0, history: [] },
    { id: '3', name: 'Srinivas (Bot)', isBot: true, role: null, isRevealed: false, currentScore: 0, totalScore: 0, history: [] },
    { id: '4', name: 'Rohit (Bot)', isBot: true, role: null, isRevealed: false, currentScore: 0, totalScore: 0, history: [] },
    { id: '5', name: 'Ananya (Bot)', isBot: true, role: null, isRevealed: false, currentScore: 0, totalScore: 0, history: [] },
  ]);

  const [currentRoundNumber, setCurrentRoundNumber] = useState(1);
  const [roundHistory, setRoundHistory] = useState<Round[]>([]);
  const [phase, setPhase] = useState<GamePhase>('SETUP');
  
  // Dynamic state during game loops
  const [handoverPlayerIdx, setHandoverPlayerIdx] = useState(0);
  const [isSecretCardFlipped, setIsSecretCardFlipped] = useState(false);
  const [selectedGuessPlayerId, setSelectedGuessPlayerId] = useState<string | null>(null);
  const [showRamaIntroAlert, setShowRamaIntroAlert] = useState(true);
  const [botActionMessage, setBotActionMessage] = useState<string>('');
  const [isBotThinking, setIsBotThinking] = useState(false);

  // Database & Cloud-Sync State variables
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [cloudProfile, setCloudProfile] = useState<{
    id: string;
    username: string;
    points: number;
    gamesPlayed: number;
    wins: number;
    level: number;
  } | null>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [recentMatches, setRecentMatches] = useState<any[]>([]);

  // 1. Subscribe to Firebase auth status & profile snapshot
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        // Bind to player's DB profile document
        const playerRef = doc(db, 'players', user.uid);
        const unsubDoc = onSnapshot(playerRef, (docSnap) => {
          if (docSnap.exists()) {
            setCloudProfile(docSnap.data() as any);
          } else {
            // Save initial user profile on firestore
            const defaultName = localStorage.getItem('ramudu_username') || `AstraDev_${Math.floor(100 + Math.random() * 900)}`;
            const initObj = {
              id: user.uid,
              username: defaultName,
              points: 0,
              gamesPlayed: 0,
              wins: 0,
              level: 1,
              updatedAt: new Date().toISOString()
            };
            setDoc(playerRef, initObj).catch(err => {
              console.error("Error creating profile in database:", err);
            });
            setCloudProfile(initObj);
          }
        });
        return () => unsubDoc();
      } else {
        setCurrentUser(null);
        setCloudProfile(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Real-time Top Leaderboard list query from Firestore
  useEffect(() => {
    const qLeader = query(collection(db, 'players'), orderBy('points', 'desc'), limit(15));
    const unsubLeader = onSnapshot(qLeader, (snap) => {
      const list: any[] = [];
      snap.forEach(d => {
        list.push(d.data());
      });
      setLeaderboard(list);
    }, (error) => {
      console.warn("Global leaderboard query is offline or blocked:", error.message);
    });

    return () => unsubLeader();
  }, []);

  // 3. Keep Player 1's display name fully synchronized with customized nickname
  useEffect(() => {
    const activeName = cloudProfile?.username || localStorage.getItem('ramudu_username') || 'AstraDev';
    setPlayers(prev => prev.map(p => p.id === '1' ? { ...p, name: activeName } : p));
  }, [cloudProfile?.username]);

  // 4. Real-time Recent Matches feed from Firestore database
  useEffect(() => {
    const qMatches = query(collection(db, 'matches'), orderBy('id', 'desc'), limit(10));
    const unsubMatches = onSnapshot(qMatches, (snap) => {
      const list: any[] = [];
      snap.forEach(d => {
        list.push(d.data());
      });
      setRecentMatches(list);
    }, (error) => {
      console.warn("Recent matches feed snapshot issue:", error.message);
    });

    return () => unsubMatches();
  }, []);

  // Helper selectors
  const ramaPlayer = players.find(p => p.role === 'RAMA');
  const sitaPlayer = players.find(p => p.role === 'SITA');
  const activeHandoverPlayer = players[handoverPlayerIdx];

  // Initialize a new round
  const startNewRoundSetup = () => {
    audio.playPluck(440, 0.4);
    
    // Assign roles randomly
    // Shuffle standard ROLES pool matching exactly active player count
    const activeRoles = ROLES_POOL.slice(0, players.length);
    const shuffledRoles = [...activeRoles].sort(() => Math.random() - 0.5);

    const updatedPlayers = players.map((player, idx) => {
      const assignedRole = shuffledRoles[idx].role;
      return {
        ...player,
        role: assignedRole,
        isRevealed: false,
        currentScore: 0
      };
    });

    setPlayers(updatedPlayers);
    setHandoverPlayerIdx(0);
    setIsSecretCardFlipped(false);
    setSelectedGuessPlayerId(null);
    setShowRamaIntroAlert(true);
    setBotActionMessage('');
    setIsBotThinking(false);
    setPhase('HANDOVER');
  };

  // Skip handovers automatically if current active handover player is a bot
  useEffect(() => {
    if (phase === 'HANDOVER' && activeHandoverPlayer?.isBot) {
      const timer = setTimeout(() => {
        // Auto-complete reveal for bots
        const nextIdx = handoverPlayerIdx + 1;
        if (nextIdx < players.length) {
          setHandoverPlayerIdx(nextIdx);
        } else {
          setPhase('DEDUCTION');
          triggerAutoLogicIfRamaIsBot();
        }
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [phase, handoverPlayerIdx, activeHandoverPlayer]);

  // Handle Rama Bot actions
  const triggerAutoLogicIfRamaIsBot = () => {
    const currentRama = players.find(p => p.role === 'RAMA');
    if (currentRama && currentRama.isBot) {
      setIsBotThinking(true);
      setBotActionMessage('Rama Bot is carefully reading faces and gathering clues...');
      
      setTimeout(() => {
        // Determine a target that isn't Rama themselves
        const validTargets = players.filter(p => p.role !== 'RAMA');
        // Simple heuristic: Rama Bot picks some random target amongst remaining players
        const chosenTarget = validTargets[Math.floor(Math.random() * validTargets.length)];
        
        setBotActionMessage(`Rama Bot plucks a guess! Highlighting ${chosenTarget.name}...`);
        setSelectedGuessPlayerId(chosenTarget.id);
        setIsBotThinking(false);
      }, 2000);
    }
  };

  // Complete handover role viewing
  const handleNextHandover = () => {
    audio.playPluck(550, 0.2);
    const nextIdx = handoverPlayerIdx + 1;
    setIsSecretCardFlipped(false);
    if (nextIdx < players.length) {
      setHandoverPlayerIdx(nextIdx);
    } else {
      setPhase('DEDUCTION');
      triggerAutoLogicIfRamaIsBot();
    }
  };

  // Execute Guess
  const handleRevealGuess = (targetPlayerId: string) => {
    if (!ramaPlayer) return;
    
    const isRamaBot = ramaPlayer.isBot;
    // Rama's guess
    const guessedPlayer = players.find(p => p.id === targetPlayerId);
    if (!guessedPlayer || !sitaPlayer) return;

    const isCorrect = guessedPlayer.role === 'SITA';

    // Apply Rama-Sita scoring algorithms explicitly
    // If Rama correctly identifies Sita: Rama gets +1000, Sita gets 0.
    // If Rama identifies the wrong player: Rama gets 0, Sita gets 1000.
    // Other players retain their assigned card values.
    const updatedPlayers = players.map(player => {
      let scoreThisRound = 0;
      if (player.role === 'RAMA') {
        scoreThisRound = isCorrect ? 1000 : 0;
      } else if (player.role === 'SITA') {
        scoreThisRound = isCorrect ? 0 : 1000;
      } else {
        // Retain assigned card value
        const matchedRoleConf = ROLES_POOL.find(r => r.role === player.role);
        scoreThisRound = matchedRoleConf ? matchedRoleConf.points : 0;
      }

      return {
        ...player,
        currentScore: scoreThisRound,
        totalScore: player.totalScore + scoreThisRound,
        history: [...player.history, { round: currentRoundNumber, role: player.role!, pointsAdded: scoreThisRound }]
      };
    });

    if (isCorrect) {
      audio.playSuccess();
    } else {
      audio.playWrong();
    }

    setPlayers(updatedPlayers);

    // Save round history
    const roundRecord: Round = {
      roundNumber: currentRoundNumber,
      ramaPlayerId: ramaPlayer.id,
      sitaPlayerId: sitaPlayer.id,
      guessedPlayerId: targetPlayerId,
      isCorrect,
      scores: updatedPlayers.reduce((acc, p) => {
        acc[p.id] = p.currentScore;
        return acc;
      }, {} as Record<string, number>)
    };

    setRoundHistory([...roundHistory, roundRecord]);
    setPhase('RESULT');
  };

  // Save match records and user stats to Firestore
  const saveMatchRecordToDatabase = async (finalPlayersState: Player[]) => {
    try {
      const matchId = `match_${Date.now()}`;
      const latestRound = roundHistory[roundHistory.length - 1];
      const wasCorrect = latestRound ? latestRound.isCorrect === true : false;
      const hostPlayer = finalPlayersState.find(p => p.id === '1');
      const hostName = hostPlayer ? hostPlayer.name : 'Unknown Dev';

      const matchRecordObj = {
        id: matchId,
        hostName,
        roundsCount: settings.numberOfRounds,
        wasCorrect,
        scores: finalPlayersState.reduce((acc, p) => {
          acc[p.name] = p.totalScore;
          return acc;
        }, {} as Record<string, number>),
        timestamp: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      };

      // 1. Save match record to global /matches collection
      await setDoc(doc(db, 'matches', matchId), matchRecordObj);

      // 2. If user is logged in, update player stats in global /players collection
      if (currentUser) {
        const playerRef = doc(db, 'players', currentUser.uid);
        
        const myTotalScore = hostPlayer ? hostPlayer.totalScore : 0;
        const maxScoreIdx = finalPlayersState.map(p => p.totalScore);
        const maxScore = Math.max(...maxScoreIdx);
        const didIWin = myTotalScore === maxScore;

        const currentPoints = cloudProfile?.points || 0;
        const currentGoldWins = cloudProfile?.wins || 0;
        const currentGameCount = cloudProfile?.gamesPlayed || 0;

        const nextPoints = currentPoints + myTotalScore;
        const nextWins = currentGoldWins + (didIWin ? 1 : 0);
        const nextPlayed = currentGameCount + 1;
        const nextLevel = Math.floor(nextPoints / 1000) + 1;

        await setDoc(playerRef, {
          id: currentUser.uid,
          username: hostName,
          points: nextPoints,
          gamesPlayed: nextPlayed,
          wins: nextWins,
          level: nextLevel,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        
        console.log("Successfully updated player stats on cloud database!");
      }
    } catch (err) {
      console.error("Error saving match or player stats to database:", err);
    }
  };

  // Move to next round
  const handleProceedToNextRound = () => {
    if (currentRoundNumber < settings.numberOfRounds) {
      setCurrentRoundNumber(currentRoundNumber + 1);
      startNewRoundSetup();
    } else {
      saveMatchRecordToDatabase(players);
      setPhase('SUMMARY');
    }
  };

  // Reset entire Match
  const resetEntireMatch = () => {
    setPlayers(players.map(p => ({
      ...p,
      role: null,
      isRevealed: false,
      currentScore: 0,
      totalScore: 0,
      history: []
    })));
    setCurrentRoundNumber(1);
    setRoundHistory([]);
    setPhase('SETUP');
  };

  // Modify active players
  const handleAddPlayer = () => {
    if (players.length >= 6) return; // Limit to pool size
    const newId = (players.length + 1).toString();
    const isBotName = players.length >= 2;
    const name = isBotName ? `Player ${newId} (Bot)` : `Player ${newId}`;
    setPlayers([...players, {
      id: newId,
      name,
      isBot: isBotName,
      role: null,
      isRevealed: false,
      currentScore: 0,
      totalScore: 0,
      history: []
    }]);
  };

  const handleRemovePlayer = (id: string) => {
    if (players.length <= 3) return; // Strict minimum 3 players based on game constraints
    setPlayers(players.filter(p => p.id !== id));
  };

  const handleToggleBot = (id: string) => {
    setPlayers(players.map(p => {
      if (p.id === id) {
        const nextBotState = !p.isBot;
        return {
          ...p,
          isBot: nextBotState,
          name: nextBotState ? `${p.name.replace(' (Bot)', '')} (Bot)` : p.name.replace(' (Bot)', '')
        };
      }
      return p;
    }));
  };

  const handleUpdatePlayerName = (id: string, newName: string) => {
    setPlayers(players.map(p => {
      if (p.id === id) {
        return { ...p, name: newName };
      }
      return p;
    }));
  };

  return (
    <div className="bg-slate-900 border border-amber-500/20 rounded-2xl p-3.5 sm:p-5 shadow-2xl overflow-hidden relative">
      {/* Decorative Traditional Border Header */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500" />
      
      {/* Title & Stats */}
      <div className="flex justify-between items-center mb-3.5 border-b border-slate-800 pb-2 gap-2">
        <div>
          <span className="text-amber-500 text-[9px] font-mono tracking-wider uppercase block">Traditional Social Deduction</span>
          <h2 className="text-sm font-serif font-black text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
            Ramudu-Sita Simulator
          </h2>
        </div>

        <div className="flex gap-1.5 text-[10px] font-mono">
          <div className="bg-slate-850 px-2 py-1 rounded-md border border-slate-800 flex items-center gap-1 text-slate-300">
            <Users className="w-3 h-3 text-amber-500" />
            <span>{players.length} P</span>
          </div>
          {phase !== 'SETUP' && (
            <div className="bg-slate-850 px-2 py-1 rounded-md border border-yellow-500/25 text-yellow-400 flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              <span>R {currentRoundNumber}/{settings.numberOfRounds}</span>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ==================== 1. SETUP PHASE ==================== */}
        {phase === 'SETUP' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Settings Configuration Column */}
              <div className="md:col-span-4 bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-3">
                <h3 className="text-[11px] font-bold text-amber-500 tracking-wider uppercase">Match Choices</h3>
                
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5 font-mono">Number of Rounds</label>
                  <select 
                    value={settings.numberOfRounds}
                    onChange={(e) => setSettings({ ...settings, numberOfRounds: parseInt(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 text-slate-200 rounded-md p-1.5 text-xs focus:border-amber-500 focus:outline-none font-mono"
                  >
                    <option value={3}>3 Rounds</option>
                    <option value={5}>5 Rounds</option>
                    <option value={10}>10 Rounds</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5 font-mono">Privacy Mode</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => setSettings({ ...settings, privacy: 'PUBLIC' })}
                      className={`text-[10px] py-1 bg-slate-900 rounded font-medium border transition-all ${
                        settings.privacy === 'PUBLIC'
                          ? 'border-amber-500/40 text-amber-400 bg-amber-500/5'
                          : 'border-slate-800 text-slate-480 hover:text-slate-350'
                      }`}
                    >
                      Public
                    </button>
                    <button
                      onClick={() => setSettings({ ...settings, privacy: 'PRIVATE' })}
                      className={`text-[10px] py-1 bg-slate-900 rounded font-medium border transition-all ${
                        settings.privacy === 'PRIVATE'
                          ? 'border-amber-500/40 text-amber-400 bg-amber-500/5'
                          : 'border-slate-800 text-slate-480 hover:text-slate-350'
                      }`}
                    >
                      Private
                    </button>
                  </div>
                </div>

                <div className="bg-amber-500/5 p-2.5 rounded-lg border border-amber-500/10 space-y-1">
                  <span className="text-amber-400 text-[10px] font-bold flex items-center gap-1 uppercase font-serif">
                    <Heart className="w-3 h-3 fill-amber-400/20" /> Rulebook Hook
                  </span>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    Seeker <span className="text-yellow-400 font-medium font-mono">Rama</span> must guess who has the <span className="text-pink-400 font-medium font-mono">Sita</span> card to win 1000 pts. If wrong, Sita gets it!
                  </p>
                </div>
              </div>

              {/* Player Setup Selection Column */}
              <div className="md:col-span-8 bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-bold text-slate-300 tracking-wider uppercase font-mono">Lobby Players</h3>
                  <button
                    onClick={handleAddPlayer}
                    disabled={players.length >= 6}
                    className="text-[10px] px-2.5 py-1 bg-slate-900 hover:bg-slate-850 text-amber-500 hover:text-amber-400 border border-amber-500/15 rounded transition-all disabled:opacity-40 font-mono"
                  >
                    + Add Player
                  </button>
                </div>

                <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-0.5 custom-scrollbar">
                  {players.map((p, idx) => (
                    <div 
                      key={p.id} 
                      className="flex items-center justify-between gap-2 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-850 hover:border-slate-800 transition-all"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="font-mono text-[10px] text-slate-500 w-3">#{idx + 1}</span>
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => handleUpdatePlayerName(p.id, e.target.value)}
                          className="bg-transparent border-b border-transparent hover:border-slate-800 focus:border-amber-500 focus:outline-none text-xs text-slate-200 font-semibold py-0.5 flex-1 min-w-0 max-w-[100px] sm:max-w-[130px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleToggleBot(p.id)}
                          className={`text-[8px] px-1.5 py-0.5 rounded font-mono uppercase tracking-tight transition-all shrink-0 ${
                            p.isBot 
                              ? 'bg-purple-500/15 text-purple-400 border border-purple-500/20' 
                              : 'bg-blue-500/15 text-blue-400 border border-blue-500/20'
                          }`}
                        >
                          {p.isBot ? '🤖 AI' : '👤 Human'}
                        </button>
                      </div>

                      {players.length > 3 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(p.id)}
                          className="p-1 text-slate-500 hover:text-red-400 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded transition-colors shrink-0"
                          title="Remove Player"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-1.5">
                  <button
                    onClick={startNewRoundSetup}
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-slate-950 font-black py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/5 hover:shadow-amber-500/20 transition-all cursor-pointer text-xs"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    Launch Live Simulation
                  </button>
                  <p className="text-[10px] text-center text-slate-500 mt-1.5">
                    Supports 3 to 6 active players. Tap pass-and-play or AI automated test runs!
                  </p>
                </div>
              </div>
            </div>

            {/* Real-time Global Arena Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              
              {/* Leaderboard Column */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-[11px] font-bold text-amber-500 tracking-wider uppercase flex items-center gap-1.5 font-serif">
                    <Award className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" />
                    <span>Devas Global Leaderboard</span>
                  </h3>
                  <span className="text-[8px] px-2 py-0.5 bg-slate-900 border border-slate-800 text-amber-400 rounded font-mono animate-pulse">
                    ONLINE SYNC
                  </span>
                </div>

                <div className="space-y-1 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                  {leaderboard.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-[10px] font-mono">
                      Establishing connection to divine highscores...
                    </div>
                  ) : (
                    leaderboard.map((item, idx) => {
                      const isMe = item.id === currentUser?.uid;
                      return (
                        <div 
                          key={item.id} 
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                            isMe 
                              ? 'bg-amber-500/10 border border-amber-500/30 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.15)]' 
                              : 'bg-slate-900/40 border border-slate-900/10 hover:border-slate-800 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold font-mono text-[10px] text-slate-500 w-4 block text-center">
                              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                            </span>
                            <span className="font-bold truncate text-[11px] text-slate-200">
                              {item.username || 'Anonymous Player'}
                            </span>
                            {isMe && (
                              <span className="text-[7.5px] bg-amber-500 text-slate-950 px-1 rounded font-bold uppercase tracking-wider shrink-0 scale-90">
                                Me
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 font-mono text-[10px] shrink-0 text-right">
                            <span className="text-slate-500">Tier {item.level || 1}</span>
                            <span className="font-bold text-amber-400">{item.points?.toLocaleString() || 0} pts</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Match Archives Column */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-[11px] font-bold text-slate-300 tracking-wider uppercase flex items-center gap-1.5 font-mono">
                    <Database className="w-3.5 h-3.5 text-slate-400" />
                    <span>Real-Time Match Archives</span>
                  </h3>
                  <span className="text-[8px] px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-500 rounded font-mono">
                    PERSISTENT
                  </span>
                </div>

                <div className="space-y-1.5 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                  {recentMatches.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-[10px] font-mono">
                      Awaiting first documented showdown...
                    </div>
                  ) : (
                    recentMatches.map((match) => (
                      <div 
                        key={match.id} 
                        className="bg-slate-900/20 border border-slate-900 px-2.5 py-2.5 rounded-lg text-xs space-y-1.5"
                      >
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="font-bold text-amber-400 truncate max-w-[140px]">
                            ⚔️ Hosted by {match.hostName || 'AstraDev'}
                          </span>
                          <span className="text-[8px] text-slate-500 font-mono">
                            {match.timestamp}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <div className="text-[9px] text-slate-400">
                            {match.roundsCount} Rounds Match
                          </div>
                          <div>
                            {match.wasCorrect ? (
                              <span className="text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded text-[8.5px]">Rama Found Sita! ✅</span>
                            ) : (
                              <span className="text-rose-450 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded text-[8.5px]">Sita Unfound! ❌</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {/* ==================== 2. Handovers / Secret Roles ==================== */}
        {phase === 'HANDOVER' && activeHandoverPlayer && (
          <motion.div
            key="handover"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex flex-col items-center justify-center py-6 text-center space-y-6"
          >
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-850 max-w-sm w-full shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 to-indigo-500" />
              
              <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto mb-4">
                <Users className="w-5 h-5 text-slate-400" />
              </div>

              <span className="text-xs uppercase font-mono text-slate-400 tracking-widest block mb-1">
                Security Handover Screen
              </span>
              <h3 className="text-xl font-serif text-slate-200 font-bold mb-4">
                Pass Device To:{' '}
                <span className="text-yellow-400 whitespace-nowrap">{activeHandoverPlayer.name}</span>
              </h3>

              {!activeHandoverPlayer.isBot ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    To keep the game fair, other players should look away. Tap to privately inspect your divine assignment!
                  </p>

                  <div className="relative h-44 w-full perspective-1000 my-6">
                    <motion.div
                      className="w-full h-full relative cursor-pointer"
                      onClick={() => {
                        audio.playFlip();
                        setIsSecretCardFlipped(!isSecretCardFlipped);
                      }}
                      animate={{ rotateY: isSecretCardFlipped ? 180 : 0 }}
                      transition={{ duration: 0.5 }}
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {/* CARD FRONT (Face down) */}
                      <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 rounded-xl border-2 border-slate-800 flex flex-col items-center justify-center p-4 backface-hidden shadow-lg">
                        <div className="w-14 h-14 rounded-full border border-amber-500/20 bg-amber-500/5 flex items-center justify-center mb-2">
                          <Eye className="w-6 h-6 text-amber-500 animate-pulse" />
                        </div>
                        <span className="text-xs font-mono text-amber-500 font-medium">Tap to Reveal Your Card</span>
                      </div>

                      {/* CARD BACK (Face up - revealed role) */}
                      <div 
                        className={`absolute inset-0 bg-gradient-to-br ${ROLES_POOL.find(r => r.role === activeHandoverPlayer.role)?.color} rounded-xl border-2 ${ROLES_POOL.find(r => r.role === activeHandoverPlayer.role)?.borderColor} flex flex-col items-center justify-center p-4 shadow-xl transform rotateY-180 backface-hidden`}
                      >
                        <span className="text-[10px] tracking-widest font-mono text-white/70 uppercase">My Alignment</span>
                        <h4 className="text-lg font-serif font-black text-white mt-1">
                          {ROLES_POOL.find(r => r.role === activeHandoverPlayer.role)?.name}
                        </h4>
                        <span className="text-xs italic text-white/90 font-medium block mt-0.5">
                          {ROLES_POOL.find(r => r.role === activeHandoverPlayer.role)?.title}
                        </span>
                        <p className="text-[10px] text-white/80 leading-tight mt-3 text-center px-2">
                          {ROLES_POOL.find(r => r.role === activeHandoverPlayer.role)?.description}
                        </p>
                      </div>
                    </motion.div>
                  </div>

                  <button
                    onClick={handleNextHandover}
                    disabled={!isSecretCardFlipped}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-300 font-medium text-sm rounded-lg border border-slate-800 hover:border-slate-700 flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                  >
                    I Have Secretly Viewed Click Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="py-6 flex flex-col items-center space-y-3">
                  <div className="w-8 h-8 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                    <span className="text-xs">🤖</span>
                  </div>
                  <p className="text-xs text-purple-400 font-mono animate-pulse">
                    Bot player &quot;{activeHandoverPlayer.name}&quot; has secretly memorized their card assignment...
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ==================== 3. SEARCH & DEDUCTION ==================== */}
        {phase === 'DEDUCTION' && ramaPlayer && (
          <motion.div
            key="deduction"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Banner announcement */}
            <div className="bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-transparent p-4 rounded-xl border border-yellow-500/20 flex flex-wrap gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-100 font-serif">
                    Rama has stood up: <span className="text-amber-400">{ramaPlayer.name}</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Your goal is to find the divine <span className="text-rose-400 font-medium">Sita</span> among the remaining players.
                  </p>
                </div>
              </div>

              {ramaPlayer.isBot && (
                <div className="flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-lg text-xs text-purple-400 font-mono">
                  <span>🤖 Bot Rama Active</span>
                </div>
              )}
            </div>

            {/* AI Decision thoughts */}
            {botActionMessage && (
              <div className="bg-purple-950/20 p-4 rounded-xl border border-purple-900/40 text-xs text-purple-300 font-mono flex items-center gap-3">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-purple-500 border-t-transparent" />
                <p>{botActionMessage}</p>
              </div>
            )}

            {/* Selection Grid */}
            <div className="space-y-2.5">
              <h3 className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase font-mono">
                Observe Players & Guess
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {players.map((p) => {
                  const isRamaHimself = p.id === ramaPlayer.id;
                  const isTargetGuessed = selectedGuessPlayerId === p.id;
                  
                  return (
                    <div
                      key={p.id}
                      onClick={() => {
                        if (isRamaHimself || ramaPlayer.isBot) return;
                        audio.playPluck(380, 0.2);
                        setSelectedGuessPlayerId(p.id);
                      }}
                      className={`relative min-h-[95px] sm:min-h-[110px] rounded-xl p-2.5 border transition-all flex flex-col justify-between cursor-pointer group ${
                        isRamaHimself 
                          ? 'bg-slate-900/40 border-slate-800 opacity-60 pointer-events-none'
                          : isTargetGuessed
                            ? 'bg-amber-500/10 border-amber-400 shadow-md shadow-amber-500/5'
                            : 'bg-slate-950 border-slate-850 hover:border-slate-800'
                      }`}
                    >
                      {/* Badge identifier */}
                      <div className="flex justify-between items-start">
                        <span className="text-[9px] font-mono text-slate-500">#{p.id}</span>
                        {isRamaHimself ? (
                          <span className="text-[8.5px] bg-amber-500/10 text-amber-500 border border-amber-500/25 px-1 py-0.2 rounded font-mono">
                            RAMA
                          </span>
                        ) : p.isBot ? (
                          <span className="text-[9px]">🤖 AI</span>
                        ) : null}
                      </div>

                      <div className="my-1.5 text-center">
                        <p className={`text-xs font-bold ${isTargetGuessed ? 'text-amber-400' : 'text-slate-300'}`}>
                          {p.name}
                        </p>
                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">
                          {isRamaHimself ? 'The Seeker' : 'Active Target'}
                        </p>
                      </div>

                      {/* State footer visual */}
                      <div className="mt-1.5 text-center pt-1.5 border-t border-slate-900">
                        {isRamaHimself ? (
                          <span className="text-[9px] text-slate-500">Exempt</span>
                        ) : isTargetGuessed ? (
                          <span className="text-[9px] text-amber-500 font-bold animate-pulse">🎯 Selected</span>
                        ) : (
                          <span className="text-[9px] text-slate-600 group-hover:text-slate-400 transition-colors">Nominate</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Panel */}
            <div className="flex justify-end pt-4 border-t border-slate-850 gap-3">
              <button
                disabled={!selectedGuessPlayerId}
                onClick={() => handleRevealGuess(selectedGuessPlayerId!)}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 font-bold text-sm rounded-lg shadow-md hover:from-amber-600 transition-all disabled:opacity-45"
              >
                Confirm Guess / Lock Choice
              </button>
            </div>
          </motion.div>
        )}

        {/* ==================== 4. ROUND RESULT ==================== */}
        {phase === 'RESULT' && ramaPlayer && sitaPlayer && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Headline Card */}
            {roundHistory.length > 0 && (
              (() => {
                const lastHistory = roundHistory[roundHistory.length - 1];
                const wasCorrect = lastHistory.isCorrect;
                return (
                  <div className={`p-6 rounded-2xl border text-center relative overflow-hidden ${
                    wasCorrect 
                      ? 'bg-teal-950/20 border-teal-500/30 text-teal-200' 
                      : 'bg-rose-950/20 border-rose-500/30 text-rose-200'
                  }`}>
                    {/* Floating icons */}
                    <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-3 bg-slate-900 border border-slate-800">
                      {wasCorrect ? (
                        <UserCheck className="w-7 h-7 text-teal-400" />
                      ) : (
                        <ShieldAlert className="w-7 h-7 text-rose-400 animate-bounce" />
                      )}
                    </div>

                    <span className="text-xs uppercase font-mono tracking-widest text-slate-400 block mb-1">
                      DEDUCTION RESOLUTION
                    </span>
                    <h3 className="text-2xl font-serif font-black mb-2">
                      {wasCorrect ? 'SITA HAS BEEN IDENTIFIED!' : 'RAMA WAS MISLED!'}
                    </h3>
                    <p className="text-sm max-w-md mx-auto text-slate-300">
                      {wasCorrect 
                        ? `${ramaPlayer.name} correctly isolated Sita. Sita receives 0 pts, but Rama is rewarded 1000 pts!`
                        : `${ramaPlayer.name} failed to find Sita. Sita receives +1000, and Rama scores 0!`
                      }
                    </p>
                  </div>
                );
              })()
            )}

            {/* Revealed Cards Lineup */}
            <div className="space-y-2.5">
              <h3 className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase font-mono">
                Complete Round Hands Revealed
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {players.map((p) => {
                  const roleConfig = ROLES_POOL.find(r => r.role === p.role);
                  const earns = p.currentScore;
                  const isGuessTarget = roundHistory[roundHistory.length - 1]?.guessedPlayerId === p.id;

                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl p-2.5 border bg-slate-950 flex flex-col justify-between relative overflow-hidden transition-all ${
                        isGuessTarget ? 'ring-2 ring-yellow-500' : 'border-slate-850'
                      }`}
                    >
                      {/* Small crown on top ranked cards */}
                      {p.role === 'SITA' && (
                        <div className="absolute top-1.5 right-1.5 text-xs text-rose-400">
                          <Heart className="w-3 h-3 fill-rose-500/20" />
                        </div>
                      )}
                      {p.role === 'RAMA' && (
                        <div className="absolute top-1.5 right-1.5 text-xs text-amber-400">
                          <Crown className="w-3 h-3 fill-amber-500/20" />
                        </div>
                      )}

                      <div>
                        <span className="text-[9px] font-mono text-slate-500">#{p.id} {p.name}</span>
                        <h4 className={`text-xs font-serif font-bold mt-1.5 ${
                          p.role === 'RAMA' ? 'text-amber-400' : p.role === 'SITA' ? 'text-rose-400' : 'text-slate-300'
                        }`}>
                          {roleConfig?.name.split(' (')[0]}
                        </h4>
                        <span className="text-[9px] text-slate-500 font-mono block">
                          {roleConfig?.title}
                        </span>
                      </div>

                      <div className="mt-2.5 pt-1.5 border-t border-slate-900 flex justify-between items-center text-[9px] font-mono">
                        <span className="text-slate-500">Earn</span>
                        <span className={`font-semibold ${earns > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          +{earns}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Next step buttons */}
            <div className="flex justify-between items-center bg-slate-950 p-4 rounded-xl border border-slate-850">
              <button
                onClick={resetEntireMatch}
                className="text-xs px-4 py-2 bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-755 rounded transition-colors"
              >
                Abrupt Match Reset
              </button>

              <button
                onClick={handleProceedToNextRound}
                className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 font-bold text-sm rounded transition-all"
              >
                {currentRoundNumber < settings.numberOfRounds ? 'Next Round Setup' : 'Match Leaderboard Summary'}
              </button>
            </div>
          </motion.div>
        )}

        {/* ==================== 5. MATCH CONCLUDING SUMMARY ==================== */}
        {phase === 'SUMMARY' && (
          <motion.div
            key="summary"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6"
          >
            {/* Podium Visual rendering high rankings */}
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 text-center space-y-4">
              <div className="flex justify-center mb-1">
                <Trophy className="w-12 h-12 text-yellow-400 animate-pulse" />
              </div>

              <span className="text-xs uppercase font-mono tracking-widest text-amber-500 block">
                TOURNAMENT CHAMPIONS
              </span>
              <h3 className="text-2xl font-serif text-slate-100 font-bold">
                Ramudu Sita Divine Standings
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-lg mx-auto pt-1">
                {[...players].sort((a, b) => b.totalScore - a.totalScore).slice(0, 3).map((p, rank) => {
                  const colors = [
                    'bg-slate-950 border-yellow-400/80 text-yellow-400 shadow-yellow-500/5',
                    'bg-slate-950 border-slate-300/80 text-slate-300 shadow-slate-500/5',
                    'bg-slate-950 border-amber-600/80 text-amber-600 shadow-amber-700/5'
                  ];
                  return (
                    <div 
                      key={p.id} 
                      className={`p-2.5 rounded-xl border flex flex-col justify-between relative shadow-md ${colors[rank]}`}
                    >
                      <div className="absolute top-1.5 left-1.5 w-4 h-4 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-[8px] font-mono">
                        {rank + 1}
                      </div>
                      
                      <div className="my-2 text-center">
                        <p className="text-xs font-bold text-white tracking-wide truncate">{p.name}</p>
                        <p className="text-[10px] mt-0.5 opacity-90">{p.totalScore} pts</p>
                      </div>

                      <div className="text-[8px] uppercase font-mono py-0.5 rounded bg-slate-900/60 text-center font-bold">
                        {rank === 0 ? '🏆 1st Champion' : rank === 1 ? '🥈 2nd place' : '🥉 3rd place'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Standard Scoreboard List */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-slate-300 tracking-wider uppercase font-serif">
                Consolidated Match Performance Summary
              </h3>

              <div className="divide-y divide-slate-900">
                {[...players].sort((a, b) => b.totalScore - a.totalScore).map((p, idx) => (
                  <div key={p.id} className="flex justify-between items-center py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500 font-mono text-xs">#{idx + 1}</span>
                      <div>
                        <span className="font-semibold text-slate-200">{p.name}</span>
                        <div className="flex gap-1 items-center mt-0.5">
                          <span className={`text-[9px] px-1 py-0.2 rounded font-mono ${p.isBot ? 'bg-purple-500/10 text-purple-400 border border-purple-500/10' : 'bg-slate-900 text-slate-400'}`}>
                            {p.isBot ? 'BOT' : 'HUMAN'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-amber-400 font-mono">{p.totalScore} pts</span>
                      <p className="text-[10px] text-slate-500">Over {settings.numberOfRounds} rounds of play</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action panel */}
            <div className="flex justify-center gap-4">
              <button
                onClick={resetEntireMatch}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 font-bold text-sm rounded-lg hover:from-amber-600 transition-all shadow-md shadow-amber-500/10"
              >
                Play New Match
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
