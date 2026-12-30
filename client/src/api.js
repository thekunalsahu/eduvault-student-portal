const API_BASE = '/api';
const TOKEN_KEY = 'eduvault_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let payload = {};
  try {
    payload = await res.json();
  } catch {
    payload = {};
  }

  if (!res.ok) {
    const error = new Error(payload.message || `Request failed (${res.status})`);
    error.status = res.status;
    error.errors = payload.errors || {};
    throw error;
  }

  return payload;
}

/* Public / Health */
export function fetchHealth() {
  return request('/health');
}

/* Auth */
export function registerStudentAccount(studentData) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(studentData),
  });
}

export function loginUser({ email, password, role }) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, role }),
  });
}

export function logoutUser() {
  return request('/auth/logout', { method: 'POST' });
}

export function resetStudentPassword(payload) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/* Logged-in User (Student self-service) */
export function fetchMe() {
  return request('/me');
}

export function updateMyDetails(studentData) {
  return request('/me', {
    method: 'PUT',
    body: JSON.stringify(studentData),
  });
}

export function changeMyPassword(payload) {
  return request('/me/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/* Teacher Directory */
export function fetchStats() {
  return request('/stats');
}

export function fetchStudents(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  });
  const query = params.toString();
  return request(`/students${query ? `?${query}` : ''}`);
}

export function fetchStudentById(id) {
  return request(`/students/${id}`);
}

export function updateStudent(id, studentData) {
  return request(`/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(studentData),
  });
}

export function deleteStudent(id) {
  return request(`/students/${id}`, { method: 'DELETE' });
}
