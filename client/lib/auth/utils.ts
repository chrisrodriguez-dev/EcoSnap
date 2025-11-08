export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const token = localStorage.getItem('token');
  const userId = localStorage.getItem('userId');

  return !!(token && userId);
}

export function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem('token');
}

export function getUserId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem('userId');
}

export function logout(): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem('token');
  localStorage.removeItem('userId');
}
