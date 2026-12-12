# Performance analysis (500+ cards) — DRAFT: replace the bracketed values with your measurements

With 520 seeded activities, the first profile showed that all 400 cards in "Unscheduled Ideas" mounted at
once, taking [X] ms to commit, and every keystroke in the search box re-rendered every card [Y] times.
Two things were responsible: the large number of mounted DOM nodes, and new callback and array
identities on each render defeating memoization.

I applied four optimizations. First, custom windowing in `DayColumn` renders only the visible cards plus
a buffer once a column has more than 30 cards, which reduced mounted cards from 400 to about [Z].
Second, `ActivityCard` is wrapped in `React.memo`, and the handlers passed to it come from
`useCallback`/`useMemo`, so editing one card re-renders only that card. Third, filtering and per-day totals
are computed in `useMemo`, and search input uses `useDeferredValue` so typing stays responsive while the
list updates at lower priority. Fourth, the activity and conflict modals are lazy-loaded, which keeps them
out of the initial bundle.

After the changes, a search keystroke commits in [A] ms instead of [B] ms. Remaining cost is mostly the
filter pass over all 520 activities, which is linear and acceptable at this size.
