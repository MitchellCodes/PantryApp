import type { PantryItem, PantryLocation } from '../../domain/PantryItem'
import { pantryStrings } from './strings'
import './pantry.css'

// Display order of the groups.
const LOCATIONS: PantryLocation[] = ['fridge', 'freezer', 'pantry']

interface PantryListProps {
  items: PantryItem[]
}

// Presentational: takes the items as a prop and shows them grouped by location.
// It knows nothing about Firebase or the hook, so it is easy to test and reuse.
export function PantryList({ items }: PantryListProps) {
  if (items.length === 0) {
    return <p>{pantryStrings.empty}</p>
  }

  return (
    <div>
      {LOCATIONS.map((location) => {
        const inLocation = items
          .filter((item) => item.location === location)
          .sort((a, b) => a.name.localeCompare(b.name))
        const headingId = `pantry-heading-${location}`
        return (
          <section key={location} aria-labelledby={headingId}>
            <h2 id={headingId}>{pantryStrings.locationHeadings[location]}</h2>
            {inLocation.length === 0 ? (
              <p className="pantry-list__empty">
                {pantryStrings.emptyLocation}
              </p>
            ) : (
              <ul className="pantry-list">
                {inLocation.map((item) => (
                  <li key={item.id} className="pantry-list__item">
                    <span className="pantry-list__name">{item.name}</span>
                    <span className="pantry-list__detail">
                      {item.quantity} {pantryStrings.unitLabels[item.unit]}
                      {' · '}
                      {item.expiryDate === null
                        ? pantryStrings.noExpiry
                        : `${pantryStrings.expires} ${item.expiryDate}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
