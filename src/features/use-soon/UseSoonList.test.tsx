// Tests for UseSoonList, written BEFORE the component and waiting for the developer's
// approval. Each test has its own comment saying what rule it pins down.
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { PantryItem } from '../../domain/PantryItem'
import { UseSoonList } from './UseSoonList'

function item(overrides: Partial<PantryItem> & { id: string }): PantryItem {
  return {
    name: 'Milk',
    category: 'dairy',
    quantity: 1000,
    unit: 'ml',
    location: 'fridge',
    expiryDate: '2026-12-15',
    addedDate: '2026-12-01',
    ...overrides,
  }
}

// An entry with only the fields a test cares about.
function entry(id: string, daysLeft: number, name = 'Milk') {
  return { item: item({ id, name }), daysLeft }
}

describe('UseSoonList empty state', () => {
  // With no entries at all, the sections disappear and a single message replaces
  // them. The message names the user's window (the `days` prop). No headings and no
  // list should be on screen.
  it('shows one message that names the window and no sections', () => {
    render(<UseSoonList entries={[]} days={7} />)
    expect(
      screen.getByText('Nothing is expiring in the next 7 days.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryByRole('list')).toBeNull()
  })

  // A window of exactly 1 reads "the next day", not "the next 1 days" or "1 day".
  it('uses the singular for a 1-day window', () => {
    render(<UseSoonList entries={[]} days={1} />)
    expect(
      screen.getByText('Nothing is expiring in the next day.'),
    ).toBeInTheDocument()
  })
})

describe('UseSoonList sections', () => {
  // Entries are split into four sections by their daysLeft: "Expired" (below 0),
  // "Today" (0), "Tomorrow" (1) and "Within 7 days" (2 up to the window). Each section
  // is a region labelled by its own heading, and each entry appears in exactly one.
  it('puts each entry under the section for its daysLeft', () => {
    render(
      <UseSoonList
        entries={[
          entry('a', -2, 'Spinach'),
          entry('b', 0, 'Bread'),
          entry('c', 1, 'Yogurt'),
          entry('d', 5, 'Cheese'),
        ]}
        days={7}
      />,
    )
    const expired = screen.getByRole('region', { name: 'Expired' })
    const today = screen.getByRole('region', { name: 'Today' })
    const tomorrow = screen.getByRole('region', { name: 'Tomorrow' })
    const within7 = screen.getByRole('region', { name: 'Within 7 days' })
    expect(within(expired).getByText('Spinach')).toBeInTheDocument()
    expect(within(today).getByText('Bread')).toBeInTheDocument()
    expect(within(tomorrow).getByText('Yogurt')).toBeInTheDocument()
    expect(within(within7).getByText('Cheese')).toBeInTheDocument()
    expect(within(expired).queryByText('Bread')).toBeNull()
    expect(within(today).queryByText('Yogurt')).toBeNull()
    expect(within(tomorrow).queryByText('Cheese')).toBeNull()
  })

  // The sections always appear in the same order, most urgent first: Expired, Today,
  // Tomorrow, then the "Within N days" section. Checked through the h2 headings.
  it('shows the sections in order: Expired, Today, Tomorrow, Within N days', () => {
    render(
      <UseSoonList
        entries={[entry('a', -1), entry('b', 0), entry('c', 1), entry('d', 3)]}
        days={7}
      />,
    )
    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(headings).toEqual(['Expired', 'Today', 'Tomorrow', 'Within 7 days'])
  })

  // The last section's heading uses the user's chosen number of days from the
  // settings (the `days` prop), not a fixed 7. Here a 14-day window gives
  // "Within 14 days".
  it('names the last section after the chosen window', () => {
    render(<UseSoonList entries={[entry('a', 10)]} days={14} />)
    expect(
      screen.getByRole('region', { name: 'Within 14 days' }),
    ).toBeInTheDocument()
  })

  // A section with no entries is not shown at all: no heading and no "nothing here"
  // message. With entries only for today and day 4, only those two sections exist, and
  // the overall empty message (which is for a completely empty list) is absent.
  it('hides sections that have no entries, with no empty message', () => {
    render(<UseSoonList entries={[entry('a', 0), entry('b', 4)]} days={7} />)
    expect(screen.queryByRole('region', { name: 'Expired' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Tomorrow' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Today' })).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Within 7 days' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Nothing/)).toBeNull()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2)
  })

  // Boundary between "Tomorrow" (daysLeft 1) and "Within N days": an item that
  // expires in 2 days is the first one that belongs in "Within N days". The window is
  // 3 here, so the heading must read "Within 3 days".
  it('puts an item expiring in 2 days in the "Within N days" section', () => {
    render(<UseSoonList entries={[entry('a', 2, 'Eggs')]} days={3} />)
    const last = screen.getByRole('region', { name: 'Within 3 days' })
    expect(within(last).getByText('Eggs')).toBeInTheDocument()
  })

  // The "Expired" section lists the item that is furthest past its date first,
  // whatever order the entries were given in. That is ascending daysLeft: -5, -4, -2
  // means 5 days past, then 4, then 2. Here the entries are given as -4, -2, -5, so
  // the 5-days-past item must jump to the top.
  it('sorts the Expired section with the most overdue item first', () => {
    render(
      <UseSoonList
        entries={[
          entry('a', -4, 'Spinach'),
          entry('b', -2, 'Bread'),
          entry('c', -5, 'Chicken'),
        ]}
        days={7}
      />,
    )
    const section = screen.getByRole('region', { name: 'Expired' })
    const names = within(section)
      .getAllByRole('listitem')
      .map((row) => within(row).getByText(/Spinach|Bread|Chicken/).textContent)
    expect(names).toEqual(['Chicken', 'Spinach', 'Bread'])
  })

  // The "Within N days" section lists the closest date first, whatever order the
  // entries were given in. This is also ascending daysLeft: 2, 4, 5 means 2 days from
  // expiry, then 4, then 5. Here the 5-day item is given before the 2-day and 4-day
  // ones, and must end up last.
  it('sorts the "Within N days" section by closest date', () => {
    render(
      <UseSoonList
        entries={[
          entry('a', 5, 'Cheese'),
          entry('b', 2, 'Eggs'),
          entry('c', 4, 'Apples'),
        ]}
        days={7}
      />,
    )
    const section = screen.getByRole('region', { name: 'Within 7 days' })
    const names = within(section)
      .getAllByRole('listitem')
      .map((row) => within(row).getByText(/Cheese|Eggs|Apples/).textContent)
    expect(names).toEqual(['Eggs', 'Apples', 'Cheese'])
  })

  // Items that expire on the same day keep the order they were given in (the domain
  // function already put them in name order), so the sort must not shuffle ties.
  // "Zucchini" is given before "Apples" and both are 3 days away, so it stays first.
  // Checked in the "Within N days" section; the Expired section uses the same sort.
  it('keeps the given order for entries with the same date', () => {
    render(
      <UseSoonList
        entries={[entry('a', 3, 'Zucchini'), entry('b', 3, 'Apples')]}
        days={7}
      />,
    )
    const section = screen.getByRole('region', { name: 'Within 7 days' })
    const names = within(section)
      .getAllByRole('listitem')
      .map((row) => within(row).getByText(/Zucchini|Apples/).textContent)
    expect(names).toEqual(['Zucchini', 'Apples'])
  })
})

describe('UseSoonList rows', () => {
  // Each row shows the item's name, its quantity with the unit label (the same
  // labels the Pantry list uses: "ml" for ml, "×" for count) and its location by
  // its display name ("Fridge", "Pantry").
  it('shows name, quantity with unit, and location for each entry', () => {
    render(
      <UseSoonList
        entries={[
          {
            item: item({
              id: 'a',
              name: 'Milk',
              quantity: 500,
              unit: 'ml',
              location: 'fridge',
            }),
            daysLeft: 3,
          },
          {
            item: item({
              id: 'b',
              name: 'Eggs',
              quantity: 6,
              unit: 'count',
              location: 'pantry',
            }),
            daysLeft: 4,
          },
        ]}
        days={7}
      />,
    )
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]).getByText('Milk')).toBeInTheDocument()
    expect(within(rows[0]).getByText(/500 ml/)).toBeInTheDocument()
    expect(within(rows[0]).getByText(/Fridge/)).toBeInTheDocument()
    expect(within(rows[1]).getByText('Eggs')).toBeInTheDocument()
    expect(within(rows[1]).getByText(/6 ×/)).toBeInTheDocument()
    expect(within(rows[1]).getByText(/Pantry/)).toBeInTheDocument()
  })

  // Rows in the Expired section say how long ago the item expired, because the
  // heading cannot ("Expired" alone does not tell yesterday from last month), and
  // rows in the "Within N days" section say how far away the date is. One test per
  // row of the table below: each renders a single entry with the given daysLeft and
  // checks the exact label text. The -1 row checks the singular "1 day ago". %i and
  // %s in the test name are filled from the row, so a failure shows which daysLeft
  // produced the wrong label.
  it.each([
    [-3, 'Expired 3 days ago'],
    [-1, 'Expired 1 day ago'],
    [2, 'Expires in 2 days'],
    [7, 'Expires in 7 days'],
  ])('labels daysLeft %i as "%s"', (daysLeft, label) => {
    render(<UseSoonList entries={[entry('a', daysLeft)]} days={7} />)
    expect(screen.getByText(label)).toBeInTheDocument()
  })

  // Rows in the Today and Tomorrow sections have no expiry label at all, because the
  // section heading already says it ("Expires today" under "Today" would be
  // redundant). The headings are still there; only the per-row text is missing. The
  // regex matches both label wordings ("Expires today", "Expires tomorrow") and so
  // would catch either one coming back.
  it('shows no expiry label on rows in the Today and Tomorrow sections', () => {
    render(<UseSoonList entries={[entry('a', 0), entry('b', 1)]} days={7} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByText(/^Expires /)).toBeNull()
    expect(screen.getByRole('region', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Tomorrow' })).toBeInTheDocument()
  })

  // Only expired rows get data-status="expired", which CSS uses to colour them.
  // Colour is never the only signal: the "Expired" heading and the "ago" label say it.
  // Today and later rows must not get the attribute.
  it('flags only expired rows with data-status="expired"', () => {
    render(
      <UseSoonList
        entries={[
          entry('a', -1, 'Old'),
          entry('b', 0, 'Today'),
          entry('c', 3, 'Later'),
        ]}
        days={7}
      />,
    )
    const rows = screen.getAllByRole('listitem')
    expect(rows[0]).toHaveAttribute('data-status', 'expired')
    expect(rows[1]).not.toHaveAttribute('data-status', 'expired')
    expect(rows[2]).not.toHaveAttribute('data-status', 'expired')
  })
})
