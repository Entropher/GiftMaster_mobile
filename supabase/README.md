# GiftMaster backend (Supabase)

Everything the app needs from a server lives here:

- `migrations/` — the database: tables, row-level security rules, and the sign-up trigger that creates a profile (2 free searches) for every new account.
- `functions/` — Edge Functions (TypeScript on Deno), for anything that needs a secret or must not be done by the app itself:
  - `gift-search` — pays for a search (free search, credit, or free for admins) and asks Claude for 10 ideas.
  - `similar-gifts` — "More Like This".
  - `amazon-image` — product photos.
  - `admin` — the admin panel (unlock with the admin username/password, stats, users, admin switch, push notifications).
  - `_shared/push.ts` — sends push notifications through Expo's push service to the phones in `push_tokens`.

The app talks to Supabase with the **publishable** key only. The **secret** key never leaves Supabase.

## One-time setup

1. **Create the project** at https://supabase.com/dashboard. Note the project ref (the `xxxx` in `https://xxxx.supabase.co`).

2. **Connect the app**: in the project root, fill in `.env.local` with the Project URL and the publishable key (Project Settings → API Keys). Restart `npx expo start` afterwards.

3. **Create the database and deploy the functions** (from the project root):

   ```powershell
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push --remote --dry-run   # shows what will be created
   npx supabase db push --remote
   npx supabase functions deploy
   ```

4. **Set the secrets** in the dashboard: Edge Functions → Secrets:
   - `ANTHROPIC_API_KEY` — from https://console.anthropic.com (API Keys).
   - `ADMIN_PANEL_USERNAME` and `ADMIN_PANEL_PASSWORD` — the admin panel login. Choose new ones.

5. **Email** (Authentication settings in the dashboard):
   - Supabase's built-in email sender only delivers to members of your Supabase team, 2 emails per hour. For real users, set up custom SMTP (Authentication → Emails → SMTP Settings), e.g. with Resend's SMTP details.
   - Authentication → URL Configuration → Site URL: where the activation link lands after confirming (for example `https://giftmaster.pro`). The account is activated either way.
   - Optional: raise the minimum password length to 8 to match the app (Authentication → Sign In / Providers → Email).
   - **Password reset code** (required for "Forgot password?"): the app asks for the code from the email, not a link. In Authentication → Emails → Templates → Reset Password, replace the body with one that shows the code, for example:

     ```html
     <h2>Reset your GiftMaster password</h2>
     <p>Enter this code in the app to choose a new password:</p>
     <p style="font-size:24px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
     <p>The code expires in 1 hour. If you didn't ask for this, you can ignore this email.</p>
     ```

6. **Make yourself admin**: sign up in the app and activate your account, then run this in the dashboard's SQL Editor:

   ```sql
   update public.profiles set is_admin = true where email = 'you@example.com';
   ```

   Further admins can be granted from the Users tab of the admin panel.

## After changing something

- Database: `npx supabase migration new <name>`, write the SQL, then `npx supabase db push --remote`.
- Functions: `npx supabase functions deploy`. Check them with `deno check` and `deno lint` from `supabase/functions`.
- Logs: dashboard → Edge Functions → (function) → Logs.
