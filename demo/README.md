# Demo video

`pantry-demo.mp4` is the 1–2 minute demo video for Artifact 5. It is made by a script, not by hand.

## How it is made

`npm run demo` runs `make-demo.mjs`, which:

1. Starts a demo build of the app with Vite (`vite.config.ts`, `main.tsx`). It is the real app code from `src/`, wired to the stand-in `FakeAuthService` and an `InMemoryPantryRepository` seeded with sample food, so no Google account, Firebase project or network is needed. Nothing in `demo/` ships to the live site.
2. Opens `host.html` in headless Chromium with Playwright. That page shows the app in a phone frame with large captions beside it.
3. Drives the app through the walkthrough (sign in, add an item, Use Soon, Meals, equipment, "I cooked this", dark mode) while Playwright records the screen. The captions are part of the page, so they are burned into the recording.
4. Converts the recording to `pantry-demo.mp4` with ffmpeg and checks the length with ffprobe. The script fails if the video is not 60–120 seconds.

## Running it

Needs Playwright's browser and ffmpeg:

```powershell
npm.cmd install
npx.cmd playwright install chromium
winget install Gyan.FFmpeg
npm.cmd run demo
```

If `ffmpeg` is not on the PATH (a new terminal is needed after installing), set `FFMPEG_DIR` to the folder holding `ffmpeg` and `ffprobe`.

To change the video, edit the captions and pauses in the `walkthrough` function in `make-demo.mjs`. The seeded food is in `main.tsx`. Scratch files go to `demo/out/` (ignored by git).
