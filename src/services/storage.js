// All localStorage access is in this file.
const TRIP_KEY = 'trip-planner:data';
const QUEUE_KEY = 'trip-planner:queue';
const PREF_PREFIX = 'trip-planner:pref:';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback; // storage blocked or bad JSON
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: the app still works, it just will not persist
  }
}

export const loadTrip = () => read(TRIP_KEY, null);
export const saveTrip = (data) => write(TRIP_KEY, data);

// Queue of requests that could not be sent while offline
export const loadQueue = () => read(QUEUE_KEY, []);
export const saveQueue = (queue) => write(QUEUE_KEY, queue);

export const loadPreference = (name, fallback) => read(PREF_PREFIX + name, fallback);
export const savePreference = (name, value) => write(PREF_PREFIX + name, value);
