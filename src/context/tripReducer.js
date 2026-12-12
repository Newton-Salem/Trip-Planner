// The reducer is a PURE function: (state, action) => new state.
// state = { past: [...], present: {...}, future: [...] }  (this gives us undo / redo)

const HISTORY_LIMIT = 50;

export const initialState = {
  past: [],
  present: { trip: { name: 'My Trip', budget: 0 }, days: [], activities: [] },
  future: [],
};

// Changes only the trip data (the "present" part)
function dataReducer(data, action) {
  switch (action.type) {
    case 'ADD_DAY':
      return { ...data, days: [...data.days, action.payload] };

    case 'UPDATE_DAY':
      return {
        ...data,
        days: data.days.map((d) => (d.id === action.payload.id ? action.payload : d)),
      };

    case 'ADD_ACTIVITY':
      return { ...data, activities: [...data.activities, action.payload] };

    case 'UPDATE_ACTIVITY':
      return {
        ...data,
        activities: data.activities.map((a) =>
          a.id === action.payload.id ? action.payload : a,
        ),
      };

    case 'DELETE_ACTIVITY':
      return {
        ...data,
        activities: data.activities.filter((a) => a.id !== action.payload),
      };

    case 'MOVE_ACTIVITY': {
      // Order inside a day = order inside the activities array.
      // Remove the card, then insert it before "beforeId" (or at the end).
      const { activity, beforeId } = action.payload;
      const rest = data.activities.filter((a) => a.id !== activity.id);
      const index = beforeId ? rest.findIndex((a) => a.id === beforeId) : -1;
      const activities =
        index === -1
          ? [...rest, activity]
          : [...rest.slice(0, index), activity, ...rest.slice(index)];
      return { ...data, activities };
    }

    case 'UPDATE_TRIP':
      return { ...data, trip: { ...data.trip, ...action.payload } };

    case 'SEED':
      return action.payload;

    default:
      return data;
  }
}

export function tripReducer(state, action) {
  switch (action.type) {
    // Load saved data (not an undoable action)
    case 'HYDRATE':
      return { past: [], present: action.payload, future: [] };

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return { past: [...state.past, state.present], present: next, future: rest };
    }

    // Used when the server answers 500: go back to the state before the optimistic change
    case 'ROLLBACK': {
      if (state.past.length === 0) return state;
      return {
        past: state.past.slice(0, -1),
        present: state.past[state.past.length - 1],
        future: state.future,
      };
    }

    // Every other action changes the data and is saved in the history
    default: {
      const next = dataReducer(state.present, action);
      if (next === state.present) return state;
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
      };
    }
  }
}
