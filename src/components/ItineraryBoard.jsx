import { useMemo } from 'react';
import DayColumn from './DayColumn.jsx';

function BoardSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex gap-4">
      <span className="sr-only">Loading your trip…</span>
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="h-96 w-80 shrink-0 animate-pulse rounded bg-slate-300 dark:bg-slate-800"
        />
      ))}
    </div>
  );
}

function ItineraryBoard({
  loading,
  days,
  activities,
  query,
  tags,
  currency,
  onRenameDay,
  onArchiveDay,
  onAddActivity,
  onOpen,
  onEdit,
  onDelete,
  onMove,
}) {
  // Group the cards by day once, instead of filtering inside every column
  const byDay = useMemo(() => {
    const groups = {};
    days.forEach((day) => {
      groups[day.id] = [];
    });
    activities.forEach((activity) => groups[activity.dayId]?.push(activity));
    return groups;
  }, [days, activities]);

  const dayOptions = useMemo(
    () => days.map((d) => ({ id: d.id, title: d.title })),
    [days],
  );

  if (loading) return <BoardSkeleton />;

  if (days.length === 0) {
    return (
      <p className="muted rounded border border-dashed border-slate-400 p-6 text-center">
        No days yet. Click “Add day” to start planning your trip.
      </p>
    );
  }

  return (
    <div className="flex items-start gap-4 overflow-x-auto pb-4">
      {days.map((day) => (
        <DayColumn
          key={day.id}
          day={day}
          activities={byDay[day.id]}
          query={query}
          tags={tags}
          currency={currency}
          dayOptions={dayOptions}
          onRename={onRenameDay}
          onArchive={onArchiveDay}
          onAddActivity={onAddActivity}
          onOpen={onOpen}
          onEdit={onEdit}
          onDelete={onDelete}
          onMove={onMove}
        />
      ))}
    </div>
  );
}

export default ItineraryBoard;
