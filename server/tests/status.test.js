const { app, request, API, insertDirect } = require('./helpers');
const { STATUSES, TRANSITIONS } = require('../models/Application');
const { startOfTodayUTC } = require('../utils/dates');

function patchStatus(id, status) {
  return request(app).patch(`${API}/${id}/status`).send({ status });
}

// Build every (from, to) pair, split into allowed and not allowed.
const allowedPairs = [];
const refusedPairs = [];
for (const from of STATUSES) {
  for (const to of STATUSES) {
    if (TRANSITIONS[from].includes(to)) allowedPairs.push([from, to]);
    else refusedPairs.push([from, to]);
  }
}

describe('the rules themselves', () => {
  // Guards against someone editing TRANSITIONS by accident.
  test('match the agreed status flow', () => {
    expect(TRANSITIONS).toEqual({
      Saved: ['Applied', 'Rejected'],
      Applied: ['Assessment', 'Interview', 'Rejected'],
      Assessment: ['Interview', 'Rejected'],
      Interview: ['Offer', 'Rejected'],
      Offer: [],
      Rejected: [],
    });
  });
});

describe('allowed changes', () => {
  test.each(allowedPairs)('%s → %s succeeds', async (from, to) => {
    const appDoc = await insertDirect({ status: from, appliedDate: new Date('2026-11-01') });
    const res = await patchStatus(appDoc.id, to);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(to);
  });

  test('a full journey Saved → Applied → Assessment → Interview → Offer', async () => {
    const appDoc = await insertDirect();
    for (const status of ['Applied', 'Assessment', 'Interview', 'Offer']) {
      const res = await patchStatus(appDoc.id, status);
      expect(res.status).toBe(200);
    }
  });
});

describe('refused changes', () => {
  test.each(refusedPairs)('%s → %s gives 409 and changes nothing', async (from, to) => {
    const appDoc = await insertDirect({ status: from });
    const res = await patchStatus(appDoc.id, to);

    expect(res.status).toBe(409);
    expect(Object.keys(res.body)).toEqual(['error']);
    expect(res.body.error.message).toContain(`from ${from} to ${to}`);

    const after = await request(app).get(`${API}/${appDoc.id}`);
    expect(after.body.status).toBe(from);
  });

  test('the 409 message lists what is allowed next', async () => {
    const appDoc = await insertDirect({ status: 'Saved' });
    const res = await patchStatus(appDoc.id, 'Interview');
    expect(res.body.error.message).toBe(
      'Cannot change status from Saved to Interview. Allowed next: Applied, Rejected.'
    );
  });

  test.each(['Offer', 'Rejected'])('the 409 message says %s is final', async (status) => {
    const appDoc = await insertDirect({ status });
    const res = await patchStatus(appDoc.id, 'Applied');
    expect(res.status).toBe(409);
    expect(res.body.error.message).toContain(`${status} is final`);
  });
});

describe('two changes at the same time', () => {
  // Two tabs both showing an Interview application: one moves it to Offer,
  // the other to Rejected. Only one may win; the other must get 409,
  // otherwise a "final" Offer could be overwritten.
  test('only one of two simultaneous changes from Interview succeeds', async () => {
    const appDoc = await insertDirect({ status: 'Interview' });

    const [a, b] = await Promise.all([
      patchStatus(appDoc.id, 'Offer'),
      patchStatus(appDoc.id, 'Rejected'),
    ]);

    const codes = [a.status, b.status].sort();
    expect(codes).toEqual([200, 409]);

    const winner = a.status === 200 ? a.body.status : b.body.status;
    const after = await request(app).get(`${API}/${appDoc.id}`);
    expect(after.body.status).toBe(winner);
  });

  test('ten simultaneous identical changes: exactly one succeeds', async () => {
    const appDoc = await insertDirect({ status: 'Saved' });
    const results = await Promise.all(
      Array.from({ length: 10 }, () => patchStatus(appDoc.id, 'Applied'))
    );
    const ok = results.filter((r) => r.status === 200);
    const conflicts = results.filter((r) => r.status === 409);
    expect(ok).toHaveLength(1);
    expect(conflicts).toHaveLength(9);
  });
});

describe('bad status requests', () => {
  test('a missing status gives 400', async () => {
    const appDoc = await insertDirect();
    const res = await request(app).patch(`${API}/${appDoc.id}/status`).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual({ status: 'Status is required' });
  });

  test('no body at all gives 400', async () => {
    const appDoc = await insertDirect();
    const res = await request(app).patch(`${API}/${appDoc.id}/status`);
    expect(res.status).toBe(400);
  });

  test('an unknown status gives 400, not 409', async () => {
    const appDoc = await insertDirect();
    const res = await patchStatus(appDoc.id, 'Ghosted');
    expect(res.status).toBe(400);
    expect(res.body.error.details.status).toMatch(/must be one of/);
  });

  test('a status that is not text gives 400', async () => {
    const appDoc = await insertDirect();
    const res = await patchStatus(appDoc.id, ['Applied']);
    expect(res.status).toBe(400);
  });

  test('an id that does not exist gives 404', async () => {
    const res = await patchStatus('000000000000000000000000', 'Applied');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Application not found');
  });
});

describe('appliedDate when moving to Applied', () => {
  test('is filled with today when empty', async () => {
    const appDoc = await insertDirect({ status: 'Saved' });
    const res = await patchStatus(appDoc.id, 'Applied');
    expect(res.body.appliedDate).toBe(startOfTodayUTC().toISOString());
  });

  test('is kept when the student already set one', async () => {
    const appDoc = await insertDirect({ status: 'Saved', appliedDate: new Date('2026-10-15') });
    const res = await patchStatus(appDoc.id, 'Applied');
    expect(res.body.appliedDate).toBe('2026-10-15T00:00:00.000Z');
  });

  test('is not filled in when moving to another status', async () => {
    const appDoc = await insertDirect({ status: 'Saved' });
    const res = await patchStatus(appDoc.id, 'Rejected');
    expect(res.body.appliedDate).toBeNull();
  });
});
