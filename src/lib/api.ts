'use client';

/**
 * Typhoon Solar - Unified Authenticated API Client
 * Automatically attaches JWT bearer tokens and redirects to '/' (login) if unauthenticated or expired.
 */

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('accessToken');
  if (!token || token === 'null' || token === 'undefined') return null;
  return token;
}

export function getStoredUser(): any | null {
  if (typeof window === 'undefined') return null;
  const user = localStorage.getItem('user');
  if (!user || user === 'null' || user === 'undefined') return null;
  try {
    return JSON.parse(user);
  } catch {
    return null;
  }
}

export function clearAuthAndRedirect(targetUrl = '/') {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.href = targetUrl;
  }
}

export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();

  if (!token) {
    clearAuthAndRedirect('/');
    throw new Error('No authentication token found. Redirecting to login...');
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, {
    ...options,
    headers,
  });

  // If token is invalid, expired, or forbidden due to bad session
  if (res.status === 401) {
    clearAuthAndRedirect('/');
    throw new Error('Session expired or invalid token. Redirecting to login...');
  }

  return res;
}

export async function uploadFileToServer(file: File, folder = 'general'): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetchWithAuth(`/api/v1/uploads?folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'File upload failed');
  }
  const data = await res.json();
  return data?.data?.filePath || data?.filePath;
}

export async function uploadMultipleFilesToServer(files: File[], folder = 'general'): Promise<string[]> {
  if (files.length === 0) return [];
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));
  const res = await fetchWithAuth(`/api/v1/uploads/multiple?folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Files upload failed');
  }
  const data = await res.json();
  const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  return list.map((item: any) => item.filePath).filter(Boolean);
}

