# LOG.md

A running log of plans, decisions, and changes. Add a new entry at the **top** at the end of every work session (Claude Code appends one when asked, per `CLAUDE.md`). Check the course's "Keep a log" guidance and adjust this format if it asks for anything extra.

## Entry template

```
## YYYY-MM-DD — <short session title>

**Goal:** what this session set out to do (link the PLAN.md item)
**Done:**
- ...
**Decisions:** choices made and why (libraries, architecture, scope cuts)
**Agent notes:** what worked or didn't when directing Claude Code (prompts, corrections, surprises)
**Tester feedback:** (if any)
**Next:** the first thing to do next session
**Blockers:** (if any)
```

---

## 2026-12-16 — Demo video (Artifact 5)

**Goal:** The 60–120 second demo video of the moonshot, made by a script in `demo/` (branch `demo/video`; due Dec 16, 11:59 PM).
**Done:**
- `demo/make-demo.mjs` (`npm run demo`): starts a demo build of the app with Vite, drives it with Playwright while recording, then converts to `demo/pantry-demo.mp4` with ffmpeg and checks the length with ffprobe (fails outside 60–120 s). Result: 106 seconds.
- `demo/main.tsx`: the real app wired to `FakeAuthService` and a seeded `InMemoryPantryRepository` (no Google account or Firebase needed); `demo/host.html`: a stage with the app in a phone frame and large captions beside it; `demo/vite.config.ts`: separate Vite config so the app's own config and entry are untouched
- Walkthrough: landing and sign-in, pantry list, add an item, Use Soon, Meals with equipment filtering, a recipe's steps, "I cooked this" preview and confirm, the pantry afterwards, dark mode, closing card
**Decisions:** Playwright (dev dependency) plus ffmpeg (installed with winget, not an npm package). Fake auth instead of a real sign-in so the script runs unattended and never handles credentials. Captions are drawn in the page so they are burned into the recording; ffmpeg only converts and trims. `demo/out/` (scratch recordings) is git-ignored; the finished `.mp4` is committed. Files that are not app code but were touched: `.gitignore`, `package.json`, `package-lock.json` (no CI, lint, format or test config changed).
**Agent notes:** The first layout was a phone-width app on a 1280x720 page, with captions covering the Save button and the fixed tab bar intercepting clicks. Putting the app in an iframe phone frame with the captions beside it, and scrolling elements to the centre before clicking, fixed both.
**Next:** Link the video from the Artifact 5 portfolio card and submit the portfolio link on the Canvas demo video assignment.
**Blockers:** None. Not done: narration (captions only).

---

## 2026-12-13 — Meal suggestions and "I cooked this"

**Goal:** Meal suggestions that favour expiring ingredients, filtered by equipment, plus marking a recipe as cooked (`PLAN.md` Phase 2; branch `meals/recipe-schema`).
**Done:**
- Domain: recipe types, `validateRecipeBook`, `matchIngredients` (pantry names to ingredient ids), `suggestRecipes` (coverage plus a 0.25 bonus for expiring ingredients, equipment filter, expired items ignored), `planCookedMeal` (soonest-expiring item first, staples skipped, unit mismatches reported)
- Data: `src/data/recipes/recipes.json` (53 ingredients, 61 recipes, all eight kinds of equipment covered), `RecipeSource` with a validating bundled implementation, `EquipmentStore` with a localStorage version
- UI: a Meals tab between Use Soon and Settings; a collapsible "My equipment" checklist (open on a first visit, saved per browser); ranked recipe cards with "You have X of Y", what is missing and what expiring food it uses up; Show more (10 at a time); cards open on a click, one at a time, to show ingredients, equipment and steps; "I cooked this" with a preview where lines can be unticked, then Confirm saves through the existing `update`/`remove` and closes the card, with the result shown above the list
- About 250 new tests; the `domain/` tests were written first and approved before each implementation
**Decisions:** Bundled recipes instead of search or AI (the source is an interface, so one can replace it). No cost field yet. Equipment is checkboxes on the Meals screen, not a Settings page. The expiring bonus is deliberately large enough that three expiring ingredients can outrank a slightly more complete recipe. Expired food is ignored by suggestions and by "I cooked this". "Not enough" still uses up everything there was and reports the shortfall. Toast needs a toaster, so a `toaster` equipment kind exists and "toast" is not a bread alias.
**Known issue to revisit:** saving is one item at a time, so a partly failed save leaves the pantry half-updated. A retry plans from the pantry as it is, with a warning, but confirming every line would reduce an item that did save a second time. A safer design is to remember the failed changes and offer only those. Also in `PLAN.md`.
**Agent notes:** Test and config files touched: `src/features/meals/RecipeCard.test.tsx` (render helper only, because the card became controlled), `src/App.meals-tab.test.tsx` (providers added to its render), and `src/features/meals/MealsScreen.cooked.test.tsx` (two ambiguous selectors fixed after approval: a `/Rice/` pattern also matched "Rice cooker", and `getByRole('listitem')` matched nested items). No CI, lint or config files changed. An early test comment overstated a threshold and some wording changed after review. Accidentally ran `git checkout main` mid-session and switched straight back; nothing was lost.
**Tester feedback:** None.
**Next:** Merge, then check Meals on the live site and a phone. Then `firestore.rules` field checks, a persistent offline cache, `shelf_life.json`, the email reminders and the weekly plan. The 1–2 minute demo video is due on the 16th.
**Blockers:** None.

---

## 2026-12-13 — Account deletion

