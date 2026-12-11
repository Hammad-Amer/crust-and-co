/**
 * A random RFC 4122 version 4 UUID.
 *
 * `crypto.randomUUID` only exists in secure contexts (https or localhost), so on a phone testing the dev server
 * over http://192.168.x.x it is undefined. `crypto.getRandomValues` works everywhere, so fall back to building
 * the UUID from 16 random bytes with the version (4) and variant (10xx) bits set.
 */
export function uuid(): string {
  const c = globalThis.crypto;
  if (typeof c.randomUUID === "function") return c.randomUUID();

  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
