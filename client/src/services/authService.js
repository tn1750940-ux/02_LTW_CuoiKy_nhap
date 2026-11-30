import { apiRequest } from './apiClient';

export const loginApi = async (credentials) =>
  apiRequest('/auth/login', { method: 'POST', body: credentials });

export const registerApi = async (payload) =>
  apiRequest('/auth/register', { method: 'POST', body: payload });

export const getMeApi = async () => apiRequest('/auth/me');

export const updateProfileApi = async (payload) =>
  apiRequest('/auth/profile', { method: 'PUT', body: payload });
