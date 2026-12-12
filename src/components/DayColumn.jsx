import { memo, useCallback, useMemo, useState } from 'react';
import ActivityCard from './ActivityCard.jsx';
import InlineEditor from './InlineEditor.jsx';
import {
  OVERPACKED_MINUTES,
  filterActivities,
  formatDuration,
  formatMoney,
  getDayTotals,
} from '../utils/helpers.js';

// Settings for the simple "windowing" (virtualization)
const ITEM_HEIGHT = 136; // card height (128px) + space between cards (8px)
const LIST_HEIGHT = 520; // visible height of the list
const EXTRA_ITEMS = 3; // extra cards rendered above and below
const VIRTUALIZE_ABOVE = 30; // only lists with more than 30 cards are windowed

function DayColumn({
  day,
  activities,
  query,
  tags,
  currency,
  dayOptions,
  onRename,
  onArchive,
  onAddActivity,
  onOpen,
  onEdit,
  onDelete,
  onMove,
}) {
  const [isOver, setIsOver] = useState(false); // drag-over highlight
  const [scrollTop, setScrollTop] = useState(0);

  // Totals use ALL cards of the day, the filter only changes what is shown
  const totals = useMemo(() => getDayTotals(activities), [activities]);
  const visible = useMemo(
    () => filterActivities(activities, { query, tags }),
    [activities, query, tags],
  );
  const overpacked = totals.minutes > OVERPACKED_MINUTES;

  // Drop on a card => insert before it. Drop on the column => put at the end.
  const handleDrop = useCallback(
    (event, beforeId = null) => {
      event.preventDefault();
      event.stopPropagation();
      setIsOver(false);
      const id = event.dataTransfer.getData('text/plain');
      if (id) onMove(id, day.id, beforeId);
    },
    [day.id, onMove],
  );

  // Windowing: render only the cards that are near the visible area
  const windowed = visible.length > VIRTUALIZE_ABOVE;
  let items = visible;
  let offset = 0;
  if (windowed) {
    const start = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - EXTRA_ITEMS);
    const end = Math.min(
      visible.length,
      Math.ceil((scrollTop + LIST_HEIGHT) / ITEM_HEIGHT) + EXTRA_ITEMS,
    );
    items = visible.slice(start, end);
    offset = start * ITEM_HEIGHT;
  }

  return (
    <section
      aria-labelledby={`day-title-${day.id}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOver(false);
      }}
      onDrop={handleDrop}
      className={`w-80 shrink-0 rounded border-2 bg-white p-3 dark:bg-slate-900 ${
        isOver
          ? 'border-blue-700 bg-blue-50 dark:border-blue-300 dark:bg-slate-800'
          : 'border-slate-300 dark:border-slate-700'
      }`}
    >
      <h2 id={`day-title-${day.id}`} className="text-base font-bold">
        <InlineEditor
          value={day.title}
          label="day"
          onSave={(title) => onRename(day.id, title)}
        />
      </h2>

      <p className="muted mt-1 text-sm">
        {formatDuration(totals.minutes)} · {formatMoney(totals.cost, currency)}
      </p>
      {overpacked && (
        <p className="mt-1 text-sm font-semibold text-red-700 dark:text-red-300">
          <span role="img" aria-label="Warning">
            ⚠️
          </span>{' '}
          Overpacked Day: more than 12 hours planned
        </p>
      )}

      <div className="mt-2 flex gap-2">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onAddActivity(day.id)}
        >
          + Activity
        </button>
        <button
          type="button"
          className="btn"
          aria-label={`Archive ${day.title}`}
          onClick={() => onArchive(day.id)}
        >
          Archive
        </button>
      </div>

      {activities.length === 0 && (
        <p className="muted mt-4 rounded border border-dashed border-slate-400 p-3 text-sm">
          No activities yet. Click “+ Activity” or drag a card here.
        </p>
      )}
      {activities.length > 0 && visible.length === 0 && (
        <p className="muted mt-4 rounded border border-dashed border-slate-400 p-3 text-sm">
          No activities match your search or filters.
        </p>
      )}

      {visible.length > 0 && (
        <div
          className="mt-3 overflow-y-auto"
          style={{ maxHeight: LIST_HEIGHT }}
          onScroll={(event) => windowed && setScrollTop(event.currentTarget.scrollTop)}
        >
          <ul
            aria-label={`Activities for ${day.title}`}
            style={
              windowed
                ? {
                    height: visible.length * ITEM_HEIGHT,
                    paddingTop: offset,
                    boxSizing: 'border-box',
                  }
                : undefined
            }
          >
            {items.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                dayOptions={dayOptions}
                currency={currency}
                onOpen={onOpen}
                onEdit={onEdit}
                onDelete={onDelete}
                onMove={onMove}
                onDropBefore={handleDrop}
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default memo(DayColumn);
