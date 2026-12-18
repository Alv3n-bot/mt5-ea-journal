# MT5 EA Journal

A private web dashboard for journaling my MetaTrader 5 bot backtests. Save a Strategy Tester report from MT5, drop it into the site, and it works out the yearly and monthly profit, drawdowns, losing streaks, best and worst trades and draws all the graphs.

Built with React, Vite, Tailwind CSS and Recharts. It runs fully in the browser. There is no server and no database.

## Contents

- [What it shows](#what-it-shows)
- [Login](#login)
- [Install](#install)
- [Getting a report out of MT5](#getting-a-report-out-of-mt5)
- [Adding reports to the site](#adding-reports-to-the-site)
- [Using the site](#using-the-site)
- [How the numbers are worked out](#how-the-numbers-are-worked-out)
- [Backups](#backups)
- [Project structure](#project-structure)
- [Build and publish](#build-and-publish)
- [Troubleshooting](#troubleshooting)
- [Known limits](#known-limits)

## What it shows

| Page | What you get |
|---|---|
| **Dashboard** | Net profit, return, trades, win rate, profit factor, max drawdown, longest winning and losing streaks, best and worst trade and month, equity curve, drawdown chart, profit per year, and the bot settings used in the run |
| **Years & months** | One row per year (profit, return, trades, win rate, profit factor, drawdown, longest losing streak, end balance) and a year-by-month heatmap. Click a year or a month to open it |
| **Year page** | Monthly profit bars, month table, balance chart, best and worst 5 trades, losing streaks and every trade with its dates. Click a month to narrow everything to that month |
| **Trades** | Every trade, sortable, with filters (year, long or short, main entry or add-on, winners or losers, comment search), a note box on each trade and a CSV download |
| **Streaks & drawdowns** | The 15 longest losing and winning streaks with dates, and the 10 biggest drawdowns with peak date, lowest point, recovery date and days underwater |
| **Compare runs** | Two runs side by side: metrics, balance over time, profit per year and the bot settings that differ |
| **Runs & import** | Upload reports, rename runs, add notes, remove uploads, export and import a backup |

Use the **Run** dropdown at the top to switch between backtest runs. Every page updates to the selected run.

## Login

The site opens on a login screen.

| | |
|---|---|
| **Username** | `TradesByAlvin` |
| **Password** | `Aezakmih3` |

Both are case-sensitive. To change them, edit the two constants at the top of `src/Login.jsx`:

```js
const USER = 'TradesByAlvin'
const PASS = 'Aezakmih3'
```

This is a simple screen to keep casual visitors out, not real security. The username and password are part of the code, and the report files are served with the site. Do not put anything sensitive here.

## Install

You need:

- [Node.js](https://nodejs.org) version 20.19 or newer (the LTS version is fine)
- [Git](https://git-scm.com)

```bash
git clone https://github.com/Alv3n-bot/mt5-ea-journal.git
cd mt5-ea-journal
npm install
npm run dev
```

Open the address that `npm run dev` prints (usually http://localhost:5173) and log in.

Stop the site with `Ctrl + C` in the terminal.

## Getting a report out of MT5

1. Run your backtest in the MT5 Strategy Tester. Use one test over the whole period (for example 2012 to 2025) and let the site split it by year.
2. When the test finishes, open the **Backtest** tab at the bottom of the Strategy Tester.
3. Right-click inside it and choose **Save as Report**.
4. Save it as **Excel (.xlsx)**.

The report must include the **Deals** table at the bottom. That is where every trade, its date, profit and balance comes from. MT5 also writes the bot's input settings at the top of the file, and the site reads those too.

For the most accurate results set the tester to **Every tick based on real ticks**.

## Adding reports to the site

There are two ways. Use either or both.

**1. Put the file in the project folder (kept in the repo)**

Copy the `.xlsx` into `src/reports/`. Every `.xlsx` in that folder is found automatically and shown as a run. While `npm run dev` is running, refresh the page to see a new file.

**2. Upload it on the site (kept in your browser)**

Go to **Runs & import**, click **Choose report files** and pick one or several `.xlsx` files. Uploaded runs are saved in your browser, so they are still there after a refresh, on that browser and device only.

Give each run a clear name and a note (what you changed, what you want to remember). Names and notes are saved in your browser.

## Using the site

- **See one year:** open **Years & months**, then click a year row or a coloured month in the heatmap.
- **See one month:** on a year page click a month bar or a month row. Click **Show whole year** to go back.
- **Find the worst trades:** the year page lists the best and worst 5 trades for the year or the month you are looking at. The **Trades** page can sort every trade by profit.
- **Check losing streaks:** the year page lists every losing streak of 2 or more trades. **Streaks & drawdowns** shows the longest ones across the whole run.
- **Write a note on a trade:** type in the **Note** column of any trades table. It saves when you click away.
- **Test new bot settings:** run a new backtest, save the report, add it as a new run and use **Compare runs** against the old one. The page lists which settings changed.
- **Export trades:** on **Trades**, filter what you want and click **Download CSV**.

## How the numbers are worked out

The numbers are checked against the summary MT5 prints at the top of its own report (net profit, trade count, wins, profit factor, best and worst trade, longest streaks and maximum balance drawdown).

- **Wins:** a trade closed at exactly 0 counts as a win, the same as MT5. That is why the win rate can look low next to the number of winners above 0.
- **Trades:** each closing deal in the report is one trade. Add-on trades count as their own trades. On **Trades** you can filter main entries and add-ons separately.
- **Streaks:** counted in closing order. A losing streak is consecutive trades below 0. On a year page the streaks start again on 1 January. **Streaks & drawdowns** uses the whole run.
- **Drawdown:** balance drawdown from the highest balance, using closed trades only. Yearly drawdown is measured inside each year starting from that year's opening balance, so it can differ from the whole-run figure. The report does not give equity (open trade) drawdown over time, so that is not charted.
- **Months:** a trade belongs to the month and year it closed in.
- **Opening dates:** the Deals table has no position ID, so each opening deal is matched to its closing deal by direction, lot size and the profit the price move explains. Profit, streaks, drawdown and monthly results do not depend on this. Opening dates of trades that closed at exactly 0 can be swapped between similar trades.

## Backups

Uploaded runs, run names and notes, and trade notes live in your browser storage. Clearing your browser data deletes them.

On **Runs & import**:

- **Export backup** downloads one `.json` file with every uploaded report plus run names and run notes.
- **Import backup** puts them back.

Trade notes are not part of the backup. Reports kept in `src/reports/` are not part of it either, because they are in the project and the repo.

## Project structure

```
mt5-ea-journal/
  index.html
  package.json
  vite.config.js
  src/
    main.jsx               app start
    index.css              Tailwind import (all styling is written as classes in the components)
    App.jsx                login gate and page routes
    Login.jsx              login screen
    Layout.jsx             side menu, run dropdown, page frame
    components/
      TradesTable.jsx      sortable trades table with notes
      ui.jsx               cards, stat boxes, buttons, chart colours
    lib/
      parseReport.js       reads an MT5 .xlsx report into trades
      stats.js             yearly, monthly, streak and drawdown maths
      RunsContext.jsx      loads reports, uploads, run names, notes, backups
      format.js            number and date formatting helpers
    pages/
      Dashboard.jsx
      Years.jsx
      YearDetail.jsx
      Trades.jsx
      Streaks.jsx
      Compare.jsx
      Import.jsx
    reports/               put MT5 .xlsx reports here
```

Tech: React, React Router (hash routing), Recharts, Tailwind CSS 4, SheetJS (`xlsx`) to read the reports, Vite.

## Build and publish

```bash
npm run build      # creates the dist/ folder
npm run preview    # serves dist/ locally to check it
```

`dist/` is a plain static site and works on any static host (GitHub Pages, Netlify, Vercel). Links use hash routing, so no server settings are needed. New files added to `src/reports/` appear online after you build and deploy again. Reports uploaded through the site stay in the browser they were uploaded in.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Failed to resolve import "react-router-dom"` (or `recharts`, `xlsx`) | A package is missing. Run `npm install` |
| `Failed to resolve import "./Layout"` (or another file) | A file is missing from `src/`. Compare your folders with [Project structure](#project-structure) |
| `No backtest runs yet` | There are no reports. Add an `.xlsx` to `src/reports/` or upload one on **Runs & import** |
| `Could not read this file` | The report is not an MT5 Strategy Tester `.xlsx` or has no **Deals** section. Save it again with **Save as Report** and choose Excel |
| New file in `src/reports/` not showing | Refresh the page. If it still does not show, stop and restart `npm run dev` |
| Uploaded runs disappeared | The browser data was cleared. Use **Import backup** if you exported one |
| Page looks unstyled | Check that `src/index.css` contains `@import "tailwindcss";` and that `vite.config.js` uses the `@tailwindcss/vite` plugin |
| Old Node.js errors on `npm run dev` | Update Node.js to 20.19 or newer |

## Known limits

- Only `.xlsx` reports are supported.
- Charts use closed-trade balance only, not floating (open trade) equity.
- Average holding time is not shown, because opening dates are matched estimates.
- Login is a simple on-screen check, not real security (see [Login](#login)).