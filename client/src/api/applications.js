import { apiRequest } from './client.js';

const BASE = '/api/applications';

// One function per API endpoint.

export function listApplications({ search, status, sort } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  if (sort) params.set('sort', sort);
  const query = params.toString();
  return apiRequest(query ? `${BASE}?${query}` : BASE);
}

export function getStats() {
  return apiRequest(`${BASE}/stats`);
}

export function getApplication(id) {
  return apiRequest(`${BASE}/${id}`);
}

export function createApplication(data) {
  return apiRequest(BASE, { method: 'POST', body: data });
}

export function updateApplication(id, data) {
  return apiRequest(`${BASE}/${id}`, { method: 'PUT', body: data });
}

export function deleteApplication(id) {
  return apiRequest(`${BASE}/${id}`, { method: 'DELETE' });
}

export function changeStatus(id, status) {
  return apiRequest(`${BASE}/${id}/status`, { method: 'PATCH', body: { status } });
}
