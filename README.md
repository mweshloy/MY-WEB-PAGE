# MWESH LOY Portfolio

A package-free, responsive personal portfolio for a firefighter, Forex trader, and web developer.

## Features

- Sticky navigation with active section highlighting and mobile menu
- Animated typing hero with interactive candlestick and ember canvas
- Dark and light themes with saved preference
- About role cards
- Trading concept tabs and animated SMC diagram
- Chart-first trading workspace with the official Deriv live chart
- Compact market session bar with East Africa clock and Sydney, Tokyo, London, and New York status
- Full trading journal for recording and reviewing trades
- Trade performance summary: total trades, win rate, net P&L, and average R:R
- Daily bias selection for Bullish, Bearish, or Ranging markets
- Conditional Liquidity selection for Ranging trades: Yes or No
- Trade search, result filters, editing, deletion, screenshot preview, and CSV export
- Browser-local trade journal storage using `localStorage`
- Projects grid and validated contact form
- Invite-only evidence viewing and likes with owner-only image, link, and note management
- Email-notified requests for evidence access with owner approval
- Accessible motion preferences and responsive layouts

## Preview

Open `index.html` directly or run:

```powershell
py -m http.server 8000
```

Visit `http://localhost:8000`.

## Pages

- `index.html` — homepage
- `about.html` — professional background
- `trading.html` — chart-first live trading workspace with session status
- `projects.html` — portfolio projects
- `tools.html` — desktop and mobile trading journal
- `contact.html` — contact form

## Trading Journal

The Tools page records trade details including date, market, direction, daily bias, entry, stop loss, take profit, P&L, result, discipline tags, notes, and chart screenshots.

When **Ranging** is selected as the daily bias, the Liquidity field appears and requires a **Yes** or **No** answer. Selecting Bullish or Bearish hides and clears that field.

Entries are stored in the browser under the `mwesh-trading-journal` `localStorage` key. Data is not sent to a database or cloud service. Clearing browser storage or using a different browser/device can remove or separate the saved entries. CSV export provides a backup format.

## Customize

- Replace portfolio copy and project details in `index.html`.
- Adjust colors and layouts in `styles.css`.
- Update navigation, themes, chart, session, journal, and contact interactions in `site.js`.

The contact form is a front-end demo until a Formspree or other form endpoint is added.

## Project Evidence

The Projects page requires an approved Supabase account to view evidence or react to it. Visitors can request access from the page; the owner receives an email and can approve or deny requests after signing in. Approved viewers receive an email invitation and can view images, notes, and links and like evidence. Only owner accounts can add or remove evidence. Image files are stored in a private bucket and served with short-lived signed URLs. The browser only uses the project's publishable key; never put a Supabase secret or service-role key in website files.

1. Run the updated `supabase-evidence-setup.sql` in the Supabase SQL Editor. It creates or updates the evidence, viewer, reaction, access-request, and rate-limit tables; keeps requests private; restricts evidence and image reads to approved accounts; and keeps evidence changes owner-only.
2. Set the Supabase Authentication Site URL to `http://localhost:8000/projects.html` and allow `http://localhost:8000/**` while using the local preview. Use your production Projects URL instead when the site is published.
3. Invite the owner in Supabase Authentication > Users. The invitation opens a password setup form on the Projects page. Add the owner's Auth UUID to `project_evidence_admins` from the SQL Editor:

   ```sql
   insert into public.project_evidence_admins (user_id)
   values ('OWNER_AUTH_USER_UUID')
   on conflict do nothing;
   ```

4. Configure Resend and deploy the Edge Functions. Verify a sender domain in Resend, then set these secrets in Supabase Dashboard > Edge Functions > Secrets:

   - `RESEND_API_KEY` — Resend API key; keep it private.
   - `RESEND_FROM_EMAIL` — sender address verified by Resend.
   - `OWNER_NOTIFICATION_EMAIL` — enter the owner's inbox address privately in Supabase.
   - `SITE_URL` — `http://localhost:8000/projects.html` for local preview.
   - `ALLOWED_ORIGINS` — `http://localhost:8000` for local preview.

   From the workspace root, link the Supabase project and deploy both functions:

   ```powershell
   supabase link --project-ref fxalcilzjnisutjyapry
   supabase functions deploy request-evidence-access
   supabase functions deploy manage-evidence-requests
   ```

   `supabase/config.toml` keeps public request submission unauthenticated at the gateway while requiring a valid session for owner actions. Supabase injects the service-role key into the Edge Function runtime; do not copy it into the site or share it in chat.
5. Visitors can now send a request from the Projects page. The owner signs in, reviews it in **Access requests**, and approves or denies it. Approval adds the account to the viewer allowlist and emails an invite or sign-in link using Resend. The Auth redirect allowlist must include the Projects URL.
6. When publishing, update `SITE_URL`, `ALLOWED_ORIGINS`, and the Supabase Auth Site URL/redirect allowlist to the production site. Do not use the localhost URL for remote viewers.
7. Keep the project's URL and publishable key in `evidence-config.js`. This key is designed for browser use; database and Storage row-level security policies remain the security boundary.
