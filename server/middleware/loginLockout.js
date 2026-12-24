import { LoginAttempt } from "../models/LoginAttempt.js";

const MAX_FAILURES = 8;
const MAX_ANYWHERE = 60; // for one email from all addresses together, because addresses can be faked
const WINDOW_MS = 15 * 60 * 1000;
const emailOf = (req) => String(req.body?.email || "").toLowerCase();
const keyFor = (req) => `${emailOf(req)}|${req.ip}`;

/** Too many wrong passwords for one email from one address locks that pair for 15 minutes; far more from anywhere lock the email. */
export async function checkLockout(req, res, next) {
  const rows = await LoginAttempt.find({ key: { $in: [keyFor(req), emailOf(req)] }, expiresAt: { $gt: new Date() } }).lean();
  if (rows.some((r) => r.count >= (r.key.includes("|") ? MAX_FAILURES : MAX_ANYWHERE))) {
    return res.status(429).json({ error: "Too many wrong passwords. Try again in 15 minutes, or reset your password." });
  }
  next();
}

export async function recordFailure(req) {
  await Promise.all([keyFor(req), emailOf(req)].map((key) => LoginAttempt.updateOne(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + WINDOW_MS) } },
    { upsert: true }
  )));
}

export const clearFailures = (req) => LoginAttempt.deleteMany({ key: { $in: [keyFor(req), emailOf(req)] } });
