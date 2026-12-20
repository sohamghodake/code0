const DAY_MS = 24 * 60 * 60 * 1000;

// Midnight at the start of today, in UTC.
// Deadlines picked in the form are stored as UTC midnight, so comparing in UTC
// means a deadline "today" is always counted, whatever the time is now.
function startOfTodayUTC(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// The "upcoming deadlines" window: from the start of today up to (but not
// including) the start of the 8th day, i.e. today plus the next 7 days.
function upcomingWindow(now = new Date()) {
  const start = startOfTodayUTC(now);
  const end = new Date(start.getTime() + 8 * DAY_MS);
  return { start, end };
}

module.exports = { DAY_MS, startOfTodayUTC, upcomingWindow };
