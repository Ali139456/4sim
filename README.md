# 4SiM: AI simulation training for manufacturing

This is the MVP of the 4SiM platform, built with Next.js, Supabase and Vercel. Educators build multi-character simulations, and learners play them. In each simulation, AI voices the characters, while fixed rules decide the KPIs and the score.

## Flow

```
Educator: Library → New simulation → Co-Builder (chat or SOP upload) drafts the flow
          → Cast tab (pick agents, give each a scene role, goal, mood and rules)
          → Agents and Knowledge base (personality, red lines, linked ISO/SOP docs)
          → Validate → Test → Publish
Learner:  Library → Briefing → Simulation room (multiple characters, decisions,
          open questions, ask anyone, live KPIs, voice) → Score → Debrief
Trainer:  Results → open a run → Approve (scores are provisional until approved)
Researcher: Results (pseudonymised) → Export CSV
```

The old beta placed agents above scenarios. In this MVP, each scenario has its own **cast**: agents are reusable base characters, and each scenario adds a per-scene layer on top of them. Every cast member can speak in the same simulation.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: fill in keys
npm run dev                  # http://localhost:3000
```

Without any keys, the app still works fully: data is kept in the browser, characters use scripted lines, and the Co-Builder produces a template draft.

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini key (server only). Voices characters live and enables the full Co-Builder. Used first when set. |
| `ANTHROPIC_API_KEY` | Alternative: Claude instead of Gemini (server only). |
| `AI_MODEL` | Optional chat model override. Gemini default `gemini-3.5-flash-lite`; Claude default `claude-opus-5-5`. |
| `AI_BUILD_MODEL` | Optional Co-Builder model override. Gemini default `gemini-3.8-flash`. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Email accounts, plus shared data across users and devices. |

## Supabase

1. Create a project, then run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Add the URL and anon key to `.env.local` (or to the Vercel environment variables).
3. Sign up from the login page and pick a role. Educators and admins can edit content. Every user can save their own runs.

## Deploy (GitHub → Vercel)

1. Push this folder to a GitHub repository.
2. On Vercel, import the repository. The framework is detected as Next.js automatically.
3. Add the environment variables above, then deploy.

## Structure

- `src/lib/engine.ts`: rule engine. It handles flow, KPI effects, condition branches, scoring, the safety gate, validation and auto-layout.
- `src/lib/ai/server.ts`: Claude calls for the character replies and the Co-Builder (structured output).
- `src/lib/store.ts`: client store (localStorage). `src/lib/supabase/sync.tsx` mirrors it to Supabase.
- `src/app/app/*`: screens: home, library, builder, agents, knowledge, play, results, settings.
- `src/lib/i18n.ts`: UI strings in EN, FI, EL, IT and SR. Voice input and output use the Web Speech API (Chrome and Edge).

## Demo accounts

The login page lists these and fills them in with one click. They sign in locally (no Supabase account needed).

| Role | Email | Password |
| --- | --- | --- |
| Educator | educator@4sim.demo | 4sim-demo |
| Learner | learner@4sim.demo | 4sim-demo |
| Researcher | researcher@4sim.demo | 4sim-demo |
| Admin | admin@4sim.demo | 4sim-demo |

Light and dark themes: toggle with the moon/sun button in the top bar.
