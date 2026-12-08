/**
 * Only one 3D canvas may be alive at a time.
 *
 * A page can show the same venture more than once — the homepage hero previews
 * demo-sheet and the ventures grid lists it again. So instances are keyed by a
 * per-mount id (React's `useId`), never by slug: two views of one venture are
 * still two live WebGL contexts.
 */
export const ONLY_3D_EVENT = "kp:only-3d";

export function announce3D(instanceId: string) {
  window.dispatchEvent(new CustomEvent(ONLY_3D_EVENT, { detail: instanceId }));
}

/** Subscribe to "a different instance went 3D". Returns an unsubscribe fn. */
export function onOther3D(instanceId: string, reset: () => void) {
  const handler = (e: Event) => {
    if ((e as CustomEvent<string>).detail !== instanceId) reset();
  };
  window.addEventListener(ONLY_3D_EVENT, handler);
  return () => window.removeEventListener(ONLY_3D_EVENT, handler);
}
