import { apiRequest, buildQueryString } from './apiClient';

export const fetchQuestionsApi = async (params = {}) =>
  apiRequest(`/questions${buildQueryString(params)}`);

export const fetchSubjectQuestionStatsApi = async (subjectId) =>
  apiRequest(`/questions/stats/${subjectId}`);

export const createQuestionApi = async (payload) =>
  apiRequest('/questions', { method: 'POST', body: payload });

export const importQuestionsApi = async (payload) =>
  apiRequest('/questions/import', { method: 'POST', body: payload });

export const updateQuestionApi = async (id, payload) =>
  apiRequest(`/questions/${id}`, { method: 'PUT', body: payload });

export const deleteQuestionApi = async (id) =>
  apiRequest(`/questions/${id}`, { method: 'DELETE' });
