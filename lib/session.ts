// Sesión con contraseña compartida: una cookie firmada con HMAC que vence a los 30 días.
// Usa Web Crypto, así funciona igual en el proxy y en el servidor.

export const SESSION_COOKIE = "sm_sesion";
export const SESSION_DAYS = 30;

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(text: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("Falta AUTH_SECRET (al menos 16 caracteres) en las variables de entorno.");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}

function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken() {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `v1.${expires}`;
  return `${payload}.${await hmac(payload)}`;
}

export async function isValidSessionToken(token: string | undefined | null) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expires = Number(parts[1]);
  if (!Number.isFinite(expires) || expires < Date.now()) return false;
  try {
    return sameText(parts[2], await hmac(`${parts[0]}.${parts[1]}`));
  } catch {
    return false;
  }
}

export async function passwordMatches(input: string) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) throw new Error("Falta APP_PASSWORD en las variables de entorno.");
  // Compara huellas del mismo largo para no filtrar información por el tiempo de respuesta.
  return sameText(await hmac(`pw:${input}`), await hmac(`pw:${expected}`));
}
