/**
 * Decode a Supabase JWT access token payload (base64url + UTF-8 safe).
 * Returns null if the token is malformed or lacks a valid `sub` claim.
 */
export const decodeToken = (token) => {
  try {
    if (typeof token !== "string") return null;
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (!payload || typeof payload !== "object" || typeof payload.sub !== "string" || !payload.sub) {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      username: payload.user_metadata?.username,
    };
  } catch {
    return null;
  }
};