**Goal:** Let a user delete their account and data from Settings (first item after the MVP in `PLAN.md`; branch `account-deletion`).
**Done:**
- `AuthService` gained `reauthenticateWithGoogle()` (true when verified, false when the popup is closed) and `deleteAccount()`, with fake and Firebase implementations
- `PantryRepository.removeAll()` with in-memory and Firestore implementations; Firestore lists every document (even malformed ones) and deletes in batches of 500 via a tested `chunk()` helper
- `useDeleteAccount()` hook: re-authenticate, then delete the data, then delete the account, stopping at the first failure; statuses idle, working, cancelled, done, failed (with the failing step). Both contexts expose the new methods
- Settings: "Delete my account and data" with a confirmation step, disabled buttons while working, and a message per outcome (closed window, wrong account, each failing step). The confirmation is its own component so reopening it starts fresh
- `docs/privacy-policy.md` now describes the live feature and the leftover Google app-access entry; the interim GitHub issue wording is gone
- 34 new tests; written first and approved before each implementation
**Decisions:** Always re-authenticate with the popup instead of reacting to Firebase's recent-login error (one predictable path). Delete the data before the account, because the security rules need a signed-in user. Delete the Firebase user as well as the data, never the Google account. A closed popup is a `cancelled` status with a message, not an error.
**Agent notes:** Test and config files touched: one existing test, `src/features/use-soon/UseSoonScreen.test.tsx`, got one added line (`removeAll`) because its hand-written repository stand-in must match the new interface; no assertion changed. Three tests written earlier on this branch were reworded when the closed-window message was added. No CI, lint or config files changed. A cleanup of the stale `.claude/worktrees` folders briefly emptied the main `node_modules` (restored with `npm ci`); that also fixed the 121 lint errors noted in the previous entry. Two comments claiming a test checked something it could not (a delete call after a cancel, a disabled button) were corrected, and the checks were moved to the hook and component tests.
**Tester feedback:** None.
**Next:** Developer checks account deletion on the live site after merging. Then meal suggestions that favour expiring ingredients (schema first), `firestore.rules` field checks, a persistent offline cache, `shelf_life.json`.
**Blockers:** None.

---

## 2026-12-13 — Edit and delete pantry items

**Goal:** Let the user edit and delete pantry items (Phase 1 in `PLAN.md`; branch `pantry/edit-delete`).
**Done:**
- `AddItemForm` takes an optional `initialItem`: the form starts pre-filled, shows an "Edit item" heading and keeps the item's original `addedDate`. Clearing the expiry date saves `null`. Same validation as adding
- `PantryList` takes optional `onEdit` and `onDelete`; each row gets "Edit X" and "Delete X" buttons. Delete asks "Delete X?" with "Yes, delete X" and "Cancel", and a failed delete shows an error. Without the callbacks the list stays read-only
- `PantryScreen` holds the item being edited and wires the form and list to `update` and `remove`, which already existed in the repository and `usePantry()`. No data-layer, schema or rules change
- 14 new tests in three new files (`AddItemForm.edit.test.tsx`, `PantryList.actions.test.tsx`, `PantryScreen.edit-delete.test.tsx`), written first and approved
**Decisions:** One form for add and edit instead of a second form. Delete uses a confirm step on the row, with no undo. Edit opens inline above the list, with no new route.
**Agent notes:** Test and config files touched: only the three new test files; no existing test or config changed. Files were implemented one at a time (form, list, screen), each checked before the next. `npm run lint` over the whole repo reports 121 `tsconfigRootDir` errors, likely from the stale `.claude/worktrees` folder; not investigated. Not tried in a browser or on a phone.
**Tester feedback:** None yet.
**Next:** Verify edit and delete locally and on the live site. Then the in-app feedback link, `firestore.rules` field checks, a persistent offline cache, `shelf_life.json`.
**Blockers:** None.

---

## 2026-12-13 — Use Soon screen

