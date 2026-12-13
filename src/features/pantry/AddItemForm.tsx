import { useId, useState, type FormEvent } from 'react'
import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'
import {
  MAX_CATEGORY_LENGTH,
  MAX_NAME_LENGTH,
  validatePantryItem,
  type PantryItemErrors,
  type PantryItemInput,
} from '../../domain/validatePantryItem'
import { pantryStrings } from './strings'
import { todayIso } from './todayIso'

const EMPTY_INPUT: PantryItemInput = {
  name: '',
  category: '',
  quantity: '',
  unit: '',
  location: '',
  expiryDate: '',
}

interface AddItemFormProps {
  // When given, the form edits this item: it starts pre-filled, shows an edit
  // heading, and keeps the item's original added date. onAdd then receives the
  // changed values (the screen adds the id and stores them).
  initialItem?: PantryItem
  // Stores the item. A rejected promise shows the "could not save" message.
  onAdd: (item: NewPantryItem) => Promise<unknown>
  // Called after a successful save and when the user cancels.
  onClose: () => void
  // Supplies today's date; tests pass a fixed one.
  getToday?: () => string
}

// The add-item form. It keeps the typed text as-is, hands it to the domain
// validator on submit, and shows the validator's error codes as messages.
function inputFromItem(item: PantryItem): PantryItemInput {
  return {
    name: item.name,
    category: item.category,
    quantity: String(item.quantity),
    unit: item.unit,
    location: item.location,
    expiryDate: item.expiryDate ?? '',
  }
}

export function AddItemForm({
  initialItem,
  onAdd,
  onClose,
  getToday = todayIso,
}: AddItemFormProps) {
  const idPrefix = useId()
  const [input, setInput] = useState<PantryItemInput>(
    initialItem === undefined ? EMPTY_INPUT : inputFromItem(initialItem),
  )
  const [errors, setErrors] = useState<PantryItemErrors>({})
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  function setField(field: keyof PantryItemInput, value: string) {
    setInput((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Stop the browser from reloading the page.
    event.preventDefault()
    setSaveFailed(false)

    const result = validatePantryItem(input, getToday())
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    setSaving(true)
    try {
      await onAdd(
        initialItem === undefined
          ? result.item
          : { ...result.item, addedDate: initialItem.addedDate },
      )
      onClose()
    } catch {
      setSaveFailed(true)
      setSaving(false)
    }
  }

  // One labelled field with its error message, wired for screen readers:
  // aria-invalid marks the field, aria-describedby points at the message.
  function field(
    name: keyof PantryItemInput,
    label: string,
    control: (props: ControlProps) => React.ReactNode,
  ) {
    const id = `${idPrefix}-${name}`
    const code = errors[name]
    const message =
      code === undefined
        ? undefined
        : ((pantryStrings.form.errors[name] as Record<string, string>)[code] ??
          pantryStrings.form.fallbackError)
    const errorId = `${id}-error`
    return (
      <div className="add-item-form__field">
        <label htmlFor={id}>{label}</label>
        {control({
          id,
          'aria-invalid': message !== undefined,
          'aria-describedby': message === undefined ? undefined : errorId,
        })}
        {message !== undefined && (
          <p id={errorId} className="add-item-form__error">
            {message}
          </p>
        )}
      </div>
    )
  }

  const strings = pantryStrings.form

  return (
    <form
      className="add-item-form"
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
    >
      <h2>
        {initialItem === undefined ? strings.heading : strings.editHeading}
      </h2>

      {field('name', strings.name, (props) => (
        <input
          {...props}
          type="text"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          value={input.name}
          onChange={(e) => setField('name', e.target.value)}
        />
      ))}

      {field('category', strings.category, (props) => (
        <input
          {...props}
          type="text"
          maxLength={MAX_CATEGORY_LENGTH}
          autoComplete="off"
          value={input.category}
          onChange={(e) => setField('category', e.target.value)}
        />
      ))}

      {/* type="text" with a decimal keypad: the validator, not the browser,
          decides what a valid number is. */}
      {field('quantity', strings.quantity, (props) => (
        <input
          {...props}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={input.quantity}
          onChange={(e) => setField('quantity', e.target.value)}
        />
      ))}

      {field('unit', strings.unit, (props) => (
        <select
          {...props}
          value={input.unit}
          onChange={(e) => setField('unit', e.target.value)}
        >
          <option value="">{strings.choose}</option>
          <option value="g">{strings.unitOptions.g}</option>
          <option value="ml">{strings.unitOptions.ml}</option>
          <option value="count">{strings.unitOptions.count}</option>
        </select>
      ))}

      {field('location', strings.location, (props) => (
        <select
          {...props}
          value={input.location}
          onChange={(e) => setField('location', e.target.value)}
        >
          <option value="">{strings.choose}</option>
          <option value="fridge">
            {pantryStrings.locationHeadings.fridge}
          </option>
          <option value="freezer">
            {pantryStrings.locationHeadings.freezer}
          </option>
          <option value="pantry">
            {pantryStrings.locationHeadings.pantry}
          </option>
        </select>
      ))}

      {field('expiryDate', strings.expiryDate, (props) => (
        <input
          {...props}
          type="date"
          value={input.expiryDate}
          onChange={(e) => setField('expiryDate', e.target.value)}
        />
      ))}

      {saveFailed && <p role="alert">{strings.saveError}</p>}

      <div className="add-item-form__actions">
        <button type="submit" disabled={saving}>
          {saving ? strings.saving : strings.submit}
        </button>
        <button type="button" onClick={onClose} disabled={saving}>
          {strings.cancel}
        </button>
      </div>
    </form>
  )
}

interface ControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}
