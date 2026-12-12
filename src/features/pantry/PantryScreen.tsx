import { PantryList } from './PantryList'
import { pantryStrings } from './strings'
import { usePantry } from './usePantry'

export function PantryScreen() {
  const pantry = usePantry()

  return (
    <section>
      <h1>{pantryStrings.title}</h1>
      {pantry.status === 'loading' && <p>{pantryStrings.loading}</p>}
      {pantry.status === 'error' && (
        <p role="alert">{pantryStrings.loadError}</p>
      )}
      {pantry.status === 'ready' && <PantryList items={pantry.items} />}
    </section>
  )
}
