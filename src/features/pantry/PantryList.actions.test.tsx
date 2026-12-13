import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PantryItem } from '../../domain/PantryItem'
import { PantryList } from './PantryList'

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
const RICE: PantryItem = {
  ...MILK,
  id: 'r1',
  name: 'Rice',
  unit: 'g',
  location: 'pantry',
  expiryDate: null,
}

function renderList(onDelete = vi.fn().mockResolvedValue(undefined)) {
  const onEdit = vi.fn()
  render(
    <PantryList items={[MILK, RICE]} onEdit={onEdit} onDelete={onDelete} />,
  )
  return { onEdit, onDelete }
}

describe('PantryList actions', () => {
  // Without callbacks the list is read-only (the Use Soon screen style).
  it('shows no buttons when no callbacks are given', () => {
    render(<PantryList items={[MILK]} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  // Each row has Edit and Delete buttons named after the item, for screen readers.
  it('gives each row an Edit and a Delete button named after the item', () => {
    renderList()
    expect(screen.getByRole('button', { name: 'Edit Milk' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Delete Milk' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Edit Rice' })).toBeVisible()
  })

  // Edit hands the whole item to the screen.
  it('calls onEdit with the item', async () => {
    const user = userEvent.setup()
    const { onEdit } = renderList()
    await user.click(screen.getByRole('button', { name: 'Edit Milk' }))
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(MILK)
  })

  // Delete first asks for confirmation and deletes nothing yet.
  it('asks for confirmation before deleting', async () => {
    const user = userEvent.setup()
    const { onDelete } = renderList()

    await user.click(screen.getByRole('button', { name: 'Delete Milk' }))

    expect(screen.getByText('Delete Milk?')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Yes, delete Milk' }),
    ).toBeVisible()
    expect(onDelete).not.toHaveBeenCalled()
  })

  // Confirming deletes that item by id.
  it('deletes the item after confirming', async () => {
    const user = userEvent.setup()
    const { onDelete } = renderList()

    await user.click(screen.getByRole('button', { name: 'Delete Milk' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete Milk' }))

    expect(onDelete).toHaveBeenCalledExactlyOnceWith('m1')
  })

  // Cancel backs out and the normal buttons return.
  it('cancels the confirmation without deleting', async () => {
    const user = userEvent.setup()
    const { onDelete } = renderList()

    await user.click(screen.getByRole('button', { name: 'Delete Milk' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onDelete).not.toHaveBeenCalled()
    expect(screen.queryByText('Delete Milk?')).toBeNull()
    expect(screen.getByRole('button', { name: 'Delete Milk' })).toBeVisible()
  })

  // A failed delete shows a message and keeps the item.
  it('shows an error when deleting fails', async () => {
    const user = userEvent.setup()
    renderList(vi.fn().mockRejectedValue(new Error('x')))

    await user.click(screen.getByRole('button', { name: 'Delete Milk' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete Milk' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete the item.',
    )
    expect(screen.getByText('Milk')).toBeInTheDocument()
  })
})
