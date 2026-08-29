# FinCal, Goal-Based SIP Calculator

FinCal is an educational, goal-based SIP (Systematic Investment Plan) calculator. It helps a user explore how a financial goal, time horizon, expected returns, inflation, fund expenses, market disruptions, SIP step-ups, and a simplified tax estimate can change an illustrative investment plan. The interface reveals these concepts progressively rather than presenting them all at once.

This project was created in the context of the **FinCal Innovation Hackathon (Technex'26), IIT (BHU)**, in collaboration with **HDFC Mutual Fund**.

> **Educational use only.** The calculations are illustrative and do not constitute investment, tax, or financial advice.

## Features

- **Personalised onboarding:** a three-question flow asks about mutual-fund experience, goal type, and familiarity with investment terms, then classifies a learning level. It can also be skipped.
- **Goal-oriented calculator:** choose an education, home, car, or retirement preset, then set the current goal cost, investment horizon, expected return, and inflation assumptions.
- **Seven progressive learning depths:** unlock the following panels one at a time:
  1. **Baseline SIP:** estimates the monthly SIP, target corpus, total invested amount, and projected market contribution.
  2. **Inflation adjustment:** compares the current goal cost with its inflation-adjusted future value.
  3. **Expense-ratio drag:** compares the illustrated impact of a 0.5% expense ratio with a user-selected expense ratio.
  4. **Market-crash scenario:** contrasts continuing a SIP with pausing it during a configurable deterministic crash-and-recovery model.
  5. **Step-up SIP:** solves for a starting SIP that rises by a selected percentage each year.
  6. **Simplified LTCG estimate:** displays an illustrative post-tax corpus using a configurable LTCG rate and a ₹1 lakh exemption assumption.
  7. **Year-by-year view:** provides a growth chart and an expandable annual investment, corpus, and progress table.
- **Interactive visualisations:** Recharts area charts show long-term corpus growth and the crash-scenario comparison.
- **Trilingual UI:** the calculator interface is available offline in English, हिन्दी, and தமிழ். The selected language is stored locally in the browser.
- **Accessible interaction patterns:** includes a skip-to-content link, semantic landmarks, labelled input controls, keyboard-accessible buttons and disclosures, ARIA live-result announcements, and screen-reader tables for chart data.
- **Client-side persistence:** selected language, onboarding status, and calculator scenario are kept in `localStorage` when available.

## Tech stack

- **Next.js 15.5.9** with the App Router
- **React 18.3** and **TypeScript**
- **Tailwind CSS** with PostCSS and Autoprefixer
- **decimal.js** for decimal calculation work
- **Recharts** for client-side charts
- **Lucide React** icons
- **Vitest** as the configured test runner

## Project structure

```text
app/
  calculator/          # Calculator route and onboarding guard
  onboarding/          # Personalisation quiz route
  globals.css          # Global styles
  layout.tsx           # Providers, header, footer, and page shell
  page.tsx             # Redirects to /calculator
components/
  calculator/          # Inputs, presets, results, and annual table
  charts/              # Growth and crash visualisations
  depths/              # The seven progressive calculator panels
  education/           # Expandable explanation card
  layout/              # Header, footer, and skip link
  onboarding/          # Quiz UI
  shared/              # Shared controls and live-region helpers
  visualizer/          # Goal progress illustration
context/
  LangContext.tsx      # UI language selection and translations
  ScenarioContext.tsx  # Calculator scenario and unlocked depths
  UserContext.tsx      # Onboarding state and learning level
lib/
  goalEngine.ts        # Goal/SIP projection and simplified tax estimate
  expenseEngine.ts     # Expense-ratio comparison
  crashEngine.ts       # Deterministic crash simulation
  stepUpEngine.ts      # Step-up SIP solver
  money.ts             # Indian-currency formatting
```

## Getting started

### Prerequisites

The project declares the following runtime versions in `package.json`:

- Node.js `22.11.0`
- npm `10.9.0`

### Install and run

```bash
git clone https://github.com/CM71103/FINCAL.git
cd FINCAL
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a browser. The root route redirects to `/calculator`, and first-time visitors are taken through onboarding.

### Production build

```bash
npm run build
npm start
```

## Limitations and important notes

- All calculator logic runs in the browser. This repository contains **no backend or API routes**.
- Inputs and scenario settings are stored locally in the browser. They are not a replacement for professional planning or advice.
- Expected returns, inflation, fees, crash timing and recovery, and tax treatment are assumptions used for education. They are not forecasts, recommendations, or guarantees.
- The market-crash model is deterministic and illustrative. It is not a prediction of market performance.
- The LTCG calculation is simplified, assumes a lump-sum redemption, and may not reflect current tax law or an individual's circumstances. Consult a qualified tax adviser for tax decisions.
