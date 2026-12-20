const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const { MAX_NAME_LENGTH, databaseNameFromUri, uniqueTestDbName } = require('./testDb');

describe('test setup', () => {
  test('is connected to the test database', () => {
    // 1 = connected
    expect(mongoose.connection.readyState).toBe(1);
  });

  test('uses its own database: the MONGODB_URI_TEST name plus a random suffix', () => {
    const base = databaseNameFromUri(process.env.MONGODB_URI_TEST);
    const name = mongoose.connection.name;

    expect(name.startsWith(base.slice(0, MAX_NAME_LENGTH - 7) + '_')).toBe(true);
    expect(name).toMatch(/_[0-9a-f]{6}$/);
    expect(name.length).toBeLessThan(38);
    // Never the bare name, so a run can't touch another run's data.
    expect(name).not.toBe(base);
  });
});

describe('test database names', () => {
  test('reads the database name from a standard URI', () => {
    expect(databaseNameFromUri('mongodb://127.0.0.1:27017/tracker-test')).toBe('tracker-test');
  });

  test('ignores options after the name', () => {
    expect(databaseNameFromUri('mongodb://localhost/tracker-test?retryWrites=true')).toBe('tracker-test');
  });

  test('reads it from an Atlas (+srv) URI with credentials', () => {
    expect(databaseNameFromUri('mongodb+srv://u:p@cluster0.example.net/tracker-test?w=majority')).toBe(
      'tracker-test'
    );
  });

  test('reads it from a URI with several hosts', () => {
    expect(databaseNameFromUri('mongodb://h1:27017,h2:27017/tracker-test?replicaSet=rs0')).toBe('tracker-test');
  });

  test('falls back to "test" when the URI names no database', () => {
    expect(databaseNameFromUri('mongodb://localhost:27017/')).toBe('test');
    expect(databaseNameFromUri('mongodb://localhost:27017')).toBe('test');
  });

  test('adds an underscore and the suffix', () => {
    expect(uniqueTestDbName('mongodb://localhost/tracker-test', 'abc123')).toBe('tracker-test_abc123');
  });

  test('shortens a long name so the total stays under 38 characters', () => {
    const longName = 'a'.repeat(60);
    const name = uniqueTestDbName(`mongodb://localhost/${longName}`, 'abc123');
    expect(name).toBe('a'.repeat(30) + '_abc123');
    expect(name.length).toBe(37);
  });

  test('two calls give different names', () => {
    const uri = 'mongodb://localhost/tracker-test';
    expect(uniqueTestDbName(uri)).not.toBe(uniqueTestDbName(uri));
  });
});

describe('health check', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
