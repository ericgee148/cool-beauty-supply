/*
  Holiday hours "database" for Cool Beauty Supply.
  ------------------------------------------------
  The site reads this file to adjust the open/closed badge, the hours list,
  and the upcoming-holiday notice. Edit it here; no other code changes needed.

  Each entry in `recurring` repeats every year. `date` can be:
    "12-25"          → a fixed month-day
    "thanksgiving"   → 4th Thursday of November
    "easter"         → Easter Sunday (computed)
    "nth:N:DOW:M"    → Nth weekday of a month, e.g. "nth:-1:1:5" = last Monday in May
                       (N = 1..5 or -1 for last, DOW 0=Sun..6=Sat, M = 1..12)
  Hours: either  closed: true  OR  open: "9:30", close: "17:00"  (24-hour clock).

  `oneOff` is for a specific date only (YYYY-MM-DD), e.g. a snow day or an
  early close one Christmas Eve. One-off entries win over recurring ones.

  Source: confirmed by the store, 2026-11-27 ("closed on the big ones").
  Nothing was published on Google or the old site for previous years.
*/
window.CBS_HOLIDAYS = {
  recurring: [
    { name: "New Year's Day", date: "01-01", closed: true },
    { name: "Easter Sunday", date: "easter", closed: true },
    { name: "Thanksgiving", date: "thanksgiving", closed: true },
    { name: "Christmas Day", date: "12-25", closed: true }
  ],
  oneOff: [
    // { name: "Christmas Eve", date: "2026-12-24", open: "9:30", close: "17:00" }
  ]
};
