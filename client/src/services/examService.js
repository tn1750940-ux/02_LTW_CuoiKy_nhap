import { apiRequest, buildQueryString } from './apiClient';

export const fetchExamsApi = async (params = {}) =>
  apiRequest(`/exams${buildQueryString(params)}`);

export const fetchExamByIdApi = async (id) => apiRequest(`/exams/${id}`);

export const createExamApi = async (payload) =>
  apiRequest('/exams', { method: 'POST', body: payload });

export const updateExamApi = async (id, payload) =>
  apiRequest(`/exams/${id}`, { method: 'PUT', body: payload });

export const deleteExamApi = async (id) =>
  apiRequest(`/exams/${id}`, { method: 'DELETE' });

export const fetchExamLeaderboardApi = async (id, params = {}) =>
  apiRequest(`/exams/${id}/leaderboard${buildQueryString(params)}`);

export const fetchExamAnalyticsApi = async (id, params = {}) =>
  apiRequest(`/exams/${id}/analytics${buildQueryString(params)}`);
