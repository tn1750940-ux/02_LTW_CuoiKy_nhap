const TOKEN_STORAGE_KEY = 'eduexam_access_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);
export const setStoredToken = (token) => localStorage.setItem(TOKEN_STORAGE_KEY, token);
export const clearStoredToken = () => localStorage.removeItem(TOKEN_STORAGE_KEY);

/**
 * Xây dựng chuỗi query string sạch từ một đối tượng tham số.
 */
export const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      searchParams.set(key, String(val));
    }
  });
  const queryStr = searchParams.toString();
  return queryStr ? `?${queryStr}` : '';
};

/**
 * Hàm gọi HTTP API dùng chung toàn ứng dụng bằng async/await.
 * Tự động gắn JWT Bearer Token và chuẩn hóa thông báo lỗi trả về từ Server.
 */
export const apiRequest = async (endpoint, { method = 'GET', body, signal } = {}) => {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`/api${endpoint}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(payload.message || `Lỗi kết nối máy chủ (${response.status})`);
    error.status = response.status;
    error.details = payload.errors || null;
    throw error;
  }

  return payload.data !== undefined ? payload.data : payload;
};
