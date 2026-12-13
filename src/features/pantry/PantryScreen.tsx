import { useState } from 'react'
import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'
import { AddItemForm } from './AddItemForm'
import { PantryList } from './PantryList'
import { pantryStrings } from './strings'
import { usePantry } from './usePantry'

export function PantryScreen() {
  const pantry = usePantry()
  const [adding, setAdding] = useState(false)
  // The item being edited, or null when no edit is open.
  const [editing, setEditing] = useState<PantryItem | null>(null)

  function closeForm() {
    setAdding(false)
    setEditing(null)
  }

  return (
    <section>
      <h1>{pantryStrings.title}</h1>
      {pantry.status === 'loading' && <p>{pantryStrings.loading}</p>}
      {pantry.status === 'error' && (
        <p role="alert">{pantryStrings.loadError}</p>
      )}
      {pantry.status === 'ready' && (
        <>
          {editing !== null ? (
            <AddItemForm
              // A different key gives each edited item a fresh, pre-filled form.
              key={editing.id}
              initialItem={editing}
              onAdd={(values: NewPantryItem) =>
                pantry.update({ ...values, id: editing.id })
              }
              onClose={closeForm}
            />
          ) : adding ? (
            <AddItemForm onAdd={pantry.add} onClose={closeForm} />
          ) : (
            <button
              type="button"
              onClick={() => {
                setAdding(true)
              }}
            >
              {pantryStrings.form.addButton}
            </button>
          )}
          <PantryList
            items={pantry.items}
            onEdit={(item) => {
              setAdding(false)
              setEditing(item)
            }}
            onDelete={pantry.remove}
          />
        </>
      )}
    </section>
  )
}
