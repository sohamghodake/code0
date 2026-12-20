const { app, request, API, createViaApi } = require('./helpers');
const { startOfTodayUTC } = require('../utils/dates');

// Every error response must have this shape and nothing else.
function expectErrorShape(body) {
  expect(Object.keys(body)).toEqual(['error']);
  expect(typeof body.error.message).toBe('string');
  for (const key of Object.keys(body.error)) {
    expect(['message', 'details']).toContain(key);
  }
}

describe('required fields', () => {
  test('missing company gives 400 with a company detail', async () => {
    const res = await request(app).post(API).send({ role: 'Intern' });
    expect(res.status).toBe(400);
    expectErrorShape(res.body);
    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.details).toEqual({ company: 'Company is required' });
  });

  test('missing role gives 400 with a role detail', async () => {
    const res = await request(app).post(API).send({ company: 'Acme' });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual({ role: 'Role is required' });
  });

  test('missing both lists both', async () => {
    const res = await request(app).post(API).send({});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['company', 'role']);
  });

  test('a request with no body at all gives 400', async () => {
    const res = await request(app).post(API);
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(['company', 'role']);
  });

  test('whitespace-only company counts as missing', async () => {
    const res = await createViaApi({ company: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.company).toBe('Company is required');
  });

  test('PUT cannot blank out a required field', async () => {
    const created = await createViaApi();
    const res = await request(app).put(`${API}/${created.body._id}`).send({ company: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.company).toBe('Company is required');
  });
});

describe('field rules', () => {
  test('company longer than 100 characters is rejected', async () => {
    const res = await createViaApi({ company: 'a'.repeat(101) });
    expect(res.status).toBe(400);
    expect(res.body.error.details.company).toMatch(/100/);
  });

  test('role longer than 100 characters is rejected', async () => {
    const res = await createViaApi({ role: 'a'.repeat(101) });
    expect(res.status).toBe(400);
    expect(res.body.error.details.role).toMatch(/100/);
  });

  test('notes longer than 2000 characters are rejected', async () => {
    const res = await createViaApi({ notes: 'n'.repeat(2001) });
    expect(res.status).toBe(400);
    expect(res.body.error.details.notes).toMatch(/2000/);
  });

  test('notes of exactly 2000 characters are fine', async () => {
    const res = await createViaApi({ notes: 'n'.repeat(2000) });
    expect(res.status).toBe(201);
  });

  test.each(['example.com/job', 'ftp://example.com', 'javascript:alert(1)', 'https://'])(
    'jobUrl %p is rejected',
    async (jobUrl) => {
      const res = await createViaApi({ jobUrl });
      expect(res.status).toBe(400);
      expect(res.body.error.details.jobUrl).toBe('Job URL must start with http:// or https://');
    }
  );

  test.each(['https://example.com/jobs/1', 'http://example.com', ''])(
    'jobUrl %p is accepted',
    async (jobUrl) => {
      const res = await createViaApi({ jobUrl });
      expect(res.status).toBe(201);
    }
  );

  test('a deadline that is not a date gives 400', async () => {
    const res = await createViaApi({ deadline: 'next tuesday-ish' });
    expect(res.status).toBe(400);
    expectErrorShape(res.body);
    expect(res.body.error.details.deadline).toMatch(/valid date/i);
  });

  test('an appliedDate that is not a date gives 400 on update too', async () => {
    const created = await createViaApi();
    const res = await request(app)
      .put(`${API}/${created.body._id}`)
      .send({ appliedDate: 'yesterday' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.appliedDate).toMatch(/valid date/i);
  });
});

describe('starting status', () => {
  test('defaults to Saved', async () => {
    const res = await createViaApi();
    expect(res.body.status).toBe('Saved');
    expect(res.body.appliedDate).toBeNull();
  });

  test('may be Applied, and then appliedDate is filled with today', async () => {
    const res = await createViaApi({ status: 'Applied' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('Applied');
    expect(res.body.appliedDate).toBe(startOfTodayUTC().toISOString());
  });

  test('Applied keeps an appliedDate the student gave', async () => {
    const res = await createViaApi({ status: 'Applied', appliedDate: '2026-11-02' });
    expect(res.status).toBe(201);
    expect(res.body.appliedDate).toBe('2026-11-02T00:00:00.000Z');
  });

  test.each(['Assessment', 'Interview', 'Offer', 'Rejected'])(
    'may not start as %s',
    async (status) => {
      const res = await createViaApi({ status });
      expect(res.status).toBe(400);
      expect(res.body.error.details.status).toBe('A new application must start as Saved or Applied');
    }
  );

  test('an unknown status is rejected', async () => {
    const res = await createViaApi({ status: 'Ghosted' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.status).toBeDefined();
  });
});

describe('malformed ids', () => {
  const badId = 'not-a-real-id';

  test.each([
    ['get', `${API}/${badId}`],
    ['put', `${API}/${badId}`],
    ['delete', `${API}/${badId}`],
    ['patch', `${API}/${badId}/status`],
  ])('%s %s gives 400', async (method, url) => {
    const res = await request(app)[method](url).send({ status: 'Applied', notes: 'x' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'Invalid application id' } });
  });

  test('a 12-character string is not accepted as an id', async () => {
    const res = await request(app).get(`${API}/abcdefghijkl`);
    expect(res.status).toBe(400);
  });
});

describe('list query parameters', () => {
  test('an unknown status filter gives 400', async () => {
    const res = await request(app).get(`${API}?status=Ghosted`);
    expect(res.status).toBe(400);
    expectErrorShape(res.body);
    expect(res.body.error.details.status).toBeDefined();
  });

  test('an unknown sort gives 400', async () => {
    const res = await request(app).get(`${API}?sort=company`);
    expect(res.status).toBe(400);
    expect(res.body.error.details.sort).toBeDefined();
  });

  test('a repeated status parameter gives 400', async () => {
    const res = await request(app).get(`${API}?status=Saved&status=Applied`);
    expect(res.status).toBe(400);
  });

  test('a repeated search parameter gives 400', async () => {
    const res = await request(app).get(`${API}?search=a&search=b`);
    expect(res.status).toBe(400);
    expectErrorShape(res.body);
  });

  test('a repeated sort parameter gives 400', async () => {
    const res = await request(app).get(`${API}?sort=deadline&sort=-deadline`);
    expect(res.status).toBe(400);
    expect(res.body.error.details.sort).toBeDefined();
  });
});

describe('appliedDate sent as null', () => {
  // The form sends null for an empty date, so this is the real-world case.
  test('POST as Applied with appliedDate null fills in today', async () => {
    const res = await createViaApi({ status: 'Applied', appliedDate: null });
    expect(res.status).toBe(201);
    expect(res.body.appliedDate).toBe(startOfTodayUTC().toISOString());
  });
});

describe('a request body that is too large', () => {
  test('gives 413 in the standard shape, not 500', async () => {
    const res = await request(app)
      .post(API)
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ company: 'Acme', role: 'Intern', notes: 'x'.repeat(200 * 1024) }));
    expect(res.status).toBe(413);
    expectErrorShape(res.body);
  });
});

describe('malformed JSON', () => {
  test('gives 400 in the standard shape', async () => {
    const res = await request(app)
      .post(API)
      .set('Content-Type', 'application/json')
      .send('{"company": "Acme",');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'Request body is not valid JSON' } });
  });
});
