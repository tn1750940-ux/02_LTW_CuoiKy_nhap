import { apiRequest, buildQueryString } from './apiClient';

export const fetchSubjectsApi = async (params = {}) =>
  apiRequest(`/subjects${buildQueryString(params)}`);

export const createSubjectApi = async (payload) =>
  apiRequest('/subjects', { method: 'POST', body: payload });

export const updateSubjectApi = async (id, payload) =>
  apiRequest(`/subjects/${id}`, { method: 'PUT', body: payload });

export const deleteSubjectApi = async (id) =>
  apiRequest(`/subjects/${id}`, { method: 'DELETE' });
