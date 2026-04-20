"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { breakdownTask, getNudge } from "@/lib/ai";
import { todayKey, todayLabel, formatTime, getGreeting } from "@/lib/dates";
import type { Task, AINudge, UserProfile } from "@/types";

const TAG_COLORS: Record<string, string> = {
  health: "bg-emerald-50 text-emerald-600 border-emerald-200",
  work: "bg-blue-50 text-blue-600 border-blue-200",
  planning: "bg-violet-50 text-violet-600 border-violet-200",
  personal: "bg-amber-50 text-amber-600 border-amber-200",
  errand: "bg-rose-50 text-rose-600 border-rose-200",
};

const TAGS = ["health", "work", "planning", "personal", "errand"];

const DEFAULT_TASKS: Task[] = [
  { id: "1", title: "Morning walk (15 min)", time: "7:00 AM", tag: "health", done: false, date: todayKey() },
  { id: "2", title: "Review project notes", time: "9:00 AM", tag: "work", done: false, date: todayKey() },
  { id: "3", title: "Reply to emails", time: "10:00 AM", tag: "work", done: true, date: todayKey() },
  { id: "4", title: "Lunch break — step away", time: "12:30 PM", tag: "health", done: false, date: todayKey() },
  { id: "5", title: "Deep work block", time: "2:00 PM", tag: "work", done: false, date: todayKey() },
  { id: "6", title: "Plan tomorrow's tasks", time: "5:00 PM", tag: "planning", done: false, date: todayKey() },
];

