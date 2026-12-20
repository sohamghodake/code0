const { app, request, API, daysFromToday, createViaApi, insertDirect } = require('./helpers');
const { upcomingWindow } = require('../utils/dates');

describe('create and read', () => {
  test('POST creates an application with defaults', async () => {
    const res = await createViaApi();

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      company: 'Acme',
      role: 'Software Intern',
      status: 'Saved',
      deadline: null,
      appliedDate: null,
      jobUrl: '',
      notes: '',
    });
    expect(res.body._id).toBeDefined();
    expect(res.body.createdAt).toBeDefined();
    expect(res.body.updatedAt).toBeDefined();
  });

  test('POST trims text fields', async () => {
    const res = await createViaApi({ company: '  Acme  ', role: ' Intern ' });
    expect(res.body.company).toBe('Acme');
    expect(res.body.role).toBe('Intern');
  });

  test('POST ignores fields that are not part of an application', async () => {
    const res = await createViaApi({ hacker: true, createdAt: '2000-01-01' });
    expect(res.status).toBe(201);
    expect(res.body.hacker).toBeUndefined();
    expect(res.body.createdAt.startsWith('2000')).toBe(false);
  });

  test('GET /:id returns the application', async () => {
    const created = await createViaApi({ notes: 'Referral from Sam' });
    const res = await request(app).get(`${API}/${created.body._id}`);

    expect(res.status).toBe(200);
    expect(res.body.notes).toBe('Referral from Sam');
  });

  test('GET /:id returns 404 for an id that does not exist', async () => {
    const res = await request(app).get(`${API}/000000000000000000000000`);
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Application not found');
  });
});

