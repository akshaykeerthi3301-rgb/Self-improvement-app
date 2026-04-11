"use client";

import { useEffect, useRef, useState } from "react";

interface Task {
  id: string;
  title: string;
  time?: string;
  tag?: string;
  done: boolean;
}

const INITIAL_TASKS: Task[] = [
  { id: "1", title: "Morning walk (15 min)", time: "7:00 AM", tag: "health", done: false },
  { id: "2", title: "Review project notes", time: "9:00 AM", tag: "work", done: false },
  { id: "3", title: "Reply to emails", time: "10:00 AM", tag: "work", done: true },
  { id: "4", title: "Lunch break — step away from screen", time: "12:30 PM", tag: "health", done: false },
  { id: "5", title: "Deep work block", time: "2:00 PM", tag: "work", done: false },
  { id: "6", title: "Plan tomorrow's tasks", time: "5:00 PM", tag: "planning", done: false },
];

const TAG_COLORS: Record<string, string> = {
  health: "bg-emerald-100 text-emerald-700",
  work: "bg-blue-100 text-blue-700",
  planning: "bg-violet-100 text-violet-700",
};

function todayLabel(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/** Convert "HH:MM" (24-hr) from <input type="time"> to "h:MM AM/PM" */
function formatTime(value: string): string {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function TodayPage() {
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [sheetOpen, setSheetOpen] = useState(false);

  function toggle(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function addTask(title: string, time: string) {
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      time: time ? formatTime(time) : undefined,
      done: false,
    };
    setTasks((prev) => [...prev, newTask]);
  }

  const pending = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  return (
    <>
      <div className="flex min-h-full flex-col px-4 pb-6 pt-5">
        {/* ── Header ── */}
        <header className="mb-6">
          <p className="text-xs font-medium uppercase tracking-widest text-indigo-500">
            {todayLabel()}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-gray-900">Today</h1>

          {tasks.length > 0 && (
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                <span>{done.length} of {tasks.length} done</span>
                <span>{Math.round((done.length / tasks.length) * 100)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${(done.length / tasks.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </header>

        {/* ── Pending tasks ── */}
        {pending.length > 0 && (
          <section className="mb-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
              To do
            </h2>
            <ul className="space-y-2">
              {pending.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={toggle} />
              ))}
            </ul>
          </section>
        )}

        {/* ── Completed tasks ── */}
        {done.length > 0 && (
          <section className="mb-6">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Completed
            </h2>
            <ul className="space-y-2">
              {done.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={toggle} />
              ))}
            </ul>
          </section>
        )}

        {/* Empty state */}
        {tasks.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-gray-400">
            <span className="text-4xl">🎉</span>
            <p className="text-sm font-medium">Nothing left — great work!</p>
          </div>
        )}

        <div className="flex-1" />

        {/* ── Add Task button ── */}
        <button
          type="button"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-4 text-base font-semibold text-white shadow-md active:bg-indigo-700"
          onClick={() => setSheetOpen(true)}
        >
          <PlusIcon />
          Add Task
        </button>
      </div>

      {/* ── Bottom sheet ── */}
      <AddTaskSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSave={(title, time) => {
          addTask(title, time);
          setSheetOpen(false);
        }}
      />
    </>
  );
}

// ─── Add Task bottom sheet ─────────────────────────────────────────────────────

function AddTaskSheet({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, time: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the input whenever the sheet opens; reset fields when it closes.
  useEffect(() => {
    if (open) {
      // Small delay so the slide-up animation starts before keyboard shows.
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    } else {
      setTitle("");
      setTime("");
      setError("");
    }
  }, [open]);

  // Close on Escape key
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
    onSave(trimmed, time);
  }

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Sheet panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add task"
        className={`fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white px-5 pb-10 pt-4 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* Drag handle */}
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-gray-200" />

        <h2 className="mb-5 text-lg font-bold text-gray-900">New Task</h2>

        {/* Task name */}
        <div className="mb-4">
          <label
            htmlFor="task-title"
            className="mb-1.5 block text-sm font-medium text-gray-700"
          >
            Task name
          </label>
          <input
            ref={inputRef}
            id="task-title"
            type="text"
            placeholder="What do you need to do?"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            className={`w-full rounded-xl border px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 ${
              error ? "border-red-400 ring-2 ring-red-100" : "border-gray-200"
            }`}
          />
          {error && (
            <p className="mt-1.5 text-xs text-red-500">{error}</p>
          )}
        </div>

        {/* Time picker */}
        <div className="mb-6">
          <label
            htmlFor="task-time"
            className="mb-1.5 block text-sm font-medium text-gray-700"
          >
            Time{" "}
            <span className="font-normal text-gray-400">(optional)</span>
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
            className="flex-1 rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-sm active:bg-indigo-700"
          >
            Save Task
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function TaskRow({
  task,
  onToggle,
}: {
  task: Task;
  onToggle: (id: string) => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
          task.done
            ? "border-gray-100 bg-gray-50"
            : "border-gray-200 bg-white shadow-sm active:bg-gray-50"
        }`}
      >
        {/* Checkbox circle */}
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
            task.done
              ? "border-indigo-500 bg-indigo-500"
              : "border-gray-300 bg-white"
          }`}
          aria-hidden="true"
        >
          {task.done && (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3 w-3"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          )}
        </span>

        {/* Text */}
        <div className="min-w-0 flex-1">
          <p
            className={`text-sm font-medium leading-snug ${
              task.done ? "text-gray-400 line-through" : "text-gray-800"
            }`}
          >
            {task.title}
          </p>
          {task.time && (
            <p className={`mt-0.5 text-xs ${task.done ? "text-gray-400" : "text-gray-500"}`}>
              {task.time}
            </p>
          )}
        </div>

        {/* Tag pill */}
        {task.tag && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              task.done
                ? "bg-gray-100 text-gray-400"
                : (TAG_COLORS[task.tag] ?? "bg-gray-100 text-gray-500")
            }`}
          >
            {task.tag}
          </span>
        )}
      </button>
    </li>
  );
}

// ─── Inline icons ─────────────────────────────────────────────────────────────

function PlusIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}