**Goal:** Build the Use it soon list: the `domain/` function with tests, then the screen (Phase 1 in `PLAN.md`; PRs #19 and #20).
**Done:**
- `src/domain/expiry.ts`: `daysUntilExpiry(expiryDate, today)` (whole calendar days, date-only math in UTC so time zones and daylight saving cannot shift it) and `itemsExpiringSoon(items, today, days)`, which lists items with `daysLeft <= days` (so already-expired items are included), skips items with no expiry date, and sorts by days left, then name, then id. 24 tests, written first and approved (PR #19)
- `UseSoonList` component: sections Expired, Today, Tomorrow and "Within N days"; empty sections are hidden, one overall message ("Nothing is expiring in the next 7 days.") when nothing is listed; Expired and "Within N days" sorted by days left (stable, so ties keep the domain order). Every row has an expiry label ("Expired 3 days ago", "Expires today", "Expires tomorrow", "Expires in 5 days"), and expired, today and tomorrow rows carry a `data-status` that colours them with light and dark palettes. Tests written first and approved (17 at first, since extended)
- `UseSoonScreen`: reads `usePantry()`, handles loading and error like the Pantry screen, and shows the list for a fixed 7-day window; takes an optional `getToday` prop so tests use a fixed date. 8 tests, written first and approved
- Moved `todayIso()` out of `AddItemForm.tsx` into `src/features/pantry/todayIso.ts`, shared by both screens (no behavior change, no test change)
**Decisions:**
- **Expired items are listed**, at the top, because they are the most urgent and people record food that is already off. The window is inclusive ("within 3 days" includes an item expiring in exactly 3 days).
- **Sections instead of one flat list**, so Today and Tomorrow are not mixed with later dates. Rows in "Within N days" are 2 or more days away, so an item never appears in two sections.
- **No days setting.** The first plan stored N in a Firestore user document (default 3, then 7, range 1 to 30). With the artifact due Dec 13 the developer chose a fixed 7-day window instead, which removed the settings repository, the new Firestore document and the Settings control. The three settings test files had been written but never committed, and were deleted. `UseSoonList` still takes a `days` prop, so a setting can be added later.
- Colour is never the only signal: every row has a text label and a section heading.
**Agent notes:** Domain tests were written first with a comment above every test, and the developer approved them before any implementation, as `CLAUDE.md` requires. The developer reshaped the design through review of the tests: the empty message, the section headings and labels, per-row labels and the sort order all changed before the component was written. After the first screen version the developer asked to add the Today and Tomorrow labels back and colour-code them, so `UseSoonList.test.tsx` was edited after its first commit by deliberate requirement changes, not to make code pass; this is listed in the PR description. `npm test` also runs the stale leftover worktree `.claude/worktrees/accounts-auth-892b2b/`, which has 14 failing tests unrelated to this work.
**Tester feedback:** Looked fine on the developer's desktop. Not yet checked on a real phone or on the live site.
**Next:** Check the Use Soon screen and the theme toggle on the live site and a phone. Then edit and delete for pantry items, the in-app feedback link, `firestore.rules` field checks, a persistent offline cache, `shelf_life.json`.
**Blockers:** None.

---

## 2026-12-13 — Light/dark theme toggle in Settings

**Goal:** Let the user switch between light and dark mode from Settings, remembered across visits (new item under Phase 1 in `PLAN.md`; branch `theme/toggle`).
**Done:**
- `src/data/theme/`: `ThemeStore` interface (`load()` returns `'light' | 'dark' | null`, `save(choice)`) and `LocalStorageThemeStore` (key `pantry.theme`); `localStorage` is only touched inside its methods, every access is guarded, and a corrupted value reads as "no choice"
- `src/features/theme/`: `ThemeProvider`, `ThemeContext` and `useTheme()`. The provider picks the saved choice, or on a first visit the system theme (`prefers-color-scheme`, read once at mount, not saved), and writes it to `<html data-theme="light|dark">` in an effect. Without a provider the hook returns light and a no-op toggle, so existing tests that render a screen alone keep working
- `src/features/settings/ThemeSetting.tsx`: one button, "Switch to dark mode" / "Switch to light mode", in a new Appearance section of Settings; wired in `main.tsx` around the other providers
- CSS: `index.css`, `auth.css` and `use-soon.css` now respond to `data-theme`; the `prefers-color-scheme` media query is scoped to `:root:not([data-theme])`, so it only applies before a theme is set
- Use Soon colours, tuned by the developer in the browser: label text (`--status-*`) kept at 4.5:1 or better on white, with a separate brighter stripe colour (`--bar-*`, 6px wide); the gold "due tomorrow" stripe is about 2.55:1, below the 3:1 guideline for non-text, and was kept on purpose because the darker gold looked too dull
- 13 new tests (store, provider, Settings button, and a reload test using real `localStorage`)
**Decisions:** Stored per device in `localStorage` behind a small interface (the developer chose this over a Firestore user document, which would sync across devices but needs a schema change, rules and an async load that flashes the wrong theme). One light/dark button instead of a three-way "Match system" control; the system theme still decides the first visit. The store is synchronous, unlike the repositories, so the theme is known on first render.
**Agent notes:** Test and config files touched: only new test files; no existing test or config was changed. Work was done in a separate git worktree (`.claude/worktrees/theme-toggle`) so it did not disturb the Use Soon edits in the main folder; it has no `.env.local` and needs a copy to sign in there. Branch was cut from `use-soon/screen`, then fast-forwarded to `main` after PR #20 merged. The tests were approved before any implementation.
**Tester feedback:** None yet.
**Next:** Verify the toggle on the live site after merge. Then edit and delete, `firestore.rules` field checks, persistent offline cache, `shelf_life.json`.
**Blockers:** None.

---

## 2026-12-13 — Pantry slice: cloud pantry list and add-item form

**Goal:** The "Pantry" part of Phase 1 in `PLAN.md`: item type, storage-agnostic repository with Firestore and in-memory versions, list screen and add form, one step at a time (PR #17).
**Done:**
- `src/domain/PantryItem.ts`: `PantryItem`, `NewPantryItem`, `PantryLocation` (fridge / freezer / pantry) and `PantryUnit` (g / ml / count); `expiryDate` is `null` for items that never expire
- `src/data/pantry/`: `PantryRepository` interface (live `subscribe`, `add`, `update`, `remove`), `InMemoryPantryRepository` for tests, and `FirestorePantryRepository` storing `users/{uid}/pantryItems/{id}` (covered by the existing `firestore.rules`); stored documents with the wrong shape are skipped instead of crashing the list
- `src/features/pantry/`: `PantryProvider`, `UserPantryProvider` (one repository per signed-in uid, wired in `main.tsx`) and `usePantry()`; list screen grouped by location; inline add-item form
- `src/domain/validatePantryItem.ts`: pure validation of the form's raw text, returning error codes that the form maps to messages. Tests were written and approved first. Limits: name 100 characters, category 50, quantity above 0 and at most 10000, whole numbers for `count`, real `YYYY-MM-DD` dates (leap years included), empty expiry means no expiry, past dates allowed
- `PLAN.md`: undo-delete dropped; the form item now includes input validation
**Decisions:** One document per item under `users/{uid}/pantryItems` (approved), not one array document. The repository has no undo (`restore` removed). The add form stays enabled and shows errors on submit; a button disabled until valid was rejected because it gives no reason (poor on phones and for screen readers). The add form is inline on the Pantry screen with the native date input. Validation is in `domain/`; `firestore.rules` field checks are not added yet. No persistent offline cache yet (default `getFirestore`); `README.md` and `docs/privacy-policy.md` were corrected: the app needs a connection for now, and the policy no longer promises an offline copy of pantry data (it still describes the stored sign-in session).
**Agent notes:** Test and config files touched: `src/App.test.tsx` and `src/App.auth.test.tsx`, only their render helpers (they now wrap the app in `UserPantryProvider` with an in-memory repository); no assertions changed. No config files edited. A blank screen on the first local run was a missing `.env.local`: it was only in the old `accounts-auth` worktree folder, not the main checkout, so it was copied over. A leftover `.claude/worktrees/accounts-auth-892b2b` folder makes a plain `npm test` pick up its stale tests and fail; `npm test -- --exclude ".claude/**"` avoids it (CI is unaffected because the folder is not in the repo).
**Tester feedback:** None yet.
**Next:** Use it soon (another session): `domain/` function for items expiring within N days (default 3) with tests first, then the Use Soon screen and the setting for N. After that: edit and delete, `firestore.rules` field checks, persistent offline cache, `shelf_life.json`.
**Verified by the developer:** locally against the real Firebase project: adding an item, it appearing in the list and persisting after reload, a document under `users/<uid>/pantryItems`, and a second browser tab updating live; the validation messages behaved as expected. The live Vercel site also works on desktop and mobile.
**Blockers:** None.

---

## 2026-12-04 — Firebase project setup (done by the developer in the console)

**Goal:** Setup step "Create the Firebase project" in `PLAN.md`.
**Done:**
- Created the Firebase project on the free Spark plan and registered a web app
- Enabled Google as a sign-in provider
- Added authorized domains: `localhost` and the Vercel URL
- Created Firestore in production mode (locked until rules are published; the rules came with the Accounts work)
**Decisions:** No config values are pasted into chat or committed; they go in git-ignored `.env.local` and Vercel environment variables.
**Agent notes:** Claude gave console navigation help only; the developer did every step.
**Tester feedback:** None yet.
**Next:** The Accounts work (see the entry above).
**Blockers:** None.

---

## 2026-12-05 — Accounts: Google sign-in, auth-aware shell, Firestore rules

**Goal:** The "Accounts" part of Phase 1 in `PLAN.md`: Google sign-in and sign-out behind a small auth interface, an auth-aware app shell with a landing page, and Firestore security rules.
**Done:**
- Added `firebase` 13.4.0 (the one approved dependency)
- `src/config/firebaseConfig.ts`: the only module besides the entry shell that reads `import.meta.env`; reads the six `VITE_FIREBASE_*` settings when called and throws a clear error naming any missing ones. Added `.env.example` (names only)
- `src/data/auth/`: `AuthService` interface and plain `AppUser` type, `FirebaseAuthService` (popup sign-in, Firebase starts on first use, closing the popup is not an error), `FakeAuthService` for tests, and tests for the fake and the user mapping
- `src/features/auth/`: `AuthProvider` and `useAuth()` (loading / signedOut / signedIn), `LandingPage` (intro, features, "Sign in with Google", links to the privacy policy and repo), `LoadingScreen`
- `App.tsx` shows the loading screen, the landing page (signed out; other URLs redirect to `/`) or the three tabs (signed in); Settings shows the account and a Sign out button
- `firestore.rules`: each signed-in user can read and write only `users/{their uid}/...`; everything else is denied by default
- `docs/privacy-policy.md` describing the Google account information and pantry data, linked from the landing page
- Checked the production build: `@grpc/grpc-js` is not in the output
**Decisions:** Auth state is exposed as three explicit states so the UI cannot show the landing page while still loading. Tests use the fake; no automated test touches real Firebase. The `npm audit` advisories (4 high, via Firebase's pinned `@grpc/grpc-js` 1.9.16, a Node-only package) are accepted for now: they concern gRPC servers and certificate checks, and the package is not in the browser bundle. Revisit with `npm update firebase` when Firebase bumps it. Account deletion: the policy promises an in-app "Delete my account and data" option as "coming soon" (planned in `PLAN.md` after the MVP); until then it points to a GitHub issue, which is a stopgap because requests are public.
**Agent notes:** Test and config files touched: `src/App.test.tsx` only, and only its `renderAt` helper (it now wraps the app in an `AuthProvider` with a fake signed-in user); no assertions changed. No config files edited. `tsc` rejected a constructor parameter property (`erasableSyntaxOnly`), so the code was changed, not the config. One piece at a time with a stop after each worked well.
**Tester feedback:** None yet.
**Next:** The Pantry slice: `PantryItem` type, repository interface with Firestore and in-memory implementations, then the list screen, one step at a time. The Dec 4 target has slipped; the Dec 6 freeze is close, so decide how much to attempt. The Dec 13 due date still holds.
**Verified by the developer:** real Google sign-in and sign-out locally (with `.env.local`), staying signed in on refresh, and closing the popup without an error; `firestore.rules` published in the Firebase console and tested in the Rules Playground. Known cosmetic quirk, left as is: after closing the popup, the sign-in button stays disabled for a few seconds. Also added an inline themed "Loading…" placeholder in `index.html` to remove the blank white flash before the app starts.
**Live site:** after merging PR #14 and adding the six `VITE_FIREBASE_*` variables in Vercel, the first sign-in failed with Google's "Access blocked: This app's request is invalid" (`redirect_uri_mismatch`). Cause: `VITE_FIREBASE_AUTH_DOMAIN` in Vercel had lost its first character when pasted, so Firebase asked Google to redirect to a domain that does not exist. It was found by searching the built JavaScript in the browser's Network tab for the baked-in value. Fixed by correcting the variable and redeploying (values are baked in at build time, so a redeploy is needed after any change). Real Google sign-in then worked on https://pantry-app-one-rouge.vercel.app/. Lesson: after pasting variables into Vercel, compare each one with `.env.local` character by character.
**API key restriction:** the Firebase browser API key is now restricted to website referrers in Google Cloud Console (the live Vercel site, the project's `firebaseapp.com` and `web.app` addresses, and `http://localhost:5173/*`); API restrictions were left as "Don't restrict key". The key is a public identifier, so this only limits misuse if someone copies it. Developer verified sign-in and sign-out on localhost and on the live site afterwards. Previews on other Vercel addresses cannot sign in (they are not in the authorized domains or the key's referrer list); a different dev port would need adding to the list.
**Blockers:** None.

---

## 2026-12-03 — Project layout and app shell

**Goal:** Setup step "Set up the project layout and the app shell" in `PLAN.md`: React Router tabs for Pantry, Use Soon and Settings.
**Done:**
- Added `react-router` 8.5.3 (the one approved dependency), used in plain `BrowserRouter` single-page mode
- Added `vercel.json` with a rewrite of all paths to `/index.html`, so deep links and refreshes on routes such as `/use-soon` do not 404 on Vercel (deployment configuration)
- Added `src/routing/`: `paths.ts` (route paths and the `AppPath` type), `useAppNavigate.ts` (wraps the router's navigate), and `AppShell.tsx` + `AppShell.css` (screen on top, bottom tab bar made of real links inside a `<nav aria-label="Main">`, active tab marked `aria-current="page"`)
- Added placeholder screens and per-feature `strings.ts` under `src/features/pantry`, `use-soon` and `settings`; unknown paths redirect to `/pantry`
- Removed the Vite template demo (`App.css`, `src/assets/*`, `public/icons.svg`) and trimmed `index.css`
- Replaced `src/App.test.tsx` (it tested the removed counter) with six tab navigation tests using `MemoryRouter`
- Developer checked locally: three tabs work, refresh keeps the tab, unknown paths go to Pantry, phone width looks right
**Decisions:** Router imports live only in `main.tsx`, `App.tsx` and `src/routing/` (the hook and the tab bar's `NavLink`); feature code never imports the router. Folders are created only when used (no empty `data/`, `domain/`, `components/`, `api/`). Not yet verified: the `vercel.json` rewrite on a real Vercel preview.
**Agent notes:** Test and config files touched: `src/App.test.tsx` only (flagged up front per the Test integrity rule). `vercel.json` is deployment configuration. Between steps 3 and 4 the old test failed as expected until step 5 replaced it.
**Tester feedback:** None yet.
**Next:** Create the Firebase project (free Spark plan), enable Google sign-in, and add authorized domains (localhost and the Vercel URL). The Dec 4 target is at risk; the Dec 6 freeze and Dec 13 due date still hold.
**Blockers:** None.

---

## 2026-12-03 — Deploy "hello world" to Vercel

**Goal:** Setup step 5 in `PLAN.md`: connect the repo to Vercel, deploy a page, and confirm it loads on a phone.
**Done:**
- The developer imported the repo into Vercel (free Hobby plan). Root directory left at `./` because `package.json` is at the repo root; Vite preset, `npm run build`, output `dist`, no environment variables
- Live at https://pantry-app-one-rouge.vercel.app/ . The developer confirmed it loads and the counter works on a phone; the page also responds with HTTP 200 and the title "Pantry" from the command line
- Folded in documentation cleanups: `CLAUDE.md` status, dates and commands (the Commands section now lists the real scripts, including `format`, `format:check` and `test:watch`); a tidied checkbox line in `PLAN.md`; and the live link in `README.md` replacing "coming soon"
**Decisions:** Vercel stays on the Hobby plan (non-commercial use). The Vercel deploy check is not added to the branch ruleset; only `ci` is required.
**Agent notes:** Vercel needed the developer's sign-in and GitHub access, so the step was walked through instead of automated. Not verified here: that production deploys come from `main` only and that a PR gets a preview URL; the next PR should show both.
**Tester feedback:** None yet.
**Next:** Set up the project layout and app shell (React Router tabs: Pantry, Use Soon, Settings), then create the Firebase project and add Google sign-in. The Dec 4 target for sign-in, cloud pantry and Use it soon is at risk; the Dec 6 freeze and Dec 13 due date still hold.
**Blockers:** None.

---

## 2026-12-02 — CI first run and branch protection

**Goal:** Setup steps 4 and 6 in `PLAN.md`: confirm CI works, then protect `main` so a failing check cannot be merged.
**Done:**
- PR 10 (CI workflow) merged. Its first run passed every step of the `ci` job, and the "Review needed" notice appeared as designed because `.github/` changed
- The developer created a GitHub ruleset named `main ci` in the repository settings. Read back from the GitHub API: enforcement active; target is the default branch; pull request required with 0 approvals; required status check `ci`; force pushes and branch deletion blocked; no bypass actors
- Checked off the branch protection item in `PLAN.md`; refreshed the Current status and Next lines in `CLAUDE.md`
**Decisions:** Required approvals left at 0 because PRs come from the developer's own account and cannot be self-approved. "Require branches to be up to date" left off to avoid forced rebases on a solo project. No bypass list, so the rule also applies to the developer and matches the branch-only working style.
**Agent notes:** Rulesets live in GitHub settings, not in the repo, so this entry and the `CLAUDE.md` status are the only record of the configuration. The first PR after this one is the real test: its merge button should require `ci`.
**Tester feedback:** None yet.
**Next:** Connect the repo to Vercel and deploy the "hello world" page (the developer handles sign-in and GitHub access; Vite is detected automatically); confirm it loads on a phone. Then the project layout and app shell, and the Firebase project.
**Blockers:** None.

---

## 2026-12-02 — Add CI and a test-integrity rule

**Goal:** Setup step 4 in `PLAN.md`: a GitHub Actions workflow running type check, lint, format check, tests, and build; and guard against agent-written code passing by weakening tests.
**Done:**
- Added `.github/workflows/ci.yml`: one job named `ci` on `ubuntu-latest` with Node 24, triggered on pull requests and pushes to `main`. Steps: `npm ci`, typecheck, lint, format check, test, build. Uses only GitHub's own `actions/checkout@v7` and `actions/setup-node@v7`; permissions limited to `contents: read`
- Added a PR-only step that prints a notice and a job summary when a PR touches test files, `.github/`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`/`.prettierignore`, `tsconfig*.json`, or `src/setupTests.ts`
- Added a "Test integrity" rule to `CLAUDE.md`: do not change, weaken, skip, or delete tests or check configuration to make a check pass; tests first (approved by the developer) for `domain/` logic; list any test or config edits in the PR description
- Confirmed the repo is public, so Actions and branch protection are free; repo visibility item checked off
- Checked locally: the notice pattern matches the intended files and skips others, and the notice script lists the right file on this branch; Prettier parses the workflow file. The workflow itself has not run yet
**Decisions:** One job, not several, so branch protection needs only the `ci` check. CI does not stop test tampering because a PR runs its own copy of the workflow and tests; the developer's review of the diff is the real gate, and the notice is a visibility aid. A required second reviewer was rejected because PRs come from the developer's own account, so they cannot approve them.
**Agent notes:** The developer raised the test-tampering risk before CI was written, which changed the plan (rule plus notice step added). Latest action versions were looked up rather than assumed.
**Tester feedback:** None yet.
**Next:** After the PR is merged (its own CI run is the first real test of the workflow) and local `main` is synced, turn on branch protection requiring the `ci` check, then connect the repo to Vercel.
**Blockers:** None.

---

## 2026-12-02 — Add Vitest and React Testing Library

**Goal:** Setup step 3 in `PLAN.md`: add Vitest and React Testing Library with one trivial passing test.
**Done:**
- Installed six dev-only packages after checking peer requirements: `vitest`, `@testing-library/react`, `@testing-library/dom` (required peer, `^10`), `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`. `npm audit` reports 0 vulnerabilities. `jsdom` resolved to 29.1.x rather than the newest release; Vitest accepts any version
- Changed `vite.config.ts` to import `defineConfig` from `vitest/config` and added a `test` block (jsdom environment, setup file)
- Added `src/setupTests.ts` (loads the jest-dom matchers and cleans up rendered components after each test)
- Added `test` (`vitest run`) and `test:watch` scripts
- Added `src/App.test.tsx`, a placeholder that renders the template `App` and checks the counter goes from 0 to 1; confirmed it fails when the expected value is wrong
- `npm test`, `typecheck`, `lint`, `format:check` and `build` all pass
**Decisions:** No Vitest globals; tests import `describe`, `it` and `expect` explicitly, so no tsconfig change was needed and the code reads like typed Java tests. The placeholder test is to be replaced when the real app shell replaces the template `App`.
**Agent notes:** Work resumed after a few days away; state was re-checked (local `main` matched `origin/main`) before continuing. The first `npm test` run with no tests exits with an error by design, so the config and the test were committed separately and verified together.
**Tester feedback:** None yet.
**Next:** After the PR is merged and local `main` is synced, add the GitHub Actions workflow (typecheck, lint, format check, tests) on a new branch. The Nov 30 scaffolding target and the Dec 1 Vercel target have passed, so Vercel, branch protection, the app shell and Firebase are now the critical path to the Dec 4 target.
**Blockers:** None.

---

## 2026-11-29 — Add ESLint and Prettier

**Goal:** Setup step 2 in `PLAN.md`: add ESLint and Prettier.
**Done:**
- Pinned TypeScript to `~6.0.3` (PR 7); `typescript-eslint` supports only TypeScript below 6.1.0 and the template had installed 7.x
- Installed eight dev-only packages: `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `prettier`, `eslint-config-prettier`. They bring about 130 transitive packages; `npm audit` reports 0 vulnerabilities
- Added `eslint.config.js` (flat config) and the `lint` script; confirmed a probe file with an unused variable and `any` is flagged
- Added `.prettierrc` (no semicolons, single quotes, `endOfLine: auto`), `.prettierignore` (dist, node_modules, lockfile, Markdown) and the `format` and `format:check` scripts; confirmed a badly formatted probe file fails the check
- `npm run lint`, `format:check`, `typecheck` and `build` all pass
**Decisions:** Stayed with ESLint + Prettier rather than Biome (more familiar to employers, reference React hooks rules; Biome's no-TypeScript-conflict advantage was small once TypeScript was pinned). Markdown files are not covered by Prettier for now. Move back to TypeScript 7 once `typescript-eslint` supports it.
**Agent notes:** The peer-dependency check before installing caught the TypeScript conflict. Each config was verified with a deliberate bad file, then removed, since a clean pass alone does not show the tool is running.
**Tester feedback:** None yet.
**Next:** After the PR is merged and local `main` is synced, add Vitest and React Testing Library with one trivial passing test (confirm packages first).
**Blockers:** None.

---

## 2026-11-29 — Scaffold the Vite + React + TypeScript project

**Goal:** Setup step 1 in `PLAN.md`: create the Vite + React + TypeScript project at the repo root with a `.gitignore`.
**Done:**
- Generated the project with `create-vite` (`react-ts` template) in a scratch folder and copied it into the repo root, so the existing `README.md` was not overwritten
- Turned on `"strict": true` in `tsconfig.app.json` and `tsconfig.node.json` (the template did not set it explicitly)
- Removed oxlint (the template's linter) and its config, since the decision is ESLint + Prettier (next step); there is no `lint` script yet
- Added a `typecheck` script (`tsc -b`) to match the commands in `CLAUDE.md`
- Extended `.gitignore` with `.env*` (keeping `.env.example` allowed) and `.dev.vars`
- Set the page title to "Pantry"
- Verified: `npm install`, `npm run typecheck` and `npm run build` pass; the developer ran the dev server and confirmed the demo page loads and its counter works
**Decisions:** Dependencies are those from the template: `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript` (installed as `~7.0.2`), and the `@types` packages. The template's demo page is left in place until the app shell step.
**Agent notes:** The template had changed since the plan was written (oxlint instead of ESLint, no explicit strict mode), so each default was checked against the decisions in `CLAUDE.md` before committing. On Windows PowerShell, `npm` failed because script execution is disabled; `npm.cmd run dev` works without changing any permission.
**Tester feedback:** None yet.
**Next:** After the PR is merged and local `main` is synced, add ESLint and Prettier on a new branch, confirming each package before installing.
**Blockers:** None.

---

## 2026-11-29 — Documentation audit and process notes

**Goal:** Make `CLAUDE.md`, `PLAN.md`, `README.md`, and this log consistent with every decision so far, and capture session context that was missing.
**Done:**
- Audited all four files against the decisions and fixed stale wording: "provisional" and "stack-neutral" notes, the Next.js trigger (now server features or public searchable pages, not sync), tester requirements (a Google account is needed), the roadmap, and the Phase 0 heading and housekeeping checkboxes
- Reordered `PLAN.md` Setup to match the planned scaffold sequence (project, ESLint/Prettier, Vitest/RTL, CI, Vercel deploy, branch protection, repo visibility, layout and shell, Firebase, testers)
- Added a Current status section and working-style rules to `CLAUDE.md`
- Fixed a `CLAUDE.md` formatting bug (two bullets merged into one line by an earlier edit); PRs 1–4 are merged
**Decisions and context:**
- **Free-tier check:** the MVP can run on free tiers: Vercel Hobby (non-commercial use only), Firebase Authentication with Google sign-in, Firestore on the Spark plan (daily quotas), and GitHub. The AI model API for receipt scan is the only planned paid piece. Limits were not rechecked against current pricing pages and should be verified at setup. GitHub branch protection and Actions minutes on a private repo may need a paid plan, so repo visibility is now a Setup item.
- **Line endings:** Git warns that LF will become CRLF because the machine has `core.autocrlf=true` and edits are written with LF. A `.gitattributes` fix was tried and reverted at the developer's request; the repository stores LF either way, so downloads on any OS are unaffected.
- **Process:** doc changes go through branches and PRs that the developer merges. Dependent work waits for the merge confirmation, local `main` is synced, and Claude asks again before starting scaffolding.
- **Scope boundaries unchanged:** MVP is Google sign-in, cloud pantry, and Use it soon, with meals only if time allows; plan, shopping, costs, receipt scan, PWA, and Android come after.
**Agent notes:** Two earlier claims were corrected during the session (Next.js has an official PWA guide covering manifest and push, and offline caching is useful but was overstated as the most important feature). Pushing to a branch whose PR had already merged caused GitHub to open an extra PR (PR 2).
**Tester feedback:** None yet.
**Next:** Ask before starting. Then scaffold Setup step 1 (Vite + React + TypeScript project and `.gitignore`) on a branch, one step at a time. In parallel the developer can create the Vercel account and the Firebase project and recruit testers. Target: scaffolding (project, lint, tests, CI) done by Nov 30, before Dec 1; Vercel "hello world" and branch protection by Dec 1. The original Nov 24 row in `PLAN.md` was left as written (it was missed).
**Blockers:** None.

---

## 2026-11-29 — Decision: landing page

**Goal:** Decide whether the app needs any public page beyond the signed-in screens.
**Done:**
- Listed possible public searchable pages (landing, privacy policy, public recipes, guides, shared links)
- Added a landing page to `PLAN.md` and noted the scope boundary in `CLAUDE.md`
**Decisions:**
- **Plan a simple landing page** as the signed-out home route of the single-page app: what Pantry is, key features, sign-in button, links to the privacy policy and repo. It helps portfolio visitors and needs no architecture change. Screenshots are added after the UI exists.
- **Search-engine-oriented pages stay out of scope** (public recipe pages, guides). They are the only real reason to need SSR or static generation, and the trigger for reconsidering Next.js. Recipe search is also crowded.
- Because the landing page is part of the client-rendered app, it is not optimized for search indexing; that is acceptable for the portfolio goal.
**Next:** Scaffold the project one file at a time and deploy a "hello world" to Vercel.
**Blockers:** None.

---

## 2026-11-28 — Decision: routing (and single-page app)

**Goal:** Close the last open Phase 0 stack decision (`PLAN.md`).
**Done:**
- Compared React Router, TanStack Router, and no router; discussed how SPA vs. SSR affects the choice
- Recorded the decision in `CLAUDE.md`, `PLAN.md`, and `README.md`
**Decisions:**
- **React Router in plain single-page mode.** It is the most widely used React router, has the most examples, and fits four tabs plus detail screens. Framework (SSR) mode was rejected.
- **The app is a single-page app, not server-rendered.** Vite is a client-side build tool, the data lives in Firestore behind sign-in with no public pages to index, and SSR adds server/client complexity before the Dec 6 freeze. SSR becomes relevant only if public, searchable pages are added, at which point a move to Next.js is the planned path.
- **Router stays in the thin shell**, wrapped by a navigation helper, per the isolation rules.
- TanStack Router remains an alternative if stronger type-safe routes are wanted later.
**Agent notes:** The decision was made on request ("decide routing") using the recommendation already given; no new options were needed.
**Next:** Remaining undecided items are the AI backend platform (can wait) and PWA tooling (stretch). Start scaffolding one file at a time and deploy a "hello world" to Vercel.
**Blockers:** None.

---

## 2026-11-28 — Decisions: accounts in the MVP, Firebase, CI/CD, trimmed scope

**Goal:** Respond to the wish for Google sign-in accounts and decide how that fits the schedule.
**Done:**
- Compared accounts-as-stretch vs. accounts-in-MVP; compared Firebase vs. Supabase
- Updated `CLAUDE.md`, `PLAN.md`, and `README.md` for the new scope and stack
**Decisions:**
- **Accounts in the MVP, with deploy-first sequencing.** Preference: get something deployed first, then add features. Revised MVP: Google sign-in, cloud-stored pantry, Use it soon list; meal suggestions only if time allows before Dec 6. Weekly plan, shopping list, costs, and receipt scan move to after the MVP.
- **Firebase (Authentication + Firestore).** Google sign-in is built in, and Firestore's offline cache removes the need to write sync code. It works with a Vite single-page app on Vercel. Supabase was the alternative (SQL, row-level security) but sync would be hand-written.
- **Firebase does not replace Vercel.** Vercel still hosts the app; Firebase provides only auth and the database.
- **Dexie dropped.** The repository interfaces now get a Firestore implementation first, plus an in-memory fake for tests. This reverses the earlier local-first, no-accounts decision.
- **CI/CD: Vercel deploys + GitHub Actions checks**, with branch protection on `main` so failing checks block merges.
- **Routing still open** (React Router, as a single-page app, is the candidate).
**Agent notes:** Accounts add real setup (Google consent screen, authorized domains, security rules) and a privacy policy requirement; scheduled the Firebase project setup for the start of Phase 1.
**Next:** Decide routing, then scaffold the project one file at a time and deploy a "hello world" to Vercel.
**Blockers:** None.

---

## 2026-11-28 — Decisions: storage, testing, linting, hosting; PWA to stretch

**Goal:** Continue Phase 0 decisions in a batch to catch up on the schedule.
**Done:**
- Compared options for local storage, PWA tooling, testing/linting, hosting, and CI/CD; also compared Next.js against the chosen stack
- Recorded the decisions below in `CLAUDE.md`, `PLAN.md`, and `README.md`
**Decisions:**
- **Local storage: Dexie** (behind the repository interfaces). Typed tables, live queries, and versioned upgrades. *Superseded the same day: replaced by Firebase when accounts moved into the MVP (see the accounts entry above).*
- **Testing: Vitest + React Testing Library. Linting: ESLint + Prettier.** Vitest shares Vite's config; ESLint + Prettier is the hiring-standard setup.
- **Hosting: Vercel**, static Vite build. Vercel hosts Vite as well as Next.js, so this does not require Next.js. Free tier is non-commercial only, fine for the course and portfolio.
- **Stayed with Vite rather than Next.js from the start.** Next.js's strengths (server rendering, API routes, a backend in one project) don't help a local-first app, and the extra server/client complexity is risky before the Dec 6 freeze. Its official PWA guide covers manifest and push only; offline caching still needs Serwist. A move to Next.js remains realistic if sync is built.
- **PWA moved to a stretch goal** (best first stretch item). A hosted web app is enough for the MVP. Without a service worker the app can't load offline or be installed, but data is still stored locally in the browser. `vite-plugin-pwa` is the candidate tooling.
- **AI backend candidate updated** to Vercel Functions, since the app is on Vercel.
**Schedule note:** The Nov 24 target (stack decided, project scaffolded, live "hello world") and the Nov 29 target (Pantry + Use soon live) have slipped. Feature freeze (Dec 6) and show and tell (Dec 7) are unchanged, so Phase 2 scope may need trimming.
**Agent notes:** I overstated two things and corrected them: Next.js does have an official PWA guide (manifest and push), and offline caching is useful but not "the piece Pantry needs most".
**Next:** Decide routing and CI/CD, then scaffold the project one file at a time and deploy a "hello world" to Vercel.
**Blockers:** None.

---

## 2026-11-22 — Decision: build tool

**Goal:** Make the third Phase 0 technology decision (`PLAN.md`).
**Done:**
- Compared Vite, Next.js, and Parcel, then a deeper Vite vs. Next.js comparison
- Chose Vite; recorded it as Confirmed in `CLAUDE.md` and ticked it in `PLAN.md`
- Added three framework-isolation rules to `CLAUDE.md` Conventions
**Decisions:**
- **Vite.** It matches the app's shape (client-only, offline-first PWA with browser storage), has the smoothest PWA and Vitest integration, outputs portable static files, and carries the least risk in the short build window. Next.js's strengths (server rendering, API routes, built-in backend) mainly pay off with accounts and a server database.
- **Next.js stays a realistic later option** if the cross-device sync stretch goal is built. Keeping `domain/`, `data/` repositories, and components free of framework imports means a swap rewrites only the thin shell (routing, entry, PWA and build config). Estimated one to two days, plus adding `"use client"` markers.
- **New rules:** framework-specific code stays in a thin shell; framework APIs are wrapped in small helpers; no browser-only work at module load.
**Agent notes:** Interfaces can't abstract the framework itself. Layering and isolation are what keep a swap cheap.
**Next:** Decide local storage.
**Blockers:** None.

---

## 2026-11-22 — Decision: UI framework

**Goal:** Make the second Phase 0 technology decision (`PLAN.md`).
**Done:**
- Compared React, Vue, and Svelte
- Chose React; recorded it as Confirmed in `CLAUDE.md` and ticked it in `PLAN.md`
**Decisions:**
- **React (function components + hooks).** The stated priority was maximizing the chance of getting hired. React has the largest job market and ecosystem, and the most examples and tutorials. React experience also transfers well to Vue (components, props, state, tooling), though it doesn't replace Vue-specific keywords in listings that require Vue. Vue was the gentler alternative; Svelte has the smallest job market.
**Agent notes:** Asked whether React experience helps with Vue-requiring listings before deciding; the answer was yes for concepts and tooling, not for Vue-specific APIs.
**Next:** Decide the build tool.
**Blockers:** None.

---

## 2026-11-22 — Decision: language

**Goal:** Make the first Phase 0 technology decision (`PLAN.md`).
**Done:**
- Compared TypeScript, JavaScript, and Kotlin (Compose Multiplatform for web)
- Chose TypeScript; recorded it as Confirmed in `CLAUDE.md` and ticked it in `PLAN.md`
**Decisions:**
- **TypeScript with `strict` on.** Static types and interfaces feel closest to Java among the web options, it's the industry standard for web apps, and the type checker helps verify generated code one file at a time. Plain JavaScript gives up that safety. Kotlin for the web was rejected: the web target is still maturing, Room doesn't support it, and tooling would eat the short build window.
**Agent notes:** Presented a comparison table with a recommendation and waited for the pick, per the "Not yet decided" rule in `CLAUDE.md`.
**Next:** Decide the UI framework.
**Blockers:** None.

---

## 2026-11-22 — Switch from Android/Play Store to a PWA

**Goal:** Revisit how the app is delivered after the Nov 21 Play closed-testing milestone slipped, and update all planning files to match.
**Done:**
- Reviewed the repo (docs only; no code or project exists yet)
- Compared distribution options (APK/GitHub Releases, Firebase App Distribution, Play internal/closed testing, PWA)
- Rewrote `CLAUDE.md`, `PLAN.md`, and `README.md` for an installable PWA
- Renamed the app from Larder to Pantry and removed the working-name notes
- Split the stack in `CLAUDE.md` into Confirmed vs. Not yet decided
**Decisions:**
- **PWA instead of an Android app on Google Play.** Reasons: the project has no deployment requirement; the Play closed test needs 12+ testers for 14 days, which is the main risk; the goal is "usable anywhere" (including iPhone and desktop); and a live URL with CI/CD is a stronger portfolio piece and closer to how a real company ships a web product. Nothing had been built, so the switch cost nothing.
- **Native Android app is now a stretch goal.** It would bring back Play Console and its tester requirement.
- **Local-first, no accounts for the MVP.** Cross-device sync was considered. It needs accounts, a cloud database, a sync mechanism, and conflict handling, which would cost one to two weeks and conflicts with the Dec 6 feature freeze. It is a stretch goal.
- **Storage must be swappable.** All data access goes through a repository interface so a synced backend can replace local storage later without touching UI or `domain/`.
- **Scope cuts to fit about two weeks of build time:** AI receipt scan is optional (only if Phase 2 finishes early), and "money saved" and web push reminders moved to stretch.
- **Technology choices stay open** (language, UI framework, build tool, local storage, PWA tooling, testing, linting, hosting, CI/CD, AI backend platform). Each will be decided one at a time with options and a recommendation, then recorded here.
**Agent notes:** Rule set for Claude Code: don't build anything unless asked, and implement one class/file at a time so each can be verified. Added to `CLAUDE.md` Working style.
**Tester feedback:** None yet.
**Next:** Make the Phase 0 technology decisions one at a time (starting with language and UI framework), then scaffold the project and get a "hello world" live at a public URL.
**Blockers:** None. Timeline is tight: stack and live deploy targeted for Nov 24, feature freeze Dec 6.

---

## 2026-11-15 — Project kickoff

**Goal:** Choose the Artifact 5 project and set up planning files.
**Done:**
- Chose the budget kitchen app (pantry + expiry tracking + meal suggestions by equipment + weekly meal-prep plan)
- Picked stack: Kotlin + Jetpack Compose, Room, WorkManager; Android only, released on Google Play
- Wrote `CLAUDE.md`, `PLAN.md`, and this log
**Decisions:**
- Android only: I have an Android phone and a Windows/Linux PC; iOS would need a Mac
- Kotlin over Java: official Android stack, close to Java, good learning story
- Local-first, no accounts in the MVP to keep scope small
- AI calls go through a small backend so no API key ships in the app
**Next:** Install Android Studio, create the repo, register the Play Console account, recruit testers.
**Blockers:** None yet.
