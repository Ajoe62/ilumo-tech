// Admin sign-in for the Lumi pages. One shared password (ADMIN_PASSWORD).
//
// The session cookie holds an expiry time signed with a key derived from the password, so
// changing ADMIN_PASSWORD signs everyone out. The cookie is HttpOnly, Secure and SameSite=Strict.

import { createHmac, timingSafeEqual } from "node:crypto";
import type { AstroCookies } from "astro";

export const SESSION_COOKIE = "lumi_admin";
const SESSION_HOURS = 12;

const key = (password: string) => createHmac("sha256", "lumi-admin-session").update(password).digest();
const sign = (password: string, payload: string) => createHmac("sha256", key(password)).update(payload).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(given: string, password: string): boolean {
  // Compare fixed-length hashes so the time taken doesn't reveal the password length.
  const h = (s: string) => createHmac("sha256", "lumi-admin-compare").update(s).digest("hex");
  return safeEqual(h(given), h(password));
}

export function createSession(cookies: AstroCookies, password: string, secure: boolean): void {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = String(expires);
  cookies.set(SESSION_COOKIE, `${payload}.${sign(password, payload)}`, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    expires: new Date(expires),
  });
}

export function hasSession(cookies: AstroCookies, password: string | undefined): boolean {
  if (!password) return false;
  const value = cookies.get(SESSION_COOKIE)?.value;
  if (!value) return false;
  const [payload, signature] = value.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(password, payload))) return false;
  return Number(payload) > Date.now();
}

export function endSession(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE, { path: "/" });
}

// Slows down password guessing: 8 failed tries per 15 minutes per address.
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, number[]>();

export function tooManyAttempts(ip: string): boolean {
  const recent = (failures.get(ip) ?? []).filter((t) => Date.now() - t < WINDOW_MS);
  failures.set(ip, recent);
  return recent.length >= 8;
}

export function recordFailure(ip: string): void {
  failures.set(ip, [...(failures.get(ip) ?? []), Date.now()]);
  if (failures.size > 5000) failures.clear();
}
