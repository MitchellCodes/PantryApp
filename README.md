# PantryApp

**Know what's in your kitchen, use it before it goes bad, and eat well on a budget with the equipment you actually have.**

Pantry is a web app for students and anyone cooking on a tight budget. It runs in the browser on any phone or computer. It tracks your pantry and expiry dates, shows what to use soon, suggests meals you can make from what you already have with the equipment you own, and plans a one-trip weekly shop.

> 🚧 **Status:** MVP is live (December 2026). You can sign in with Google, add, edit and delete pantry items, and see what to use soon. Meal suggestions with "I cooked this" are built; the weekly plan, costs and receipt scan are not built yet. See [PLAN.md](PLAN.md) for progress.

---

## Features

| Feature | Status |
|---|---|
| **Google sign-in** — your pantry follows you across devices | Done |
| **Pantry** — track items, quantities, location (fridge/freezer/pantry), and expiry dates | Done · add, edit, delete, grouped by location |
| **Use it soon** — items that are expired or expire within 7 days, with colour-coded warnings | Done |
| **Delete account** — remove your pantry data and Pantry sign-in from Settings | Done |
| **Light/dark theme** — toggle in Settings, remembered per device | Done |
| **Meal suggestions** — recipes ranked by what's in your pantry, prioritizing expiring items, filtered by the equipment you tick, with steps | Done · 61 bundled recipes |
| **I cooked this** — preview, untick lines, then your pantry quantities are reduced | Done |
| **Weekly meal-prep plan** — pick meals that share ingredients so one shopping trip covers the week | Planned · after MVP |
| **Smart shopping list** — only what's missing from your plan | Planned · after MVP |
| **Cost tracking** — cost per serving and a weekly budget | Planned · after MVP |
| **Receipt scan (AI)** — photograph a receipt and review the items it finds before adding them to your pantry | Stretch |
| **PWA support** — install to your home screen and load offline | Stretch |
| **Native Android app** | Stretch |

Update this table as features ship.

## Demo video

[Watch the 1.75-minute demo video](demo/pantry-demo.mp4): sign-in, the pantry, Use Soon, meal suggestions with equipment filtering, "I cooked this", and dark mode.

The video is made by a script (`npm run demo`); see [demo/README.md](demo/README.md) for how.

## Try it

**Live link:** https://pantry-app-one-rouge.vercel.app/ (Google sign-in, the pantry with add, edit and delete, and the Use it soon list work on desktop and mobile). Open it in any modern browser on a phone or computer. Installing it to your home screen and loading it offline are planned as a later PWA upgrade.

Feedback is welcome by opening an issue at <https://github.com/MitchellCodes/PantryApp/issues>.

## Tech stack

Most of the stack is decided. Choices were made one at a time and are recorded in [LOG.md](LOG.md).

**Decided**
- Web app hosted on Vercel, usable on any device (PWA support is a stretch goal)
- TypeScript, React, Vite, and React Router (single-page app)
- Firebase for Google sign-in and per-user cloud storage (Firestore), so data follows you across devices
- CI: Vercel deploys plus GitHub Actions checks on every pull request
- Testing with Vitest and React Testing Library; linting with ESLint and Prettier
- AI features go through a small serverless backend that holds the API key, so no secrets ship in the app

**Not yet decided:** AI backend platform, PWA tooling (stretch). See "Not yet decided" in [CLAUDE.md](CLAUDE.md).

## Project structure

```
src/
  features/       One folder per feature: auth, pantry, use-soon, meals, settings, theme
  routing/        Router shell: paths, useAppNavigate(), tab bar
  config/         Reads the VITE_FIREBASE_* settings (the only place that does)
  data/           Interfaces with Firebase and in-memory/local implementations:
                  auth, pantry (Firestore), recipes (bundled), equipment and theme (localStorage)
  domain/         Pure TypeScript logic with unit tests: validation, expiry math, recipe matching and ranking, cooked-meal planning
public/           Static files (shelf_life.json is planned; the recipes are in src/data/recipes)
firestore.rules   Security rules: each user can reach only their own data
vercel.json       Rewrites all paths to index.html for the single-page app
docs/             Privacy policy
```

Architecture in short: screens talk to storage and sign-in only through small interfaces in `data/` (for example `PantryRepository`), so Firebase could be swapped out and tests use in-memory fakes. Business logic lives in `domain/` with no UI or browser dependencies, so it is covered by fast unit tests. Framework-specific code (router, environment settings) is kept in a thin shell.

## Building from source

You need Node.js and a Firebase project with Google sign-in and Firestore enabled.

```bash
git clone https://github.com/MitchellCodes/PantryApp.git
cd PantryApp
npm install
cp .env.example .env.local   # fill in the six VITE_FIREBASE_* values from your Firebase web app
npm run dev
```

Add your dev address (for example `localhost:5173`) to the Firebase authorized domains to sign in. Publish `firestore.rules` in the Firebase console.

Other commands: `npm test`, `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run build`. CI runs all of them on every pull request.

The receipt-scan backend is not built yet.

## Privacy

- Pantry data is stored under your Google account in Firebase (Firestore), protected by per-user access rules so each person can reach only their own items. The app needs an internet connection for now; loading it offline is planned with the PWA upgrade.
- If receipt scanning is added (not built yet), photos are sent to the backend **only when you tap "Scan receipt"**. They are processed to extract items and are not stored.
- Full policy: [docs/privacy-policy.md](docs/privacy-policy.md)

## How this was built

This app is my final project ("The Moonshot") for **TCSS 490: Generative AI and Software Development** at the University of Washington Tacoma, Autumn 2026. It was built with **Claude Code** as an AI coding agent, and I directed the work through a planned, logged workflow:

- [CLAUDE.md](CLAUDE.md): standing instructions for the agent (project rules, decisions, security)
- [PLAN.md](PLAN.md): phased plan with checkboxes
- [LOG.md](LOG.md): session-by-session log of decisions, agent notes, and tester feedback

## Roadmap

The MVP (sign-in, pantry, Use it soon) is deployed. Meal suggestions with "I cooked this" are now built too. Next: default expiry suggestions, email reminders, the weekly plan, the shopping list, and cost tracking. After that: AI receipt scanning and PWA support (install and offline loading). Further out: a native Android app, a shared pantry for roommates, a potluck/group meal planner, barcode scanning, a larger recipe library, and push reminders. See [PLAN.md](PLAN.md).

## License

_TBD._ The repo is public but has no license file yet, so all rights are reserved by default. Choose one (for example, MIT or Apache 2.0).
