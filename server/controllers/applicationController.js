const {
  Application,
  STATUSES,
  STARTING_STATUSES,
  TRANSITIONS,
  canTransition,
} = require('../models/Application');
const HttpError = require('../utils/HttpError');
const { startOfTodayUTC, upcomingWindow } = require('../utils/dates');

// Fields a client may set through create and update.
// "status" is not here on purpose: it has its own rules.
const EDITABLE_FIELDS = ['company', 'role', 'deadline', 'appliedDate', 'jobUrl', 'notes'];

// Copy only the editable fields from the request body.
function pickEditable(body) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

// Make user text safe to use inside a regular expression.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Sort by deadline. Applications without a deadline always go last.
function sortByDeadline(apps, direction) {
  return apps.sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return direction * (a.deadline - b.deadline);
  });
}

// GET /api/applications?search=&status=&sort=deadline|-deadline
async function listApplications(req, res) {
  const { search, status, sort } = req.query;
  const filter = {};

  if (status !== undefined) {
    if (!STATUSES.includes(status)) {
      throw new HttpError(400, 'Unknown status filter', {
        status: 'Status must be one of: ' + STATUSES.join(', '),
      });
    }
    filter.status = status;
  }

  if (search !== undefined) {
    if (typeof search !== 'string') {
      throw new HttpError(400, 'Search must be a single text value');
    }
    if (search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ company: pattern }, { role: pattern }];
    }
  }

  if (sort !== undefined && sort !== 'deadline' && sort !== '-deadline') {
    throw new HttpError(400, 'Unknown sort', { sort: 'Sort must be "deadline" or "-deadline"' });
  }

  // Newest first by default. _id breaks ties between items created in the same millisecond.
  const apps = await Application.find(filter).sort({ createdAt: -1, _id: -1 });

  if (sort === 'deadline') sortByDeadline(apps, 1);
  if (sort === '-deadline') sortByDeadline(apps, -1);

  res.json(apps);
}

// GET /api/applications/stats
async function getStats(req, res) {
  // Count applications per status, then fill in zero for missing ones.
  const counts = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const byStatus = {};
  for (const s of STATUSES) byStatus[s] = 0;
  for (const row of counts) byStatus[row._id] = row.count;
  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  // Deadlines from the start of today through the next 7 days.
  // Offer and Rejected are left out: nothing is due for those.
  const { start, end } = upcomingWindow();
  const items = await Application.find({
    deadline: { $gte: start, $lt: end },
    status: { $nin: ['Offer', 'Rejected'] },
  }).sort({ deadline: 1 });

  res.json({ total, byStatus, upcomingDeadlines: { count: items.length, items } });
}

// GET /api/applications/:id
async function getApplication(req, res) {
  const app = await Application.findById(req.params.id);
  if (!app) throw new HttpError(404, 'Application not found');
  res.json(app);
}

// POST /api/applications
async function createApplication(req, res) {
  const body = req.body || {};
  const data = pickEditable(body);

  // New applications start at Saved (the default) or Applied.
  const status = body.status === undefined ? 'Saved' : body.status;
  if (!STARTING_STATUSES.includes(status)) {
    throw new HttpError(400, 'Validation failed', {
      status: 'A new application must start as Saved or Applied',
    });
  }
  data.status = status;

  // Starting as Applied without a date: assume it was applied today.
  if (status === 'Applied' && !data.appliedDate) {
    data.appliedDate = startOfTodayUTC();
  }

  const app = await Application.create(data);
  res.status(201).json(app);
}

// PUT /api/applications/:id
async function updateApplication(req, res) {
  const body = req.body || {};
  const app = await Application.findById(req.params.id);
  if (!app) throw new HttpError(404, 'Application not found');

  // Status only changes through PATCH /:id/status, where the rules are checked.
  if (body.status !== undefined && body.status !== app.status) {
    throw new HttpError(400, 'Validation failed', {
      status: 'Use PATCH /api/applications/:id/status to change the status',
    });
  }

  app.set(pickEditable(body));
  await app.save(); // runs the schema validators
  res.json(app);
}

// DELETE /api/applications/:id
async function deleteApplication(req, res) {
  const app = await Application.findByIdAndDelete(req.params.id);
  if (!app) throw new HttpError(404, 'Application not found');
  res.json({ message: 'Application deleted', id: app.id });
}

// PATCH /api/applications/:id/status   body: { "status": "Interview" }
async function updateStatus(req, res) {
  const { status } = req.body || {};

  if (status === undefined || status === null || status === '') {
    throw new HttpError(400, 'Validation failed', { status: 'Status is required' });
  }
  if (!STATUSES.includes(status)) {
    throw new HttpError(400, 'Validation failed', {
      status: 'Status must be one of: ' + STATUSES.join(', '),
    });
  }

  const app = await Application.findById(req.params.id);
  if (!app) throw new HttpError(404, 'Application not found');

  if (!canTransition(app.status, status)) {
    const allowed = TRANSITIONS[app.status];
    const hint = allowed.length
      ? `Allowed next: ${allowed.join(', ')}`
      : `${app.status} is final`;
    throw new HttpError(409, `Cannot change status from ${app.status} to ${status}. ${hint}.`);
  }

  const changes = { status };
  // Moving to Applied without a date: fill in today, never overwrite.
  if (status === 'Applied' && !app.appliedDate) {
    changes.appliedDate = startOfTodayUTC();
  }

  // Save only if the status is still the one we just checked. If another
  // request changed it in the meantime (e.g. a second tab), nothing matches
  // and we answer 409 instead of overwriting their change.
  const updated = await Application.findOneAndUpdate(
    { _id: app._id, status: app.status },
    { $set: changes },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    const current = await Application.findById(app._id);
    if (!current) throw new HttpError(404, 'Application not found');
    throw new HttpError(
      409,
      `Cannot change status from ${current.status} to ${status}. ` +
        'It was changed by another request; reload and try again.'
    );
  }

  res.json(updated);
}

module.exports = {
  listApplications,
  getStats,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  updateStatus,
};
