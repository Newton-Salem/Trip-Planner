export function validateActivity({ title, duration, cost, dayId }) {
  const errors = {};

  if (!title.trim()) {
    errors.title = 'Title is required.';
  } else if (title.trim().length > 80) {
    errors.title = 'Title must be 80 characters or less.';
  }

  const durationNumber = Number(duration);
  if (
    duration === '' ||
    !Number.isInteger(durationNumber) ||
    durationNumber < 1 ||
    durationNumber > 1440
  ) {
    errors.duration = 'Duration must be a whole number between 1 and 1440 minutes.';
  }

  const costNumber = Number(cost);
  if (cost === '' || Number.isNaN(costNumber) || costNumber < 0) {
    errors.cost = 'Cost must be 0 or more.';
  }

  if (!dayId) {
    errors.dayId = 'Please choose a day.';
  }

  return errors;
}

export function validateBudget(value) {
  const number = Number(value);
  return value !== '' && !Number.isNaN(number) && number >= 0;
}
