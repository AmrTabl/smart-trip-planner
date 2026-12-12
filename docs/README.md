# Smart Trip & Itinerary Planner

An offline-first React (Vite + Tailwind CSS) trip planner with drag-and-drop day columns, live budget and
time rollups, URL-synced filters, optimistic updates (mocked with MSW), conflict resolution and undo/redo.

## Setup

```bash
npm install
npm run dev        # development server (http://localhost:5173)
npm run lint       # ESLint + jsx-a11y, must report 0 errors
npm run build      # production build with code-split chunks
npm run preview    # serve the production build (http://localhost:4173)
```

### Seeding the 500+ activity dataset
Click **Seed 500+ (dev)** in the toolbar. It replaces the trip with 5 days and 520 activities
(400 of them in "Unscheduled Ideas", which triggers list virtualization). The data is saved to localStorage.

### Testing sync behaviour
Use the **Simulate** dropdown in the toolbar. `HTTP 500` reverts the optimistic change and shows a toast.
`HTTP 409` opens the conflict modal. Go offline in DevTools to queue changes; they are sent on the
`online` event or by the 30-second timer.

### Keyboard shortcuts
Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo, Ctrl/Cmd+N quick-add (all ignored while typing in a form field).

## Evidence (`docs/`)
- `axe-audit.png`, `axe-audit-dialog.png`: axe DevTools audit, 0 issues (page and open dialog)
- `profiler-before.png`, `profiler-500-cards.png`, `performance-analysis.md`: profiling with 520 cards
- `build-output.png`: production build showing the code-split modal chunks

## Architecture & Engineering Trade-offs

**Component hierarchy.** `App` wraps everything in `ErrorBoundary` and `TripProvider`. `Workspace`, inside
App, owns transient UI state with `useState`: search text, tag filters, theme, currency, the open modal
and the confirm dialog. It renders `Header`, `Toolbar` and `ItineraryBoard`, which renders one `DayColumn`
per active day and one memoized `ActivityCard` per activity. `ActivityDetailModal` and `ConflictModal` are
loaded with `React.lazy` inside `Suspense`, so they build into separate chunks.

**State.** All trip data lives in one `useReducer` inside `TripProvider`. The reducer is wrapped with
history (`past`, `present`, `future`), so every tracked action can be undone and redone. Components call
action helpers from the context and never dispatch directly. Ids are `crypto.randomUUID()` values, and
each day and activity carries `version` and `lastModifiedAt`. The state is saved to localStorage on every
change and loaded on startup behind a skeleton. I chose localStorage over IndexedDB for simplicity; the
cost is a quota of about 5 MB, which is enough for 500+ activities.

**URL synchronization.** Search and tag filters are ordinary component state. One effect writes them to
`URLSearchParams` with `history.replaceState`, and a second effect listens for `popstate` and reads them
back. Because filters are only derived data, they never touch the stored trip.

**Optimistic UI and rollback.** Each mutation first snapshots the reducer state, then dispatches
immediately, so daily and trip totals update at once, and only then posts to the MSW endpoint. A 500
dispatches `ROLLBACK` with the snapshot, which restores the totals too, and shows a toast. A 409 opens the
conflict modal, which compares title, cost, duration and day. "Keep My Version" force-pushes the local
copy and "Use Server Version" applies the server copy. If the browser is offline or the request fails, the
mutation is queued in storage and flushed on the `online` event or by a 30-second timer. Last-write-wins is
the default. The trade-off is that a rollback restores a whole snapshot, so a change made while a request
was in flight is lost as well.

**Performance.** `ActivityCard` is wrapped in `React.memo`, the handlers passed to it are stable
(`useCallback` and `useMemo`), and the filtered lists and per-day totals are memoized. Search uses
`useDeferredValue` so typing stays responsive. Columns with more than 30 cards use custom windowing: cards
have a fixed height, only the visible slice plus a small buffer is rendered, and padding keeps the scroll
height correct.

**UI debugging challenge.** After the first build, the axe DevTools audit reported 128 serious issues, all
the same one: list items must be contained in a `ul` or `ol`. The cause was in `DayColumn`. To make the card
list scrollable and to hold the windowing padding, I had put a `div` between the `ul` and its `li` cards,
and I had also put `role="region"` and `tabIndex` on the `ul`, which replaced its list role. I fixed it by
making the scrollable, focusable region a `div` and putting a real `ul` inside it, with the padding on the
`ul`. The next scan reported zero issues.