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
- Name-and-email visitor log before viewing project evidence
- Owner-only image, link, and note management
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

The Projects page asks visitors for a name and email, records those details in `project_evidence_visits`, then loads the evidence. Email addresses are not verified. This is a soft gate, not authentication: evidence metadata and images are public and can be accessed without submitting the form. Only owner accounts can add or remove evidence. The visitor log is readable only by evidence admins. The browser uses only the project's publishable key; never put a Supabase secret or service-role key in website files.

1. Run `supabase-evidence-setup.sql` in the Supabase SQL Editor. It enables public evidence reads, makes the evidence image bucket public, creates the private visitor log, and keeps evidence changes owner-only.
2. Set the Supabase Authentication Site URL and redirect allowlist to the Projects page URL, using `http://localhost:8000/projects.html` and `http://localhost:8000/**` for local preview, or the published Projects URL for production.
3. Invite the owner in Supabase Authentication > Users. The invitation opens a password setup form on the Projects page. Add the owner's Auth UUID to `project_evidence_admins` from the SQL Editor:

   ```sql
   insert into public.project_evidence_admins (user_id)
   values ('OWNER_AUTH_USER_UUID')
   on conflict do nothing;
   ```

4. View submitted details in the SQL Editor:

   ```sql
   select display_name, email, viewed_at
   from public.project_evidence_visits
   order by viewed_at desc;
   ```

5. Keep the project's URL and publishable key in `evidence-config.js`. The form only records visitor details; do not use it to protect confidential evidence.
