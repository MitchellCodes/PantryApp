import type { ExpiringItem } from '../../domain/expiry'
import { pantryStrings } from '../pantry/strings'
import { useSoonStrings } from './strings'
import './use-soon.css'

interface UseSoonListProps {
  // Items to show with their days left, as produced by itemsExpiringSoon.
  entries: ExpiringItem[]
  // The user's chosen window, used for the last heading and the empty message.
  days: number
}

interface Section {
  key: string
  heading: string
  entries: ExpiringItem[]
  // Text under each row's name saying when it expires, or null for no label.
  label: (daysLeft: number) => string | null
}

// Sorts by days left, ascending: the most overdue item first among expired items,
// the closest date first among upcoming ones. Array.sort is stable, so entries on
// the same day keep the order they came in.
function byDaysLeft(entries: ExpiringItem[]): ExpiringItem[] {
  return [...entries].sort((a, b) => a.daysLeft - b.daysLeft)
}

// Presentational: takes the entries as props and shows them in sections. It does no
// date math of its own beyond grouping and ordering by the daysLeft it is given.
export function UseSoonList({ entries, days }: UseSoonListProps) {
  if (entries.length === 0) {
    return <p>{useSoonStrings.nothingExpiring(days)}</p>
  }

  const sections: Section[] = [
    {
      key: 'expired',
      heading: useSoonStrings.sectionExpired,
      entries: byDaysLeft(entries.filter((e) => e.daysLeft < 0)),
      label: (daysLeft) => useSoonStrings.expiredAgo(-daysLeft),
    },
    {
      key: 'today',
      heading: useSoonStrings.sectionToday,
      entries: entries.filter((e) => e.daysLeft === 0),
      label: () => null,
    },
    {
      key: 'tomorrow',
      heading: useSoonStrings.sectionTomorrow,
      entries: entries.filter((e) => e.daysLeft === 1),
      label: () => null,
    },
    {
      key: 'within',
      heading: useSoonStrings.sectionWithin(days),
      entries: byDaysLeft(entries.filter((e) => e.daysLeft >= 2)),
      label: (daysLeft) => useSoonStrings.expiresIn(daysLeft),
    },
  ]

  return (
    <div>
      {sections
        .filter((section) => section.entries.length > 0)
        .map((section) => {
          const headingId = `use-soon-heading-${section.key}`
          return (
            <section key={section.key} aria-labelledby={headingId}>
              <h2 id={headingId}>{section.heading}</h2>
              <ul className="use-soon-list">
                {section.entries.map(({ item, daysLeft }) => {
                  const label = section.label(daysLeft)
                  return (
                    <li
                      key={item.id}
                      className="use-soon-list__item"
                      data-status={daysLeft < 0 ? 'expired' : undefined}
                    >
                      <span className="use-soon-list__name">{item.name}</span>
                      <span className="use-soon-list__detail">
                        {item.quantity} {pantryStrings.unitLabels[item.unit]}
                        {' · '}
                        {pantryStrings.locationHeadings[item.location]}
                      </span>
                      {label !== null && (
                        <span className="use-soon-list__label">{label}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
    </div>
  )
}
