const control = /[^\x20-\x7e]/u;
const pairName = /^[\w!#$%&'*+.^`|~-]+=/;

/**
 * The desktop worker receives a Cookie header copied from the official site.
 * Reject characters that cannot belong to an HTTP header before the value is
 * written to the worker's stdin.
 */
export function isCookieHeader(cookie: string) {
  if (cookie.length > 16_384 || !cookie.trim() || control.test(cookie)) {
    return false;
  }
  const pairs = cookie
    .split(";")
    .map((pair) => pair.trim())
    .filter(Boolean);
  return pairs.length > 0 && pairs.every((pair) => pairName.test(pair));
}
