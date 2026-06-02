import React, { useEffect, useState } from "react";
import { Shield, Trophy, Terminal } from "lucide-react";
import logo from "../public/LoopsBlack.png?url";
import { VideoAnalyzer } from "./components/VideoAnalyzer";
import { GameMode } from "./components/GameMode";
import { Leaderboard } from "./components/Leaderboard";
import { ProtectedAdminRoute } from "./components/ProtectedAdminRoute";
import { motion, AnimatePresence } from "motion/react";
import { Routes, Route, Link, useLocation, Navigate } from "react-router-dom";
import { apiBase, getAssetUrl } from "./lib/api";

declare global {
  interface Window {
    gtag: (command: string, id: string, config?: any) => void;
  }
}

export default function App() {
  const location = useLocation();
  const activeView = location.pathname === "/" ? "game" : location.pathname.slice(1);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [isIntroScreen, setIsIntroScreen] = useState(true);
  const [gameKey, setGameKey] = useState(0);

  // Fetch marketing/background settings
  useEffect(() => {
    fetch(`${apiBase}/settings`)
      .then(res => res.json())
      .then(data => setSettings(data))
      .catch(err => console.error("Error loading settings:", err));
  }, [location.pathname]);

  // Track page views on route changes
  useEffect(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('config', 'G-2HQRKZ73P6', {
        page_path: location.pathname + location.search,
      });
    }
  }, [location]);

  const showCustomBg = isIntroScreen && location.pathname === "/";
  const hideNavbar = showCustomBg;
  const isCustomBg = showCustomBg && !!settings.bg_source_url;
  const bgType = isCustomBg ? (settings.bg_source_type || "image") : "image";
  const bgUrl = isCustomBg 
    ? settings.bg_source_url 
    : "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?q=80&w=2574&auto=format&fit=crop";
  const bgClass = isCustomBg 
    ? "w-full h-full object-cover opacity-100" 
    : "w-full h-full object-cover opacity-10 grayscale brightness-50";


  return (
    <div className="h-[100dvh] w-full flex flex-col font-sans selection:bg-brand-purple/20 selection:text-brand-purple bg-brand-bg overflow-hidden relative">
      {/* Background Layer */}
      <div className="fixed inset-0 z-0 overflow-hidden bg-white">
        {isCustomBg && (
          bgType === "video" && getYouTubeId(bgUrl) ? (
            <iframe
              key={`yt-${getYouTubeId(bgUrl)}`}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none w-[100vw] h-[56.25vw] min-h-[100vh] min-w-[177.77vh] scale-105"
              src={`https://www.youtube.com/embed/${getYouTubeId(bgUrl)}?autoplay=1&mute=1&loop=1&playlist=${getYouTubeId(bgUrl)}&controls=0&showinfo=0&rel=0&enablejsapi=1&iv_load_policy=3&modestbranding=1`}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          ) : bgType === "video" ? (
            <video 
              key={`vid-${bgUrl}`}
              src={getAssetUrl(bgUrl)} 
              className={bgClass}
              muted
              loop
              autoPlay
              playsInline
            />
          ) : (
            <img 
              key={`img-${bgUrl}`}
              src={getAssetUrl(bgUrl)} 
              alt="Technical Background"
              className={bgClass}
            />
          )
        )}
      </div>

      {/* Animated Background System */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Shifting Mesh Grid */}
        <div 
          className="absolute inset-0 opacity-[0.03]" 
          style={{ 
            backgroundImage: `linear-gradient(#4f46e5 1px, transparent 1px), linear-gradient(90deg, #4f46e5 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }} 
        />
        
        {/* Secondary Pulsing Grid */}
        <motion.div 
          animate={{ x: [0, -20, 0], y: [0, -20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 opacity-[0.02]" 
          style={{ 
            backgroundImage: `linear-gradient(#ec4899 1px, transparent 1px), linear-gradient(90deg, #ec4899 1px, transparent 1px)`,
            backgroundSize: '80px 80px'
          }} 
        />

        {/* Primary Neural Orb */}
        <motion.div 
          animate={{
            x: [-100, 100, -100],
            y: [-100, 150, -100],
            scale: [1, 1.4, 1],
            rotate: [0, 90, 0]
          }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[10%] -left-[5%] w-[60vw] h-[60vw] bg-gradient-to-br from-brand-purple/10 to-indigo-500/5 blur-[80px] rounded-[40%] opacity-40 will-change-transform gpu-accelerate"
        />

        {/* Secondary Data Orb */}
        <motion.div 
          animate={{
            x: [100, -150, 100],
            y: [150, -100, 150],
            scale: [1.2, 0.9, 1.2],
            rotate: [0, -45, 0]
          }}
          transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-[15%] -right-[10%] w-[70vw] h-[70vw] bg-gradient-to-tr from-brand-pink/10 to-rose-400/5 blur-[100px] rounded-full opacity-30 will-change-transform gpu-accelerate"
        />

        {/* Floating Forensic Elements */}
        <motion.div 
          animate={{
            opacity: [0.1, 0.3, 0.1],
            scale: [0.8, 1, 0.8],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[40%] left-[30%] w-[30vh] h-[30vh] border-[40px] border-indigo-400/5 blur-[80px] rounded-full"
        />

        {/* Scanning Light Sweep - Simplified */}
        <motion.div 
          animate={{ top: ['-20%', '120%'] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute inset-x-0 h-[20vh] bg-gradient-to-b from-transparent via-brand-purple/[0.02] to-transparent pointer-events-none"
        />
      </div>

      {/* Header */}
      {!hideNavbar && (
        <header className="bg-white/80 backdrop-blur-md shrink-0 z-50 border-b border-slate-100/50">
          <div className="max-w-7xl mx-auto flex items-center justify-between h-12 md:h-16 px-4 md:px-8">
            <div className="flex items-center gap-6 lg:gap-12">
              {/* Logo */}
              <Link 
                to="/" 
                onClick={() => {
                  setGameKey(prev => prev + 1);
                  setIsIntroScreen(true);
                }}
                className="flex items-center gap-2 cursor-pointer"
              >
                <img src={logo} alt="Loops AI Logo" className="h-6 md:h-8 w-auto object-contain" />
              </Link>
              
              {/* Navigation - Hidden on mobile, shown on md+ */}
              <nav className="hidden md:flex items-center gap-6 lg:gap-8">
                {[].map((item) => (
                  <Link
                    key={item.id}
                    to={item.path}
                    className={`text-sm font-bold uppercase tracking-wider transition-all relative py-2 ${
                      activeView === item.id 
                      ? "text-brand-purple" 
                      : "text-slate-400 hover:text-brand-purple"
                    }`}
                  >
                    {item.label}
                    {activeView === item.id && (
                      <motion.div 
                        layoutId="nav-underline"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-purple rounded-full"
                      />
                    )}
                  </Link>
                ))}
              </nav>
            </div>
            
            <div className="flex items-center gap-3 md:gap-6">
            </div>
          </div>
        </header>
      )}

      {/* Mobile Nav Top Bar / Placeholder for spacing */}
      <div className="md:hidden flex-none"></div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 md:px-8 relative z-10 overflow-hidden flex flex-col min-h-0">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="w-full flex-1 flex flex-col min-h-0"
              >
                <GameMode 
                  key={gameKey}
                  onShowLeaderboard={() => {}} 
                  onGameStateChange={(state) => setIsIntroScreen(state === "intro")} 
                />
              </motion.div>
            } />
            <Route path="/leaderboard" element={
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="w-full flex-1 flex flex-col min-h-0"
              >
                <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar min-h-0 pt-4 md:pt-8 pb-4 md:pb-8"><Leaderboard /></div>
              </motion.div>
            } />
            <Route path="/admin" element={
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="w-full flex-1 flex flex-col min-h-0"
              >
                <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar min-h-0 pt-4 md:pt-8 pb-4 md:pb-8"><ProtectedAdminRoute /></div>
              </motion.div>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}

function getYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

