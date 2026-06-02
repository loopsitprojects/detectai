import React, { useState, useEffect } from "react";
import { AdminLogin } from "./AdminLogin";
import { AdminDashboard } from "./AdminDashboard";
import { apiBase } from "../lib/api";
import { Loader2, LogOut } from "lucide-react";

/**
 * Wraps the /admin route behind authentication.
 * - On mount: checks sessionStorage for a token and verifies it with the server.
 * - If valid → renders AdminDashboard with a logout button.
 * - If invalid / no token → renders AdminLogin.
 */
export function ProtectedAdminRoute() {
  const [status, setStatus] = useState<"checking" | "authenticated" | "unauthenticated">("checking");

  const verify = async () => {
    const token = sessionStorage.getItem("admin_token");
    if (!token) {
      setStatus("unauthenticated");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/auth/verify`, {
        headers: { "x-admin-token": token },
      });
      setStatus(res.ok ? "authenticated" : "unauthenticated");
    } catch {
      setStatus("unauthenticated");
    }
  };

  useEffect(() => {
    verify();
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem("admin_token");
    setStatus("unauthenticated");
  };

  if (status === "checking") {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-brand-purple" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <AdminLogin onLoginSuccess={() => setStatus("authenticated")} />;
  }

  return (
    <div className="relative">
      {/* Logout button pinned top-right within the admin panel */}
      <div className="absolute top-0 right-1 z-20">
        <button
          id="admin-logout-btn"
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-rose-500 transition-colors py-1 px-2 rounded-lg hover:bg-rose-50"
        >
          <LogOut className="w-3 h-3" />
          Logout
        </button>
      </div>
      <AdminDashboard />
    </div>
  );
}
