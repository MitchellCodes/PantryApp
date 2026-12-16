# CLAUDE.md

Standing instructions for Claude Code in this repository. Read this file, then `PLAN.md`, then the latest entries in `LOG.md` before starting any task.

## Project

**Name:** Pantry

A budget kitchen web app that works in the browser on any phone or computer (installable PWA support is a stretch goal). One sentence: *know what's in your kitchen, use it before it goes bad, and eat well on a budget with the equipment you actually have.*

Target users: students and anyone cooking on a tight budget, often with limited kitchen equipment (dorm, shared apartment).

Core features, in priority order:
1. **Pantry** â€” items with quantity, unit, location (fridge/freezer/pantry), and expiry date.
2. **Use it soon** â€” list of items expiring within N days (shown on app open; optional web push reminders later).
3. **Meal suggestions** â€” recipes ranked by how much of the pantry they use (expiring items weighted higher), filtered by the user's equipment.
4. **Weekly plan + shopping list** â€” one-trip meal-prep plan; shopping list of only what's missing.
5. **Costs** â€” cost per meal, weekly budget.
6. **AI receipt scan** â€” photo of a receipt â†’ proposed pantry items for the user to confirm.

**MVP scope (decided 2026-11-28):** Google sign-in, a cloud-stored pantry, and the Use it soon list; meal suggestions only if time allows before the Dec 6 freeze. Deploy first, then add features. The weekly plan, shopping list, costs, and receipt scan come after the MVP is deployed. The only public page in scope is a simple landing page (the signed-out home route); public recipe or guide pages for search engines are out of scope and would be the trigger to reconsider Next.js.

Stretch goals (only after the web app is live and stable): PWA support (installable, offline loading), then a native Android app. Do not start either unprompted.

This is a five-week course project (TCSS 490 Artifact 5) and a portfolio piece. A live, working, well-documented deployment matters more than feature count.

## Current status (as of 2026-12-13)

