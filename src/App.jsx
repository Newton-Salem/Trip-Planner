import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Header from './components/Header.jsx';
import ItineraryBoard from './components/ItineraryBoard.jsx';
import Toast from './components/Toast.jsx';
import Toolbar from './components/Toolbar.jsx';
import { TripProvider, useTrip } from './context/TripProvider.jsx';
import { loadPreference, savePreference } from './services/storage.js';
import { filterActivities, getTripTotals } from './utils/helpers.js';

// Code splitting: these two modals are only downloaded when they are first opened
const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal.jsx'));
const ConflictModal = lazy(() => import('./components/ConflictModal.jsx'));

function ModalFallback() {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <p role="status" className="rounded bg-white p-4 text-slate-900">
        Loading dialog…
      </p>
    </div>
  );
}

// Read ?q=museum&tag=Food from the URL
function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return { query: params.get('q') ?? '', tags: params.getAll('tag') };
}

function Planner({
  theme,
  onToggleTheme,
  currency,
  onCurrencyChange,
  notify,
  conflict,
  onCloseConflict,
}) {
  const {
    data,
    loading,
    canUndo,
    canRedo,
    pending,
    addDay,
    renameDay,
    archiveDay,
    addActivity,
    updateActivity,
    deleteActivity,
    moveActivity,
    updateTrip,
    seed,
    undo,
    redo,
    keepMyVersion,
    acceptServerVersion,
  } = useTrip();

  // Local UI state (not in the global context)
  const [filters, setFilters] = useState(readFiltersFromUrl);
  const [detail, setDetail] = useState(null); // { activityId, editing, dayId }
  const [confirm, setConfirm] = useState(null); // { title, message, confirmLabel, onConfirm }
  const [moveMessage, setMoveMessage] = useState(''); // announced to screen readers

  // ----- Derived data (useMemo) -----
  const activeDays = useMemo(() => data.days.filter((d) => !d.archived), [data.days]);

  const activeActivities = useMemo(() => {
    const ids = new Set(activeDays.map((d) => d.id));
    return data.activities.filter((a) => ids.has(a.dayId));
  }, [data.activities, activeDays]);

  const totals = useMemo(() => getTripTotals(activeActivities), [activeActivities]);

  const matchCount = useMemo(
    () => filterActivities(activeActivities, filters).length,
    [activeActivities, filters],
  );

  const selectedActivity = detail?.activityId
    ? data.activities.find((a) => a.id === detail.activityId)
    : null;

  // ----- URL <-> filters synchronization -----
  // state -> URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.query) params.set('q', filters.query);
    filters.tags.forEach((tag) => params.append('tag', tag));
    const search = params.toString();
    const url = window.location.pathname + (search ? `?${search}` : '');
    if (url !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, '', url);
    }
  }, [filters]);

  // URL -> state (browser back / forward buttons)
  useEffect(() => {
    const handlePopState = () => setFilters(readFiltersFromUrl());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const toggleTag = useCallback((tag) => {
    setFilters((current) => ({
      ...current,
      tags: current.tags.includes(tag)
        ? current.tags.filter((t) => t !== tag)
        : [...current.tags, tag],
    }));
  }, []);

  const changeQuery = useCallback(
    (query) => setFilters((current) => ({ ...current, query })),
    [],
  );
  const clearFilters = useCallback(() => setFilters({ query: '', tags: [] }), []);

  // ----- Modal / dialog handlers (useCallback keeps them stable for React.memo) -----
  const openAdd = useCallback(
    (dayId) => {
      if (activeDays.length === 0) {
        notify('Add a day first, then add activities to it.', 'error');
        return;
      }
      setDetail({ activityId: null, editing: true, dayId });
    },
    [activeDays.length, notify],
  );
  const openView = useCallback((id) => setDetail({ activityId: id, editing: false }), []);
  const openEdit = useCallback((id) => setDetail({ activityId: id, editing: true }), []);
  const closeDetail = useCallback(() => setDetail(null), []);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  const askDeleteActivity = useCallback(
    (id) => {
      setConfirm({
        title: 'Delete this activity?',
        message:
          'The activity will be removed from your itinerary. You can still use Undo.',
        confirmLabel: 'Delete',
        onConfirm: () => {
          deleteActivity(id);
          setConfirm(null);
          setDetail(null);
        },
      });
    },
    [deleteActivity],
  );

  const askArchiveDay = useCallback(
    (id) => {
      setConfirm({
        title: 'Archive this day?',
        message:
          'The day and its activities will be hidden and will not count in the totals.',
        confirmLabel: 'Archive',
        onConfirm: () => {
          archiveDay(id);
          setConfirm(null);
        },
      });
    },
    [archiveDay],
  );

  const askSeed = useCallback(() => {
    setConfirm({
      title: 'Load 500 sample activities?',
      message: 'This replaces your current days and activities. You can still use Undo.',
      confirmLabel: 'Load sample data',
      onConfirm: () => {
        seed();
        setConfirm(null);
      },
    });
  }, [seed]);

  const handleMove = useCallback(
    (id, toDayId, beforeId) => {
      const message = moveActivity(id, toDayId, beforeId);
      if (message) setMoveMessage(message);
    },
    [moveActivity],
  );

  const handleSave = (values) => {
    if (detail.activityId) updateActivity(detail.activityId, values);
    else addActivity(values);
    setDetail(null);
  };

  // ----- Keyboard shortcuts: Ctrl/Cmd + Z, Y, N -----
  useEffect(() => {
    function handleKeyDown(event) {
      if (!(event.ctrlKey || event.metaKey)) return;

      // Ignore shortcuts while the user is typing in a form field or a dialog is open
      const el = document.activeElement;
      const typing =
        el &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
      if (typing || detail || confirm || conflict) return;

      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault();
        redo();
      } else if (key === 'n') {
        event.preventDefault();
        openAdd(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detail, confirm, conflict, undo, redo, openAdd]);

  // ----- Text for the aria-live regions (screen readers) -----
  const filterMessage = `${matchCount} of ${totals.count} activities match the current filters.`;
  const budgetMessage =
    totals.spent > data.trip.budget
      ? 'Warning: your trip spending is over the budget.'
      : '';

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#board"
        className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:bg-white focus:p-2 focus:text-slate-900"
      >
        Skip to the itinerary board
      </a>

      <Header
        trip={data.trip}
        totals={totals}
        currency={currency}
        onCurrencyChange={onCurrencyChange}
        theme={theme}
        onToggleTheme={onToggleTheme}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onRenameTrip={(name) => updateTrip({ name })}
        onBudgetChange={(budget) => updateTrip({ budget })}
        pending={pending}
      />

      <Toolbar
        query={filters.query}
        onQueryChange={changeQuery}
        selectedTags={filters.tags}
        onToggleTag={toggleTag}
        onClearFilters={clearFilters}
        onAddDay={() => addDay('New day')}
        onAddActivity={openAdd}
        onSeed={askSeed}
      />

      <main id="board" className="p-4">
        <ItineraryBoard
          loading={loading}
          days={activeDays}
          activities={activeActivities}
          query={filters.query}
          tags={filters.tags}
          currency={currency}
          onRenameDay={renameDay}
          onArchiveDay={askArchiveDay}
          onAddActivity={openAdd}
          onOpen={openView}
          onEdit={openEdit}
          onDelete={askDeleteActivity}
          onMove={handleMove}
        />
      </main>

      {/* Screen reader announcements */}
      <div aria-live="polite" className="sr-only">
        {filterMessage}
      </div>
      <div aria-live="polite" className="sr-only">
        {moveMessage}
      </div>
      <div aria-live="assertive" className="sr-only">
        {budgetMessage}
      </div>

      {detail && (!detail.activityId || selectedActivity) && (
        <Suspense fallback={<ModalFallback />}>
          <ActivityDetailModal
            key={detail.activityId ?? 'new'}
            activity={selectedActivity}
            days={activeDays}
            defaultDayId={detail.dayId}
            startEditing={detail.editing}
            currency={currency}
            onSave={handleSave}
            onDelete={askDeleteActivity}
            onClose={closeDetail}
          />
        </Suspense>
      )}

      {conflict && (
        <Suspense fallback={<ModalFallback />}>
          <ConflictModal
            conflict={conflict}
            days={data.days}
            onKeepMine={() => {
              keepMyVersion(conflict.local, conflict.server);
              onCloseConflict();
            }}
            onUseServer={() => {
              acceptServerVersion(conflict.server);
              onCloseConflict();
            }}
            onClose={onCloseConflict}
          />
        </Suspense>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onConfirm={confirm.onConfirm}
          onCancel={closeConfirm}
        />
      )}
    </div>
  );
}

// App keeps the user preferences and the "global UI" state (toast, conflict)
function App() {
  const [theme, setTheme] = useState(() => loadPreference('theme', 'light'));
  const [currency, setCurrency] = useState(() => loadPreference('currency', 'L.E.'));
  const [toast, setToast] = useState(null);
  const [conflict, setConflict] = useState(null);

  // Apply the theme class on <html> (and clean up when it changes)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    savePreference('theme', theme);
    return () => document.documentElement.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    savePreference('currency', currency);
  }, [currency]);

  const notify = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
  }, []);
  const closeToast = useCallback(() => setToast(null), []);
  const openConflict = useCallback((value) => setConflict(value), []);
  const closeConflict = useCallback(() => setConflict(null), []);

  return (
    <ErrorBoundary>
      <TripProvider notify={notify} onConflict={openConflict}>
        <Planner
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          currency={currency}
          onCurrencyChange={setCurrency}
          notify={notify}
          conflict={conflict}
          onCloseConflict={closeConflict}
        />
      </TripProvider>
      <Toast toast={toast} onClose={closeToast} />
    </ErrorBoundary>
  );
}

export default App;
