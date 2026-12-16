# PLAN.md

Plan for Pantry, a web app hosted on Vercel (PWA support is a stretch goal). Check items off as they're done. If dates slip, move tasks, don't delete them, and note why in `LOG.md`.

Technology choices are listed as **decisions**. Each decision gets 2–3 options from Claude with a recommendation; the developer picks; it's recorded in `LOG.md` and `CLAUDE.md`. All decisions are made except the AI backend platform and PWA tooling (see "Not yet decided" in `CLAUDE.md`).

## Key dates

| Date | Milestone |
|---|---|
| Sun Nov 22 | Switched from Android/Play Store to a PWA; plan rewritten |
| **Tue Nov 24** | **Stack decided, project scaffolded, "hello world" live at a public URL with CI/CD** |
| Thu Nov 26 | Thanksgiving — plan for a light day |
| Sun Nov 29 | Phase 0 stack decisions complete (all but AI backend platform and PWA tooling) |
| **Mon Nov 30** | **Scaffolding done before Dec 1: project, ESLint/Prettier, Vitest, and CI set up** |
| **Tue Dec 1** | **"Hello world" live on Vercel; branch protection on `main`** |
| **Fri Dec 4** | **Google sign-in, cloud pantry, and Use soon live; link sent to testers (original target Nov 29 slipped)** |
| **Sun Dec 6** | **Feature freeze: meal suggestions only if time allows; tester feedback incorporated** |
| **Mon Dec 7** | **Final show and tell in class** |
| **Sun Dec 13, 11:59 PM** | **Artifact due** — portfolio card filled in, link submitted on Canvas |

Also submit the portfolio link with an updated Artifact 5 card at the end of each course week.

## Definition of done (for the course)

- [ ] Genuine five-week attempt with a repo that has a log of plans and changes (`PLAN.md`, `LOG.md`, commit history)
- [ ] App live at a public URL, auto-deployed from `main`, working on phone and desktop
- ~~Real testers have used it and their feedback is logged~~ — cut on 2026-12-13: no tester feedback is expected
- [ ] Portfolio card: title, live link, repo link, short reflection

---

## Phase 0 — Decisions and setup (Nov 22–Dec 1)

**Housekeeping**
- [x] Review and approve the rewritten `CLAUDE.md`, `PLAN.md`, `README.md`, `LOG.md`
- [x] Fix `README.md` (no "closed testing" claim; correct clone path)

**Decisions** (one at a time; options + recommendation, then record in `LOG.md`)
- [x] Language: TypeScript (strict)
- [x] UI framework: React
- [x] Build tool: Vite
- [x] Auth and database: Firebase (Google sign-in + Firestore); Dexie dropped
- [x] PWA tooling: deferred to stretch (vite-plugin-pwa is the candidate)
- [x] Testing and linting: Vitest + React Testing Library, ESLint + Prettier
- [x] Routing: React Router (single-page mode)
- [x] Hosting and CI/CD: Vercel deploys + GitHub Actions checks
- [ ] AI backend platform (can wait until the AI phase)

**Setup** (one step at a time; stop after each so it can be verified; work on a branch and wait for the PR to be merged). Target: scaffolding through CI done by Nov 30, before Dec 1; Vercel deploy and branch protection by Dec 1.
- [x] Create the Vite + React + TypeScript project at the repo root; add `.gitignore` (Node template + `.env*`, `.dev.vars`)
- [x] Add ESLint and Prettier (confirm each package before installing)
- [x] Add Vitest and React Testing Library with one trivial passing test
- [x] CI: GitHub Actions workflow running type check, lint, and tests on every push and PR
- [x] Connect the repo to Vercel; deploy a "hello world" page and confirm it loads on a phone
- [x] Branch protection on `main` requiring the CI checks
- [x] Decide whether the repo is public (it is public, which simplifies branch protection and Actions limits on the free plan)
- [x] Set up the project layout from `CLAUDE.md` and the app shell (React Router tabs: Pantry, Use Soon, Settings; Meals added if Phase 2 happens)
- [x] Create the Firebase project (free Spark plan); enable Google sign-in; add authorized domains (localhost and the Vercel URL)
- ~~Recruit testers (aim for 5–10 people with Google accounts, any device)~~ — cut on 2026-12-13

## Phase 1 — Accounts, Pantry, and Use it soon (Dec 1–4)

**Accounts**
- [x] Google sign-in and sign-out (Firebase Authentication), exposed through a small auth interface
- [x] Auth-aware app shell: signed-out landing page, signed-in tabs
- [x] Landing page (the signed-out home route): what Pantry is, key features, "Sign in with Google" button, links to the privacy policy and repo; static content with no data loading
- [x] Firestore security rules: each user can read and write only their own data (`firestore.rules`; published by pasting into the Firebase console)

