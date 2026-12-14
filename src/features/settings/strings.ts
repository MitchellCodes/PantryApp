export const settingsStrings = {
  title: 'Settings',
  placeholder: 'Settings will appear here.',
  appearanceHeading: 'Appearance',
  switchToDark: 'Switch to dark mode',
  switchToLight: 'Switch to light mode',
  accountHeading: 'Account',
  signedInAs: 'Signed in as',
  signOut: 'Sign out',
  deleteAccount: {
    open: 'Delete my account and data',
    question: 'Delete your account?',
    explanation:
      'This permanently deletes all of your pantry items and your Pantry account. Your Google account is not affected. This cannot be undone.',
    confirm: 'Yes, delete my account and data',
    cancel: 'Cancel',
    working: 'Deleting your account…',
    // Shown when the user closes the Google window instead of picking an account.
    cancelled:
      'Nothing was deleted because the Google window was closed. To continue, try again and pick the Google account that has the data you want to delete.',
    // One message per step that can fail, so the user knows what state they are in.
    failed: {
      reauthenticate:
        "We couldn't verify your Google account, so nothing was deleted. Please try again and pick the Google account that has the data you want to delete.",
      removeData:
        "We couldn't delete all of your pantry data, so your account was kept. Check your connection and try again.",
      deleteAccount:
        "Your pantry data was deleted, but we couldn't delete your account. Please try again.",
    },
  },
}
