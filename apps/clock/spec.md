# Calendar
CLK-01 Show local time, date and calendar with today marked. Toggle 12/24 hours, persist the choice and refresh across midnight.

Apply specs/daily/spec.md for local state, time and accessibility. Original code and content. Verify with tests/daily.js and tests/hub.js.

CLK-02 Display settings explain that only presentation changes. Keep the v1 Boolean record and 24-hour default. Apply saved changes on Home after return and reload. Preserve the Home device-locale date and Calendar month view. Reset removes only the time format record. Preserve unreadable data unless explicitly reset. Verify tests/calendar.js.

CLK-03 Calendar retains the clock ID, paths and previous time preference. Auto, Ocean, Sage and Berry select a shared clock and date colour pair. Each follows light and dark mode. Use labelled touch buttons with aria-pressed and a visible selected style. Auto clears only the palette key. On failed writes explain that the change is temporary. Verify tests/colour.js.
