// Makes the demo video: starts the demo build of the app, drives it in a real browser
// with Playwright (recording the screen and burning captions into the page), then
// converts the recording to demo/pantry-demo.mp4 with ffmpeg and checks its length.
//
// Run with:  npm run demo
// Needs: Playwright's Chromium (npx playwright install chromium) and ffmpeg/ffprobe
// on the PATH (or set FFMPEG_DIR to the folder that holds them).

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const demoDir = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(demoDir, 'out')
const finalVideo = path.join(demoDir, 'pantry-demo.mp4')
const PORT = 5199
const SIZE = { width: 1280, height: 720 }
const MIN_SECONDS = 60
const MAX_SECONDS = 120

const ffDir = process.env.FFMPEG_DIR
const ffmpeg = ffDir ? path.join(ffDir, 'ffmpeg') : 'ffmpeg'
const ffprobe = ffDir ? path.join(ffDir, 'ffprobe') : 'ffprobe'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ---------------------------------------------------------------------------
// The stage (demo/host.html) shows the app in a phone frame with the captions beside
// it. These helpers update the captions, cursor and closing card on that page, so
// everything is part of the recording.
// ---------------------------------------------------------------------------

// Shows a caption and holds it for `ms` milliseconds.
async function say(page, text, ms) {
  await page.evaluate((t) => {
    document.getElementById('caption').textContent = t
  }, text)
  await sleep(ms)
}

async function showCard(page, html) {
  await page.evaluate((h) => {
    const card = document.getElementById('card')
    card.innerHTML = h
    card.style.display = 'flex'
  }, html)
}

async function moveCursor(page, x, y) {
  await page.mouse.move(x, y)
  await page.evaluate(
    ([cx, cy]) => {
      const cursor = document.getElementById('cursor')
      cursor.style.left = cx + 'px'
      cursor.style.top = cy + 'px'
    },
    [x, y],
  )
}

// Slides the visible cursor to the middle of an element, then clicks it.
async function click(page, locator) {
  // Scroll inside the phone so the element is in the middle, clear of the tab bar.
  await locator.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await sleep(200)
  const box = await locator.boundingBox()
  if (box === null) throw new Error('Element has no box to click')
  const targetX = box.x + box.width / 2
  const targetY = box.y + box.height / 2
  const from = cursorPosition
  const steps = 16
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const eased = t * t * (3 - 2 * t)
    await moveCursor(
      page,
      from.x + (targetX - from.x) * eased,
      from.y + (targetY - from.y) * eased,
    )
    await sleep(22)
  }
  cursorPosition = { x: targetX, y: targetY }
  await sleep(250)
  await page.mouse.down()
  await page.evaluate(() =>
    document.getElementById('cursor').classList.add('down'),
  )
  await sleep(110)
  await page.mouse.up()
  await page.evaluate(() =>
    document.getElementById('cursor').classList.remove('down'),
  )
  await sleep(400)
}

let cursorPosition = { x: 900, y: 500 }

// Clicks a field and types into it slowly, like a person.
async function typeInto(page, locator, text) {
  await click(page, locator)
  await page.keyboard.type(text, { delay: 85 })
}

function isoDate(daysFromToday) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// ---------------------------------------------------------------------------
// The walkthrough
// ---------------------------------------------------------------------------

