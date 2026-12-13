function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm
}

export const useSoonStrings = {
  title: 'Use Soon',
  placeholder: 'Items that expire soon will appear here.',
  sectionExpired: 'Expired',
  sectionToday: 'Today',
  sectionTomorrow: 'Tomorrow',
  sectionWithin: (days: number) => `Within ${days} days`,
  // Shown when nothing is expired or expiring inside the window.
  nothingExpiring: (days: number) =>
    `Nothing is expiring in the next ${days === 1 ? 'day' : `${days} days`}.`,
  // How long ago an expired item expired; daysAgo is at least 1.
  expiredAgo: (daysAgo: number) =>
    `Expired ${daysAgo} ${plural(daysAgo, 'day', 'days')} ago`,
  expiresToday: 'Expires today',
  expiresTomorrow: 'Expires tomorrow',
  // How far away the expiry date is; daysLeft is at least 2.
  expiresIn: (daysLeft: number) => `Expires in ${daysLeft} days`,
}
