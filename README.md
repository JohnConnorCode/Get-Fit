# The Floor

A mobile-first personal discipline operating system built with Next.js. The MVP tracks daily command instead of generic weight loss data:

- 4-point daily score: weigh-in, protein, calories/no junk, walk/steps
- Emergency intervention mode for cravings, procrastination, doubt, stress, and spiral prevention
- Salvage mode, no-spiral streak, command streak, perfect streak, weekly score, and levels
- Daily briefing, evening debrief, trigger tracking, and pattern detection
- Command Profile for mission, identity, stakes, constraints, personal rules, known enemies, and safe replacements
- Personalized coach directives and weekly reviews based on your own doctrine and behavior record
- Command Intake that converts your own phrases into rules, enemies, safe replacements, mantras, and if-then plans
- Optional Supabase sync and constrained OpenAI coach route
- Two-way Supabase controls, local JSON backup/restore, configurable reminders, and PNG install icons
- Goal stack, strength mirror, weekly focus, daily win/lesson capture, app error recovery, and system diagnostics
- Weight trend, evidence log, rules/constitution, and tone-based message engine
- Installable PWA shell with manifest, service worker, and offline fallback
- Local-first storage with optional Supabase auth/client wiring

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verify

```bash
npm run lint
npm run build
```

## Supabase

The app runs without Supabase by storing state in `localStorage`. To enable magic-link auth wiring, add:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Then apply [supabase/schema.sql](/Users/johnconnor/Documents/GitHub/Get-Fit/supabase/schema.sql) to the Supabase project.

Or run the prepared CLI migration through the IPv4 session pooler:

```bash
SUPABASE_DB_PASSWORD='your-password' scripts/apply-supabase-migration.sh
```

## AI Coach

The app includes `/api/coach`, a constrained AI coach route. It supports OpenAI or NVIDIA NIM.

OpenAI:

```bash
AI_PROVIDER=openai
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.2
```

NVIDIA NIM:

```bash
AI_PROVIDER=nvidia
NVIDIA_API_KEY=
NVIDIA_MODEL=deepseek-ai/deepseek-v4-flash
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
```

The local deterministic coach remains active if cloud AI is missing or unavailable.
