import { pantryStrings } from './strings'

export function PantryScreen() {
  return (
    <section>
      <h1>{pantryStrings.title}</h1>
      <p>{pantryStrings.placeholder}</p>
    </section>
  )
}
