import { useState } from 'react'
import type { PantryItem, PantryLocation } from '../../domain/PantryItem'
import { pantryStrings } from './strings'
import './pantry.css'

// Display order of the groups.
const LOCATIONS: PantryLocation[] = ['fridge', 'freezer', 'pantry']

interface PantryListProps {
  items: PantryItem[]
  // When given, each row gets an Edit button that calls this with the item.
  onEdit?: (item: PantryItem) => void
  // When given, each row gets a Delete button (with a confirm step). A rejected
  // promise shows the "could not delete" message. Without either callback the
  // list is read-only.
  onDelete?: (id: string) => Promise<unknown>
}

// Presentational: takes the items as a prop and shows them grouped by location.
// It knows nothing about Firebase or the hook, so it is easy to test and reuse.
export function PantryList({ items, onEdit, onDelete }: PantryListProps) {
  // Which row is asking "Delete X?", and which row's delete just failed.
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [failedId, setFailedId] = useState<string | null>(null)

  async function confirmDelete(id: string) {
    setConfirmingId(null)
    try {
      await onDelete?.(id)
    } catch {
      setFailedId(id)
    }
  }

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
                    {failedId === item.id && (
                      <p role="alert" className="pantry-list__error">
                        {pantryStrings.actions.deleteError}
                      </p>
                    )}
                    {confirmingId === item.id ? (
                      <span className="pantry-list__actions">
                        <span>
                          {pantryStrings.actions.confirmQuestion(item.name)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void confirmDelete(item.id)}
                        >
                          {pantryStrings.actions.confirmYes(item.name)}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingId(null)
                          }}
                        >
                          {pantryStrings.actions.cancel}
                        </button>
                      </span>
                    ) : (
                      <span className="pantry-list__actions">
                        {onEdit && (
                          <button
                            type="button"
                            aria-label={pantryStrings.actions.edit(item.name)}
                            onClick={() => {
                              onEdit(item)
                            }}
                          >
                            {pantryStrings.actions.editShort}
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            aria-label={pantryStrings.actions.delete(item.name)}
                            onClick={() => {
                              setFailedId(null)
                              setConfirmingId(item.id)
                            }}
                          >
                            {pantryStrings.actions.deleteShort}
                          </button>
                        )}
                      </span>
                    )}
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
