import bcrypt from "bcryptjs";
import crypto from "crypto";
import { promisify } from "util";

// scrypt runs on Node's worker threads, so checking a password doesn't hold up everyone else's requests.
// Older accounts have a bcrypt hash: it still works, and the next sign-in replaces it.
const scrypt = promisify(crypto.scrypt);
const N = 16384;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  return `scrypt$${N}$${salt.toString("hex")}$${(await scrypt(password, salt, 32, { N, r: 8, p: 1 })).toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  if (stored.startsWith("$2")) return bcrypt.compare(password, stored);
  const [kind, n, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "hex");
  return crypto.timingSafeEqual(await scrypt(password, Buffer.from(salt, "hex"), want.length, { N: Number(n), r: 8, p: 1 }), want);
}

export const isOldHash = (stored) => stored.startsWith("$2");
/** Matches nothing. Used so an unknown email takes as long as a wrong password. */
export const NO_ONE = `scrypt$${N}$${"0".repeat(32)}$${"0".repeat(64)}`;
/** For demo accounts, which nobody signs in to with a password. */
export const NEVER = "none";
