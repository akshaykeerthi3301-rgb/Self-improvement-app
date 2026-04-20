/* eslint-disable @next/next/no-img-element */
"use client";

import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { UserProfile } from "@/types";
import Link from "next/link";
import { useState } from "react";
import { analyzeArchetype } from "@/lib/ai";

const EMOJIS = {
  wolf: ["🌫️", "🐾", "🐺", "👑", "⚡"],
  dragon: ["🪩", "🐟", "🐠", "🐍", "🐉"],
  phoenix: ["🥚", "🐥", "🦅", "🔥", "☀️"],
};

const TITLES = {
  owl: ["Mystic Egg", "Fluffy Owlet", "Scholar Owl", "Wizard Owl", "Cosmic Astral Owl"],
  wolf: ["Spirit Orb", "Wolf Pup", "Juvenile Wolf", "Pack Leader", "Mythic Fenrir"],
  dragon: ["Koi Pearl", "Pond Koi", "River Koi", "Sea Serpent", "Celestial Dragon"],
  phoenix: ["Ember Egg", "Fire Chick", "Young Phoenix", "Blazing Phoenix", "Solar Phoenix"],
};

export default function ProfilePage() {
  const [profile, setProfile] = useLocalStorage<UserProfile>("adhd-cal-profile", {
    level: 1,
    xp: 0,
    streak: 0,
    totalTasksDone: 0,
  });

  const [isDiscovering, setIsDiscovering] = useState(false);

  const xpRequired = Math.floor(100 * Math.pow(1.3, profile.level - 1));
  const progress = Math.min((profile.xp / xpRequired) * 100, 100);

  function getStage(level: number) {
    if (level < 5) return 1;
    if (level < 10) return 2;
    if (level < 15) return 3;
    if (level < 25) return 4;
    return 5;
  }

  function getImageOrEmoji(archetype: string, stage: number) {
    if (archetype === "owl") return `/avatars/owl_${stage}.png`;
    if (archetype === "wolf" && stage === 1) return `/avatars/wolf_1.png`;
    if (archetype === "wolf") return EMOJIS.wolf[stage - 1];
    if (archetype === "dragon") return EMOJIS.dragon[stage - 1];
    return "🥚";
  }

  async function handleDiscover() {
    setIsDiscovering(true);
    try {
      const settings = localStorage.getItem("adhd-cal-settings") || "{}";
      const keyMatch = settings.match(/"apiKey":"([^"]+)"/);
      const apiKey = keyMatch ? keyMatch[1] : "";

      const rawTasks = localStorage.getItem("adhd-cal-tasks") || "[]";
      const tasksStr = JSON.parse(rawTasks) as { done: boolean; title: string }[];
      const tasks = tasksStr.filter(t => t.done).map(t => t.title);

      const arch = await analyzeArchetype(apiKey, tasks);
      setProfile((prev) => ({ ...prev, archetype: arch, assignedArchetype: true }));
    } catch {
      setProfile((prev) => ({ ...prev, archetype: "owl", assignedArchetype: true }));
    } finally {
      setIsDiscovering(false);
    }
  }

  const stage = getStage(profile.level);
  const archetype = profile.archetype || "owl";
  const unassigned = !profile.assignedArchetype;
  
  const rankName = unassigned ? "Unawakened Spirit" : TITLES[archetype as keyof typeof TITLES][stage - 1];
  const avatar = unassigned ? "🥚" : getImageOrEmoji(archetype, stage);
  const isImage = avatar.startsWith("/");

  return (
    <div className="flex min-h-screen flex-col px-5 pt-8 pb-32">
      <header className="mb-12 flex items-center justify-between relative z-10 animate-fade-in">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Your Spirit</h1>
        <Link href="/" className="rounded-[1.25rem] glass-card px-5 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-all active:scale-95 hover:bg-white/80">
          Done
        </Link>
      </header>

      <div className="flex flex-col items-center animate-slide-up relative z-10" style={{ animationDelay: "100ms" }}>
        
        {/* Evolution Avatar */}
        <div className="relative mb-8 flex h-[11rem] w-[11rem] items-center justify-center rounded-squircle bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 shadow-luxury">
          {isImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img 
              src={avatar} 
              alt={rankName} 
              className="h-full w-full object-cover rounded-squircle shadow-inner border-[3px] border-white/20 z-10" 
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-squircle shadow-inner border-[3px] border-white/20 bg-white/10 z-10 text-7xl">
              {avatar}
            </div>
          )}
          
          {/* Level Badge Overlay */}
          <div className="absolute -bottom-4 -right-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-white shadow-luxury border-4 border-slate-50 z-20 transition-transform hover:scale-110">
            <span className="text-2xl font-black">{profile.level}</span>
          </div>
          
          {/* Decorative */}
          {!unassigned && <span className="absolute -left-4 top-2 text-3xl animate-pulse-soft z-0 drop-shadow-md">✨</span>}
        </div>

        <h2 className="mb-1.5 text-3xl font-extrabold text-slate-800 tracking-tight">{rankName}</h2>
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
          {unassigned 
            ? "Your spirit animal slumbers..." 
            : `Stage ${stage} ${archetype.charAt(0).toUpperCase() + archetype.slice(1)}`}
        </p>

        {/* Discovery Action */}
        {unassigned && (
          <button 
            onClick={handleDiscover}
            disabled={isDiscovering}
            className="mt-8 px-6 py-4 bg-slate-800 text-white font-bold rounded-2xl shadow-luxury transition-all active:scale-95 flex items-center justify-center w-full max-w-sm hover:bg-slate-700 hover:shadow-luxury-hover"
          >
            {isDiscovering ? "Analyzing Your Routine..." : "Discover Your Spirit Animal"}
          </button>
        )}

        {/* XP Bar */}
        {!unassigned && (
          <div className="mt-10 w-full max-w-sm rounded-[2rem] glass-card-strong p-6 relative overflow-hidden group">
            <div className="mb-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest">
              <span className="text-slate-400">Evolution Progress</span>
              <span className="text-indigo-600">{profile.xp} <span className="text-slate-300">/ {xpRequired}</span></span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100 relative shadow-glass-inset">
              <div
                className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 transition-all duration-1000 ease-out"
                style={{ width: `${progress}%` }}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-full pointer-events-none" />
            </div>
            <p className="mt-5 text-center text-xs font-semibold text-slate-400 group-hover:text-indigo-400 transition-colors">
              {stage < 5 
                ? `Reach Level ${stage === 1 ? 5 : stage === 2 ? 10 : stage === 3 ? 15 : 25} to Evolve!`
                : "Maximum evolution achieved! Keep maintaining your focus."}
            </p>
          </div>
        )}

        {/* Core Stats */}
        <div className="mt-4 flex w-full max-w-sm gap-4">
          <div className="flex flex-1 flex-col items-center justify-center rounded-[2rem] glass-card p-6 relative overflow-hidden transition-all hover:shadow-luxury hover:-translate-y-0.5">
            <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-amber-100/50 blur-xl"></div>
            <span className="mb-2 text-4xl drop-shadow-md">🔥</span>
            <span className="text-4xl font-extrabold text-slate-800 tracking-tight">{profile.streak}</span>
            <span className="mt-2 text-[10px] font-black uppercase tracking-widest text-amber-500">Day Streak</span>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center rounded-[2rem] glass-card p-6 relative overflow-hidden transition-all hover:shadow-luxury hover:-translate-y-0.5">
             <div className="absolute -left-4 -bottom-4 h-16 w-16 rounded-full bg-emerald-100/50 blur-xl"></div>
            <span className="mb-2 text-4xl drop-shadow-md">🏆</span>
            <span className="text-4xl font-extrabold text-slate-800 tracking-tight">{profile.totalTasksDone}</span>
            <span className="mt-2 text-[10px] font-black uppercase tracking-widest text-emerald-500">Tasks Done</span>
          </div>
        </div>
      </div>
    </div>
  );
}
