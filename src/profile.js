// A profile lives in the player's browser. The server checks what it is sent and never stores it.
import { characterById, titleById } from './catalog.js';

const MAX_NAME = 20;
export const MAX_SEEN = 60;

export function cleanProfile(input) {
  const name = String(input?.name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  const titles = {};
  for (const [id, level] of Object.entries(input?.titles ?? {})) {
    if (titleById.has(id) && (level === 1 || level === 2)) titles[id] = level;
  }
  const seen = Array.isArray(input?.seen)
    ? [...new Set(input.seen.filter((id) => characterById.has(id)))].slice(-MAX_SEEN)
    : [];
  return { name, titles, seen };
}

// The cookie copy. Safari can clear a page's own storage after a week without a visit,
// but keeps cookies set by the server, so the profile is kept in both.
const MAX_AGE = 60 * 60 * 24 * 400;

export function profileToCookie(profile, { secure }) {
  const bytes = new TextEncoder().encode(JSON.stringify(profile));
  const value = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return `gtc_profile=${value}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export function profileFromCookie(header) {
  const match = /(?:^|;\s*)gtc_profile=([^;]+)/.exec(header ?? '');
  if (!match) return null;
  try {
    const bytes = Uint8Array.from(atob(match[1].replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    return cleanProfile(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
