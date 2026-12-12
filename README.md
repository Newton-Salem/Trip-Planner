# Smart Trip & Itinerary Planner

An offline-first trip planner built with React (Vite + JavaScript) and Tailwind CSS.
Plan a trip with day columns and activity cards, see live time and budget totals, drag cards
between days, and keep working without internet. The server is faked with Mock Service Worker (MSW).

## Setup

```bash
npm install
npm run dev        # start the dev server
npm run lint       # ESLint (0 errors expected)
npm run build      # production build (shows the code-split chunks)
npm run preview    # serve the production build
```

Open the URL printed in the terminal (usually http://localhost:5173).

### Seed the 500+ activity dataset

Click **Seed 500 activities** in the toolbar and confirm. It replaces the current data with
6 days and 500 realistic activities (stored in localStorage). Columns with more than 30 cards
use windowing. You can use **Undo** to go back.

### Try the fake server

The toolbar has a "Fake server settings (MSW)" box:

- **Fail with HTTP 500**: the change is reverted and an error toast appears.
- **Conflict on edit (HTTP 409)**: editing an activity opens the conflict modal.
- **Latency**: slows the fake server so you can see the optimistic update.
- To test offline mode: DevTools > Network > Offline, make a change, then go back online.

### Keyboard shortcuts

`Ctrl/Cmd + Z` undo, `Ctrl/Cmd + Y` redo, `Ctrl/Cmd + N` quick add activity.
They are ignored while you type in an input. Some browsers reserve `Ctrl + N` for a new window;
the "Add activity" button does the same thing.

## Architecture & Engineering Trade-offs

**Component hierarchy.** `App` keeps the user preferences (theme, currency) and global UI state
(toast, conflict) in `useState`, and wraps everything in `ErrorBoundary` and `TripProvider`.
Inside, `Planner` renders `Header`, `Toolbar` and `ItineraryBoard`. The board renders one
`DayColumn` per non-archived day, and each column renders its `ActivityCard` items.
`ActivityDetailModal`, `ConflictModal` and `ConfirmDialog` are rendered next to the board.
Days and activities use UUID v4 ids from `crypto.randomUUID()`.

**State and URL synchronization.** All trip data lives in one `useReducer` inside `TripProvider`.
The state is `{ past, present, future }`, so undo and redo are just moving `present` between the
lists. Components never change data directly; they call action helpers that dispatch reducer
actions. Search and tag filters are local state in `Planner`. They start from `URLSearchParams`,
an effect writes them back with `history.replaceState`, and a `popstate` listener reads them
again. Filters never enter the reducer, so stored data and the day totals are not changed
by filtering.

**Optimistic UI and rollback.** Every change goes through one function, `mutate`. It dispatches
the reducer action first, so the card, the day totals and the budget update immediately. Then it
sends the request that MSW intercepts. On HTTP 500 it dispatches `ROLLBACK`, which restores the
state from before the change, and shows a Toast. On HTTP 409 it opens `ConflictModal` and the user
picks "Keep My Version" or "Use Server Version". If the browser is offline, the request is saved in
a localStorage queue and sent when the `online` event fires or by a 45 second timer.
Last-Write-Wins is the default because the fake server accepts the newest version.
Trade-off: `ROLLBACK` assumes the failed change is the newest history entry. That is true for
simple use, but a second edit during a slow request could confuse it. A bigger app would keep
one snapshot per request. Undo and redo are also local only and are not sent to the server.

**Performance.** `ActivityCard` and `DayColumn` use `React.memo`, the handlers passed to them use
`useCallback`, and grouping, totals and filtering use `useMemo`, so editing one card does not
re-render the other cards. A column with more than 30 cards uses custom windowing: every card has
a fixed height, so we only render the cards near the scroll position and use padding to keep the
scrollbar size correct. The trade-off is that cards must keep a fixed height. The two modals are
loaded with `React.lazy` and `Suspense`, so `npm run build` creates separate chunks for them.

**A UI debugging challenge.** <!-- REPLACE THIS PARAGRAPH with a real problem you faced. -->
While building the dialogs, the focus kept jumping back to the first field every time I typed.
The cause was my focus-trap effect: it depended on the `onClose` function, and a new function
was created on every render, so the effect ran again and refocused the first element. I fixed it
by saving `onClose` in a ref and making the main effect run only once, with cleanup that removes
the key listener and returns focus to the button that opened the dialog.

## Project structure

```
src/
  components/   UI components (ItineraryBoard, DayColumn, ActivityCard, modals, ...)
  context/      TripProvider.jsx (context + optimistic sync) and tripReducer.js
  hooks/        useFocusTrap.js (keeps Tab inside dialogs)
  mocks/        MSW handlers, browser worker, and fake-server settings
  services/     api.js (fetch wrapper) and storage.js (localStorage)
  utils/        validators.js and helpers.js (formatting, rollups, filters, seed data)
docs/           accessibility audit, performance analysis, build output
```
