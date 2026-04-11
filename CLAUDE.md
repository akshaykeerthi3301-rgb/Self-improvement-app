# ADHD Calendar + Alarm App

## What this is
A mobile-first PWA for ADHD management.
Combines calendar, alarms, and AI to help users
build routines, break tasks down, and get smart nudges.

## Tech stack
- Next.js 14 App Router with TypeScript
- Tailwind CSS (mobile-first)
- Anthropic Claude API for AI features
- next-pwa for offline support

## Core features
1. Calendar — daily/weekly view, add events
2. Alarms — smart reminders with snooze
3. AI task breakdown — split big tasks into small steps
4. AI routine suggestions — based on goals and habits
5. AI nudges — short encouraging reminders

## Rules for Claude Code
- Always use claude-sonnet-4-20250514
- Keep all AI calls inside src/lib/ai.ts only
- Mobile-first — design for 390px width first
- Do not modify auth or API routes once built

## Folder structure
src/app — pages
src/components — UI
src/lib — API and helpers
src/hooks — React hooks
src/types — TypeScript types