- Planning and stack decisions are done except the AI backend platform and PWA tooling (both can wait). The Vite + React + TypeScript project is scaffolded and merged (Setup step 1); the template demo page has since been replaced by the app shell (see below). ESLint and Prettier are configured and merged (Setup step 2); TypeScript is pinned to 6.0.x because `typescript-eslint` does not yet support 7. Vitest and React Testing Library are set up and merged with one placeholder test (Setup step 3). A GitHub Actions workflow (`.github/workflows/ci.yml`, job `ci`) runs typecheck, lint, format check, tests and build and has passed on its first run (Setup step 4, merged). The repo is public. Branch protection is on: a ruleset named `main ci` is active on the default branch, requiring a pull request (0 approvals) and the `ci` check, blocking force pushes and deletion, with no bypass (Setup step 6; set in GitHub settings, not in the repo). The app is live on Vercel at https://pantry-app-one-rouge.vercel.app/ (Setup step 5), auto-deploying from `main`; it loads and works on a phone. The project layout and app shell are merged (`react-router` tabs for Pantry, Use Soon and Settings, a `useAppNavigate()` hook, a `vercel.json` rewrite so deep links work). The Firebase project exists (Google sign-in enabled, authorized domains added, Firestore in production mode). The Accounts work is merged and live (PR #14): Firebase config module and `.env.example`, `AuthService` interface with Firebase and fake implementations, `AuthProvider`/`useAuth()`, a signed-out landing page, signed-in tabs with sign-out in Settings, `firestore.rules`, and `docs/privacy-policy.md`. Verified by the developer: real Google sign-in and sign-out locally and on the live site (the six `VITE_FIREBASE_*` variables are set in Vercel), and `firestore.rules` published and tested in the Firebase console. The Firebase browser API key is restricted to website referrers (live site, Firebase domains, `localhost:5173`) in Google Cloud Console; a new dev port or deployment address must be added there to sign in.
- The Pantry slice is merged (PR #17): `PantryItem` type, `PantryRepository` with in-memory and Firestore implementations (`users/{uid}/pantryItems/{id}`), `PantryProvider`/`usePantry()`, the list screen grouped by location, `domain/validatePantryItem`, and an inline add-item form. Verified by the developer locally against the real Firebase project (add, persist after reload, live update across tabs) and on the live site on desktop and mobile. Not done: `firestore.rules` field checks, a persistent offline cache, `shelf_life.json`.
- The Use Soon screen is merged (PRs #19 and #20): `domain/expiry.ts` (`daysUntilExpiry`, `itemsExpiringSoon`, tested first), the `UseSoonList` component and `UseSoonScreen`. It lists items that are expired or expire within a fixed 7-day window (there is no setting for the window) in the sections Expired, Today, Tomorrow and Within 7 days, each sorted by days left, with an expiry label on every row and colour-coded warnings (`data-status`). `todayIso()` now lives in `features/pantry/todayIso.ts` and is shared with the add-item form. Verified by the developer on desktop; not checked on a real phone or the live site yet.
- The light/dark theme toggle is merged (PR #21): a button in Settings flips between light and dark, the choice is saved in the browser's `localStorage` (per device, behind a `ThemeStore` interface), and a first visit follows the system theme. `ThemeProvider` writes `data-theme` on `<html>`; `index.css`, `auth.css` and `use-soon.css` respond to it. Not verified on the live site yet.
- Edit and delete for pantry items is merged (PR #23) and verified by the developer on the live site.
- Account deletion is merged (PR #26): Settings has "Delete my account and data" with a confirmation step. It re-authenticates with Google, deletes the Firestore pantry items in batches, then deletes the Firebase user (never the Google account), via `AuthService.reauthenticateWithGoogle()`/`deleteAccount()`, `PantryRepository.removeAll()` and the `useDeleteAccount()` hook. The privacy policy describes it. Verified by the developer locally against the real Firebase project with a throwaway account; not checked on the live site yet.
- Meal suggestions and "I cooked this" are built on branch `meals/recipe-schema` (PR open) and verified by the developer locally. A Meals tab sits between Use Soon and Settings: a collapsible equipment checklist (saved per browser), 61 bundled recipes ranked by `suggestRecipes` (coverage plus a bonus for expiring food, expired items ignored), cards that open one at a time to show steps, and "I cooked this" with an untick preview that saves through `update`/`remove` via `planCookedMeal` and `applyCookedChanges`. Known issue (in `PLAN.md`): a retry after a partly failed save can reduce an item twice. Not checked on the live site or a real phone yet.
- The Artifact 5 demo video is built on branch `demo/video` (2026-12-16): `npm run demo` records a scripted Playwright walkthrough of the app (fake sign-in, in-memory pantry) and ffmpeg writes `demo/pantry-demo.mp4` (106 s). Still to do by the developer: link it from the portfolio card and submit on Canvas (due Dec 16, 11:59 PM).
- Next (decided 2026-12-13): the Use Soon screen, theme toggle and edit/delete are verified by the developer on the live site; the in-app feedback link is cut. Account deletion and meal suggestions are built (see above); next are `firestore.rules` field checks, a persistent offline cache and `shelf_life.json`, then email reminders and the weekly plan. The 1–2 minute demo video is due on the 16th. One step at a time, with the developer verifying each step before the next. The Dec 6 freeze and the Dec 4 target have passed; the artifact is due Dec 13. On Windows PowerShell use `npm.cmd` if script execution is disabled.
- Dates (scaffolding finished Dec 2 and the Vercel "hello world" went live Dec 3, both after their Nov 30 and Dec 1 targets; the Dec 4 target was missed: sign-in went live Dec 5, the cloud pantry was merged by Dec 13 in PR #17 and Use it soon on Dec 13 in PR #20): scaffolding (project, ESLint/Prettier, Vitest, CI) done by Nov 30, before Dec 1; "hello world" live on Vercel by Dec 1; sign-in, cloud pantry, and Use it soon live by Dec 4; feature freeze Dec 6; show and tell Dec 7; artifact due Dec 13. The original Nov 24 target (stack decided, scaffolded, live) was missed and `PLAN.md` still lists it as written.

## Stack

### Confirmed

- **Delivery:** web app hosted online, usable in the browser on any device. PWA support (manifest + service worker for install and offline loading) and a native Android app are stretch goals only.
- **Persistence model:** per-user cloud storage with Google sign-in (Firebase Authentication + Firestore, using Firestore's offline cache); no guest mode in the MVP (decided 2026-11-28, replacing the earlier local-first/no-accounts plan)
- **AI backend:** small serverless function in `/backend` that holds the API key (see Security); platform not yet chosen
- **Language:** TypeScript with `strict` mode on (decided 2026-11-22)
- **UI framework:** React with function components and hooks (decided 2026-11-22; chosen for the largest job market and ecosystem)
- **Build tool:** Vite (decided 2026-11-22; best fit for a client-side single-page app). A later move to Next.js is possible if server-side features or public, searchable pages are added; the framework-isolation rules in Conventions exist to keep that move cheap.
- **Auth and database:** Firebase (Authentication with Google sign-in + Firestore), behind repository interfaces (decided 2026-11-28). Dexie is not used. Vercel stays the host; Firebase Hosting is not used.
- **CI/CD:** Vercel git deploys (production from `main`, previews per PR) plus GitHub Actions checks (type check, lint, tests), with branch protection on `main` requiring the checks (decided 2026-11-28)
- **Testing:** Vitest + React Testing Library (decided 2026-11-28)
- **Linting/formatting:** ESLint + Prettier (decided 2026-11-28)
- **Hosting:** Vercel, static Vite build with preview deploys per PR (decided 2026-11-28; free tier is for non-commercial use)
- **Routing:** React Router in plain single-page mode (not framework/SSR mode), wrapped behind a `useAppNavigate()`-style helper so feature code doesn't import it (decided 2026-11-28). The app is a single-page app, not server-rendered.
- **Developer background:** Java â€” prefer clear, explicit, typed code over clever idioms, and explain unfamiliar concepts briefly when introducing them

### Not yet decided

Nothing below is chosen. Do not install, scaffold, or write code that depends on any of these until the developer picks one. When a decision comes up, present 2â€“3 options with trade-offs and a recommendation, then wait. Record each decision in `LOG.md` and move it up to Confirmed.

- **AI backend platform:** Vercel Functions (candidate, same host as the app) vs. Cloudflare Workers, Firebase Functions, Supabase Edge Functions
- **PWA tooling (stretch goal, decide when started):** `vite-plugin-pwa` (candidate) vs. hand-written service worker, Workbox

Do not add any library without asking first. When you suggest one, say why and what the alternative is.

## Project layout

*Folders are created when first needed; those marked "planned" do not exist yet.*

```
src/
  features/      # One folder per feature, each with its screen and strings.ts
    pantry/      #   exists: list screen, add-item form, PantryProvider, usePantry, strings
    use-soon/    #   exists: UseSoonScreen, UseSoonList, strings, styles
    settings/    #   exists (placeholder screen plus theme toggle, account, sign-out and delete account)
    theme/       #   exists: ThemeProvider, ThemeContext, useTheme (sets data-theme on <html>)
    auth/        #   exists: AuthProvider, useAuth, LandingPage, LoadingScreen, strings
    meals/       #   exists: MealsScreen, RecipeCard, EquipmentPicker, CookedPreview, EquipmentProvider, RecipeProvider, applyCookedChanges, strings, styles
                 #   planned: plan
  routing/       # Router shell: paths.ts, useAppNavigate.ts, AppShell (tab bar)
  components/    # planned: shared UI components
  config/        # firebaseConfig.ts: the only reader of import.meta.env (besides the entry shell)
  data/          # exists: auth/ (AuthService, Firebase and fake implementations). pantry/ (PantryRepository, Firestore and in-memory implementations). theme/ (ThemeStore, localStorage implementation). equipment/ (EquipmentStore, localStorage implementation). recipes/ (recipes.json, RecipeSource, bundled implementation)
  domain/        # exists: PantryItem types, validatePantryItem, expiry (days until expiry, items expiring soon), Recipe types, validateRecipeBook, matchIngredients, suggestRecipes, planCookedMeal. planned: pure TypeScript logic (plan generation, cost math); no React or browser imports
  api/           # planned: client for the AI backend
  App.tsx        # Route table (router import allowed)
  main.tsx       # Entry point, BrowserRouter (router import allowed)
public/
  favicon.svg
  # The bundled recipes live in src/data/recipes/recipes.json (imported at build time), not here
  shelf_life.json   # planned: default shelf-life days by item category
  icons/            # planned: manifest.webmanifest is added with the PWA stretch goal
vercel.json         # Deployment config: rewrites all paths to index.html for the single-page app
firestore.rules     # Firestore security rules; pasted into the Firebase console (not deployed from the repo)
.env.example        # Names of the VITE_FIREBASE_* settings (real values go in .env.local and Vercel)
backend/            # planned: serverless function for AI calls
docs/               # privacy-policy.md exists; planned: screenshots
```

Router imports are allowed only in `main.tsx`, `App.tsx` and `src/routing/`; feature code navigates through `useAppNavigate()`.

Keep business logic in `domain/` so it can be unit-tested without a browser.

## Commands

Scripts are defined in `package.json`. On Windows PowerShell, use `npm.cmd` if script execution is disabled.

- Dev server: `npm run dev`
- Production build: `npm run build`
- Unit tests: `npm test`
- Lint: `npm run lint`
- Type check: `npm run typecheck`
- Format check (what CI runs): `npm run format:check`; rewrite files: `npm run format`
- Tests in watch mode: `npm run test:watch`

Run tests, lint, and type check before saying a task is done. If something can't be verified (for example, needs a real phone or a deployed environment), say so explicitly.

## Conventions

- One feature per branch; small, focused commits with messages like `pantry: add expiry date picker`.
- Every `domain/` function gets unit tests. Recipe matching and cost math must be tested with edge cases (empty pantry, unit mismatches, zero-cost items).
- React: presentational components take props and callbacks; data access and state live in hooks/repositories, not inline in components.
- User-facing strings are kept together per feature (or in a strings module), not scattered through JSX.
- **Storage must be swappable.** UI and `domain/` never call Firebase or the database directly. All reads and writes go through repository interfaces defined in `data/` (e.g. `PantryRepository`), with Firestore as the first implementation. Repository methods should be async and return plain data objects, so the backend can be replaced later and tests can use an in-memory fake. Don't leak Firebase or Firestore types out of `data/`. The same rule applies to auth: expose the signed-in user through a small interface, not Firebase's types.
- **Keep framework-specific code in a thin shell.** Imports from the router, `import.meta.env`, and other Vite-specific APIs live only in the routing, entry, and config files (e.g. `main.tsx`, `App.tsx`, a `config` module). Feature components, hooks, `data/`, and `domain/` must not import them directly, so the app could move to another React setup such as Next.js by rewriting only that shell.
- **Wrap framework APIs behind small helpers.** For example, a `useAppNavigate()` hook instead of calling the router everywhere, and one `config` module that reads environment settings. Components receive navigation and config through these helpers or props.
- **No browser-only work at module load.** Don't touch `window`, `localStorage`, or IndexedDB when a file is imported; do it inside effects, event handlers, or functions called at runtime. This keeps code safe if it ever runs on a server.
- Data model changes must stay compatible with existing Firestore documents (add optional fields, migrate old documents; never delete or reset user data once real users have the app).
- Dates: store as ISO `YYYY-MM-DD` strings (date-only, no time zones); parse and compare in `domain/`.
- Units: normalize quantities into a small fixed set (g, ml, count) in `domain/` before comparing.
- Mobile first: design for a phone-width screen, then scale up. Check keyboard and screen-reader basics.

## Security and privacy

- **Never put an API key, token, or secret in the frontend, in source, or in committed config.** The app talks only to our backend; the backend holds the key as an environment secret.
- `.env*` files and `.dev.vars` stay in `.gitignore`.
- Firestore security rules must restrict each user to their own documents; rules ship with the feature that needs them and are never left open ("test mode") on the deployed project.
- Firebase web config values are public identifiers, not secrets, but keep them in environment variables. Admin credentials and service-account keys never go in the frontend or the repo.
- The privacy policy in `docs/privacy-policy.md` must describe the Google account information and pantry data we store.
- Receipt images are sent to the backend only when the user taps "Scan receipt"; do not log image contents or store them server-side. Keep the privacy policy in `docs/privacy-policy.md` accurate whenever data handling changes.
- The backend must validate input size/type, restrict allowed origins (CORS), and rate-limit requests.
- Treat text extracted from receipts or returned by the AI model as untrusted data: validate and show it to the user for confirmation before writing to the pantry. Never render it as raw HTML.

## Working style

- **Do not build or scaffold anything unless the developer asks.** Reading and summarizing are fine without asking. Ask again before starting scaffolding or a new phase.
- **Work on a branch, never directly on `main`.** Commit and push the branch; the developer opens and merges the PR. Work that depends on a change waits until the developer confirms the merge, then sync local `main` before continuing.
- **Implement one class/module/file at a time** and stop so the developer can verify the output before moving to the next.
- Before writing code for a non-trivial task, briefly state the plan and which files you'll touch.
- Prefer finishing one vertical slice (data â†’ domain â†’ UI â†’ test) over scaffolding many half-built features, but still one file at a time within the slice.
- If a task in `PLAN.md` turns out to be bigger than expected, stop and propose how to split it.
- Ask before: adding dependencies, changing the database schema, changing architecture, or deleting files.
- **Test integrity.** Never change, weaken, skip, or delete an existing test to make it pass, and never edit CI, lint, format, or test configuration (`.github/`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `tsconfig*.json`, `src/setupTests.ts`) to get a check to pass. If a test fails, fix the code; if the test itself looks wrong, stop and explain why before touching it. When a change legitimately needs a test or config edit, say so up front and list each such file in the PR description so the developer can review it. For `domain/` logic, write the tests first and wait for the developer to approve them before writing the implementation. CI prints a notice when a PR touches these files; that is a visibility aid, not a lock, and the developer's review of the diff is the real check.
- At the end of each session, append an entry to `LOG.md` (see the template there) and check off completed items in `PLAN.md`, and refresh the Current status section above.

## Release context

- Distribution: a public web deployment on Vercel with a live URL, auto-deployed from `main` via CI. No app store and no tester minimums.
- Anyone with the link and a Google account can use the app (sign-in is required). Tester recruitment, tester feedback and the in-app "Send feedback" link were cut on 2026-12-13; issues, if any, go through GitHub issues.
- Keep `main` deployable at all times; use branch preview deploys to check changes before merging.
- Cost: the MVP runs on free tiers (Vercel Hobby for non-commercial use, the Firebase Spark plan, GitHub). Stay on those plans. The AI model API for receipt scan is the only planned paid piece and needs a spending cap. Free-tier limits change, so recheck them when each service is set up.
- Android app (stretch): only after the web app is stable. A native build or a PWA wrapper (e.g. Trusted Web Activity) would be decided then and recorded in `LOG.md`.
