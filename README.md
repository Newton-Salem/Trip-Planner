# Smart Trip & Itinerary Planner

An offline-first trip planning application built with **React, Vite, JavaScript, and Tailwind CSS**.

The application allows users to organize trips through interactive day columns and activity cards, track trip duration and budget, move activities between days using drag and drop, and continue working even without an internet connection.

The project uses **Mock Service Worker (MSW)** to simulate backend API requests, allowing users to test loading states, server errors, conflicts, network latency, and offline synchronization without requiring a real backend.

## Features

- Create, edit, delete, and organize trip activities.
- Organize activities into different itinerary days.
- Drag and drop activities between days.
- Track total trip duration and budget.
- Search and filter activities using URL-synchronized filters.
- Undo and redo previous changes.
- Support light and dark themes.
- Support multiple currencies.
- Work offline with local data persistence.
- Synchronize queued changes when the connection is restored.
- Handle server errors and edit conflicts.
- Support keyboard shortcuts.
- Efficiently render large itineraries using list windowing.
- Accessible dialogs with keyboard focus management.

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository and navigate to the project directory:

```bash
git clone (https://github.com/Newton-Salem/Trip-Planner.git)
cd smart-trip-planner
```

Install dependencies:

```bash
npm install
```

### Available Scripts

```bash
npm run dev
```
Starts the development server.

```bash
npm run lint
```
Runs ESLint to check the code for potential issues.

```bash
npm run build
```
Creates an optimized production build and generates separate chunks for lazy-loaded components.

```bash
npm run preview
```
Serves the production build locally.

Open the URL displayed in the terminal, usually:

`http://localhost:5173`

## Testing the Application

### Seed the 500+ Activity Dataset

Click **Seed 500 activities** in the toolbar and confirm the action.

This generates a sample itinerary containing:

- 6 itinerary days.
- 500 realistic activities.
- Data persisted in localStorage.
- Windowing enabled for columns containing more than 30 activities.

The generated dataset can be used to evaluate application performance with a large number of activities.

Use **Undo** to return to the previous state.

### Testing the Mock Server (MSW)

The toolbar includes a **Fake Server Settings (MSW)** panel that allows different server conditions to be simulated.

- **Fail with HTTP 500:** Simulates a server error. The application rolls back the optimistic update and displays an error notification.
- **Conflict on Edit (HTTP 409):** Simulates an edit conflict and opens the conflict resolution modal.
- **Latency:** Adds a delay to simulated server requests to demonstrate optimistic UI behavior.
- **Offline Mode:** Open browser DevTools, navigate to Network, and select Offline. Make a change, then reconnect to test queued synchronization.

### Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Y` | Redo |
| `Ctrl/Cmd + N` | Quick add activity |

Shortcuts are ignored while typing in input fields.

Some browsers reserve `Ctrl + N` for opening a new window. In that case, use the **Add Activity** button instead.

## Architecture & Engineering Trade-offs

### 1. Component Hierarchy

The application follows a component-based architecture to keep the interface modular and maintainable.

The root `App` component manages global UI preferences and state, including the selected theme, currency, notifications, and conflict dialogs. It also wraps the application with `ErrorBoundary` and `TripProvider`.

Inside the application, `Planner` organizes the main interface through `Header`, `Toolbar`, and `ItineraryBoard`. The board renders a `DayColumn` for each active itinerary day, while each column displays its corresponding `ActivityCard` components.

Additional components, including `ActivityDetailModal`, `ConflictModal`, and `ConfirmDialog`, handle specific user interactions.

Unique identifiers are generated using UUID v4 through `crypto.randomUUID()`.

### 2. State Management and URL Synchronization

Trip data is managed centrally using `useReducer` inside `TripProvider`.

The application maintains its history using a state structure containing `past`, `present`, and `future`. This approach makes undo and redo operations easier to manage while keeping data updates predictable.

Components do not modify trip data directly. Instead, they use action helpers that dispatch reducer actions.

