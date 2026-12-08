import { env } from "cloudflare:workers";
import { headers } from "next/headers";
import { scrypt, randomBytes, createHash, timingSafeEqual } from "node:crypto";
export type JournalUser = { userId: string; username: string };
const DURATION = 30 * 24 * 60 * 60 * 1000;
export const cookieName = () =>
  process.env.NODE_ENV === "development"
    ? "arcana_session_dev"
    : "__Host-arcana_session";
export const tokenHash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function equalSecret(a: string, b: string) {
  return timingSafeEqual(
    Buffer.from(tokenHash(a), "hex"),
    Buffer.from(tokenHash(b), "hex"),
  );
}
export function deriveCode(code: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) =>
    scrypt(
      code,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key.toString("hex"))),
    ),
  );
}
export async function hashCode(code: string) {
  const salt = randomBytes(24).toString("hex");
  return { salt, codeHash: await deriveCode(code, salt) };
}
export async function verifyCode(code: string, salt: string, expected: string) {
  const derived = await deriveCode(code, salt);
  return equalSecret(derived, expected);
}
export function readToken(cookie: string | null) {
  const prefix = cookieName() + "=";
  return (
    (cookie || "")
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(prefix))
      ?.slice(prefix.length) || ""
  );
}
export function sessionCookie(token: string, maxAge = DURATION / 1000) {
  return `${cookieName()}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === "development" ? "" : "; Secure"}`;
}
export async function getJournalUser(
  request?: Request,
): Promise<JournalUser | null> {
  if (!env.DB) return null;
  const cookie = request
    ? request.headers.get("cookie")
    : (await headers()).get("cookie");
  const token = readToken(cookie);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await env.DB.prepare(
    "SELECT u.id,u.username FROM journal_sessions AS s JOIN journal_users AS u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?",
  )
    .bind(tokenHash(token), Date.now())
    .first<{ id: string; username: string }>();
  return row ? { userId: row.id, username: row.username } : null;
}
export async function newSession(userId: string) {
  if (!env.DB) throw new Error("Storage unavailable");
  const token = randomBytes(32).toString("hex");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM journal_sessions WHERE expires_at<=?").bind(
      Date.now(),
    ),
    env.DB.prepare(
      "INSERT INTO journal_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
    ).bind(tokenHash(token), userId, Date.now() + DURATION),
  ]);
  return token;
}
export async function isConfigured() {
  if (!env.DB) return false;
  return !!(await env.DB.prepare(
    "SELECT id FROM auth_setup WHERE id='complete'",
  ).first());
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return (
    !!origin &&
    origin === new URL(request.url).origin &&
    request.headers.get("sec-fetch-site") !== "cross-site"
  );
}
export async function rateLimit(request: Request, label: string, max: number) {
  if (!env.DB) return false;
  const now = Date.now(),
    window = 15 * 60 * 1000,
    key = tokenHash(
      `${request.headers.get("cf-connecting-ip") || "unknown"}|${label}`,
    );
  const result = await env.DB.prepare(
    "INSERT INTO auth_limits(key,attempts,window_started) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started<? THEN 1 ELSE attempts+1 END, window_started=CASE WHEN window_started<? THEN ? ELSE window_started END RETURNING attempts",
  )
    .bind(key, now, now - window, now - window, now)
    .first<{ attempts: number }>();
  return !!result && result.attempts <= max;
}
export async function usernameLimit(username: string, max: number) {
  if (!env.DB) return false;
  const now = Date.now(),
    window = 15 * 60 * 1000,
    key = tokenHash(`username|${username}`);
  const result = await env.DB.prepare(
    "INSERT INTO auth_limits(key,attempts,window_started) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window_started<? THEN 1 ELSE attempts+1 END, window_started=CASE WHEN window_started<? THEN ? ELSE window_started END RETURNING attempts",
  )
    .bind(key, now, now - window, now - window, now)
    .first<{ attempts: number }>();
  return !!result && result.attempts <= max;
}
export async function clearUsernameLimit(username: string) {
  if (env.DB)
    await env.DB.prepare(
      "DELETE FROM auth_limits WHERE key=? OR window_started<?",
    )
      .bind(tokenHash(`username|${username}`), Date.now() - 86400000)
      .run();
}
