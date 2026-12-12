export const CURRENCIES = ['L.E.', 'USD', 'EUR'];
export const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel'];
export const OVERPACKED_MINUTES = 720; // 12 hours

// All costs are STORED in L.E. These are fixed, approximate rates (not live rates).
const RATES = { 'L.E.': 1, USD: 1 / 50, EUR: 1 / 54 };

export function createId() {
  return crypto.randomUUID(); // UUID v4
}

export function now() {
  return new Date().toISOString();
}

export function formatMoney(amountInLE, currency) {
  const value = (amountInLE * RATES[currency]).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency === 'USD') return `$${value}`;
  if (currency === 'EUR') return `€${value}`;
  return `${value} L.E.`;
}

export function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

// Total minutes and total cost of a list of activities
export function getDayTotals(activities) {
  return activities.reduce(
    (totals, a) => ({ minutes: totals.minutes + a.duration, cost: totals.cost + a.cost }),
    { minutes: 0, cost: 0 },
  );
}

export function getTripTotals(activities) {
  const totals = getDayTotals(activities);
  return { spent: totals.cost, minutes: totals.minutes, count: activities.length };
}

// Search + tag filter. It never changes the stored data, it only returns a new list.
export function filterActivities(activities, { query, tags }) {
  const q = query.trim().toLowerCase();
  return activities.filter((a) => {
    const tagOk = tags.length === 0 || a.tags.some((t) => tags.includes(t));
    const textOk =
      q === '' || a.title.toLowerCase().includes(q) || a.notes.toLowerCase().includes(q);
    return tagOk && textOk;
  });
}

// ---------- Default + seed data ----------

function makeDay(title) {
  return { id: createId(), title, archived: false, version: 1, lastModifiedAt: now() };
}

function makeActivity(dayId, data) {
  return { id: createId(), dayId, notes: '', version: 1, lastModifiedAt: now(), ...data };
}

export function createDefaultTrip() {
  const ideas = makeDay('Unscheduled Ideas');
  const day1 = makeDay('Day 1: Arrival');
  return {
    trip: { name: 'Egypt Trip', budget: 20000 },
    days: [ideas, day1],
    activities: [
      makeActivity(day1.id, {
        title: 'Airport pickup',
        notes: 'Driver waits at arrivals',
        duration: 60,
        cost: 400,
        tags: ['Transit'],
      }),
      makeActivity(day1.id, {
        title: 'Check in at Nile hotel',
        notes: '2 nights',
        duration: 30,
        cost: 3000,
        tags: ['Hotel'],
      }),
      makeActivity(ideas.id, {
        title: 'Visit the Egyptian Museum',
        notes: 'Buy tickets online',
        duration: 180,
        cost: 450,
        tags: ['Sightseeing'],
      }),
    ],
  };
}

const SEED_TEMPLATES = [
  { title: 'Metro ride to Downtown', tag: 'Transit', duration: 30, cost: 10 },
  { title: 'Taxi to Cairo Airport', tag: 'Transit', duration: 60, cost: 350 },
  { title: 'Nile ferry crossing', tag: 'Transit', duration: 25, cost: 20 },
  { title: 'Train to Alexandria', tag: 'Transit', duration: 180, cost: 300 },
  { title: 'Koshary lunch at Abou Tarek', tag: 'Food', duration: 45, cost: 80 },
  { title: 'Dinner at Felfela', tag: 'Food', duration: 90, cost: 450 },
  { title: 'Coffee at Naguib Mahfouz Cafe', tag: 'Food', duration: 40, cost: 120 },
  { title: 'Seafood dinner in Alexandria', tag: 'Food', duration: 100, cost: 700 },
  { title: 'Pyramids of Giza tour', tag: 'Sightseeing', duration: 240, cost: 500 },
  { title: 'Egyptian Museum visit', tag: 'Sightseeing', duration: 180, cost: 450 },
  { title: 'Khan el-Khalili market walk', tag: 'Sightseeing', duration: 120, cost: 0 },
  { title: 'Citadel of Saladin', tag: 'Sightseeing', duration: 150, cost: 300 },
  { title: 'Bibliotheca Alexandrina', tag: 'Sightseeing', duration: 120, cost: 200 },
  { title: 'Check in at hotel', tag: 'Hotel', duration: 30, cost: 3000 },
  { title: 'Hotel breakfast and checkout', tag: 'Hotel', duration: 60, cost: 250 },
  { title: 'Spa afternoon at hotel', tag: 'Hotel', duration: 120, cost: 900 },
];

// Creates 6 days and `count` activities spread across them
export function generateSeedData(count = 500) {
  const titles = [
    'Unscheduled Ideas',
    'Day 1: Arrival',
    'Day 2: Cairo',
    'Day 3: Giza',
    'Day 4: Alexandria',
    'Day 5: Departure',
  ];
  const days = titles.map(makeDay);
  const activities = Array.from({ length: count }, (_, i) => {
    const t = SEED_TEMPLATES[i % SEED_TEMPLATES.length];
    return makeActivity(days[i % days.length].id, {
      title: `${t.title} (${Math.floor(i / SEED_TEMPLATES.length) + 1})`,
      notes: `Sample activity number ${i + 1}`,
      duration: t.duration + (i % 3) * 15,
      cost: t.cost + (i % 4) * 25,
      tags: [t.tag],
    });
  });
  return { days, activities };
}
