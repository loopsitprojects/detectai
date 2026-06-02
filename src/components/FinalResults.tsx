import React, { useState, useEffect } from "react";
import { Share2, Zap, ArrowRight, Mail, Phone } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "./UIParts";
import { apiBase, getAssetUrl } from "../lib/api";
import logo from "../../public/LoopsBlack.png?url";

interface FinalResultsProps {
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  streak: number;
  onPlayAgain: () => void;
  onShowLeaderboard: () => void;
  username: string;
}

export function FinalResults({ 
  score, 
  totalQuestions, 
  correctAnswers, 
  accuracy, 
  streak, 
  onPlayAgain, 
  onShowLeaderboard,
  username 
}: FinalResultsProps) {
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`${apiBase}/settings`)
      .then(res => res.json())
      .then(data => setSettings(data))
      .catch(err => console.error("Failed to fetch settings", err));
  }, []);
  
  const rank = accuracy >= 90 ? "AI Expert" : accuracy >= 75 ? "Analyst" : accuracy >= 50 ? "Technician" : "Novice";
  
  const rankDesc = accuracy >= 90 
    ? "Your keen eye for detail separates the synthetic from the soul."
    : accuracy >= 75
    ? "Impressive work. You have a sharp eye for synthetic artifacts."
    : "Good effort. You're starting to see the patterns.";

  const copyResult = () => {
    const text = `I scored ${correctAnswers}/${totalQuestions} on DetectAI! Can you beat me? 🤖`;
    navigator.clipboard.writeText(text).catch(() => {});
    alert("Result link copied to clipboard!");
  };

  const getPromoContent = () => {
    const stage = accuracy >= 75 ? 4 : accuracy >= 50 ? 3 : accuracy >= 25 ? 2 : 1;
    const label = settings[`promo_label_${stage}`] || "Level Up Your Content";
    const rawHeadline = settings[`promo_head_${stage}`] || "Your brand can also have **realistic AI videos** to sell better.";
    
    // Format headline with pink highlight for text between **
    const parts = rawHeadline.split(/(\*\*.*?\*\*)/);
    const headline = parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <span key={i} className="text-brand-pink">{part.slice(2, -2)}</span>;
      }
      return part;
    });

    return { label, headline, image: getAssetUrl(settings[`promo_image_${stage}`]) || "/ai_promo_art.png" };
  };

  const promo = getPromoContent();

  let emails: string[] = ["hello@loops.media"];
  if (settings.contact_emails !== undefined) {
    try {
      const parsed = JSON.parse(settings.contact_emails);
      if (Array.isArray(parsed)) {
        emails = parsed;
      }
    } catch (e) {
      console.error("Error parsing contact_emails", e);
    }
  }

  let phones: string[] = ["+1 (800) 555-0199"];
  if (settings.contact_phones !== undefined) {
    try {
      const parsed = JSON.parse(settings.contact_phones);
      if (Array.isArray(parsed)) {
        phones = parsed;
      }
    } catch (e) {
      console.error("Error parsing contact_phones", e);
    }
  }

  const hasPhones = phones.length > 0;

  return (
    <div className="w-full flex-1 flex flex-col items-center justify-start md:justify-between py-2 md:py-6 px-3 md:px-4 gap-3 md:gap-6 h-full overflow-y-auto custom-scrollbar">
      
      {/* Compact Headline */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-0.5 md:space-y-1 mt-2 md:mt-0"
      >
        <span className="inline-block bg-brand-purple/10 text-brand-purple text-[8px] md:text-[9px] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] px-2 md:px-3 py-0.5 md:py-1 rounded-full border border-brand-purple/20">
          Challenge Complete
        </span>
        <h2 className="text-xl md:text-5xl font-black text-slate-900 font-display leading-tight tracking-tight">
          {correctAnswers}/{totalQuestions} <span className="text-brand-pink md:block lg:inline">Detected!</span>
        </h2>
        <p className="text-slate-500 text-[10px] md:text-base max-w-xl mx-auto font-medium opacity-80 leading-tight">
          {rankDesc}
        </p>
      </motion.div>

      {/* Tighter Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 w-full max-w-5xl shrink-0">
        
        {/* Compact Accuracy Card */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-7 bg-white/60 backdrop-blur-md rounded-[20px] md:rounded-[24px] p-3 md:p-6 shadow-soft border border-white flex flex-col justify-between relative overflow-hidden"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <h3 className="text-lg md:text-4xl font-black text-slate-900 leading-none">{accuracy}% Precision</h3>
            </div>
            <div className="text-right hidden xs:block">
              <p className="text-slate-400 text-[8px] md:text-[9px] font-medium leading-tight">Elite Tier<br/>Performance</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2 md:gap-3 mt-3 md:mt-4 relative z-10">
            <div className="bg-white/80 rounded-xl p-2 md:p-3 border border-slate-100 shadow-sm">
              <p className="text-[7px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Correct</p>
              <p className="text-sm md:text-xl font-black text-slate-900">{correctAnswers} Assets</p>
            </div>
            <div className="bg-white/80 rounded-xl p-2 md:p-3 border border-slate-100 shadow-sm">
              <p className="text-[7px] md:text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Current Streak</p>
              <p className="text-sm md:text-xl font-black text-slate-900">{streak} 🔥</p>
            </div>
          </div>
        </motion.div>

        {/* Compact Share Card */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="md:col-span-5 bg-brand-purple rounded-[20px] md:rounded-[24px] p-3 md:p-6 flex flex-col justify-between shadow-xl shadow-brand-purple/20 relative overflow-hidden"
        >
          <div className="relative z-10">
            <div className="flex items-center gap-2 md:gap-3 mb-1 md:mb-2">
              <div className="w-6 h-6 md:w-8 md:h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <Share2 className="text-white" size={14} strokeWidth={2.5} />
              </div>
              <h3 className="text-white font-black text-base md:text-xl font-display">Share Performance</h3>
            </div>
            <p className="text-white/60 text-[8px] md:text-xs font-medium">Challenge your peers with your score.</p>
          </div>
          
          <button 
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: 'DetectAI Results',
                  text: `I scored ${correctAnswers}/${totalQuestions} on DetectAI! Can you beat my precision? 🤖`,
                  url: window.location.origin
                }).catch(() => copyResult());
              } else {
                copyResult();
              }
            }}
            className="w-full bg-white text-brand-purple font-black text-[9px] md:text-xs uppercase tracking-widest py-2.5 md:py-3 rounded-xl hover:bg-slate-50 transition-all shadow-lg relative z-10 mt-3 md:mt-4"
          >
            Share on Social
          </button>
        </motion.div>
      </div>

      {/* Private Demo CTA Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="w-full max-w-5xl bg-gradient-to-br from-brand-purple/10 via-brand-purple/5 to-brand-pink/5 border border-brand-purple/20 backdrop-blur-md rounded-[24px] md:rounded-[32px] p-6 md:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-soft"
      >
        <div className="space-y-2 text-center lg:text-left max-w-xl">
          <h4 className="text-base md:text-xl font-black text-slate-900 font-display leading-snug">
            Want a private demo of how brands are replacing traditional production workflows with AI-assisted campaigns?
          </h4>
        </div>

        <div className="flex flex-col gap-3 w-full lg:max-w-xs shrink-0">
          {emails.map((email, idx) => (
            <a 
              key={`email-${idx}`}
              href={`mailto:${email}`} 
              className="bg-white border border-slate-200 text-slate-700 hover:border-brand-purple/30 hover:text-brand-purple px-4 md:px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-sm transition-all duration-300 cursor-pointer w-full text-center"
            >
              <Mail className="w-4 h-4 text-brand-purple shrink-0" />
              <span className="truncate">{email}</span>
            </a>
          ))}
          {phones.map((phone, idx) => (
            <a 
              key={`phone-${idx}`}
              href={`tel:${phone.replace(/\s+/g, '')}`} 
              className="bg-brand-purple hover:bg-brand-purple/95 text-white px-4 md:px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md shadow-brand-purple/10 transition-all duration-300 cursor-pointer w-full text-center"
            >
              <Phone className="w-4 h-4 text-white shrink-0" />
              <span className="truncate">{phone}</span>
            </a>
          ))}
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex flex-row gap-2 md:gap-3 w-full max-w-xl pb-1 md:pb-2"
      >
        <Button 
          variant="primary" 
          className="w-full py-2.5 md:py-3 text-[10px] md:text-xs font-black uppercase tracking-widest rounded-xl shadow-lg shadow-brand-purple/20"
          onClick={onPlayAgain}
        >
          Restart Detection
        </Button>
      </motion.div>

      <div className="flex flex-col items-center gap-1.5 shrink-0 mb-1 opacity-40 hover:opacity-75 transition-opacity">
        <img src={logo} alt="Loops Logo" className="h-5 w-auto object-contain grayscale" />
      </div>
    </div>
  );
}
