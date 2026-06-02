import React, { useState, useEffect } from "react";
import { Plus, Trash2, Shield, AlertTriangle, Loader2, Save, Scan, CheckCircle2, AlertCircle, FileText, Globe, Upload, ChevronUp, ChevronDown, Users, UserPlus, Key, Video, Database, Settings as SettingsIcon, Zap, Trophy, Play, Pencil, Mail, Phone } from "lucide-react";
import { Button, Card, Badge } from "./UIParts";
import { apiBase, getAssetUrl } from "../lib/api";
import { Leaderboard } from "./Leaderboard";

interface Challenge {
  id: number;
  video_url: string;
  is_ai: number;
  confidence: number;
  analysis: string;
  title: string;
}

interface AdminUser {
  id: number;
  username: string;
  created_at: string;
}

function authHeaders() {
  const token = sessionStorage.getItem("admin_token") || "";
  return { "Content-Type": "application/json", "x-admin-token": token };
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<"challenges" | "admins" | "settings" | "leaderboard">("challenges");
  const [previewVideo, setPreviewVideo] = useState<string | null>(null);

  // ── Challenges state ──
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [newChallenge, setNewChallenge] = useState({
    title: "",
    video_url: "",
    is_ai: false,
    analysis: "",
    confidence: 100
  });
  const [uploadMode, setUploadMode] = useState<"url" | "upload">("url");
  const [isUploading, setIsUploading] = useState(false);

  // ── Edit state ──
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);
  const [editForm, setEditForm] = useState({
    id: 0,
    title: "",
    video_url: "",
    is_ai: false,
    analysis: "",
    confidence: 100
  });
  const [editUploadMode, setEditUploadMode] = useState<"url" | "upload">("url");
  const [isEditUploading, setIsEditUploading] = useState(false);
  const [isEditScanning, setIsEditScanning] = useState(false);


  // ── Admin Users state ──
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ username: "", password: "", confirmPassword: "" });
  const [adminFormError, setAdminFormError] = useState<string | null>(null);
  const [adminFormSuccess, setAdminFormSuccess] = useState<string | null>(null);
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  
  // ── Marketing Settings state ──
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // ── Contact settings state ──
  const [emails, setEmails] = useState<string[]>([]);
  const [phones, setPhones] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const addEmail = () => {
    if (!newEmail.trim()) return;
    const updated = [...emails, newEmail.trim()];
    setEmails(updated);
    setSettings(prev => ({ ...prev, contact_emails: JSON.stringify(updated) }));
    setNewEmail("");
  };

  const removeEmail = (index: number) => {
    const updated = emails.filter((_, i) => i !== index);
    setEmails(updated);
    setSettings(prev => ({ ...prev, contact_emails: JSON.stringify(updated) }));
  };

  const addPhone = () => {
    if (!newPhone.trim()) return;
    const updated = [...phones, newPhone.trim()];
    setPhones(updated);
    setSettings(prev => ({ ...prev, contact_phones: JSON.stringify(updated) }));
    setNewPhone("");
  };

  const removePhone = (index: number) => {
    const updated = phones.filter((_, i) => i !== index);
    setPhones(updated);
    setSettings(prev => ({ ...prev, contact_phones: JSON.stringify(updated) }));
  };

  const fetchAdmins = async () => {
    setAdminsLoading(true);
    try {
      const res = await fetch(`${apiBase}/admins`, { headers: authHeaders() });
      const data = await res.json();
      setAdmins(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setAdminsLoading(false);
    }
  };

  const fetchSettings = async () => {
    setSettingsLoading(true);
    try {
      const res = await fetch(`${apiBase}/settings`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch settings`);
      const data = await res.json();
      console.log("Fetched marketing settings:", data);
      setSettings(data);

      if (data.contact_emails) {
        try {
          setEmails(JSON.parse(data.contact_emails));
        } catch {
          setEmails(["hello@loops.media"]);
        }
      } else {
        setEmails(["hello@loops.media"]);
      }

      if (data.contact_phones) {
        try {
          setPhones(JSON.parse(data.contact_phones));
        } catch {
          setPhones(["+1 (800) 555-0199"]);
        }
      } else {
        setPhones(["+1 (800) 555-0199"]);
      }
    } catch (err) {
      console.error("Settings Fetch Error:", err);
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch(`${apiBase}/settings`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        alert("Marketing settings updated successfully.");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to save settings.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminFormError(null);
    setAdminFormSuccess(null);
    if (newAdmin.password !== newAdmin.confirmPassword) {
      setAdminFormError("Passwords do not match");
      return;
    }
    setIsAddingAdmin(true);
    try {
      const res = await fetch(`${apiBase}/admins`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ username: newAdmin.username, password: newAdmin.password }),
      });
      const data = await res.json();
      if (res.ok) {
        setAdminFormSuccess(`Admin '${newAdmin.username}' created successfully`);
        setNewAdmin({ username: "", password: "", confirmPassword: "" });
        fetchAdmins();
      } else {
        setAdminFormError(data.error || "Failed to create admin");
      }
    } catch {
      setAdminFormError("Connection error");
    } finally {
      setIsAddingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (id: number, username: string) => {
    if (!window.confirm(`Remove admin '${username}'? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${apiBase}/admins/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok) {
        setAdmins(prev => prev.filter(a => a.id !== id));
      } else {
        alert(data.error || "Failed to delete admin");
      }
    } catch {
      alert("Connection error");
    }
  };

  const fetchChallenges = async () => {
    try {
      const res = await fetch(`${apiBase}/challenges`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to reach database.`);
      const data = await res.json();
      setChallenges(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
    fetchAdmins();
    fetchSettings();
  }, []);

  const handleAIAnalysis = async () => {
    if (!newChallenge.video_url) {
      alert("Please provide a video URL first.");
      return;
    }

    setIsScanning(true);
    try {
      const response = await fetch(`${apiBase}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: newChallenge.video_url }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Analysis failed");
      }

      const result = await response.json();
      setNewChallenge(prev => ({
        ...prev,
        is_ai: result.isAi,
        confidence: result.confidence,
        analysis: result.reasoning
      }));
    } catch (err: any) {
      console.error(err);
      alert(`AI Analysis failed: ${err.message}. Ensure the URL is a direct link to an MP4.`);
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await fetch(`${apiBase}/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        setNewChallenge(prev => ({ ...prev, video_url: data.url }));
        alert("Video uploaded successfully!");
      }
    } catch (err) {
      console.error(err);
      alert("Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handlePromoImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, stage: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSavingSettings(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch(`${apiBase}/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        setSettings(prev => ({ ...prev, [`promo_image_${stage}`]: data.url }));
        // No alert needed for smoother UX
      }
    } catch (err) {
      console.error(err);
      alert("Upload failed.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/challenges`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newChallenge),
      });
      if (res.ok) {
        setNewChallenge({ title: "", video_url: "", is_ai: false, analysis: "", confidence: 100 });
        fetchChallenges();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this challenge?")) return;
    
    // Provide immediate UI feedback by filtering locally
    const originalChallenges = [...challenges];
    setChallenges(prev => prev.filter(c => c.id !== id));

    try {
      const res = await fetch(`${apiBase}/challenges/${id}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Failed to delete challenge");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting challenge. Reverting list.");
      setChallenges(originalChallenges);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const newChallenges = [...challenges];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    
    if (targetIndex < 0 || targetIndex >= newChallenges.length) return;

    // Swap positions
    [newChallenges[index], newChallenges[targetIndex]] = [newChallenges[targetIndex], newChallenges[index]];
    
    // Update state immediately for UX
    setChallenges(newChallenges);

    // Prepare payload for server
    const orderPayload = newChallenges.map((c, i) => ({ id: c.id, sort_order: i }));

    try {
      const res = await fetch(`${apiBase}/challenges/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: orderPayload }),
      });
      if (!res.ok) throw new Error("Failed to sync new order");
    } catch (err) {
      console.error(err);
      alert("Error saving sequence. Re-fetching data.");
      fetchChallenges();
    }
  };

  const startEdit = (c: Challenge) => {
    setEditingChallenge(c);
    setEditForm({
      id: c.id,
      title: c.title || "",
      video_url: c.video_url || "",
      is_ai: c.is_ai === 1,
      analysis: c.analysis || "",
      confidence: c.confidence || 100
    });
    setEditUploadMode(c.video_url && c.video_url.startsWith('/uploads/') ? "upload" : "url");
  };

  const handleEditAIAnalysis = async () => {
    if (!editForm.video_url) {
      alert("Please provide a video URL first.");
      return;
    }

    setIsEditScanning(true);
    try {
      const response = await fetch(`${apiBase}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: editForm.video_url }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Analysis failed");
      }

      const result = await response.json();
      setEditForm(prev => ({
        ...prev,
        is_ai: result.isAi,
        confidence: result.confidence,
        analysis: result.reasoning
      }));
    } catch (err: any) {
      console.error(err);
      alert(`AI Analysis failed: ${err.message}. Ensure the URL is a direct link to an MP4.`);
    } finally {
      setIsEditScanning(false);
    }
  };

  const handleEditFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsEditUploading(true);
    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await fetch(`${apiBase}/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        setEditForm(prev => ({ ...prev, video_url: data.url }));
        alert("Video uploaded successfully!");
      }
    } catch (err) {
      console.error(err);
      alert("Upload failed.");
    } finally {
      setIsEditUploading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBase}/challenges/${editForm.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editForm.title,
          video_url: editForm.video_url,
          is_ai: editForm.is_ai,
          analysis: editForm.analysis,
          confidence: editForm.confidence
        }),
      });
      if (res.ok) {
        setEditingChallenge(null);
        alert("Challenge updated successfully!");
        fetchChallenges();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to update challenge");
      }
    } catch (err) {
      console.error(err);
      alert("Connection error");
    }
  };

  return (

    <div className="space-y-6 md:space-y-8">
      {/* Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1 md:overflow-visible md:pb-0 md:mx-0 md:px-0 custom-scrollbar scrollbar-none">
        <button
          onClick={() => setActiveTab("challenges")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all shrink-0 ${
            activeTab === "challenges"
              ? "bg-brand-purple text-white shadow-md shadow-brand-purple/20"
              : "bg-slate-100 text-slate-400 hover:bg-slate-200"
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          Videos
        </button>
        <button
          onClick={() => setActiveTab("admins")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all shrink-0 ${
            activeTab === "admins"
              ? "bg-brand-purple text-white shadow-md shadow-brand-purple/20"
              : "bg-slate-100 text-slate-400 hover:bg-slate-200"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Admin Users
          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${
            activeTab === "admins" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"
          }`}>{admins.length}</span>
        </button>
        <button
          onClick={() => setActiveTab("settings")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all shrink-0 ${
            activeTab === "settings"
              ? "bg-brand-purple text-white shadow-md shadow-brand-purple/20"
              : "bg-slate-100 text-slate-400 hover:bg-slate-200"
          }`}
        >
          <SettingsIcon className="w-3.5 h-3.5" />
          Settings
        </button>
        <button
          onClick={() => setActiveTab("leaderboard")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all shrink-0 ${
            activeTab === "leaderboard"
              ? "bg-brand-purple text-white shadow-md shadow-brand-purple/20"
              : "bg-slate-100 text-slate-400 hover:bg-slate-200"
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          Leaderboard
        </button>
      </div>

      {/* ── Challenges Tab ── */}
      {/* ── Videos Tab ── */}
      {activeTab === "challenges" && (
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 md:gap-12">
        <div className="lg:col-span-12 xl:col-span-5 space-y-6">
          {/* Game Configuration Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-1">
              <div className="w-8 h-8 bg-brand-pink/10 rounded-xl flex items-center justify-center text-brand-pink">
                 <SettingsIcon className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-black text-slate-900 font-display">Game Configuration</h3>
            </div>
            
            <Card className="border-none p-5 md:p-6 shadow-soft bg-gradient-to-br from-white to-brand-pink/5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Video Limit</label>
                  <input 
                    type="number" 
                    className="w-full bg-white border border-slate-100 p-2.5 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-pink/10 focus:border-brand-pink/30"
                    value={settings.game_video_limit || 10}
                    onChange={(e) => setSettings({ ...settings, game_video_limit: e.target.value })}
                  />
                  <p className="text-[8px] text-slate-400 font-medium italic">Total videos per session</p>
                </div>
                
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Randomize Order</label>
                  <div className="flex items-center gap-2 h-[42px]">
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, game_video_randomize: settings.game_video_randomize === "1" ? "0" : "1" })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${settings.game_video_randomize === "1" ? "bg-brand-pink" : "bg-slate-200"}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.game_video_randomize === "1" ? "translate-x-6" : "translate-x-1"}`} />
                    </button>
                    <span className="text-[10px] font-black text-slate-600 uppercase">{settings.game_video_randomize === "1" ? "ON" : "OFF"}</span>
                  </div>
                </div>
              </div>
              <Button 
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="w-full mt-4 h-9 text-[10px] font-black uppercase tracking-widest bg-brand-pink hover:bg-brand-pink/90"
              >
                Update Game Settings
              </Button>
            </Card>
          </div>

          {/* Theme Background Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 px-1">
              <div className="w-8 h-8 bg-indigo-50 rounded-xl flex items-center justify-center text-brand-purple">
                 <Globe className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-black text-slate-900 font-display">Theme Background</h3>
            </div>
            
            <Card className="border-none p-5 md:p-6 shadow-soft bg-gradient-to-br from-white to-indigo-50/5 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Background Type</label>
                  <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, bg_source_type: "image" })}
                      className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all ${(!settings.bg_source_type || settings.bg_source_type === "image") ? "bg-white text-brand-purple shadow-sm" : "text-slate-400"}`}
                    >
                      Image
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, bg_source_type: "video" })}
                      className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all ${settings.bg_source_type === "video" ? "bg-white text-brand-purple shadow-sm" : "text-slate-400"}`}
                    >
                      Video
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest">Source Asset URL / Upload</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={settings.bg_source_type === "video" ? "https://.../video.mp4" : "https://.../image.jpg"}
                      className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                      value={settings.bg_source_url || ""}
                      onChange={(e) => setSettings({ ...settings, bg_source_url: e.target.value })}
                    />
                    
                    <div className="relative">
                      <input
                        type="file"
                        accept={settings.bg_source_type === "video" ? "video/*" : "image/*"}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setIsSavingSettings(true);
                          const formData = new FormData();
                          formData.append("file", file);
                          try {
                            const res = await fetch(`${apiBase}/upload`, {
                              method: "POST",
                              body: formData,
                            });
                            const data = await res.json();
                            if (data.url) {
                              setSettings(prev => ({ ...prev, bg_source_url: data.url }));
                              alert("Background uploaded successfully!");
                            }
                          } catch (err) {
                            console.error(err);
                            alert("Upload failed.");
                          } finally {
                            setIsSavingSettings(false);
                          }
                        }}
                      />
                      <Button 
                        type="button" 
                        className="h-[38px] px-3 shrink-0 flex items-center justify-center rounded-xl bg-brand-purple hover:bg-brand-purple/90"
                      >
                        <Upload className="w-4 h-4 text-white" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {settings.bg_source_url && (
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-100 relative bg-black max-h-[140px]">
                  {settings.bg_source_type === "video" ? (
                    (() => {
                      const ytId = getYouTubeId(settings.bg_source_url);
                      if (ytId) {
                        return (
                          <iframe
                            className="w-full h-full object-cover pointer-events-none"
                            src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&showinfo=0&rel=0`}
                            frameBorder="0"
                            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                          />
                        );
                      }
                      return (
                        <video
                          src={getAssetUrl(settings.bg_source_url)}
                          className="w-full h-full object-cover"
                          muted
                          loop
                          autoPlay
                          playsInline
                        />
                      );
                    })()
                  ) : (
                    <img
                      src={getAssetUrl(settings.bg_source_url)}
                      alt="Background Preview"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <button 
                    type="button"
                    onClick={() => setSettings(prev => ({ ...prev, bg_source_url: "" }))}
                    className="absolute top-2 right-2 bg-black/60 text-white hover:bg-rose-600 p-1.5 rounded-full transition-all z-10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <Button 
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="w-full h-9 text-[10px] font-black uppercase tracking-widest bg-brand-purple hover:bg-brand-purple/90"
              >
                Update Theme Background
              </Button>
            </Card>
          </div>

          <div className="space-y-4">
          <div className="flex items-center gap-3 px-1">
             <div className="w-8 h-8 bg-brand-purple/10 rounded-xl flex items-center justify-center text-brand-purple">
                <Plus className="w-4 h-4" />
             </div>
             <h3 className="text-lg font-black text-slate-900 font-display">Add New Video</h3>
          </div>
          
          <Card className="border-none p-5 md:p-8 shadow-soft">
            <form onSubmit={handleAdd} className="space-y-4 md:space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Video Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Neo-Tokyo Intersection"
                    className="w-full bg-slate-50 border border-slate-100 p-3 md:p-4 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all font-display"
                    value={newChallenge.title}
                    onChange={(e) => setNewChallenge({ ...newChallenge, title: e.target.value })}
                  />
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Video Asset Source</label>
                    <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setUploadMode("url")}
                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all ${uploadMode === "url" ? "bg-white text-brand-purple shadow-sm" : "text-slate-400"}`}
                      >
                        URL
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadMode("upload")}
                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all ${uploadMode === "upload" ? "bg-white text-brand-purple shadow-sm" : "text-slate-400"}`}
                      >
                        Upload
                      </button>
                    </div>
                  </div>

                  {uploadMode === "url" ? (
                    <div className="flex gap-2">
                      <input
                        type="url"
                        required
                        placeholder="https://..."
                        className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-3 md:p-4 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                        value={newChallenge.video_url}
                        onChange={(e) => setNewChallenge({ ...newChallenge, video_url: e.target.value })}
                      />
                      <Button 
                        type="button" 
                        onClick={handleAIAnalysis}
                        disabled={isScanning || !newChallenge.video_url}
                        className="h-11 md:h-14 w-11 md:w-14 p-0 shrink-0 flex items-center justify-center rounded-xl"
                      >
                        {isScanning ? <Loader2 className="w-5 h-5 animate-spin" /> : <Scan className="w-5 h-5" />}
                      </Button>
                    </div>
                  ) : (
                    <div className="relative group overflow-hidden rounded-xl border-2 border-dashed border-slate-200 hover:border-brand-purple/30 transition-all">
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer z-20"
                      />
                      
                      {newChallenge.video_url && !isUploading ? (
                        <div className="relative aspect-video bg-black w-full overflow-hidden">
                           <video 
                             src={getAssetUrl(newChallenge.video_url)} 
                             className="w-full h-full object-contain"
                             muted
                             loop
                             autoPlay
                             playsInline
                           />
                           <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center pointer-events-none">
                              <Upload className="w-8 h-8 text-white mb-2" />
                              <p className="text-[10px] font-black text-white uppercase tracking-widest">Click to Replace Video</p>
                           </div>
                           <div className="absolute top-2 left-2 bg-emerald-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest shadow-lg">
                              Uploaded
                           </div>
                        </div>
                      ) : (
                        <div className={`w-full p-4 md:p-8 flex flex-col items-center justify-center min-h-[120px] ${isUploading ? "bg-brand-purple/5" : ""}`}>
                          {isUploading ? (
                            <div className="flex flex-col items-center">
                              <Loader2 className="w-8 h-8 animate-spin text-brand-purple mb-3" />
                              <p className="text-[10px] font-black text-brand-purple uppercase tracking-widest animate-pulse">Transferring Data...</p>
                            </div>
                          ) : (
                            <>
                              <div className="w-12 h-12 bg-brand-purple/10 rounded-2xl flex items-center justify-center text-brand-purple mb-3 group-hover:scale-110 transition-transform">
                                <Upload className="w-6 h-6" />
                              </div>
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">
                                Drop MP4 or Click to Upload
                              </p>
                              <p className="text-[8px] text-slate-400 font-medium mt-1">Maximum file size: 50MB</p>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Manual Verdict Override</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      type="button"
                      onClick={() => setNewChallenge(prev => ({ ...prev, is_ai: true }))}
                      className={`py-1.5 px-3 rounded-full border-2 transition-all flex items-center justify-center gap-2 active:scale-95 ${
                        newChallenge.is_ai 
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-sm" 
                        : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="font-black text-[9px] uppercase tracking-tight">AI</span>
                    </button>

                    <button 
                      type="button"
                      onClick={() => setNewChallenge(prev => ({ ...prev, is_ai: false }))}
                      className={`py-1.5 px-3 rounded-full border-2 transition-all flex items-center justify-center gap-2 active:scale-95 ${
                        !newChallenge.is_ai 
                        ? "bg-emerald-50 border-emerald-500 text-emerald-600 shadow-sm" 
                        : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="font-black text-[9px] uppercase tracking-tight">Real</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Description</label>
                  <textarea
                    rows={3}
                    placeholder={isScanning ? "AI forensic scan in progress..." : "Explain the markers identified..."}
                    className={`w-full bg-slate-50 border border-slate-100 p-3 rounded-xl font-medium text-slate-700 text-xs focus:outline-none focus:border-brand-purple/30 resize-none italic ${isScanning ? "opacity-50" : ""}`}
                    value={newChallenge.analysis}
                    onChange={(e) => setNewChallenge({ ...newChallenge, analysis: e.target.value })}
                    disabled={isScanning}
                  />
                </div>
              </div>

              <Button type="submit" className="w-full h-10 text-xs font-bold flex items-center justify-center gap-2 rounded-full">
                <Save className="w-4 h-4" />
                Add Video
              </Button>
            </form>
          </Card>
        </div>
      </div>

        {/* List */}
        <div className="lg:col-span-12 xl:col-span-7 space-y-4 md:space-y-6">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-indigo-50 rounded-xl md:rounded-2xl flex items-center justify-center text-brand-purple">
                   <Globe className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <h3 className="text-lg md:text-xl font-black text-slate-900 font-display">Active Registry</h3>
             </div>
             <Badge variant="default" className="text-[9px] md:text-[10px] px-2 md:px-3 whitespace-nowrap">{challenges.length} Assets</Badge>
          </div>
          
          <div className="space-y-4 max-h-none xl:max-h-none overflow-visible pr-2 pb-10">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 animate-spin text-brand-purple" />
              </div>
            ) : error ? (
              <div className="p-10 md:p-20 text-center bg-rose-50 rounded-[32px] border-2 border-dashed border-rose-200">
                <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-4" />
                <p className="text-rose-600 font-bold uppercase text-[10px] md:text-xs tracking-widest">Database Offline</p>
                <p className="text-rose-400 text-[10px] mt-1">{error}</p>
              </div>
            ) : challenges.length === 0 ? (
              <div className="p-10 md:p-20 text-center bg-slate-50 rounded-[32px] md:rounded-[40px] border-2 border-dashed border-slate-100">
                <p className="text-slate-400 font-bold uppercase text-[10px] md:text-xs tracking-widest">No assets registered</p>
              </div>
            ) : (
              challenges.map((c, index) => (
                <ChallengeItem 
                  key={c.id} 
                  challenge={c} 
                  onDelete={handleDelete} 
                  onMove={handleMove}
                  onPreview={setPreviewVideo}
                  onEdit={startEdit}
                  isFirst={index === 0}
                  isLast={index === challenges.length - 1}
                  index={index}
                />
              ))
            )}
          </div>
        </div>
      </div>
      )}

      {/* ── Admin Users Tab ── */}
      {activeTab === "admins" && (
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 md:gap-12">
          {/* Add Admin Form */}
          <div className="lg:col-span-12 xl:col-span-5 space-y-4">
            <div className="flex items-center gap-3 px-1">
              <div className="w-8 h-8 bg-brand-purple/10 rounded-xl flex items-center justify-center text-brand-purple">
                <UserPlus className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-black text-slate-900 font-display">Add New Admin</h3>
            </div>

            <Card className="border-none p-5 md:p-8 shadow-soft">
              <form onSubmit={handleAddAdmin} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Username</label>
                  <input
                    id="new-admin-username"
                    type="text"
                    required
                    placeholder="e.g. john_doe"
                    className="w-full bg-slate-50 border border-slate-100 p-3 md:p-4 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                    value={newAdmin.username}
                    onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Password</label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="new-admin-password"
                      type="password"
                      required
                      minLength={6}
                      placeholder="Min. 6 characters"
                      className="w-full bg-slate-50 border border-slate-100 pl-10 pr-4 py-3 md:py-4 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                      value={newAdmin.password}
                      onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      id="new-admin-confirm-password"
                      type="password"
                      required
                      placeholder="Repeat password"
                      className="w-full bg-slate-50 border border-slate-100 pl-10 pr-4 py-3 md:py-4 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                      value={newAdmin.confirmPassword}
                      onChange={(e) => setNewAdmin({ ...newAdmin, confirmPassword: e.target.value })}
                    />
                  </div>
                </div>

                {adminFormError && (
                  <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <p className="text-rose-600 text-xs font-semibold">{adminFormError}</p>
                  </div>
                )}
                {adminFormSuccess && (
                  <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <p className="text-emerald-700 text-xs font-semibold">{adminFormSuccess}</p>
                  </div>
                )}

                <Button type="submit" disabled={isAddingAdmin} className="w-full h-10 text-xs font-bold flex items-center justify-center gap-2 rounded-full">
                  {isAddingAdmin ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  Create Admin Account
                </Button>
              </form>
            </Card>
          </div>

          {/* Admin List */}
          <div className="lg:col-span-12 xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-indigo-50 rounded-xl md:rounded-2xl flex items-center justify-center text-brand-purple">
                  <Users className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <h3 className="text-lg md:text-xl font-black text-slate-900 font-display">Admin Accounts</h3>
              </div>
              <Badge variant="default" className="text-[9px] md:text-[10px] px-2 md:px-3">{admins.length} Admins</Badge>
            </div>

            <div className="space-y-3">
              {adminsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-purple" />
                </div>
              ) : admins.length === 0 ? (
                <div className="p-12 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-100">
                  <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">No admins found</p>
                </div>
              ) : (
                admins.map((admin) => (
                  <Card key={admin.id} className="p-4 bg-white border-2 border-transparent hover:border-brand-purple/10 transition-all shadow-sm group">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-purple to-indigo-600 flex items-center justify-center text-white font-black text-sm uppercase shadow-md shadow-brand-purple/20">
                          {admin.username.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-slate-900 text-sm font-display">{admin.username}</p>
                          <p className="text-[9px] text-slate-400 font-medium uppercase tracking-widest mt-0.5">
                            Added {new Date(admin.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 rounded-full">
                          <Shield className="w-3 h-3 text-emerald-500" />
                          <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Admin</span>
                        </div>
                        {admins.length > 1 && (
                          <button
                            onClick={() => handleDeleteAdmin(admin.id, admin.username)}
                            className="p-2 bg-rose-50 text-rose-500 rounded-lg hover:bg-rose-500 hover:text-white transition-all shadow-sm opacity-0 group-hover:opacity-100 cursor-pointer"
                            title={`Remove ${admin.username}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>

            <p className="text-[9px] text-slate-300 text-center font-medium uppercase tracking-widest pt-2">
              The last remaining admin account cannot be deleted.
            </p>
          </div>
        </div>
      )}
      {/* ── Settings Tab ── */}
      {activeTab === "settings" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-pink/10 rounded-2xl flex items-center justify-center text-brand-pink">
                <SettingsIcon className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-black text-slate-900 font-display">System Settings</h3>
            </div>
          </div>

          <Card className="border-none p-6 md:p-10 shadow-soft">
            <form onSubmit={handleSaveSettings} className="space-y-8">
              {/* Contact Settings Section */}
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-brand-purple" />
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Contact Information</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Emails List */}
                  <div className="space-y-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Addresses</label>
                    <div className="space-y-2">
                      {emails.map((email, idx) => (
                        <div key={`email-${idx}`} className="flex items-center justify-between bg-slate-50 border border-slate-100 px-4 py-2.5 rounded-xl group hover:border-brand-purple/15 transition-all">
                          <div className="flex items-center gap-2.5">
                            <Mail className="w-3.5 h-3.5 text-brand-purple" />
                            <span className="text-xs font-bold text-slate-700">{email}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeEmail(idx)}
                            className="text-slate-400 hover:text-rose-500 p-1 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {emails.length === 0 && (
                        <p className="text-[10px] text-slate-400 font-medium italic">No emails configured. Will use default.</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        placeholder="e.g. hello@loops.media"
                        className="flex-1 bg-slate-50 border border-slate-100 px-4 py-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addEmail();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        onClick={addEmail}
                        className="h-[38px] px-4 font-black uppercase text-[10px] tracking-widest bg-brand-purple hover:bg-brand-purple/95 flex items-center justify-center gap-1.5 rounded-xl animate-pulse-subtle"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </Button>
                    </div>
                  </div>

                  {/* Phone Numbers List */}
                  <div className="space-y-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Phone Numbers</label>
                    <div className="space-y-2">
                      {phones.map((phone, idx) => (
                        <div key={`phone-${idx}`} className="flex items-center justify-between bg-slate-50 border border-slate-100 px-4 py-2.5 rounded-xl group hover:border-brand-purple/15 transition-all">
                          <div className="flex items-center gap-2.5">
                            <Phone className="w-3.5 h-3.5 text-brand-purple" />
                            <span className="text-xs font-bold text-slate-700">{phone}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removePhone(idx)}
                            className="text-slate-400 hover:text-rose-500 p-1 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {phones.length === 0 && (
                        <p className="text-[10px] text-slate-400 font-medium italic">No phone numbers configured. Will use default.</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. +1 (800) 555-0199"
                        className="flex-1 bg-slate-50 border border-slate-100 px-4 py-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addPhone();
                          }
                        }}
                      />
                      <Button
                        type="button"
                        onClick={addPhone}
                        className="h-[38px] px-4 font-black uppercase text-[10px] tracking-widest bg-brand-purple hover:bg-brand-purple/95 flex items-center justify-center gap-1.5 rounded-xl animate-pulse-subtle"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ranks Configuration Section */}
              <div className="space-y-6 pt-6 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-brand-purple" />
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Rank Names</h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Elite (90-100%)</label>
                    <input
                      type="text"
                      placeholder="AI Expert"
                      className="w-full bg-slate-50 border border-slate-100 p-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all font-display"
                      value={settings.rank_name_90 || ""}
                      onChange={(e) => setSettings({ ...settings, rank_name_90: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Expert (75-89%)</label>
                    <input
                      type="text"
                      placeholder="Analyst"
                      className="w-full bg-slate-50 border border-slate-100 p-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all font-display"
                      value={settings.rank_name_75 || ""}
                      onChange={(e) => setSettings({ ...settings, rank_name_75: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Intermediate (50-74%)</label>
                    <input
                      type="text"
                      placeholder="Technician"
                      className="w-full bg-slate-50 border border-slate-100 p-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all font-display"
                      value={settings.rank_name_50 || ""}
                      onChange={(e) => setSettings({ ...settings, rank_name_50: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Novice (0-49%)</label>
                    <input
                      type="text"
                      placeholder="Novice"
                      className="w-full bg-slate-50 border border-slate-100 p-2.5 rounded-xl font-bold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all font-display"
                      value={settings.rank_name_0 || ""}
                      onChange={(e) => setSettings({ ...settings, rank_name_0: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button 
                  type="submit" 
                  disabled={isSavingSettings}
                  className="px-10 h-12 text-xs font-black uppercase tracking-widest rounded-full shadow-lg shadow-brand-purple/20 flex items-center justify-center gap-2"
                >
                  {isSavingSettings ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Update
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ── Leaderboard Tab ── */}
      {activeTab === "leaderboard" && (
        <div className="bg-white rounded-[32px] p-6 md:p-10 shadow-soft">
          <Leaderboard />
        </div>
      )}

      {/* Preview Modal */}
      {previewVideo && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewVideo(null)}
        >
          <div className="relative w-full max-w-4xl aspect-video bg-black rounded-[32px] overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <video 
              src={getAssetUrl(previewVideo)} 
              controls 
              autoPlay 
              className="w-full h-full"
            />
            <button 
              onClick={() => setPreviewVideo(null)}
              className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white p-2 rounded-full backdrop-blur-md transition-all"
            >
              <Plus className="w-6 h-6 rotate-45" />
            </button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingChallenge && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
          onClick={() => setEditingChallenge(null)}
        >
          <div 
            className="relative w-full max-w-2xl bg-white rounded-[32px] p-6 md:p-8 shadow-2xl my-8" 
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-purple/10 rounded-2xl flex items-center justify-center text-brand-purple">
                  <Video className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-slate-900 font-display">Edit Video Details</h3>
              </div>
              <button 
                onClick={() => setEditingChallenge(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-500 p-2 rounded-full transition-all"
              >
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4 md:space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Video Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Neo-Tokyo Intersection"
                    className="w-full bg-slate-50 border border-slate-100 p-3 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all font-display"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  />
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Video Asset Source</label>
                    <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setEditUploadMode("url")}
                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all ${editUploadMode === "url" ? "bg-white text-brand-purple shadow-sm" : "text-slate-400"}`}
                      >
                        URL
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditUploadMode("upload")}
                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all ${editUploadMode === "upload" ? "bg-white text-brand-purple shadow-sm" : "text-slate-400"}`}
                      >
                        Upload
                      </button>
                    </div>
                  </div>

                  {editUploadMode === "url" ? (
                    <div className="flex gap-2">
                      <input
                        type="url"
                        required
                        placeholder="https://..."
                        className="flex-1 min-w-0 bg-slate-50 border border-slate-100 p-3 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/10 focus:border-brand-purple/30 transition-all"
                        value={editForm.video_url}
                        onChange={(e) => setEditForm({ ...editForm, video_url: e.target.value })}
                      />
                      <Button 
                        type="button" 
                        onClick={handleEditAIAnalysis}
                        disabled={isEditScanning || !editForm.video_url}
                        className="h-11 w-11 p-0 shrink-0 flex items-center justify-center rounded-xl font-black uppercase tracking-widest bg-brand-purple hover:bg-brand-purple/90"
                      >
                        {isEditScanning ? <Loader2 className="w-5 h-5 animate-spin" /> : <Scan className="w-5 h-5" />}
                      </Button>
                    </div>
                  ) : (
                    <div className="relative group overflow-hidden rounded-xl border-2 border-dashed border-slate-200 hover:border-brand-purple/30 transition-all">
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleEditFileUpload}
                        className="absolute inset-0 opacity-0 cursor-pointer z-20"
                      />
                      
                      {editForm.video_url && !isEditUploading ? (
                        <div className="relative aspect-video bg-black w-full overflow-hidden max-h-[180px]">
                           <video 
                             src={getAssetUrl(editForm.video_url)} 
                             className="w-full h-full object-contain"
                             muted
                             loop
                             autoPlay
                             playsInline
                           />
                           <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center pointer-events-none">
                              <Upload className="w-8 h-8 text-white mb-2" />
                              <p className="text-[10px] font-black text-white uppercase tracking-widest">Click to Replace Video</p>
                           </div>
                           <div className="absolute top-2 left-2 bg-emerald-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest shadow-lg">
                              Uploaded
                           </div>
                        </div>
                      ) : (
                        <div className={`w-full p-4 flex flex-col items-center justify-center min-h-[120px] ${isEditUploading ? "bg-brand-purple/5" : ""}`}>
                          {isEditUploading ? (
                            <div className="flex flex-col items-center">
                              <Loader2 className="w-8 h-8 animate-spin text-brand-purple mb-3" />
                              <p className="text-[10px] font-black text-brand-purple uppercase tracking-widest animate-pulse">Transferring Data...</p>
                            </div>
                          ) : (
                            <>
                              <div className="w-10 h-10 bg-brand-purple/10 rounded-2xl flex items-center justify-center text-brand-purple mb-2 group-hover:scale-110 transition-transform">
                                <Upload className="w-5 h-5" />
                              </div>
                              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">
                                Drop MP4 or Click to Upload
                              </p>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Manual Verdict Override</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      type="button"
                      onClick={() => setEditForm(prev => ({ ...prev, is_ai: true }))}
                      className={`py-2 px-3 rounded-full border-2 transition-all flex items-center justify-center gap-2 active:scale-95 ${
                        editForm.is_ai 
                        ? "bg-rose-50 border-rose-500 text-rose-600 shadow-sm" 
                        : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="font-black text-[9px] uppercase tracking-tight">AI</span>
                    </button>

                    <button 
                      type="button"
                      onClick={() => setEditForm(prev => ({ ...prev, is_ai: false }))}
                      className={`py-2 px-3 rounded-full border-2 transition-all flex items-center justify-center gap-2 active:scale-95 ${
                        !editForm.is_ai 
                        ? "bg-emerald-50 border-emerald-500 text-emerald-600 shadow-sm" 
                        : "bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200"
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="font-black text-[9px] uppercase tracking-tight">Real</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Description</label>
                  <textarea
                    rows={3}
                    placeholder={isEditScanning ? "AI forensic scan in progress..." : "Explain the markers identified..."}
                    className={`w-full bg-slate-50 border border-slate-100 p-3 rounded-xl font-medium text-slate-700 text-xs focus:outline-none focus:border-brand-purple/30 resize-none italic ${isEditScanning ? "opacity-50" : ""}`}
                    value={editForm.analysis}
                    onChange={(e) => setEditForm({ ...editForm, analysis: e.target.value })}
                    disabled={isEditScanning}
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <Button 
                  type="button" 
                  onClick={() => setEditingChallenge(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 h-10 px-5 text-xs font-bold rounded-full"
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-10 px-6 text-xs font-bold flex items-center justify-center gap-2 rounded-full">
                  <Save className="w-4 h-4" />
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ChallengeItem({ challenge: c, onDelete, onMove, onPreview, onEdit, isFirst, isLast, index }: { 
  challenge: Challenge, 
  onDelete: (id: number) => void,
  onMove: (index: number, direction: "up" | "down") => void,
  onPreview: (url: string) => void,
  onEdit: (challenge: Challenge) => void,
  isFirst: boolean,
  isLast: boolean,
  index: number
}) {
  const [meta, setMeta] = useState<{ duration?: number, size?: string }>({});
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const videoUrl = getAssetUrl(c.video_url);

    // Only attempt metadata fetch if it's a local video or from a known CORS-friendly domain
    // External domains like w3schools often block HEAD requests/CORS
    if (c.video_url.startsWith('http')) {
       // For external URLs, we might not be able to get the size via JS due to CORS
       // But we can still try to load the duration from the video element later
    } else {
        fetch(videoUrl, { method: "HEAD" })
          .then(res => {
            const size = res.headers.get("content-length");
            if (size) {
              const mb = parseInt(size) / (1024 * 1024);
              setMeta(prev => ({ ...prev, size: `${mb.toFixed(2)} MB` }));
            }
          })
          .catch(() => {});
    }

    const video = document.createElement("video");
    video.src = videoUrl;
    video.onloadedmetadata = () => {
      setMeta(prev => ({ ...prev, duration: video.duration }));
    };
  }, [c.video_url]);

  return (
    <Card className="p-4 bg-white hover:border-brand-purple/20 border-2 border-transparent transition-all relative group shadow-sm hover:shadow-md">
       <div className="absolute top-4 right-4 flex items-center gap-2 opacity-100 sm:opacity-10 sm:group-hover:opacity-100 transition-opacity z-10">
        <div className="flex flex-col gap-1 mr-2">
          <button
            onClick={() => onMove(index, "up")}
            disabled={isFirst}
            className={`p-1 rounded-md transition-all ${isFirst ? "text-slate-200" : "text-slate-400 hover:bg-brand-purple/10 hover:text-brand-purple cursor-pointer"}`}
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => onMove(index, "down")}
            disabled={isLast}
            className={`p-1 rounded-md transition-all ${isLast ? "text-slate-200" : "text-slate-400 hover:bg-brand-purple/10 hover:text-brand-purple cursor-pointer"}`}
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
        <button
          onClick={() => onDelete(c.id)}
          className="p-2 bg-rose-50 text-rose-500 rounded-lg hover:bg-rose-500 hover:text-white transition-all shadow-sm cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 md:gap-6">
        <div 
          onClick={() => onPreview(c.video_url)}
          className="w-full sm:w-32 md:w-40 aspect-video bg-slate-900 rounded-xl md:rounded-3xl overflow-hidden shrink-0 relative shadow-inner cursor-pointer group/vid"
        >
          <video 
            src={getAssetUrl(c.video_url)} 
            className="w-full h-full object-cover opacity-60 grayscale group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500" 
            onWaiting={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onLoadedData={() => setIsBuffering(false)}
            onError={() => {
              setIsBuffering(false);
              setHasError(true);
            }}
          />
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/vid:opacity-100 flex items-center justify-center transition-opacity">
             <Play className="w-8 h-8 text-white fill-current" />
          </div>
          {isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            </div>
          )}
          {hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-rose-900/40 p-2 text-center">
              <AlertTriangle className="w-4 h-4 text-white mb-1" />
              <p className="text-[7px] text-white font-bold uppercase tracking-tight">Source Missing</p>
            </div>
          )}
          <div className="absolute bottom-1.5 right-1.5 font-bold text-[8px] md:text-[9px] bg-black/60 backdrop-blur-sm px-1.5 md:px-2 py-0.5 text-white rounded-full">
            {meta.duration ? `${Math.floor(meta.duration)}s` : "..."}
          </div>
        </div>
        <div className="flex-1 min-w-0 py-0.5 text-left w-full">
          <div className="flex flex-wrap items-center justify-start gap-2 mb-2">
            {c.is_ai ? (
              <Badge variant="error" className="scale-90 md:scale-100 origin-left">AI</Badge>
            ) : (
              <Badge variant="success" className="scale-90 md:scale-100 origin-left">Real</Badge>
            )}
            {meta.size && (
              <span className="text-[9px] md:text-[10px] font-bold text-brand-purple bg-indigo-50 px-2 rounded-full uppercase tracking-widest">{meta.size}</span>
            )}
          </div>
          <h4 className="font-black text-slate-900 text-base md:text-lg font-display tracking-tight truncate leading-tight mb-1">{c.title}</h4>
          <div className="flex items-center justify-start gap-1.5 text-slate-400">
             <Globe className="w-3 h-3" />
             <p className="text-[9px] md:text-[10px] font-medium truncate opacity-60 max-w-[150px] md:max-w-none">{c.video_url}</p>
          </div>
          {c.analysis && (
            <p className="text-[10px] md:text-xs text-slate-500 font-medium italic mt-2 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100/50">
              "{c.analysis}"
            </p>
          )}
          <div className="mt-3 md:mt-4 flex flex-wrap items-center justify-start gap-3 md:gap-4 border-t border-slate-50 pt-3 md:pt-4">
             <div className="flex items-center gap-1.5 text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <FileText className="w-3 md:w-3.5 h-3 md:h-3.5 text-brand-purple" />
                <span>Logs</span>
             </div>
             <div className="flex items-center gap-1.5 text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <Shield className="w-3 md:w-3.5 h-3 md:h-3.5 text-brand-pink" />
                <span>Verified</span>
             </div>
             <button
                onClick={() => onEdit(c)}
                className="flex items-center gap-1.5 text-[8px] md:text-[10px] font-bold text-brand-purple hover:text-brand-purple/80 uppercase tracking-widest cursor-pointer ml-auto transition-all"
             >
                <Pencil className="w-3 h-3 text-brand-purple" />
                <span>Edit Details</span>
             </button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function getYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

