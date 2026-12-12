import { useEffect, useRef, useState } from 'react';

// Shows text as a button. Click it to edit. Enter / click outside = save, Escape = cancel.
function InlineEditor({ value, label, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);
  const finished = useRef(false); // stops the "save" from running twice (Enter + blur)

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  function start() {
    finished.current = false;
    setDraft(value);
    setEditing(true);
  }

  function finish(shouldSave) {
    finished.current = true;
    const text = draft.trim();
    if (shouldSave && text !== '' && text !== value) onSave(text);
    setEditing(false);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') finish(true);
    if (event.key === 'Escape') finish(false);
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={start}
        aria-label={`Rename ${label}: ${value}`}
        className="rounded px-1 text-left hover:underline"
      >
        {value}
      </button>
    );
  }

  return (
    <input
      ref={inputRef}
      className="input"
      value={draft}
      aria-label={`New name for ${label}`}
      maxLength={60}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => {
        if (!finished.current) finish(true);
      }}
    />
  );
}

export default InlineEditor;
