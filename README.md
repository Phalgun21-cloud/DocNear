# DocNear

Find nearby doctors, see their real open slots, and book appointments. Patients and doctors each get their own portal, and an AI assistant answers general health questions.

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · Supabase (Postgres, Auth, Realtime, Edge Functions) · Gemini (server-side)

## Features

**Patients**
- Browse doctors without an account. Search by name, specialty or city, filter by availability, and sort by distance ("Near me"), rating, fee or experience
- Doctor pages show bio, qualifications, working hours, map link and reviews
- Live slot picker in the doctor's timezone. A slot can't be double-booked, even if two people book at the same moment
- Track appointments live: pending → confirmed → completed. A 6-digit **visit code** appears once the doctor confirms
- Cancel upcoming visits, rebook, rate and review completed visits, read the doctor's visit notes
- Edit your profile (DOB, gender, blood group, address) and change your password

**Doctors**
- Dashboard with new requests, today's visits, upcoming visits and history, updated in real time
- Accept or decline requests, and cancel with a reason that the patient sees
- Complete a visit by entering the patient's visit code (the server checks it and allows 5 attempts)
- Weekly schedule editor, slot length (10 to 60 minutes) and an online/offline switch
- Practice profile: specialty, fee, bio, clinic address, GPS location and timezone

**Platform**
- E-mail/password auth, including e-mail confirmation and password reset
- Every write goes through validated Postgres functions. RLS gives each user read access to their own data only
- Visit codes are readable by the patient only. The public directory exposes no e-mails or phone numbers
- AI assistant runs in a Supabase Edge Function, so the API key never reaches the browser. It is rate limited
- Responsive, accessible UI (keyboard navigation, focus management, reduced-motion support)

## Design

A SaaS product UI in the spirit of Linear and Stripe:

- **Three layouts:**
  - a public marketing site (landing, directory, help, legal)
  - focused auth screens
  - an app shell with a sidebar, a top bar, a ⌘K / Ctrl+K command palette, a ⌘J / Ctrl+J assistant panel and notifications
- **Light and dark themes** driven by semantic CSS variables (`canvas`, `panel`, `line`, `fg`, `muted`, `accent`, status colors), in `src/index.css` and `tailwind.config.js`. The theme follows the system setting and is remembered.
- **Type:** Inter for UI text, JetBrains Mono for codes.
- **Patterns:** data tables with sortable headers → slide-over drawers for details, dialogs for confirmations, skeleton loading, empty states with a next action, stat cards, a bookings chart.
- **Motion:** short and subtle (150–250 ms), using Motion v14. It respects `prefers-reduced-motion`.

## Quick start (local)

Requirements: Node 20+, and Docker Desktop for the local Supabase stack.

```bash
npm install
npx supabase start          # starts Postgres/Auth/API, applies migrations + seed
cp .env.example .env        # paste the API URL + anon key printed by the command above
npm run dev                 # http://localhost:5173
```

Optional AI assistant locally:

```bash
cp supabase/functions/.env.example supabase/functions/.env   # add GEMINI_API_KEY
npm run functions:serve
```

Emails sent locally (confirmation and reset links) show up in Mailpit at http://127.0.0.1:54324. Supabase Studio (DB browser) is at http://127.0.0.1:54323.

**Docker Desktop closes right after launch on Windows?** If its log says `rename …\.sock …\.sock.stale: The file cannot be accessed by the system`, leftover socket files from a crashed run are blocking it. Quit Docker, then run:

```powershell
$t = Get-Date -Format HHmmss; Rename-Item "$env:LOCALAPPDATA\Docker\run" "run.stale-$t"; Rename-Item "$env:LOCALAPPDATA\docker-secrets-engine" "docker-secrets-engine.stale-$t"
```

### Demo accounts (password `demo1234`)

| Role | Email |
| --- | --- |
| Patient | `patient@docnear.com` |
| Patient | `jordan.lee@docnear.com` |
| Doctor (Cardiologist) | `sarah.johnson@docnear.com` |
| Doctor (Dermatologist) | `michael.chen@docnear.com` |
| Doctor (Pediatrician) | `emily.davis@docnear.com` |
| Doctor (Orthopedic) | `james.wilson@docnear.com` |
| Doctor (General Physician) | `lisa.anderson@docnear.com` |
| Doctor (Gynecologist) | `priya.sharma@docnear.com` |
| Doctor (Neurologist) | `david.kim@docnear.com` |
| Doctor (Dentist) | `ana.lopez@docnear.com` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run check` | Lint + typecheck + unit tests + build |
| `npm test` | Unit/component tests (Vitest) |
| `npm run test:db` | End-to-end database test against the running Supabase stack: sign-up trigger, booking rules, RLS isolation, visit-code completion, reviews and cancellation |
| `npm run db:reset` | Recreate the local DB from migrations + seed |

## How it fits together

```
React SPA ──supabase-js──► PostgREST ──► Postgres
   │                         (RLS: read-only per user)
   │                         RPC: book_appointment, respond_to_appointment,
   │                              cancel_appointment, complete_appointment,
   │                              submit_review, get_available_slots
   ├──► Supabase Auth (trigger on auth.users builds profile/doctor/patient rows)
   ├──► Realtime (appointment changes push to both dashboards)
   └──► Edge Function ai-chat ──► Gemini API (key stays on the server)
```

Key files:
- `supabase/migrations/20261127000000_docnear_schema.sql`: tables, RLS, grants, business-rule functions and views
- `supabase/seed.sql`: demo doctors, patients and reviews
- `supabase/functions/ai-chat/index.ts`: AI assistant
- `supabase/functions/delete-account/index.ts`: self-service account deletion
- `src/pages/*`: screens. `src/lib/*`: date/geo/validation helpers (unit tested)

Architecture, information architecture and user flows: see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Deployment: see [DEPLOYMENT.md](DEPLOYMENT.md).

> DocNear is a booking tool and does not give medical advice. The AI assistant only provides general information.
