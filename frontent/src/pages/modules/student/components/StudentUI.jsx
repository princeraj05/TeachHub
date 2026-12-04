// Shared presentational pieces for the Student module (light + dark aware).
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { FaChevronRight, FaTimes } from "react-icons/fa";

import { SORA, CARD, TONES } from "./studentTheme";

export const PageHeader = ({ title, subtitle, icon, action }) => (
  <header className="hidden md:flex items-start justify-between gap-3 px-1">
    <div className="flex items-center gap-3 min-w-0">
      {icon && (
        <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white text-lg flex items-center justify-center shadow-lg shadow-purple-600/25 shrink-0">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </header>
);

export const SectionTitle = ({ children, action }) => (
  <div className="flex items-center justify-between px-1">
    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">{children}</h3>
    {action}
  </div>
);

export const StatTile = ({ icon, label, value, hint, tone = "purple" }) => {
  const t = TONES[tone] || TONES.purple;
  return (
    <div className={`${CARD} p-4 flex flex-col gap-3`}>
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-base ${t.soft}`}>{icon}</span>
      <div>
        <p className="text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-none">{value}</p>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1.5">{label}</p>
        {hint && <p className={`text-[11px] font-bold mt-1 ${t.text}`}>{hint}</p>}
      </div>
    </div>
  );
};

export const ProgressBar = ({ value, tone = "purple", className = "" }) => {
  const t = TONES[tone] || TONES.purple;
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden ${className}`}>
      <div className={`h-full rounded-full ${t.bar} transition-all duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
};

export const ProgressRing = ({ value, size = 96, stroke = 8, tone = "emerald", label }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const strokeCls = {
    emerald: "stroke-emerald-500",
    amber: "stroke-amber-500",
    rose: "stroke-rose-500",
    purple: "stroke-purple-500",
  }[tone] || "stroke-purple-500";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-100 dark:stroke-white/10" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className={`${strokeCls} transition-all duration-700`}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-black text-slate-900 dark:text-white leading-none">{Math.round(pct)}%</span>
        {label && <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-1">{label}</span>}
      </span>
    </div>
  );
};

export const EmptyState = ({ icon, title, subtitle, action }) => (
  <div className={`${CARD} p-8 sm:p-10 flex flex-col items-center text-center`}>
    <span className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 text-2xl flex items-center justify-center">
      {icon}
    </span>
    <p className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</p>
    {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm">{subtitle}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/[0.06] ${className}`} />
);

export const Pill = ({ children, tone = "slate", className = "" }) => {
  const t = TONES[tone] || TONES.slate;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${t.soft} ${className}`}>
      {children}
    </span>
  );
};

export const Segmented = ({ options, value, onChange }) => (
  <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/10 overflow-x-auto max-w-full">
    {options.map((o) => {
      const active = o.value === value;
      return (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-3.5 h-9 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
            active
              ? "bg-white dark:bg-[#1E293B] text-purple-700 dark:text-white shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      );
    })}
  </div>
);

export const NavTile = ({ to, onClick, icon, label, desc, tone = "purple" }) => {
  const t = TONES[tone] || TONES.purple;
  const cls =
    "group w-full text-left flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/[0.06] hover:bg-white dark:hover:bg-white/[0.06] hover:border-purple-300 dark:hover:border-purple-500/40 hover:shadow-md transition-all min-w-0 cursor-pointer";
  const body = (
    <>
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0 ${t.soft}`}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">{label}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{desc}</span>
      </span>
      <FaChevronRight className="text-[10px] text-slate-300 dark:text-slate-600 shrink-0 group-hover:text-purple-500 group-hover:translate-x-0.5 transition" />
    </>
  );
  return to ? (
    <Link to={to} className={cls}>{body}</Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>{body}</button>
  );
};

// Bottom sheet on mobile, centered dialog on larger screens. Rendered into <body>
// so it sits above the layout's bottom navigation.
export const Sheet = ({ open, onClose, title, subtitle, children, maxWidth = "sm:max-w-xl" }) => {
  if (!open) return null;
  return createPortal(
    <div
      style={{ fontFamily: SORA }}
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`bg-white dark:bg-[#0B132A] border border-slate-200 dark:border-white/10 rounded-t-3xl sm:rounded-3xl w-full ${maxWidth} shadow-2xl max-h-[88vh] flex flex-col text-left animate-fadeIn pb-[env(safe-area-inset-bottom)]`}
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-white/15" />
        <div className="p-5 pb-4 flex items-start justify-between gap-3 border-b border-slate-100 dark:border-white/5">
          <div className="min-w-0">
            <p className="text-lg font-black tracking-tight text-slate-900 dark:text-white">{title}</p>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
};
