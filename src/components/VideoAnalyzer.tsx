import React, { useState, useRef } from "react";
import { Upload, Search, ShieldAlert, CheckCircle, Info, Loader2 } from "lucide-react";
import { Button, Card, Badge, SectionTitle } from "./UIParts";
import { analyzeVideo, type VideoAnalysisResult } from "../lib/gemini";
import { motion, AnimatePresence } from "motion/react";

const SAMPLE_VIDEOS = [
  {
    title: "Sora: Tokyo Walk",
    url: "https://cdn.openai.com/sora/videos/tokyo-walk.mp4",
    description: "AI-generated urban environment. High complexity detection test.",
    type: "video/mp4"
  },
  {
    title: "Sora: Train Window",
    url: "https://cdn.openai.com/sora/videos/train-window.mp4",
    description: "AI-generated kinetic reflection study. Check for motion temporal consistency.",
    type: "video/mp4"
  },
  {
    title: "Real Ocean Life",
    url: "https://vjs.zencdn.net/v/oceans.mp4",
    description: "Real-world high-definition capture. Baseline for real fluid dynamics.",
    type: "video/mp4"
  }
];

export function VideoAnalyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [result, setResult] = useState<VideoAnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setVideoUrl(URL.createObjectURL(selectedFile));
      setResult(null);
    }
  };

  const loadSample = async (sample: typeof SAMPLE_VIDEOS[0]) => {
    setIsAnalyzing(true);
    setResult(null);
    setIsBuffering(true);
    try {
      const response = await fetch(sample.url);
      const blob = await response.blob();
      const sampleFile = new File([blob], `${sample.title.toLowerCase().replace(/\s+/g, '_')}.mp4`, { type: sample.type });
      setFile(sampleFile);
      setVideoUrl(sample.url);
    } catch (err) {
      alert("Failed to fetch sample video. Network security may be blocking the request.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    setResult(null);

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(",")[1];
        try {
          const analysis = await analyzeVideo(base64, file.type);
          setResult(analysis);
        } catch (err) {
          alert("Error analyzing video. Make sure it's a valid video file and not too large.");
        } finally {
          setIsAnalyzing(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionTitle title="Video Analysis Terminal" subtitle="Standard scan for synthetic artifacts and motion inconsistency." />

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <SectionTitle title="Sample Database" subtitle="Pre-loaded assets for system calibration." />
          <div className="space-y-4">
            {SAMPLE_VIDEOS.map((sample, idx) => (
              <button
                key={idx}
                onClick={() => loadSample(sample)}
                className="w-full text-left group"
              >
                <Card className="p-4 hover:border-brand-cyan/40 transition-all bg-surface/50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[10px] text-brand-cyan uppercase tracking-tighter">Asset #{idx + 101}</span>
                    <Badge>Reference</Badge>
                  </div>
                  <h4 className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors">{sample.title}</h4>
                  <p className="text-[10px] text-slate-500 font-mono mt-1 leading-tight">{sample.description}</p>
                </Card>
              </button>
            ))}
          </div>

          <div className="p-4 bg-brand-cyan/5 border border-brand-cyan/20 rounded">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-brand-cyan shrink-0 mt-0.5" />
              <p className="text-[10px] font-mono text-slate-400 uppercase leading-relaxed">
                Note: Analyzing remote samples requires sufficient bandwidth. Low-resolution previews are used for faster processing.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <SectionTitle title="Upload Terminal" subtitle="Manual ingestion for field forensics." />
          <Card className="flex flex-col items-center justify-center border-dashed border-2 py-8 px-4 hover:border-brand-cyan/40 transition-colors group h-48">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="video/*"
              className="hidden"
            />
            <Upload className="w-8 h-8 text-slate-700 group-hover:text-brand-cyan mb-2 transition-colors" />
            <p className="text-slate-400 text-xs text-center mb-4">Drop or click to analyze</p>
            <Button onClick={() => fileInputRef.current?.click()}>
              Browse Files
            </Button>
          </Card>

          {file && (
            <Card className="bg-surface-muted/50 p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono text-xs uppercase text-slate-300 truncate max-w-[150px]">
                    {file.name}
                  </span>
                </div>
                <Badge variant="success">READY</Badge>
              </div>
              <video
                src={videoUrl || ""} 
                controls 
                className="w-full rounded border border-slate-800 bg-black aspect-video max-h-[300px] object-contain"
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onLoadedData={() => setIsBuffering(false)}
              />
              {isBuffering && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 rounded">
                  <Loader2 className="w-6 h-6 text-brand-cyan animate-spin" />
                </div>
              )}
              <Button 
                onClick={handleAnalyze} 
                disabled={isAnalyzing}
                className="w-full mt-4 flex items-center justify-center gap-2 h-12"
              >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                {isAnalyzing ? "Processing..." : "Analyze Subject"}
              </Button>
            </Card>
          )}
        </div>

        <div className="lg:col-span-1 border-l border-slate-800 pl-0 lg:pl-8">
          <SectionTitle title="Analysis Output" subtitle="Heuristic verification results." />
          <AnimatePresence mode="wait">
            {!result && !isAnalyzing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center text-center p-8 bg-slate-900/20 rounded border border-slate-800/50"
              >
                <div className="w-16 h-16 rounded-full border border-slate-800 flex items-center justify-center mb-4">
                  <Info className="text-slate-700" />
                </div>
                <h3 className="font-mono uppercase text-slate-500">Analysis Results Pending</h3>
                <p className="text-slate-600 text-sm mt-2 font-mono">Upload a target for systematic verification.</p>
              </motion.div>
            )}

            {isAnalyzing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center p-8 space-y-4"
              >
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 border-4 border-slate-800 rounded-full" />
                  <motion.div 
                    className="absolute inset-0 border-4 border-brand-cyan rounded-full border-t-transparent"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono text-xs text-brand-cyan">SCN</span>
                  </div>
                </div>
                <p className="font-mono text-sm uppercase animate-pulse text-brand-cyan">Scanning frame sequences...</p>
              </motion.div>
            )}

            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <Card className={result.isAi ? "border-brand-red/30" : "border-emerald-500/30"}>
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className={result.isAi ? "text-brand-red text-2xl font-bold italic uppercase" : "text-emerald-400 text-2xl font-bold italic uppercase"}>
                        {result.isAi ? "AI Generated Detected" : "Real Footage Verified"}
                      </h3>
                      <p className="text-slate-500 font-mono text-xs mt-1 uppercase">Analysis ID: {Math.random().toString(36).substring(7).toUpperCase()}</p>
                    </div>
                    {result.isAi ? (
                      <ShieldAlert className="w-10 h-10 text-brand-red" />
                    ) : (
                      <CheckCircle className="w-10 h-10 text-emerald-400" />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-slate-900/50 p-4 border border-slate-800 rounded">
                      <p className="text-slate-500 font-mono text-[10px] uppercase mb-1">Confidence Score</p>
                      <p className="text-3xl font-mono text-white">{result.confidence}%</p>
                    </div>
                    <div className="bg-slate-900/50 p-4 border border-slate-800 rounded">
                      <p className="text-slate-500 font-mono text-[10px] uppercase mb-1">Status</p>
                      <p className={result.isAi ? "text-brand-red font-mono text-xl uppercase mt-2" : "text-emerald-400 font-mono text-xl uppercase mt-2"}>
                        {result.isAi ? "FLAGGED" : "AUTHENTIC"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-slate-400 font-mono text-xs uppercase flex items-center gap-2">
                      <Info className="w-3 h-3 text-brand-cyan" />
                      Detailed Assessment
                    </p>
                    <div className="p-4 bg-slate-900/80 border border-slate-800 text-slate-300 text-sm leading-relaxed font-sans italic">
                      "{result.reasoning}"
                    </div>
                  </div>
                </Card>

                <div className="p-4 border border-slate-800 rounded bg-slate-900/20 text-xs font-mono text-slate-500">
                  <p>NOTICE: AI Visionary provides heuristic analysis. Machine learning models may produce false positives. Manual verification is always recommended for critical forensics.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
