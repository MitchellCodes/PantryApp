import { act, render, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { RecipeSource } from '../../data/recipes/RecipeSource'
import type { RecipeBook } from '../../domain/Recipe'
import { RecipeProvider } from './RecipeProvider'
import { useRecipes } from './useRecipes'

function bookWith(recipeId: string): RecipeBook {
  return {
    ingredients: [{ id: 'rice', name: 'Rice', aliases: [], staple: false }],
    recipes: [
      {
        id: recipeId,
        name: recipeId,
        servings: 1,
        ingredients: [{ ingredientId: 'rice', quantity: 100, unit: 'g' }],
        equipment: [],
        steps: ['Cook it.'],
      },
    ],
  }
}

// A source whose load() the test finishes by hand, so each state can be observed.
function controllableSource() {
  let resolve: (book: RecipeBook) => void = () => {}
  let reject: (reason: unknown) => void = () => {}
  const load = vi.fn(
    () =>
      new Promise<RecipeBook>((res, rej) => {
        resolve = res
        reject = rej
      }),
  )
  const source: RecipeSource = { load }
  return {
    source,
    load,
    resolve: (book: RecipeBook) => resolve(book),
    reject: (reason: unknown) => reject(reason),
  }
}

function renderRecipes(source: RecipeSource) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RecipeProvider source={source}>{children}</RecipeProvider>
  )
  return renderHook(() => useRecipes(), { wrapper })
}

describe('RecipeProvider', () => {
  // Until the source answers, the state is "loading".
  it('starts in the loading state', () => {
    const { result } = renderRecipes(controllableSource().source)
    expect(result.current).toEqual({ status: 'loading' })
  })

  it('becomes ready with the book once it has loaded', async () => {
    const controlled = controllableSource()
    const { result } = renderRecipes(controlled.source)

    await act(async () => {
      controlled.resolve(bookWith('first'))
    })

    expect(result.current).toEqual({ status: 'ready', book: bookWith('first') })
  })

  // A source failure (including invalid data) becomes the error state.
  it('becomes an error when loading fails', async () => {
    const controlled = controllableSource()
    const { result } = renderRecipes(controlled.source)
    const failure = new Error('recipes are broken')

    await act(async () => {
      controlled.reject(failure)
    })

    expect(result.current).toEqual({ status: 'error', error: failure })
  })

  // Something thrown that is not an Error object is still reported as an Error.
  it('wraps a rejection that is not an Error', async () => {
    const controlled = controllableSource()
    const { result } = renderRecipes(controlled.source)

    await act(async () => {
      controlled.reject('just text')
    })

    expect(result.current.status).toBe('error')
    const state = result.current
    expect(state.status === 'error' && state.error.message).toBe('just text')
  })

  // The recipes are loaded once, not on every render.
  it('loads only once for one source', async () => {
    const controlled = controllableSource()
    const { rerender } = renderRecipes(controlled.source)
    await act(async () => {
      controlled.resolve(bookWith('first'))
    })
    rerender()
    expect(controlled.load).toHaveBeenCalledTimes(1)
  })

  // If the source is replaced while the first load is still running, the first
  // load's late answer must not overwrite the new source's recipes.
  it('ignores a late answer from a source that was replaced', async () => {
    const first = controllableSource()
    const second = controllableSource()
    let current: RecipeSource = first.source
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RecipeProvider source={current}>{children}</RecipeProvider>
    )
    const { result, rerender } = renderHook(() => useRecipes(), { wrapper })

    current = second.source
    rerender()
    expect(result.current).toEqual({ status: 'loading' })

    await act(async () => {
      second.resolve(bookWith('second'))
    })
    await act(async () => {
      first.resolve(bookWith('first'))
    })

    expect(result.current).toEqual({
      status: 'ready',
      book: bookWith('second'),
    })
  })

  // A load that finishes after the provider is gone must not try to update it.
  it('does not update after it has been removed', async () => {
    const controlled = controllableSource()
    function Probe() {
      return <p>{useRecipes().status}</p>
    }
    const { unmount } = render(
      <RecipeProvider source={controlled.source}>
        <Probe />
      </RecipeProvider>,
    )
    expect(screen.getByText('loading')).toBeInTheDocument()

    unmount()
    await act(async () => {
      controlled.resolve(bookWith('late'))
    })
    // Nothing to assert on screen: the test passes if no error or warning is raised.
    expect(controlled.load).toHaveBeenCalledTimes(1)
  })
})

describe('useRecipes', () => {
  it('throws a clear error outside a RecipeProvider', () => {
    expect(() => renderHook(() => useRecipes())).toThrow(
      'useRecipes must be used inside a RecipeProvider',
    )
  })
})
