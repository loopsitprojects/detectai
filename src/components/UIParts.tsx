import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Button({ className, variant = "primary", size = "md", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "outline"; size?: "sm" | "md" | "lg" }) {
  const variants = {
    primary: "bg-brand-purple text-white hover:bg-brand-purple/90 shadow-md",
    secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200",
    outline: "border-2 border-brand-purple/20 text-brand-purple hover:bg-brand-purple/5",
  };
  
  const sizes = {
    sm: "px-4 py-1.5 text-xs",
    md: "px-6 py-2.5 text-sm",
    lg: "px-8 py-3 text-base",
  };

  return (
    <button
      className={cn(
        "rounded-full font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("bg-white rounded-3xl shadow-soft p-6 relative overflow-hidden transition-all", className)}>
      {children}
    </div>
  );
}

export function Badge({ children, variant = "default", className }: { children: React.ReactNode; variant?: "default" | "warning" | "error" | "success" | "purple"; className?: string }) {
  const variants = {
    default: "bg-slate-100 text-slate-600",
    warning: "bg-amber-50 text-amber-600 border border-amber-100",
    error: "bg-rose-50 text-rose-600 border border-rose-100",
    success: "bg-emerald-50 text-emerald-600 border border-emerald-100",
    purple: "bg-indigo-50 text-indigo-600 border border-indigo-100",
  };
  return <span className={cn("px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider", variants[variant], className)}>{children}</span>;
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-10 text-center">
      <p className="text-brand-purple font-bold text-xs uppercase tracking-widest mb-2 font-display">{subtitle}</p>
      <h2 className="text-4xl font-black text-slate-900 font-display">{title}</h2>
    </div>
  );
}
