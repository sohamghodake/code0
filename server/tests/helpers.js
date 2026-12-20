const request = require('supertest');
const app = require('../app');
const { Application } = require('../models/Application');
const { DAY_MS, startOfTodayUTC } = require('../utils/dates');

const API = '/api/applications';

// A date N days from the start of today (UTC midnight), plus optional extra ms.
function daysFromToday(days, extraMs = 0) {
  return new Date(startOfTodayUTC().getTime() + days * DAY_MS + extraMs);
}

// Create an application through the API.
function createViaApi(fields = {}) {
  return request(app)
    .post(API)
    .send({ company: 'Acme', role: 'Software Intern', ...fields });
}

// Insert an application straight into the database, skipping the API's
// starting-status rule. Useful to set up e.g. an application already at Interview.
function insertDirect(fields = {}) {
  return Application.create({ company: 'Acme', role: 'Software Intern', ...fields });
}

module.exports = { app, request, API, daysFromToday, createViaApi, insertDirect };
