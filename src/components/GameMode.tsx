import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, Trophy, User, ArrowRight, RefreshCw, AlertTriangle, ShieldCheck, CheckCircle, Terminal, Brain, RotateCcw, RotateCw, Lightbulb, Search, Loader2 } from "lucide-react";
import { Button, Card, Badge, SectionTitle } from "./UIParts";
import { FinalResults } from "./FinalResults";
import { motion, AnimatePresence } from "motion/react";
import { apiBase, getAssetUrl } from "../lib/api";
import logo from "../../public/LoopsBlack.png?url";

interface Challenge {
  id: number;
  video_url: string;
  is_ai: boolean;
  title: string;
  analysis: string;
}

const PRO_TIPS = [
  "The cost, time, and effort behind content creation are changing faster than most businesses realize. What once needed: large crews, expensive shoots, locations, equipment, weeks of production… can now be built in days and sometimes hours.",
  "A high-end ad no longer equals high production cost. AI is breaking the link between visual quality and budget.",
  "In modern advertising, volume beats perfection. The best-performing concept is often discovered, not planned.",
  "If your competitors are already using AI creatively, you’re not competing on quality anymore, you’re competing on speed of adaptation.",
  "AI lets you test 20 ideas before lunch. Traditional production used to kill ideas before they were even seen."
];

