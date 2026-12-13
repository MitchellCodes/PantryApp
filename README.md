# PantryApp

**Know what's in your kitchen, use it before it goes bad, and eat well on a budget with the equipment you actually have.**

Pantry is a web app for students and anyone cooking on a tight budget. It runs in the browser on any phone or computer. It tracks your pantry and expiry dates, shows what to use soon, suggests meals you can make from what you already have with the equipment you own, and plans a one-trip weekly shop.

> 🚧 **Status:** In active development (November–December 2026). Live, with Google sign-in working; you can add pantry items and see them in a live list; the Use it soon list is next. See [PLAN.md](PLAN.md) for progress.

---

## Features

| Feature | Status |
|---|---|
| **Google sign-in** — your pantry follows you across devices | Done |
| **Pantry** — track items, quantities, location (fridge/freezer/pantry), and expiry dates | Partly done · add and list work; edit and delete planned |
| **Use it soon** — list of items about to expire | Planned · Phase 1 |
| **Meal suggestions** — recipes ranked by what's in your pantry, prioritizing expiring items, filtered by your equipment | Planned · if time allows |
| **Weekly meal-prep plan** — pick meals that share ingredients so one shopping trip covers the week | Planned · after MVP |
| **Smart shopping list** — only what's missing from your plan | Planned · after MVP |
| **Cost tracking** — cost per serving and a weekly budget | Planned · after MVP |
| **Receipt scan (AI)** — photograph a receipt and review the items it finds before adding them to your pantry | Stretch |
| **PWA support** — install to your home screen and load offline | Stretch |
| **Native Android app** | Stretch |

Update this table as features ship.

## Screenshots

_Coming soon._

<!-- Add screenshots here, e.g.
<p float="left">
  <img src="docs/screenshots/pantry.png" width="250" />
  <img src="docs/screenshots/meals.png" width="250" />
  <img src="docs/screenshots/use-soon.png" width="250" />
</p>
-->

## Try it

**Live link:** https://pantry-app-one-rouge.vercel.app/ (Google sign-in and the pantry list with an add form work on desktop and mobile; Use it soon and the other screens are still placeholders while the app is built). Open it in any modern browser on a phone or computer. Installing it to your home screen and loading it offline are planned as a later PWA upgrade.

Feedback is welcome through the in-app **Send feedback** link.

## Tech stack

Most of the stack is decided. Choices were made one at a time and are recorded in [LOG.md](LOG.md).

**Decided**
- Web app hosted on Vercel, usable on any device (PWA support is a stretch goal)
- TypeScript, React, Vite, and React Router (single-page app)
- Firebase for Google sign-in and per-user cloud storage (Firestore), so data follows you across devices
- CI: Vercel deploys plus GitHub Actions checks on every pull request
- Testing with Vitest and React Testing Library; linting with ESLint and Prettier
- AI features go through a small serverless backend that holds the API key, so no secrets ship in the app

**To be decided:** AI backend platform, PWA tooling (stretch). See "Not yet decided" in [CLAUDE.md](CLAUDE.md).

## Project structure

Provisional, until the project is scaffolded:

```
src/
  features/       One folder per feature (pantry, use-soon, meals, plan, settings)
  components/     Shared UI components
  data/           Repository interfaces and Firestore implementations
  domain/         Pure logic (recipe matching, plan building, cost math)
  api/            Client for the AI backend
public/
  recipes.json    Bundled budget recipes
  shelf_life.json Default shelf-life days by category
backend/          Serverless function for receipt scanning (if built)
docs/             Privacy policy, screenshots
```

Business logic lives in `domain/` with no UI or browser dependencies, so it's covered by fast unit tests.

## Building from source

_Instructions will be added once the project is scaffolded._ The expected shape is: clone the repo, install dependencies, and run a dev server, plus commands for tests, lint, and a production build.

```bash
git clone <repo-url>
cd PantryApp
```

### Backend (optional, for receipt scanning)

The app works without the backend. Only the receipt-scan feature needs it.

1. See `backend/README.md` for setup on the chosen platform.
2. Set the AI provider API key as an **environment secret** on the platform. Never commit it.
3. Point the app at the backend URL through an untracked environment file.

## Privacy

- Pantry data is stored under your Google account in Firebase (Firestore), protected by per-user access rules so each person can reach only their own items. The app needs an internet connection for now; loading it offline is planned with the PWA upgrade.
- If receipt scanning is added, photos are sent to the backend **only when you tap "Scan receipt"**. They are processed to extract items and are not stored.
- Full policy: [docs/privacy-policy.md](docs/privacy-policy.md)
## How this was built

This app is my final project ("The Moonshot") for **TCSS 490: Generative AI and Software Development** at the University of Washington Tacoma, Autumn 2026. It was built with **Claude Code** as an AI coding agent, and I directed the work through a planned, logged workflow:

- [CLAUDE.md](CLAUDE.md): standing instructions for the agent (project rules, decisions, security)
- [PLAN.md](PLAN.md): phased plan with checkboxes
- [LOG.md](LOG.md): session-by-session log of decisions, agent notes, and tester feedback

## Roadmap

Once the MVP (sign-in, pantry, Use it soon) is deployed, the next features are meal suggestions (if not already done), the weekly plan, the shopping list, and cost tracking. After that: AI receipt scanning and PWA support (install and offline loading). Further out: a native Android app, a shared pantry for roommates, a potluck/group meal planner, barcode scanning, a larger recipe library, and push reminders. See [PLAN.md](PLAN.md).

## License

_TBD._ Choose one before making the repo public (for example, MIT or Apache 2.0).
