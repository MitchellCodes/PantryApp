import { useEffect, useState, type ReactNode } from 'react'
import type { RecipeSource } from '../../data/recipes/RecipeSource'
import { RecipeContext, type RecipeState } from './RecipeContext'

interface RecipeProviderProps {
  // Where recipes come from. The real app passes the bundled source; tests pass a
  // fake. If it changes, the recipes are loaded again from the new one.
  source: RecipeSource
  children: ReactNode
}

// Loads the recipes once and shares them (or the failure) with the Meals screens.
export function RecipeProvider({ source, children }: RecipeProviderProps) {
  const [state, setState] = useState<RecipeState>({ status: 'loading' })

  // Runs after render and again whenever `source` changes. The function it returns is
  // the cleanup: it makes a load that finishes late (after unmounting, or after the
  // source changed) get ignored instead of overwriting newer state.
  useEffect(() => {
    let current = true
    // Back to "loading" so one source's recipes are never shown for another.
    // (Setting state at the start of an effect is deliberate here.)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ status: 'loading' })
    source.load().then(
      (book) => {
        if (current) setState({ status: 'ready', book })
      },
      (reason: unknown) => {
        if (!current) return
        const error =
          reason instanceof Error ? reason : new Error(String(reason))
        setState({ status: 'error', error })
      },
    )
    return () => {
      current = false
    }
  }, [source])

  return (
    <RecipeContext.Provider value={state}>{children}</RecipeContext.Provider>
  )
}
