// Today's date in the user's time zone as YYYY-MM-DD. Call it when needed (on submit,
// on render), never at import time.
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
