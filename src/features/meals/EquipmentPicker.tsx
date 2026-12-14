import { useState } from 'react'
import { EQUIPMENT, type Equipment } from '../../domain/Recipe'
import { mealsStrings } from './strings'

interface EquipmentPickerProps {
  // The ticked equipment.
  equipment: readonly Equipment[]
  onToggle: (item: Equipment) => void
  // Whether the section starts open (a first visit) or closed.
  startOpen: boolean
}

// A collapsible "I have:" checklist. The button shows how many are ticked, so the
// filter is visible even when the section is closed.
export function EquipmentPicker({
  equipment,
  onToggle,
  startOpen,
}: EquipmentPickerProps) {
  const [open, setOpen] = useState(startOpen)

  return (
    <div className="equipment-picker">
      <button
        type="button"
        className="equipment-picker__toggle"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        {mealsStrings.equipmentSummary(equipment.length, EQUIPMENT.length)}
      </button>
      {open && (
        <fieldset className="equipment-picker__group">
          <legend>{mealsStrings.equipmentGroup}</legend>
          {EQUIPMENT.map((item) => (
            <label key={item} className="equipment-picker__option">
              <input
                type="checkbox"
                checked={equipment.includes(item)}
                onChange={() => {
                  onToggle(item)
                }}
              />
              {mealsStrings.equipmentLabels[item]}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
