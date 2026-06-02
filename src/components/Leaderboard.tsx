import React, { useState, useEffect } from "react";
import { Trophy, Medal, Loader2, User, Star } from "lucide-react";
import { Card, SectionTitle, Badge } from "./UIParts";
import { motion } from "motion/react";
import { apiBase } from "../lib/api";

interface LeaderboardEntry {
  id: number;
  username: string;
  email: string;
  phone: string;
  score: number;
  created_at: string;
}

export function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch(`${apiBase}/leaderboard`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setEntries(data);
        } else {
          console.error("API Error or Invalid Format:", data);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, []);

  return (
    <div className="max-w-3xl mx-auto space-y-10">
      <SectionTitle title="Leaderboard" subtitle="Top Detectives" />

      <Card className="p-0 overflow-hidden shadow-2xl border-none">
        <div className="bg-slate-50 p-4 md:p-6 border-b border-slate-100 grid grid-cols-12 gap-4 text-[9px] md:text-[11px] font-bold text-slate-400 uppercase tracking-widest font-display">
          <div className="col-span-1">Rank</div>
          <div className="col-span-4">Detector Identity</div>
          <div className="col-span-4">Contact Intelligence</div>
          <div className="col-span-2 text-right">Score</div>
          <div className="col-span-1 text-right">Date</div>
        </div>

        {isLoading ? (
          <div className="p-12 md:p-24 flex items-center justify-center">
            <Loader2 className="w-8 h-8 md:w-10 md:h-10 animate-spin text-brand-purple" />
          </div>
        ) : entries.length === 0 ? (
          <div className="p-12 md:p-24 text-center text-slate-400 font-medium text-sm md:text-base">
            No detection logs found. Start a mission to claim your spot.
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {entries.map((entry, index) => (
              <motion.div 
                key={entry.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-4 md:p-6 grid grid-cols-12 gap-4 items-center hover:bg-slate-50 transition-all group bg-white"
              >
                {/* Rank */}
                <div className="col-span-1">
                  <div className={`w-6 h-6 md:w-8 md:h-8 shrink-0 rounded-full flex items-center justify-center font-bold text-xs md:text-sm ${
                    index === 0 ? "bg-amber-100 text-amber-600" : 
                    index === 1 ? "bg-slate-100 text-slate-500" : 
                    index === 2 ? "bg-orange-100 text-orange-600" : 
                    "text-slate-300"
                  }`}>
                    {index < 3 ? <Star className="w-3 h-3 md:w-4 md:h-4 fill-current" /> : index + 1}
                  </div>
                </div>

                {/* Identity */}
                <div className="col-span-4 flex items-center gap-2 md:gap-4 min-w-0">
                  <div className="w-8 h-8 md:w-10 md:h-10 shrink-0 rounded-xl md:rounded-2xl bg-indigo-50 flex items-center justify-center group-hover:bg-brand-purple group-hover:text-white transition-all text-brand-purple">
                    <User className="w-4 h-4 md:w-5 md:h-5" />
                  </div>
                  <span className="font-black text-slate-900 group-hover:text-brand-purple transition-colors text-sm md:text-lg font-display truncate">
                    {entry.username}
                  </span>
                </div>

                {/* Contact Intel */}
                <div className="col-span-4 space-y-0.5">
                  <div className="text-[10px] md:text-xs font-bold text-slate-600 truncate">{entry.email || "N/A"}</div>
                  <div className="text-[9px] md:text-[10px] font-medium text-slate-400 font-mono tracking-tight">{entry.phone || "N/A"}</div>
                </div>
                
                {/* Score */}
                <div className="col-span-2 text-right">
                   <span className="font-black text-lg md:text-2xl text-slate-900 font-display">{entry.score.toLocaleString()}</span>
                </div>

                {/* Date */}
                <div className="col-span-1 text-right">
                  <span className="text-[9px] md:text-xs font-bold text-slate-400">
                    {new Date(entry.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </Card>
      

    </div>
  );
}
