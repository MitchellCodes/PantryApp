import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Recipe } from '../../domain/Recipe'
import type { RecipeSuggestion } from '../../domain/suggestRecipes'
import { RecipeCard } from './RecipeCard'

const RECIPE: Recipe = {
  id: 'egg-fried-rice',
  name: 'Egg fried rice',
  servings: 2,
  ingredients: [
    { ingredientId: 'rice', quantity: 200, unit: 'g' },
    { ingredientId: 'egg', quantity: 2, unit: 'count' },
    { ingredientId: 'oil', quantity: 15, unit: 'ml' },
  ],
  equipment: ['stovetop', 'rice-cooker'],
  steps: ['Cook the rice.', 'Fry the egg.', 'Stir it all together.'],
}

const NAMES = new Map([
  ['rice', 'Rice'],
  ['egg', 'Egg'],
  ['oil', 'Cooking oil'],
])

function suggestionFor(recipe: Recipe): RecipeSuggestion {
  return {
    recipe,
    score: 1,
    coverage: 1,
    have: [],
    missing: [],
    short: [],
    unknownAmount: [],
    expiringUsed: [],
  }
}

// The card is controlled (the screen decides which card is open), so these tests
// give it a small stand-in that holds the open state, like the screen does.
function Harness({ recipe }: { recipe: Recipe }) {
  const [open, setOpen] = useState(false)
  return (
    <ul>
      <RecipeCard
        suggestion={suggestionFor(recipe)}
        ingredientNames={NAMES}
        open={open}
        onToggle={() => {
          setOpen(!open)
        }}
      />
    </ul>
  )
}

function renderCard(recipe: Recipe = RECIPE) {
  const user = userEvent.setup()
  render(<Harness recipe={recipe} />)
  return user
}

describe('RecipeCard details', () => {
  // Closed by default so the list stays short; the button says what it does.
  it('hides the details until "Show steps" is pressed', () => {
    renderCard()
    const button = screen.getByRole('button', { name: 'Show steps' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('list', { name: 'Steps' })).toBeNull()
    expect(screen.queryByText(/Fry the egg/)).toBeNull()
  })

  it('shows the steps in order, numbered, when opened', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('button', { name: 'Show steps' }))

    const steps = screen.getByRole('list', { name: 'Steps' })
    expect(steps.tagName).toBe('OL')
    expect(
      within(steps)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Cook the rice.', 'Fry the egg.', 'Stir it all together.'])
  })

  // Every ingredient with its amount, staples included (the card's count ignores
  // them, but a cook still needs to know about the oil). Counts have no unit word.
  it('lists every ingredient with its amount', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('button', { name: 'Show steps' }))

    const list = screen.getByRole('list', { name: 'Ingredients' })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Rice: 200 g', 'Egg: 2', 'Cooking oil: 15 ml'])
  })

  it('shows the servings and the equipment needed', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('button', { name: 'Show steps' }))
    expect(screen.getByText('Serves 2')).toBeInTheDocument()
    expect(screen.getByText('Needs: Stovetop, Rice cooker')).toBeInTheDocument()
  })

  it('says no equipment is needed for a no-cook recipe', async () => {
    const user = renderCard({ ...RECIPE, equipment: [] })
    await user.click(screen.getByRole('button', { name: 'Show steps' }))
    expect(screen.getByText('No equipment needed')).toBeInTheDocument()
  })

  it('closes again with "Hide steps"', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('button', { name: 'Show steps' }))
    const hide = screen.getByRole('button', { name: 'Hide steps' })
    expect(hide).toHaveAttribute('aria-expanded', 'true')

    await user.click(hide)
    expect(
      screen.getByRole('button', { name: 'Show steps' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Steps' })).toBeNull()
  })

  // The whole card is a click target, not just the button.
  it('opens when the card is clicked anywhere outside the button', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('heading', { name: 'Egg fried rice' }))
    expect(screen.getByRole('list', { name: 'Steps' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Hide steps' }),
    ).toBeInTheDocument()
  })

  it('closes when the card is clicked again', async () => {
    const user = renderCard()
    const heading = screen.getByRole('heading', { name: 'Egg fried rice' })
    await user.click(heading)
    await user.click(heading)
    expect(screen.queryByRole('list', { name: 'Steps' })).toBeNull()
  })

  // The button sits inside the card: one press must toggle once, not twice.
  it('toggles only once when the button itself is clicked', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('button', { name: 'Show steps' }))
    expect(screen.getByRole('list', { name: 'Steps' })).toBeInTheDocument()
  })

  // Clicking in the opened details (for example to select a step's text) leaves it open.
  it('stays open when the opened details are clicked', async () => {
    const user = renderCard()
    await user.click(screen.getByRole('button', { name: 'Show steps' }))
    await user.click(screen.getByText('Fry the egg.'))
    await user.click(screen.getByText('Serves 2'))
    expect(screen.getByRole('list', { name: 'Steps' })).toBeInTheDocument()
  })
})
