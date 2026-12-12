# Smart Trip & Itinerary Planner

Offline-first React (Vite + Tailwind) trip planner with drag-and-drop days, live budget/time rollups,
URL-synced filters, optimistic updates (MSW), conflict resolution and undo/redo.

## Setup

```bash
npm install
npm run dev        # development
npm run lint       # must report 0 errors
npm run build      # production build (code-split chunks)
npm run preview    # serve the production build
```

### Seeding the 500+ activity dataset

Click **Seed 500+ (dev)** in the toolbar. It replaces the trip with 5 days and 520 activities
(400 in "Unscheduled Ideas", which triggers list virtualization). Data is saved to localStorage.

### Testing sync behaviour

Use the **Simulate** dropdown in the toolbar: `HTTP 500` reverts the optimistic change and shows a toast,
`HTTP 409` opens the Conflict modal. Go offline in DevTools to queue changes; they flush on the `online`
event or every 30 s.

## Architecture & Engineering Trade-offs

**Component hierarchy.** `App` wraps everything in `ErrorBoundary` and `TripProvider`. `Workspace`
(inside App) owns transient UI state with `useState`: search text, tag filters, theme, currency, open
modal and confirm dialog. It renders `Header`, `Toolbar` and `ItineraryBoard`, which renders one
`DayColumn` per active day and one memoized `ActivityCard` per activity. `ActivityDetailModal` and
`ConflictModal` are loaded with `React.lazy` inside `Suspense`, so they become separate chunks.

**State.** All trip data lives in one `useReducer` inside `TripProvider`. The reducer is wrapped with
history (`past`, `present`, `future`) so every tracked action can be undone or redone. Components only
call action helpers from context, never `dispatch` directly. Ids are `crypto.randomUUID()` v4 values and
every day and activity carries `version` and `lastModifiedAt`. The present state is persisted to
localStorage on every change and hydrated on load behind a skeleton. I chose localStorage over
IndexedDB for simplicity; the trade-off is a ~5 MB quota, which is enough for 500+ activities.

**URL synchronization.** Search and tag filters are plain component state. One effect writes them to
`URLSearchParams` with `history.replaceState`, and a second effect listens to `popstate` to read them
back. Filters are derived data only, so they never touch the stored trip.

**Optimistic UI and rollback.** Every mutation first snapshots the reducer state, dispatches
immediately (so daily and trip rollups update at once), then posts to the MSW endpoint. A 500 dispatches
`ROLLBACK` with the snapshot, which restores totals too, and shows a toast. A 409 opens the Conflict
modal, comparing title, cost, duration and day; "Keep My Version" force-pushes, "Use Server Version"
applies the server entity. If the browser is offline, or fetch throws, the mutation is queued in storage
and flushed on the `online` event or by a 30 s timer. Default behaviour is Last-Write-Wins. Trade-off:
a rollback restores a whole snapshot, so a change made during the request is also lost.

**Performance.** `ActivityCard` is `React.memo`; the handlers passed to it are stable (`useCallback`
/ `useMemo`), and per-day totals and filtered lists are memoized. Search uses `useDeferredValue` so typing
stays responsive. Columns with more than 30 cards use custom windowing: cards have a fixed height, only
the visible slice plus a small buffer is rendered, and padding keeps the scroll height correct.

**UI debugging challenge.** Dropping a card onto another card also fired the column's `drop` handler,
because the event bubbles, so the card was moved twice: first before the target, then to the end of the
column. I fixed it by having the card call `preventDefault()` on drop and having the column ignore the
event when `event.defaultPrevented` is true, which also lets the column clear its highlight state.
