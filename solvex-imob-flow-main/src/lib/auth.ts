let inMemoryUser: { id: string; name?: string; role: string; email: string } | null = null;

export function isAuthenticated(): boolean {
  return inMemoryUser !== null;
}

export function setLoggedIn(user: any) {
  inMemoryUser = user;
}

export function logout() {
  inMemoryUser = null;
  window.location.href = '/login';
}

export function getUser() {
  return inMemoryUser;
}

export function isSuperAdmin(): boolean {
  return inMemoryUser?.role === 'SUPER_ADMIN';
}