Search and tag filters are managed separately inside `Planner`. Their initial values are read from `URLSearchParams`, and changes are synchronized with the browser URL using `history.replaceState`.

A `popstate` listener also updates the filters when users navigate through browser history.

Keeping filters outside the main trip reducer prevents filtering from modifying the underlying trip data or its calculated totals.

### 3. Optimistic UI and Error Handling

The application uses optimistic updates to make interactions feel immediate.

All trip modifications pass through a centralized `mutate` function. It first dispatches the corresponding reducer action, allowing the interface, activity cards, duration totals, and budget calculations to update immediately.

After the local update, an API request is sent and intercepted by MSW.

If the server returns HTTP 500, the application dispatches a `ROLLBACK` action to restore the previous state and displays an error notification.

If the server returns HTTP 409, the application opens a conflict resolution modal, allowing the user to choose between **Keep My Version** and **Use Server Version**.

When the browser is offline, pending requests are stored in a localStorage queue and synchronized when the connection is restored through the `online` event or the periodic synchronization mechanism.

The default conflict strategy is Last-Write-Wins.

One trade-off is that rollback logic based on the previous history state can become complicated when multiple requests are pending simultaneously. A larger application would benefit from maintaining an independent state snapshot for each request.

Undo and redo operations are managed locally and are not synchronized with the simulated server.

### 4. Performance Optimization

Several techniques are used to improve rendering performance, especially when handling large itineraries.

- `React.memo` is used for components such as `ActivityCard` and `DayColumn` to reduce unnecessary re-renders.
- `useCallback` helps maintain stable references for event handlers.
- `useMemo` is used for expensive calculations, including grouping, filtering, and itinerary totals.
- Custom list windowing is used for columns containing more than 30 activities. Instead of rendering every card, only cards near the visible scroll position are rendered.
- Fixed card heights and padding are used to maintain the correct scrollbar size during windowing.
- `React.lazy` and `Suspense` are used to load modal components only when needed.

These decisions improve responsiveness and reduce the initial rendering workload.

A trade-off of the custom windowing implementation is that activity cards must maintain a fixed height for accurate positioning.

### 5. UI Debugging Challenge

One challenge encountered during dialog implementation involved keyboard focus management.

The focus repeatedly returned to the first input field whenever the user typed. The cause was a focus-trap effect that depended on the `onClose` callback. Since a new callback reference was created during each render, the effect ran again and refocused the first element.

The issue was addressed by storing the callback in a ref and preventing the main focus-trap effect from unnecessarily restarting. Cleanup logic was also added to remove keyboard event listeners and return focus to the element that originally opened the dialog.

This improved keyboard navigation and made dialog interactions more predictable.

## Project Structure

```text
src/
├── components/
│   ├── ItineraryBoard
│   ├── DayColumn
│   ├── ActivityCard
│   ├── ActivityDetailModal
│   ├── ConflictModal
│   └── ...
├── context/
│   ├── TripProvider.jsx
│   └── tripReducer.js
├── hooks/
│   └── useFocusTrap.js
├── mocks/
│   ├── MSW handlers
│   ├── browser worker
│   └── fake-server settings
├── services/
│   ├── api.js
│   └── storage.js
└── utils/
    ├── validators.js
    └── helpers.js

docs/
├── accessibility-audit.md
├── performance-analysis.md
└── build-output.txt
```

## Documentation

Additional project documentation and testing evidence are available in the `docs/` directory:

- **Accessibility Audit:** Accessibility testing results and screenshots.
- **Performance Analysis:** Performance profiling results and analysis using a large activity dataset.
- **Build Output:** Production build output demonstrating the generated code-split chunks.

## Technologies Used

- React
- JavaScript
- Vite
- Tailwind CSS
- React Context API
- React Hooks
- Mock Service Worker (MSW)
- localStorage
- ESLint
- HTML5 Drag and Drop API
- Browser History API
