import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PantryItem } from '../../domain/PantryItem'
import { AddItemForm } from './AddItemForm'

const TODAY = '2026-12-12'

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

function renderEdit(onAdd = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn()
  render(
    <AddItemForm
      initialItem={MILK}
      onAdd={onAdd}
      onClose={onClose}
      getToday={() => TODAY}
    />,
  )
  return { onAdd, onClose }
}

describe('AddItemForm in edit mode (initialItem given)', () => {
  // The heading tells the user they are editing, not adding.
  it('shows an edit heading', () => {
    renderEdit()
    expect(
      screen.getByRole('heading', { name: 'Edit item' }),
    ).toBeInTheDocument()
  })

  // Every field starts with the stored item's values.
  it('is pre-filled with the item', () => {
    renderEdit()
    expect(screen.getByLabelText('Name')).toHaveValue('Milk')
    expect(screen.getByLabelText('Category (optional)')).toHaveValue('dairy')
    expect(screen.getByLabelText('Quantity')).toHaveValue('1000')
    expect(screen.getByLabelText('Unit')).toHaveValue('ml')
    expect(screen.getByLabelText('Location')).toHaveValue('fridge')
    expect(screen.getByLabelText('Expiry date (optional)')).toHaveValue(
      '2026-12-20',
    )
  })

  // Saving unchanged keeps the original added date (not today's date).
  it('submits the item with its original added date', async () => {
    const user = userEvent.setup()
    const { onAdd, onClose } = renderEdit()

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(onAdd).toHaveBeenCalledExactlyOnceWith({
      name: 'Milk',
      category: 'dairy',
      quantity: 1000,
      unit: 'ml',
      location: 'fridge',
      expiryDate: '2026-12-20',
      addedDate: '2026-12-06',
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  // Changed fields are submitted; clearing the expiry date means "no expiry".
  it('submits changed values and a cleared expiry as null', async () => {
    const user = userEvent.setup()
    const { onAdd } = renderEdit()

    await user.clear(screen.getByLabelText('Quantity'))
    await user.type(screen.getByLabelText('Quantity'), '500')
    await user.selectOptions(screen.getByLabelText('Location'), 'freezer')
    await user.clear(screen.getByLabelText('Expiry date (optional)'))
    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(onAdd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        quantity: 500,
        location: 'freezer',
        expiryDate: null,
        addedDate: '2026-12-06',
      }),
    )
  })

  // The same validation as adding: an invalid edit is not saved.
  it('does not save an invalid edit', async () => {
    const user = userEvent.setup()
    const { onAdd, onClose } = renderEdit()

    await user.clear(screen.getByLabelText('Name'))
    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(screen.getByText('Enter a name.')).toBeInTheDocument()
    expect(onAdd).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  // A failed save keeps the form open with the message.
  it('shows the save error and stays open when saving fails', async () => {
    const user = userEvent.setup()
    const { onClose } = renderEdit(vi.fn().mockRejectedValue(new Error('x')))

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save the item.',
    )
    expect(onClose).not.toHaveBeenCalled()
  })
})
