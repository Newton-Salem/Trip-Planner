# Performance analysis (500+ activities)

> Put your React Profiler export / Chrome Performance screenshot in this folder
> (for example `docs/profiler-500-cards.png`) and write 150–250 words below.
> Replace every [BRACKET] with your own measured numbers.

Test setup: clicked "Seed 500 activities" (6 days, about 83 cards per day), then recorded
[typing in the search box / editing one card / dragging a card] with the React Profiler.

**Bottlenecks I found.** Before optimization, [describe what the profiler showed: for example
every ActivityCard re-rendered when I typed in the search box, taking about [X] ms per commit].
Rendering about 83 cards per column meant [Y] DOM nodes per column.

**Optimizations applied.**

- `React.memo` on `ActivityCard` and `DayColumn`, plus `useCallback` for the handlers, so unchanged cards are skipped.
- `useMemo` for grouping by day, day totals, and filtering.
- Custom windowing in `DayColumn` for columns with more than 30 cards: only about 12–15 cards are in the DOM.
- Lazy loading of `ActivityDetailModal` and `ConflictModal`, which keeps the first load smaller.

**Result.** After the changes a commit while typing took about [Z] ms and only [N] components rendered.
