// What keeps the server standing and accounts safe: password hashes, guessing, addresses, and a database that goes away.
import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";
process.env.AUTH_RATE_LIMIT = "1000";

const { createApp } = await import("../app.js");
const { User } = await import("../models/User.js");
const { hashPassword, verifyPassword, isOldHash, NEVER, NO_ONE } = await import("../lib/password.js");
const { setEmailTransport } = await import("../services/email.js");
setEmailTransport(async () => ({ sent: true }));

let mongo, app, server, base;
test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { serverSelectionTimeoutMS: 700, socketTimeoutMS: 700 });
  app = createApp({ serveFrontend: false }); server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await mongoose.disconnect(); await mongo.stop(); });

const post = (path, body, from = "") => fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...(from && { "x-forwarded-for": from }) }, body: typeof body === "string" ? body : JSON.stringify(body) });

test("passwords: new hashes work, old ones still work, and nothing matches a demo account or an unknown email", async () => {
  const h = await hashPassword("correct-horse");
  assert.equal(await verifyPassword("correct-horse", h), true);
  assert.equal(await verifyPassword("wrong", h), false);
  assert.equal(await verifyPassword("correct-horse", await bcrypt.hash("correct-horse", 4)), true);
  for (const p of ["", NEVER, NO_ONE, "none"]) for (const s of [NEVER, NO_ONE]) assert.equal(await verifyPassword(p, s), false);
});

test("an account with an old hash signs in, and gets a new hash without noticing", async () => {
  await User.create({ name: "Old", email: "old@example.com", password: await bcrypt.hash("correct-horse", 4) });
  assert.equal((await post("/api/auth/login", { email: "old@example.com", password: "nope-nope" })).status, 401);
  assert.equal(isOldHash((await User.findOne({ email: "old@example.com" })).password), true, "a wrong password changes nothing");
  assert.equal((await post("/api/auth/login", { email: "old@example.com", password: "correct-horse" })).status, 200);
  assert.equal(isOldHash((await User.findOne({ email: "old@example.com" })).password), false);
  assert.equal((await post("/api/auth/login", { email: "old@example.com", password: "correct-horse" })).status, 200);
});

test("nobody can sign in to a demo workspace with a password", async () => {
  const { user } = await (await post("/api/auth/demo", {})).json();
  for (const password of ["none", "None", " "]) assert.equal((await post("/api/auth/login", { email: user.email, password })).status, 401);
});

test("the health check also answers under /api, where the live site can reach it", async () => {
  for (const path of ["/health", "/api/health"]) { const r = await fetch(base + path); assert.equal(r.status, 200); assert.equal((await r.json()).status, "ok"); }
});

test("pages come with a content security policy that allows no inline script", async () => {
  const csp = (await fetch(base + "/health")).headers.get("content-security-policy");
  assert.match(csp, /script-src 'self';/); assert.match(csp, /frame-ancestors 'none'/);
});

test("guessing one password from many addresses is stopped too", async () => {
  app.set("trust proxy", true); // as in production, where the visitor's address is forwarded
  await post("/api/auth/register", { name: "A", email: "guess@example.com", password: "correct-horse" }, "9.9.9.9");
  for (let i = 0; i < 60; i++) assert.equal((await post("/api/auth/login", { email: "guess@example.com", password: "wrong-wrong" }, `10.0.0.${i}`)).status, 401);
  assert.equal((await post("/api/auth/login", { email: "guess@example.com", password: "correct-horse" }, "10.0.1.1")).status, 429);
  app.set("trust proxy", false);
});

test("odd requests get an answer, not a crash", async () => {
  for (const body of ["null", "[]", "{", "1", '"x"']) assert.equal((await post("/api/auth/login", body)).status, 400, body);
  assert.equal((await post("/api/auth/login", { email: { $gt: "" }, password: { $gt: "" } })).status, 400);
  assert.equal((await fetch(base + "//")).status, 404);
});

test("while the database is away the answer is 503, and the server is still there", async () => {
  await mongo.stop({ doCleanup: false });
  const r = await post("/api/auth/login", { email: "old@example.com", password: "correct-horse" });
  assert.equal(r.status, 503); assert.equal(r.headers.get("retry-after"), "5");
  assert.ok([200, 503].includes((await fetch(base + "/health")).status));
});
