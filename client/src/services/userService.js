import { apiRequest, buildQueryString } from './apiClient';

export const fetchUsersApi = async (params = {}) =>
  apiRequest(`/users${buildQueryString(params)}`);

export const createUserApi = async (payload) =>
  apiRequest('/users', { method: 'POST', body: payload });

export const updateUserApi = async (id, payload) =>
  apiRequest(`/users/${id}`, { method: 'PUT', body: payload });

export const toggleUserStatusApi = async (id) =>
  apiRequest(`/users/${id}/status`, { method: 'PATCH' });

export const deleteUserApi = async (id) =>
  apiRequest(`/users/${id}`, { method: 'DELETE' });