describe('list, search, filter and sort', () => {
  test('GET / returns newest first by default', async () => {
    await createViaApi({ company: 'First' });
    await createViaApi({ company: 'Second' });

    const res = await request(app).get(API);
    expect(res.status).toBe(200);
    expect(res.body.map((a) => a.company)).toEqual(['Second', 'First']);
  });

  test('GET / returns an empty list when there is nothing', async () => {
    const res = await request(app).get(API);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('search matches company or role, ignoring case', async () => {
    await createViaApi({ company: 'Google', role: 'Data Intern' });
    await createViaApi({ company: 'Acme', role: 'Backend Intern' });
    await createViaApi({ company: 'Initech', role: 'Designer' });

    const byCompany = await request(app).get(`${API}?search=goo`);
    expect(byCompany.body.map((a) => a.company)).toEqual(['Google']);

    const byRole = await request(app).get(`${API}?search=INTERN`);
    expect(byRole.body.map((a) => a.company).sort()).toEqual(['Acme', 'Google']);
  });

  test('search treats special characters as plain text', async () => {
    await createViaApi({ role: 'C++ Intern' });
    await createViaApi({ role: 'C Intern' });

    const res = await request(app).get(`${API}?search=${encodeURIComponent('C++')}`);
    expect(res.status).toBe(200);
    expect(res.body.map((a) => a.role)).toEqual(['C++ Intern']);
  });

  test('a blank search returns everything', async () => {
    await createViaApi();
    await createViaApi();
    const res = await request(app).get(`${API}?search=%20%20`);
    expect(res.body).toHaveLength(2);
  });

  test('status filter returns only that status', async () => {
    await createViaApi({ company: 'A' });
    await createViaApi({ company: 'B', status: 'Applied' });
    await insertDirect({ company: 'C', status: 'Interview' });

    const res = await request(app).get(`${API}?status=Applied`);
    expect(res.body.map((a) => a.company)).toEqual(['B']);
  });

  test('search and status filter combine', async () => {
    await createViaApi({ company: 'Acme', status: 'Applied' });
    await createViaApi({ company: 'Acme Labs' });
    await createViaApi({ company: 'Other', status: 'Applied' });

    const res = await request(app).get(`${API}?search=acme&status=Applied`);
    expect(res.body.map((a) => a.company)).toEqual(['Acme']);
  });

  test('sort=deadline puts the soonest first and no-deadline last', async () => {
    await createViaApi({ company: 'None' });
    await createViaApi({ company: 'Later', deadline: daysFromToday(10) });
    await createViaApi({ company: 'Soon', deadline: daysFromToday(2) });

    const res = await request(app).get(`${API}?sort=deadline`);
    expect(res.body.map((a) => a.company)).toEqual(['Soon', 'Later', 'None']);
  });

  test('sort=-deadline puts the latest first and no-deadline still last', async () => {
    await createViaApi({ company: 'None' });
    await createViaApi({ company: 'Soon', deadline: daysFromToday(2) });
    await createViaApi({ company: 'Later', deadline: daysFromToday(10) });

    const res = await request(app).get(`${API}?sort=-deadline`);
    expect(res.body.map((a) => a.company)).toEqual(['Later', 'Soon', 'None']);
  });
});

describe('update', () => {
  test('PUT changes the editable fields', async () => {
    const created = await createViaApi();
    const res = await request(app)
      .put(`${API}/${created.body._id}`)
      .send({ role: 'ML Intern', notes: 'Phone screen booked', jobUrl: 'https://acme.example/jobs/1' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      company: 'Acme',
      role: 'ML Intern',
      notes: 'Phone screen booked',
      jobUrl: 'https://acme.example/jobs/1',
    });
  });

  test('PUT accepts the current status unchanged', async () => {
    const created = await createViaApi();
    const res = await request(app)
      .put(`${API}/${created.body._id}`)
      .send({ status: 'Saved', notes: 'still saved' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Saved');
  });

  test('PUT with a different status is refused with 400 and changes nothing', async () => {
    const created = await createViaApi();
    const res = await request(app)
      .put(`${API}/${created.body._id}`)
      .send({ status: 'Offer', notes: 'sneaky' });

    expect(res.status).toBe(400);
    expect(res.body.error.details.status).toMatch(/PATCH/);

    const after = await request(app).get(`${API}/${created.body._id}`);
    expect(after.body.status).toBe('Saved');
    expect(after.body.notes).toBe('');
  });

  test('PUT returns 404 for an id that does not exist', async () => {
    const res = await request(app).put(`${API}/000000000000000000000000`).send({ notes: 'x' });
    expect(res.status).toBe(404);
  });
});

describe('delete', () => {
  test('DELETE removes the application, then GET is 404', async () => {
    const created = await createViaApi();
    const id = created.body._id;

    const res = await request(app).delete(`${API}/${id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Application deleted', id });

    const after = await request(app).get(`${API}/${id}`);
    expect(after.status).toBe(404);
  });

  test('DELETE returns 404 for an id that does not exist', async () => {
    const res = await request(app).delete(`${API}/000000000000000000000000`);
    expect(res.status).toBe(404);
  });
});

describe('stats', () => {
  test('counts every status, including zeros', async () => {
    await createViaApi();
    await createViaApi();
    await createViaApi({ status: 'Applied' });
    await insertDirect({ status: 'Offer' });

    const res = await request(app).get(`${API}/stats`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);
    expect(res.body.byStatus).toEqual({
      Saved: 2,
      Applied: 1,
      Assessment: 0,
      Interview: 0,
      Offer: 1,
      Rejected: 0,
    });
  });

  test('works on an empty database', async () => {
    const res = await request(app).get(`${API}/stats`);
    expect(res.body.total).toBe(0);
    expect(res.body.upcomingDeadlines).toEqual({ count: 0, items: [] });
  });

  test('a deadline today counts, even though midnight has already passed', async () => {
    // Today's deadline is stored as UTC midnight, which is earlier than "now".
    await createViaApi({ company: 'Due today', deadline: daysFromToday(0) });

    const res = await request(app).get(`${API}/stats`);
    expect(res.body.upcomingDeadlines.count).toBe(1);
    expect(res.body.upcomingDeadlines.items[0].company).toBe('Due today');
  });

  test('upcoming window: yesterday out, day 7 in, day 8 out', async () => {
    await createViaApi({ company: 'Yesterday', deadline: daysFromToday(-1) });
    await createViaApi({ company: 'Last second of yesterday', deadline: daysFromToday(0, -1) });
    await createViaApi({ company: 'Day 3', deadline: daysFromToday(3) });
    await createViaApi({ company: 'Day 7', deadline: daysFromToday(7) });
    await createViaApi({ company: 'End of day 7', deadline: daysFromToday(8, -1) });
    await createViaApi({ company: 'Day 8', deadline: daysFromToday(8) });
    await createViaApi({ company: 'No deadline' });

    const res = await request(app).get(`${API}/stats`);
    expect(res.body.upcomingDeadlines.items.map((a) => a.company)).toEqual([
      'Day 3',
      'Day 7',
      'End of day 7',
    ]);
    expect(res.body.upcomingDeadlines.count).toBe(3);
  });

  test('upcoming deadlines leave out Offer and Rejected', async () => {
    await insertDirect({ company: 'Offer', status: 'Offer', deadline: daysFromToday(1) });
    await insertDirect({ company: 'Rejected', status: 'Rejected', deadline: daysFromToday(1) });
    await insertDirect({ company: 'Interview', status: 'Interview', deadline: daysFromToday(1) });

    const res = await request(app).get(`${API}/stats`);
    expect(res.body.upcomingDeadlines.items.map((a) => a.company)).toEqual(['Interview']);
  });

  test('the window starts at UTC midnight today, whatever the time now', () => {
    const { start, end } = upcomingWindow(new Date('2026-12-20T23:59:00Z'));
    expect(start.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-28T00:00:00.000Z');
  });
});

describe('unexpected errors', () => {
  afterEach(() => jest.restoreAllMocks());

  test('give 500 with a generic message, and are logged on the server', async () => {
    const { Application } = require('../models/Application');
    // Pretend the database failed, with a message that must NOT reach the client.
    jest.spyOn(Application, 'find').mockImplementationOnce(() => {
      throw new Error('connection to db-host.internal:27017 lost');
    });
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app).get(API);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { message: 'Something went wrong on the server' } });
    expect(JSON.stringify(res.body)).not.toContain('db-host');
    expect(logSpy).toHaveBeenCalled();
  });
});

describe('unknown routes', () => {
  test('return 404 in the standard error shape', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { message: 'Route not found: GET /api/nope' } });
  });
});
