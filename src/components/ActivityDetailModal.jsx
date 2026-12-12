import { useEffect, useRef, useState } from 'react';
import useFocusTrap from '../hooks/useFocusTrap.js';
import { TAGS, formatDuration, formatMoney } from '../utils/helpers.js';
import { validateActivity } from '../utils/validators.js';

// One modal for: view an activity, edit it, or add a new one (activity = null).
function ActivityDetailModal({
  activity,
  days,
  defaultDayId,
  startEditing,
  currency,
  onSave,
  onDelete,
  onClose,
}) {
  const dialogRef = useFocusTrap(onClose);
  const titleRef = useRef(null);
  const [editing, setEditing] = useState(startEditing);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(() => ({
    title: activity?.title ?? '',
    notes: activity?.notes ?? '',
    duration: String(activity?.duration ?? 60),
    cost: String(activity?.cost ?? 0),
    tags: activity?.tags ?? [],
    dayId: activity?.dayId ?? defaultDayId ?? days[0]?.id ?? '',
  }));

  // When the form opens, put the cursor in the title field
  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const toggleTag = (tag) =>
    setForm((current) => ({
      ...current,
      tags: current.tags.includes(tag)
        ? current.tags.filter((t) => t !== tag)
        : [...current.tags, tag],
    }));

  function handleSubmit(event) {
    event.preventDefault();
    const found = validateActivity(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSave({
      title: form.title.trim(),
      notes: form.notes.trim(),
      duration: Number(form.duration),
      cost: Number(form.cost),
      tags: form.tags,
      dayId: form.dayId,
    });
  }

  function handleCancel() {
    if (activity) setEditing(false);
    else onClose();
  }

  const heading = !activity ? 'Add activity' : editing ? 'Edit activity' : activity.title;
  const dayTitle = days.find((d) => d.id === activity?.dayId)?.title ?? 'Unknown day';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded bg-white p-5 text-slate-900 dark:bg-slate-900 dark:text-slate-100"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="activity-modal-title" className="text-lg font-bold">
            {heading}
          </h2>
          <button
            type="button"
            className="btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {editing ? (
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
            <div>
              <label htmlFor="activity-title" className="block text-sm font-medium">
                Title
              </label>
              <input
                id="activity-title"
                ref={titleRef}
                className="input"
                value={form.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'title-error' : undefined}
                onChange={(e) => setField('title', e.target.value)}
              />
              {errors.title && (
                <p
                  id="title-error"
                  role="alert"
                  className="mt-1 text-sm text-red-700 dark:text-red-300"
                >
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="activity-notes" className="block text-sm font-medium">
                Notes
              </label>
              <textarea
                id="activity-notes"
                className="input"
                rows={3}
                value={form.notes}
                onChange={(e) => setField('notes', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="activity-duration" className="block text-sm font-medium">
                  Duration (minutes)
                </label>
                <input
                  id="activity-duration"
                  type="number"
                  className="input"
                  value={form.duration}
                  aria-invalid={Boolean(errors.duration)}
                  aria-describedby={errors.duration ? 'duration-error' : undefined}
                  onChange={(e) => setField('duration', e.target.value)}
                />
                {errors.duration && (
                  <p
                    id="duration-error"
                    role="alert"
                    className="mt-1 text-sm text-red-700 dark:text-red-300"
                  >
                    {errors.duration}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="activity-cost" className="block text-sm font-medium">
                  Estimated cost (L.E.)
                </label>
                <input
                  id="activity-cost"
                  type="number"
                  step="0.01"
                  className="input"
                  value={form.cost}
                  aria-invalid={Boolean(errors.cost)}
                  aria-describedby={errors.cost ? 'cost-error' : undefined}
                  onChange={(e) => setField('cost', e.target.value)}
                />
                {errors.cost && (
                  <p
                    id="cost-error"
                    role="alert"
                    className="mt-1 text-sm text-red-700 dark:text-red-300"
                  >
                    {errors.cost}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="activity-day" className="block text-sm font-medium">
                Day
              </label>
              <select
                id="activity-day"
                className="input"
                value={form.dayId}
                aria-invalid={Boolean(errors.dayId)}
                onChange={(e) => setField('dayId', e.target.value)}
              >
                {days.map((day) => (
                  <option key={day.id} value={day.id}>
                    {day.title}
                  </option>
                ))}
              </select>
              {errors.dayId && (
                <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-300">
                  {errors.dayId}
                </p>
              )}
            </div>

            <fieldset>
              <legend className="text-sm font-medium">Category tags</legend>
              <div className="mt-1 flex flex-wrap gap-3">
                {TAGS.map((tag) => (
                  <label key={tag} className="flex items-center gap-1 text-sm">
                    <input
                      type="checkbox"
                      checked={form.tags.includes(tag)}
                      onChange={() => toggleTag(tag)}
                    />
                    {tag}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn" onClick={handleCancel}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save activity
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4">
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="font-medium">Notes</dt>
                <dd className="muted">{activity.notes || 'No notes'}</dd>
              </div>
              <div>
                <dt className="font-medium">Duration</dt>
                <dd className="muted">{formatDuration(activity.duration)}</dd>
              </div>
              <div>
                <dt className="font-medium">Estimated cost</dt>
                <dd className="muted">{formatMoney(activity.cost, currency)}</dd>
              </div>
              <div>
                <dt className="font-medium">Day</dt>
                <dd className="muted">{dayTitle}</dd>
              </div>
              <div>
                <dt className="font-medium">Tags</dt>
                <dd className="mt-1 flex flex-wrap gap-1">
                  {activity.tags.length === 0 && <span className="muted">No tags</span>}
                  {activity.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onDelete(activity.id)}
              >
                Delete
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ActivityDetailModal;
