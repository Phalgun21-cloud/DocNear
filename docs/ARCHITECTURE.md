# DocNear: Product architecture & user flows

This is the reference for how DocNear is structured: what exists, who sees it, how people move through it, and what makes it production-ready.

---

## 1. Audiences

| Role | Goal | Lives in |
|---|---|---|
| **Guest** | Understand DocNear, browse doctors, decide to sign up | Public site |
| **Patient** | Find a doctor, book, show up with a visit code, review | Patient portal |
| **Doctor** | Publish hours, triage requests, verify visits | Doctor portal |

---

## 2. Information architecture

```
PUBLIC SITE  (marketing layout: top nav + footer)
├── /                      Landing
├── /doctors               Directory (table / grid, filters, slide-over booking)
├── /doctors/:id           Doctor profile + booking panel
├── /help                  Help centre & FAQ
├── /privacy               Privacy policy
└── /terms                 Terms of use

AUTH  (focused layout: logo, theme toggle, centred card)
├── /signup                Choose: patient or doctor
├── /signup/patient        Patient account
├── /signup/doctor         Doctor account (practice details)
├── /login                 Sign in (supports ?next= return URL)
├── /forgot-password       Request reset link
└── /reset-password        Set new password (from e-mail link)

APP  (SaaS shell: sidebar, top bar, ⌘K palette, assistant, notifications)
├── Patient  (role-gated)
│   ├── /patient                 Overview
│   ├── /doctors                 Find doctors (same directory, shell layout)
│   ├── /patient/appointments    Appointments table + detail drawer
│   └── /patient/profile         Settings (details, password, delete account)
└── Doctor   (role-gated)
    ├── /doctor                  Overview (KPIs, 14-day chart, agenda, requests, onboarding)
    ├── /doctor/appointments     Appointments table + detail drawer
    ├── /doctor/schedule         Working hours
    └── /doctor/profile          Settings (profile, practice, location, password, delete account)
```

**Adaptive layouts:** `/doctors` and `/doctors/:id` render in the public layout for guests and inside the app shell for signed-in users, so browsing never feels like leaving the product.

**Redirects:**
- Signed-in users opening `/` go to their dashboard (`/patient` or `/doctor`).
- Signed-in users opening auth pages go to their dashboard.
- Guests opening a portal URL go to `/login?next=<url>` and come back after signing in.
- A user opening the other role's portal goes to their own dashboard.
- Legacy URLs (`/patient/login`, `/doctor/dashboard`, …) redirect to the new paths.

---

## 3. Primary user flows

### 3.1 Guest → patient booking (core funnel)
1. **Landing**: search box or a specialty chip leads to `/doctors`.
2. **Directory**: filter/sort, open a doctor in the slide-over.
3. **Pick a date and an open slot** and press *Sign in to book*. This goes to `/login?next=/doctors/:id`.
4. No account? *Create an account* leads to `/signup/patient`.
5. After sign-up (or after confirming the e-mail, when confirmation is on), the patient lands back on the doctor's page or on `/patient`.
6. **Request appointment**, then the confirm dialog, then *Send request*. The patient is taken to `/patient/appointments` with the request marked **Pending**.
7. When the doctor accepts, the patient sees a live toast; the row turns **Confirmed** and the **6-digit visit code** appears.
8. At the visit the patient shares the code. Once the doctor completes the visit, the status is **Completed** and *Leave a review* is available.

### 3.2 Doctor onboarding
1. Landing *For doctors* leads to `/signup/doctor` (name, contact, specialty, credentials, fee, city; timezone auto-detected).
2. The account is created with default hours (Mon–Fri 09:00–17:00), and the doctor lands on `/doctor` with a **welcome / setup checklist**: bio, address, map location, qualifications, review hours.
3. They are listed in the directory immediately and can toggle **Accepting bookings** at any time.

### 3.3 Doctor daily loop
Overview: **Pending requests**, accepted or declined inline (patients are notified live). **Today's agenda** opens a visit, where *Complete visit* takes the patient's code (5 attempts) and optional notes. Then the history and the bookings chart.

