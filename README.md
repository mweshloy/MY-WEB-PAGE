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
