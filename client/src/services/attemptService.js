import { apiRequest, buildQueryString } from './apiClient';

export const startExamAttemptApi = async (examCode) =>
  apiRequest('/attempts', { method: 'POST', body: { examCode } });

export const fetchMyAttemptsApi = async (params = {}) =>
  apiRequest(`/attempts${buildQueryString(params)}`);

export const fetchAttemptDetailApi = async (attemptId) =>
  apiRequest(`/attempts/${attemptId}`);

export const saveAttemptDraftApi = async (attemptId, payload) =>
  apiRequest(`/attempts/${attemptId}/draft`, { method: 'PATCH', body: payload });

export const submitExamAttemptApi = async (attemptId, payload) =>
  apiRequest(`/attempts/${attemptId}/submit`, { method: 'POST', body: payload });
