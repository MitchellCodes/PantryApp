import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import { AddItemForm } from './AddItemForm'
import { PantryProvider } from './PantryProvider'
import { PantryScreen } from './PantryScreen'

const TODAY = '2026-12-12'

function renderForm(onAdd = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn()
  render(<AddItemForm onAdd={onAdd} onClose={onClose} getToday={() => TODAY} />)
  return { onAdd, onClose }
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), 'Milk')
  await user.type(screen.getByLabelText('Quantity'), '1000')
  await user.selectOptions(screen.getByLabelText('Unit'), 'ml')
  await user.selectOptions(screen.getByLabelText('Location'), 'fridge')
  await user.type(screen.getByLabelText('Expiry date (optional)'), '2026-12-20')
}

describe('AddItemForm', () => {
  // A valid form hands a typed NewPantryItem to onAdd and then closes.
  it('submits a valid item and closes', async () => {
    const user = userEvent.setup()
    const { onAdd, onClose } = renderForm()
    await fillValid(user)

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(onAdd).toHaveBeenCalledExactlyOnceWith({
      name: 'Milk',
      category: '',
      quantity: 1000,
      unit: 'ml',
      location: 'fridge',
      expiryDate: '2026-12-20',
      addedDate: TODAY,
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  // An empty submit shows a message for each required field and saves nothing.
  it('shows errors for the required fields and does not save', async () => {
    const user = userEvent.setup()
    const { onAdd, onClose } = renderForm()

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(screen.getByText('Enter a name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a quantity.')).toBeInTheDocument()
    expect(screen.getByText('Choose a unit.')).toBeInTheDocument()
    expect(screen.getByText('Choose a location.')).toBeInTheDocument()
    expect(onAdd).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  // An invalid field is marked for screen readers and linked to its message.
  it('marks an invalid field and links it to its error message', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText('Quantity'), 'abc')

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    const quantity = screen.getByLabelText('Quantity')
    expect(quantity).toHaveAttribute('aria-invalid', 'true')
    expect(quantity).toHaveAccessibleDescription('Enter a number, such as 250.')
    expect(screen.getByLabelText('Name')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  // The whole-number rule for counts reaches the user as a message.
  it('rejects a fractional count', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText('Quantity'), '2.5')
    await user.selectOptions(screen.getByLabelText('Unit'), 'count')

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(
      screen.getByText('Use a whole number for a count.'),
    ).toBeInTheDocument()
  })

  // Errors disappear once the input is fixed and resubmitted.
  it('clears errors after a corrected submit', async () => {
    const user = userEvent.setup()
    const { onAdd } = renderForm()
    await user.click(screen.getByRole('button', { name: 'Save item' }))
    expect(screen.getByText('Enter a name.')).toBeInTheDocument()

    await fillValid(user)
    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(screen.queryByText('Enter a name.')).toBeNull()
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  // A storage failure keeps the form open, keeps what was typed and says so.
  it('shows a save error and stays open when saving fails', async () => {
    const user = userEvent.setup()
    const { onClose } = renderForm(vi.fn().mockRejectedValue(new Error('x')))
    await fillValid(user)

    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save the item',
    )
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Name')).toHaveValue('Milk')
    expect(screen.getByRole('button', { name: 'Save item' })).toBeEnabled()
  })

  it('closes without saving on Cancel', async () => {
    const user = userEvent.setup()
    const { onAdd, onClose } = renderForm()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onAdd).not.toHaveBeenCalled()
  })

  // Quantity and name limits are also set on the inputs themselves.
  it('limits the name length on the input', () => {
    renderForm()
    expect(screen.getByLabelText('Name')).toHaveAttribute('maxlength', '100')
  })
})

describe('PantryScreen adding an item', () => {
  // End to end with the fake store: open the form, save, and the item is listed.
  it('adds an item through the form and lists it', async () => {
    const user = userEvent.setup()
    render(
      <PantryProvider repository={new InMemoryPantryRepository()}>
        <PantryScreen />
      </PantryProvider>,
    )

    await user.click(await screen.findByRole('button', { name: 'Add item' }))
    await fillValid(user)
    await user.click(screen.getByRole('button', { name: 'Save item' }))

    expect(
      await screen.findByText(/1000 ml · Expires 2026-12-20/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save item' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add item' })).toBeInTheDocument()
  })
})
