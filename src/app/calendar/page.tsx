"use client";

import { useState, useEffect, useRef } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { toDateKey, formatTime as formatTimeDisplay } from "@/lib/dates";
import type { CalendarEvent } from "@/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const EVENT_COLORS = [
  { name: "Indigo", value: "bg-indigo-500", light: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  { name: "Emerald", value: "bg-emerald-500", light: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  { name: "Amber", value: "bg-amber-500", light: "bg-amber-100 text-amber-700 border-amber-200" },
  { name: "Rose", value: "bg-rose-500", light: "bg-rose-100 text-rose-700 border-rose-200" },
  { name: "Sky", value: "bg-sky-500", light: "bg-sky-100 text-sky-700 border-sky-200" },
  { name: "Violet", value: "bg-violet-500", light: "bg-violet-100 text-violet-700 border-violet-200" },
];

function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = [];
  const date = new Date(year, month, 1);
  while (date.getMonth() === month) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}

export default function CalendarPage() {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState(toDateKey(today));
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>("adhd-cal-events", []);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [view, setView] = useState<"month" | "week">("month");

  const days = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfWeek = days[0].getDay();
  const todayKey = toDateKey(today);

  // Get events for selected date
  const selectedEvents = events.filter((e) => e.date === selectedDate);

  // Get week dates for week view
  const selectedDateObj = new Date(selectedDate + "T00:00:00");
  const weekStart = new Date(selectedDateObj);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  function prevMonth() {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  }

  function addEvent(event: Omit<CalendarEvent, "id">) {
    const newEvent: CalendarEvent = { ...event, id: crypto.randomUUID() };
    setEvents((prev) => [...prev, newEvent]);
  }

  function deleteEvent(id: string) {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  function getEventDotsForDate(dateKey: string): string[] {
    return events
      .filter((e) => e.date === dateKey)
      .slice(0, 3)
      .map((e) => e.color || "bg-indigo-500");
  }

  return (
    <>
      <div className="flex min-h-full flex-col px-4 pb-6 pt-5">
        {/* Header */}
        <header className="mb-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
              <p className="text-xs font-medium text-indigo-500 mt-0.5">Plan your days with clarity</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => setView("month")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  view === "month" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"
                }`}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setView("week")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  view === "week" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500"
                }`}
              >
                Week
              </button>
            </div>
          </div>
        </header>

        {/* Month navigation */}
        <div className="mb-4 flex items-center justify-between animate-fade-in">
          <button
            type="button"
            onClick={prevMonth}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition-all hover:bg-gray-200 active:scale-95"
            aria-label="Previous month"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h2 className="text-base font-bold text-gray-900">
            {MONTHS[currentMonth]} {currentYear}
          </h2>
          <button
            type="button"
            onClick={nextMonth}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition-all hover:bg-gray-200 active:scale-95"
            aria-label="Next month"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Week view */}
        {view === "week" ? (
          <div className="mb-5 animate-fade-in">
            <div className="flex gap-1 mb-4">
              {weekDays.map((d) => {
                const key = toDateKey(d);
                const isToday = key === todayKey;
                const isSelected = key === selectedDate;
                const dots = getEventDotsForDate(key);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedDate(key);
                      setCurrentMonth(d.getMonth());
                      setCurrentYear(d.getFullYear());
                    }}
                    className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-3 transition-all ${
                      isSelected
                        ? "bg-gradient-to-b from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-200"
                        : isToday
                        ? "bg-indigo-50 text-indigo-600"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <span className={`text-[10px] font-semibold uppercase ${isSelected ? "text-indigo-200" : "text-gray-400"}`}>
                      {DAYS[d.getDay()]}
                    </span>
                    <span className="text-lg font-bold">{d.getDate()}</span>
                    {dots.length > 0 && (
                      <div className="flex gap-0.5">
                        {dots.map((c, i) => (
                          <span key={i} className={`h-1 w-1 rounded-full ${isSelected ? "bg-white/70" : c}`} />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Month view grid */
          <div className="mb-5 animate-fade-in">
            {/* Day headers */}
            <div className="mb-2 grid grid-cols-7 gap-1">
              {DAYS.map((day) => (
                <div key={day} className="text-center text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  {day}
                </div>
              ))}
            </div>

            {/* Date grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty cells for offset */}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="h-11" />
              ))}

              {days.map((day) => {
                const key = toDateKey(day);
                const isToday = key === todayKey;
                const isSelected = key === selectedDate;
                const dots = getEventDotsForDate(key);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDate(key)}
                    className={`flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-medium transition-all ${
                      isSelected
                        ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-200"
                        : isToday
                        ? "bg-indigo-50 font-bold text-indigo-600"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <span>{day.getDate()}</span>
                    {dots.length > 0 && (
                      <div className="flex gap-0.5">
                        {dots.map((c, i) => (
                          <span key={i} className={`h-1 w-1 rounded-full ${isSelected ? "bg-white/70" : c}`} />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected date events */}
        <section className="mb-5 animate-slide-up">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </h3>
            <span className="text-xs text-gray-400">{selectedEvents.length} event{selectedEvents.length !== 1 ? "s" : ""}</span>
          </div>

          {selectedEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 py-8 text-center">
              <span className="text-3xl mb-2">📅</span>
              <p className="text-sm text-gray-400">No events on this day</p>
              <p className="text-xs text-gray-300 mt-0.5">Tap + to add one</p>
            </div>
          ) : (
            <ul className="space-y-2 stagger-list">
              {selectedEvents
                .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""))
                .map((event) => (
                  <li key={event.id} className="animate-fade-in">
                    <div className="group flex items-start gap-3 rounded-2xl border border-gray-200/80 bg-white p-3.5 shadow-sm transition-all hover:shadow-md">
                      {/* Color bar */}
                      <div className={`mt-0.5 h-10 w-1 shrink-0 rounded-full ${event.color || "bg-indigo-500"}`} />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-800">{event.title}</p>
                        {(event.startTime || event.endTime) && (
                          <p className="mt-0.5 text-xs text-gray-500">
                            {event.startTime && formatTimeDisplay(event.startTime)}
                            {event.startTime && event.endTime && " — "}
                            {event.endTime && formatTimeDisplay(event.endTime)}
                          </p>
                        )}
                        {event.description && (
                          <p className="mt-1 text-xs text-gray-400 line-clamp-2">{event.description}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteEvent(event.id)}
                        className="shrink-0 rounded-lg p-1 text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500"
                        aria-label="Delete event"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-4 w-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>

        <div className="flex-1" />

        {/* Add event button */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-4 text-base font-semibold text-white shadow-lg shadow-indigo-200 transition-all active:scale-[0.98]"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add Event
        </button>
      </div>

      {/* Add event sheet */}
      <AddEventSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        selectedDate={selectedDate}
        onSave={(event) => {
          addEvent(event);
          setSheetOpen(false);
        }}
      />
    </>
  );
}

// ─── Add Event Sheet ────────────────────────────────────────────────────────

function AddEventSheet({
  open,
  onClose,
  selectedDate,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  onSave: (event: Omit<CalendarEvent, "id">) => void;
}) {
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [description, setDescription] = useState("");
  const [selectedColor, setSelectedColor] = useState(EVENT_COLORS[0].value);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    } else {
      setTitle("");
      setStartTime("");
      setEndTime("");
      setDescription("");
      setSelectedColor(EVENT_COLORS[0].value);
      setError("");
    }
  }, [open]);

  function handleSave() {
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Event name is required.");
      inputRef.current?.focus();
      return;
    }
    onSave({
      title: trimmed,
      date: selectedDate,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      description: description.trim() || undefined,
      color: selectedColor,
    });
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
        <h2 className="mb-5 text-lg font-bold text-gray-900">New Event</h2>

        {/* Title */}
        <div className="mb-4">
          <label htmlFor="event-title" className="mb-1.5 block text-sm font-medium text-gray-700">Event name</label>
          <input
            ref={inputRef}
            id="event-title"
            type="text"
            placeholder="Meeting, appointment, etc."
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
        <div className="mb-4 flex gap-3">
          <div className="flex-1">
            <label htmlFor="event-start" className="mb-1.5 block text-sm font-medium text-gray-700">Start</label>
            <input
              id="event-start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-xl border border-gray-200 py-3 px-3 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="event-end" className="mb-1.5 block text-sm font-medium text-gray-700">End</label>
            <input
              id="event-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-xl border border-gray-200 py-3 px-3 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

        {/* Description */}
        <div className="mb-4">
          <label htmlFor="event-desc" className="mb-1.5 block text-sm font-medium text-gray-700">
            Notes <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <textarea
            id="event-desc"
            rows={2}
            placeholder="Add details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none resize-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Color */}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-gray-700">Color</label>
          <div className="flex gap-2">
            {EVENT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setSelectedColor(c.value)}
                className={`h-8 w-8 rounded-full ${c.value} transition-all ${
                  selectedColor === c.value ? "ring-2 ring-offset-2 ring-indigo-400 scale-110" : "hover:scale-105"
                }`}
                aria-label={c.name}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-2xl border border-gray-200 py-3.5 text-sm font-semibold text-gray-600 active:bg-gray-50">
            Cancel
          </button>
          <button type="button" onClick={handleSave} className="flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-semibold text-white shadow-sm active:opacity-90">
            Save Event
          </button>
        </div>
      </div>
    </>
  );
}
