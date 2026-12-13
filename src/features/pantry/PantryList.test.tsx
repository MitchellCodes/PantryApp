import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import type { PantryItem } from '../../domain/PantryItem'
import { PantryList } from './PantryList'
import { PantryProvider } from './PantryProvider'
import { PantryScreen } from './PantryScreen'

function item(overrides: Partial<PantryItem>): PantryItem {
  return {
    id: 'x',
    name: 'Milk',
    category: 'dairy',
    quantity: 1000,
    unit: 'ml',
    location: 'fridge',
    expiryDate: '2026-12-10',
    addedDate: '2026-12-06',
    ...overrides,
  }
}

describe('PantryList', () => {
  // With nothing stored, one friendly message replaces the groups.
  it('shows an empty message when there are no items', () => {
    render(<PantryList items={[]} />)
    expect(screen.getByText('Your pantry is empty.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })

  // Items appear under the heading for their own location only.
  it('groups items under their location', () => {
    render(
      <PantryList
        items={[
          item({ id: '1', name: 'Milk', location: 'fridge' }),
          item({ id: '2', name: 'Peas', location: 'freezer' }),
          item({ id: '3', name: 'Rice', location: 'pantry' }),
        ]}
      />,
    )
    const fridge = screen.getByRole('region', { name: 'Fridge' })
    const freezer = screen.getByRole('region', { name: 'Freezer' })
    expect(within(fridge).getByText('Milk')).toBeInTheDocument()
    expect(within(fridge).queryByText('Peas')).toBeNull()
    expect(within(freezer).getByText('Peas')).toBeInTheDocument()
  })

  // A location with no items still shows its heading, with a short note.
  it('keeps a heading for a location with no items', () => {
    render(<PantryList items={[item({ id: '1', location: 'fridge' })]} />)
    const freezer = screen.getByRole('region', { name: 'Freezer' })
    expect(within(freezer).getByText('Nothing here yet.')).toBeInTheDocument()
  })

  // Within a group, items are sorted by name.
  it('sorts items by name within a group', () => {
    render(
      <PantryList
        items={[
          item({ id: '1', name: 'Yogurt' }),
          item({ id: '2', name: 'Butter' }),
        ]}
      />,
    )
    const fridge = screen.getByRole('region', { name: 'Fridge' })
    const names = within(fridge)
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    expect(names[0]).toContain('Butter')
    expect(names[1]).toContain('Yogurt')
  })

  // Quantity, unit and expiry are all visible; no date reads as "No expiry date".
  it('shows quantity, unit and expiry or no-expiry text', () => {
    render(
      <PantryList
        items={[
          item({
            id: '1',
            name: 'Milk',
            quantity: 500,
            expiryDate: '2026-12-10',
          }),
          item({
            id: '2',
            name: 'Salt',
            quantity: 1,
            unit: 'count',
            expiryDate: null,
            location: 'pantry',
          }),
        ]}
      />,
    )
    expect(screen.getByText(/500 ml · Expires 2026-12-10/)).toBeInTheDocument()
    expect(screen.getByText(/1 × · No expiry date/)).toBeInTheDocument()
  })
})

describe('PantryScreen', () => {
  // Loading first, then the stored items, through the real provider and fake store.
  it('shows loading, then the items', async () => {
    render(
      <PantryProvider
        repository={
          new InMemoryPantryRepository([item({ id: '1', name: 'Milk' })])
        }
      >
        <PantryScreen />
      </PantryProvider>,
    )
    expect(screen.getByText('Loading your pantry…')).toBeInTheDocument()
    expect(await screen.findByText('Milk')).toBeInTheDocument()
  })
})
