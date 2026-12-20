const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');

describe('test setup', () => {
  test('is connected to the test database', () => {
    // 1 = connected
    expect(mongoose.connection.readyState).toBe(1);
  });

  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
