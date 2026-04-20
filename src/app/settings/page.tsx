"use client";

import { useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { AppSettings } from "@/types";

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: "",
  notificationsEnabled: false,
  darkMode: false,
  snoozeDefault: 5,
  dailyGoal: 6,
};

export default function SettingsPage() {
  const [settings, setSettings] = useLocalStorage<AppSettings>("adhd-cal-settings", DEFAULT_SETTINGS);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  function update<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function clearAllData() {
    if (confirm("This will delete all your tasks, events, alarms, and settings. Are you sure?")) {
      localStorage.removeItem("adhd-cal-tasks");
      localStorage.removeItem("adhd-cal-events");
      localStorage.removeItem("adhd-cal-alarms");
      localStorage.removeItem("adhd-cal-settings");
      window.location.reload();
    }
  }

  return (
    <div className="flex min-h-full flex-col px-4 pb-6 pt-5">
      {/* Header */}
      <header className="mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-xs font-medium text-indigo-500 mt-0.5">Customize your experience</p>
      </header>

      {/* Saved toast */}
      {saved && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-lg animate-fade-in">
          ✓ Saved
        </div>
      )}

      {/* API Key */}
      <section className="mb-5 animate-slide-up">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">AI Configuration</h2>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-lg text-white shadow-md">
              🔑
            </span>
            <div>
              <p className="text-sm font-semibold text-gray-900">Anthropic API Key</p>
              <p className="text-xs text-gray-500">Required for AI features</p>
            </div>
          </div>
          <div className="relative">
            <input
              type={showKey ? "text" : "password"}
              placeholder="sk-ant-..."
              value={settings.apiKey}
              onChange={(e) => update("apiKey", e.target.value)}
              className="w-full rounded-xl border border-gray-200 py-3 pl-4 pr-16 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-100"
            >
              {showKey ? "Hide" : "Show"}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-gray-400">
            Your key is stored locally and never sent to our servers.
          </p>
        </div>
      </section>

      {/* Preferences */}
      <section className="mb-5 animate-slide-up" style={{ animationDelay: "100ms" }}>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">Preferences</h2>
        <div className="space-y-0.5 rounded-2xl border border-gray-200/80 bg-white shadow-sm overflow-hidden">
          {/* Daily Goal */}
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <span className="text-lg">🎯</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">Daily Task Goal</p>
                <p className="text-xs text-gray-500">Tasks to aim for each day</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => update("dailyGoal", Math.max(1, settings.dailyGoal - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 active:scale-95"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-bold text-gray-900">{settings.dailyGoal}</span>
              <button
                type="button"
                onClick={() => update("dailyGoal", Math.min(20, settings.dailyGoal + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 active:scale-95"
              >
                +
              </button>
            </div>
          </div>

          {/* Snooze Default */}
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <span className="text-lg">⏰</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">Default Snooze</p>
                <p className="text-xs text-gray-500">For alarm reminders</p>
              </div>
            </div>
            <div className="flex gap-1">
              {[5, 10, 15].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => update("snoozeDefault", min)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    settings.snoozeDefault === min
                      ? "bg-indigo-100 text-indigo-700"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {min}m
                </button>
              ))}
            </div>
          </div>

          {/* Notifications */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <span className="text-lg">🔔</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">Notifications</p>
                <p className="text-xs text-gray-500">Browser push notifications</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!settings.notificationsEnabled && "Notification" in window) {
                  Notification.requestPermission().then((perm) => {
                    update("notificationsEnabled", perm === "granted");
                  });
                } else {
                  update("notificationsEnabled", !settings.notificationsEnabled);
                }
              }}
              className={`relative h-7 w-12 rounded-full transition-all ${
                settings.notificationsEnabled
                  ? "bg-gradient-to-r from-indigo-500 to-violet-500"
                  : "bg-gray-200"
              }`}
            >
              <span
                className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-all ${
                  settings.notificationsEnabled ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="mb-5 animate-slide-up" style={{ animationDelay: "200ms" }}>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">About</h2>
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-lg shadow-md">
              🧠
            </span>
            <div>
              <p className="text-sm font-bold gradient-text">ADHD Cal</p>
              <p className="text-xs text-gray-500">Version 1.0.0</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            A focus-friendly calendar, alarm, and AI assistant designed specifically for ADHD management. 
            Built with love to help you thrive, not just survive. 💜
          </p>
        </div>
      </section>

      {/* Danger zone */}
      <section className="mb-5 animate-slide-up" style={{ animationDelay: "300ms" }}>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-red-400">Danger Zone</h2>
        <button
          type="button"
          onClick={clearAllData}
          className="w-full rounded-2xl border-2 border-red-200 bg-red-50 py-3.5 text-sm font-semibold text-red-600 transition-all hover:bg-red-100 active:scale-[0.98]"
        >
          🗑️ Clear All Data
        </button>
      </section>
    </div>
  );
}
