import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

// Placeholder test for the template's demo page. It proves the test setup
// works end to end; replace it when the real app shell replaces App.
describe('App', () => {
  it('increments the counter when the button is clicked', async () => {
    const user = userEvent.setup()
    render(<App />)

    const button = screen.getByRole('button', { name: /count is/i })
    expect(button).toHaveTextContent('Count is 0')

    await user.click(button)

    expect(button).toHaveTextContent('Count is 1')
  })
})