### 3.4 Account management
Settings lets users edit their details, change their password, and **delete their account**. Deletion is blocked while confirmed or pending appointments exist, and is otherwise permanent (cascades through the database).

### 3.5 Password recovery
`/forgot-password` sends an e-mail. The link opens `/reset-password`, where the user sets a new password and lands on their dashboard.

---

## 4. Appointment lifecycle

```
            request (patient)
                  │
                  ▼
   ┌──────────  PENDING  ──────────┐
   │ decline (doctor)              │ cancel (patient)
   ▼                               ▼
REJECTED                       CANCELLED
                  │ accept (doctor)
                  ▼
              CONFIRMED ──── cancel (either side, with reason) ──► CANCELLED
                  │ complete (doctor + patient's visit code, on/after visit day)
                  ▼
              COMPLETED ──── review (patient, once)
```

All transitions are Postgres functions (`book_appointment`, `respond_to_appointment`, `cancel_appointment`, `complete_appointment`, `submit_review`), so the rules hold no matter which client calls them.

---

## 5. System architecture

```
Browser (React 18 + Vite SPA, Tailwind, Motion)
   │  supabase-js
   ├── Auth (e-mail/password, confirmation, recovery)
   ├── PostgREST  ──► Postgres  (RLS read-only per user; writes via SECURITY DEFINER RPCs)
   ├── Realtime   ──► appointment changes pushed to both portals
   └── Edge Functions
         ├── ai-chat         Gemini proxy (key stays server-side, rate limited)
         └── delete-account  verified self-service account deletion
Static hosting: Netlify / Vercel (SPA fallback, security headers, immutable assets)
```

**Data model:** `profiles` (1:1 auth user), `patients` / `doctors` (1:1 profile), `specializations`, `doctor_schedules` (one window per weekday), `appointments`, `appointment_otps` (patient-only), `reviews`. Public views: `doctor_directory`, `doctor_reviews` (no contact details).

**Security:**
- RLS on every table.
- Column-level grants (users can't change their role or e-mail).
- A partial unique index prevents double booking.
- Visit codes are invisible to doctors and limited to 5 attempts.
- Redirect targets are validated (`?next=`).
- Security headers and a CSP on the host.

---

## 6. UX system

- **Layouts:** Public (marketing), Auth (focused), App (sidebar shell).
- **Components:** buttons, fields, tables with sortable headers, tabs, segmented controls, drawers, dialogs, dropdowns, toasts, skeletons, empty states, stat cards, a bar chart, visit-code digits.
- **Patterns:** a table → drawer for details; dialogs for destructive or confirmatory steps; skeletons while loading; an empty state with a next action on every list.
- **Global:** ⌘K / Ctrl+K command palette, ⌘J / Ctrl+J assistant, a light/dark theme that follows the system and is remembered, live notifications, per-page document titles.
- **Accessibility:** a skip link, labelled controls, focus rings, keyboard-operable tables and menus, `prefers-reduced-motion` respected.
- **Responsive:** the sidebar becomes a drawer below `lg`, tables drop secondary columns, and drawers become full-width sheets.

---

## 7. Production readiness checklist

- [x] Migrations + seed, local stack via Supabase CLI
- [x] RLS, grants, server-side business rules, DB smoke test (`npm run test:db`)
- [x] Unit/component tests, lint, typecheck, CI (GitHub Actions)
- [x] Env-driven config, setup screen when env is missing
- [x] SPA hosting configs (Netlify, Vercel) with security headers
- [x] Legal pages (privacy, terms), help/FAQ, 404, error boundary
- [x] Account deletion, password reset, e-mail confirmation support
- [x] robots.txt, meta description, theme-color, favicon, page titles
- [ ] Before real patients: custom SMTP, HIPAA/DPDP review, backups/PITR on a paid plan, error monitoring (e.g. Sentry), transactional e-mail/SMS reminders
