"use client";

import { useState, useCallback } from "react";
import { breakdownTask, suggestRoutine, getNudge } from "@/lib/ai";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { todayKey } from "@/lib/dates";
import type { Task, AIRoutineSuggestion, AINudge } from "@/types";

export default function AIPage() {
  const [tasks, setTasks] = useLocalStorage<Task[]>("adhd-cal-tasks", []);
  const [activeTab, setActiveTab] = useState<"breakdown" | "routine" | "nudge">("breakdown");

  // Breakdown state
  const [breakdownInput, setBreakdownInput] = useState("");
  const [breakdownSteps, setBreakdownSteps] = useState<string[]>([]);
  const [breakdownLoading, setBreakdownLoading] = useState(false);

  // Routine state
  const [routineInput, setRoutineInput] = useState("");
  const [routine, setRoutine] = useState<AIRoutineSuggestion | null>(null);
  const [routineLoading, setRoutineLoading] = useState(false);

  // Nudge state
  const [nudge, setNudge] = useState<AINudge | null>(null);
  const [nudgeLoading, setNudgeLoading] = useState(false);

  function getApiKey(): string {
    try {
      const raw = localStorage.getItem("adhd-cal-settings");
      const settings = raw ? JSON.parse(raw) : {};
      return settings.apiKey || "";
    } catch {
      return "";
    }
  }

  const handleBreakdown = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      alert("Please add your Anthropic API key in Settings first.");
      return;
    }
    if (!breakdownInput.trim()) return;

    setBreakdownLoading(true);
    setBreakdownSteps([]);
    try {
      const result = await breakdownTask(apiKey, breakdownInput.trim());
      setBreakdownSteps(result.steps);
    } catch (err) {
      console.error(err);
      setBreakdownSteps(["Something went wrong. Please check your API key and try again."]);
    } finally {
      setBreakdownLoading(false);
    }
  }, [breakdownInput]);

  const handleRoutine = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      alert("Please add your Anthropic API key in Settings first.");
      return;
    }
    if (!routineInput.trim()) return;

    setRoutineLoading(true);
    setRoutine(null);
    try {
      const result = await suggestRoutine(apiKey, routineInput.trim());
      setRoutine(result);
    } catch (err) {
      console.error(err);
    } finally {
      setRoutineLoading(false);
    }
  }, [routineInput]);

  const handleNudge = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      setNudge({ message: "Add your API key in Settings to get personalized nudges!", emoji: "🔑" });
      return;
    }

    setNudgeLoading(true);
    try {
      const pending = tasks.filter((t) => !t.done).length;
      const done = tasks.filter((t) => t.done).length;
      const context = `${pending} tasks remaining, ${done} completed today`;
      const result = await getNudge(apiKey, context);
      setNudge(result);
    } catch {
      setNudge({ message: "You're doing great — keep going!", emoji: "💪" });
    } finally {
      setNudgeLoading(false);
    }
  }, [tasks]);

  function addBreakdownAsTasks() {
    const today = todayKey();
    const newTasks = breakdownSteps.map((step) => ({
      id: crypto.randomUUID(),
      title: step,
      done: false,
      tag: "work",
      date: today,
    }));
    setTasks((prev) => [...prev, ...newTasks]);
    setBreakdownSteps([]);
    setBreakdownInput("");
    alert("Tasks added to your Today page! ✅");
  }

  function addRoutineAsTasks() {
    if (!routine) return;
    const today = new Date().toISOString().split("T")[0];
    const newTasks = routine.tasks.map((t) => ({
      id: crypto.randomUUID(),
      title: t.title,
      time: t.time,
      done: false,
      date: today,
    }));
    setTasks((prev) => [...prev, ...newTasks]);
    alert("Routine tasks added to your Today page! ✅");
  }

  const tabs = [
    { key: "breakdown" as const, label: "Breakdown", icon: "🧩" },
    { key: "routine" as const, label: "Routine", icon: "📋" },
    { key: "nudge" as const, label: "Nudge", icon: "✨" },
  ];

  return (
    <div className="flex min-h-full flex-col px-4 pb-6 pt-5">
      {/* Header */}
      <header className="mb-5 animate-fade-in">
        <h1 className="text-2xl font-bold text-gray-900">AI Assistant</h1>
        <p className="text-xs font-medium text-indigo-500 mt-0.5">Your ADHD-friendly coach</p>
      </header>

      {/* Tabs */}
      <div className="mb-5 flex gap-1.5 rounded-2xl bg-gray-100 p-1.5 animate-fade-in">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-all ${
              activeTab === tab.key
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Breakdown Tab ── */}
      {activeTab === "breakdown" && (
        <div className="animate-slide-up">
          <div className="mb-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-4">
            <p className="text-sm font-medium text-gray-700 mb-1">🧩 Task Breakdown</p>
            <p className="text-xs text-gray-500">
              Enter a big or overwhelming task, and AI will split it into small, manageable steps.
            </p>
          </div>

          <div className="mb-4">
            <textarea
              placeholder="e.g., Clean and organize my entire apartment"
              value={breakdownInput}
              onChange={(e) => setBreakdownInput(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none resize-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            <div className="mt-2.5 flex justify-start flex-wrap gap-2">
              {["Clean the whole house", "Do my taxes", "Plan a weekend trip", "Write a blog post"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setBreakdownInput(opt)}
                  className="rounded-full border border-indigo-100 bg-indigo-50/50 px-2.5 py-1 text-[11px] font-medium text-indigo-600 transition-colors hover:bg-indigo-100"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleBreakdown}
            disabled={breakdownLoading || !breakdownInput.trim()}
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-semibold text-white shadow-sm transition-all disabled:opacity-50 active:opacity-90"
          >
            {breakdownLoading ? (
              <>
                <span className="animate-spin">⏳</span>
                Breaking down...
              </>
            ) : (
              <>🧩 Break It Down</>
            )}
          </button>

          {breakdownSteps.length > 0 && (
            <div className="animate-slide-up">
              <h3 className="mb-3 text-sm font-bold text-gray-900">Steps ({breakdownSteps.length})</h3>
              <ul className="mb-4 space-y-2 stagger-list">
                {breakdownSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 rounded-xl border border-gray-100 bg-gray-50 p-3 animate-fade-in">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-[10px] font-bold text-white shadow-sm">
                      {i + 1}
                    </span>
                    <p className="text-sm text-gray-700 pt-0.5">{step}</p>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={addBreakdownAsTasks}
                className="w-full rounded-2xl border-2 border-indigo-200 bg-indigo-50 py-3 text-sm font-semibold text-indigo-700 transition-all hover:bg-indigo-100 active:scale-[0.98]"
              >
                ✅ Add All as Today&apos;s Tasks
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Routine Tab ── */}
      {activeTab === "routine" && (
        <div className="animate-slide-up">
          <div className="mb-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
            <p className="text-sm font-medium text-gray-700 mb-1">📋 Routine Builder</p>
            <p className="text-xs text-gray-500">
              Tell AI your goals, and it will suggest a realistic daily routine tailored for ADHD.
            </p>
          </div>

          <div className="mb-4">
            <textarea
              placeholder="e.g., I want to exercise more, finish my side project, and read before bed"
              value={routineInput}
              onChange={(e) => setRoutineInput(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none resize-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            <div className="mt-2.5 flex justify-start flex-wrap gap-2">
              {["Focus and deep work", "Relaxing weekend", "More exercise", "Study for exams"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRoutineInput(opt)}
                  className="rounded-full border border-emerald-100 bg-emerald-50/50 px-2.5 py-1 text-[11px] font-medium text-emerald-600 transition-colors hover:bg-emerald-100"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRoutine}
            disabled={routineLoading || !routineInput.trim()}
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-sm font-semibold text-white shadow-sm transition-all disabled:opacity-50 active:opacity-90"
          >
            {routineLoading ? (
              <>
                <span className="animate-spin">⏳</span>
                Creating routine...
              </>
            ) : (
              <>📋 Build My Routine</>
            )}
          </button>

          {routine && (
            <div className="animate-slide-up">
              <div className="mb-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <h3 className="text-base font-bold text-gray-900">{routine.title}</h3>
                <p className="mt-1 text-xs text-gray-500">{routine.description}</p>
              </div>

              <ul className="mb-4 space-y-2 stagger-list">
                {routine.tasks.map((task, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 animate-fade-in">
                    <span className="text-xs font-bold text-emerald-500 tabular-nums w-16 shrink-0">
                      {task.time}
                    </span>
                    <p className="text-sm text-gray-700">{task.title}</p>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={addRoutineAsTasks}
                className="w-full rounded-2xl border-2 border-emerald-200 bg-emerald-50 py-3 text-sm font-semibold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-[0.98]"
              >
                ✅ Add Routine to Today
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Nudge Tab ── */}
      {activeTab === "nudge" && (
        <div className="flex flex-1 flex-col animate-slide-up">
          <div className="mb-6 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 p-4">
            <p className="text-sm font-medium text-gray-700 mb-1">✨ Motivation Nudge</p>
            <p className="text-xs text-gray-500">
              Get a quick, kind encouragement from your AI coach whenever you need a boost.
            </p>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-6">
            {nudge ? (
              <div className="animate-confetti-pop text-center">
                <span className="text-6xl mb-4 block">{nudge.emoji}</span>
                <p className="text-lg font-semibold text-gray-800 leading-relaxed max-w-xs mx-auto">
                  {nudge.message}
                </p>
              </div>
            ) : (
              <div className="text-center text-gray-400">
                <span className="text-5xl mb-3 block">🌟</span>
                <p className="text-sm font-medium">Tap the button for a nudge</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleNudge}
            disabled={nudgeLoading}
            className="mt-auto flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-4 text-base font-semibold text-white shadow-lg shadow-amber-200 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {nudgeLoading ? (
              <>
                <span className="animate-spin">⏳</span>
                Thinking...
              </>
            ) : (
              <>✨ {nudge ? "Another Nudge" : "Get a Nudge"}</>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
