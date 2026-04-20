// ─── Core data types for ADHD Cal ──────────────────────────────────────────────

export interface Task {
  id: string;
  title: string;
  time?: string;
  tag?: string;
  done: boolean;
  subtasks?: SubTask[];
  date?: string; // ISO date string YYYY-MM-DD
}

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  color?: string;
  tag?: string;
  description?: string;
}

export interface Alarm {
  id: string;
  title: string;
  time: string; // HH:MM
  days: number[]; // 0=Sun, 1=Mon, ... 6=Sat
  enabled: boolean;
  snoozeMinutes: number;
  sound?: string;
  requireTaskToDismiss?: boolean;
}

export interface AIBreakdownResult {
  originalTask: string;
  steps: string[];
}

export interface AIRoutineSuggestion {
  title: string;
  description: string;
  tasks: { title: string; time: string }[];
}

export interface AINudge {
  message: string;
  emoji: string;
}

export interface AppSettings {
  apiKey: string;
  notificationsEnabled: boolean;
  darkMode: boolean;
  snoozeDefault: number; // minutes
  dailyGoal: number; // tasks per day
}

export interface UserProfile {
  level: number;
  xp: number;
  streak: number;
  lastCompletedDate?: string;
  totalTasksDone: number;
  archetype?: "owl" | "wolf" | "dragon" | "phoenix";
  assignedArchetype?: boolean;
}
