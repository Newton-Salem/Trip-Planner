import { memo } from 'react';
import { formatDuration, formatMoney } from '../utils/helpers.js';

// React.memo: the card only re-renders when one of its props changes.
function ActivityCard({
  activity,
  dayOptions,
  currency,
  onOpen,
  onEdit,
  onDelete,
  onMove,
  onDropBefore,
}) {
  function handleDragStart(event) {
    event.dataTransfer.setData('text/plain', activity.id);
    event.dataTransfer.effectAllowed = 'move';
  }

  return (
    <li
      draggable
      onDragStart={handleDragStart}
      onDragOver={(event) => event.preventDefault()} // allow dropping on a card
      onDrop={(event) => onDropBefore(event, activity.id)}
      className="mb-2 flex h-32 cursor-grab flex-col justify-between overflow-hidden rounded border border-slate-300 bg-slate-50 p-2 dark:border-slate-600 dark:bg-slate-800"
    >
      <h3 className="truncate text-sm font-semibold">{activity.title}</h3>
      <p className="muted text-xs">
        {formatDuration(activity.duration)} · {formatMoney(activity.cost, currency)}
      </p>
      <div className="flex h-6 flex-wrap gap-1 overflow-hidden">
        {activity.tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn px-2 py-0.5 text-xs"
          aria-label={`View details of ${activity.title}`}
          onClick={() => onOpen(activity.id)}
        >
          View
        </button>
        <button
          type="button"
          className="btn px-2 py-0.5 text-xs"
          aria-label={`Edit ${activity.title}`}
          onClick={() => onEdit(activity.id)}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn px-2 py-0.5 text-xs"
          aria-label={`Delete ${activity.title}`}
          onClick={() => onDelete(activity.id)}
        >
          Delete
        </button>
        <select
          className="input w-auto min-w-0 flex-1 px-1 py-0.5 text-xs"
          aria-label={`Move ${activity.title} to another day`}
          value=""
          onChange={(event) => {
            if (event.target.value) onMove(activity.id, event.target.value, null);
          }}
        >
          <option value="">Move to…</option>
          {dayOptions
            .filter((day) => day.id !== activity.dayId)
            .map((day) => (
              <option key={day.id} value={day.id}>
                {day.title}
              </option>
            ))}
        </select>
      </div>
    </li>
  );
}

export default memo(ActivityCard);
