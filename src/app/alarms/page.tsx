"use client";

import { useState, useEffect, useRef } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { generateAlarmMicroTask } from "@/lib/ai";
import type { Alarm } from "@/types";

const DAYS_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
const DAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function formatAlarmTime(time: string): string {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

function getAlarmLabel(days: number[]): string {
  if (days.length === 0) return "Once";
  if (days.length === 7) return "Every day";
  if (JSON.stringify(days.sort()) === JSON.stringify([1, 2, 3, 4, 5])) return "Weekdays";
  if (JSON.stringify(days.sort()) === JSON.stringify([0, 6])) return "Weekends";
  return days.map((d) => DAYS_FULL[d].slice(0, 3)).join(", ");
}

const DEFAULT_ALARMS: Alarm[] = [
  { id: "1", title: "Wake up & stretch", time: "07:00", days: [1, 2, 3, 4, 5], enabled: true, snoozeMinutes: 5 },
  { id: "2", title: "Medication reminder", time: "08:00", days: [0, 1, 2, 3, 4, 5, 6], enabled: true, snoozeMinutes: 10 },
  { id: "3", title: "Wind down for bed", time: "22:00", days: [0, 1, 2, 3, 4, 5, 6], enabled: false, snoozeMinutes: 15 },
];

export default function AlarmsPage() {
  const [alarms, setAlarms] = useLocalStorage<Alarm[]>("adhd-cal-alarms", DEFAULT_ALARMS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editAlarm, setEditAlarm] = useState<Alarm | null>(null);
  const [ringingAlarm, setRingingAlarm] = useState<Alarm | null>(null);

  // Check alarms every 30 seconds
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const currentDay = now.getDay();

      const alarm = alarms.find(
        (a) => a.enabled && a.time === currentTime && (a.days.length === 0 || a.days.includes(currentDay))
      );

      if (alarm && !ringingAlarm) {
        setRingingAlarm(alarm);
      }
    };

    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [alarms, ringingAlarm]);

  function toggleAlarm(id: string) {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  }

  function deleteAlarm(id: string) {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  }

  function saveAlarm(alarm: Omit<Alarm, "id">) {
    if (editAlarm) {
      setAlarms((prev) =>
        prev.map((a) => (a.id === editAlarm.id ? { ...alarm, id: editAlarm.id } : a))
      );
    } else {
      setAlarms((prev) => [...prev, { ...alarm, id: crypto.randomUUID() }]);
    }
    setEditAlarm(null);
  }

  function handleSnooze() {
    if (!ringingAlarm) return;
    // Just dismiss for now — in a real app this would reschedule
    setRingingAlarm(null);
  }

  function handleDismiss() {
    setRingingAlarm(null);
  }

  return (
    <>
      <div className="flex min-h-full flex-col px-4 pb-6 pt-5">
        {/* Header */}
        <header className="mb-5 animate-fade-in">
          <h1 className="text-2xl font-bold text-gray-900">Alarms</h1>
          <p className="text-xs font-medium text-indigo-500 mt-0.5">Smart reminders with snooze</p>
        </header>

        {/* Alarms list */}
        {alarms.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-gray-400 animate-fade-in">
            <span className="text-5xl">⏰</span>
            <p className="text-sm font-medium">No alarms set</p>
            <p className="text-xs">Add your first alarm below!</p>
          </div>
        ) : (
          <ul className="space-y-3 stagger-list">
            {alarms
              .sort((a, b) => a.time.localeCompare(b.time))
              .map((alarm) => (
                <li key={alarm.id} className="animate-fade-in">
                  <div
                    className={`group rounded-2xl border p-4 transition-all ${
                      alarm.enabled
                        ? "border-gray-200/80 bg-white shadow-sm hover:shadow-md"
                        : "border-gray-100 bg-gray-50/80"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setEditAlarm(alarm);
                          setSheetOpen(true);
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`text-3xl font-bold tabular-nums tracking-tight ${
                              alarm.enabled ? "text-gray-900" : "text-gray-400"
                            }`}
                          >
                            {formatAlarmTime(alarm.time)}
                          </span>
                        </div>
                        <p className={`mt-1 text-sm font-medium ${alarm.enabled ? "text-gray-700" : "text-gray-400"}`}>
                          {alarm.title}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className={`text-xs ${alarm.enabled ? "text-indigo-500" : "text-gray-400"}`}>
                            {getAlarmLabel(alarm.days)}
                          </span>
                          {alarm.snoozeMinutes > 0 && (
                            <span className={`text-xs ${alarm.enabled ? "text-gray-400" : "text-gray-300"}`}>
                              · {alarm.snoozeMinutes}min snooze
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {/* Toggle */}
                        <button
                          type="button"
                          onClick={() => toggleAlarm(alarm.id)}
                          className={`relative h-7 w-12 rounded-full transition-all ${
                            alarm.enabled
                              ? "bg-gradient-to-r from-indigo-500 to-violet-500"
                              : "bg-gray-200"
                          }`}
                          aria-label={alarm.enabled ? "Disable alarm" : "Enable alarm"}
                        >
                          <span
                            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-all ${
                              alarm.enabled ? "left-[22px]" : "left-0.5"
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Day pills */}
                    <div className="mt-3 flex gap-1">
                      {DAYS_SHORT.map((day, i) => {
                        const active = alarm.days.includes(i);
                        return (
                          <span
                            key={`${alarm.id}-${i}`}
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${
                              active && alarm.enabled
                                ? "bg-indigo-100 text-indigo-600"
                                : active
                                ? "bg-gray-100 text-gray-400"
                                : "text-gray-300"
                            }`}
                          >
                            {day}
                          </span>
                        );
                      })}

                      <div className="flex-1" />

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => deleteAlarm(alarm.id)}
                        className="rounded-lg p-1 text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500"
                        aria-label="Delete alarm"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4 w-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
          </ul>
        )}

        <div className="flex-1" />

        {/* Add alarm button */}
        <button
          type="button"
          onClick={() => {
            setEditAlarm(null);
            setSheetOpen(true);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add Alarm
        </button>
      </div>

      {/* Add/Edit alarm sheet */}
      <AlarmSheet
        open={sheetOpen}
        onClose={() => { setSheetOpen(false); setEditAlarm(null); }}
        onSave={(alarm) => { saveAlarm(alarm); setSheetOpen(false); }}
        initial={editAlarm}
      />

      {/* Ringing alarm overlay */}
      {ringingAlarm && (
        <AlarmRinging
          alarm={ringingAlarm}
          onSnooze={handleSnooze}
          onDismiss={handleDismiss}
        />
      )}
    </>
  );
}

