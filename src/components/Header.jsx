import InlineEditor from './InlineEditor.jsx';
import { CURRENCIES, formatDuration, formatMoney } from '../utils/helpers.js';
import { validateBudget } from '../utils/validators.js';

function Header({
  trip,
  totals,
  currency,
  onCurrencyChange,
  theme,
  onToggleTheme,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onRenameTrip,
  onBudgetChange,
  pending,
}) {
  const percent = trip.budget > 0 ? Math.round((totals.spent / trip.budget) * 100) : 0;
  const overBudget = totals.spent > trip.budget;

  function commitBudget(event) {
    const value = event.target.value;
    if (validateBudget(value) && Number(value) !== trip.budget) {
      onBudgetChange(Number(value));
    }
  }

  return (
    <header className="border-b border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          <InlineEditor value={trip.name} label="trip name" onSave={onRenameTrip} />
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn" onClick={onUndo} disabled={!canUndo}>
            Undo
          </button>
          <button type="button" className="btn" onClick={onRedo} disabled={!canRedo}>
            Redo
          </button>

          <label className="flex items-center gap-1 text-sm">
            Currency
            <select
              className="input w-auto"
              value={currency}
              onChange={(event) => onCurrencyChange(event.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <button type="button" className="btn" onClick={onToggleTheme}>
            {theme === 'dark' ? 'Light theme' : 'Dark theme'}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
        <p>
          <span className="muted text-sm">Spent: </span>
          <strong>{formatMoney(totals.spent, currency)}</strong>
          <span className="muted text-sm"> of {formatMoney(trip.budget, currency)}</span>
        </p>

        <label className="flex items-center gap-1 text-sm">
          Budget (L.E.)
          <input
            key={trip.budget}
            type="number"
            min="0"
            className="input w-28"
            defaultValue={trip.budget}
            onBlur={commitBudget}
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          />
        </label>

        <p className="text-sm">
          <strong>{totals.count}</strong> scheduled activities ·{' '}
          <strong>{formatDuration(totals.minutes)}</strong> total
        </p>

        {pending > 0 && (
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            {pending} change(s) waiting to sync
          </p>
        )}
      </div>

      <div
        role="progressbar"
        aria-label="Budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        className="mt-3 h-2 w-full overflow-hidden rounded bg-slate-300 dark:bg-slate-700"
      >
        <div
          className={`h-full ${overBudget ? 'bg-red-700 dark:bg-red-400' : 'bg-blue-700 dark:bg-blue-400'}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      {overBudget && (
        <p className="mt-1 text-sm font-semibold text-red-700 dark:text-red-300">
          Over budget by {formatMoney(totals.spent - trip.budget, currency)}
        </p>
      )}
    </header>
  );
}

export default Header;