async function walkthrough(page) {
  // The app runs inside the phone frame, so its elements are found through the frame.
  const app = page.frameLocator('#app')
  const tab = (name) =>
    app.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })

  // 1. Landing page and sign-in.
  await page.goto(`http://localhost:${PORT}/host.html`)
  await app.getByRole('button', { name: 'Sign in with Google' }).waitFor()
  await say(
    page,
    "Pantry: know what's in your kitchen, use it before it goes bad, and eat well on a budget.",
    6500,
  )
  await say(
    page,
    'Sign in with Google (this demo build uses a stand-in account)',
    1200,
  )
  await click(page, app.getByRole('button', { name: 'Sign in with Google' }))

  // 2. The pantry.
  await app.getByRole('heading', { name: 'Fridge' }).waitFor()
  await say(
    page,
    'Your pantry, grouped by fridge, freezer and pantry, with quantities and expiry dates',
    6500,
  )

  // 3. Add an item.
  await say(
    page,
    'Add an item: name, quantity, unit, location and expiry date',
    1500,
  )
  await click(page, app.getByRole('button', { name: 'Add item' }))
  await typeInto(page, app.getByLabel('Name'), 'Cheddar cheese')
  await typeInto(page, app.getByLabel('Quantity'), '200')
  await app.getByLabel('Unit').selectOption('g')
  await sleep(500)
  await app.getByLabel('Location').selectOption('fridge')
  await sleep(500)
  await app.getByLabel('Expiry date (optional)').fill(isoDate(5))
  await sleep(900)
  await click(page, app.getByRole('button', { name: 'Save item' }))
  await app.getByText('Cheddar cheese').first().waitFor()
  await say(page, 'The new item appears in the fridge straight away', 3500)

  // 4. Use Soon.
  await click(page, tab('Use Soon'))
  await say(
    page,
    'Use Soon lists what is expired or expiring within 7 days, most urgent first',
    7500,
  )

  // 5. Meals.
  await click(page, tab('Meals'))
  await say(
    page,
    'Meals ranks 61 recipes by how much of your pantry they use, expiring food first',
    7000,
  )
  const equipmentToggle = app.getByRole('button', { name: /^My equipment/ })
  if ((await equipmentToggle.getAttribute('aria-expanded')) !== 'true') {
    await click(page, equipmentToggle)
  }
  await say(
    page,
    'Untick the equipment you do not have, like in a dorm kitchen',
    1500,
  )
  for (const label of [
    'Oven',
    'Air fryer',
    'Slow cooker / Crock-Pot',
    'Toaster',
  ]) {
    const box = app.getByLabel(label)
    if (await box.isChecked()) await click(page, box)
  }
  await sleep(1800)
  await click(page, equipmentToggle)

  // 6. Open the recipe and cook it.
  const card = app.locator('.recipe-card', {
    has: app.getByRole('heading', { name: 'Egg fried rice' }),
  })
  await card.scrollIntoViewIfNeeded()
  await say(
    page,
    'Recipes show what you have, what is missing and what they use up',
    3500,
  )
  await click(page, card.getByRole('button', { name: 'Show steps' }))
  await say(page, 'Open a recipe for its ingredients and steps', 4500)
  await click(page, card.getByRole('button', { name: 'I cooked this' }))
  await say(
    page,
    '"I cooked this" previews exactly what will come out of your pantry',
    6000,
  )
  await click(page, card.getByRole('button', { name: 'Confirm' }))
  await say(page, 'Confirm, and your pantry is updated', 3500)

  // 7. Back to the pantry to see the result.
  await click(page, tab('Pantry'))
  await say(page, 'The ingredients you used are reduced or removed', 5500)

  // 8. Dark mode.
  await click(page, tab('Settings'))
  await click(page, app.getByRole('button', { name: 'Switch to dark mode' }))
  await say(page, 'Light and dark themes, saved on your device', 4500)

  // 9. Closing card.
  await say(page, '', 100)
  await showCard(
    page,
    `<h1>Pantry</h1>
     <p>Know what's in your kitchen. Use it before it goes bad.</p>
     <p>React + TypeScript + Firebase, deployed on Vercel</p>
     <p>pantry-app-one-rouge.vercel.app<br />github.com/MitchellCodes/PantryApp</p>`,
  )
  await sleep(6000)
}

// ---------------------------------------------------------------------------
// Recording and encoding
// ---------------------------------------------------------------------------

async function record() {
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })

  const server = await createServer({
    configFile: path.join(demoDir, 'vite.config.ts'),
    logLevel: 'warn',
  })
  await server.listen()

  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({
      viewport: SIZE,
      recordVideo: { dir: outDir, size: SIZE },
    })
    const page = await context.newPage()
    try {
      await walkthrough(page)
    } catch (error) {
      // A picture of where it got stuck makes the failure easy to diagnose.
      await page.screenshot({ path: path.join(outDir, 'failure.png') })
      throw error
    }
    await context.close() // finishes writing the video file
  } finally {
    await browser.close()
    await server.close()
  }

  const recording = readdirSync(outDir).find((f) => f.endsWith('.webm'))
  if (recording === undefined) throw new Error('Playwright wrote no recording')
  return path.join(outDir, recording)
}

function encode(recordingPath) {
  // Trim the first half second (the blank page before it loads), then H.264 in an
  // .mp4 that plays everywhere.
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-ss',
      '0.5',
      '-i',
      recordingPath,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '20',
      '-r',
      '30',
      '-movflags',
      '+faststart',
      finalVideo,
    ],
    { stdio: 'inherit' },
  )
}

function durationSeconds(file) {
  const out = execFileSync(
    ffprobe,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
    { encoding: 'utf8' },
  )
  return Number.parseFloat(out.trim())
}

const recordingPath = await record()
encode(recordingPath)
const seconds = durationSeconds(finalVideo)
console.log(`\nWrote ${finalVideo} (${seconds.toFixed(1)} seconds)`)
if (seconds < MIN_SECONDS || seconds > MAX_SECONDS) {
  console.error(
    `Length must be ${MIN_SECONDS} to ${MAX_SECONDS} seconds. Adjust the pauses in demo/make-demo.mjs.`,
  )
  process.exit(1)
}
