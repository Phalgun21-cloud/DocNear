# Deploying DocNear

Production has two parts:

1. **Supabase project**: database, auth, realtime and the `ai-chat` edge function
2. **Static frontend**: the `dist/` folder on Netlify (config included), Vercel (config included) or any static host

You need a Supabase account, a Netlify or Vercel account, and optionally a Google AI Studio key for the assistant.

---

## 1. Supabase

### Create the project
1. Go to https://supabase.com/dashboard and create a new project. Save the database password.
2. Under **Project Settings → API**, note the **Project URL**, the **anon / publishable key** and the **project ref** (the `xxxx` in `xxxx.supabase.co`).

### Push the schema (and demo data)
```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push                 # applies supabase/migrations
npx supabase db push --include-seed  # optional: also loads the demo accounts
```
Without the CLI, you can paste the migration file and then `supabase/seed.sql` into **SQL Editor** and run them in that order.

> Skip the seed on a real production launch, or delete the demo accounts afterwards under **Authentication → Users**.

### Auth settings (Dashboard → Authentication)
- **URL Configuration**
  - Site URL: `https://<your-domain>`
  - Redirect URLs: `https://<your-domain>/**` (needed for confirmation and password-reset links)
- **Providers → Email**: keep **Confirm email** on for production. The app shows a "check your inbox" screen after sign-up.
- **SMTP** (recommended): the built-in mailer is heavily rate-limited, so configure your own SMTP (Resend, SendGrid, Postmark…) under **Authentication → SMTP Settings**.
- Optional: set the minimum password length to 8 to match the app's validation.

### AI assistant edge function
```bash
npx supabase secrets set GEMINI_API_KEY=<your key>
# optional: npx supabase secrets set GEMINI_MODEL=gemini-2.5-flash
npx supabase functions deploy ai-chat --no-verify-jwt
npx supabase functions deploy delete-account
```
`delete-account` powers self-service account deletion in Settings. It needs no secrets: Supabase provides the service key to functions automatically.
`--no-verify-jwt` matches `supabase/config.jsonc`. The function is public, rate limited inside the function, and never exposes the key.

### Realtime
The migration adds `appointments` to the `supabase_realtime` publication. To confirm, check **Database → Publications**.

---

## 2. Frontend

### Netlify
1. **Add new site → Import from Git** and pick the repository. `netlify.toml` sets the build command (`npm run build`), the publish directory (`dist`), Node 20, SPA redirects and security headers.
2. **Site configuration → Environment variables**:

   | Key | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | anon / publishable key |
   | `VITE_CURRENCY` | e.g. `USD` or `INR` (optional, default `USD`) |
   | `VITE_SUPPORT_EMAIL` | support address shown in Help and legal pages (optional) |

3. Deploy. Then add the site URL to the Supabase redirect URLs (see above).

CLI alternative:
```bash
npm i -g netlify-cli
netlify login
netlify init
netlify env:set VITE_SUPABASE_URL https://<project-ref>.supabase.co
netlify env:set VITE_SUPABASE_ANON_KEY <key>
netlify deploy --build --prod
```

### Vercel
Import the repository and set the same environment variables. `vercel.json` handles SPA rewrites and headers. Vite is detected automatically.

### Custom Supabase domain?
`netlify.toml` has a Content-Security-Policy that allows `*.supabase.co`. If you use a custom Supabase domain, add it to `connect-src`.

---

## 3. Verify the deployment
- [ ] Landing page shows live availability, specialties and top doctors
- [ ] Help, Privacy and Terms pages load (edit the legal text for your jurisdiction)
- [ ] Settings → Delete account works for a test user
- [ ] Sign up as a patient → confirmation e-mail → sign in
- [ ] Book a slot, then sign in as that doctor in another browser: the request appears live
- [ ] Doctor accepts → patient sees the visit code
- [ ] On the visit day, the doctor enters the code → visit completed → patient can leave a review
- [ ] "Forgot password" e-mail link opens `/reset-password`
- [ ] Chat assistant answers (the function logs are under **Edge Functions → ai-chat → Logs**)

You can also run the automated DB test against a **staging** project (it creates and deletes test users and needs the service-role key):
```bash
SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:db
```
This requires email confirmation to be **off** on that project. Never run it against production.

## Troubleshooting
| Symptom | Fix |
| --- | --- |
| "Connect DocNear to Supabase" screen | `VITE_SUPABASE_*` env vars missing at build time. Set them and redeploy |
| 404 on page refresh | Host isn't using `netlify.toml` / `vercel.json`. Add an SPA fallback to `index.html` |
| Confirmation link goes to localhost | Fix **Site URL** and **Redirect URLs** in Supabase Auth |
| Assistant says "not configured" | `GEMINI_API_KEY` secret not set, or function not deployed |
| "Database error saving new user" on sign-up | Migration not applied. Run `npx supabase db push` |
