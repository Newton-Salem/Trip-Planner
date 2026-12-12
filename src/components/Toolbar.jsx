import { useState } from 'react';
import { TAGS } from '../utils/helpers.js';
import { serverConfig, setServerOption } from '../mocks/serverConfig.js';

function Toolbar({
  query,
  onQueryChange,
  selectedTags,
  onToggleTag,
  onClearFilters,
  onAddDay,
  onAddActivity,
  onSeed,
}) {
  // Local copy of the fake-server settings so the checkboxes re-render
  const [simulation, setSimulation] = useState({ ...serverConfig });

  function changeOption(name, value) {
    setServerOption(name, value);
    setSimulation({ ...serverConfig });
  }

  const filtersActive = query !== '' || selectedTags.length > 0;

  return (
    <section
      aria-label="Toolbar"
      className="space-y-3 border-b border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="search" className="sr-only">
          Search activities
        </label>
        <input
          id="search"
          type="search"
          className="input w-64"
          placeholder="Search activities…"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />

        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap gap-2"
        >
          {TAGS.map((tag) => {
            const pressed = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={pressed}
                onClick={() => onToggleTag(tag)}
                className={`btn ${pressed ? 'btn-primary' : ''}`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        {filtersActive && (
          <button type="button" className="btn" onClick={onClearFilters}>
            Clear filters
          </button>
        )}

        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={onAddDay}>
            Add day
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAddActivity(null)}
          >
            Add activity
          </button>
          <button type="button" className="btn" onClick={onSeed}>
            Seed 500 activities
          </button>
        </div>
      </div>

      <fieldset className="flex flex-wrap items-center gap-4 text-sm">
        <legend className="muted mb-1">Fake server settings (MSW)</legend>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={simulation.fail500}
            onChange={(event) => changeOption('fail500', event.target.checked)}
          />
          Fail with HTTP 500
        </label>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={simulation.conflict}
            onChange={(event) => changeOption('conflict', event.target.checked)}
          />
          Conflict on edit (HTTP 409)
        </label>
        <label className="flex items-center gap-1">
          Latency
          <select
            className="input w-auto"
            value={simulation.latency}
            onChange={(event) => changeOption('latency', Number(event.target.value))}
          >
            <option value={200}>200 ms</option>
            <option value={800}>800 ms</option>
            <option value={2500}>2500 ms</option>
          </select>
        </label>
      </fieldset>
    </section>
  );
}

export default Toolbar;
