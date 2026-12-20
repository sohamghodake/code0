// A copy of the server's status rules, used only to decide what to SHOW
// (e.g. which options appear in the status dropdown).
// The server is the one that enforces them: if this ever drifts,
// the server answers 409 and the page shows its message.

export const STATUSES = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

export const STARTING_STATUSES = ['Saved', 'Applied'];

export const NEXT_STATUSES = {
  Saved: ['Applied', 'Rejected'],
  Applied: ['Assessment', 'Interview', 'Rejected'],
  Assessment: ['Interview', 'Rejected'],
  Interview: ['Offer', 'Rejected'],
  Offer: [],
  Rejected: [],
};
