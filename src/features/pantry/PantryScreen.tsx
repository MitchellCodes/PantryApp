import { useState } from 'react'
import { AddItemForm } from './AddItemForm'
import { PantryList } from './PantryList'
import { pantryStrings } from './strings'
import { usePantry } from './usePantry'

export function PantryScreen() {
  const pantry = usePantry()
  const [adding, setAdding] = useState(false)

  return (
    <section>
      <h1>{pantryStrings.title}</h1>
      {pantry.status === 'loading' && <p>{pantryStrings.loading}</p>}
      {pantry.status === 'error' && (
        <p role="alert">{pantryStrings.loadError}</p>
      )}
      {pantry.status === 'ready' && (
        <>
          {adding ? (
            <AddItemForm
              onAdd={pantry.add}
              onClose={() => {
                setAdding(false)
              }}
            />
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
          <PantryList items={pantry.items} />
        </>
      )}
    </section>
  )
}
