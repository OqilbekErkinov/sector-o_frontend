/** Where to go after logging in. Only paths on this site are accepted, so a
 *  crafted ?redirect= link can't send someone to another domain. */
export function safeRedirect(target: unknown): string {
  if (typeof target !== 'string') return '/'
  return /^\/(?![/\\])[^\\\s]*$/.test(target) ? target : '/'
}