export function GameMode({ onShowLeaderboard, onGameStateChange }: { onShowLeaderboard?: () => void, onGameStateChange?: (state: string) => void }) {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [guess, setGuess] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gameState, setGameState] = useState<"intro" | "playing" | "lead_capture" | "results" | "finished">("intro");
  const [feedbackMessage, setFeedbackMessage] = useState<string>("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isPlaying, setIsPlaying] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [showBuffering, setShowBuffering] = useState(false);
  const frameRef = useRef(Math.floor(Math.random() * 50000));
  const [error, setError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<any>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTip, setCurrentTip] = useState(() => {
    const randomIndex = Math.floor(Math.random() * PRO_TIPS.length);
    return PRO_TIPS[randomIndex];
  });

  useEffect(() => {
    if (onGameStateChange) {
      onGameStateChange(gameState);
    }
  }, [gameState, onGameStateChange]);


  useEffect(() => {
    if (gameState === "playing") {
      const randomIndex = Math.floor(Math.random() * PRO_TIPS.length);
      setCurrentTip(PRO_TIPS[randomIndex]);
    }
  }, [currentIndex, gameState]);

  useEffect(() => {
    fetch(`${apiBase}/challenges?mode=game`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP Error ${res.status}: Failed to reach tactical database.`);
        return res.json();
      })
      .then(data => {
        if (data && data.length > 0) {
          const mappedData = data.map((c: any) => ({
            ...c,
            is_ai: c.is_ai === 1 || c.is_ai === true || c.is_ai === '1'
          }));
          setChallenges(mappedData);
        } else {
          setError("No tactical assets found. Add clips in the Admin Console.");
        }
      })
      .catch(err => {
        console.error(err);
        setError(err.message);
      });
  }, []);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (isBuffering) {
      timeout = setTimeout(() => setShowBuffering(true), 800);
    } else {
      setShowBuffering(false);
    }
    return () => clearTimeout(timeout);
  }, [isBuffering]);

  useEffect(() => {
    if (gameState === "playing" && videoRef.current) {
      const playVideo = async () => {
        try {
          videoRef.current!.muted = true;
          await videoRef.current!.play();
          setIsPlaying(true);
        } catch (err) {
          console.warn("Autoplay prevented:", err);
          setIsPlaying(false);
        }
      };
      playVideo();
      
      // Safety timeout for loading spinner
      const timeout = setTimeout(() => {
        setIsBuffering(false);
      }, 5000);
      
      return () => clearTimeout(timeout);
    }
  }, [currentIndex, gameState]);

  const handleStart = () => {
    setGameState("playing");
    setScore(0);
    setStreak(0);
    setCurrentIndex(0);
    setScanResult(null);
    setIsScanning(false);
    setUsername("");
    setEmail("");
    setPhone("");
  };

  const currentChallenge = challenges[currentIndex];

  const handleGuess = (isAi: boolean) => {
    if (guess !== null) return;
    setGuess(isAi);
    const isCorrect = isAi === currentChallenge.is_ai;
    if (isCorrect) {
      setScore(s => s + 500); 
      setStreak(s => s + 1);
      const correctMessages = [
        "You Survived This Round",
        "Nice. Your eyes still work",
        "Rare win. Most people miss this one."
      ];
      const randomMsg = correctMessages[Math.floor(Math.random() * correctMessages.length)];
      setFeedbackMessage(randomMsg);
    } else {
      setStreak(0);
      const wrongMessages = [
        "Welcome to the future",
        "AI got you",
        "Hmmmmm? Are you sure"
      ];
      const randomMsg = wrongMessages[Math.floor(Math.random() * wrongMessages.length)];
      setFeedbackMessage(randomMsg);
    }
  };

  const handleInspect = async () => {
    if (isScanning || scanResult) return;
    setIsScanning(true);
    
    // Simulate forensic deep scan
    try {
      const response = await fetch(`${apiBase}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: currentChallenge.video_url }),
      });
      const data = await response.json();
      setScanResult(data);
    } catch (err) {
      setScanResult({ reasoning: "ANALYSIS_FAILED: Interference detected in stream data." });
    } finally {
      setIsScanning(false);
    }
  };

  const skipSeconds = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime += seconds;
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex < challenges.length - 1) {
      setCurrentIndex(c => c + 1);
      setGuess(null);
      setScanResult(null);
      setIsScanning(false);
      setIsPlaying(true);
      setIsBuffering(true);
    } else {
      setGameState("lead_capture");
    }
  };

  const [isSubmittingScore, setIsSubmittingScore] = useState(false);

  const submitScore = async () => {
    setIsSubmittingScore(true);
    try {
      const res = await fetch(`${apiBase}/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, phone, score }),
      });
      
      if (!res.ok) {
        const errData = await res.json();
        console.error("Score Submission Failed:", errData);
      }
    } catch (err) {
      console.error("Connection Error during score submission:", err);
    } finally {
      setIsSubmittingScore(false);
      setGameState("results");
    }
  };



  if (gameState === "intro") {
    return (
      <div className="max-w-xl mx-auto w-full flex-1 flex flex-col justify-center py-2 md:py-8 min-h-0">
        <Card className="border-none shadow-2xl !p-0 overflow-hidden bg-white/80 backdrop-blur-md">
          <div className="p-6 md:p-10 flex flex-col items-center text-center">
            <motion.img 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              src={logo} 
              alt="Loops Logo" 
              className="h-10 md:h-12 w-auto object-contain mb-8"
            />
            
            <motion.h1 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-2xl md:text-4xl font-black text-slate-900 font-display leading-tight tracking-tight mb-4"
            >
              Can You Still Tell <span className="text-brand-pink font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-brand-pink to-brand-purple">What’s Real?</span>
            </motion.h1>
            
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="space-y-3 mb-8 text-sm md:text-base text-slate-600 font-medium leading-relaxed max-w-sm"
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5 font-bold uppercase tracking-wider text-xs text-brand-purple">
                <span>Photos</span>
                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full" />
                <span>Videos</span>
                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full" />
                <span>Voices</span>
                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full" />
                <span>Ads</span>
              </div>
              <p className="text-slate-500 font-medium">
                Some are AI. Some are human-made.
              </p>
              <div className="p-3 bg-brand-purple/5 border border-brand-purple/10 rounded-2xl text-xs md:text-sm font-bold text-slate-700">
                Most people fail this game. Think you won't?
              </div>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="w-full"
            >
              <Button 
                onClick={handleStart}
                className="w-full py-3 md:py-4 font-bold text-sm md:text-base shadow-lg shadow-brand-purple/20 flex items-center justify-center gap-2 group relative overflow-hidden bg-brand-purple text-white hover:bg-brand-purple/90"
              >
                <span>Test Your Eyes / Let's Find Out</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Button>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-4">
                Start Detection Protocol
              </p>
            </motion.div>
          </div>
        </Card>
      </div>
    );
  }

  if (gameState === "lead_capture") {
    const isEmailValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const isPhoneValid = (phone: string) => /^\d{10}$/.test(phone);
    const canSubmit = username.trim().length >= 2 && isEmailValid(email) && isPhoneValid(phone);

    return (
      <div className="max-w-xl mx-auto w-full flex-1 flex flex-col justify-center py-2 md:py-8 min-h-0">
        <Card className="border-none shadow-2xl !p-0 overflow-hidden bg-white/80 backdrop-blur-md">
          <div className="p-5 md:p-10">
            <div className="text-center mb-5 md:mb-8">
              <img src={logo} alt="Loops Logo" className="h-8 w-auto object-contain mx-auto mb-4" />
              <h2 className="text-xl md:text-3xl font-black text-slate-900 mb-1 md:mb-2 font-display leading-tight">Let's check how you have scored ?</h2>
              <p className="text-[10px] md:text-sm text-slate-500 px-4">Secure your position on the global registry to view your results.</p>
            </div>

            <div className="space-y-4 md:space-y-5">
              <div className="space-y-1">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">OPERATOR CALLSIGN</label>
                <input 
                  type="text" 
                  placeholder="How should we call you ?" 
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 md:p-3.5 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-purple/20 focus:border-brand-purple transition-all text-sm md:text-base"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                <input 
                  type="email" 
                  placeholder="name@company.com" 
                  className={`w-full bg-slate-50 border p-2.5 md:p-3.5 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 transition-all text-sm md:text-base ${email && !isEmailValid(email) ? "border-rose-300 focus:ring-rose-200" : "border-slate-200 focus:ring-brand-purple/20 focus:border-brand-purple"}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Contact Number</label>
                <input 
                  type="tel" 
                  placeholder="0771234567" 
                  className={`w-full bg-slate-50 border p-2.5 md:p-3.5 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 transition-all text-sm md:text-base ${phone && !isPhoneValid(phone) ? "border-rose-300 focus:ring-rose-200" : "border-slate-200 focus:ring-brand-purple/20 focus:border-brand-purple"}`}
                  value={phone}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setPhone(value);
                  }}
                />
              </div>

              <Button 
                className="w-full py-3 md:py-4 mt-2 md:mt-4 font-bold text-sm md:text-base shadow-lg shadow-brand-purple/20 flex items-center justify-center gap-2 group" 
                onClick={submitScore} 
                disabled={!canSubmit}
              >
                <span>Reveal My Results</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Button>
              
              <p className="text-[9px] md:text-[10px] text-center text-slate-400 font-medium pb-1">
                By continuing, you agree to our security protocols and data handling policies.
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (isSubmittingScore) {
    return (
      <div className="max-w-xl mx-auto py-20 w-full text-center">
         <Loader2 className="w-12 h-12 text-brand-purple animate-spin mx-auto mb-4" />
         <p className="font-mono text-xs text-slate-400 uppercase tracking-[0.3em] animate-pulse">Syncing Score to Database...</p>
      </div>
    );
  }

  if (gameState === "finished" || gameState === "results") {
    const totalQuestions = challenges.length;
    const correctAnswers = Math.round((score / 500));
    const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

    return (
      <FinalResults 
        score={score}
        totalQuestions={totalQuestions}
        correctAnswers={correctAnswers}
        accuracy={accuracy}
        streak={streak}
        onPlayAgain={handleStart}
        onShowLeaderboard={onShowLeaderboard || (() => {})}
        username={username}
      />
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto py-20 w-full text-center">
        <Card className="p-12 border-rose-100 bg-rose-50/30">
          <AlertTriangle className="w-16 h-16 text-rose-500 mx-auto mb-6" />
          <h2 className="text-2xl font-black text-slate-900 mb-4 font-display uppercase tracking-tight">Tactical Database Error</h2>
          <p className="text-slate-500 mb-8 italic">"{error}"</p>
          <div className="flex flex-col gap-3">
            <Button onClick={() => window.location.reload()} className="w-full">Retry Connection</Button>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
              Check if Laragon MySQL is running and your .env credentials are correct.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  if (!challenges.length) return (
    <div className="max-w-xl mx-auto py-20 w-full text-center">
       <Loader2 className="w-12 h-12 text-brand-purple animate-spin mx-auto mb-4" />
       <p className="font-mono text-xs text-slate-400 uppercase tracking-[0.3em]">Initialising Uplink...</p>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col pt-2 pb-6 md:py-4 justify-start md:justify-center gap-2 md:gap-3 overflow-y-auto overflow-x-hidden custom-scrollbar">
      {/* Header Info */}
      <div className="flex flex-col gap-1 md:gap-4">
        <div className="flex items-end justify-between px-2">
          <div className="space-y-0.5">
             <p className="text-brand-purple font-bold text-[9px] md:text-[10px] uppercase tracking-widest">Current Challenge</p>
             <h2 className="text-xl md:text-3xl font-black text-slate-900 font-display leading-none tracking-tight">
               Clip {currentIndex + 1} of {challenges.length}
             </h2>
          </div>
          {streak > 1 && (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-brand-pink/10 text-brand-pink border border-brand-pink/20 px-4 py-1.5 rounded-full font-bold text-xs shadow-sm flex items-center gap-2"
            >
              {streak} in a row! <span>🔥</span>
            </motion.div>
          )}
        </div>
        
        {/* Progress Bar */}
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
          <motion.div 
            className="h-full bg-brand-pink rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + (guess !== null ? 1 : 0)) / challenges.length) * 100}%` }}
            transition={{ type: "spring", stiffness: 50, damping: 20 }}
          />
        </div>
      </div>

      {/* Video Container */}
      <div className="relative group flex-none flex items-center justify-center py-0">
         <Card className="p-0 aspect-video h-auto max-h-[28vh] md:max-h-[45vh] w-full max-w-2xl flex items-center justify-center overflow-hidden rounded-[24px] md:rounded-[32px] border-none shadow-xl bg-black mx-auto relative">
            {/* HUD Elements */}
            <div className={`absolute inset-0 pointer-events-none z-10 border-2 md:border-4 transition-all duration-500 ${isScanning ? "border-brand-pink/30" : "border-brand-purple/10"}`} />
            <div className="absolute top-3 left-3 md:top-6 md:left-6 pointer-events-none z-10 font-mono text-[7px] md:text-[9px] text-white/50 space-y-0.5 md:space-y-1">
              <div className="flex items-center gap-1.5 md:gap-2">
                <div className="w-1 md:w-1.5 h-1 md:h-1.5 bg-rose-500 rounded-full animate-pulse" />
                <p className="font-black text-rose-500 tracking-tighter">REC [LIVE_FEED]</p>
              </div>
              <p>FRM: {frameRef.current + (videoRef.current ? Math.floor(videoRef.current.currentTime * 30) : 0)}</p>
              <div className="hidden xs:block">
                <p>BIT: 14.2 MBPS</p>
                <p>LAT: 22ms</p>
              </div>
            </div>
            


            {/* Scanning Line */}
            {isScanning && (
              <motion.div 
                className="absolute left-0 right-0 h-1 bg-brand-pink/60 z-20 shadow-[0_0_15px_rgba(236,72,153,0.8)]"
                animate={{ top: ["0%", "100%", "0%"] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              />
            )}

            {/* Buffering Loader */}
            {showBuffering && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="w-10 h-10 text-white animate-spin" />
                  <p className="font-mono text-[10px] text-white uppercase tracking-[0.3em] animate-pulse">Syncing Feed...</p>
                </div>
              </div>
            )}

            <video 
              ref={videoRef}
              key={currentChallenge.video_url}
              src={getAssetUrl(currentChallenge.video_url)} 
              className={`w-full h-full object-contain transition-all duration-700 ${isScanning ? "scale-105 blur-[2px] opacity-70" : "scale-100"}`}
              autoPlay
              loop
              muted
              playsInline
              onPlay={() => {
                setIsPlaying(true);
                setIsBuffering(false);
              }}
              onPause={() => setIsPlaying(false)}
              onWaiting={() => setIsBuffering(true)}
              onCanPlay={() => setIsBuffering(false)}
              onLoadedData={() => setIsBuffering(false)}
              onError={() => {
                console.error("Stream failure:", currentChallenge.video_url);
                setIsPlaying(false);
                setIsBuffering(false);
              }}
            />
            
            {/* Error Overlay */}
            {videoRef.current?.error && (
              <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/90 p-8 text-center">
                <AlertTriangle className="w-12 h-12 text-rose-500 mb-4" />
                <h3 className="text-white font-black uppercase text-xl mb-2">Stream Offline</h3>
                <p className="text-slate-400 text-xs font-mono max-w-xs">Unable to connect to the tactical feed. This asset may have been purged or relocated.</p>
                <button 
                  onClick={() => handleNext()} 
                  className="mt-6 text-brand-purple font-black text-[10px] uppercase tracking-widest border border-brand-purple/30 px-6 py-2 rounded-full hover:bg-brand-purple/10 transition-all"
                >
                  Skip Corrupted Feed
                </button>
              </div>
            )}
            
            {/* Player UI */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-6">
               <div className="flex justify-end invisible">
                  {/* Inspect button removed by user request */}
               </div>
               
               <div className="flex items-center justify-center gap-6">
                  <button onClick={() => skipSeconds(-10)} className="w-10 h-10 rounded-full flex items-center justify-center text-white bg-black/30 hover:bg-black/50 transition-all">
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button onClick={togglePlay} className="w-14 h-14 rounded-full flex items-center justify-center text-slate-900 bg-white shadow-xl hover:scale-105 transition-all">
                    {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
                  </button>
                  <button onClick={() => skipSeconds(10)} className="w-10 h-10 rounded-full flex items-center justify-center text-white bg-black/30 hover:bg-black/50 transition-all">
                    <RotateCw className="w-4 h-4" />
                  </button>
               </div>
            </div>
         </Card>
      </div>
 
      {/* Pro Tip Box */}
      {guess === null && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-slate-100/40 p-2 md:p-3 rounded-[16px] md:rounded-[20px] flex items-center gap-2 md:gap-3 border border-slate-200/50"
        >
          <div className="w-7 h-7 md:w-8 md:h-8 bg-white rounded-lg shadow-sm flex items-center justify-center shrink-0">
             <Lightbulb className="w-3.5 h-3.5 md:w-4 md:h-4 text-brand-pink" />
          </div>
          <p className="text-slate-500 text-[10px] md:text-[11px] leading-tight">
            <span className="font-bold text-slate-800">Pro Tip:</span> {currentTip}
          </p>
        </motion.div>
      )}

      {/* Decision Selection */}
      <div className="h-auto min-h-[70px] md:min-h-[140px] relative">
        <AnimatePresence mode="wait">
          {isScanning ? (
            <motion.div 
               key="scanning"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="flex flex-col items-center justify-center h-full gap-2"
            >
               <Loader2 className="w-6 h-6 md:w-8 md:h-8 text-brand-pink animate-spin" />
               <p className="font-mono text-[8px] md:text-[9px] text-brand-pink uppercase tracking-[0.15em] animate-pulse">Running DNA Scan...</p>
            </motion.div>
          ) : guess === null ? (
            <motion.div 
              key="decision"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col gap-2 md:gap-4 h-full"
            >
              <div className="flex flex-wrap items-center justify-center gap-2 md:gap-6 flex-1">
                <button 
                  onClick={() => handleGuess(true)}
                  className="group bg-white rounded-full px-3 md:pl-2.5 md:pr-10 py-1.5 md:py-2.5 shadow-soft border border-slate-100 hover:border-brand-pink/20 transition-all flex items-center gap-2 md:gap-4 cursor-pointer active:scale-95 min-w-[100px] md:min-w-[160px]"
                >
                  <div className="w-7 h-7 md:w-11 md:h-11 bg-brand-pink rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform shrink-0">
                    <Brain className="w-3.5 h-3.5 md:w-5 md:h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-[10px] md:text-lg font-black text-slate-900 font-display uppercase tracking-widest leading-none">AI</h3>
                    <p className="text-slate-400 font-bold text-[6px] md:text-[8px] uppercase tracking-widest leading-none mt-0.5 md:mt-1">AI Generated</p>
                  </div>
                </button>
 
                <button 
                  onClick={() => handleGuess(false)}
                  className="group bg-white rounded-full px-3 md:pl-2.5 md:pr-10 py-1.5 md:py-2.5 shadow-soft border border-slate-100 hover:border-brand-purple/20 transition-all flex items-center gap-2 md:gap-4 cursor-pointer active:scale-95 min-w-[100px] md:min-w-[160px]"
                >
                  <div className="w-7 h-7 md:w-11 md:h-11 bg-brand-purple rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform shrink-0">
                    <User className="w-3.5 h-3.5 md:w-5 md:h-5 text-white" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-[10px] md:text-lg font-black text-slate-900 font-display uppercase tracking-widest leading-none">REAL</h3>
                    <p className="text-slate-400 font-bold text-[6px] md:text-[8px] uppercase tracking-widest leading-none mt-0.5 md:mt-1">Real Footage</p>
                  </div>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="feedback"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-2 md:space-y-4 h-full flex flex-col"
            >
              <div className={`p-2 md:p-4 rounded-[20px] md:rounded-[32px] shadow-sm flex items-center gap-2 md:gap-4 ${guess === currentChallenge.is_ai ? "bg-emerald-50 border border-emerald-100 text-emerald-600" : "bg-rose-50 border border-rose-100 text-rose-600"}`}>
                 <div className={`w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl flex items-center justify-center shrink-0 ${guess === currentChallenge.is_ai ? "bg-emerald-500 shadow-md" : "bg-rose-500 shadow-md"}`}>
                    {guess === currentChallenge.is_ai ? <CheckCircle className="w-4 h-4 md:w-6 md:h-6 text-white" /> : <AlertTriangle className="w-4 h-4 md:w-6 md:h-6 text-white" />}
                 </div>
                 <div className="flex-1 min-w-0">
                    <h4 className="text-sm md:text-2xl font-black font-display tracking-tight leading-none truncate">
                      {feedbackMessage}
                    </h4>
                 </div>
                 <Button onClick={handleNext} className="h-8 md:h-12 px-3 md:px-6 text-[9px] md:text-sm font-bold shadow-soft rounded-full shrink-0">
                   {currentIndex === challenges.length - 1 ? "Finish" : "Next"}
                 </Button>
              </div>
              
              <div className="bg-white p-3 md:p-4 rounded-[20px] md:rounded-[32px] shadow-soft border border-slate-50 flex-1 overflow-y-auto custom-scrollbar max-h-[80px] md:max-h-none">
                 <p className="text-slate-700 text-[10px] md:text-xs italic leading-relaxed font-medium">
                   "{currentChallenge.analysis}"
                 </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Background Preloader */}
      <div className="hidden" aria-hidden="true">
        {challenges.slice(currentIndex + 1, currentIndex + 3).map((c) => (
          <video key={`preload-${c.id}`} src={c.video_url} preload="auto" muted />
        ))}
      </div>
    </div>
  );
}