export default function TodayPage() {
  const [tasks, setTasks] = useLocalStorage<Task[]>("adhd-cal-tasks", DEFAULT_TASKS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState<string | null>(null);
  const [breakdownSteps, setBreakdownSteps] = useState<string[]>([]);
  const [breakdownLoading, setBreakdownLoading] = useState(false);
  const [nudge, setNudge] = useState<AINudge | null>(null);
  const [nudgeLoading, setNudgeLoading] = useState(false);
  const [justCompleted, setJustCompleted] = useState<string | null>(null);
  const [levelUpToast, setLevelUpToast] = useState<number | null>(null);
  
  const [userProfile, setUserProfile] = useLocalStorage<UserProfile>("adhd-cal-profile", {
    level: 1,
    xp: 0,
    streak: 0,
    totalTasksDone: 0,
  });
  const [floatingXP, setFloatingXP] = useState<{ id: string, amount: number } | null>(null);

  const today = todayKey();
  const todayTasks = tasks.filter((t) => !t.date || t.date === today);
  const pending = todayTasks.filter((t) => !t.done);
  const done = todayTasks.filter((t) => t.done);
  const progress = todayTasks.length > 0 ? (done.length / todayTasks.length) * 100 : 0;

  function toggle(id: string) {
    const task = tasks.find((t) => t.id === id);
    if (task && !task.done) {
      setJustCompleted(id);
      setTimeout(() => setJustCompleted(null), 800);
      
      const baseXP = 10;
      const bonusXP = Math.floor(Math.random() * 5); // 0-4 bonus
      const earnedXP = baseXP + bonusXP;
      
      setFloatingXP({ id, amount: earnedXP });
      setTimeout(() => setFloatingXP(null), 1200);
      
      setUserProfile((prev) => {
        let newXp = prev.xp + earnedXP;
        let newLevel = prev.level;
        const xpRequired = Math.floor(100 * Math.pow(1.3, prev.level - 1));
        
        if (newXp >= xpRequired) {
          newLevel += 1;
          newXp -= xpRequired;
          setLevelUpToast(newLevel);
          setTimeout(() => setLevelUpToast(null), 3500);
        }
        
        const p = { ...prev, level: newLevel, xp: newXp, totalTasksDone: prev.totalTasksDone + 1 };
        
        // Streak logic
        if (prev.lastCompletedDate !== today) {
           const lastDate = prev.lastCompletedDate ? new Date(prev.lastCompletedDate) : new Date(0);
           const currDate = new Date(today);
           const diffTime = Math.abs(currDate.getTime() - lastDate.getTime());
           const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
           
           if (diffDays === 1) {
             p.streak += 1;
           } else if (diffDays > 1) {
             p.streak = 1;
           } else if (!prev.lastCompletedDate) {
             p.streak = 1;
           }
           p.lastCompletedDate = today;
        }
        return p;
      });
    }
    
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  function addTask(title: string, time: string, tag: string) {
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      time: time ? formatTime(time) : undefined,
      tag: tag || undefined,
      done: false,
      date: today,
    };
    setTasks((prev) => [...prev, newTask]);
  }

  const handleBreakdown = useCallback(async (taskTitle: string) => {
    const apiKey = localStorage.getItem("adhd-cal-settings");
    let key = "";
    try {
      const settings = apiKey ? JSON.parse(apiKey) : {};
      key = settings.apiKey || "";
    } catch { /* ignore */ }

    if (!key) {
      alert("Please add your Anthropic API key in Settings first.");
      return;
    }

    setBreakdownOpen(taskTitle);
    setBreakdownLoading(true);
    setBreakdownSteps([]);

    try {
      const result = await breakdownTask(key, taskTitle);
      setBreakdownSteps(result.steps);
    } catch (err) {
      console.error(err);
      setBreakdownSteps(["Could not break down the task. Please try again."]);
    } finally {
      setBreakdownLoading(false);
    }
  }, []);

  const handleNudge = useCallback(async () => {
    const apiKey = localStorage.getItem("adhd-cal-settings");
    let key = "";
    try {
      const settings = apiKey ? JSON.parse(apiKey) : {};
      key = settings.apiKey || "";
    } catch { /* ignore */ }

    if (!key) {
      // Show fallback nudge
      setNudge({ message: "You've got this! Every small step counts.", emoji: "🌟" });
      return;
    }

    setNudgeLoading(true);
    try {
      const context = `${pending.length} tasks remaining today, ${done.length} completed`;
      const result = await getNudge(key, context);
      setNudge(result);
    } catch {
      setNudge({ message: "You're doing amazing — keep going!", emoji: "💪" });
    } finally {
      setNudgeLoading(false);
    }
  }, [pending.length, done.length]);

  function addSubtasksFromBreakdown(parentTitle: string, steps: string[]) {
    const newTasks: Task[] = steps.map((step) => ({
      id: crypto.randomUUID(),
      title: step,
      done: false,
      tag: "work",
      date: today,
    }));
    setTasks((prev) => [...prev, ...newTasks]);
    setBreakdownOpen(null);
    setBreakdownSteps([]);
  }

  return (
    <>
      <div className="flex min-h-full flex-col px-5 pb-8 pt-8">
        {/* ── Header ── */}
        <header className="mb-8 animate-fade-in relative z-10">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400/80 mb-1">
                {todayLabel()}
              </p>
              <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">
                {getGreeting()} <span className="inline-block animate-wiggle">👋</span>
              </h1>
            </div>
            
            <a href="/profile" className="flex items-center gap-2 rounded-full glass-card px-4 py-2 hover:bg-white/80 transition-all shadow-sm">
              <span className="text-sm">🏆</span>
              <span className="text-xs font-black bg-gradient-to-br from-amber-400 to-amber-600 bg-clip-text text-transparent">Lv {userProfile.level}</span>
            </a>
          </div>

          {/* Progress bar */}
          {todayTasks.length > 0 && (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs text-gray-500">
                <span className="font-medium">{done.length} of {todayTasks.length} done</span>
                <span className="font-semibold text-indigo-600">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${progress}%`,
                    background: progress === 100
                      ? "linear-gradient(90deg, #10b981, #34d399)"
                      : "linear-gradient(90deg, #6366f1, #8b5cf6)",
                  }}
                />
              </div>
              {progress === 100 && (
                <p className="mt-2 text-center text-sm font-medium text-emerald-600 animate-confetti-pop">
                  🎉 All done! You crushed it today!
                </p>
              )}
            </div>
          )}
        </header>

        {/* ── AI Nudge ── */}
        <div className="mb-6 animate-slide-up relative z-10" style={{ animationDelay: "100ms" }}>
          <button
            type="button"
            onClick={handleNudge}
            disabled={nudgeLoading}
            className="group flex w-full items-center gap-4 rounded-[2rem] glass-card-strong p-4 text-left transition-all hover:shadow-luxury active:scale-[0.98]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.25rem] bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-xl text-white shadow-md">
              {nudgeLoading ? (
                <span className="animate-spin">⏳</span>
              ) : (
                "✨"
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="mb-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-indigo-900/40">
                Daily Nudge
              </p>
              {nudge ? (
                <p className="text-sm font-semibold text-slate-800 leading-tight">
                  {nudge.emoji} {nudge.message}
                </p>
              ) : (
                <p className="text-sm font-semibold text-slate-400">
                  Tap for AI motivation
                </p>
              )}
            </div>
          </button>
        </div>

        {/* ── Pending tasks ── */}
        {pending.length > 0 && (
          <section className="mb-8 animate-slide-up relative z-10" style={{ animationDelay: "150ms" }}>
            <h2 className="mb-3 ml-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400/80">
              Focus Blocks · {pending.length}
            </h2>
            <ul className="space-y-2 stagger-list">
              {pending.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggle={toggle}
                  onDelete={deleteTask}
                  onBreakdown={handleBreakdown}
                  isJustCompleted={justCompleted === task.id}
                  floatingXPAmount={floatingXP?.id === task.id ? floatingXP.amount : null}
                />
              ))}
            </ul>
          </section>
        )}

        {/* ── Completed tasks ── */}
        {done.length > 0 && (
          <section className="mb-5 animate-slide-up relative z-10" style={{ animationDelay: "200ms" }}>
            <h2 className="mb-3 ml-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">
              Cleared · {done.length}
            </h2>
            <ul className="space-y-2">
              {done.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggle={toggle}
                  onDelete={deleteTask}
                  onBreakdown={handleBreakdown}
                  isJustCompleted={false}
                  floatingXPAmount={null}
                />
              ))}
            </ul>
          </section>
        )}

        {/* Empty state */}
        {todayTasks.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-gray-400 animate-fade-in">
            <span className="text-5xl">🌿</span>
            <p className="text-sm font-medium">No tasks for today yet.</p>
            <p className="text-xs">Tap below to add your first task!</p>
          </div>
        )}

        <div className="flex-1" />

        {/* ── Add Task button ── */}
        {/* Level-up toast */}
        {levelUpToast !== null && (
          <div className="fixed top-5 left-1/2 z-[70] -translate-x-1/2 w-[calc(100%-2.5rem)] max-w-sm animate-slide-up">
            <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-4 shadow-2xl shadow-amber-200">
              <span className="text-3xl">🏆</span>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-amber-900/70">Level Up!</p>
                <p className="text-base font-extrabold text-white">You reached Level {levelUpToast}!</p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 animate-slide-up relative z-10 pb-6" style={{ animationDelay: "250ms" }}>
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-squircle bg-gradient-to-r from-indigo-900 to-slate-900 py-4.5 text-base font-bold text-white shadow-luxury transition-all hover:bg-slate-800 active:scale-[0.98] active:shadow-sm"
            onClick={() => setSheetOpen(true)}
          >
            <PlusIcon />
            New Focus Block
          </button>
        </div>
      </div>

      {/* ── Bottom sheet ── */}
      <AddTaskSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSave={(title, time, tag) => {
          addTask(title, time, tag);
          setSheetOpen(false);
        }}
      />

      {/* ── Breakdown modal ── */}
      <BreakdownModal
        open={!!breakdownOpen}
        taskTitle={breakdownOpen || ""}
        steps={breakdownSteps}
        loading={breakdownLoading}
        onClose={() => { setBreakdownOpen(null); setBreakdownSteps([]); }}
        onAddAll={(steps) => addSubtasksFromBreakdown(breakdownOpen || "", steps)}
      />
    </>
  );
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function TaskRow({
  task,
  onToggle,
  onDelete,
  onBreakdown,
  isJustCompleted,
  floatingXPAmount,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onBreakdown: (title: string) => void;
  isJustCompleted: boolean;
  floatingXPAmount: number | null;
}) {
  const [showActions, setShowActions] = useState(false);

  return (
    <li className="animate-fade-in group">
      <div
        className={`relative flex w-full items-start gap-4 rounded-3xl p-4 text-left transition-all duration-300 ${
          task.done
            ? "bg-transparent opacity-40 grayscale-[0.8] hover:opacity-75"
            : "glass-card hover:shadow-luxury hover:-translate-y-0.5"
        } ${isJustCompleted ? "animate-confetti-pop" : ""}`}
      >
        {/* Checkbox */}
        <button
          type="button"
          onClick={() => onToggle(task.id)}
          className="mt-1"
          aria-label={task.done ? "Mark as incomplete" : "Mark as complete"}
        >
          <span
            className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[8px] border-[2.5px] transition-all duration-300 ${
              task.done
                ? "border-slate-800 bg-slate-800 scale-105"
                : "border-slate-300/80 bg-white/50 hover:border-indigo-400 shadow-sm"
            }`}
          >
            {task.done && (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="h-[14px] w-[14px]">
                <path d="M5 13l4 4L19 7" />
              </svg>
            )}
          </span>
        </button>

        {/* Text */}
        <div className="min-w-0 flex-1 relative">
          {floatingXPAmount !== null && (
            <div className="absolute -top-7 left-0 animate-bounce text-sm font-black text-amber-500 drop-shadow-md z-10 whitespace-nowrap">
              +{floatingXPAmount} XP!
            </div>
          )}
          <p className={`text-[15px] font-bold leading-tight tracking-tight ${task.done ? "text-slate-500 line-through decoration-slate-400/50" : "text-slate-800"}`}>
            {task.title}
          </p>
          {task.time && (
            <p className={`mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${task.done ? "text-slate-400/60" : "text-indigo-400"}`}>
              {task.time}
            </p>
          )}
        </div>

        {/* Tag pill */}
        {task.tag && (
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              task.done ? "border-gray-100 bg-gray-100 text-gray-400" : (TAG_COLORS[task.tag] ?? "bg-gray-100 text-gray-500 border-gray-200")
            }`}
          >
            {task.tag}
          </span>
        )}

        {/* More button */}
        {!task.done && (
          <button
            type="button"
            onClick={() => setShowActions(!showActions)}
            className="shrink-0 rounded-lg p-1 text-gray-300 transition-colors hover:bg-gray-100 hover:text-gray-500"
            aria-label="Task actions"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
              <circle cx="12" cy="5" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="19" r="1.5" />
            </svg>
          </button>
        )}

        {/* Action menu */}
        {showActions && !task.done && (
          <div className="absolute right-2 top-12 z-20 rounded-xl border border-gray-100 bg-white p-1 shadow-xl animate-fade-in">
            <button
              type="button"
              onClick={() => { onBreakdown(task.title); setShowActions(false); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"
            >
              🧩 AI Breakdown
            </button>
            <button
              type="button"
              onClick={() => { onDelete(task.id); setShowActions(false); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-red-50 hover:text-red-600"
            >
              🗑️ Delete
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

// ─── AI Breakdown Modal ───────────────────────────────────────────────────────

function BreakdownModal({
  open,
  taskTitle,
  steps,
  loading,
  onClose,
  onAddAll,
}: {
  open: boolean;
  taskTitle: string;
  steps: string[];
  loading: boolean;
  onClose: () => void;
  onAddAll: (steps: string[]) => void;
}) {
  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white px-5 pb-10 pt-4 shadow-2xl animate-slide-up">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-200" />

        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-lg text-white shadow-md">
            🧩
          </span>
          <div>
            <h2 className="text-lg font-bold text-gray-900">AI Breakdown</h2>
            <p className="text-xs text-gray-500 mt-0.5">Breaking &ldquo;{taskTitle}&rdquo; into steps</p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center py-8 gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
            <p className="text-sm text-gray-500 animate-pulse-soft">Thinking...</p>
          </div>
        ) : (
          <>
            <ul className="mb-5 space-y-2 stagger-list max-h-60 overflow-y-auto">
              {steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-xl border border-gray-100 bg-gray-50 p-3 animate-fade-in">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-600">
                    {i + 1}
                  </span>
                  <p className="text-sm text-gray-700">{step}</p>
                </li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-2xl border border-gray-200 py-3.5 text-sm font-semibold text-gray-600 active:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onAddAll(steps)}
                className="flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-semibold text-white shadow-sm active:opacity-90"
              >
                Add All as Tasks
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ─── Add Task bottom sheet ──────────────────────────────────────────────────

function AddTaskSheet({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, time: string, tag: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [tag, setTag] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    } else {
      setTitle("");
      setTime("");
      setTag("");
      setError("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function handleSave() {
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Task name is required.");
      inputRef.current?.focus();
      return;
    }
    onSave(trimmed, time, tag);
  }

  return (
    <>
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add task"
        className={`fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white px-5 pb-10 pt-4 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-gray-200" />
        <h2 className="mb-5 text-lg font-bold text-gray-900">New Task</h2>

        {/* Task name */}
        <div className="mb-4">
          <label htmlFor="task-title" className="mb-1.5 block text-sm font-medium text-gray-700">
            Task name
          </label>
          <input
            ref={inputRef}
            id="task-title"
            type="text"
            placeholder="What do you need to do?"
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (error) setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            className={`w-full rounded-xl border px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 ${
              error ? "border-red-400 ring-2 ring-red-100" : "border-gray-200"
            }`}
          />
          {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
        </div>

        {/* Time */}
        <div className="mb-4">
          <label htmlFor="task-time" className="mb-1.5 block text-sm font-medium text-gray-700">
            Time <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-gray-400">
              <ClockIcon />
            </span>
            <input
              id="task-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

        {/* Tag */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Tag <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTag(tag === t ? "" : t)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition-all ${
                  tag === t
                    ? TAG_COLORS[t]
                    : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-gray-200 py-3.5 text-sm font-semibold text-gray-600 active:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-semibold text-white shadow-sm active:opacity-90"
          >
            Save Task
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}