**Pantry**
- [x] `PantryItem` type: id, name, category, quantity, unit, location, expiryDate, addedDate
- [x] Repository interface (storage-agnostic, async, plain data objects) + Firestore implementation with live queries, plus an in-memory fake for tests
- [x] Pantry list screen grouped by location
- [x] Add-item form with date picker and input validation (name, quantity > 0, unit, location, ISO dates)
- [x] Edit item, and delete (no undo; delete asks for confirmation)
- [ ] `shelf_life.json` + default expiry suggestion when a category is picked

**Settings**
- [x] Light/dark theme toggle in Settings, saved per device in the browser (first visit follows the system theme)

**Use it soon**
- [x] `domain/` function: items expiring within N days — **with unit tests** (`daysUntilExpiry`, `itemsExpiringSoon`; PR #19)
- [x] Use Soon screen sorted by expiry: sections Expired, Today, Tomorrow and Within 7 days, each sorted by days left, with colour-coded warnings (PR #20)
- ~~Setting for N (default 3)~~ — cut on 2026-12-13: the window is fixed at 7 days (`USE_SOON_WINDOW_DAYS`); the list component still takes a `days` prop, so a setting can be added later
- [ ] Stretch: optional web push reminder (limited on iPhone; in-app list is the baseline)

**Ship**
- [x] Privacy policy in `docs/privacy-policy.md` (covers Google account info and stored pantry data), linked from the app
- ~~In-app "Send feedback" link (email or form)~~ — cut on 2026-12-13: no tester feedback is expected; the README points to GitHub issues instead
- ~~Send the live link to testers; note first feedback in `LOG.md`~~ — cut on 2026-12-13

## Phase 2 — Meal suggestions (decided 2026-12-13; the Dec 6 freeze has passed)

Decisions: recipes are bundled (61 generic, original budget recipes; the file is `src/data/recipes/recipes.json`, imported at build time), not searched or AI-generated; the recipe source sits behind a small interface so an API or AI source can replace it later. No cost field yet (it comes with the Costs feature). Equipment is a set of checkboxes on the Meals screen that filter recipes, not a Settings page. "I cooked this" is pulled into this phase from the after-MVP list.

**Meal suggestions**
- [x] Define the recipe types (`src/domain/Recipe.ts`): ingredients with aliases and a staple flag, recipes with servings, ingredient amounts, equipment and steps
- [x] `domain/` validator for the recipe file (unknown ingredient ids, bad amounts, duplicate ids, unknown equipment) — **with unit tests**
- [x] `recipes.json`: 61 generic budget recipes plus the ingredient list; equipment tagged honestly; reviewed by the developer
- [x] `RecipeSource` interface with a bundled implementation
- [x] `domain/` ingredient matcher: pantry item names to ingredient ids (normalized names plus aliases) — **with unit tests**
- [x] `domain/` recipe scorer: share of non-staple ingredients on hand, a bonus for expiring items (sooner counts more), recipes needing unchecked equipment excluded — **with unit tests**
- [x] Meals screen: ranked list showing "you have X of Y ingredients" and which expiring items it uses, with "I have:" equipment checkboxes (default all checked; the checked boxes are saved in the browser's local storage, per device, behind a small store interface like the theme's)
- [x] Recipe detail: each card opens in place to show ingredients, equipment and steps (one card open at a time)

**Mark as cooked** (moved here from after the MVP)
- [x] `domain/` function that turns a recipe and the pantry into a list of changes (reduce an item, or remove it when used up): soonest-expiring item first, staples skipped, unit mismatches left alone and reported — **with unit tests**
- [x] "I cooked this" on the recipe card: preview of every change, the user can untick lines, then confirm; applied through the existing `update` and `remove`
- [ ] **To revisit:** saving is one item at a time (no batch call), so a partly failed save leaves the pantry half-updated. After a failure the user can press "I cooked this" again; the new preview plans from the pantry as it is, with a warning that some changes were already saved. If the user confirms every line, an item that did save (for example the rice) is reduced a second time. A safer design: remember which changes failed and offer only those as a retry. Decided 2026-12-13 to ship the warning and look at this later.

**Polish**
- [ ] Add real screenshots to the landing page once the UI exists
- [ ] Empty states for every screen; first-run onboarding (pick equipment, add a few items)
- [ ] Check layout on phone and desktop; basic accessibility pass
- ~~Incorporate tester feedback; log it in `LOG.md`~~ — cut on 2026-12-13
- [ ] **Dec 6:** feature freeze

## After the MVP is deployed

**Account deletion** (done 2026-12-13, branch `account-deletion`)
- [x] `AuthService.reauthenticateWithGoogle()` and `deleteAccount()` (always re-authenticates with the Google popup first, then deletes the Firebase user)
- [x] `PantryRepository.removeAll()`: lists and deletes the user's documents under `users/{uid}/pantryItems` in batches of 500, before the account is deleted
- [x] `useDeleteAccount()` hook runs the three steps in order and reports idle, working, cancelled, done or failed (with the failing step); tests written first
- [x] Settings: "Delete my account and data" with a confirmation step and a message for each outcome; tests with the fakes
- [x] Updated `docs/privacy-policy.md` to describe the live feature and dropped the interim GitHub issue wording
- [ ] Developer verifies against real Firebase on the live site (throwaway Google account)

**Email reminders** (added 2026-12-13)
- [ ] Email users when items are about to go bad, with a prompt to check back in the app (reuses `itemsExpiringSoon` from `domain/`)
- [ ] Needs a scheduled backend job and an email-sending service, so it depends on the backend platform decision; decide that and the email service (options and recommendation first) before building
- [ ] Opt-in setting in Settings (default off), an unsubscribe link in every email, and a privacy policy update (the email address is already stored from Google sign-in, but now it is used for sending)

**Plan and shopping**
- [ ] `domain/` plan builder suggesting a set of meals that maximizes ingredient overlap — **with unit tests**
- [ ] Shopping list: aggregate missing ingredients, normalize units, check off while shopping

**Costs**
- [ ] Per-item price entry; cost per serving and weekly total (**unit tests** for edge cases)
- [ ] Weekly budget setting + warning when the plan exceeds it

## AI receipt scan (after the MVP)

- [ ] Choose backend platform; record in `LOG.md`
- [ ] Backend endpoint: accepts an image, calls the AI model with the key from an environment secret, returns structured JSON (name, quantity, unit, category, price)
- [ ] Input validation (size/type limits), CORS restricted to the app's origin, basic rate limiting
- [ ] Never log or store images
- [ ] "Scan receipt" flow: photo picker/camera → loading state → review screen where the user edits/confirms each item → add to pantry with default expiry dates
- [ ] Handle errors gracefully (offline, timeout, unreadable receipt)
- [ ] Update privacy policy for receipt uploads

## Demo and wrap-up (Dec 7–13)

- [ ] Demo script (3–5 min): problem → live demo (sign in, add item, use-soon, suggestions if built) → how I directed the agent → what I learned
- [x] Record a short backup demo video in case of live-demo problems (`demo/pantry-demo.mp4`, made by `npm run demo`; 2026-12-16, branch `demo/video`)
- [x] Clean up README: what it is, live link, how to build, architecture summary (screenshots still to add)
- [ ] Fill in portfolio card and submit on Canvas

## Stretch goals (after the core is solid)

- PWA support (best first stretch item): web manifest + service worker so the app is installable and loads offline; decide tooling when started
- Native Android app (or a PWA wrapper such as a Trusted Web Activity); would reintroduce Play Console and its tester requirements
- "Money saved" stat: value of expiring items that got used
- AI fuzzy matching of free-text pantry items to recipe ingredients
- Shared pantry for roommates (builds on accounts; needs sharing rules in Firestore)
- Potluck/group meal coordinator
- Barcode scanning for adding items
- Larger recipe set from a free recipe API
- Web push "use it soon" reminders

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Accounts and cloud storage in the MVP leave little build time before Dec 7 | Deploy first; Firebase provides auth and offline sync out of the box; meals only if time allows; plan, shopping, and costs come after the MVP |
| Learning a new language/framework (Java background) | Have the agent explain new concepts; keep logic in plain `domain/` modules that feel like Java |
| Web notifications unreliable, especially on iPhone | In-app "use soon" list is the baseline; push is a stretch |
| Firebase or Google sign-in setup problems (consent screen, authorized domains, security rules) | Set up the Firebase project at the start of Phase 1; test sign-in on the deployed URL early |
| Recipe data takes too long to write | Start with 30 recipes; have the agent draft entries, then review and fix them yourself |
| AI receipt parsing is unreliable | Always show a review/edit screen; manual entry remains the main path |
| Scope creep | Anything outside Phases 0–2 waits until the MVP is deployed; the after-MVP list and stretch goals are not started early |
| Free-tier limits or terms change (Vercel Hobby is non-commercial; Firebase Spark has daily quotas) | Recheck limits when each service is set up; stay on free plans; cap spending on the AI API if receipt scan is built |
