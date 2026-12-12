import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { initialState, tripReducer } from './tripReducer.js';
import { sendRequest } from '../services/api.js';
import { loadQueue, loadTrip, saveQueue, saveTrip } from '../services/storage.js';
import { createDefaultTrip, createId, generateSeedData, now } from '../utils/helpers.js';

const TripContext = createContext(null);

const SYNC_INTERVAL_MS = 45000; // background sync every 45 seconds

// notify(message, type) shows a toast. onConflict({ local, server }) opens the ConflictModal.
export function TripProvider({ children, notify, onConflict }) {
  const [state, dispatch] = useReducer(tripReducer, initialState);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(() => loadQueue().length);

  const stateRef = useRef(state); // always holds the latest state (used inside callbacks)
  const flushing = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // 1) Load saved data when the app starts (the short delay lets us show the skeleton)
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'HYDRATE', payload: loadTrip() ?? createDefaultTrip() });
      setLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  // 2) Save to localStorage every time the data changes
  useEffect(() => {
    if (!loading) saveTrip(state.present);
  }, [state.present, loading]);

  // ---------- Offline queue ----------
  const enqueue = useCallback((request) => {
    const queue = [...loadQueue(), request];
    saveQueue(queue);
    setPending(queue.length);
  }, []);

  const flushQueue = useCallback(async () => {
    if (!navigator.onLine || flushing.current) return;
    flushing.current = true;

    let queue = loadQueue();
    let sent = 0;

    while (queue.length > 0) {
      const request = queue[0];
      try {
        await sendRequest(request);
        queue = queue.slice(1);
        sent += 1;
      } catch (error) {
        if (error.status === 409) {
          queue = queue.slice(1);
          onConflict({ local: request.body, server: error.data.server });
        }
        break; // stop here, the rest is retried on the next sync
      }
    }

    saveQueue(queue);
    setPending(queue.length);
    flushing.current = false;
    if (sent > 0) notify(`Synced ${sent} offline change(s).`, 'success');
  }, [notify, onConflict]);

  // 3) Sync when the browser comes back online + every 45 seconds
  useEffect(() => {
    window.addEventListener('online', flushQueue);
    const intervalId = setInterval(flushQueue, SYNC_INTERVAL_MS);
    return () => {
      window.removeEventListener('online', flushQueue);
      clearInterval(intervalId);
    };
  }, [flushQueue]);

  // ---------- Optimistic update ----------
  // 1. change the UI right away  2. send the request  3. fix things if it fails
  const mutate = useCallback(
    async (action, request) => {
      dispatch(action);

      if (!navigator.onLine) {
        enqueue(request);
        notify('You are offline. Saved on this device, will sync later.', 'info');
        return;
      }

      try {
        await sendRequest(request);
      } catch (error) {
        if (error.status === 409) {
          onConflict({ local: request.body, server: error.data.server });
        } else if (error.status === 500) {
          dispatch({ type: 'ROLLBACK' });
          notify('Server error. Your change was reverted.', 'error');
        } else {
          enqueue(request); // network problem: try again later
          notify('Network problem. Will retry in the background.', 'info');
        }
      }
    },
    [enqueue, notify, onConflict],
  );

  // ---------- Actions used by the UI ----------
  const addDay = useCallback(
    (title) => {
      const day = {
        id: createId(),
        title,
        archived: false,
        version: 1,
        lastModifiedAt: now(),
      };
      mutate(
        { type: 'ADD_DAY', payload: day },
        { method: 'POST', url: '/api/days', body: day },
      );
    },
    [mutate],
  );

  const changeDay = useCallback(
    (id, changes) => {
      const old = stateRef.current.present.days.find((d) => d.id === id);
      if (!old) return;
      const updated = {
        ...old,
        ...changes,
        version: old.version + 1,
        lastModifiedAt: now(),
      };
      mutate(
        { type: 'UPDATE_DAY', payload: updated },
        { method: 'PUT', url: `/api/days/${id}`, body: updated },
      );
    },
    [mutate],
  );

  const renameDay = useCallback((id, title) => changeDay(id, { title }), [changeDay]);
  const archiveDay = useCallback((id) => changeDay(id, { archived: true }), [changeDay]);

  const addActivity = useCallback(
    (values) => {
      const activity = { id: createId(), ...values, version: 1, lastModifiedAt: now() };
      mutate(
        { type: 'ADD_ACTIVITY', payload: activity },
        { method: 'POST', url: '/api/activities', body: activity },
      );
    },
    [mutate],
  );

  const updateActivity = useCallback(
    (id, changes) => {
      const old = stateRef.current.present.activities.find((a) => a.id === id);
      if (!old) return;
      const updated = {
        ...old,
        ...changes,
        version: old.version + 1,
        lastModifiedAt: now(),
      };
      mutate(
        { type: 'UPDATE_ACTIVITY', payload: updated },
        { method: 'PUT', url: `/api/activities/${id}`, body: updated },
      );
    },
    [mutate],
  );

  const deleteActivity = useCallback(
    (id) => {
      mutate(
        { type: 'DELETE_ACTIVITY', payload: id },
        { method: 'DELETE', url: `/api/activities/${id}` },
      );
    },
    [mutate],
  );

  // Returns a short message (used for the screen reader announcement), or null
  const moveActivity = useCallback(
    (id, toDayId, beforeId) => {
      if (id === beforeId) return null;
      const { activities, days } = stateRef.current.present;
      const old = activities.find((a) => a.id === id);
      const day = days.find((d) => d.id === toDayId);
      if (!old || !day) return null;

      const moved = {
        ...old,
        dayId: toDayId,
        version: old.version + 1,
        lastModifiedAt: now(),
      };
      mutate(
        { type: 'MOVE_ACTIVITY', payload: { activity: moved, beforeId } },
        { method: 'PUT', url: `/api/activities/${id}`, body: moved },
      );
      return `Moved ${old.title} to ${day.title}`;
    },
    [mutate],
  );

  // Trip name / budget: saved locally only
  const updateTrip = useCallback(
    (changes) => dispatch({ type: 'UPDATE_TRIP', payload: changes }),
    [],
  );

  // Dev helper: fill the app with 500+ activities
  const seed = useCallback(() => {
    const { days, activities } = generateSeedData(500);
    dispatch({
      type: 'SEED',
      payload: { ...stateRef.current.present, days, activities },
    });
  }, []);

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const redo = useCallback(() => dispatch({ type: 'REDO' }), []);

  // ---------- Conflict resolution ----------
  const keepMyVersion = useCallback(
    (local, server) => {
      const updated = { ...local, version: server.version + 1, lastModifiedAt: now() };
      mutate(
        { type: 'UPDATE_ACTIVITY', payload: updated },
        { method: 'PUT', url: `/api/activities/${local.id}?force=1`, body: updated },
      );
    },
    [mutate],
  );

  const acceptServerVersion = useCallback(
    (server) => dispatch({ type: 'UPDATE_ACTIVITY', payload: server }),
    [],
  );

  const value = useMemo(
    () => ({
      data: state.present,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      loading,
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
    }),
    [
      state.present,
      state.past.length,
      state.future.length,
      loading,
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
    ],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const context = useContext(TripContext);
  if (!context) throw new Error('useTrip must be used inside <TripProvider>');
  return context;
}
