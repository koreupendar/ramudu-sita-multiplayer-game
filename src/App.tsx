/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gamepad2, FileText, Shield, Smartphone, Battery, 
  Wifi, Flame, Clock, Monitor, Volume2, Users, BookOpen, Layers, Edit2
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import GameBoard from './components/GameBoard';
import GuildDashboard from './components/GuildDashboard';
import { audio } from './components/AudioEngine';

export default function App() {
  const [activeWorkspace, setActiveWorkspace] = useState<'SIMULATOR' | 'GUILD'>('SIMULATOR');
  const [layoutMode, setLayoutMode] = useState<'DESKTOP' | 'MOBILE_SHELL'>(
    Capacitor.isNativePlatform() ? 'MOBILE_SHELL' : 'DESKTOP'
  );

  // Native back button handling via Capacitor App plugin
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let listenerHandle: { remove: () => void } | null = null;

    CapApp.addListener('backButton', () => {
      if (activeWorkspace !== 'SIMULATOR') {
        audio.playPluck(500, 0.3);
        setActiveWorkspace('SIMULATOR');
      } else {
        CapApp.exitApp();
      }
    }).then(handle => {
      if (active) {
        listenerHandle = handle;
      } else {
        handle.remove();
      }
    });

    return () => {
      active = false;
      if (listenerHandle) {
        listenerHandle.remove();
      }
    };
  }, [activeWorkspace]);

  // Real-time Nickname customization state globally lifted
  const [myUsername, setMyUsername] = useState<string>(() => {
    return localStorage.getItem('ramudu_username') || `AstraDev_${Math.floor(100 + Math.random() * 900)}`;
  });

  // Simulated current time for the device header
  const [currentTimeString, setCurrentTimeString] = useState('');
  useEffect(() => {
    setCurrentTimeString(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    const timer = setInterval(() => {
      setCurrentTimeString(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleWorkspaceChange = (workspace: 'SIMULATOR' | 'GUILD') => {
    audio.playPluck(500, 0.3);
    setActiveWorkspace(workspace);
  };

  const toggleLayoutMode = (mode: 'DESKTOP' | 'MOBILE_SHELL') => {
    audio.playPluck(600, 0.25);
    setLayoutMode(mode);
  };

  // If layoutMode === 'DESKTOP', render the laptop full-screen responsive webapp
  if (layoutMode === 'DESKTOP') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col select-none selection:bg-amber-500/20 selection:text-amber-300 relative overflow-x-hidden">
        {/* Background Ambience / Cosmic Space Backing */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-indigo-950/20 to-slate-950 pointer-events-none" />

        {/* WEBAPP MASTER HEADER (Sticky, Glassmorphism, Widescreen Responsive) */}
        <header className="w-full border-b border-slate-900 bg-slate-950/95 backdrop-blur-md sticky top-0 z-50 px-4 md:px-8 py-3.5 flex flex-col md:flex-row justify-between items-center gap-4 shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="text-2xl bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">🕉️</div>
            <div>
              <h1 className="text-lg md:text-xl font-serif font-black tracking-wider text-transparent bg-gradient-to-r from-amber-400 to-yellow-250 bg-clip-text">
                RAMUDU SITA
              </h1>
              <p className="text-[10px] text-slate-500 font-mono tracking-widest uppercase">Multiplayer Web Platform</p>
            </div>
          </div>

          {/* Workspace Central Pill Navigation */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-full border border-slate-800/80 shadow-md">
            <button
              onClick={() => handleWorkspaceChange('SIMULATOR')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeWorkspace === 'SIMULATOR'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Play</span>
            </button>

            <button
              onClick={() => handleWorkspaceChange('GUILD')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeWorkspace === 'GUILD'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Guild</span>
            </button>
          </div>

          {/* View Mode Selectors */}
          <div className="flex items-center gap-3">
            {/* Real-time Node Display in Header */}
            <div className="flex items-center gap-2 bg-slate-900/60 px-3.5 py-1.5 rounded-xl border border-slate-800/80 transition-colors">
              <span className="text-slate-500 font-mono text-[9px] uppercase tracking-wide shrink-0">Node ID:</span>
              <span className="text-emerald-400 font-black tracking-tight text-xs truncate max-w-[110px]">{myUsername}</span>
            </div>

            {/* Device toggle panel */}
            <div className="flex items-center p-1 bg-slate-900 rounded-xl border border-slate-800">
              <button
                onClick={() => toggleLayoutMode('DESKTOP')}
                className={`p-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-all ${
                  layoutMode === 'DESKTOP' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Fullscreen Laptop Mode"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[10px] uppercase">Widescreen</span>
              </button>
              <button
                onClick={() => toggleLayoutMode('MOBILE_SHELL')}
                className={`p-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-all ${
                  layoutMode === 'MOBILE_SHELL' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Smartphone Shell Mode"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[10px] uppercase">Phone View</span>
              </button>
            </div>
          </div>
        </header>

        {/* MAIN SCREEN GRID PANELS */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6 flex flex-col lg:flex-row gap-6 relative z-10 overflow-y-auto">
          
          {/* Dynamic active screen center stage */}
          <div className="flex-1 min-w-0 bg-slate-900/30 border border-slate-900/80 rounded-3xl p-5 backdrop-blur-md shadow-2xl relative">
            <AnimatePresence mode="wait">
              {activeWorkspace === 'SIMULATOR' ? (
                <motion.div
                  key="desktop-sim"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  <GameBoard />
                </motion.div>
              ) : (
                <motion.div
                  key="desktop-guild"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  <GuildDashboard myUsername={myUsername} setMyUsername={setMyUsername} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* SIDEBAR SIDE PANEL (Sastra lore + Cheatsheet Hierarchy + Active telemetry) */}
          <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-5 select-none text-slate-200">
            
            {/* Quick Rule cheatsheet summary card */}
            <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-850 shadow-md">
              <h3 className="text-xs uppercase font-bold tracking-widest text-slate-400 border-b border-slate-800 pb-2 mb-3.5 flex items-center justify-between">
                <span>Card Value Hierarchy</span>
                <BookOpen className="w-3.5 h-3.5 text-amber-500" />
              </h3>
              
              <div className="space-y-2.5 font-mono text-[11px]">
                <div className="flex justify-between items-center bg-amber-500/5 px-2.5 py-1.5 rounded border border-amber-500/10">
                  <span className="text-amber-400 font-bold">1. Rama (రాముడు)</span>
                  <span className="text-slate-300 font-black font-serif">1005 pts</span>
                </div>
                <div className="flex justify-between items-center bg-orange-500/5 px-2.5 py-1.5 rounded border border-orange-500/10">
                  <span className="text-orange-400 font-bold">2. Hanuman (హనుమంతుడు)</span>
                  <span className="text-slate-300 font-black font-serif">900 pts</span>
                </div>
                <div className="flex justify-between items-center bg-blue-500/5 px-2.5 py-1.5 rounded border border-blue-500/10">
                  <span className="text-blue-400 font-bold">3. Lakshmana (లక్ష్మణుడు)</span>
                  <span className="text-slate-300 font-black font-serif">800 pts</span>
                </div>
                <div className="flex justify-between items-center bg-emerald-500/5 px-2.5 py-1.5 rounded border border-emerald-500/10">
                  <span className="text-emerald-400 font-bold">4. Bharata (భరతుడు)</span>
                  <span className="text-slate-300 font-black font-serif">700 pts</span>
                </div>
                <div className="flex justify-between items-center bg-purple-500/5 px-2.5 py-1.5 rounded border border-purple-500/10">
                  <span className="text-purple-400 font-bold">5. Ravana (రావణుడు)</span>
                  <span className="text-slate-300 font-black font-serif">300 pts</span>
                </div>
                <div className="flex justify-between items-center bg-pink-500/5 px-2.5 py-1.5 rounded border border-pink-500/10 font-bold">
                  <span className="text-pink-400">6. Sita (సీత)</span>
                  <span className="text-slate-300 font-black font-serif">Secret / 1000 pts</span>
                </div>
              </div>
              
              <p className="mt-3.5 text-[9px] text-slate-500 leading-normal font-sans">
                * Rama must guess Sita. If correct, Rama gets 1000, Sita gets 0. If wrong, Rama gets 0, Sita gets 1000. All others retain card values.
              </p>
            </div>

          </aside>

        </main>

        {/* DESKTOP GLOBAL COMPLIANT FOOTER */}
        <footer className="w-full border-t border-slate-900 bg-slate-950/80 z-25 py-3.5 px-6 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-2 text-[10px] text-slate-500 font-mono shrink-0 select-none">
          <div>
            <span>© 2026 RAMUDU SITA SOCIAL ENGINE • ALL DHARMIC RIGHTS RESERVED</span>
          </div>
          <div className="flex gap-4">
            <span className="text-amber-500/70 hover:text-amber-400 cursor-pointer font-bold" onClick={() => toggleLayoutMode('MOBILE_SHELL')}>MOBILE PREVIEW SHELL</span>
            <span>•</span>
            <span>FPS: 60 / LOCAL ENCRYPTED ENGINE</span>
          </div>
        </footer>
      </div>
    );
  }

  // Otherwise, if layoutMode === 'MOBILE_SHELL', render the smartphone shell configuration
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col items-center justify-center p-0 md:p-6 select-none selection:bg-amber-500/20 selection:text-amber-300 relative">
      
      {/* Background Ambience / Celestial Space Backing */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-indigo-950/30 to-slate-950 pointer-events-none" />

      {/* Dynamic Header Float for layout mode switcher on wide screens outside the phone */}
      <div className="hidden md:flex absolute top-4 right-4 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-800/80 z-50 items-center gap-2 shadow-lg">
        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 px-2 font-bold">Simulator Device:</span>
        <button
          onClick={() => toggleLayoutMode('DESKTOP')}
          className="p-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1 bg-slate-850 hover:bg-slate-750 text-amber-400 text-[10px] uppercase font-bold"
          title="Switch to laptop view"
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>Widescreen Webapp</span>
        </button>
      </div>

      {/* SMARTPHONE DEVICE OUTER SHELL (Fluidly unlocks full-screen on mobile viewports) */}
      <div className="w-full max-w-[430px] h-full md:h-[860px] bg-slate-900 md:rounded-[40px] md:border-[10px] md:border-slate-800 flex flex-col relative md:shadow-2xl overflow-hidden md:ring-4 md:ring-slate-800/20 z-10">
        
        {/* Physical Camera Notch Simulation (Only on desktop screens) */}
        {!Capacitor.isNativePlatform() && (
          <div className="hidden md:block absolute top-0 left-1/2 -translate-x-1/2 w-40 h-6 bg-slate-800 rounded-b-2xl z-50">
            <div className="absolute left-1/2 top-1.5 -translate-x-1/2 w-4 h-4 rounded-full bg-slate-950 border border-slate-900" />
          </div>
        )}

        {/* Dynamic Mobile Status Bar header */}
        {!Capacitor.isNativePlatform() && (
          <div className="bg-slate-950 px-6 pt-3 pb-2 flex justify-between items-center text-[11px] font-semibold text-slate-400 font-mono select-none z-40 relative">
            <span>{currentTimeString}</span>
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-slate-300" />
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-500">5G LTE</span>
              <Battery className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
            </div>
          </div>
        )}

        {/* Global Hub Navigation & Content (Fills the phone chassis) */}
        <div className="flex-1 overflow-y-auto flex flex-col bg-slate-950 relative scrollbar-thin">
          
          {/* Internal App Navigation Header */}
          <header className="px-4 pt-4 pb-2 border-b border-slate-900 flex justify-between items-center bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <span className="text-xl">🕉️</span>
              <div>
                <h1 className="text-sm font-serif font-black tracking-wider text-transparent bg-gradient-to-r from-amber-400 to-yellow-250 bg-clip-text">
                  RAMUDU SITA
                </h1>
                <p className="text-[9px] text-slate-500 font-mono tracking-widest uppercase">Traditional Edition</p>
              </div>
            </div>

            {/* Quick Toggle for layout directly inside the header for testing on mobile views */}
            {!Capacitor.isNativePlatform() && (
              <button 
                onClick={() => toggleLayoutMode('DESKTOP')}
                className="md:hidden flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-md text-[8px] text-amber-500 font-bold uppercase tracking-wider cursor-pointer"
              >
                <Monitor className="w-2.5 h-2.5 text-amber-500" />
                <span>Full Desktop</span>
              </button>
            )}

            <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full text-[9px] text-amber-500 font-bold font-serif uppercase tracking-wider">
              <Flame className="w-3 h-3 text-red-500" />
              <span>LIVE</span>
            </div>
          </header>

          {/* Core Workspace Viewports */}
          <main className="flex-1 p-4 pb-12">
            <AnimatePresence mode="wait">
              {activeWorkspace === 'SIMULATOR' ? (
                <motion.div
                  key="sim"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <GameBoard />
                </motion.div>
              ) : (
                <motion.div
                  key="guild"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <GuildDashboard myUsername={myUsername} setMyUsername={setMyUsername} />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

        </div>

        {/* Dynamic Mobile OS Bottom Dock Navigation Bar - Anchored persistently */}
        <nav className="bg-slate-900 border-t border-slate-800/80 py-3 pb-6 md:pb-5 px-3 flex justify-around items-center z-40 shrink-0 select-none">
          <button
            onClick={() => handleWorkspaceChange('SIMULATOR')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all ${
              activeWorkspace === 'SIMULATOR' ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Gamepad2 className="w-5 h-5" />
            <span className="text-[9px] font-bold uppercase tracking-wider">Play</span>
          </button>

          <button
            onClick={() => handleWorkspaceChange('GUILD')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all ${
              activeWorkspace === 'GUILD' ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Shield className="w-5 h-5" />
            <span className="text-[9px] font-bold uppercase tracking-wider">Guild</span>
          </button>
        </nav>

        {/* Simulated Physical Bottom Indicator bar (Only on desktop smartphones screens) */}
        {!Capacitor.isNativePlatform() && (
          <div className="hidden md:block absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 bg-slate-700/80 rounded-full z-50 pointer-events-none" />
        )}

      </div>
    </div>
  );
}
