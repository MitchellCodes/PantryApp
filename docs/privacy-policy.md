# Privacy Policy

**Pantry** is a budget kitchen web app built as a student course project (TCSS 490). This page explains what information it stores and why. Last updated: 2026-12-13.

## What Pantry stores

### Your Google account information
When you sign in with Google, Pantry receives these details from your Google account through Firebase Authentication:

- your **name** (display name)
- your **email address**
- your **profile photo** address (URL)
- a **user ID (uid)**, an identifier Firebase creates for your account

Pantry does not receive or see your Google password. Pantry uses your uid to keep your data separate from everyone else's. Your name and email are shown in the app so you can see which account is signed in.

### Your pantry data
As the pantry features are added, Pantry stores what you enter, under your user ID:

- pantry items: name, category, quantity, unit, location (fridge, freezer or pantry), expiry date and the date you added it

Pantry does not store anything about your location, contacts or other Google data.

## Where it is stored

- **Firebase (Google).** Sign-in uses Firebase Authentication, and your pantry data is stored in Cloud Firestore. Both are run by Google. Firestore security rules allow each signed-in user to read and write only their own data.
- **Your device.** Firebase keeps a sign-in session in your browser's storage so you stay signed in. Signing out ends the session. Your light or dark theme choice is also saved in your browser, on that device only, and is not sent to Pantry's servers. Clearing your browser data removes both. The app does not yet keep an offline copy of your pantry.
- **Vercel.** The app's pages are hosted on Vercel, which may keep standard web server logs (such as IP address and requests) as part of normal hosting. Pantry does not add any analytics or advertising.

## How it is used

Your information is used only to run the app: to sign you in, show your pantry, and build the lists you ask for. Pantry does not sell your information, share it for advertising, or use it for anything else.

## Receipt scanning

A receipt scanning feature is planned but not built. If it is added, this policy will be updated first to explain how receipt photos are handled.

## Deleting your data

You can delete your data yourself: open **Settings** and choose **Delete my account and data**. After a confirmation step, Google asks you to sign in again to prove it is you (pick the same Google account you are signed in with). Pantry then deletes:

- all of your pantry items, and
- your Pantry sign-in account, which removes your name, email address, profile photo address and user ID from Firebase Authentication.

This cannot be undone. If you close the Google window or pick a different account, nothing is deleted. If something goes wrong partway (for example, the network drops), the app tells you which step failed and you can try again.

Deleting your Pantry account does not delete your Google account, which is managed by Google, not by Pantry. After deleting, Pantry may still appear in the list of apps with access to your Google account; you can remove it there at <https://myaccount.google.com/connections>. Signing in to Pantry again later creates a new, empty account.

## Changes

If how Pantry handles data changes, this page will be updated and the date above changed.
