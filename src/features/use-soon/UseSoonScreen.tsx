import { itemsExpiringSoon } from '../../domain/expiry'
import { pantryStrings } from '../pantry/strings'
import { todayIso } from '../pantry/todayIso'
import { usePantry } from '../pantry/usePantry'
import { UseSoonList } from './UseSoonList'
import { useSoonStrings } from './strings'

// How many days ahead the list looks. Fixed: there is no setting for it.
const USE_SOON_WINDOW_DAYS = 7

interface UseSoonScreenProps {
  // Supplies today's date; tests pass a fixed one.
  getToday?: () => string
}

export function UseSoonScreen({ getToday = todayIso }: UseSoonScreenProps) {
  const pantry = usePantry()

  return (
    <section>
      <h1>{useSoonStrings.title}</h1>
      {pantry.status === 'loading' && <p>{pantryStrings.loading}</p>}
      {pantry.status === 'error' && (
        <p role="alert">{pantryStrings.loadError}</p>
      )}
      {pantry.status === 'ready' && (
        <UseSoonList
          entries={itemsExpiringSoon(
            pantry.items,
            getToday(),
            USE_SOON_WINDOW_DAYS,
          )}
          days={USE_SOON_WINDOW_DAYS}
        />
      )}
    </section>
  )
}
