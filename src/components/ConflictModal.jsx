import useFocusTrap from '../hooks/useFocusTrap.js';
import { formatDuration, formatMoney } from '../utils/helpers.js';

// Shown when the server answers 409 (version conflict).
function ConflictModal({ conflict, days, onKeepMine, onUseServer, onClose }) {
  const dialogRef = useFocusTrap(onClose);
  const { local, server } = conflict;

  const dayName = (id) => days.find((d) => d.id === id)?.title ?? 'Unknown day';

  const rows = [
    { field: 'Title', mine: local.title, theirs: server.title },
    {
      field: 'Cost',
      mine: formatMoney(local.cost, 'L.E.'),
      theirs: formatMoney(server.cost, 'L.E.'),
    },
    {
      field: 'Duration',
      mine: formatDuration(local.duration),
      theirs: formatDuration(server.duration),
    },
    { field: 'Day', mine: dayName(local.dayId), theirs: dayName(server.dayId) },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="conflict-title"
        className="w-full max-w-lg rounded bg-white p-5 text-slate-900 dark:bg-slate-900 dark:text-slate-100"
      >
        <h2 id="conflict-title" className="text-lg font-bold">
          Version conflict
        </h2>
        <p className="muted mt-1">
          This activity was changed on the server too. Choose which version to keep.
        </p>

        <table className="mt-4 w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            Comparison of your version and the server version
          </caption>
          <thead>
            <tr>
              <th scope="col" className="p-2">
                Field
              </th>
              <th scope="col" className="p-2">
                My version
              </th>
              <th scope="col" className="p-2">
                Server version
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const different = row.mine !== row.theirs;
              return (
                <tr
                  key={row.field}
                  className={
                    different
                      ? 'bg-amber-100 font-semibold text-amber-950 dark:bg-amber-900 dark:text-amber-50'
                      : ''
                  }
                >
                  <th scope="row" className="p-2">
                    {row.field}
                    {different && <span className="ml-1 text-xs">(different)</span>}
                  </th>
                  <td className="p-2">{row.mine}</td>
                  <td className="p-2">{row.theirs}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>
            Decide later
          </button>
          <button type="button" className="btn" onClick={onUseServer}>
            Use Server Version
          </button>
          <button type="button" className="btn btn-primary" onClick={onKeepMine}>
            Keep My Version
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConflictModal;
