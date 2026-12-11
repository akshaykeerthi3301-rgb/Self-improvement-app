# ADHD Calendar + Alarm App

## What this is
Mobile-first PWA + native app (Capacitor) for ADHD management.
Combines calendar, smart alarms, and Claude AI to help users
build routines, break tasks into steps, and stay on track.

## Tech stack
- Next.js 14 App Router + TypeScript
- Tailwind CSS (mobile-first, 390px base)
- Capacitor — iOS & Android native wrapper
- Anthropic Claude API (`claude-sonnet-4-6`) — AI features
- next-pwa — offline support

## Core features
1. Calendar — daily/weekly view, add/edit events
2. Alarms — smart reminders with snooze
3. AI task breakdown — split big tasks into small steps
4. AI routine suggestions — based on goals and habits
5. AI nudges — short encouraging push notifications

## Rules
- All AI calls must live in `app/lib/ai.ts` only — nowhere else
- Mobile-first: design at 390px, then scale up
- Model: `claude-sonnet-4-6`

## Structure
- `app/` — Next.js pages (App Router)
- `android/`, `ios/` — Capacitor native projects
- `capacitor.config.ts` — Capacitor config

## Run
```bash
npm run dev                          # web: localhost:3000
npx cap sync && npx cap open ios     # iOS
npx cap sync && npx cap open android # Android
```

## Goal
Ship to App Store and Play Store. Web PWA must work offline.
AI features should feel instant — keep prompts short and responses tight.
