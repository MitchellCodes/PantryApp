import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import type { PantryItem } from '../../domain/PantryItem'
import { PantryProvider } from './PantryProvider'
import { PantryScreen } from './PantryScreen'

const MILK: PantryItem = {
  id: 'm1',
  name: 'Milk',
  category: 'dairy',
  quantity: 1000,
  unit: 'ml',
  location: 'fridge',
  expiryDate: '2026-12-20',
  addedDate: '2026-12-06',
}

function renderScreen() {
  render(
    <PantryProvider repository={new InMemoryPantryRepository([MILK])}>
      <PantryScreen />
    </PantryProvider>,
  )
}

describe('PantryScreen editing and deleting', () => {
  // End to end: Edit opens the pre-filled form; saving updates the listed item.
  it('edits an item and shows the change', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Edit Milk' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Milk')
    await user.clear(screen.getByLabelText('Quantity'))
    await user.type(screen.getByLabelText('Quantity'), '500')
    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(await screen.findByText(/500 ml · Expires 2026-12-20/)).toBeVisible()
    expect(screen.queryByText(/1000 ml/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save item' })).toBeNull()
    expect(screen.getAllByText('Milk')).toHaveLength(1)
  })

  // Cancelling an edit changes nothing and closes the form.
  it('cancels an edit', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Edit Milk' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('button', { name: 'Save item' })).toBeNull()
    expect(screen.getByText(/1000 ml/)).toBeVisible()
  })

  // End to end: confirming a delete removes the item from the list.
  it('deletes an item after confirming', async () => {
    const user = userEvent.setup()
    renderScreen()

    await user.click(await screen.findByRole('button', { name: 'Delete Milk' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete Milk' }))

    expect(await screen.findByText('Your pantry is empty.')).toBeVisible()
    expect(screen.queryByText('Milk')).toBeNull()
  })
})
