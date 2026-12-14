// Each tab keeps its own location. Reloading discards forms, streams and cached data.
const key = 'tavita.branch';

export function selectedBranch(): number | null {
  try {
    const id = Number(sessionStorage.getItem(key));
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function clearBranch(): void {
  try { sessionStorage.removeItem(key); } catch { /* Storage unavailable */ }
}

export function switchBranch(id: number | null): void {
  if (id === null) sessionStorage.removeItem(key);
  else sessionStorage.setItem(key, String(id));
  location.assign('/admin/dashboard');
}