// ─── Alarm Sheet ──────────────────────────────────────────────────────────────

function AlarmSheet({
  open,
  onClose,
  onSave,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (alarm: Omit<Alarm, "id">) => void;
  initial: Alarm | null;
}) {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("08:00");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [snooze, setSnooze] = useState(5);
  const [requireTask, setRequireTask] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      if (initial) {
        setTitle(initial.title);
        setTime(initial.time);
        setDays([...initial.days]);
        setSnooze(initial.snoozeMinutes);
        setRequireTask(initial.requireTaskToDismiss ?? false);
      } else {
        setTitle("");
        setTime("08:00");
        setDays([1, 2, 3, 4, 5]);
        setSnooze(5);
        setRequireTask(false);
      }
      setError("");
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open, initial]);

  function toggleDay(day: number) {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  function handleSave() {
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Alarm name is required.");
      inputRef.current?.focus();
      return;
    }
    onSave({ title: trimmed, time, days, enabled: initial?.enabled ?? true, snoozeMinutes: snooze, requireTaskToDismiss: requireTask });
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
        className={`fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white px-5 pb-10 pt-4 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-gray-200" />
        <h2 className="mb-5 text-lg font-bold text-gray-900">{initial ? "Edit Alarm" : "New Alarm"}</h2>

        {/* Title */}
        <div className="mb-4">
          <label htmlFor="alarm-title" className="mb-1.5 block text-sm font-medium text-gray-700">Alarm name</label>
          <input
            ref={inputRef}
            id="alarm-title"
            type="text"
            placeholder="e.g., Medication, Exercise..."
            value={title}
            onChange={(e) => { setTitle(e.target.value); if (error) setError(""); }}
            className={`w-full rounded-xl border px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 ${
              error ? "border-red-400 ring-2 ring-red-100" : "border-gray-200"
            }`}
          />
          {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
        </div>

        {/* Time */}
        <div className="mb-4">
          <label htmlFor="alarm-time" className="mb-1.5 block text-sm font-medium text-gray-700">Time</label>
          <input
            id="alarm-time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded-xl border border-gray-200 py-3 px-4 text-lg font-semibold text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Days */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">Repeat</label>
          <div className="flex gap-1.5">
            {DAYS_SHORT.map((day, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleDay(i)}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold transition-all ${
                  days.includes(i)
                    ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-md"
                    : "border border-gray-200 text-gray-400 hover:border-gray-300"
                }`}
              >
                {day}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-gray-400">{getAlarmLabel(days)}</p>
        </div>

        {/* Snooze */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-gray-700">Snooze duration</label>
          <div className="flex gap-2">
            {[5, 10, 15, 20].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setSnooze(min)}
                className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  snooze === min
                    ? "bg-indigo-100 text-indigo-700 border border-indigo-200"
                    : "border border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                {min}m
              </button>
            ))}
          </div>
        </div>

        {/* AI Task Required */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-0.5">Focus Block Mode</label>
            <p className="text-xs text-gray-400">Require an AI-generated micro-task to dismiss.</p>
          </div>
          <button
            type="button"
            onClick={() => setRequireTask(!requireTask)}
            className={`relative h-7 w-12 rounded-full transition-all flex-shrink-0 ${
              requireTask ? "bg-gradient-to-r from-emerald-500 to-teal-500" : "bg-gray-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-all ${
                requireTask ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-2xl border border-gray-200 py-3.5 text-sm font-semibold text-gray-600 active:bg-gray-50">
            Cancel
          </button>
          <button type="button" onClick={handleSave} className="flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-semibold text-white shadow-sm active:opacity-90">
            {initial ? "Update" : "Save Alarm"}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Alarm Ringing Overlay ─────────────────────────────────────────────────────

function AlarmRinging({
  alarm,
  onSnooze,
  onDismiss,
}: {
  alarm: Alarm;
  onSnooze: () => void;
  onDismiss: () => void;
}) {
  const [taskText, setTaskText] = useState<string | null>(null);
  const [taskDone, setTaskDone] = useState(false);

  useEffect(() => {
    if (alarm.requireTaskToDismiss && !taskText) {
      const apiKey = localStorage.getItem("adhd-cal-settings")?.match(/"apiKey":"([^"]+)"/)?.[1] || "";
      generateAlarmMicroTask(apiKey).then((res) => {
        setTaskText(res);
      });
    }
  }, [alarm.requireTaskToDismiss, taskText]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gradient-to-b from-indigo-600 to-violet-700 p-6">
      <div className="flex flex-col items-center w-full max-w-sm text-center text-white animate-fade-in relative">
        <span className="text-6xl mb-4 animate-ring drop-shadow-lg">⏰</span>
        <p className="text-5xl font-bold tabular-nums mb-2">{formatAlarmTime(alarm.time)}</p>
        <p className="text-lg font-medium text-indigo-200 mb-8">{alarm.title}</p>
        
        {alarm.requireTaskToDismiss ? (
          <div className="w-full bg-white/10 backdrop-blur-md rounded-3xl p-5 mb-10 border border-white/20">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-200 mb-3">Focus Mode Active</p>
            {taskText ? (
              <button 
                type="button"
                onClick={() => setTaskDone(!taskDone)}
                className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                  taskDone ? "bg-indigo-500/50 border-indigo-400" : "bg-black/20 border-white/30 hover:bg-black/30"
                }`}
              >
                <div className={`h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors ${
                  taskDone ? "border-emerald-400 bg-emerald-400" : "border-white/50"
                }`}>
                  {taskDone && <svg viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="3" className="w-3 h-3"><path d="M5 13l4 4L19 7"/></svg>}
                </div>
                <span className={`text-sm font-medium text-left ${taskDone ? "text-indigo-100 line-through" : "text-white"}`}>
                  {taskText}
                </span>
              </button>
            ) : (
              <div className="flex justify-center items-center p-4">
                <span className="animate-spin h-5 w-5 border-2 border-white/30 border-t-white rounded-full"></span>
                <span className="ml-3 text-sm text-indigo-100">Generating micro-task...</span>
              </div>
            )}
          </div>
        ) : (
          <div className="h-16" />
        )}

        <div className="flex w-full gap-4">
          <button
            type="button"
            onClick={onSnooze}
            className="flex-1 rounded-2xl bg-white/10 py-4 text-base font-semibold text-indigo-100 border border-white/20 transition-all hover:bg-white/20 active:scale-95"
          >
            Snooze {alarm.snoozeMinutes}m
          </button>
          
          <button
            type="button"
            onClick={onDismiss}
            disabled={alarm.requireTaskToDismiss && !taskDone}
            className={`flex-1 rounded-2xl py-4 text-base font-bold shadow-lg transition-all active:scale-95 ${
              alarm.requireTaskToDismiss && !taskDone 
                ? "bg-indigo-800/50 text-indigo-400 opacity-50 cursor-not-allowed" 
                : "bg-white text-indigo-700 hover:bg-indigo-50"
            }`}
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
