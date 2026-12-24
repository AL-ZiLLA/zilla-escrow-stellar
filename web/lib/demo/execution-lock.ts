/** Synchronous single-flight guard — set before first await on demo entry points. */
let busy = false;

export function tryAcquireDemoLock(): boolean {
  if (busy) return false;
  busy = true;
  return true;
}

export function releaseDemoLock(): void {
  busy = false;
}

export function isDemoLocked(): boolean {
  return busy;
}