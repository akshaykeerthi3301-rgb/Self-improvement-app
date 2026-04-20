// ─── All AI calls go through this file (per CLAUDE.md rules) ──────────────────

import type { AIBreakdownResult, AIRoutineSuggestion, AINudge } from "@/types";

const MODEL = "claude-3-5-sonnet-20241022";

async function callClaude(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude API error: ${res.status} — ${err}`);
  }

  const data = await res.json();
  const textBlock = data.content?.find((b: { type: string }) => b.type === "text");
  return textBlock?.text ?? "";
}

/** Break a big task into small, actionable steps */
export async function breakdownTask(apiKey: string, taskTitle: string): Promise<AIBreakdownResult> {
  const system = `You are an ADHD-friendly task assistant. Break tasks into small, concrete, actionable steps (3-7 steps). Each step should take 5-15 minutes. Be encouraging and specific. Return ONLY a JSON object with this exact format: {"steps": ["step 1", "step 2", ...]}`;

  const raw = await callClaude(apiKey, system, `Break down this task: "${taskTitle}"`);

  try {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON found");
    const parsed = JSON.parse(match[0]);
    return { originalTask: taskTitle, steps: parsed.steps };
  } catch {
    // Fallback: split by newlines
    const lines = raw.split("\n").filter((l) => l.trim().length > 0 && /^\d|^-|^\*/.test(l.trim()));
    return {
      originalTask: taskTitle,
      steps: lines.length > 0 ? lines.map((l) => l.replace(/^[\d.\-*)\s]+/, "").trim()) : ["Start working on: " + taskTitle],
    };
  }
}

/** Suggest a daily routine based on user goals */
export async function suggestRoutine(apiKey: string, goals: string): Promise<AIRoutineSuggestion> {
  const system = `You are an ADHD-friendly routine planner. Create a realistic daily routine with 5-8 tasks. Include breaks and transitions. Be specific with times. Return ONLY a JSON object with this exact format: {"title": "routine name", "description": "brief description", "tasks": [{"title": "task name", "time": "9:00 AM"}, ...]}`;

  const raw = await callClaude(apiKey, system, `Create a daily routine for someone with these goals: "${goals}"`);

  try {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON found");
    return JSON.parse(match[0]);
  } catch {
    return {
      title: "Your Custom Routine",
      description: "A personalized routine based on your goals",
      tasks: [
        { title: "Morning planning session", time: "8:00 AM" },
        { title: "First focus block", time: "9:00 AM" },
        { title: "Short break — stretch", time: "10:30 AM" },
        { title: "Second focus block", time: "11:00 AM" },
        { title: "Lunch + offline time", time: "12:30 PM" },
        { title: "Afternoon tasks", time: "2:00 PM" },
        { title: "Wrap-up & tomorrow prep", time: "4:30 PM" },
      ],
    };
  }
}

/** Get a short motivational nudge */
export async function getNudge(apiKey: string, context?: string): Promise<AINudge> {
  const system = `You are a warm, encouraging ADHD coach. Give a SHORT motivational nudge (1-2 sentences max). Be kind, not preachy. Include one relevant emoji. Return ONLY a JSON object: {"message": "your message here", "emoji": "🎯"}`;

  const prompt = context
    ? `Give me a nudge. Context: ${context}`
    : "Give me a quick motivational nudge to stay focused.";

  const raw = await callClaude(apiKey, system, prompt);

  try {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON found");
    return JSON.parse(match[0]);
  } catch {
    return {
      message: "You're doing great — one small step at a time!",
      emoji: "💪",
    };
  }
}

/** Generate a random quickly-completed micro task to block an alarm */
export async function generateAlarmMicroTask(apiKey: string): Promise<string> {
  const system = `You are an ADHD coach. Give me ONE very simple physical or anchoring micro-task that takes less than 30 seconds to complete (e.g., "Drink a glass of water", "Take 3 deep breaths", "Stand up and stretch for 10 seconds"). Return ONLY the text of the task, no quotation marks, no preamble.`;
  
  try {
    const raw = await callClaude(apiKey, system, "Give me a micro-task to help wake up or focus.");
    const task = raw.replace(/^"|"$|^`|`$/g, '').trim();
    return task || "Take 3 deep breaths";
  } catch {
    return "Take 3 deep breaths";
  }
}

/** Analyze recent tasks to determine the user's Spirit Animal Archetype */
export async function analyzeArchetype(apiKey: string, tasks: string[]): Promise<"owl" | "wolf" | "dragon"> {
  if (tasks.length === 0) return "owl";

  const system = `You are a gamification AI. Analyze the user's recent tasks and categorize their primary playstyle into one of these three archetypes:
1. "owl" (Intellect, Study, Planning, Coding, Deep Work)
2. "wolf" (Action, Chores, Errands, Intense Hustle, Physical Work)
3. "dragon" (Balance, Self-care, Meditation, Health, Habits)
Return ONLY the single word representing the archetype (owl, wolf, or dragon).`;

  const prompt = `Here are my recent tasks: \n- ${tasks.join("\n- ")}\n\nWhich archetype am I?`;

  try {
    const raw = await callClaude(apiKey, system, prompt);
    const cleaned = raw.toLowerCase().trim().replace(/[^a-z]/g, "");
    if (cleaned.includes("wolf")) return "wolf";
    if (cleaned.includes("dragon")) return "dragon";
    return "owl";
  } catch {
    return "owl";
  }
}
